"use client";

import React, { useMemo, useState } from "react";
import { Product } from "@/types/product";
import { ShoppingBag, Sparkles, CheckCircle2, Rotate3d, Layers, ArrowRight, Zap, ShieldCheck } from "lucide-react";
import { useCartStore } from "@/stores/useCartStore";
import { TransparentProductImage } from "@/components/ui/TransparentProductImage";
import { PublicImage } from "@/components/ui/PublicImage";
import { getProductModel3dUrl, isProductGlbUrl } from "@/lib/product-media";

interface CyberShoeShowcaseProps {
  products: Product[];
}

export const CyberShoeShowcase: React.FC<CyberShoeShowcaseProps> = ({ products }) => {
  const addItem = useCartStore((state) => state.addItem);
  const cartItems = useCartStore((state) => state.items);
  const getTotalPrice = useCartStore((state) => state.getTotalPrice);

  const activeProducts = useMemo(() => {
    if (!Array.isArray(products) || products.length === 0) return [];
    return products.filter((p) => p.active);
  }, [products]);

  const [selectedProductIndex, setSelectedProductIndex] = useState(0);
  const currentProduct = activeProducts[selectedProductIndex] ?? activeProducts[0] ?? null;

  const variants = useMemo(
    () => (Array.isArray(currentProduct?.variants) ? currentProduct.variants : []),
    [currentProduct],
  );

  const colors = useMemo(
    () => Array.from(new Set(variants.map((v) => v.color).filter(Boolean))),
    [variants],
  );

  const [selectedColor, setSelectedColor] = useState(colors[0] ?? "");
  const effectiveColor = colors.includes(selectedColor) ? selectedColor : (colors[0] ?? "");

  const colorVariants = useMemo(
    () => variants.filter((v) => !effectiveColor || v.color === effectiveColor),
    [variants, effectiveColor],
  );

  const sizes = useMemo(
    () => Array.from(new Set(colorVariants.map((v) => v.size).filter(Boolean))),
    [colorVariants],
  );

  const [selectedSize, setSelectedSize] = useState(sizes[0] ?? "");
  const effectiveSize = sizes.includes(selectedSize) ? selectedSize : (sizes[0] ?? "");

  const selectedVariant =
    colorVariants.find((v) => v.size === effectiveSize && v.stock > 0) ??
    colorVariants.find((v) => v.size === effectiveSize) ??
    colorVariants[0] ??
    null;

  const [added, setAdded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!currentProduct) return null;

  const basePrice = Number(currentProduct.basePrice);
  const discountNum = currentProduct.discountPrice == null ? null : Number(currentProduct.discountPrice);
  const hasDiscount =
    discountNum !== null &&
    Number.isFinite(discountNum) &&
    Number.isFinite(basePrice) &&
    discountNum > 0 &&
    discountNum < basePrice;
  const price = hasDiscount && discountNum !== null ? discountNum : basePrice;

  const model3dUrl = getProductModel3dUrl(currentProduct.model3dUrl);
  const isGlb = isProductGlbUrl(model3dUrl);

  const handleAddToCart = () => {
    if (!selectedVariant || selectedVariant.stock <= 0 || price <= 0) return;
    const ok = addItem({
      variantId: selectedVariant.id,
      storeId: selectedVariant.storeId,
      name: currentProduct.name,
      price,
      quantity: 1,
      size: selectedVariant.size,
      color: selectedVariant.color,
      image: currentProduct.imageUrl ?? undefined,
    });

    if (!ok) {
      setErrorMsg("Solo puedes llevar pares de una misma tienda.");
      return;
    }
    setErrorMsg(null);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = getTotalPrice();

  return (
    <section className="relative isolate overflow-hidden rounded-[2rem] border border-cyan-500/20 bg-gradient-to-b from-[#070c18] via-[#0b1329] to-[#050914] p-4 text-white shadow-[0_30px_90px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:p-7 lg:p-9">
      {/* Background Cyber Neon Lighting */}
      <div className="pointer-events-none absolute -left-20 top-1/4 h-80 w-80 rounded-full bg-cyan-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute -right-20 bottom-1/4 h-80 w-80 rounded-full bg-[#b6f23a]/10 blur-[120px]" />

      {/* Top Header Bar */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-400/40 bg-cyan-400/10 text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.3)]">
            <Zap size={22} />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-[#b6f23a]">Vitrina interactiva Orígenes</span>
            <h2 className="font-['Space_Grotesk'] text-xl font-black uppercase tracking-tight text-white sm:text-2xl">
              Modelos de Alta Gama
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-slate-700 bg-[#090e1a] px-3.5 py-1.5 font-mono text-xs font-bold text-slate-300">
            {activeProducts.length} Modelo{activeProducts.length === 1 ? "" : "s"} disponible{activeProducts.length === 1 ? "" : "s"}
          </span>
        </div>
      </header>

      {/* Main Grid Stage (Viewer + Panel + Cart Preview) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_0.85fr] xl:grid-cols-[1.4fr_0.8fr_0.5fr] xl:gap-7">

        {/* 3D / 360 CENTRAL CYBER STAGE */}
        <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[1.75rem] border border-cyan-400/25 bg-[#050914]/90 shadow-2xl sm:aspect-[4/3] lg:aspect-auto">
          {/* Futuristic grid background */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.12)_0%,transparent_70%)]" />
          <div className="pointer-events-none absolute bottom-6 h-12 w-[60%] rounded-full bg-cyan-400/20 blur-2xl" />

          {/* Interactive Tech Hotspot Annotations */}
          <div className="pointer-events-none absolute left-6 top-8 z-10 hidden sm:block">
            <div className="flex items-center gap-2 rounded-xl border border-cyan-400/30 bg-[#090e1a]/90 px-3 py-1.5 text-[11px] font-bold text-cyan-200 backdrop-blur-md shadow-lg">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
              </span>
              Construcción Transpirable
            </div>
          </div>

          <div className="pointer-events-none absolute right-6 bottom-16 z-10 hidden sm:block">
            <div className="flex items-center gap-2 rounded-xl border border-[#b6f23a]/40 bg-[#090e1a]/90 px-3 py-1.5 text-[11px] font-bold text-[#b6f23a] backdrop-blur-md shadow-lg">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#b6f23a] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#b6f23a]" />
              </span>
              Amortiguación Superior
            </div>
          </div>

          {/* 3D Model / Image Rendering */}
          {isGlb && model3dUrl ? (
            <div className="h-full w-full">
              {React.createElement("model-viewer", {
                key: currentProduct.id,
                src: model3dUrl,
                poster: currentProduct.imageUrl || undefined,
                alt: currentProduct.name,
                "auto-rotate": true,
                "camera-controls": true,
                "shadow-intensity": "1.2",
                exposure: "1.1",
                style: { width: "100%", height: "100%", minHeight: "340px" },
              })}
            </div>
          ) : currentProduct.imageUrl ? (
            <div className="relative h-full w-full max-w-md p-6">
              <TransparentProductImage
                src={currentProduct.imageUrl}
                alt={currentProduct.name}
                className="h-full w-full object-contain drop-shadow-[0_25px_35px_rgba(0,0,0,0.8)] transition-transform duration-500 hover:scale-105"
              />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <Rotate3d size={48} />
              <p className="text-xs font-bold">Vista previa del calzado</p>
            </div>
          )}
        </div>

        {/* PRODUCT DETAILS CONTROL PANEL */}
        <div className="flex flex-col justify-between space-y-5 rounded-[1.75rem] border border-slate-800 bg-[#090e1a]/90 p-5 shadow-xl sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-cyan-300">
                {currentProduct.category || "Calzado"}
              </span>
              {hasDiscount && (
                <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-black uppercase text-rose-300">
                  Oferta Especial
                </span>
              )}
            </div>

            <h3 className="mt-3 font-['Space_Grotesk'] text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
              {currentProduct.name}
            </h3>

            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-3xl font-black text-[#b6f23a]">
                ${price.toLocaleString("es-CO")}
              </span>
              {hasDiscount && (
                <span className="text-sm font-bold text-slate-400 line-through">
                  ${basePrice.toLocaleString("es-CO")}
                </span>
              )}
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              {currentProduct.description || "Diseño urbano con estructura anatómica, confort premium y máxima durabilidad."}
            </p>
          </div>

          {/* Color Selector */}
          {colors.length > 0 && (
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Color ({effectiveColor})
              </label>
              <div className="flex flex-wrap gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      setSelectedColor(color);
                      setErrorMsg(null);
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-black uppercase transition ${
                      effectiveColor === color
                        ? "border-[#b6f23a] bg-[#b6f23a] text-slate-950 shadow-[0_0_12px_rgba(182,242,58,0.3)]"
                        : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size Pills Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Talla disponible
              </label>
              {selectedVariant && (
                <span className="text-[10px] font-bold text-[#b6f23a]">
                  {selectedVariant.stock > 0 ? `${selectedVariant.stock} en stock` : "Agotado"}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => {
                const isSelected = effectiveSize === size;
                const variantForSize = colorVariants.find((v) => v.size === size);
                const hasStock = variantForSize && variantForSize.stock > 0;

                return (
                  <button
                    key={size}
                    type="button"
                    disabled={!hasStock}
                    onClick={() => {
                      setSelectedSize(size);
                      setErrorMsg(null);
                    }}
                    className={`flex h-10 min-w-[2.75rem] items-center justify-center rounded-xl border text-xs font-black uppercase transition ${
                      isSelected
                        ? "border-cyan-400 bg-cyan-400 text-slate-950 shadow-[0_0_14px_rgba(34,211,238,0.4)]"
                        : hasStock
                        ? "border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500"
                        : "border-slate-800 bg-slate-950 text-slate-600 line-through opacity-40"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-center text-xs font-bold text-rose-300">
              {errorMsg}
            </p>
          )}

          {/* ADD TO CART ACTION BUTTON */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!selectedVariant || selectedVariant.stock <= 0}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-xs font-black uppercase tracking-wider transition-all duration-300 ${
              added
                ? "bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.5)]"
                : "bg-gradient-to-r from-[#b6f23a] to-emerald-400 text-slate-950 shadow-[0_8px_24px_rgba(16,185,129,0.25)] hover:brightness-110 active:scale-[0.99]"
            } disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {added ? (
              <>
                <CheckCircle2 size={18} /> ¡Añadido al Carrito!
              </>
            ) : (
              <>
                <ShoppingBag size={18} /> Añadir al Carrito (${price.toLocaleString("es-CO")})
              </>
            )}
          </button>
        </div>

        {/* SIDE LIVE CART SUMMARY WIDGET */}
        <div className="hidden flex-col justify-between rounded-[1.75rem] border border-slate-800 bg-[#070b14]/90 p-5 shadow-xl xl:flex">
          <div>
            <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-xs font-black uppercase tracking-widest text-[#b6f23a] flex items-center gap-1.5">
                <ShoppingBag size={14} /> Tu Carrito
              </span>
              <span className="rounded-full bg-[#b6f23a] px-2 py-0.5 text-[10px] font-black text-slate-950">
                {totalCartCount}
              </span>
            </div>

            {cartItems.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500">
                Tu carrito está vacío. Elige tu talla y añade tus Kicks.
              </p>
            ) : (
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {cartItems.map((item) => (
                  <div key={item.variantId} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#090e1a] p-2.5">
                    {item.image && (
                      <div className="h-12 w-12 shrink-0 rounded-lg bg-white p-1">
                        <PublicImage src={item.image} alt={item.name} width={48} height={48} className="h-full w-full object-contain" sizes="48px" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="truncate font-black text-white">{item.name}</p>
                      <p className="text-[10px] text-slate-400">T.{item.size} · x{item.quantity}</p>
                      <p className="font-bold text-[#b6f23a]">${(item.price * item.quantity).toLocaleString("es-CO")}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-slate-800 pt-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-400">Subtotal</span>
              <span className="text-lg font-black text-white">${totalPrice.toLocaleString("es-CO")}</span>
            </div>
            <a
              href="#catalogo-kicks"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 py-3 text-xs font-black uppercase text-cyan-300 transition hover:bg-cyan-400 hover:text-slate-950"
            >
              Ver Catálogo Completo <ArrowRight size={14} />
            </a>
          </div>
        </div>

      </div>

      {/* BOTTOM MODEL SELECTOR CAROUSEL (Switch between all available models cleanly) */}
      <div className="mt-7 border-t border-slate-800/80 pt-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
            <Layers size={13} className="text-cyan-400" /> Selecciona un modelo para exhibir en 3D
          </span>
          <span className="text-[10px] font-bold text-slate-500">
            {selectedProductIndex + 1} de {activeProducts.length}
          </span>
        </div>

        <div className="no-scrollbar flex items-center gap-3 overflow-x-auto pb-2">
          {activeProducts.map((product, idx) => {
            const isSelected = idx === selectedProductIndex;
            const pPrice = Number(product.discountPrice ?? product.basePrice);

            return (
              <button
                key={product.id}
                type="button"
                onClick={() => {
                  setSelectedProductIndex(idx);
                  setErrorMsg(null);
                }}
                className={`flex shrink-0 items-center gap-3 rounded-2xl border p-2.5 text-left transition-all ${
                  isSelected
                    ? "border-cyan-400 bg-cyan-400/15 shadow-[0_0_20px_rgba(34,211,238,0.25)] ring-1 ring-cyan-400"
                    : "border-slate-800 bg-[#090e1a]/80 hover:border-slate-700 hover:bg-slate-900"
                }`}
              >
                {product.imageUrl ? (
                  <div className="h-12 w-12 shrink-0 rounded-xl bg-white p-1">
                    <PublicImage src={product.imageUrl} alt={product.name} width={48} height={48} className="h-full w-full object-contain" sizes="48px" />
                  </div>
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-[#b6f23a]">
                    <Rotate3d size={20} />
                  </div>
                )}
                <div className="min-w-0 pr-2">
                  <p className={`truncate text-xs font-black ${isSelected ? "text-cyan-300" : "text-white"}`}>
                    {product.name}
                  </p>
                  <p className="text-[11px] font-bold text-[#b6f23a]">${pPrice.toLocaleString("es-CO")}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
