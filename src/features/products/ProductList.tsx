"use client";

import React, { useState } from "react";
import { Product } from "@/types/product";
import { X, Rotate3d, ShoppingBag, Trash2 } from "lucide-react";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import { Button } from "@/components/ui/Button";
import { PublicImage } from "@/components/ui/PublicImage";
import { ProductQuickView } from "@/features/products/ProductQuickView";
import { getProductModel3dUrl } from "@/lib/product-media";

interface ProductListProps {
  products: Product[];
  isDemo?: boolean;
}

type DemoCartLine = {
  variantId: string;
  name: string;
  price: number;
  quantity: number;
  size: string;
  color: string;
  image?: string;
};

export const ProductList: React.FC<ProductListProps> = ({ products, isDemo = false }) => {
  const [active3DProductId, setActive3DProductId] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [demoCart, setDemoCart] = useState<DemoCartLine[]>([]);
  const [isDemoCartOpen, setIsDemoCartOpen] = useState(false);

  const addDemoItem = (newItem: DemoCartLine) => {
    setDemoCart((current) => {
      const existing = current.find((item) => item.variantId === newItem.variantId);
      return existing
        ? current.map((item) => item.variantId === newItem.variantId ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current, newItem];
    });
  };

  const demoTotal = demoCart.reduce((total, item) => total + item.price * item.quantity, 0);

  const openQuickView = (product: Product) => {
    setActive3DProductId(null);
    setSelectedProduct(product);
  };

  return (
    <>
      {isDemo && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-amber-300">Catálogo DEMO</p>
            <p className="mt-1 text-xs text-slate-300">Productos ficticios · precios e inventario simulados · sin pedidos ni pagos reales.</p>
          </div>
          <button type="button" onClick={() => setIsDemoCartOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-amber-300 px-4 py-3 text-xs font-black uppercase text-slate-950">
            <ShoppingBag size={15} /> Carrito DEMO ({demoCart.reduce((total, item) => total + item.quantity, 0)})
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => {
          const variants = product.variants ?? [];
          const price = Number(product.discountPrice ?? product.basePrice);
          const basePrice = Number(product.basePrice);
          const hasDiscount = Number.isFinite(price) && Number.isFinite(basePrice) && price < basePrice;
          const model3dUrl = getProductModel3dUrl(product.model3dUrl);
          const has3D = Boolean(model3dUrl);
          const colorsCount = new Set(variants.map((variant) => variant.color).filter(Boolean)).size;
          const sizesCount = new Set(variants.map((variant) => variant.size).filter(Boolean)).size;

          return (
            <article key={product.id} className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[2rem] border border-[#70513b] bg-[#30251f] p-4 text-[#f3e6cf] shadow-[0_14px_32px_rgba(20,12,8,0.28)] transition-all duration-300 hover:-translate-y-1 hover:border-[#c47a45] hover:shadow-[0_20px_42px_rgba(20,12,8,0.42)]">
              {isDemo && <span className="absolute left-6 top-6 z-10 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[9px] font-black uppercase tracking-widest text-amber-950 shadow">DEMO</span>}
              {product.salesCount > 10 && (
                <div className="absolute right-[-38px] top-6 z-10 rotate-45 bg-black px-10 py-1 text-[8px] font-black uppercase italic tracking-widest text-white shadow-lg">
                  Los más pedidos
                </div>
              )}

              <div className="relative mb-5 aspect-square overflow-hidden rounded-[1.5rem] border border-[#8a674b]/60 bg-gradient-to-br from-[#e8d7b8] via-[#d9c19a] to-[#b99a70] flex items-center justify-center">
                {active3DProductId === product.id && has3D ? (
                  <>
                    <Product3DViewer
                      modelUrl={model3dUrl}
                      posterUrl={product.imageUrl ?? undefined}
                      productName={product.name}
                      className="!h-full !min-h-0 rounded-[2rem]"
                    />
                    <button
                      type="button"
                      onClick={() => setActive3DProductId(null)}
                      className="absolute right-3 top-3 z-20 rounded-full bg-black/85 p-2 text-white shadow-xl"
                      aria-label="Cerrar modelo 3D"
                    >
                      <X size={16} />
                    </button>
                  </>
                ) : (
                  <>
                    <PublicImage
                      src={product.imageUrl || "/placeholder-shoe.svg"}
                      alt={product.name}
                      width={600}
                      height={600}
                      className="h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 600px"
                    />
                    {has3D && (
                      <button
                        type="button"
                        onClick={() => setActive3DProductId(product.id)}
                        className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-black px-3.5 py-2 text-[9px] font-black uppercase italic tracking-wider text-white shadow-xl transition-colors hover:bg-blue-600"
                        aria-label={"Ver " + product.name + " en 3D"}
                      >
                        <Rotate3d size={14} /> 3D
                      </button>
                    )}
                  </>
                )}
              </div>

              <div className="flex flex-1 flex-col px-2">
                <button
                  type="button"
                  onClick={() => openQuickView(product)}
                  className="block min-w-0 text-left"
                >
                  <h3 className="break-words text-lg font-black uppercase italic leading-tight tracking-tight text-[#f5e8d2] hover:text-[#e5a15f]">
                    {product.name}
                  </h3>
                </button>
                <p className="mt-1.5 text-[9px] font-bold uppercase tracking-widest text-[#c5a987]">
                  {product.category || "Calzado nacional"}
                </p>
                <div className="mt-3 flex flex-wrap items-end gap-2">
                  <span className="text-2xl font-black italic text-[#e7a35e]">
                    ${price.toLocaleString("es-CO")}
                  </span>
                  {hasDiscount && (
                    <span className="text-xs font-bold text-[#a58b70] line-through">
                      ${basePrice.toLocaleString("es-CO")}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 border-t border-[#70513b] px-2 pt-4">
                <p className="mb-3 text-[9px] font-bold uppercase tracking-widest text-[#c5a987]">
                  {colorsCount} colores · {sizesCount} tallas {has3D ? "· Modelo 3D" : "· Fotografía"}
                </p>
                <Button
                  type="button"
                  onClick={() => openQuickView(product)}
                  className="w-full rounded-2xl border border-[#d18a50] bg-[#a94f32] py-3.5 text-[10px] font-black uppercase italic text-[#fff0d9] shadow-md transition-colors hover:bg-[#c16a3d]"
                >
                  <ShoppingBag size={15} className="mr-2" /> Ver producto y elegir talla
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      {selectedProduct && (
        <ProductQuickView
          key={selectedProduct.id}
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          isDemo={isDemo}
          onDemoAdd={isDemo ? addDemoItem : undefined}
        />
      )}
      {isDemoCartOpen && isDemo && (
        <div className="fixed inset-0 z-[100] flex justify-end bg-black/60" role="dialog" aria-modal="true" aria-label="Carrito de demostración">
          <button type="button" className="absolute inset-0" aria-label="Cerrar carrito DEMO" onClick={() => setIsDemoCartOpen(false)} />
          <aside className="relative flex h-dvh w-full max-w-md flex-col bg-white p-5 text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div><p className="text-[10px] font-black uppercase tracking-widest text-amber-700">Simulación</p><h2 className="text-xl font-black uppercase">Carrito DEMO</h2></div>
              <button type="button" onClick={() => setIsDemoCartOpen(false)} aria-label="Cerrar carrito" className="rounded-full p-2 hover:bg-slate-100"><X size={20} /></button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto py-4">
              {demoCart.length === 0 ? <p className="py-12 text-center text-sm text-slate-500">Agrega productos de demostración para probar el carrito.</p> : demoCart.map((item) => (
                <div key={item.variantId} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                  {item.image && <PublicImage src={item.image} alt={item.name} width={64} height={64} className="h-16 w-16 rounded-lg object-contain" sizes="64px" />}
                  <div className="min-w-0 flex-1"><p className="truncate text-xs font-black">{item.name}</p><p className="mt-1 text-[10px] text-slate-500">Talla {item.size} · {item.color} · Cant. {item.quantity}</p><p className="mt-1 text-sm font-black">${(item.price * item.quantity).toLocaleString("es-CO")}</p></div>
                  <button type="button" onClick={() => setDemoCart((current) => current.filter((line) => line.variantId !== item.variantId))} aria-label={"Quitar " + item.name} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
            <div className="border-t border-slate-200 pt-4">
              <div className="mb-3 flex items-center justify-between"><span className="text-xs font-bold uppercase text-slate-500">Total simulado</span><span className="text-xl font-black">${demoTotal.toLocaleString("es-CO")}</span></div>
              <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold leading-relaxed text-amber-900">Modo de prueba: este carrito no crea pedidos, no reserva inventario y no permite pagos.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setDemoCart([])} disabled={demoCart.length === 0} className="rounded-xl border border-slate-300 px-3 py-3 text-xs font-bold uppercase disabled:opacity-40">Vaciar</button>
                <button type="button" onClick={() => setIsDemoCartOpen(false)} className="rounded-xl bg-slate-950 px-3 py-3 text-xs font-bold uppercase text-white">Seguir viendo</button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};

