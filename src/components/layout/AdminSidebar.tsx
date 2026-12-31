"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { BarChart3, Boxes, ChevronLeft, ChevronRight, LayoutDashboard, Menu, Package, ShoppingBag, Receipt, Store, TrendingDown, Users, X, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import type { Role } from "@prisma/client";
import { InstallStaffAppButton } from "@/components/dashboard/InstallStaffAppButton";
import { STORE_BRAND_NAME } from "@/lib/brand";

type AdminSidebarProps = { role: Role; userName: string; storeName?: string };
type NavItem = { name: string; href: string; icon: LucideIcon };

export const AdminSidebar = ({ role, userName, storeName }: AdminSidebarProps) => {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const isOwner = role === "OWNER";
  const canManageCatalog = isOwner || role === "ADMIN";

  const brandName = storeName || STORE_BRAND_NAME;

  const principal: NavItem[] = [
    { name: "Resumen", href: "/dashboard", icon: LayoutDashboard },
    { name: "Pedidos", href: "/dashboard/orders", icon: ShoppingBag },
    ...(role !== "DELIVERY" ? [{ name: "Modo tienda", href: "/dashboard/store", icon: Store }] : []),
    { name: "Caja Registradora", href: "/dashboard/audit", icon: Receipt },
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
    ] : []),
  ];

  const nav = (items: NavItem[]) => items.map((item) => {
    const Icon = item.icon;
    const active = pathname === item.href;
    return (
      <Link
        key={item.name}
        href={item.href}
        prefetch={false}
        onClick={() => setOpen(false)}
        title={collapsed ? item.name : undefined}
        className={`flex h-11 items-center gap-3 rounded-[10px] px-3 text-sm transition-colors ${
          active
            ? "border border-[#3e5b1f] bg-[#253417] font-bold text-[#f5f7fa]"
            : "border border-transparent text-[#8c97a8] hover:bg-[#0e121a] hover:text-[#f5f7fa]"
        }`}
      >
        <Icon size={18} strokeWidth={1.8} className="shrink-0" />
        {!collapsed && <span className="flex-1 truncate">{item.name}</span>}
      </Link>
    );
  });

  return (
    <>
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[#202936] bg-[#090c12] px-4 md:hidden">
        <Link href="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2.5 group">
          <Image src="/admin-logo.svg" alt={`${brandName} Admin`} width={32} height={32} className="h-8 w-8 shrink-0 rounded-lg border border-[#cca758]/30 shadow-[0_0_10px_rgba(182,242,58,0.2)]" />
          <span className="font-['Space_Grotesk'] text-lg font-bold text-[#f5f7fa] group-hover:text-[#cca758] transition-colors truncate">{brandName.toUpperCase()}</span>
        </Link>
        <button type="button" onClick={() => setOpen(true)} className="rounded-lg border border-[#202936] p-2 text-[#f5f7fa]" aria-label="Abrir menú"><Menu size={20} /></button>
      </div>

      {open && <button type="button" className="fixed inset-0 z-50 bg-black/60 md:hidden" aria-label="Cerrar menú" onClick={() => setOpen(false)} />}

      <aside className={`fixed inset-y-0 left-0 z-[60] flex flex-col border-r border-[#202936] bg-[#090c12] py-6 transition-all duration-300 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
        collapsed ? "md:w-20 px-2.5" : "md:w-[228px] px-4"
      } ${open ? "translate-x-0 w-[228px] px-4" : "-translate-x-full md:translate-x-0"}`}>

        <div className="flex items-center justify-between px-2">
          {!collapsed && (
            <Link href="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-3 group min-w-0 flex-1">
              <Image src="/admin-logo.svg" alt={`${brandName} Admin`} width={36} height={36} className="h-9 w-9 shrink-0 rounded-xl border border-[#cca758]/30 shadow-[0_0_12px_rgba(182,242,58,0.25)]" />
              <div className="min-w-0 flex-1 leading-none">
                <p className="font-['Space_Grotesk'] text-lg font-bold text-[#f5f7fa] group-hover:text-[#cca758] transition-colors truncate">{brandName.toUpperCase()}</p>
                <p className="mt-1 text-[9px] font-bold uppercase text-[#5f6978]">Admin &amp; Ops</p>
              </div>
            </Link>
          )}

          {collapsed && (
            <Link href="/dashboard" title={brandName} className="mx-auto">
              <Image src="/admin-logo.svg" alt={`${brandName} Admin`} width={36} height={36} className="h-9 w-9 shrink-0 rounded-xl border border-[#cca758]/30 shadow-[0_0_12px_rgba(182,242,58,0.25)]" />
            </Link>
          )}

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="hidden md:flex rounded-lg p-1.5 text-[#8c97a8] hover:bg-[#0e121a] hover:text-white transition-colors"
            title={collapsed ? "Expandir menú" : "Ocultar menú"}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>

          <button type="button" onClick={() => setOpen(false)} className="ml-2 rounded-lg p-1 text-[#5f6978] md:hidden" aria-label="Cerrar menú"><X size={18} /></button>
        </div>

        <nav className="mt-6 flex-1 overflow-y-auto space-y-4">
          <div>
            {!collapsed && <p className="mb-2 text-[10px] font-bold uppercase text-[#5f6978] px-1">Principal</p>}
            <div className="space-y-1.5">{nav(principal)}</div>
          </div>
          {gestion.length > 0 && (
            <div>
              {!collapsed && <p className="mb-2 mt-4 text-[10px] font-bold uppercase text-[#5f6978] px-1">Gestión</p>}
              <div className="space-y-1.5">{nav(gestion)}</div>
            </div>
          )}
        </nav>

        {!collapsed && <div className="mb-3 pt-2"><InstallStaffAppButton compact /></div>}

        <div className="flex items-center gap-3 border-t border-[#202936] px-2 pt-4">
          <div className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-[#211d3d] text-xs font-extrabold text-[#8d78ff]">{userName.slice(0, 2).toUpperCase()}</div>
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-[#f5f7fa]">{userName}</p>
                <p className="truncate text-[10px] text-[#5f6978]">{role === "OWNER" ? "Propietario" : role === "ADMIN" ? "Administrador" : role === "SELLER" ? "Vendedor" : "Domiciliario"}</p>
              </div>
              <ChevronRight size={16} className="text-[#5f6978]" />
            </>
          )}
        </div>
      </aside>
    </>
  );
};
