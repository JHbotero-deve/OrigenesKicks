/**
 * Utilidad cliente para comprimir y convertir imágenes a formato WebP optimizado
 * antes de subirlas al servidor/Supabase Storage.
 */

export interface CompressionResult {
  compressedFile: File;
  originalSizeKb: number;
  compressedSizeKb: number;
  savingsPercentage: number;
  previewUrl: string;
}

export async function compressImageToWebP(
  file: File,
  maxDimension = 1200,
  quality = 0.82
): Promise<CompressionResult> {
  return new Promise((resolve, reject) => {
    // Si no estamos en el navegador o la API de Canvas no está disponible, retornar el archivo original
    if (typeof window === "undefined" || !window.createImageBitmap) {
      const sizeKb = Math.round(file.size / 1024);
      return resolve({
        compressedFile: file,
        originalSizeKb: sizeKb,
        compressedSizeKb: sizeKb,
        savingsPercentage: 0,
        previewUrl: URL.createObjectURL(file),
      });
    }

    const img = new Image();
    const originalUrl = URL.createObjectURL(file);

    img.onload = () => {
      try {
        let { width, height } = img;

        // Redimensionar manteniendo la relación de aspecto si excede maxDimension
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(originalUrl);
          const sizeKb = Math.round(file.size / 1024);
          return resolve({
            compressedFile: file,
            originalSizeKb: sizeKb,
            compressedSizeKb: sizeKb,
            savingsPercentage: 0,
            previewUrl: originalUrl,
          });
        }

        // Renderizar imagen en el canvas
        ctx.drawImage(img, 0, 0, width, height);

        // Convertir a WebP blob
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(originalUrl);
            if (!blob) {
              const sizeKb = Math.round(file.size / 1024);
              return resolve({
                compressedFile: file,
                originalSizeKb: sizeKb,
                compressedSizeKb: sizeKb,
                savingsPercentage: 0,
                previewUrl: URL.createObjectURL(file),
              });
            }

            const cleanFileName = file.name.replace(/\.[^/.]+$/, "") + ".webp";
            const compressedFile = new File([blob], cleanFileName, {
              type: "image/webp",
              lastModified: Date.now(),
            });

            const originalSizeKb = Math.round(file.size / 1024);
            const compressedSizeKb = Math.round(compressedFile.size / 1024);
            const savingsPercentage = Math.max(
              0,
              Math.round(((originalSizeKb - compressedSizeKb) / originalSizeKb) * 100)
            );

            const previewUrl = URL.createObjectURL(compressedFile);

            resolve({
              compressedFile,
              originalSizeKb,
              compressedSizeKb,
              savingsPercentage,
              previewUrl,
            });
          },
          "image/webp",
          quality
        );
      } catch (err) {
        URL.revokeObjectURL(originalUrl);
        reject(err);
      }
    };

    img.onerror = (err) => {
      URL.revokeObjectURL(originalUrl);
      reject(err);
    };

    img.src = originalUrl;
  });
}
