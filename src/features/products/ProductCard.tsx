"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Eye, Flame, Rotate3d, ShoppingBag, Sparkles, ArrowUpRight, ZoomIn, ZoomOut } from "lucide-react";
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
  const [forcePhoto, setForcePhoto] = useState(false);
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

  // Smooth professional mouse-move tilt effect
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (showLive3D) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const xc = rect.width / 2;
    const yc = rect.height / 2;
    const rx = -((y - yc) / yc) * 4;
    const ry = ((x - xc) / xc) * 4;
    setTilt({ rx, ry });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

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

  // Interactive in-card pan and zoom for photos ("en su caja, sin salir de la página")
  const [cardZoom, setCardZoom] = useState(1);
  const [cardPan, setCardPan] = useState({ x: 0, y: 0 });
  const [isCardDragging, setIsCardDragging] = useState(false);
  const cardDragStart = useRef({ x: 0, y: 0 });

  const handleCardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (showLive3D || cardZoom <= 1) return;
    setIsCardDragging(true);
    cardDragStart.current = { x: e.clientX - cardPan.x, y: e.clientY - cardPan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isCardDragging || showLive3D) return;
    setCardPan({
      x: Math.max(-120, Math.min(120, e.clientX - cardDragStart.current.x)),
      y: Math.max(-120, Math.min(120, e.clientY - cardDragStart.current.y)),
    });
  };

  const handleCardPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isCardDragging) return;
    setIsCardDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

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
    if (!isGlb3d) return;
    setForcePhoto(false);
    prioritizeCard(slotId);
  };

  const showLive3D = !forcePhoto && ((isVideo360 && (videoVisible || previewMode || typeof IntersectionObserver === "undefined")) || (isGlb3d && slotActive));

  return (
    <article
      ref={cardRef}
      onPointerEnter={activate3D}
      className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0f172a]/90 text-slate-100 shadow-[0_12px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-colors duration-200 sm:rounded-[1.75rem] sm:shadow-[0_20px_50px_rgba(0,0,0,0.5)] sm:transition-all sm:duration-300 sm:hover:-translate-y-2 sm:hover:border-slate-700 sm:hover:shadow-[0_30px_70px_rgba(0,0,0,0.7)]"
    >
      {/* Edge-to-edge full-bleed 3D model stage with Professional Studio Lighting */}
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="product-media-stage relative aspect-square w-full overflow-hidden bg-gradient-to-b from-[#152038] via-[#0b1322] to-[#070b14]"
      >
        {/* Professional Studio Rim Lighting & Power Glow */}
        <div className="pointer-events-none absolute inset-x-4 bottom-2 h-10 rounded-full bg-cyan-400/20 blur-2xl" />
        <div className="pointer-events-none absolute inset-x-8 bottom-3 h-4 rounded-full border border-cyan-300/35 bg-cyan-500/10 shadow-[0_0_30px_rgba(6,182,212,0.35)]" />
        <div className="pointer-events-none absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-white/[0.05] via-transparent to-transparent" />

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

        {/* Top Right Quick Actions & 360 Toggle */}
        <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
          {has3D && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setForcePhoto((prev) => !prev);
              }}
              aria-label={forcePhoto ? "Activar vista interactiva" : isGlb3d ? "Ver modelo 3D real" : "Reproducir video 360"}
              className="flex h-7 px-2 items-center justify-center gap-1 rounded-full border border-cyan-400/40 bg-slate-950/85 text-[10px] font-black text-cyan-300 backdrop-blur-md transition hover:bg-cyan-400 hover:text-slate-950 shadow"
              title={forcePhoto ? "Activar vista interactiva" : isGlb3d ? "Ver modelo 3D real" : "Reproducir video 360°"}
            >
              <Rotate3d size={12} /> {forcePhoto ? "Foto" : isGlb3d ? "3D real" : "Video 360°"}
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
            style={{
              transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: isCardDragging ? "none" : "transform 150ms cubic-bezier(0.25, 1, 0.5, 1)",
              touchAction: cardZoom > 1 ? "none" : "pan-y",
            }}
          >
            <TransparentProductImage
              src={product.imageUrl || "/placeholder-shoe.svg"}
              alt={product.name}
              style={{
                transform: `scale(${cardZoom}) translate(${cardPan.x / cardZoom}px, ${cardPan.y / cardZoom}px)`,
                transition: isCardDragging ? "none" : "transform 150ms ease-out",
              }}
              className="h-full w-full object-contain p-3.5 drop-shadow-[0_24px_30px_rgba(0,0,0,0.9)] pointer-events-none"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0b1322] via-[#0b1322]/50 to-transparent" />
          </div>
        )}

        {/* Interactive In-Card Zoom & Move Controls */}
        {!showLive3D && (
          <div className="absolute bottom-2.5 left-2.5 z-20 flex items-center gap-1 rounded-full border border-cyan-400/30 bg-slate-950/85 p-1 backdrop-blur-md shadow">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCardZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))));
                if (cardZoom <= 1.25) setCardPan({ x: 0, y: 0 });
              }}
              className="flex h-6 w-6 items-center justify-center rounded-full text-cyan-300 transition hover:bg-cyan-400 hover:text-slate-950"
              title="Alejar"
            >
              <ZoomOut size={12} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCardZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))));
              }}
              className="flex h-6 w-6 items-center justify-center rounded-full text-cyan-300 transition hover:bg-cyan-400 hover:text-slate-950"
              title="Acercar"
            >
              <ZoomIn size={12} />
            </button>
            {(cardZoom > 1 || cardPan.x !== 0 || cardPan.y !== 0) && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCardZoom(1);
                  setCardPan({ x: 0, y: 0 });
                }}
                className="flex h-6 px-1.5 items-center justify-center rounded-full text-[9px] font-bold text-[#b6f23a] transition hover:bg-[#b6f23a] hover:text-slate-950"
                title="Restablecer"
              >
                Reset
              </button>
            )}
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
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-cyan-300">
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
              className="flex-1 rounded-xl bg-slate-100 px-2 py-2.5 text-[10px] font-black uppercase text-slate-950 transition-all hover:bg-white hover:scale-[1.02] disabled:opacity-40 shadow-[0_4px_20px_rgba(255,255,255,0.15)] sm:px-4 sm:text-xs sm:tracking-wide"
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
