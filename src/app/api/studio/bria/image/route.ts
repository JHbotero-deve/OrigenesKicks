import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, ROLES_MANAGE_CATALOG } from "@/lib/auth-guard";
import { createAdminClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RequestSchema = z.object({ imageUrl: z.string().url().max(2000) });
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

function isProductStorageAsset(value: string) {
  try {
    const url = new URL(value);
    const storageUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!storageUrl || url.protocol !== "https:") return false;
    return url.origin === new URL(storageUrl).origin &&
      url.pathname.startsWith("/storage/v1/object/public/product-images/products/");
  } catch {
    return false;
  }
}

async function readLimitedBody(response: Response) {
  const declaredLength = Number(response.headers.get("content-length") || 0);
  if (declaredLength > MAX_IMAGE_BYTES) throw new Error("La imagen procesada supera el límite de 20 MB.");
  if (!response.body) throw new Error("Bria no devolvió una imagen.");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_IMAGE_BYTES) {
      await reader.cancel();
      throw new Error("La imagen procesada supera el límite de 20 MB.");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)), total);
}

export async function POST(request: Request) {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) return NextResponse.json({ error: "No tienes permisos para procesar imágenes del catálogo." }, { status: 403 });

  const token = process.env.BRIA_API_TOKEN?.trim();
  if (!token) return NextResponse.json({ error: "El procesamiento IA no está configurado. Falta BRIA_API_TOKEN en el servidor." }, { status: 503 });

  const parsed = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "La imagen seleccionada no es válida." }, { status: 400 });
  const { imageUrl } = parsed.data;
  if (!isProductStorageAsset(imageUrl)) {
    return NextResponse.json({ error: "La imagen debe estar cargada en el almacenamiento de productos de Orígenes Kicks." }, { status: 400 });
  }

  try {
    const briaResponse = await fetch("https://engine.prod.bria-api.com/v2/image/edit/remove_background", {
      method: "POST",
      headers: { "Content-Type": "application/json", api_token: token },
      body: JSON.stringify({ image: imageUrl, model: "RMBG3", preserve_alpha: true, sync: true }),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
    const briaResult = await briaResponse.json().catch(() => null);
    if (!briaResponse.ok || typeof briaResult?.result?.image_url !== "string") {
      console.error("[Studio Bria Image] Error procesando imagen:", briaResponse.status, briaResult?.status || briaResult?.error?.code || "sin resultado");
      const status = briaResponse.status === 429 ? 429 : briaResponse.status === 401 || briaResponse.status === 403 ? 502 : 502;
      return NextResponse.json({ error: briaResponse.status === 429 ? "Bria alcanzó el límite de solicitudes. Inténtalo más tarde." : "Bria no pudo eliminar el fondo de esta fotografía." }, { status });
    }

    const resultUrl = new URL(briaResult.result.image_url);
    if (resultUrl.protocol !== "https:" || !(resultUrl.hostname.endsWith(".bria.ai") || resultUrl.hostname.endsWith(".amazonaws.com"))) {
      return NextResponse.json({ error: "Bria devolvió una dirección de imagen no válida." }, { status: 502 });
    }

    const imageResponse = await fetch(resultUrl, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
    if (!imageResponse.ok) throw new Error("No se pudo descargar la imagen procesada.");
    const contentType = imageResponse.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    const extensions: Record<string, string> = { "image/png": "png", "image/webp": "webp", "image/jpeg": "jpg" };
    const extension = contentType ? extensions[contentType] : undefined;
    if (!extension) throw new Error("Bria devolvió un formato de imagen no compatible.");
    const buffer = await readLimitedBody(imageResponse);
    const supabase = createAdminClient();
    const fileName = `products/bria-cutout/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("product-images").upload(fileName, buffer, {
      contentType,
      cacheControl: "31536000",
      upsert: false,
    });
    if (uploadError) throw new Error(uploadError.message);
    const { data } = supabase.storage.from("product-images").getPublicUrl(fileName);
    return NextResponse.json({ imageUrl: data.publicUrl }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[Studio Bria Image] Error guardando resultado:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo guardar la imagen procesada." }, { status: 502 });
  }
}
