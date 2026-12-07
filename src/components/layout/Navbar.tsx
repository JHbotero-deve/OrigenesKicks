"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CartDrawer } from "@/features/products/CartDrawer";
import { useAuth } from "@/contexts/AuthContext";
import { Package, Sparkles, ShieldCheck, User, Menu, X } from "lucide-react";

export const Navbar: React.FC = () => {
  const { dbUser } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const navItems = [
    { name: "Vitrina", href: "/products", icon: Package },
    { name: "Mis pedidos", href: "/dashboard/orders", icon: Sparkles, authRequired: true },
    { name: "Rastrear pedido", href: "/posventa", icon: ShieldCheck },
  ];

  const visibleItems = navItems.filter((item) => !item.authRequired || Boolean(dbUser));

  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="overflow-hidden whitespace-nowrap border-b border-slate-800/80 bg-[#060911] py-2 text-[8px] font-black uppercase tracking-[0.14em] text-slate-300 sm:text-[9px]">
        <div className="mx-auto flex max-w-[1600px] justify-center gap-6 px-3 sm:gap-8">
          <span><b className="text-emerald-400">●</b> Valle de Aburrá · contra-entrega</span>
          <span className="hidden sm:inline"><b className="text-cyan-400">●</b> Domicilio gratis desde 2 pares</span>
          <span className="hidden md:inline"><b className="text-violet-400">●</b> Compra segura</span>
        </div>
      </div>

      <nav className="border-b border-slate-800/90 bg-[#0a0f1d]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 px-3 py-3 sm:px-4 lg:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5" onClick={() => setOpen(false)}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 text-sm font-black italic text-slate-950 sm:h-10 sm:w-10 sm:text-base">
              OK
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-black italic tracking-tighter text-white sm:text-xl">
                ORÍGENES<span className="text-emerald-400">KICKS</span>
              </h1>
              <p className="hidden text-[8px] font-bold uppercase tracking-widest text-slate-400 sm:block">
                Medellín · Skate & Streetwear
              </p>
            </div>
          </Link>

          <div className="hidden items-center gap-1 rounded-full border border-slate-800 bg-[#0f1626] p-1 lg:flex">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    "flex items-center gap-2 rounded-full px-4 py-2 text-[10px] font-black uppercase italic transition-colors " +
                    (active
                      ? "bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white")
                  }
                >
                  <Icon size={14} className={active ? "text-slate-950" : "text-emerald-400"} />
                  {item.name}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <CartDrawer />
            <Link
              href="/dashboard"
              className="hidden items-center gap-2 rounded-2xl border border-slate-700/80 bg-[#121927] px-4 py-2.5 text-[10px] font-black uppercase text-slate-100 transition-colors hover:border-cyan-400/50 hover:bg-slate-800 sm:flex"
            >
              <User size={17} className="text-cyan-400" /> Panel
            </Link>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="rounded-2xl border border-slate-700 bg-[#121927] p-2.5 text-slate-100 lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu size={20} />
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-slate-800 bg-[#0b101b] p-3 shadow-2xl lg:hidden">
            <div className="grid gap-2">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-[#121927] px-4 py-3 text-xs font-black uppercase italic text-slate-100"
                  >
                    <Icon size={17} className="text-emerald-400" />
                    {item.name}
                  </Link>
                );
              })}
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-3 text-xs font-black uppercase italic text-slate-950"
              >
                <User size={17} className="text-slate-950" /> Panel
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 px-4 py-3 text-xs font-black uppercase text-slate-300"
              >
                <X size={16} /> Cerrar
              </button>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};
