"use client";

import React from "react";
import { MapPin, Phone, Clock } from "lucide-react";

interface Store {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  phone: string | null;
  imageUrl?: string | null;
}

export const StoresShowcase: React.FC<{ stores: Store[] }> = ({ stores }) => {
  if (stores.length === 0) return null;

  return (
    <section>
      <div className="rounded-[1.75rem] border border-slate-800 bg-[#0e1525]/95 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.45)] sm:rounded-[2rem] sm:p-8">
        <div className="mb-6">
          <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-500/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-300">
            Puntos de atención
          </span>
          <h2 className="mt-2 font-['Space_Grotesk'] text-xl font-black uppercase tracking-tight text-white sm:text-2xl">
            Nuestras sedes
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 md:gap-5">
          {stores.map((store) => (
            <article
              key={store.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-700/70 bg-[#131d33] p-5 transition hover:border-[#b6f23a]/50"
            >
              <div>
                <h3 className="text-base font-black uppercase text-white">
                  {store.name}
                </h3>

                <div className="mt-4 space-y-2.5 text-xs text-slate-300">
                  {(store.address || store.city) && (
                    <div className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 shrink-0 text-[#b6f23a]" size={16} />
                      <span>{[store.address, store.city].filter(Boolean).join(", ")}</span>
                    </div>
                  )}
                  {store.phone && (
                    <div className="flex items-center gap-2.5">
                      <Phone className="shrink-0 text-cyan-400" size={16} />
                      <span>{store.phone}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2.5">
                    <Clock className="shrink-0 text-emerald-400" size={16} />
                    <span>Lunes a sábado · 9:00 a. m. – 8:00 p. m.</span>
                  </div>
                </div>
              </div>

              {store.phone && (
                <a
                  href={`https://wa.me/${store.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                    `Hola, quisiera información sobre la sede ${store.name}.`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#b6f23a] to-emerald-400 px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_4px_16px_rgba(16,185,129,0.2)] transition hover:brightness-105"
                >
                  Escribir a la sede
                </a>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
