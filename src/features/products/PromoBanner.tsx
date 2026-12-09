"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Rotate3d, ShieldCheck, Sparkles, Truck, Zap } from "lucide-react";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import { PublicImage } from "@/components/ui/PublicImage";
import { SAMPLE_3D_SHOE_MODEL } from "@/lib/demo-products";
import { getProductModel3dUrl } from "@/lib/product-media";
import type { Product } from "@/types/product";

interface PromoBannerProps {
  featuredProducts?: Product[];
}

export const PromoBanner: React.FC<PromoBannerProps> = ({ featuredProducts = [] }) => {
  const showcaseItems = featuredProducts.slice(0, 3);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeItem = showcaseItems[selectedIndex] ?? showcaseItems[0] ?? null;

  const activeModelUrl =
    getProductModel3dUrl(activeItem?.model3dUrl) || SAMPLE_3D_SHOE_MODEL;
  const activeName = activeItem?.name || "Orígenes Urban 360°";

  return (
    <section className="relative mb-8 overflow-hidden rounded-[1.75rem] border border-cyan-400/20 bg-[radial-gradient(circle_at_75%_35%,_rgba(34,211,238,0.20),_transparent_48%),radial-gradient(circle_at_15%_20%,_rgba(182,242,58,0.14),_transparent_42%),linear-gradient(135deg,_#051627_0%,_#091426_50%,_#060a14_100%)] p-5 shadow-[0_28px_70px_rgba(0,0,0,0.55)] sm:rounded-[2.25rem] sm:p-8 lg:p-10">
      <div className="relative z-10 grid items-center gap-6 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10">
        {/* Left Column — Aurexa editorial hero + compact promo cards */}
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#b6f23a]/35 bg-[#b6f23a]/10 px-3.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#b6f23a]">
            <Sparkles size={12} />
            Medellín · Colección 360°
          </div>

          <h1 className="mt-4 font-['Space_Grotesk'] text-3xl font-black uppercase leading-[0.95] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Estilo real{" "}
            <span className="block bg-gradient-to-r from-[#b6f23a] via-emerald-300 to-cyan-300 bg-clip-text text-transparent">
              para cada paso
            </span>
          </h1>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300 sm:text-base">
            Gira cada par en 360° directamente antes de elegir talla. Pide sin crear cuenta y paga al recibir en el Valle de Aburrá.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href="#catalogo-kicks"
              className="inline-flex items-center gap-2 rounded-full bg-[#b6f23a] px-6 py-3 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_8px_28px_rgba(182,242,58,0.3)] transition hover:brightness-105"
            >
              Ver catálogo <ArrowRight size={15} />
            </a>
            <Link
              href="/posventa"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-200 backdrop-blur-md transition hover:border-cyan-400/60 hover:text-white"
            >
              Rastrear pedido
            </Link>
          </div>

          {/* 2 Compact Glass Promo Cards (Aurexa style) */}
          {showcaseItems.length > 0 && (
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {showcaseItems.slice(0, 2).map((item, idx) => {
                const base = Number(item.basePrice);
                const disc = item.discountPrice ? Number(item.discountPrice) : null;
                const finalPrice = disc && disc < base ? disc : base;
                const pctOff = disc && disc < base && base > 0 ? Math.round(((base - disc) / base) * 100) : 0;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`flex items-center gap-3 rounded-2xl border p-3 text-left backdrop-blur-md transition ${
                      selectedIndex === idx
                        ? "border-[#b6f23a]/70 bg-white/10 shadow-[0_0_24px_rgba(182,242,58,0.15)]"
                        : "border-white/10 bg-white/5 hover:border-white/25"
                    }`}
                  >
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-cyan-500/20 to-emerald-500/10">
                      <PublicImage
                        src={item.imageUrl || "/placeholder-shoe.svg"}
                        alt={item.name}
                        width={96}
                        height={96}
                        className="h-full w-full object-cover"
                        sizes="56px"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-black uppercase text-white">{item.name}</p>
                      <p className="mt-0.5 text-xs font-black text-[#b6f23a]">
                        {pctOff > 0 ? `${pctOff}% OFF · ` : ""}${finalPrice.toLocaleString("es-CO")}
                      </p>
                      <span className="mt-1 inline-block rounded-full bg-[#b6f23a] px-2.5 py-0.5 text-[9px] font-black uppercase text-slate-950">
                        Ver en 3D
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column — Glimpsey-style Live Interactive 3D Shoe Stage */}
        <div className="relative">
          <div className="relative h-[300px] w-full overflow-hidden rounded-[1.75rem] border border-cyan-400/20 bg-[radial-gradient(circle_at_50%_45%,_rgba(34,211,238,0.22),_rgba(16,185,129,0.12)_50%,_rgba(4,9,18,0.65)_90%)] sm:h-[380px] lg:h-[430px]">
            {/* Floating Glimpsey callout badges */}
            <div className="pointer-events-none absolute left-3 top-3 z-20 hidden rounded-xl border border-white/15 bg-slate-950/70 px-3 py-2 backdrop-blur-md sm:block">
              <p className="flex items-center gap-1.5 text-[10px] font-black uppercase text-cyan-300">
                <Zap size={12} /> Amortiguación Pro
              </p>
              <p className="text-[10px] text-slate-300">Comodidad todo el día</p>
            </div>

            <div className="pointer-events-none absolute right-3 top-3 z-20 rounded-xl border border-white/15 bg-slate-950/70 px-3 py-1.5 backdrop-blur-md">
              <p className="flex items-center gap-1.5 text-[10px] font-black uppercase text-[#b6f23a]">
                <Rotate3d size={12} /> Arrastra 360°
              </p>
            </div>

            <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden rounded-xl border border-white/15 bg-slate-950/70 px-3 py-2 backdrop-blur-md sm:block">
              <p className="flex items-center gap-1.5 text-[10px] font-black uppercase text-emerald-300">
                <Truck size={12} /> Contra-entrega
              </p>
              <p className="flex items-center gap-1 text-[10px] text-slate-300">
                <ShieldCheck size={11} /> Calidad nacional
              </p>
            </div>

            <Product3DViewer
              modelUrl={activeModelUrl}
              posterUrl={activeItem?.imageUrl ?? undefined}
              productName={activeName}
              compact
              seamless
              className="!h-full !min-h-0"
            />
          </div>

          {/* Aurexa-style mini selector thumbnails */}
          {showcaseItems.length > 1 && (
            <div className="mt-3 flex items-center justify-center gap-2.5 lg:justify-end">
              {showcaseItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  aria-label={`Mostrar ${item.name} en 3D`}
                  className={`h-14 w-16 overflow-hidden rounded-xl border transition ${
                    selectedIndex === idx
                      ? "border-[#b6f23a] ring-2 ring-[#b6f23a]/30 scale-105"
                      : "border-white/15 opacity-70 hover:opacity-100"
                  }`}
                >
                  <PublicImage
                    src={item.imageUrl || "/placeholder-shoe.svg"}
                    alt={item.name}
                    width={96}
                    height={84}
                    className="h-full w-full object-cover"
                    sizes="64px"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
