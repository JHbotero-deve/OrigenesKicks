import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, ROLES_MANAGE_CATALOG } from "@/lib/auth-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  videoUrl: z.string().url(),
  mode: z.enum(["remove", "replace"]),
  backgroundUrl: z.string().url().optional(),
});

function isProductStorageAsset(value: string, folder: "videos" | "products") {
  try {
    const url = new URL(value);
    const storageUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!storageUrl || url.protocol !== "https:") return false;
    const expectedOrigin = new URL(storageUrl).origin;
    return url.origin === expectedOrigin &&
      url.pathname.startsWith(`/storage/v1/object/public/product-images/${folder}/`);
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) return NextResponse.json({ error: "No tienes permisos para procesar videos de catálogo." }, { status: 403 });

  const token = process.env.BRIA_API_TOKEN?.trim();
  if (!token) return NextResponse.json({ error: "El procesamiento IA no está configurado. Falta BRIA_API_TOKEN en el servidor." }, { status: 503 });

  const parsed = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "La solicitud de procesamiento no es válida." }, { status: 400 });

  const { videoUrl, mode, backgroundUrl } = parsed.data;
  if (!isProductStorageAsset(videoUrl, "videos")) {
    return NextResponse.json({ error: "El video debe estar cargado en el almacenamiento de OrígenesKicks." }, { status: 400 });
  }
  if (mode === "replace" && (!backgroundUrl || !isProductStorageAsset(backgroundUrl, "products"))) {
    return NextResponse.json({ error: "Sube primero una imagen de fondo válida desde el Studio." }, { status: 400 });
  }

  const endpoint = mode === "remove" ? "remove_background" : "replace_background";
  const payload = mode === "remove"
    ? { video: videoUrl, background_color: "Transparent", output_container_and_codec: "webm_vp9", preserve_audio: true, auto_zoom: false }
    : { video: videoUrl, background_url: backgroundUrl, output_container_and_codec: "mp4_h264", preserve_audio: true };

  try {
    const response = await fetch(`https://engine.prod.bria-api.com/v2/video/edit/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", api_token: token },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.request_id) {
      console.error("[Studio Bria] Error iniciando trabajo:", response.status, result);
      return NextResponse.json({ error: response.status === 429 ? "Bria alcanzó el límite de solicitudes. Inténtalo más tarde." : "Bria no pudo iniciar el procesamiento del video." }, { status: response.status === 429 ? 429 : 502 });
    }
    return NextResponse.json({ requestId: result.request_id, status: "processing" }, { status: 202, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[Studio Bria] Error de conexión:", error);
    return NextResponse.json({ error: "No fue posible conectar con el servicio de procesamiento." }, { status: 502 });
  }
}
