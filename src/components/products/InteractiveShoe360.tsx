"use client";

import React, { useRef, useState } from "react";
import { Rotate3d, ZoomIn, ZoomOut, RefreshCw } from "lucide-react";
import { TransparentProductImage } from "@/components/ui/TransparentProductImage";

interface InteractiveShoe360Props {
  imageUrl: string;
  productName: string;
}

export function InteractiveShoe360({ imageUrl, productName }: InteractiveShoe360Props) {
  const [rotY, setRotY] = useState(-12);
  const [rotX, setRotX] = useState(6);
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const lastPos = useRef<{ x: number; y: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    lastPos.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !lastPos.current) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    lastPos.current = { x: e.clientX, y: e.clientY };
    setRotY((prev) => prev + dx * 0.65);
    setRotX((prev) => Math.max(-35, Math.min(35, prev - dy * 0.45)));
  };

  const handlePointerUp = () => {
    setDragging(false);
    lastPos.current = null;
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="relative flex h-[340px] w-full cursor-grab select-none items-center justify-center overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#0e2030] via-[#0a1322] to-[#070b14] active:cursor-grabbing sm:h-[440px]"
    >
      {/* Halo de iluminacion y piso 3D */}
      <div className="pointer-events-none absolute h-64 w-64 rounded-full bg-cyan-400/15 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 h-10 w-64 rounded-full bg-black/75 blur-xl" />

      <div
        style={{
          transform: `perspective(1100px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale(${zoom})`,
          transition: dragging ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          transformStyle: "preserve-3d",
        }}
        className="flex h-full w-full items-center justify-center p-6"
      >
        <TransparentProductImage
          src={imageUrl || "/placeholder-shoe.svg"}
          alt={productName}
          className="max-h-[280px] w-auto object-contain drop-shadow-[0_28px_32px_rgba(0,0,0,0.85)] sm:max-h-[360px]"
        />
      </div>

      {/* Controles tactiles 360 */}
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/80 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-[#b6f23a] backdrop-blur-md">
          <Rotate3d size={14} /> Arrastra para mover 360°
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setZoom((z) => Math.max(0.8, +(z - 0.15).toFixed(2))); }}
            aria-label="Alejar"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-slate-950/80 text-slate-200 hover:border-[#b6f23a] hover:text-[#b6f23a]"
          >
            <ZoomOut size={14} />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2))); }}
            aria-label="Acercar"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-slate-950/80 text-slate-200 hover:border-[#b6f23a] hover:text-[#b6f23a]"
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setRotX(6); setRotY(-12); setZoom(1); }}
            aria-label="Centrar vista"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-slate-950/80 text-slate-200 hover:border-cyan-400 hover:text-cyan-300"
          >
            <RefreshCw size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}