"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Eye, Rotate3d, ShoppingBag, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import { PublicImage } from "@/components/ui/PublicImage";
import { useCartStore } from "@/stores/useCartStore";
import { getColorHexForUi } from "@/lib/utils";
import { getProductModel3dUrl, isProductGlbUrl, isProductVideoUrl } from "@/lib/product-media";
import type { Product, Variant } from "@/types/product";

export function ProductQuickView({
  product,
  onClose,
  isDemo = false,
  onDemoAdd,
}: {
  product: Product;
  onClose: () => void;
  isDemo?: boolean;
  onDemoAdd?: (item: { variantId: string; name: string; price: number; quantity: number; size: string; color: string; image?: string }) => void;
}) {
  const variants = product.variants ?? [];
  const model3dUrl = getProductModel3dUrl(product.model3dUrl);
  const galleryImages = Array.from(new Set([product.imageUrl, ...(product.galleryUrls ?? [])].filter((url): url is string => Boolean(url))));
  const [selectedImageUrl, setSelectedImageUrl] = useState(galleryImages[0] || "/placeholder-shoe.svg");
  const initialVariant = variants.find((variant) => variant.stock > 0) ?? variants[0] ?? null;
  const [selectedColor, setSelectedColor] = useState(initialVariant?.color ?? "");
  const [selectedSize, setSelectedSize] = useState(initialVariant?.size ?? "");
  const [selectedVariantId, setSelectedVariantId] = useState(initialVariant?.id ?? "");
  const [show3d, setShow3d] = useState(false);
  const [added, setAdded] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);
  const addItem = useCartStore((state) => state.addItem);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const colors = Array.from(new Set(variants.map((variant) => variant.color).filter(Boolean)));
  const colorVariants = variants.filter((variant) => variant.color === selectedColor);
  const sizes = Array.from(new Set(colorVariants.map((variant) => variant.size).filter(Boolean)));
  const selectedSizeVariants = colorVariants.filter((variant) => variant.size === selectedSize);
  const selectedVariant =
    selectedSizeVariants.find((variant) => variant.id === selectedVariantId) ??
    selectedSizeVariants.find((variant) => variant.stock > 0) ??
    selectedSizeVariants[0] ??
    null;
  const basePrice = Number(product.basePrice);
  const discountPrice = Number(product.discountPrice);
  const price =
    Number.isFinite(discountPrice) && discountPrice > 0 && discountPrice < basePrice
      ? discountPrice
      : basePrice;
  const hasDiscount = price < basePrice;

  const chooseColor = (color: string) => {
    const nextVariants = variants.filter((variant) => variant.color === color);
    const nextVariant = nextVariants.find((variant) => variant.stock > 0) ?? nextVariants[0];
    setSelectedColor(color);
    setSelectedSize(nextVariant?.size ?? "");
    setSelectedVariantId(nextVariant?.id ?? "");
    setAdded(false);
    setCartError(null);
  };

  const chooseSize = (size: string) => {
    const nextVariants = colorVariants.filter((variant) => variant.size === size);
    const nextVariant = nextVariants.find((variant) => variant.stock > 0) ?? nextVariants[0];
    setSelectedSize(size);
    setSelectedVariantId(nextVariant?.id ?? "");
    setAdded(false);
    setCartError(null);
  };

  const chooseStoreVariant = (variant: Variant) => {
    setSelectedVariantId(variant.id);
    setAdded(false);
    setCartError(null);
  };

  const handleAddToCart = () => {
    if (!selectedVariant || selectedVariant.stock <= 0 || !Number.isFinite(price) || price <= 0) return;

    if (isDemo) {
      onDemoAdd?.({
        variantId: selectedVariant.id,
        name: product.name,
        price,
        quantity: 1,
        size: selectedVariant.size,
        color: selectedVariant.color,
        image: product.imageUrl ?? undefined,
      });
      setCartError(null);
      setAdded(true);
      return;
    }

    const addedToCart = addItem({
      variantId: selectedVariant.id,
      storeId: selectedVariant.storeId,
      name: product.name,
      price,
      quantity: 1,
      size: selectedVariant.size,
      color: selectedVariant.color,
      image: product.imageUrl ?? undefined,
    });
    if (!addedToCart) {
      setCartError("El carrito solo puede incluir productos de una tienda. Finaliza o vacía el pedido actual antes de elegir otra tienda.");
      return;
    }

    setCartError(null);
    setAdded(true);
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 p-0 backdrop-blur-xs sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-quick-view-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="relative max-h-[92dvh] w-full max-w-5xl overflow-y-auto rounded-t-[2rem] border border-slate-700/80 bg-[#0e1525] text-slate-100 shadow-2xl sm:rounded-[2rem]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar vista del producto"
          className="sticky float-right right-4 top-4 z-30 m-3 rounded-full border border-slate-700 bg-slate-900/95 p-2.5 text-white shadow-md transition-all duration-150 hover:scale-105 active:scale-90 hover:bg-[#cca758] hover:text-slate-950"
        >
          <X size={18} />
        </button>

        <div className="clear-both grid gap-5 p-4 pt-1 sm:p-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:p-8">
          <div className="min-w-0">
            <div className="product-media-stage relative h-[270px] overflow-hidden rounded-2xl border border-cyan-400/25 sm:h-[380px] lg:h-[460px]">
              {show3d && model3dUrl ? (
                <Product3DViewer
                  modelUrl={model3dUrl}
                  posterUrl={product.imageUrl ?? undefined}
                  productName={product.name}
                  compact
                  seamless
                  className="!h-full !min-h-0"
                />
              ) : (
                <PublicImage
                  src={selectedImageUrl}
                  alt={product.name}
                  width={1000}
                  height={1000}
                  className="h-full w-full object-contain p-4"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              )}
            </div>
            {!show3d && galleryImages.length > 1 && (
              <div className="mt-3 grid grid-cols-5 gap-2">
                {galleryImages.map((url, index) => (
                  <button key={url} type="button" onClick={() => setSelectedImageUrl(url)} aria-label={`Ver fotografía ${index + 1}`} aria-pressed={selectedImageUrl === url} className={`overflow-hidden rounded-lg border-2 p-1 transition-all duration-150 hover:scale-105 active:scale-95 ${selectedImageUrl === url ? "border-[#cca758]" : "border-slate-700"}`}>
                    <PublicImage src={url} alt={`Vista ${index + 1} de ${product.name}`} width={100} height={100} className="aspect-square w-full object-contain" />
                  </button>
                ))}
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-slate-400">
                {model3dUrl ? isProductGlbUrl(model3dUrl) ? "Modelo 3D real · Vista interactiva" : isProductVideoUrl(model3dUrl) ? "Video del producto · Giro 360°" : "Vista del producto" : "Galería fotográfica del producto"}
              </p>
              {model3dUrl && (
                <button
                  type="button"
                  onClick={() => setShow3d((current) => !current)}
                  className="inline-flex items-center gap-2 rounded-full border border-[#cca758]/50 bg-[#cca758]/15 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-[#cca758] transition-all duration-150 hover:scale-105 active:scale-90 hover:bg-[#cca758] hover:text-slate-950"
                >
                  {show3d ? <Eye size={14} /> : <Rotate3d size={14} />}
                  {show3d ? "Ver foto" : isProductGlbUrl(model3dUrl) ? "Ver modelo 3D" : "Reproducir video 360°"}
                </button>
              )}
            </div>
          </div>

          <div className="flex min-w-0 flex-col">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300">
              {isDemo ? "DEMO · Simulación sin compra real" : "Orígenes Kicks · Selección directa"}
            </p>
            <h2
              id="product-quick-view-title"
              className="mt-1.5 break-words font-['Space_Grotesk'] text-2xl font-black uppercase tracking-tight text-white sm:text-3xl"
            >
              {product.name}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {product.description || "Calzado pensado para acompañarte todos los días."}
            </p>
            <div className="mt-3 flex items-end gap-3">
              <span className="font-['Space_Grotesk'] text-2xl font-black text-[#cca758] sm:text-3xl">
                ${price.toLocaleString("es-CO")}
              </span>
              {hasDiscount && (
                <span className="pb-1 text-sm font-semibold text-slate-400 line-through">
                  ${basePrice.toLocaleString("es-CO")}
                </span>
              )}
            </div>

            {colors.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  1. Elige un color
                </p>
                <div className="flex flex-wrap gap-2">
                  {colors.map((color) => {
                    const hasStock = variants.some((variant) => variant.color === color && variant.stock > 0);
                    const active = color === selectedColor;
                    return (
                      <button
                        key={color}
                        type="button"
                        disabled={!hasStock}
                        aria-pressed={active}
                        onClick={() => chooseColor(color)}
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold uppercase transition-all duration-150 hover:scale-105 active:scale-95 ${
                          active
                            ? "border-[#cca758] bg-[#cca758]/15 text-white"
                            : "border-slate-700 bg-[#090e1a] text-slate-300 hover:border-slate-500"
                        } disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-white/30"
                          style={{ backgroundColor: getColorHexForUi(color) }}
                        />
                        {color}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {sizes.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  2. Elige una talla
                </p>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((size) => {
                    const sizeVariants = colorVariants.filter((variant) => variant.size === size);
                    const hasStock = sizeVariants.some((variant) => variant.stock > 0);
                    const active = size === selectedSize;
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={!hasStock}
                        aria-pressed={active}
                        onClick={() => chooseSize(size)}
                        className={`flex h-10 min-w-[2.75rem] items-center justify-center rounded-xl border px-3 text-sm font-black transition-all duration-150 hover:scale-105 active:scale-90 ${
                          active
                            ? "border-[#cca758] bg-[#cca758] text-slate-950"
                            : "border-slate-700 bg-[#090e1a] text-slate-200 hover:border-emerald-400/60"
                        } disabled:cursor-not-allowed disabled:opacity-30`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedSizeVariants.length > 1 && (
              <div className="mt-4">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  3. Selecciona la sede
                </p>
                <div className="space-y-2">
                  {selectedSizeVariants.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={variant.stock <= 0}
                      aria-pressed={variant.id === selectedVariant?.id}
                      onClick={() => chooseStoreVariant(variant)}
                      className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs font-semibold transition-all duration-150 hover:scale-[1.01] active:scale-[0.98] ${
                        variant.id === selectedVariant?.id
                          ? "border-[#cca758] bg-[#cca758]/15 text-white"
                          : "border-slate-700 bg-[#090e1a] text-slate-300"
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      <span>{variant.store?.name || "Tienda"}</span>
                      <span>{variant.stock > 0 ? `${variant.stock} disp.` : "Agotado"}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedVariant && (
              <p className="mt-3 text-xs font-medium text-emerald-300" aria-live="polite">
                {selectedVariant.stock > 0
                  ? `${selectedVariant.stock} pares disponibles en ${selectedVariant.store?.name || "la tienda"}.`
                  : "Esta variante está agotada."}
              </p>
            )}

            {added && (
              <p className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-3 text-xs font-semibold text-emerald-200" role="status">
                <Check size={16} /> Añadido al carrito. Puedes seguir explorando aquí mismo.
              </p>
            )}
            {cartError && (
              <p className="mt-3 rounded-xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs font-semibold text-rose-200" role="alert">
                {cartError}
              </p>
            )}

            <div className="mt-auto pt-5">
              <Button
                type="button"
                onClick={handleAddToCart}
                disabled={!selectedVariant || selectedVariant.stock <= 0 || !Number.isFinite(price) || price <= 0}
                className="w-full rounded-2xl bg-gradient-to-r from-[#cca758] to-emerald-400 py-3.5 text-xs font-black uppercase tracking-wider text-slate-950 transition-all duration-150 hover:brightness-110 hover:scale-[1.01] active:scale-[0.97]"
              >
                <ShoppingBag size={16} className="mr-2" />
                {selectedVariant?.stock ? "Añadir al carrito" : "Agotado en esta variante"}
              </Button>
              {!isDemo && (
                <Link
                  href={`/products/${product.id}`}
                  onClick={onClose}
                  className="mt-3 block text-center text-xs font-bold uppercase tracking-wide text-slate-300 underline underline-offset-4 hover:text-[#cca758]"
                >
                  Ver ficha completa del producto
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
