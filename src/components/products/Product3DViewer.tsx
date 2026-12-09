"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, Play, Pause, Rotate3d } from "lucide-react";
import { PublicImage } from "@/components/ui/PublicImage";

interface Props {
  modelUrl?: string | null;
  posterUrl?: string;
  productName?: string;
  className?: string;
  compact?: boolean;
  seamless?: boolean;
}

export const Product3DViewer: React.FC<Props> = ({
  modelUrl,
  posterUrl,
  productName,
  className = "",
  compact = false,
  seamless = false,
}) => {
  const [failedModelUrl, setFailedModelUrl] = useState<string | null>(null);
  const [loadedModelUrl, setLoadedModelUrl] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [videoPlaying, setVideoPlaying] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const modelViewerRef = useRef<HTMLElement>(null);
  const dragStart = useRef<{ x: number; time: number } | null>(null);
  const resolvedModelUrl = modelUrl?.trim();
  const isVideo360 = /\.(mp4|webm)(?:$|[?#])/i.test(resolvedModelUrl ?? "");
  const failed = !!resolvedModelUrl && failedModelUrl === resolvedModelUrl;
  const modelReady = !!resolvedModelUrl && loadedModelUrl === resolvedModelUrl;

  useEffect(() => {
    const el = modelViewerRef.current;
    if (!el || !resolvedModelUrl || isVideo360) return;

    const handleLoad = () => setLoadedModelUrl(resolvedModelUrl);
    const handleError = () => setFailedModelUrl(resolvedModelUrl);

    el.addEventListener("load", handleLoad);
    el.addEventListener("error", handleError);

    return () => {
      el.removeEventListener("load", handleLoad);
      el.removeEventListener("error", handleError);
    };
  }, [resolvedModelUrl, isVideo360]);

  const stageBaseClass = seamless
    ? "bg-transparent border-0 rounded-none"
    : "bg-[radial-gradient(circle_at_50%_45%,_rgba(34,211,238,0.18),_rgba(16,185,129,0.1)_45%,_#060b16_85%)] border border-slate-800/80 rounded-3xl";

  const heightClass = compact
    ? "h-full min-h-[220px]"
    : "h-[min(68vh,540px)] min-h-[300px]";

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    const video = videoRef.current;
    if (!video || !video.duration) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}
    dragStart.current = { x: event.clientX, time: video.currentTime };
    video.pause();
    setVideoPlaying(false);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video || !dragStart.current || !video.duration) return;
    const width = event.currentTarget.getBoundingClientRect().width || 1;
    const offset = ((dragStart.current.x - event.clientX) / width) * video.duration;
    video.currentTime = ((dragStart.current.time + offset) % video.duration + video.duration) % video.duration;
  };

  const toggleVideo = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      try {
        await video.play();
        setVideoPlaying(true);
      } catch {
        setVideoPlaying(false);
      }
    } else {
      video.pause();
      setVideoPlaying(false);
    }
  };

  if (isVideo360 && resolvedModelUrl) {
    return (
      <div
        className={`relative flex w-full items-center justify-center overflow-hidden ${stageBaseClass} ${heightClass} ${className}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => { dragStart.current = null; }}
        onPointerCancel={() => { dragStart.current = null; }}
        style={{ touchAction: "pan-y", cursor: "grab" }}
      >
        {videoFailed ? (
          <div className="relative flex h-full w-full items-center justify-center">
            {posterUrl && (
              <PublicImage
                src={posterUrl}
                alt={productName || "Producto"}
                width={800}
                height={520}
                className="h-full w-full object-cover"
                sizes="(max-width: 768px) 100vw, 800px"
              />
            )}
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              src={resolvedModelUrl}
              poster={posterUrl || undefined}
              muted
              loop
              autoPlay
              playsInline
              preload="metadata"
              draggable={false}
              onPlay={() => setVideoPlaying(true)}
              onPause={() => setVideoPlaying(false)}
              onError={() => setVideoFailed(true)}
              className="pointer-events-none h-full w-full select-none object-cover"
            />
            {!compact && (
              <div className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-white/15 bg-slate-950/75 px-3 py-1.5 text-[10px] font-semibold text-slate-200 backdrop-blur-md">
                Arrastra para girar · {videoPlaying ? "Giro automático" : "Pausado"}
              </div>
            )}
            <button
              type="button"
              onClick={toggleVideo}
              className="absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1 rounded-full border border-[#b6f23a]/40 bg-slate-950/85 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#b6f23a] shadow-lg backdrop-blur-md transition hover:bg-[#b6f23a] hover:text-slate-950"
              aria-label={videoPlaying ? "Pausar giro 360" : "Reproducir giro 360"}
            >
              {videoPlaying ? <Pause size={11} /> : <Play size={11} />}
              {compact ? "360°" : videoPlaying ? "Pausar" : "Girar"}
            </button>
          </>
        )}
      </div>
    );
  }

  if (!resolvedModelUrl || failed) {
    return (
      <div className={`relative flex w-full items-center justify-center overflow-hidden ${stageBaseClass} ${heightClass} ${className}`}>
        {posterUrl && (
          <PublicImage
            src={posterUrl}
            alt={productName || "Producto"}
            width={800}
            height={520}
            className="h-full w-full object-cover opacity-95"
            sizes="(max-width: 768px) 100vw, 800px"
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden ${stageBaseClass} ${heightClass} ${className}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <model-viewer
        ref={modelViewerRef}
        src={resolvedModelUrl}
        alt={`Modelo 3D de ${productName || "calzado"}`}
        auto-rotate={autoRotate ? "" : undefined}
        rotation-per-second="18deg"
        camera-controls=""
        ar=""
        ar-modes="webxr scene-viewer quick-look"
        shadow-intensity="1.15"
        shadow-softness="0.85"
        exposure="1.15"
        environment-intensity="0.95"
        camera-orbit="35deg 75deg 105%"
        interaction-prompt="none"
        touch-action="pan-y"
        style={
          {
            width: "100%",
            height: "100%",
            background: "transparent",
            display: "block",
            "--poster-color": "transparent",
          } as React.CSSProperties
        }
      >
        <div slot="poster" className="flex h-full w-full items-center justify-center bg-transparent">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-slate-950/80 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-cyan-300 backdrop-blur-md">
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-cyan-300 border-t-transparent" />
            Cargando 3D...
          </div>
        </div>
      </model-viewer>

      {!compact && (
        <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-slate-950/80 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-300 backdrop-blur-md">
          <Rotate3d size={12} /> {modelReady ? "360° Interactivo" : "Preparando 3D..."}
        </div>
      )}

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setAutoRotate((previous) => !previous);
        }}
        className="absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#b6f23a]/40 bg-slate-950/85 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#b6f23a] shadow-lg backdrop-blur-md transition hover:bg-[#b6f23a] hover:text-slate-950"
        aria-label={autoRotate ? "Pausar giro automático" : "Activar giro suave"}
      >
        <RotateCcw size={11} />
        {compact ? (autoRotate ? "Auto" : "Girar") : autoRotate ? "Pausar giro" : "Girar suave"}
      </button>

      {!compact && (
        <div className="pointer-events-none bottom-3 left-3 hidden rounded-full border border-white/10 bg-slate-950/75 px-3.5 py-1.5 text-[10px] font-semibold tracking-wide text-slate-200 backdrop-blur-md sm:absolute sm:inline-block">
          Arrastra el zapato para girarlo 360° · Zoom con rueda o pellizco
        </div>
      )}
    </div>
  );
};
