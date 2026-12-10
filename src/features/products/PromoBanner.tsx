"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import { getProductModel3dUrl } from "@/lib/product-media";
import type { Product } from "@/types/product";

interface PromoBannerProps {
  featuredProducts?: Product[];
}

export const PromoBanner: React.FC<PromoBannerProps> = ({ featuredProducts = [] }) => {
  const activeItem = featuredProducts[0] ?? null;
  const activeModelUrl = getProductModel3dUrl(activeItem?.model3dUrl);
  const activeName = activeItem?.name || "Orígenes Urban 360°";
  const activePrice = Number(activeItem?.basePrice || 0);

  return (
    <section className="relative mb-8 overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_70%_30%,_rgba(255,255,255,0.07),_transparent_55%),linear-gradient(135deg,_#09090b_0%,_#030305_100%)] p-6 shadow-[0_35px_80px_rgba(0,0,0,0.8)] sm:p-10 lg:p-12 w-full">
      <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
        {/* Left Column — Nike Luxury Editorial Hero */}
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-white backdrop-blur-md">
            <Sparkles size={12} className="text-[#b6f23a]" />
            Orígenes · Colección Exclusiva 360°
          </div>

          <h1 className="font-['Space_Grotesk'] text-4xl font-black uppercase tracking-tighter text-white sm:text-6xl lg:text-7xl leading-[0.9]">
            JUST <br />
            <span className="bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              DO IT.
            </span>
          </h1>

          <p className="max-w-md text-sm sm:text-base leading-relaxed text-slate-400 font-medium">
            Diseño liviano, tracción superior y confort absoluto. Cada par cuenta con giro interactivo en 360° directamente en la vitrina.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href="#catalogo-kicks"
              className="inline-flex items-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_10px_30px_rgba(255,255,255,0.2)] transition-all duration-300 hover:bg-[#b6f23a] hover:scale-105"
            >
              Ver vitrina completa <ArrowRight size={15} />
            </a>
            <Link
              href="/posventa"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-300 backdrop-blur-md transition-all duration-300 hover:border-white/40 hover:text-white"
            >
              Rastrear pedido
            </Link>
          </div>
        </div>

        {/* Right Column — Featured Interactive 360 Stage */}
        <div className="relative">
          <div className="relative h-[320px] w-full overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#0d0d12] shadow-[inset_0_0_40px_rgba(0,0,0,0.8)] sm:h-[400px] lg:h-[430px]">
            {/* Soft floor glow reflection */}
            <div className="pointer-events-none absolute inset-x-12 bottom-6 h-12 rounded-full bg-white/5 blur-3xl" />
            <div className="pointer-events-none absolute inset-x-16 bottom-7 h-2 rounded-full border border-white/10" />

            {/* Active item title & price overlay */}
            {activeItem && (
              <div className="absolute right-5 top-5 z-20 rounded-2xl border border-white/10 bg-black/70 px-4 py-3 backdrop-blur-md text-right shadow-xl">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Destacado</p>
                <p className="mt-0.5 font-['Space_Grotesk'] text-sm font-black uppercase text-white">{activeItem.name}</p>
                {activePrice > 0 && (
                  <p className="mt-1 font-['Space_Grotesk'] text-base font-black text-[#b6f23a]">${activePrice.toLocaleString("es-CO")}</p>
                )}
              </div>
            )}

            <Product3DViewer
              modelUrl={activeModelUrl}
              posterUrl={activeItem?.imageUrl ?? undefined}
              productName={activeName}
              compact
              seamless
              className="!h-full !min-h-0"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
