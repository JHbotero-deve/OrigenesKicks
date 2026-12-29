const VIDEO_EXTENSIONS = /\.(mp4|webm|mov|m4v)$/i;
const GLB_EXTENSIONS = /\.(glb|gltf)$/i;
const IMAGE_EXTENSIONS = /\.(avif|gif|jpe?g|png|webp)$/i;

export function isProductVideoFile(file: Pick<File, "name" | "type">): boolean {
  return file.type.toLowerCase().startsWith("video/") || VIDEO_EXTENSIONS.test(file.name);
}

export function isProductImageFile(file: Pick<File, "name" | "type">): boolean {
  return file.type.toLowerCase().startsWith("image/") || IMAGE_EXTENSIONS.test(file.name);
}

export function isProductVideoUrl(value?: string | null): boolean {
  if (!value) return false;
  try {
    return VIDEO_EXTENSIONS.test(new URL(value).pathname);
  } catch {
    return VIDEO_EXTENSIONS.test(value.split(/[?#]/, 1)[0]);
  }
}

export function isProductGlbUrl(value?: string | null): boolean {
  if (!value) return false;
  try {
    return GLB_EXTENSIONS.test(new URL(value).pathname);
  } catch {
    return GLB_EXTENSIONS.test(value.split(/[?#]/, 1)[0]);
  }
}

export function getProductModel3dUrl(value?: string | null): string | null {
  const candidate = value?.trim();
  if (!candidate) return null;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return candidate;
  } catch {
    return null;
  }
}
