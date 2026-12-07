const DEMO_MODEL_PATH = "/Models/MaterialsVariantsShoe/";

export function getProductModel3dUrl(value?: string | null): string | null {
  const candidate = value?.trim();
  if (!candidate) return null;

  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.pathname.toLowerCase().includes(DEMO_MODEL_PATH.toLowerCase())) return null;
    return candidate;
  } catch {
    return null;
  }
}
