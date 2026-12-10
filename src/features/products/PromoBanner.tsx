"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicImage } from "@/components/ui/PublicImage";
import type { Product } from "@/types/product";

interface PromoBannerProps {
  featuredProducts?: Product[];
}

export const PromoBanner: React.FC<PromoBannerProps> = ({ featuredProducts = [] }) => {
  const showcaseItems = featuredProducts.slice(0, 3);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeItem = showcaseItems[selectedIndex] ?? showcaseItems[0] ?? null;

  const cleanName = (name?: string) =>
    (name || "Orígenes Barrio 01").replace(/^DEMO\s*-\s*/i, "").trim();

  return (
    <section className="relative mb-10 overflow-hidden rounded-[2rem] border border-cyan-300/15 bg-[radial-gradient(circle_at_72%_45%,_#0b4a6f_0%,_#06273d_42%,_#03101c_100%)] px-6 py-8 shadow-[0_30px_80px_rgba(2,10,20,0.75)] sm:px-10 sm:py-12 lg:px-14 lg:py-14">
      {/* Iluminación radial azul petróleo */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-[460px] w-[460px] rounded-full bg-cyan-400/15 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-64 w-96 rounded-full bg-sky-500/10 blur-3xl" />

      <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
        {/* Columna izquierda */}
        <div className="flex flex-col justify-between">
          <div>
            <h1 className="font-['Space_Grotesk'] text-4xl font-black leading-[1.02] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
              Estilo Real
              <span className="block">en Cada</span>
              <span className="block">Paso</span>
            </h1>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-200/85 sm:text-[15px]">
              Nuestros últimos diseños combinan amortiguación superior, confort urbano y acabado impecable. Creados para caminar Medellín con identidad propia.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#catalogo-kicks"
                className="inline-flex items-center gap-2 rounded-full bg-[#b6f23a] px-6 py-3 text-xs font-black tracking-wide text-slate-950 shadow-[0_10px_28px_rgba(182,242,58,0.28)] transition hover:brightness-105"
              >
                Comprar ahora <ArrowRight size={14} />
              </a>
              <Link
                href="/posventa"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-3 text-xs font-bold text-slate-100 backdrop-blur-md transition hover:border-white/30 hover:bg-white/10"
              >
                Rastrear pedido
              </Link>
            </div>
          </div>

          {/* 2 Tarjetas translúcidas inferiores */}
          {showcaseItems.length > 0 && (
            <div className="mt-9 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {showcaseItems.slice(0, 2).map((item, idx) => {
                const base = Number(item.basePrice);
                const disc = item.discountPrice ? Number(item.discountPrice) : null;
                const pctOff =
                  disc && disc < base && base > 0
                    ? Math.round(((base - disc) / base) * 100)
                    : 15;
                const isSelected = selectedIndex === idx;

                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedIndex(idx)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setSelectedIndex(idx);
                    }}
                    className={`group flex cursor-pointer items-center gap-3.5 rounded-2xl border p-3.5 backdrop-blur-md transition-all ${
                      isSelected
                        ? "border-white/25 bg-white/[0.11] shadow-[0_12px_32px_rgba(0,0,0,0.28)]"
                        : "border-white/10 bg-white/[0.06] hover:border-white/20 hover:bg-white/[0.09]"
                    }`}
                  >
                    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                      <PublicImage
                        src={item.imageUrl || "/placeholder-shoe.svg"}
                        alt={cleanName(item.name)}
                        width={96}
                        height={96}
                        className="h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-110"
                        sizes="64px"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-xs font-bold leading-snug text-white">
                        {cleanName(item.name)}
                      </p>
                      <p className="mt-1 text-xs font-extrabold italic text-[#b6f23a]">
                        {pctOff}% OFF
                      </p>
                      <a
                        href="#catalogo-kicks"
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1.5 inline-block rounded-full bg-[#b6f23a] px-3 py-0.5 text-[10px] font-black text-slate-950 transition hover:brightness-105"
                      >
                        Comprar
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Columna derecha: Producto flotando directamente sobre el fondo azul petróleo (sin cajas) */}
        <div className="flex flex-col items-center justify-center">
          <div className="relative flex h-[290px] w-full max-w-[460px] items-center justify-center sm:h-[370px]">
            <div className="pointer-events-none absolute h-72 w-72 rounded-full bg-cyan-300/20 blur-3xl" />

            {activeItem ? (
              <PublicImage
                src={activeItem.imageUrl || "/placeholder-shoe.svg"}
                alt={cleanName(activeItem.name)}
                width={850}
                height={850}
                className="relative z-10 max-h-full max-w-full object-contain drop-shadow-[0_32px_38px_rgba(0,0,0,0.75)] transition-transform duration-500 hover:scale-105"
                sizes="(max-width: 768px) 90vw, 460px"
              />
            ) : null}
          </div>

          {/* 3 Miniaturas inferiores flotantes */}
          {showcaseItems.length > 1 && (
            <div className="mt-4 flex items-center justify-center gap-3">
              {showcaseItems.map((item, idx) => {
                const active = selectedIndex === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    aria-label={`Ver ${cleanName(item.name)}`}
                    className={`flex h-16 w-16 items-center justify-center rounded-2xl border p-1.5 backdrop-blur-md transition-all sm:h-[72px] sm:w-[72px] ${
                      active
                        ? "scale-105 border-white/40 bg-white/15 shadow-lg"
                        : "border-white/10 bg-white/[0.06] opacity-75 hover:opacity-100"
                    }`}
                  >
                    <PublicImage
                      src={item.imageUrl || "/placeholder-shoe.svg"}
                      alt={cleanName(item.name)}
                      width={80}
                      height={80}
                      className="h-full w-full object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]"
                      sizes="72px"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};