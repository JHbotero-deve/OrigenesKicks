"use client";

import React, { useState } from "react";
import { Product } from "@/types/product";
import { ProductList } from "./ProductList";
import { Button } from "@/components/ui/Button";
import { Sparkles, ChevronDown, ChevronUp, Flame } from "lucide-react";

interface SpecialOffersSectionProps {
  specialProducts: Product[];
}

export const SpecialOffersSection: React.FC<SpecialOffersSectionProps> = ({ specialProducts }) => {
  const [showOffers, setShowOffers] = useState(true);

  if (specialProducts.length === 0) return null;

  return (
    <section className="rounded-[1.75rem] border border-[#b6f23a]/30 bg-gradient-to-br from-[#121f19] via-[#0e1525] to-[#11192d] p-4 shadow-xl sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#b6f23a]/20 text-[#b6f23a]">
            <Flame size={18} />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#b6f23a]">
              Drops con descuento
            </p>
            <h2 className="font-['Space_Grotesk'] text-lg font-black uppercase tracking-tight text-white sm:text-xl">
              Zona de Ofertas Flash
            </h2>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowOffers(!showOffers)}
          className="rounded-xl border-slate-700 bg-[#090e1a] text-xs font-bold uppercase tracking-wider text-slate-200 hover:border-[#b6f23a] hover:bg-slate-800 hover:text-[#b6f23a]"
        >
          {showOffers ? (
            <span className="flex items-center">Ocultar ofertas <ChevronUp className="ml-1.5 h-4 w-4" /></span>
          ) : (
            <span className="flex items-center">Ver ofertas <ChevronDown className="ml-1.5 h-4 w-4" /></span>
          )}
        </Button>
      </div>

      {showOffers ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl border border-[#b6f23a]/30 bg-[#b6f23a]/10 px-4 py-2.5 text-xs font-bold text-[#b6f23a]">
            <Sparkles size={15} className="shrink-0" />
            <span>Precios especiales por unidades limitadas. Aprovecha mientras haya stock.</span>
          </div>
          <ProductList products={specialProducts} />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowOffers(true)}
          className="w-full rounded-2xl border border-dashed border-slate-700 bg-[#090e1a]/70 p-6 text-center transition hover:border-[#b6f23a]/60 hover:bg-[#090e1a]"
        >
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-300">
            Toca aquí para ver {specialProducts.length} referencia{specialProducts.length === 1 ? "" : "s"} en oferta especial
          </p>
        </button>
      )}
    </section>
  );
};
