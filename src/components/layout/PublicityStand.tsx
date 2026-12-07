"use client";

import React from "react";
import { ShieldCheck, Truck, RotateCcw } from "lucide-react";

export const PublicityStand = () => {
  return (
    <section className="mx-auto max-w-[1600px] px-2 sm:px-4">
      <div className="rounded-[2rem] border border-slate-800/90 bg-[#0d121d]/95 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] sm:p-8">
        <div className="mb-6">
          <span className="inline-block rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-300">
            Respaldo local
          </span>
          <h2 className="mt-2 text-xl font-black uppercase tracking-tight text-white sm:text-2xl">
            Compra directa en el Valle de Aburrá
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-800/80 bg-[#121927] p-5">
            <Truck className="mb-3 text-emerald-400" size={22} />
            <h3 className="text-sm font-black uppercase text-white">Entrega en puerta</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Coordinación local con pago contra-entrega o transferencia al confirmar.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800/80 bg-[#121927] p-5">
            <ShieldCheck className="mb-3 text-cyan-400" size={22} />
            <h3 className="text-sm font-black uppercase text-white">Garantía de fábrica</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Respaldo ante defectos de fabricación con atención directa desde Medellín.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800/80 bg-[#121927] p-5">
            <RotateCcw className="mb-3 text-violet-400" size={22} />
            <h3 className="text-sm font-black uppercase text-white">Producción local</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Calzado pensado para uso diario, combinando comodidad y estilo urbano.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
