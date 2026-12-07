"use client";

import React from "react";
import { ShieldCheck, Truck, RotateCcw } from "lucide-react";

export const PublicityStand = () => {
  return (
    <section className="mx-auto max-w-[1600px] px-2 sm:px-4">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6">
          <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-700">
            Respaldo local
          </span>
          <h2 className="mt-2 text-xl font-extrabold uppercase tracking-tight text-stone-900 sm:text-2xl">
            Compra directa en el Valle de Aburrá
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-stone-100 bg-[#faf9f7] p-5">
            <Truck className="mb-3 text-blue-600" size={24} />
            <h3 className="text-sm font-bold text-stone-900">Entrega en puerta</h3>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">
              Coordinación local con pago contra-entrega o transferencia al confirmar.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-100 bg-[#faf9f7] p-5">
            <ShieldCheck className="mb-3 text-blue-600" size={24} />
            <h3 className="text-sm font-bold text-stone-900">Garantía de fábrica</h3>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">
              Respaldo ante defectos de fabricación con atención directa desde Medellín.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-100 bg-[#faf9f7] p-5">
            <RotateCcw className="mb-3 text-blue-600" size={24} />
            <h3 className="text-sm font-bold text-stone-900">Producción local</h3>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">
              Calzado pensado para uso diario, combinando comodidad y estilo urbano.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
