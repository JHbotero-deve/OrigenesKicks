"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Flame, ShieldCheck, Sparkles, ShoppingBag, Truck } from "lucide-react";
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
    (name || "Orígenes Barrio 01").replace(/^DEMO\s*-\s*/i, "").trim();

  const basePrice = Number(activeItem?.basePrice || 249900);
  const discountNum = activeItem?.discountPrice ? Number(activeItem.discountPrice) : null;
  const hasDiscount =
    discountNum !== null &&
    Number.isFinite(discountNum) &&
    Number.isFinite(basePrice) &&
    discountNum > 0 &&
    discountNum < basePrice;
  const price = hasDiscount && discountNum !== null ? discountNum : basePrice;
  const pctOff = hasDiscount && basePrice > 0 ? Math.round(((basePrice - price) / basePrice) * 100) : 15;

  return (
    <section className="relative isolate overflow-hidden rounded-[2rem] border border-cyan-500/25 bg-gradient-to-br from-[#070d1a] via-[#09152b] to-[#040812] px-5 py-7 text-white shadow-[0_30px_90px_rgba(2,10,25,0.85)] backdrop-blur-2xl sm:px-8 sm:py-10 lg:px-12 lg:py-12">
      {/* Glow Effects */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-96 w-96 rounded-full bg-cyan-400/15 blur-[120px]" />
      <div className="pointer-events-none absolute -left-20 -bottom-20 h-96 w-96 rounded-full bg-[#b6f23a]/10 blur-[120px]" />

      <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
        {/* Columna Izquierda: Información de Alto Impacto */}
        <div className="flex flex-col justify-between space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b6f23a]/40 bg-[#b6f23a]/15 px-3.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#b6f23a]">
                <Flame size={12} /> Tendencia Medellín
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-400/15 px-3.5 py-1 text-[10px] font-black uppercase tracking-widest text-cyan-300">
                <ShieldCheck size={12} /> Reserva 24h Garantizada
              </span>
            </div>

            <h1 className="mt-4 font-['Space_Grotesk'] text-3xl font-black leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
              Estilo Real
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-200 to-[#b6f23a]">
                en Cada Paso
              </span>
            </h1>

            <p className="mt-3 max-w-lg text-xs leading-relaxed text-slate-300 sm:text-sm">
              Diseños urbanos con amortiguación superior, confort anatómico y acabados de alta gama. Listos para enviar o retirar en tienda física.
            </p>

            {/* Precio & Acciones */}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <div className="flex items-baseline gap-2.5">
                <span className="text-3xl font-black text-[#b6f23a]">
                  ${price.toLocaleString("es-CO")}
                </span>
                {hasDiscount && (
                  <span className="text-sm font-bold text-slate-400 line-through">
                    ${basePrice.toLocaleString("es-CO")}
                  </span>
                )}
                {hasDiscount && (
                  <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-black uppercase text-rose-300">
                    -{pctOff}% OFF
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href="#catalogo-kicks"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#b6f23a] to-emerald-400 px-6 py-3.5 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_8px_24px_rgba(182,242,58,0.3)] transition hover:brightness-105 active:scale-95"
                >
                  <ShoppingBag size={16} /> Comprar Ahora
                </a>
                <Link
                  href="/posventa"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-5 py-3.5 text-xs font-bold uppercase text-slate-200 backdrop-blur-md transition hover:border-slate-500 hover:text-white"
                >
                  <Truck size={15} /> Rastrear Pedido
                </Link>
              </div>
            </div>
          </div>

          {/* Mini-Tarjetas Seleccionables de Modelos Destacados */}
          {showcaseItems.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {showcaseItems.map((item, idx) => {
                const itemPrice = Number(item.discountPrice ?? item.basePrice);
                const isSelected = selectedIndex === idx;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`group flex items-center gap-3 rounded-2xl border p-2.5 text-left transition-all ${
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
                      <p className="text-[10px] font-bold text-slate-300">
                        ${itemPrice.toLocaleString("es-CO")}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Columna Derecha: Zapato Flotante Transparente Impecable (Sin cajas/fondos feos) */}
        <div className="flex flex-col items-center justify-center">
          <div className="relative flex aspect-square w-full max-w-[420px] items-center justify-center p-4">
            {/* Sombra de suelo realista */}
            <div className="pointer-events-none absolute bottom-6 h-10 w-[75%] rounded-full bg-black/80 blur-xl" />
            <div className="pointer-events-none absolute bottom-8 h-6 w-[55%] rounded-full bg-cyan-400/25 blur-lg" />

            {activeItem ? (
              <TransparentProductImage
                src={activeItem.imageUrl || "/placeholder-shoe.svg"}
                alt={cleanName(activeItem.name)}
                className="relative z-10 max-h-full max-w-full object-contain drop-shadow-[0_28px_38px_rgba(0,0,0,0.85)] transition-all duration-500 hover:scale-105"
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
};
