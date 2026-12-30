"use client";

import React, { useState } from "react";
import { TransparentProductImage } from "@/components/ui/TransparentProductImage";
import type { Product } from "@/types/product";

interface PromoBannerProps {
  featuredProducts?: Product[];
}

export const PromoBanner: React.FC<PromoBannerProps> = ({ featuredProducts = [] }) => {
  const showcaseItems = featuredProducts.slice(0, 4);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeItem = showcaseItems[selectedIndex] ?? showcaseItems[0] ?? null;

  const cleanName = (name?: string) =>
    (name || "Orígenes Kicks").replace(/^DEMO\s*-\s*/i, "").trim();

  return (
    <section className="relative isolate overflow-hidden rounded-[2rem] border border-cyan-500/25 bg-gradient-to-br from-[#070d1a] via-[#09152b] to-[#040812] px-6 py-8 text-white shadow-[0_30px_90px_rgba(2,10,25,0.85)] backdrop-blur-2xl sm:px-10 sm:py-12 lg:px-14 lg:py-14">
      {/* Glow Effects */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-96 w-96 rounded-full bg-cyan-400/15 blur-[120px]" />
      <div className="pointer-events-none absolute -left-20 -bottom-20 h-96 w-96 rounded-full bg-[#b6f23a]/10 blur-[120px]" />

      <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
        {/* Columna Izquierda: Identidad de Marca y Selector Elegante */}
        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <span className="inline-block rounded-full border border-[#b6f23a]/30 bg-[#b6f23a]/15 px-3.5 py-1 text-[10px] font-black uppercase tracking-[0.25em] text-[#b6f23a]">
              Orígenes Kicks · Estilo Urbano
            </span>
            <h2 className="font-['Space_Grotesk'] text-3xl font-black uppercase tracking-tight text-white sm:text-4xl lg:text-5xl leading-tight">
              Ingeniería y Confort en Cada Pisada
            </h2>
            <p className="text-xs font-medium text-slate-300 sm:text-sm leading-relaxed max-w-lg">
              Explora nuestra selección exclusiva de siluetas urbanas. Diseños con amortiguación superior, materiales de alta resistencia y acabados impecables para cualquier ocasión.
            </p>
          </div>

          {/* Selector de Modelos Destacados (Limpio y sin precios/botones de compra) */}
          {showcaseItems.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 pt-2">
              {showcaseItems.map((item, idx) => {
                const isSelected = selectedIndex === idx;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`group flex items-center gap-3 rounded-2xl border p-3 text-left transition-all ${
                      isSelected
                        ? "border-[#b6f23a] bg-[#b6f23a]/15 shadow-[0_0_18px_rgba(182,242,58,0.25)] ring-1 ring-[#b6f23a]"
                        : "border-slate-800 bg-[#090e1a]/80 hover:border-slate-700 hover:bg-slate-900"
                    }`}
                  >
                    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-950/60 p-1">
                      <TransparentProductImage
                        src={item.imageUrl || "/placeholder-shoe.svg"}
                        alt={cleanName(item.name)}
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-xs font-black ${isSelected ? "text-[#b6f23a]" : "text-white"}`}>
                        {cleanName(item.name)}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400">
                        {item.category || "Calzado"}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Columna Derecha: Exposición Visual Limpia del Calzado */}
        <div className="flex flex-col items-center justify-center">
          <div className="relative flex aspect-square w-full max-w-[440px] items-center justify-center p-4">
            {/* Sombra de suelo realista */}
            <div className="pointer-events-none absolute bottom-6 h-12 w-[80%] rounded-full bg-black/85 blur-xl" />
            <div className="pointer-events-none absolute bottom-8 h-8 w-[60%] rounded-full bg-cyan-400/20 blur-lg" />

            {activeItem ? (
              <TransparentProductImage
                src={activeItem.imageUrl || "/placeholder-shoe.svg"}
                alt={cleanName(activeItem.name)}
                className="relative z-10 max-h-full max-w-full object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.9)] transition-all duration-500 hover:scale-105"
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
};
