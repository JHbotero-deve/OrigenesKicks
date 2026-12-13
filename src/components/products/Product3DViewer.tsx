"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, ZoomIn, ZoomOut, MoveHorizontal } from "lucide-react";
import { TransparentProductImage } from "@/components/ui/TransparentProductImage";

interface Product3DViewerProps {
  modelUrl?: string | null;
  posterUrl?: string | null;
  imageUrl?: string | null;
  productName: string;
  selectedColor?: string;
  compact?: boolean;
  seamless?: boolean;
  className?: string;
}

export const Product3DViewer: React.FC<Product3DViewerProps> = ({
  modelUrl,
  posterUrl,
  imageUrl,
  productName,
  compact = false,
  seamless = false,
  className = "",
}) => {
  const resolvedModelUrl = modelUrl?.trim() || null;
  const resolvedImage = (posterUrl || imageUrl)?.trim() || "/placeholder-shoe.svg";
  const isVideo360 = /\.(mp4|webm|mov|m4v)(?:$|[?#])/i.test(resolvedModelUrl ?? "");
  const isGlbModel = /\.(glb|gltf)(?:$|[?#])/i.test(resolvedModelUrl ?? "");
  const hasInteractive360 = isVideo360 || isGlbModel;

  const [zoomLevel, setZoomLevel] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setZoomLevel(1);
  }, [resolvedModelUrl, resolvedImage]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isVideo360) return;
    setIsDragging(true);
    startXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (videoRef.current) videoRef.current.pause();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !isVideo360 || !videoRef.current) return;
    const video = videoRef.current;
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    const deltaX = e.clientX - startXRef.current;
    startXRef.current = e.clientX;
    const step = (deltaX / 240) * video.duration;
    let nextTime = (video.currentTime + step) % video.duration;
    if (nextTime < 0) nextTime += video.duration;
    video.currentTime = nextTime;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden select-none ${
        seamless
          ? "bg-transparent"
          : "bg-[radial-gradient(circle_at_50%_42%,_rgba(34,211,238,0.16),_rgba(12,21,38,0.6)_54%,_#070c17_96%)]"
      } ${compact ? "p-3" : "p-6"} ${
        isVideo360 ? "touch-none cursor-grab active:cursor-grabbing" : "touch-pan-y"
      } ${className}`}
    >
      {/* Línea estética trasera de estudio */}
      <div className="pointer-events-none absolute inset-x-0 top-[56%] h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent" />
      <div className="pointer-events-none absolute inset-x-10 top-[56%] h-12 -translate-y-1/2 rounded-full bg-cyan-400/10 blur-2xl" />
      {!compact && (
        <div className="pointer-events-none absolute inset-x-14 bottom-12 h-5 rounded-full border border-cyan-300/25 bg-[#b6f23a]/5 blur-[1px]" />
      )}

      {isVideo360 && resolvedModelUrl ? (
        <video
          ref={videoRef}
          src={resolvedModelUrl}
          poster={resolvedImage !== "/placeholder-shoe.svg" ? resolvedImage : undefined}
          autoPlay
          loop
          muted
          playsInline
          style={{ transform: `scale(${zoomLevel})` }}
          className="relative z-10 max-h-[85%] max-w-[90%] rounded-2xl object-contain transition-transform duration-150"
        />
      ) : isGlbModel && resolvedModelUrl ? (
        <div className="relative z-10 h-full w-full">
          {React.createElement("model-viewer", {
            src: resolvedModelUrl,
            poster: resolvedImage,
            alt: productName,
            "camera-controls": true,
            "auto-rotate": true,
            "shadow-intensity": "1",
            style: { width: "100%", height: "100%", backgroundColor: "transparent" },
          })}
        </div>
      ) : (
        <TransparentProductImage
          src={resolvedImage}
          alt={productName}
          style={{ transform: `scale(${zoomLevel})` }}
          className={`relative z-10 drop-shadow-[0_24px_30px_rgba(0,0,0,0.72)] transition-transform duration-200 ease-out ${
            compact ? "max-h-[84%] max-w-[88%]" : "max-h-[80%] max-w-[86%]"
          }`}
        />
      )}

      {/* Controles inferiores (solo en vista ampliada/detalle, nunca estorbando en tarjeta compacta) */}
      {!compact && (
        <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between gap-2">
          {hasInteractive360 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-[#070d19]/85 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-cyan-200 backdrop-blur-md">
              <MoveHorizontal size={13} className="text-[#b6f23a]" />
              Desliza para girar 360°
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-[#070d19]/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 backdrop-blur-md">
              Vista de estudio HD
            </span>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setZoomLevel((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))));
              }}
              aria-label="Alejar"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-[#070d19]/85 text-slate-200 transition hover:border-[#b6f23a] hover:text-[#b6f23a]"
            >
              <ZoomOut size={14} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setZoomLevel((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))));
              }}
              aria-label="Acercar"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-[#070d19]/85 text-slate-200 transition hover:border-[#b6f23a] hover:text-[#b6f23a]"
            >
              <ZoomIn size={14} />
            </button>
            {zoomLevel !== 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomLevel(1);
                }}
                aria-label="Restablecer zoom"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-[#070d19]/85 text-[#b6f23a]"
              >
                <RotateCcw size={13} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
