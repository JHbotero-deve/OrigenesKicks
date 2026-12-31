// src/lib/product-media.ts

import { NextResponse } from 'next/server';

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

// Función para verificar si es un URL de modelo 3D
export function isProductGlbUrl(model3dUrl: string | null | undefined): boolean {
  return model3dUrl && GLB_EXTENSIONS.test(model3dUrl);
}

// Función para verificar si es un URL de video 360
export function isProductVideoUrl(model3dUrl: string | null | undefined): boolean {
  return model3dUrl && (VIDEO_EXTENSIONS.test(model3dUrl) || IMAGE_EXTENSIONS.test(model3dUrl));
}




