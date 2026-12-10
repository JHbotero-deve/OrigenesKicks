"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import { PublicImage } from "@/components/ui/PublicImage";
import { getProductModel3dUrl } from "@/lib/product-media";
import type { Product } from "@/types/product";

interface PromoBannerProps {
  featuredProducts?: Product[];
}

export const PromoBanner: React.FC<PromoBannerProps> = ({ featuredProducts = [] }) => {
  const showcaseItems = featuredProducts.slice(0, 3);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeItem = showcaseItems[selectedIndex] ?? showcaseItems[0] ?? null;

  const activeModelUrl = getProductModel3dUrl(activeItem?.model3dUrl);
  const activeName = activeItem?.name || "Orígenes Urban 360°";
  const activePrice = Number(activeItem?.basePrice || 0);

  return (
    <section className="relative mb-10 overflow-hidden rounded-[2.5rem] border border-white/10 bg-[radial-gradient(circle_at_70%_25%,_rgba(34,211,238,0.18),_transparent_48%),radial-gradient(circle_at_20%_80%,_rgba(182,242,58,0.12),_transparent_42%),linear-gradient(135deg,_#040d1a_0%,_#02060d_100%)] p-6 shadow-[0_40px_90px_rgba(0,0,0,0.85)] sm:p-10 lg:p-14 w-full">
      <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
        {/* Left Column — AUREXA Editorial Hero + Bottom-Left Glass Cards */}
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#b6f23a]/40 bg-[#b6f23a]/10 px-4 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#b6f23a] backdrop-blur-md">
            <Sparkles size={12} />
            Orígenes Kicks · Selección Directa
          </div>

          <h1 className="font-['Space_Grotesk'] text-4xl font-black uppercase tracking-tighter text-white sm:text-6xl lg:text-7xl leading-[0.95]">
            Estilo real{" "}
            <span className="block bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              sin límites.
            </span>
          </h1>

          <p className="max-w-md text-sm sm:text-base leading-relaxed text-slate-300 font-medium">
            Nuestros últimos diseños combinan comodidad superior, amortiguación avanzada y un acabado impecable. Diseñados para amantes del estilo urbano.
          </p>

          <div className="pt-2">
            <a
              href="#catalogo-kicks"
              className="inline-flex items-center gap-2.5 rounded-full bg-[#b6f23a] px-8 py-4 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_12px_35px_rgba(182,242,58,0.35)] transition-all duration-300 hover:bg-[#a3db32] hover:scale-105"
            >
              Shop Now <ArrowRight size={15} />
            </a>
          </div>

          {/* Bottom-Left 2 Glass Cards (Aurexa style) */}
          {showcaseItems.length > 0 && (
            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {showcaseItems.slice(0, 2).map((item, idx) => {
                const base = Number(item.basePrice);
                const disc = item.discountPrice ? Number(item.discountPrice) : null;
                const finalPrice = disc && disc < base ? disc : base;
                const pctOff = disc && disc < base && base > 0 ? Math.round(((base - disc) / base) * 100) : 44;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left backdrop-blur-xl transition-all duration-300 ${
                      selectedIndex === idx
                        ? "border-[#b6f23a]/70 bg-white/10 shadow-[0_0_25px_rgba(182,242,58,0.2)] scale-[1.02]"
                        : "border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10"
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
                        {pctOff}% OFF
                      </p>
                      <span className="mt-1 inline-block rounded-full bg-[#b6f23a] px-2.5 py-0.5 text-[9px] font-black uppercase text-slate-950">
                        Buy Now
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column — Large Product Stage & Bottom-Right Thumbnail Selectors */}
        <div className="space-y-4">
          <div className="relative h-[320px] w-full overflow-hidden rounded-[2rem] border border-cyan-400/30 bg-[radial-gradient(circle_at_50%_45%,_rgba(34,211,238,0.25),_rgba(16,185,129,0.12)_50%,_rgba(4,9,18,0.85)_90%)] shadow-[0_25px_60px_rgba(0,0,0,0.7)] sm:h-[400px] lg:h-[430px]">
            {/* Soft floor glow reflection */}
            <div className="pointer-events-none absolute inset-x-12 bottom-6 h-12 rounded-full bg-cyan-400/20 blur-2xl" />
            <div className="pointer-events-none absolute inset-x-16 bottom-7 h-2 rounded-full border border-cyan-300/30" />

            <Product3DViewer
              modelUrl={activeModelUrl}
              posterUrl={activeItem?.imageUrl ?? undefined}
              productName={activeName}
              compact
              seamless
              className="!h-full !min-h-0"
            />
          </div>

          {/* Bottom-Right 3 Circular/Rounded Thumbnail Selectors (Aurexa style) */}
          {showcaseItems.length > 0 && (
            <div className="flex items-center justify-center gap-3.5 lg:justify-end pt-1">
              {showcaseItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  aria-label={`Seleccionar variante ${item.name}`}
                  className={`h-16 w-16 overflow-hidden rounded-2xl border transition-all duration-300 sm:h-20 sm:w-20 ${
                    selectedIndex === idx
                      ? "border-[#b6f23a] bg-white/20 ring-4 ring-[#b6f23a]/30 scale-105 shadow-[0_0_30px_rgba(182,242,58,0.3)]"
                      : "border-white/15 bg-white/10 opacity-70 hover:opacity-100 hover:border-white/30"
                  }`}
                >
                  <PublicImage
                    src={item.imageUrl || "/placeholder-shoe.svg"}
                    alt={item.name}
                    width={100}
                    height={100}
                    className="h-full w-full object-cover p-1 rounded-xl"
                    sizes="80px"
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
