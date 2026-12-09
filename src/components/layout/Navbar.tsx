"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CartDrawer } from "@/features/products/CartDrawer";
import { useAuth } from "@/contexts/AuthContext";
import { Package, Sparkles, ShieldCheck, User, Menu, X, Rotate3d } from "lucide-react";

export const Navbar: React.FC = () => {
  const { dbUser } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const navItems = [
    { name: "Vitrina", href: "/products", icon: Package },
    { name: "Demo 3D", href: "/products/3d-demo", icon: Rotate3d },
    { name: "Mis pedidos", href: "/dashboard/orders", icon: Sparkles, authRequired: true },
    { name: "Rastrear", href: "/posventa", icon: ShieldCheck },
  ];

  const visibleItems = navItems.filter((item) => !item.authRequired || Boolean(dbUser));

  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="border-b border-emerald-500/20 bg-gradient-to-r from-[#071513] via-[#091220] to-[#071513] py-2 text-[10px] font-bold tracking-wide text-slate-200 sm:text-[11px]">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-center gap-x-6 gap-y-1 px-3 text-center">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#b6f23a] shadow-[0_0_8px_#b6f23a]" />
            Contra-entrega en el Valle de Aburrá
          </span>
          <span className="hidden items-center gap-1.5 sm:inline-flex">
            <span className="h-2 w-2 rounded-full bg-cyan-400" />
            Envío gratis desde 2 pares
          </span>
          <span className="hidden items-center gap-1.5 md:inline-flex">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Sin crear cuenta para comprar
          </span>
        </div>
      </div>

      <nav className="border-b border-slate-800/90 bg-[#070b14]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 px-3 py-2.5 sm:px-5 sm:py-3 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-2.5" onClick={() => setOpen(false)}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#b6f23a] via-emerald-400 to-cyan-400 text-sm font-black italic text-slate-950 shadow-[0_0_20px_rgba(182,242,58,0.35)] sm:h-10 sm:w-10 sm:text-base">
              OK
            </div>
            <div className="min-w-0">
              <p className="truncate font-['Space_Grotesk'] text-base font-black italic tracking-tight text-white sm:text-xl">
                ORÍGENES<span className="text-[#b6f23a]">KICKS</span>
              </p>
              <p className="hidden text-[9px] font-bold uppercase tracking-[0.18em] text-emerald-300/80 sm:block">
                Medellín · Street & Urban
              </p>
            </div>
          </Link>

          <div className="hidden items-center gap-1 rounded-full border border-slate-700/80 bg-[#0e1525] p-1 lg:flex">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    "flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold uppercase tracking-wide transition-all " +
                    (active
                      ? "bg-gradient-to-r from-[#b6f23a] to-emerald-400 text-slate-950 shadow-[0_4px_18px_rgba(182,242,58,0.28)]"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white")
                  }
                >
                  <Icon size={15} className={active ? "text-slate-950" : "text-[#b6f23a]"} />
                  {item.name}
                </Link>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <CartDrawer />
            <Link
              href="/dashboard"
              className="hidden items-center gap-2 rounded-2xl border border-slate-700/80 bg-[#0e1525] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-slate-100 transition-colors hover:border-[#b6f23a]/60 hover:bg-slate-800 sm:flex"
            >
              <User size={16} className="text-[#b6f23a]" /> Panel
            </Link>
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-700/80 bg-[#0e1525] text-slate-100 transition hover:border-[#b6f23a]/60 lg:hidden"
              aria-label={open ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={open}
            >
              {open ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-slate-800 bg-[#0a101d] p-3 shadow-2xl lg:hidden">
            <div className="grid gap-2">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-extrabold uppercase tracking-wide transition ${
                      active
                        ? "border-[#b6f23a]/60 bg-[#b6f23a]/15 text-[#b6f23a]"
                        : "border-slate-800 bg-[#121a2d] text-slate-100 hover:border-slate-700"
                    }`}
                  >
                    <Icon size={17} className="text-[#b6f23a]" />
                    {item.name}
                  </Link>
                );
              })}
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#b6f23a] to-emerald-400 px-4 py-3 text-xs font-black uppercase tracking-wide text-slate-950"
              >
                <User size={17} className="text-slate-950" /> Ir al Panel
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};
