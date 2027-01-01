"use client";

import React, { useMemo, useState } from "react";
import { Product } from "@/types/product";
import { Search, ShoppingBag, Sparkles, Trash2, X } from "lucide-react";
import { PublicImage } from "@/components/ui/PublicImage";
import { ProductCard, type DemoCartLine } from "@/features/products/ProductCard";


interface ProductListProps {
  products: Product[];
  isDemo?: boolean;
}

export const ProductList: React.FC<ProductListProps> = ({ products, isDemo = false }) => {
  const [demoCart, setDemoCart] = useState<DemoCartLine[]>([]);
  const [isDemoCartOpen, setIsDemoCartOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("Todos");

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(products.map((p) => p.category?.trim()).filter((c): c is string => Boolean(c))),
    );
    const hasDiscounts = products.some(
      (p) => p.discountPrice != null && Number(p.discountPrice) > 0 && Number(p.discountPrice) < Number(p.basePrice),
    );
    return ["Todos", ...(hasDiscounts ? ["Ofertas"] : []), ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      if (activeFilter === "Ofertas") {
        const hasDiscount =
          product.discountPrice != null &&
          Number(product.discountPrice) > 0 &&
          Number(product.discountPrice) < Number(product.basePrice);
        if (!hasDiscount) return false;
      } else if (activeFilter !== "Todos") {
        if ((product.category?.trim() || "") !== activeFilter) return false;
      }

      if (!term) return true;
      const matchName = product.name.toLowerCase().includes(term);
      const matchDesc = (product.description || "").toLowerCase().includes(term);
      const matchCategory = (product.category || "").toLowerCase().includes(term);
      const matchColor = (product.variants || []).some((v) => v.color.toLowerCase().includes(term));
      return matchName || matchDesc || matchCategory || matchColor;
    });
  }, [products, activeFilter, search]);

  const addDemoItem = (newItem: DemoCartLine) => {
    setDemoCart((current) => {
      const existing = current.find((item) => item.variantId === newItem.variantId);
      return existing
        ? current.map((item) =>
            item.variantId === newItem.variantId ? { ...item, quantity: item.quantity + 1 } : item,
          )
        : [...current, newItem];
    });
  };

  const demoTotal = demoCart.reduce((total, item) => total + item.price * item.quantity, 0);

  return (
    <div id="catalogo-kicks" className="scroll-mt-24">
      {isDemo && (
        <div className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-amber-300">Catálogo DEMO interactivo</p>
            <p className="mt-1 text-xs text-slate-200">
              Pares de prueba para explorar la vitrina, elegir tallas y simular el carrito sin pagos reales.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsDemoCartOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 py-3 text-xs font-black uppercase text-slate-950 transition hover:bg-amber-200"
          >
            <ShoppingBag size={15} /> Carrito DEMO ({demoCart.reduce((total, item) => total + item.quantity, 0)})
          </button>
        </div>
      )}

      {/* Search + Category Pills */}
      <div className="mb-7 flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Busca por nombre, color o estilo..."
            aria-label="Buscar tenis"
            className="w-full rounded-xl border border-white/10 bg-[#10151d] py-3 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-[#cca758]"
          />
        </div>

        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          {categories.map((cat) => {
            const active = activeFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveFilter(cat)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide transition-all duration-150 hover:scale-105 active:scale-95 ${
                  active
                    ? "border-[#cca758] bg-[#cca758] text-slate-950 shadow-[0_0_16px_rgba(182,242,58,0.25)]"
                    : "border-white/10 bg-[#10151d] text-slate-300 hover:border-white/30 hover:text-white"
                }`}
              >
                {cat === "Ofertas" && <Sparkles size={13} />}
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-700 bg-[#0d1424]/80 px-4 py-14 text-center">
          <p className="text-sm font-bold text-slate-300">
            No encontramos pares con &quot;{search || activeFilter}&quot;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setActiveFilter("Todos");
            }}
            className="mt-4 rounded-xl bg-[#cca758] px-4 py-2 text-xs font-black uppercase text-slate-950 transition-all duration-150 hover:scale-105 active:scale-95"
          >
            Ver todos los tenis
          </button>
        </div>
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between gap-3 text-xs">
            <p className="font-bold text-slate-300">{filteredProducts.length} {filteredProducts.length === 1 ? "referencia disponible" : "referencias disponibles"}</p>
            <p className="truncate text-slate-500">{activeFilter === "Todos" ? "Toda la colección" : activeFilter}</p>
          </div>
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isDemo={isDemo}
                onDemoAdd={isDemo ? addDemoItem : undefined}
              />
            ))}
          </div>
        </>
      )}

      {isDemoCartOpen && isDemo && (
        <div className="fixed inset-0 z-[100] flex justify-end bg-black/70 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Carrito de demostración">
          <button type="button" className="absolute inset-0" aria-label="Cerrar carrito DEMO" onClick={() => setIsDemoCartOpen(false)} />
          <aside className="relative flex h-dvh w-full max-w-md flex-col bg-[#0e1525] p-5 text-slate-100 shadow-2xl border-l border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-300">Simulación</p>
                <h2 className="text-xl font-black uppercase text-white">Carrito DEMO</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsDemoCartOpen(false)}
                aria-label="Cerrar carrito"
                className="rounded-full p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto py-4">
              {demoCart.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-400">Agrega pares de demostración para probar el carrito.</p>
              ) : (
                demoCart.map((item) => (
                  <div key={item.variantId} className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-[#131d33] p-3">
                    {item.image && (
                      <div className="h-16 w-16 shrink-0 rounded-xl bg-white p-1">
                        <PublicImage src={item.image} alt={item.name} width={64} height={64} className="h-full w-full object-contain" sizes="64px" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-black text-white">{item.name}</p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        Talla {item.size} · {item.color} · Cant. {item.quantity}
                      </p>
                      <p className="mt-1 text-sm font-black text-[#cca758]">${(item.price * item.quantity).toLocaleString("es-CO")}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDemoCart((current) => current.filter((line) => line.variantId !== item.variantId))}
                      aria-label={"Quitar " + item.name}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-slate-800 pt-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-400">Total simulado</span>
                <span className="text-xl font-black text-[#cca758]">${demoTotal.toLocaleString("es-CO")}</span>
              </div>
              <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs font-semibold leading-relaxed text-amber-200">
                Modo de prueba: este carrito no crea pedidos, no reserva inventario y no permite pagos.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDemoCart([])}
                  disabled={demoCart.length === 0}
                  className="rounded-xl border border-slate-700 px-3 py-3 text-xs font-bold uppercase text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                >
                  Vaciar
                </button>
                <button
                  type="button"
                  onClick={() => setIsDemoCartOpen(false)}
                  className="rounded-xl bg-[#cca758] px-3 py-3 text-xs font-black uppercase text-slate-950"
                >
                  Seguir viendo
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
