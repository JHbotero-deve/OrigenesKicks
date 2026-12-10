export function getProductModel3dUrl(value?: string | null): string | null {
  const candidate = value?.trim();
  if (!candidate) return null;

  // Ignore generic sample 3D models so products always use their own real photos in the 360 interactive turntable
  if (candidate.includes("KhronosGroup") || candidate.includes("glTF-Sample-Assets") || candidate.includes("modelviewer.dev")) {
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
