"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CartDrawer } from "@/features/products/CartDrawer";
import { useAuth } from "@/contexts/AuthContext";
import { Package, ShieldCheck, Menu, X, Rotate3d, Store, LogOut, Star } from "lucide-react";
import { STORE_BRAND_NAME, STORE_TAGLINE } from "@/lib/brand";

export const Navbar: React.FC<{ storeName?: string }> = ({ storeName }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const isDashboard = pathname.startsWith("/dashboard");

  const brandName = storeName || STORE_BRAND_NAME;
  const brandShort = brandName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  };

  if (isDashboard) {
    return (
      <header className="sticky top-0 z-50 flex h-12 w-full items-center justify-end gap-2 border-b border-[#202936] bg-[#090c12] px-3 sm:px-5">
        <Link href="/products" className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#3e5b1f] bg-[#172311] px-3 text-xs font-bold text-[#cca758] transition hover:bg-[#253417]">
          <Store size={15} />
          Ir a tienda
        </Link>
        <button type="button" onClick={handleSignOut} disabled={isSigningOut} className="inline-flex h-9 items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 text-xs font-bold text-red-300 transition hover:bg-red-500/20 disabled:cursor-wait disabled:opacity-60" aria-label="Cerrar sesión">
          <LogOut size={15} />
          {isSigningOut ? "Cerrando..." : "Cerrar sesión"}
        </button>
      </header>
    );
  }

  const navItems = [
    { name: "Vitrina", href: "/products", icon: Package },
    { name: "Demo 3D", href: "/products/3d-demo", icon: Rotate3d },
    { name: "Opiniones", href: "/opiniones", icon: Star },
    { name: "Rastrear", href: "/posventa", icon: ShieldCheck },
  ];

  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="border-b border-emerald-500/20 bg-gradient-to-r from-[#071513] via-[#091220] to-[#071513] py-2 text-[10px] font-bold tracking-wide text-slate-200 sm:text-[11px]">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-center gap-x-6 gap-y-1 px-3 text-center">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#cca758] shadow-[0_0_8px_#cca758]" />
            Envíos a Colombia · sujetos a cobertura
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-cyan-400" />
            Pago al recibir según la ruta
          </span>
          <span className="hidden items-center gap-1.5 md:inline-flex">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Compra sin crear cuenta
          </span>
        </div>
      </div>

      <nav className="border-b border-slate-800/90 bg-[#070b14]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 px-3 py-2.5 sm:px-5 sm:py-3 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-2.5" onClick={() => setOpen(false)}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#cca758] via-emerald-400 to-cyan-400 text-sm font-black italic text-slate-950 shadow-[0_0_20px_rgba(182,242,58,0.35)] sm:h-10 sm:w-10 sm:text-base">
              {brandShort}
            </div>
            <div className="min-w-0">
              <p className="truncate font-['Space_Grotesk'] text-base font-black italic tracking-tight text-white sm:text-xl">
                {brandName}
              </p>
              <p className="hidden text-[9px] font-bold uppercase tracking-[0.18em] text-emerald-300/80 sm:block">
                {STORE_TAGLINE}
              </p>
            </div>
          </Link>

          <div className="hidden items-center gap-1 rounded-full border border-slate-700/80 bg-[#0e1525] p-1 lg:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    "flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold uppercase tracking-wide transition-all " +
                    (active
                      ? "bg-gradient-to-r from-[#cca758] to-emerald-400 text-slate-950 shadow-[0_4px_18px_rgba(182,242,58,0.28)]"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white")
                  }
                >
                  <Icon size={15} className={active ? "text-slate-950" : "text-[#cca758]"} />
                  {item.name}
                </Link>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <CartDrawer />
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-700/80 bg-[#0e1525] text-slate-100 transition hover:border-[#cca758]/60 lg:hidden"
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
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-extrabold uppercase tracking-wide transition ${
                      active
                        ? "border-[#cca758]/60 bg-[#cca758]/15 text-[#cca758]"
                        : "border-slate-800 bg-[#121a2d] text-slate-100 hover:border-slate-700"
                    }`}
                  >
                    <Icon size={17} className="text-[#cca758]" />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};
