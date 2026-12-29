import { NextResponse } from "next/server";
import { requireRole, ROLES_MANAGE_CATALOG } from "@/lib/auth-guard";
import { createAdminClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_RESULT_BYTES = 50 * 1024 * 1024;

async function readLimitedBody(response: Response) {
  const declaredLength = Number(response.headers.get("content-length") || 0);
  if (declaredLength > MAX_RESULT_BYTES) throw new Error("El video procesado supera el límite de almacenamiento de 50 MB.");
  if (!response.body) throw new Error("Bria no devolvió un archivo de video.");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_RESULT_BYTES) {
      await reader.cancel();
      throw new Error("El video procesado supera el límite de almacenamiento de 50 MB.");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)), total);
}

export async function GET(request: Request, context: { params: Promise<{ requestId: string }> }) {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) return NextResponse.json({ error: "No tienes permisos para consultar trabajos de Studio." }, { status: 403 });

  const token = process.env.BRIA_API_TOKEN?.trim();
  if (!token) return NextResponse.json({ error: "El procesamiento IA no está configurado en el servidor." }, { status: 503 });

  const { requestId } = await context.params;
  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(requestId)) return NextResponse.json({ error: "Identificador de trabajo no válido." }, { status: 400 });

  const mode = new URL(request.url).searchParams.get("mode");
  if (mode !== "remove" && mode !== "replace") return NextResponse.json({ error: "Modo de procesamiento no válido." }, { status: 400 });

  try {
    const statusResponse = await fetch(`https://engine.prod.bria-api.com/v2/status/${encodeURIComponent(requestId)}`, {
      headers: { api_token: token },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const statusData = await statusResponse.json().catch(() => null);
    if (!statusResponse.ok || !statusData?.status) {
      console.error("[Studio Bria] Error consultando trabajo:", statusResponse.status, statusData);
      return NextResponse.json({ error: "No se pudo consultar el estado del procesamiento." }, { status: 502 });
    }

    if (statusData.status === "IN_PROGRESS" || statusData.status === "QUEUED") {
      return NextResponse.json({ status: "processing" }, { headers: { "Cache-Control": "no-store" } });
    }
    if (statusData.status !== "COMPLETED") {
      return NextResponse.json({ status: "failed", error: "Bria no pudo procesar este video. Revisa la grabación e inténtalo de nuevo." }, { headers: { "Cache-Control": "no-store" } });
    }

    const resultUrl = statusData.result?.video_url;
    if (typeof resultUrl !== "string" || !resultUrl.startsWith("https://")) {
      return NextResponse.json({ status: "failed", error: "Bria terminó el trabajo, pero no devolvió un video válido." }, { status: 502 });
    }

    const extension = mode === "remove" ? "webm" : "mp4";
    const contentType = mode === "remove" ? "video/webm" : "video/mp4";
    const fileName = `videos/studio/bria/${requestId}-${mode}.${extension}`;
    const supabase = createAdminClient();
    const existing = await supabase.storage.from("product-images").list("videos/studio/bria", { search: `${requestId}-${mode}.${extension}`, limit: 1 });
    if (existing.data?.some((file) => file.name === `${requestId}-${mode}.${extension}`)) {
      const { data } = supabase.storage.from("product-images").getPublicUrl(fileName);
      return NextResponse.json({ status: "completed", videoUrl: data.publicUrl, warning: statusData.result?.warning ?? null }, { headers: { "Cache-Control": "no-store" } });
    }

    const videoResponse = await fetch(resultUrl, { cache: "no-store", signal: AbortSignal.timeout(60_000) });
    if (!videoResponse.ok) throw new Error("No se pudo descargar el resultado temporal de Bria.");
    const buffer = await readLimitedBody(videoResponse);
    const { error: uploadError } = await supabase.storage.from("product-images").upload(fileName, buffer, {
      contentType,
      cacheControl: "31536000",
      upsert: true,
    });
    if (uploadError) throw new Error(uploadError.message);

    const { data } = supabase.storage.from("product-images").getPublicUrl(fileName);
    return NextResponse.json({ status: "completed", videoUrl: data.publicUrl, warning: statusData.result?.warning ?? null }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[Studio Bria] Error recuperando resultado:", error);
    return NextResponse.json({ status: "failed", error: error instanceof Error ? error.message : "No se pudo guardar el video procesado." }, { status: 502 });
  }
}
