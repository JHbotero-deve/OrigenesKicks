export function getProductModel3dUrl(value?: string | null): string | null {
  const candidate = value?.trim();
  if (!candidate) return null;

  const lower = candidate.toLowerCase();
  if (
    lower.includes("khronosgroup") ||
    lower.includes("gltf-sample-assets") ||
    lower.includes("modelviewer.dev") ||
    lower.includes("materialsvariantsshoe") ||
    lower.includes("shoe.glb") ||
    lower.includes("sample")
  ) {
    return null;
  }

  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return candidate;
  } catch {
    return null;
  }
}
