"use client";

import React, { useEffect, useState } from "react";

interface TransparentProductImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function TransparentProductImage({ src, alt, className = "" }: TransparentProductImageProps) {
  const [processedSrc, setProcessedSrc] = useState<string>(src);

  useEffect(() => {
    if (!src || src.startsWith("data:image/png") || src.endsWith(".svg")) {
      setProcessedSrc(src);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      if (cancelled) return;
      try {
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        // Muestrear las 4 esquinas para detectar el color del fondo solido
        const samplePoints = [
          [2, 2],
          [w - 3, 2],
          [2, h - 3],
          [w - 3, h - 3],
          [Math.floor(w / 2), 2],
        ];

        let rSum = 0, gSum = 0, bSum = 0, count = 0;
        for (const [sx, sy] of samplePoints) {
          if (sx >= 0 && sx < w && sy >= 0 && sy < h) {
            const idx = (sy * w + sx) * 4;
            if (data[idx + 3] < 200) {
              // Ya tiene transparencia real
              setProcessedSrc(src);
              return;
            }
            rSum += data[idx];
            gSum += data[idx + 1];
            bSum += data[idx + 2];
            count++;
          }
        }

        const bgR = rSum / count;
        const bgG = gSum / count;
        const bgB = bSum / count;

        // Flood-fill desde los bordes para borrar solo el fondo conectado sin tocar detalles internos del tenis
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const tolerance = 58;
        const softEdge = 76;

        const colorDist = (idx: number) => {
          const dr = data[idx] - bgR;
          const dg = data[idx + 1] - bgG;
          const db = data[idx + 2] - bgB;
          return Math.sqrt(dr * dr + dg * dg + db * db);
        };

        const pushIfBg = (x: number, y: number) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const pos = y * w + x;
          if (visited[pos]) return;
          const dist = colorDist(pos * 4);
          if (dist <= softEdge) {
            visited[pos] = 1;
            queue[tail++] = pos;
          }
        };

        for (let x = 0; x < w; x++) {
          pushIfBg(x, 0);
          pushIfBg(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          pushIfBg(0, y);
          pushIfBg(w - 1, y);
        }

        while (head < tail) {
          const pos = queue[head++];
          const px = pos % w;
          const py = (pos - px) / w;
          const idx = pos * 4;
          const dist = colorDist(idx);

          if (dist <= tolerance) {
            data[idx + 3] = 0;
          } else {
            const alphaFactor = (dist - tolerance) / (softEdge - tolerance);
            data[idx + 3] = Math.round(data[idx + 3] * Math.max(0, Math.min(1, alphaFactor)));
          }

          pushIfBg(px + 1, py);
          pushIfBg(px - 1, py);
          pushIfBg(px, py + 1);
          pushIfBg(px, py - 1);
        }

        ctx.putImageData(imageData, 0, 0);
        const resultUrl = canvas.toDataURL("image/png");
        if (!cancelled) {
          setProcessedSrc(resultUrl);
        }
      } catch {
        if (!cancelled) setProcessedSrc(src);
      }
    };

    img.onerror = () => {
      if (!cancelled) setProcessedSrc(src);
    };

    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={processedSrc} alt={alt} className={className} />
  );
}