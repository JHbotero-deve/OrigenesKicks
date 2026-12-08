"use client";

import React, { useState } from "react";
import { Product, Variant } from "@/types/product";
import { X, Rotate3d, ShoppingBag, Trash2 } from "lucide-react";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import { Button } from "@/components/ui/Button";
import { PublicImage } from "@/components/ui/PublicImage";
import { getProductModel3dUrl } from "@/lib/product-media";
import { useCartStore } from "@/stores/useCartStore";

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

function UnifiedProductCard({
  product,
  isDemo,
  onDemoAdd,
}: {
  product: Product;
  isDemo: boolean;
  onDemoAdd?: (item: DemoCartLine) => void;
}) {
  const variants = product.variants ?? [];
  const colors = Array.from(new Set(variants.map((v) => v.color).filter(Boolean)));
  const [selectedColor, setSelectedColor] = useState(colors[0] ?? "");

  const colorVariants = variants.filter((v) => !selectedColor || v.color === selectedColor);
  const sizes = Array.from(new Set(colorVariants.map((v) => v.size).filter(Boolean)));
  const [selectedSize, setSelectedSize] = useState(sizes[0] ?? "");

  const selectedVariant =
    colorVariants.find((v) => v.size === selectedSize) ??
    colorVariants.find((v) => v.stock > 0) ??
    colorVariants[0] ??
    null;

  const [show3D, setShow3D] = useState(false);
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((state) => state.addItem);

  const model3dUrl = getProductModel3dUrl(product.model3dUrl);
  const has3D = Boolean(model3dUrl);

  const price = Number(product.discountPrice ?? product.basePrice);
  const basePrice = Number(product.basePrice);
  const hasDiscount = Number.isFinite(price) && Number.isFinite(basePrice) && price < basePrice;

  const handleAdd = () => {
    if (!selectedVariant || selectedVariant.stock <= 0) return;
    if (isDemo && onDemoAdd) {
      onDemoAdd({
        variantId: selectedVariant.id,
        name: product.name,
        price,
        quantity: 1,
        size: selectedVariant.size,
        color: selectedVariant.color,
        image: product.imageUrl ?? undefined,
      });
    } else {
      addItem({
        variantId: selectedVariant.id,
        storeId: selectedVariant.storeId,
        name: product.name,
        price,
        quantity: 1,
        size: selectedVariant.size,
        color: selectedVariant.color,
        image: product.imageUrl ?? undefined,
      });
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  return (
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[2rem] border border-slate-800/90 bg-[#0d121d]/95 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all duration-300 hover:border-cyan-400/50 text-slate-100">
      {isDemo && (
        <span className="absolute left-6 top-6 z-10 rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-[9px] font-black uppercase tracking-wider text-amber-300 backdrop-blur-sm">
          DEMO
        </span>
      )}
      {product.salesCount > 10 && (
        <div className="absolute right-[-38px] top-6 z-10 rotate-45 bg-cyan-500 px-10 py-1 text-[8px] font-black uppercase italic tracking-widest text-slate-950 shadow-lg">
          Los más pedidos
        </div>
      )}

      {/* Media Container with 3D / 360 toggle */}
      <div className="relative mb-4 aspect-square overflow-hidden rounded-[1.5rem] border border-slate-800/80 bg-gradient-to-b from-[#131b2e] via-[#0b101b] to-[#080c14] flex items-center justify-center">
        <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-cyan-500/10 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-violet-500/10 blur-2xl" />

        {show3D && has3D ? (
          <>
            <Product3DViewer
              modelUrl={model3dUrl}
              posterUrl={product.imageUrl ?? undefined}
              productName={product.name}
              className="!h-full !min-h-0 rounded-[1.75rem]"
            />
            <button
              type="button"
              onClick={() => setShow3D(false)}
              className="absolute right-3 top-3 z-20 rounded-full bg-black/85 p-2 text-white shadow-xl hover:bg-black"
              aria-label="Ver fotografía"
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
              className="relative z-[1] h-full w-full object-contain p-4 drop-shadow-[0_14px_24px_rgba(0,0,0,0.75)] transition-transform duration-500 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 600px"
            />
            {has3D && (
              <button
                type="button"
                onClick={() => setShow3D(true)}
                className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-[9px] font-black uppercase italic tracking-wider text-cyan-300 shadow-xl transition-colors hover:bg-cyan-500 hover:text-slate-950"
                aria-label={"Ver " + product.name + " en 360 o 3D"}
              >
                <Rotate3d size={14} /> 360° / 3D
              </button>
            )}
          </>
        )}
      </div>

      {/* Info & Selectors */}
      <div className="flex flex-1 flex-col px-2">
        <h3 className="break-words text-base font-black uppercase italic leading-tight tracking-tight text-slate-100">
          {product.name}
        </h3>
        <p className="mt-1 text-[9px] font-bold uppercase tracking-widest text-cyan-400">
          {product.category || "Calzado nacional"}
        </p>
        <div className="mt-2 flex items-end gap-2">
          <span className="text-xl font-black italic text-white">${price.toLocaleString("es-CO")}</span>
          {hasDiscount && (
            <span className="text-xs font-bold text-slate-500 line-through">
              ${basePrice.toLocaleString("es-CO")}
            </span>
          )}
        </div>

        {/* Color Selector */}
        {colors.length > 0 && (
          <div className="mt-3">
            <p className="mb-1 text-[9px] font-black uppercase tracking-wider text-slate-400">Color</p>
            <div className="flex flex-wrap gap-1.5">
              {colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => {
                    setSelectedColor(color);
                    const nextVar = variants.find((v) => v.color === color);
                    if (nextVar) setSelectedSize(nextVar.size);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase transition border ${
                    selectedColor === color
                      ? "border-cyan-400 bg-cyan-400/20 text-cyan-300"
                      : "border-slate-800 bg-[#131a29] text-slate-400 hover:text-white"
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Size Selector */}
        {sizes.length > 0 && (
          <div className="mt-3">
            <p className="mb-1 text-[9px] font-black uppercase tracking-wider text-slate-400">Talla</p>
            <div className="flex flex-wrap gap-1.5">
              {sizes.map((size) => {
                const varItem = colorVariants.find((v) => v.size === size);
                const isAvailable = varItem && varItem.stock > 0;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => setSelectedSize(size)}
                    className={`h-8 min-w-[2rem] rounded-lg px-2 text-[10px] font-black transition border disabled:opacity-20 ${
                      selectedSize === size
                        ? "border-cyan-300 bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.3)]"
                        : "border-slate-800 bg-[#131a29] text-slate-300 hover:border-cyan-400/50 hover:text-white"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Add to Cart button */}
      <div className="mt-4 border-t border-slate-800/80 pt-3">
        {added ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/25 py-3 text-center text-xs font-black uppercase text-emerald-300">
            ¡Añadido al carrito!
          </div>
        ) : (
          <Button
            type="button"
            disabled={!selectedVariant || selectedVariant.stock <= 0}
            onClick={handleAdd}
            className="w-full rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 py-3.5 text-xs font-black uppercase italic text-slate-950 shadow-[0_8px_24px_rgba(34,211,238,0.25)] transition-all hover:from-cyan-300 hover:to-violet-400 disabled:opacity-40"
          >
            <ShoppingBag size={14} className="mr-2" />
            {selectedVariant && selectedVariant.stock > 0 ? "Añadir al carrito" : "Agotado"}
          </Button>
        )}
      </div>
    </article>
  );
}

export const ProductList: React.FC<ProductListProps> = ({ products, isDemo = false }) => {
  const [demoCart, setDemoCart] = useState<DemoCartLine[]>([]);
  const [isDemoCartOpen, setIsDemoCartOpen] = useState(false);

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
    <>
      {isDemo && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-amber-300">Catálogo DEMO</p>
            <p className="mt-1 text-xs text-slate-300">Productos ficticios · precios e inventario simulados · sin pedidos ni pagos reales.</p>
          </div>
          <button
            type="button"
            onClick={() => setIsDemoCartOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-300 px-4 py-3 text-xs font-black uppercase text-slate-950"
          >
            <ShoppingBag size={15} /> Carrito DEMO ({demoCart.reduce((total, item) => total + item.quantity, 0)})
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => (
          <UnifiedProductCard
            key={product.id}
            product={product}
            isDemo={isDemo}
            onDemoAdd={isDemo ? addDemoItem : undefined}
          />
        ))}
      </div>

      {isDemoCartOpen && isDemo && (
        <div className="fixed inset-0 z-[100] flex justify-end bg-black/60" role="dialog" aria-modal="true" aria-label="Carrito de demostración">
          <button type="button" className="absolute inset-0" aria-label="Cerrar carrito DEMO" onClick={() => setIsDemoCartOpen(false)} />
          <aside className="relative flex h-dvh w-full max-w-md flex-col bg-white p-5 text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-700">Simulación</p>
                <h2 className="text-xl font-black uppercase">Carrito DEMO</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsDemoCartOpen(false)}
                aria-label="Cerrar carrito"
                className="rounded-full p-2 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto py-4">
              {demoCart.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-500">Agrega productos de demostración para probar el carrito.</p>
              ) : (
                demoCart.map((item) => (
                  <div key={item.variantId} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                    {item.image && (
                      <PublicImage src={item.image} alt={item.name} width={64} height={64} className="h-16 w-16 rounded-lg object-contain" sizes="64px" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-black">{item.name}</p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        Talla {item.size} · {item.color} · Cant. {item.quantity}
                      </p>
                      <p className="mt-1 text-sm font-black">${(item.price * item.quantity).toLocaleString("es-CO")}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDemoCart((current) => current.filter((line) => line.variantId !== item.variantId))}
                      aria-label={"Quitar " + item.name}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-slate-200 pt-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Total simulado</span>
                <span className="text-xl font-black">${demoTotal.toLocaleString("es-CO")}</span>
              </div>
              <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold leading-relaxed text-amber-900">
                Modo de prueba: este carrito no crea pedidos, no reserva inventario y no permite pagos.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDemoCart([])}
                  disabled={demoCart.length === 0}
                  className="rounded-xl border border-slate-300 px-3 py-3 text-xs font-bold uppercase disabled:opacity-40"
                >
                  Vaciar
                </button>
                <button
                  type="button"
                  onClick={() => setIsDemoCartOpen(false)}
                  className="rounded-xl bg-slate-950 px-3 py-3 text-xs font-bold uppercase text-white"
                >
                  Seguir viendo
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
