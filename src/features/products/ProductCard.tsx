"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Eye, Flame, Rotate3d, ShoppingBag, Sparkles, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TransparentProductImage } from "@/components/ui/TransparentProductImage";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import { getProductModel3dUrl, isProductGlbUrl, isProductVideoUrl } from "@/lib/product-media";
import { getColorHexForUi } from "@/lib/utils";
import { useCartStore } from "@/stores/useCartStore";
import {
  isCard3DActive,
  prioritizeCard,
  setCardVisible,
  subscribeWebGLSlots,
} from "@/lib/webgl-slot-manager";
import type { Product } from "@/types/product";

export type DemoCartLine = {
  variantId: string;
  name: string;
  price: number;
  quantity: number;
  size: string;
  color: string;
  image?: string;
};

interface Props {
  product: Product;
  isDemo?: boolean;
  onDemoAdd?: (item: DemoCartLine) => void;
  onQuickView?: (product: Product) => void;
  previewMode?: boolean;
  localPreviewNote?: string;
}

export const ProductCard: React.FC<Props> = ({
  product,
  isDemo = false,
  onDemoAdd,
  onQuickView,
  previewMode = false,
  localPreviewNote,
}) => {
  const addItem = useCartStore((state) => state.addItem);
  const variants = useMemo(() => (Array.isArray(product.variants) ? product.variants : []), [product.variants]);

  const colors = useMemo(
    () => Array.from(new Set(variants.map((v) => v.color).filter(Boolean))),
    [variants],
  );

  const initialVariant = useMemo(
    () => variants.find((v) => v.stock > 0) ?? variants[0] ?? null,
    [variants],
  );

  const [selectedColor, setSelectedColor] = useState(initialVariant?.color ?? colors[0] ?? "");
  const effectiveColor = colors.includes(selectedColor) ? selectedColor : (colors[0] ?? "");

  const colorVariants = useMemo(
    () => variants.filter((v) => !effectiveColor || v.color === effectiveColor),
    [variants, effectiveColor],
  );

  const sizes = useMemo(
    () => Array.from(new Set(colorVariants.map((v) => v.size).filter(Boolean))),
    [colorVariants],
  );

  const [selectedSize, setSelectedSize] = useState(initialVariant?.size ?? sizes[0] ?? "");
  const effectiveSize = sizes.includes(selectedSize)
    ? selectedSize
    : (colorVariants.find((v) => v.stock > 0)?.size ?? sizes[0] ?? "");

  const selectedVariant =
    colorVariants.find((v) => v.size === effectiveSize && v.stock > 0) ??
    colorVariants.find((v) => v.size === effectiveSize) ??
    colorVariants.find((v) => v.stock > 0) ??
    colorVariants[0] ??
    null;

  const model3dUrl = getProductModel3dUrl(product.model3dUrl);
  const isVideo360 = isProductVideoUrl(model3dUrl);
  const isGlb3d = isProductGlbUrl(model3dUrl);
  const has3D = Boolean(model3dUrl);

  const cardRef = useRef<HTMLElement>(null);
  const slotId = useMemo(
    () => `${previewMode ? "preview" : "card"}-${product.id}`,
    [previewMode, product.id],
  );
  const slotActive = useSyncExternalStore(
    subscribeWebGLSlots,
    () => (isGlb3d ? isCard3DActive(slotId) : false),
    () => false,
  );
  const [showInteractive, setShowInteractive] = useState(false);
  const [videoVisible, setVideoVisible] = useState(previewMode);

  useEffect(() => {
    if (!isVideo360) return;
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => setVideoVisible(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: "80px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [isVideo360, slotId]);

  const [added, setAdded] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);

  useEffect(() => {
    if (!isGlb3d) return;
    if (previewMode) {
      prioritizeCard(slotId);
    }

    const node = cardRef.current;
    let observer: IntersectionObserver | null = null;
    if (node && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const isVisible = entries.some((entry) => entry.isIntersecting);
          setCardVisible(slotId, isVisible);
        },
        { rootMargin: "40px 0px" },
      );
      observer.observe(node);
    } else {
      setCardVisible(slotId, true);
    }

    return () => {
      observer?.disconnect();
      setCardVisible(slotId, false);
    };
  }, [isGlb3d, previewMode, slotId]);

  const basePrice = Number(product.basePrice);
  const discountNum = product.discountPrice == null ? null : Number(product.discountPrice);
  const hasDiscount =
    discountNum !== null &&
    Number.isFinite(discountNum) &&
    Number.isFinite(basePrice) &&
    discountNum > 0 &&
    discountNum < basePrice;
  const price = hasDiscount && discountNum !== null ? discountNum : basePrice;
  const discountPercent = hasDiscount && basePrice > 0 ? Math.round(((basePrice - price) / basePrice) * 100) : 0;

  const totalStock = variants.reduce((sum, v) => sum + Number(v.stock || 0), 0);

  const handleSelectColor = (color: string) => {
    setSelectedColor(color);
    const nextColorVariants = variants.filter((v) => v.color === color);
    const preferred = nextColorVariants.find((v) => v.stock > 0) ?? nextColorVariants[0];
    if (preferred) setSelectedSize(preferred.size);
    setCartError(null);
  };

  const handleAdd = () => {
    if (previewMode) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1600);
      return;
    }
    if (!selectedVariant || selectedVariant.stock <= 0 || !Number.isFinite(price) || price <= 0) return;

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
      const ok = addItem({
        variantId: selectedVariant.id,
        storeId: selectedVariant.storeId,
        name: product.name,
        price,
        quantity: 1,
        size: selectedVariant.size,
        color: selectedVariant.color,
        image: product.imageUrl ?? undefined,
      });
      if (!ok) {
        setCartError("Solo puedes llevar pares de una misma tienda por pedido.");
        return;
      }
    }
    setCartError(null);
    setAdded(true);
    setTimeout(() => setAdded(false), 2200);
  };



  const showLive3D = showInteractive && ((isVideo360 && (videoVisible || previewMode || typeof IntersectionObserver === "undefined")) || (isGlb3d && slotActive));

  return (
    <article
      ref={cardRef}
      onPointerEnter={activate3D}
      className="group relative flex min-w-0 flex-col overflow-hidden rounded-[1.5rem] border border-white/10 bg-[#10151d] text-slate-100 shadow-[0_16px_42px_rgba(0,0,0,0.28)] transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:shadow-[0_24px_55px_rgba(0,0,0,0.4)]"
    >
      {/* Clean product photography stage */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#f1f0ec]">
        {/* Product badges */}
        <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap gap-1.5">
          {isDemo && (
            <span className="rounded-full border border-amber-300/40 bg-amber-400/90 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-slate-950 shadow">
              DEMO
            </span>
          )}
          {hasDiscount && discountPercent > 0 && (
            <span className="rounded-full bg-[#b6f23a] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-slate-950 shadow-[0_0_16px_rgba(182,242,58,0.4)]">
              -{discountPercent}% OFF
            </span>
          )}
          {product.salesCount > 10 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-black uppercase text-[#b6f23a] backdrop-blur-md">
              <Flame size={11} /> Top
            </span>
          )}
          {product.isSpecial && !hasDiscount && (
            <span className="inline-flex items-center gap-1 rounded-full bg-cyan-400 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-950">
              <Sparkles size={11} /> Drop
            </span>
          )}
        </div>

        {/* Top Right Quick Actions & 360 Toggle */}
        <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
          {has3D && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const next = !showInteractive;
                setShowInteractive(next);
                if (next && isGlb3d) prioritizeCard(slotId);
              }}
              aria-label={showInteractive ? "Ver fotografía" : isGlb3d ? "Ver modelo 3D real" : "Reproducir video 360"}
              className="flex h-7 px-2 items-center justify-center gap-1 rounded-full border border-cyan-400/40 bg-slate-950/85 text-[10px] font-black text-cyan-300 backdrop-blur-md transition hover:bg-cyan-400 hover:text-slate-950 shadow"
              title={showInteractive ? "Ver fotografía" : isGlb3d ? "Ver modelo 3D real" : "Reproducir video 360°"}
            >
              <Rotate3d size={12} /> {forcePhoto ? "Foto" : isVideo360 ? "360°" : "3D"}
            </button>
          )}
          {!previewMode && onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              aria-label={`Vista rápida de ${product.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-slate-950/75 text-slate-200 backdrop-blur-md transition hover:border-[#b6f23a] hover:text-[#b6f23a]"
              title="Vista rápida"
            >
              <Eye size={14} />
            </button>
          )}
        </div>

        {showLive3D ? (
          <Product3DViewer
            key={`${product.id}-${model3dUrl}`}
            modelUrl={model3dUrl}
            posterUrl={product.imageUrl ?? undefined}
            productName={product.name}
            compact
            seamless
            className="!h-full !min-h-0"
          />
        ) : (
          <div
            onPointerDown={handleCardPointerDown}
            onPointerMove={handleCardPointerMove}
            onPointerUp={handleCardPointerUp}
            onPointerCancel={handleCardPointerUp}
            className="relative flex h-full w-full items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing touch-pan-y select-none"
            style={{ touchAction: cardZoom > 1 ? "none" : "pan-y" }}
          >
            <TransparentProductImage
              src={product.imageUrl || "/placeholder-shoe.svg"}
              alt={product.name}
              className="h-full w-full object-contain p-7 drop-shadow-[0_18px_22px_rgba(0,0,0,0.12)] pointer-events-none"
            />
          </div>
        )}

      </div>

      {/* Card Body with tight, clean spacing */}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {localPreviewNote && (
          <p className="mb-2 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold text-amber-200">
            {localPreviewNote}
          </p>
        )}

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#b6f23a]">
              {product.category || "Streetwear"}
            </span>
            {previewMode || isDemo ? (
              <h3 className="mt-0.5 line-clamp-1 font-['Space_Grotesk'] text-sm font-black uppercase tracking-tight text-white sm:text-base">
                {product.name}
              </h3>
            ) : (
              <Link href={`/products/${product.id}`} className="group/link block">
                <h3 className="mt-0.5 line-clamp-1 font-['Space_Grotesk'] text-sm font-black uppercase tracking-tight text-white transition group-hover/link:text-[#b6f23a] sm:text-base">
                  {product.name}
                </h3>
              </Link>
            )}
          </div>

          <div className="shrink-0 text-right">
            {hasDiscount && (
              <p className="text-[10px] font-bold text-slate-400 line-through">
                ${basePrice.toLocaleString("es-CO")}
              </p>
            )}
            <p className="font-['Space_Grotesk'] text-sm font-black leading-none text-[#b6f23a] sm:text-lg">
              ${(Number.isFinite(price) ? price : 0).toLocaleString("es-CO")}
            </p>
          </div>
        </div>

        {/* Color Swatches */}
        {colors.length > 1 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {colors.map((color) => {
              const active = effectiveColor === color;
              const colorHasStock = variants.some((v) => v.color === color && v.stock > 0);
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => handleSelectColor(color)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${
                    active
                      ? "border-[#b6f23a] bg-[#b6f23a]/15 text-white"
                      : "border-white/10 bg-white/5 text-slate-300 hover:border-white/30"
                  } ${!colorHasStock ? "opacity-45" : ""}`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/40"
                    style={{ backgroundColor: getColorHexForUi(color) }}
                  />
                  <span className="max-w-[85px] truncate">{color}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Size Pills */}
        {sizes.length > 0 && (
          <div className="mt-2.5">
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="font-bold uppercase tracking-wider text-slate-400">Talla</span>
              {selectedVariant && (
                <span className={`font-bold ${selectedVariant.stock > 0 ? "text-emerald-300" : "text-rose-400"}`}>
                  {selectedVariant.stock > 0 ? `${selectedVariant.stock} disp.` : "Agotado"}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {sizes.map((size) => {
                const varItem = colorVariants.find((v) => v.size === size);
                const isAvailable = Boolean(varItem && varItem.stock > 0);
                const active = effectiveSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={!isAvailable && !previewMode}
                    onClick={() => {
                      setSelectedSize(size);
                      setCartError(null);
                    }}
                    className={`h-8 min-w-[2rem] rounded-lg border px-1.5 text-xs font-black transition disabled:cursor-not-allowed disabled:opacity-25 ${
                      active
                        ? "border-[#b6f23a] bg-[#b6f23a] text-slate-950 shadow-[0_0_12px_rgba(182,242,58,0.35)]"
                        : isAvailable
                          ? "border-white/10 bg-white/5 text-slate-200 hover:border-cyan-400/50"
                          : "border-white/5 bg-white/5 text-slate-500 line-through"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {variants.length === 0 && (
          <p className="mt-2.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-[10px] font-semibold text-amber-200">
            Agrega al menos una talla y color.
          </p>
        )}

        {cartError && (
          <p role="alert" className="mt-2 rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-[10px] font-semibold text-rose-300">
            {cartError}
          </p>
        )}

        {/* CTA Footer */}
        <div className="mt-auto flex items-center gap-2 pt-3">
          {added ? (
            <div className="flex-1 rounded-xl border border-[#b6f23a]/50 bg-[#b6f23a]/20 py-2.5 text-center text-xs font-black uppercase text-[#b6f23a]">
              {previewMode ? "¡Así se añade!" : "¡En el carrito!"}
            </div>
          ) : (
            <Button
              type="button"
              disabled={!previewMode && (!selectedVariant || selectedVariant.stock <= 0 || totalStock <= 0)}
              onClick={handleAdd}
              className="flex-1 rounded-xl bg-[#b6f23a] px-2 py-2.5 text-[10px] font-black uppercase text-[#10140b] transition hover:bg-[#c8ff50] disabled:opacity-40 sm:px-4 sm:text-xs sm:tracking-wide"
            >
              <ShoppingBag size={14} className="mr-1.5 shrink-0" />
              {previewMode
                ? "Añadir al carrito"
                : selectedVariant && selectedVariant.stock > 0
                  ? "Añadir al carrito"
                  : "Agotado"}
            </Button>
          )}

          {!previewMode && !isDemo && (
            <Link
              href={`/products/${product.id}`}
              aria-label={`Ver detalles de ${product.name}`}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:border-[#b6f23a] hover:text-[#b6f23a]"
              title="Ver ficha completa"
            >
              <ArrowUpRight size={16} />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
};
