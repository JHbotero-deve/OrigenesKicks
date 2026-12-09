"use client";

import React from "react";
import { ShieldCheck, Truck, RotateCcw } from "lucide-react";

export const PublicityStand = () => {
  return (
    <section>
      <div className="rounded-[1.75rem] border border-slate-800 bg-[#0e1525]/95 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.45)] sm:rounded-[2rem] sm:p-8">
        <div className="mb-6">
          <span className="inline-block rounded-full border border-[#b6f23a]/30 bg-[#b6f23a]/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#b6f23a]">
            Respaldo local
          </span>
          <h2 className="mt-2 font-['Space_Grotesk'] text-xl font-black uppercase tracking-tight text-white sm:text-2xl">
            Compra fácil en todo el Valle de Aburrá
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          <div className="rounded-2xl border border-slate-700/70 bg-[#131d33] p-5 transition hover:border-[#b6f23a]/50">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#b6f23a]/15 text-[#b6f23a]">
              <Truck size={20} />
            </div>
            <h3 className="text-sm font-black uppercase text-white">Entrega en puerta</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Coordinación rápida por WhatsApp con pago contra-entrega o transferencia al confirmar.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-700/70 bg-[#131d33] p-5 transition hover:border-cyan-400/50">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300">
              <ShieldCheck size={20} />
            </div>
            <h3 className="text-sm font-black uppercase text-white">Garantía de fábrica</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Respaldo ante defectos de fabricación con atención directa desde nuestras sedes en Medellín.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-700/70 bg-[#131d33] p-5 transition hover:border-emerald-400/50">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
              <RotateCcw size={20} />
            </div>
            <h3 className="text-sm font-black uppercase text-white">Producción nacional</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Calzado pensado para uso diario, combinando comodidad real, resistencia y estilo urbano.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
