/**
 * Utilidad cliente para comprimir y convertir imágenes a formato WebP optimizado
 * antes de subirlas al servidor / Supabase Storage.
 */

export interface CompressionResult {
  compressedFile: File;
  originalSizeKb: number;
  compressedSizeKb: number;
  savingsPercentage: number;
  previewUrl: string;
  usedFallback: boolean;
}

function toKb(bytes: number): number {
  if (bytes <= 0) return 0;
  return Math.max(0.1, Number((bytes / 1024).toFixed(1)));
}

export async function compressImageToWebP(
  file: File,
  maxDimension = 1400,
  quality = 0.85
): Promise<CompressionResult> {
  const originalSizeKb = toKb(file.size);

  const fallback = (usedFallback: boolean): CompressionResult => ({
    compressedFile: file,
    originalSizeKb,
    compressedSizeKb: originalSizeKb,
    savingsPercentage: 0,
    previewUrl: URL.createObjectURL(file),
    usedFallback,
  });

  if (typeof window === "undefined" || typeof document === "undefined") {
    return {
      compressedFile: file,
      originalSizeKb,
      compressedSizeKb: originalSizeKb,
      savingsPercentage: 0,
      previewUrl: "",
      usedFallback: true,
    };
  }

  if (!file.type.startsWith("image/") || file.size < 1024) {
    return fallback(true);
  }

  const originalUrl = URL.createObjectURL(file);

  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";

    img.onerror = () => {
      URL.revokeObjectURL(originalUrl);
      resolve(fallback(true));
    };

    img.onload = () => {
      try {
        let { naturalWidth: width, naturalHeight: height } = img;
        if (!width || !height) {
          URL.revokeObjectURL(originalUrl);
          resolve(fallback(true));
          return;
        }

        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.max(1, Math.round((height * maxDimension) / width));
            width = maxDimension;
          } else {
            width = Math.max(1, Math.round((width * maxDimension) / height));
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({
            compressedFile: file,
            originalSizeKb,
            compressedSizeKb: originalSizeKb,
            savingsPercentage: 0,
            previewUrl: originalUrl,
            usedFallback: true,
          });
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);


        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(originalUrl);

            if (!blob || blob.size < 1024 || blob.size >= file.size * 1.05) {
              resolve(fallback(true));
              return;
            }

            const cleanFileName =
              file.name.replace(/\.[^/.]+$/, "") + ".webp";
            const compressedFile = new File([blob], cleanFileName, {
              type: "image/webp",
              lastModified: Date.now(),
            });

            const compressedSizeKb = toKb(compressedFile.size);
            const savingsPercentage =
              file.size > 0
                ? Math.max(
                    0,
                    Math.round(((file.size - compressedFile.size) / file.size) * 100)
                  )
                : 0;

            resolve({
              compressedFile,
              originalSizeKb,
              compressedSizeKb,
              savingsPercentage,
              previewUrl: URL.createObjectURL(compressedFile),
              usedFallback: false,
            });
          },
          "image/webp",
          quality
        );
      } catch {
        URL.revokeObjectURL(originalUrl);
        resolve(fallback(true));
      }
    };

    img.src = originalUrl;
  });
}
