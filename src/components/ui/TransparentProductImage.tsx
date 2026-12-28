"use client";

import React, { useEffect, useState } from "react";

interface TransparentProductImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}

const processedCache = new Map<string, string>();

export function TransparentProductImage({ src, alt, className = "", style }: TransparentProductImageProps) {
  const cleanSrc = src || "/placeholder-shoe.svg";
  const [resolved, setResolved] = useState(() => ({ source: cleanSrc, url: processedCache.get(cleanSrc) || cleanSrc }));
  const cachedSrc = processedCache.get(cleanSrc);
  const resolvedSrc = cachedSrc || (resolved.source === cleanSrc ? resolved.url : cleanSrc);

  useEffect(() => {
    if (!cleanSrc || cleanSrc.endsWith(".svg") || cleanSrc.startsWith("data:") || processedCache.has(cleanSrc)) return;

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      try {
        const maxDim = 760;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 400) * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];

        for (const idx of corners) {
          if (data[idx + 3] < 30) {
            processedCache.set(cleanSrc, cleanSrc);
            return;
          }
        }

        let bgR = 0, bgG = 0, bgB = 0;
        for (const idx of corners) {
          bgR += data[idx];
          bgG += data[idx + 1];
          bgB += data[idx + 2];
        }
        bgR /= 4;
        bgG /= 4;
        bgB /= 4;

        let uniformCorners = 0;
        for (const idx of corners) {
          const dist = Math.abs(data[idx] - bgR) + Math.abs(data[idx + 1] - bgG) + Math.abs(data[idx + 2] - bgB);
          if (dist < 65) uniformCorners++;
        }

        if (uniformCorners < 3) {
          processedCache.set(cleanSrc, cleanSrc);
          return;
        }

        const visited = new Uint8Array(w * h);
        const stack = new Int32Array(w * h);
        let top = 0;
        const pushIfBg = (x: number, y: number) => {
          const pos = y * w + x;
          if (visited[pos]) return;
          const p = pos * 4;
          const dist = Math.abs(data[p] - bgR) + Math.abs(data[p + 1] - bgG) + Math.abs(data[p + 2] - bgB);
          if (dist < 82) {
            visited[pos] = 1;
            stack[top++] = pos;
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

        while (top > 0) {
          const pos = stack[--top];
          const p = pos * 4;
          data[p + 3] = 0;
          const x = pos % w;
          const y = (pos - x) / w;
          if (x > 0) pushIfBg(x - 1, y);
          if (x < w - 1) pushIfBg(x + 1, y);
          if (y > 0) pushIfBg(x, y - 1);
          if (y < h - 1) pushIfBg(x, y + 1);
        }

        ctx.putImageData(imageData, 0, 0);
        const outUrl = canvas.toDataURL("image/webp", 0.92);
        processedCache.set(cleanSrc, outUrl);
        if (!cancelled) setResolved({ source: cleanSrc, url: outUrl });
      } catch {
        processedCache.set(cleanSrc, cleanSrc);
        if (!cancelled) setResolved({ source: cleanSrc, url: cleanSrc });
      }
    };
    img.onerror = () => {
      processedCache.set(cleanSrc, cleanSrc);
      if (!cancelled) setResolved({ source: cleanSrc, url: cleanSrc });
    };
    img.src = cleanSrc;

    return () => {
      cancelled = true;
    };
  }, [cleanSrc]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolvedSrc}
      alt={alt}
      style={style}
      loading="lazy"
      className={`select-none object-contain ${className}`}
    />
  );
}
