"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Eye, Flame, Rotate3d, ShoppingBag, Sparkles, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PublicImage } from "@/components/ui/PublicImage";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import { getProductModel3dUrl } from "@/lib/product-media";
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
  const has3D = Boolean(model3dUrl);

  const cardRef = useRef<HTMLElement>(null);
  const slotId = useMemo(
    () => `${previewMode ? "preview" : "card"}-${product.id}`,
    [previewMode, product.id],
  );
  const slotActive = useSyncExternalStore(
    subscribeWebGLSlots,
    () => (has3D ? isCard3DActive(slotId) : false),
    () => false,
  );
  const [forcePhoto, setForcePhoto] = useState(false);

  // Interactive 3D tilt fallback for photo-only cards
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, dragging: false });
  const dragOrigin = useRef<{ x: number; y: number } | null>(null);

  const [added, setAdded] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);

  useEffect(() => {
    if (!has3D) return;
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
  }, [has3D, previewMode, slotId]);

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

  const activate3D = () => {
    if (!has3D) return;
    setForcePhoto(false);
    prioritizeCard(slotId);
  };

  const showLive3D = has3D && !forcePhoto && slotActive;

  return (
    <article
      ref={cardRef}
      onPointerEnter={activate3D}
      className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[1.5rem] border border-cyan-400/20 bg-[#0b1322]/95 text-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl transition-colors duration-300 hover:border-[#b6f23a]/60"
    >
      {/* Edge-to-edge full-bleed 3D model stage (NO inner white box margins) */}
      <div
        onPointerDown={(e) => {
          if (has3D) {
            activate3D();
            return;
          }
          dragOrigin.current = { x: e.clientX, y: e.clientY };
          setTilt((t) => ({ ...t, dragging: true }));
        }}
        onPointerMove={(e) => {
          if (has3D || !dragOrigin.current) return;
          const dx = Math.max(-45, Math.min(45, e.clientX - dragOrigin.current.x));
          const dy = Math.max(-30, Math.min(30, e.clientY - dragOrigin.current.y));
          setTilt({ rx: -dy * 0.45, ry: dx * 0.65, dragging: true });
        }}
        onPointerUp={() => {
          dragOrigin.current = null;
          setTilt({ rx: 0, ry: 0, dragging: false });
        }}
        onPointerLeave={() => {
          dragOrigin.current = null;
          setTilt({ rx: 0, ry: 0, dragging: false });
        }}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[radial-gradient(circle_at_50%_45%,_rgba(34,211,238,0.22),_rgba(16,185,129,0.12)_48%,_#070d1a_88%)] sm:aspect-[5/4]"
      >
        {/* Futuristic horizon glow & ring */}
        <div className="pointer-events-none absolute inset-x-6 bottom-3 h-8 rounded-full bg-cyan-400/15 blur-xl" />
        <div className="pointer-events-none absolute inset-x-10 bottom-4 h-3 rounded-full border border-cyan-300/25" />

        {/* Top Left Badges */}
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

        {/* Top Right Quick Actions */}
        <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
          {has3D && (
            <button
              type="button"
              onClick={() => {
                if (showLive3D) {
                  setForcePhoto(true);
                } else {
                  activate3D();
                }
              }}
              className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 bg-slate-950/75 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-300 backdrop-blur-md transition hover:bg-cyan-400 hover:text-slate-950"
              title={showLive3D ? "Ver foto" : "Activar giro 360°"}
            >
              <Rotate3d size={12} />
              {showLive3D ? "360° ON" : "360°"}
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
            modelUrl={model3dUrl}
            posterUrl={product.imageUrl ?? undefined}
            productName={product.name}
            compact
            seamless
            className="!h-full !min-h-0"
          />
        ) : (
          <div
            className="relative flex h-full w-full items-center justify-center"
            style={
              !has3D
                ? {
                    transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.dragging ? 1.05 : 1})`,
                    transition: tilt.dragging ? "none" : "transform 300ms ease",
                    cursor: "grab",
                  }
                : undefined
            }
          >
            <PublicImage
              src={product.imageUrl || "/placeholder-shoe.svg"}
              alt={product.name}
              width={700}
              height={560}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              sizes="(max-width: 640px) 96vw, (max-width: 1024px) 48vw, 380px"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0b1322] via-[#0b1322]/40 to-transparent" />
            {has3D && (
              <button
                type="button"
                onClick={activate3D}
                className="absolute bottom-2.5 left-1/2 z-10 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-[#b6f23a]/50 bg-slate-950/85 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#b6f23a] backdrop-blur-md"
              >
                <Rotate3d size={12} /> Toca para girar 360°
              </button>
            )}
          </div>
        )}
      </div>

      {/* Card Body with tight, clean spacing */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        {localPreviewNote && (
          <p className="mb-2 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold text-amber-200">
            {localPreviewNote}
          </p>
        )}

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-cyan-300">
              {product.category || "Streetwear"}
            </span>
            {previewMode || isDemo ? (
              <h3 className="mt-0.5 line-clamp-1 font-['Space_Grotesk'] text-base font-black uppercase tracking-tight text-white">
                {product.name}
              </h3>
            ) : (
              <Link href={`/products/${product.id}`} className="group/link block">
                <h3 className="mt-0.5 line-clamp-1 font-['Space_Grotesk'] text-base font-black uppercase tracking-tight text-white transition group-hover/link:text-[#b6f23a]">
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
            <p className="font-['Space_Grotesk'] text-lg font-black leading-none text-[#b6f23a]">
              ${(Number.isFinite(price) ? price : 0).toLocaleString("es-CO")}
            </p>
          </div>
        </div>

        {/* Color Swatches */}
        {colors.length > 0 && (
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
              className="flex-1 rounded-xl bg-gradient-to-r from-[#b6f23a] via-emerald-400 to-cyan-400 py-2.5 text-xs font-black uppercase tracking-wide text-slate-950 shadow-[0_8px_22px_rgba(34,211,238,0.2)] transition hover:brightness-105 disabled:opacity-40"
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
