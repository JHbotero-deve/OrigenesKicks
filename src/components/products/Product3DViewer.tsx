"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, Play, Pause, Rotate3d, ZoomIn, Sparkles, ShieldCheck, Zap } from "lucide-react";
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

  // Interactive 360 Photo Turntable state (when no 3D glb model is provided)
  const [rotationY, setRotationY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragTurntableStartX = useRef(0);
  const [autoRotateAngle, setAutoRotateAngle] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [hotspotsVisible, setHotspotsVisible] = useState(true);

  const resolvedModelUrl = modelUrl?.trim();
  const isVideo360 = /\.(mp4|webm)(?:$|[?#])/i.test(resolvedModelUrl ?? "");
  const isGlb3D = /\.glb|\.gltf/i.test(resolvedModelUrl ?? "");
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

  // Auto-spin animation for 360 photo turntable
  useEffect(() => {
    if (!autoRotate || resolvedModelUrl) return;
    const interval = setInterval(() => {
      setAutoRotateAngle((prev) => (prev + 0.5) % 360);
    }, 30);
    return () => clearInterval(interval);
  }, [autoRotate, resolvedModelUrl]);

  const stageBaseClass = seamless
    ? "bg-transparent border-0 rounded-none"
    : "bg-[radial-gradient(circle_at_50%_45%,_rgba(34,211,238,0.22),_rgba(16,185,129,0.14)_50%,_#060a14_90%)] border border-cyan-400/30 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.6)]";

  const heightClass = compact
    ? "h-full min-h-[220px]"
    : "h-[min(68vh,540px)] min-h-[300px]";

  // Turntable pointer handlers for product images (Glimpsey 360 experience)
  const handleTurntablePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    setIsDragging(true);
    dragTurntableStartX.current = event.clientX;
    setAutoRotate(false);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}
  };

  const handleTurntablePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const deltaX = event.clientX - dragTurntableStartX.current;
    dragTurntableStartX.current = event.clientX;
    setRotationY((prev) => prev + deltaX * 0.8);
  };

  const handleTurntablePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(false);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {}
  };

  const handlePointerDownVideo = (event: React.PointerEvent<HTMLDivElement>) => {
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

  const handlePointerMoveVideo = (event: React.PointerEvent<HTMLDivElement>) => {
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

  // 1. Video 360 viewer
  if (isVideo360 && resolvedModelUrl) {
    return (
      <div
        className={`relative flex w-full items-center justify-center overflow-hidden ${stageBaseClass} ${heightClass} ${className}`}
        onPointerDown={handlePointerDownVideo}
        onPointerMove={handlePointerMoveVideo}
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

  // 2. 3D Model Viewer (.glb / .gltf)
  if (isGlb3D && resolvedModelUrl && !failed) {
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
      </div>
    );
  }

  // 3. Immersive 360° Interactive Turntable & Hotspot Viewer for Product Images (Image 3 Style)
  const effectiveRotation = rotationY + (autoRotate ? autoRotateAngle : 0);

  return (
    <div
      className={`relative flex w-full items-center justify-center overflow-hidden ${stageBaseClass} ${heightClass} ${className}`}
      onPointerDown={handleTurntablePointerDown}
      onPointerMove={handleTurntablePointerMove}
      onPointerUp={handleTurntablePointerUp}
      onPointerCancel={handleTurntablePointerUp}
      style={{ touchAction: "pan-y", cursor: isDragging ? "grabbing" : "grab" }}
    >
      {/* Background neon ambient glow ring */}
      <div className="pointer-events-none absolute inset-x-12 bottom-6 h-10 rounded-full bg-cyan-400/20 blur-2xl" />
      <div className="pointer-events-none absolute inset-x-16 bottom-7 h-3 rounded-full border border-cyan-300/30" />

      {/* Top 360 badge */}
      {!compact && (
        <div className="pointer-events-none absolute left-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-slate-950/80 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-300 backdrop-blur-md shadow">
          <Rotate3d size={12} className="animate-pulse text-[#b6f23a]" /> 360° Interactivo · Arrastra
        </div>
      )}

      {/* Glimpsey-style Interactive Hotspot Badges (Image 3) */}
      {!compact && hotspotsVisible && (
        <>
          <div className="pointer-events-none absolute left-6 top-1/4 z-20 hidden rounded-xl border border-cyan-400/30 bg-slate-950/80 px-3 py-1.5 backdrop-blur-md sm:block animate-bounce">
            <p className="flex items-center gap-1 text-[10px] font-black uppercase text-cyan-300">
              <Sparkles size={11} /> Amortiguación Pro
            </p>
            <p className="text-[9px] text-slate-300">Confort y retorno de energía</p>
          </div>

          <div className="pointer-events-none absolute right-6 top-1/3 z-20 hidden rounded-xl border border-[#b6f23a]/30 bg-slate-950/80 px-3 py-1.5 backdrop-blur-md sm:block">
            <p className="flex items-center gap-1 text-[10px] font-black uppercase text-[#b6f23a]">
              <Zap size={11} /> Material Nacional
            </p>
            <p className="text-[9px] text-slate-300">Alta durabilidad urbana</p>
          </div>
        </>
      )}

      {/* Rotating 360 Product Image Stage */}
      <div
        className="relative flex h-full w-full items-center justify-center p-4 transition-transform duration-100 ease-out select-none"
        style={{
          transform: `perspective(1000px) rotateY(${effectiveRotation}deg) scale(${zoomLevel})`,
          transformStyle: "preserve-3d",
        }}
      >
        <PublicImage
          src={posterUrl || "/placeholder-shoe.svg"}
          alt={productName || "Calzado 360°"}
          width={900}
          height={700}
          className="max-h-full max-w-full object-contain filter drop-shadow-[0_25px_30px_rgba(0,0,0,0.7)] select-none pointer-events-none"
          sizes="(max-width: 768px) 100vw, 800px"
        />
      </div>

      {/* Bottom Control HUD (Glimpsey style: Rotate, Zoom, Hotspots, Pause/Play) */}
      <div className="absolute bottom-3 right-3 z-20 flex items-center gap-2">
        {!compact && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setHotspotsVisible((prev) => !prev);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 bg-slate-950/85 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300 shadow-lg backdrop-blur-md transition hover:bg-cyan-400 hover:text-slate-950"
            title="Alternar puntos clave"
          >
            <Sparkles size={11} /> {hotspotsVisible ? "Ocultar Puntos" : "Ver Puntos"}
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setZoomLevel((prev) => (prev === 1 ? 1.25 : 1));
          }}
          className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-slate-950/85 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-200 shadow-lg backdrop-blur-md transition hover:border-[#b6f23a] hover:text-[#b6f23a]"
          title="Zoom"
        >
          <ZoomIn size={11} /> {zoomLevel > 1 ? "1x" : "Zoom"}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setAutoRotate((prev) => !prev);
          }}
          className="inline-flex items-center gap-1 rounded-full border border-[#b6f23a]/50 bg-slate-950/85 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#b6f23a] shadow-lg backdrop-blur-md transition hover:bg-[#b6f23a] hover:text-slate-950"
          aria-label={autoRotate ? "Pausar giro automático" : "Iniciar giro automático"}
        >
          {autoRotate ? <Pause size={11} /> : <Play size={11} />}
          {autoRotate ? "Pausar giro" : "Girar suave"}
        </button>
      </div>

      {!compact && (
        <div className="pointer-events-none absolute bottom-3 left-3 hidden rounded-full border border-white/10 bg-slate-950/75 px-3.5 py-1.5 text-[10px] font-semibold text-slate-200 backdrop-blur-md sm:inline-block">
          Arrastra para rotar 360° · Rueda o botones para zoom
        </div>
      )}
    </div>
  );
};
