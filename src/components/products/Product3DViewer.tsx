"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { PublicImage } from "@/components/ui/PublicImage";

interface Props {
  modelUrl?: string | null;
  posterUrl?: string;
  productName?: string;
  className?: string;
  compact?: boolean;
}

export const Product3DViewer: React.FC<Props> = ({
  modelUrl,
  posterUrl,
  productName,
  className = "",
  compact = false,
}) => {
  const [failedModelUrl, setFailedModelUrl] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const resolvedModelUrl = modelUrl?.trim();

  const failed = !!resolvedModelUrl && failedModelUrl === resolvedModelUrl;

  if (!resolvedModelUrl || failed) {
    return (
      <div className={`relative flex w-full items-center justify-center overflow-hidden rounded-3xl bg-[#f4f2ee] p-6 ${compact ? "min-h-[220px]" : "min-h-[320px]"} ${className}`}>
        {posterUrl && (
          <PublicImage
            src={posterUrl}
            alt={productName || "Producto"}
            width={800}
            height={520}
            className="h-full max-h-[480px] w-full object-contain opacity-90"
            sizes="(max-width: 768px) 100vw, 800px"
          />
        )}
        <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-stone-200 bg-white/95 p-3 text-center shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-stone-800">
            Vista fotográfica activa
          </p>
          <p className="mt-0.5 text-[10px] text-stone-500">
            {!resolvedModelUrl
              ? "Este producto todavía no tiene un modelo 3D propio."
              : "No se pudo cargar el modelo 3D. Puedes seguir consultando el producto en fotografía."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full overflow-hidden rounded-3xl bg-[#f4f2ee] ${compact ? "h-full min-h-[220px]" : "h-[min(72vh,540px)] min-h-[320px]"} ${className}`}>
      <model-viewer
        src={resolvedModelUrl}
        poster={posterUrl || undefined}
        alt={`Modelo 3D de ${productName || "calzado"}`}
        auto-rotate={autoRotate ? "" : undefined}
        rotation-per-second="10deg"
        camera-controls
        shadow-intensity="0.75"
        shadow-softness="0.9"
        exposure="0.82"
        environment-intensity="0.75"
        camera-orbit="0deg 76deg 2.8m"
        interaction-prompt="none"
        touch-action="pan-y"
        onError={() => setFailedModelUrl(resolvedModelUrl || null)}
        style={{ width: "100%", height: "100%", background: "transparent" }}
      />
      <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-stone-900/85 px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-stone-100">
        360° Suave
      </div>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setAutoRotate((previous) => !previous);
        }}
        className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-stone-300/90 bg-white/90 px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-stone-800 shadow-sm transition hover:bg-stone-900 hover:text-white"
        aria-label={autoRotate ? "Pausar giro automático" : "Activar giro suave"}
      >
        <RotateCcw size={12} />
        {autoRotate ? "Pausar giro" : "Girar suave"}
      </button>
      {!compact && (
        <div className="pointer-events-none bottom-3 left-3 hidden rounded-full bg-stone-900/75 px-3.5 py-1.5 text-[9px] font-semibold tracking-wide text-stone-200 sm:absolute sm:inline-block">
          Arrastra para mover · Rueda o pellizca para zoom
        </div>
      )}
    </div>
  );
};
