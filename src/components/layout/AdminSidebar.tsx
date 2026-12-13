"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Boxes, ChevronRight, CircleDot, LayoutDashboard, Menu, Package, ShoppingBag, ShieldCheck, Store, TrendingDown, Users, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import type { Role } from "@prisma/client";
import { InstallStaffAppButton } from "@/components/dashboard/InstallStaffAppButton";

type AdminSidebarProps = { role: Role; userName: string };
type NavItem = { name: string; href: string; icon: LucideIcon };

export const AdminSidebar = ({ role, userName }: AdminSidebarProps) => {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isOwner = role === "OWNER";
  const canManageCatalog = isOwner || role === "ADMIN";

  const principal: NavItem[] = [
    { name: "Resumen", href: "/dashboard", icon: LayoutDashboard },
    { name: "Pedidos", href: "/dashboard/orders", icon: ShoppingBag },
    ...(role !== "DELIVERY" ? [{ name: "Modo tienda", href: "/dashboard/store", icon: Store }] : []),
    ...(canManageCatalog ? [
      { name: "Productos", href: "/dashboard/products", icon: Package },
      { name: "Usuarios", href: "/dashboard/admin/users", icon: Users },
    ] : []),
  ];

  const gestion: NavItem[] = [
    ...(canManageCatalog ? [{ name: "Inventario", href: "/dashboard/inventory", icon: Boxes }] : []),
    ...(isOwner ? [
      { name: "Pérdidas", href: "/dashboard/admin/inventory-reports", icon: TrendingDown },
      { name: "Analítica", href: "/dashboard/reports", icon: BarChart3 },
      { name: "Auditoría", href: "/dashboard/audit", icon: ShieldCheck },
    ] : []),
  ];

  const nav = (items: NavItem[]) => items.map((item) => {
    const Icon = item.icon;
    const active = pathname === item.href;
    return (
      <Link key={item.name} href={item.href} prefetch={false} onClick={() => setOpen(false)} className={`flex h-11 items-center gap-3 rounded-[10px] px-3 text-sm transition-colors ${active ? "border border-[#3e5b1f] bg-[#253417] font-bold text-[#f5f7fa]" : "border border-transparent text-[#8c97a8] hover:bg-[#0e121a] hover:text-[#f5f7fa]"}`}>
        <Icon size={18} strokeWidth={1.8} />
        <span className="flex-1">{item.name}</span>
      </Link>
    );
  });

  return (
    <>
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[#202936] bg-[#090c12] px-4 md:hidden">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-full border border-[#b6f23a]"><CircleDot size={15} className="text-[#b6f23a]" /></div>
          <span className="font-['Space_Grotesk'] text-lg font-bold text-[#f5f7fa]">ORÍGENES KICKS</span>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="rounded-lg border border-[#202936] p-2 text-[#f5f7fa]" aria-label="Abrir menú"><Menu size={20} /></button>
      </div>

      {open && <button type="button" className="fixed inset-0 z-50 bg-black/60 md:hidden" aria-label="Cerrar menú" onClick={() => setOpen(false)} />}

      <aside className={`fixed inset-y-0 left-0 z-[60] flex w-[228px] flex-col border-r border-[#202936] bg-[#090c12] px-4 py-6 transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center gap-3 px-2">
          <div className="flex size-9 items-center justify-center rounded-full border border-[#2c3747] bg-[#161d29]"><CircleDot size={16} className="text-[#b6f23a]" /></div>
          <div className="leading-none">
            <p className="font-['Space_Grotesk'] text-lg font-bold text-[#f5f7fa]">ORÍGENES KICKS</p>
            <p className="mt-1 text-[9px] font-bold uppercase text-[#5f6978]">Commerce OS</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} className="ml-auto rounded-lg p-1 text-[#5f6978] md:hidden" aria-label="Cerrar menú"><X size={18} /></button>
        </div>

        <nav className="mt-6 flex-1 overflow-y-auto">
          <p className="mb-2 text-[10px] font-bold uppercase text-[#5f6978]">Principal</p>
          <div className="space-y-2">{nav(principal)}</div>
          {gestion.length > 0 && (
            <>
              <p className="mb-2 mt-5 text-[10px] font-bold uppercase text-[#5f6978]">Gestión</p>
              <div className="space-y-2">{nav(gestion)}</div>
            </>
          )}
        </nav>

        <div className="mb-3 pt-2"><InstallStaffAppButton compact /></div>
        <div className="flex items-center gap-3 border-t border-[#202936] px-2 pt-4">
          <div className="flex size-[34px] items-center justify-center rounded-full bg-[#211d3d] text-xs font-extrabold text-[#8d78ff]">{userName.slice(0, 2).toUpperCase()}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-[#f5f7fa]">{userName}</p>
            <p className="truncate text-[10px] text-[#5f6978]">{role === "OWNER" ? "Propietario" : role === "ADMIN" ? "Administrador" : role === "SELLER" ? "Vendedor" : "Domiciliario"}</p>
          </div>
          <ChevronRight size={16} className="text-[#5f6978]" />
        </div>
      </aside>
    </>
  );
};