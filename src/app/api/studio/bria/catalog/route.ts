import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, ROLES_MANAGE_CATALOG } from "@/lib/auth-guard";
import { createAdminClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const RequestSchema = z.object({
  imageUrl: z.string().url().max(2000),
  backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#FFFFFF"),
});

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

function isProductStorageImage(value: string) {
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

async function readLimitedImage(response: Response) {
  const declaredLength = Number(response.headers.get("content-length") || 0);
  if (declaredLength > MAX_IMAGE_BYTES) throw new Error("La imagen generada supera el límite de 12 MB.");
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
      throw new Error("La imagen generada supera el límite de 12 MB.");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)), total);
}

export async function POST(request: Request) {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) return NextResponse.json({ error: "No tienes permisos para generar imágenes de catálogo." }, { status: 403 });

  const token = process.env.BRIA_API_TOKEN?.trim();
  if (!token) return NextResponse.json({ error: "La generación de catálogo no está configurada. Falta BRIA_API_TOKEN en el servidor." }, { status: 503 });

  const parsed = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "La solicitud de generación no es válida." }, { status: 400 });

  const { imageUrl, backgroundColor } = parsed.data;
  if (!isProductStorageImage(imageUrl)) {
    return NextResponse.json({ error: "La fotografía debe estar cargada en el almacenamiento de productos de Orígenes Kicks." }, { status: 400 });
  }

  try {
    const briaResponse = await fetch("https://engine.prod.bria-api.com/v1/product/packshot", {
      method: "POST",
      headers: { "Content-Type": "application/json", api_token: token },
      body: JSON.stringify({ image_url: imageUrl, background_color: backgroundColor, content_moderation: true }),
      cache: "no-store",
      signal: AbortSignal.timeout(50_000),
    });
    const briaResult = await briaResponse.json().catch(() => null);
    const resultUrl = briaResult?.result_url;
    if (!briaResponse.ok || typeof resultUrl !== "string") {
      console.error("[Studio Bria Catalog] Error generando packshot:", briaResponse.status, briaResult);
      const status = briaResponse.status === 429 ? 429 : briaResponse.status === 422 ? 422 : 502;
      return NextResponse.json({ error: status === 429 ? "Bria alcanzó el límite de solicitudes. Inténtalo más tarde." : status === 422 ? "Bria no pudo procesar esta fotografía. Prueba con una imagen más nítida y con el zapato completo." : "Bria no pudo generar la imagen comercial." }, { status });
    }

    const resultUrlParsed = new URL(resultUrl);
    if (resultUrlParsed.protocol !== "https:") throw new Error("Bria devolvió una dirección de imagen no segura.");

    const imageResponse = await fetch(resultUrl, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
    if (!imageResponse.ok) throw new Error("No se pudo descargar la imagen generada por Bria.");
    const contentType = imageResponse.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (!contentType || !["image/jpeg", "image/png", "image/webp"].includes(contentType)) {
      throw new Error("Bria devolvió un formato de imagen no compatible.");
    }
    const buffer = await readLimitedImage(imageResponse);
    const extension = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : "jpg";
    const fileName = `products/studio/catalog/${Date.now()}-${crypto.randomUUID()}. ${extension}`.replace(" ", "");
    const supabase = createAdminClient();
    const { error: uploadError } = await supabase.storage.from("product-images").upload(fileName, buffer, {
      contentType,
      cacheControl: "31536000",
      upsert: false,
    });
    if (uploadError) throw new Error("No se pudo guardar la imagen comercial en el catálogo.");

    const { data } = supabase.storage.from("product-images").getPublicUrl(fileName);
    return NextResponse.json({ success: true, imageUrl: data.publicUrl }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[Studio Bria Catalog] Error guardando imagen:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo completar la generación de catálogo." }, { status: 502 });
  }
}
