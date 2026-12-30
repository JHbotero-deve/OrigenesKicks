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

        // MOTOR DE MEJORA AUTOMÁTICA PRO PARA CÁMARAS BÁSICAS
        // Corrige automáticamente iluminación, levanta sombras y da contraste profesional
        try {
          const imgData = ctx.getImageData(0, 0, width, height);
          const data = imgData.data;
          let totalLuminance = 0;
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i], g = data[i + 1], b = data[i + 2];
            totalLuminance += 0.299 * r + 0.587 * g + 0.114 * b;
          }
          const avgLuminance = totalLuminance / (data.length / 4);
          const brightnessBoost = avgLuminance < 110 ? 1.18 : avgLuminance < 140 ? 1.10 : 1.03;
          const contrastFactor = 1.15;

          for (let i = 0; i < data.length; i += 4) {
            let r = data[i];
            let g = data[i + 1];
            let b = data[i + 2];

            r = Math.min(255, Math.max(0, ((r - 128) * contrastFactor + 128) * brightnessBoost));
            g = Math.min(255, Math.max(0, ((g - 128) * contrastFactor + 128) * brightnessBoost));
            b = Math.min(255, Math.max(0, ((b - 128) * contrastFactor + 128) * brightnessBoost));

            data[i] = r;
            data[i + 1] = g;
            data[i + 2] = b;
          }
          ctx.putImageData(imgData, 0, 0);
        } catch {
          // Si falla el procesamiento de pixeles, continuar con la imagen original optimizada
        }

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
