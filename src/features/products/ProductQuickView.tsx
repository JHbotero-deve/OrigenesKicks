"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Eye, Rotate3d, ShoppingBag, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import { PublicImage } from "@/components/ui/PublicImage";
import { useCartStore } from "@/stores/useCartStore";
import { getColorHexForUi } from "@/lib/utils";
import { getProductModel3dUrl } from "@/lib/product-media";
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
      className="fixed inset-0 z-[90] flex items-center justify-center bg-stone-950/60 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-quick-view-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="relative max-h-[92dvh] w-full max-w-6xl overflow-y-auto rounded-[2rem] border border-stone-200 bg-[#faf9f6] shadow-xl sm:rounded-[2.5rem]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar vista del producto"
          className="absolute right-4 top-4 z-30 rounded-full bg-stone-900 p-2.5 text-white shadow-sm transition hover:bg-stone-700"
        >
          <X size={20} />
        </button>

        <div className="grid gap-6 p-4 sm:p-7 lg:grid-cols-[1.08fr_0.92fr] lg:gap-9 lg:p-9">
          <div className="min-w-0">
            <div className="relative h-[min(60vh,520px)] min-h-[320px] overflow-hidden rounded-[1.75rem] border border-stone-200/80 bg-[#f4f2ee]">
              {show3d ? (
                <Product3DViewer
                  modelUrl={model3dUrl}
                  posterUrl={product.imageUrl ?? undefined}
                  productName={product.name}
                  className="!h-full !min-h-0 rounded-[1.75rem]"
                />
              ) : (
                <PublicImage
                  src={product.imageUrl || "/placeholder-shoe.svg"}
                  alt={product.name}
                  width={1000}
                  height={1000}
                  className="h-full w-full object-contain p-8"
                  sizes="(max-width: 1024px) 100vw, 55vw"
                />
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                Giro 360° interactivo · Sin salir de esta vista
              </p>
              {model3dUrl && (
                <button
                  type="button"
                  onClick={() => setShow3d((current) => !current)}
                  className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-wide text-stone-800 transition hover:border-stone-900"
                >
                  {show3d ? <Eye size={14} /> : <Rotate3d size={14} />}
                  {show3d ? "Ver foto" : "Ver 360° / 3D"}
                </button>
              )}
            </div>
          </div>

          <div className="flex min-w-0 flex-col pt-8 lg:pt-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-500">
              {isDemo ? "DEMO · Simulación sin compra real" : "Orígenes Kicks · Selección directa"}
            </p>
            <h2
              id="product-quick-view-title"
              className="mt-2 break-words text-2xl font-extrabold uppercase tracking-tight text-stone-900 sm:text-3xl"
            >
              {product.name}
            </h2>
            <p className="mt-3 text-sm leading-6 text-stone-600">
              {product.description || "Calzado pensado para acompañarte todos los días."}
            </p>
            <div className="mt-4 flex items-end gap-3">
              <span className="text-2xl font-extrabold text-stone-900 sm:text-3xl">
                ${price.toLocaleString("es-CO")}
              </span>
              {hasDiscount && (
                <span className="pb-1 text-sm font-semibold text-stone-400 line-through">
                  ${basePrice.toLocaleString("es-CO")}
                </span>
              )}
            </div>

            {colors.length > 0 ? (
              <div className="mt-6">
                <p className="mb-2.5 text-[10px] font-bold uppercase tracking-widest text-stone-600">
                  1. Elige un color
                </p>
                <div className="flex flex-wrap gap-2">
                  {colors.map((color) => {
                    const hasStock = variants.some(
                      (variant) => variant.color === color && variant.stock > 0,
                    );
                    const active = color === selectedColor;
                    return (
                      <button
                        key={color}
                        type="button"
                        disabled={!hasStock}
                        aria-pressed={active}
                        onClick={() => chooseColor(color)}
                        className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[10px] font-bold uppercase transition ${
                          active
                            ? "border-stone-900 bg-stone-900 text-white"
                            : "border-stone-200 bg-white text-stone-700 hover:border-stone-400"
                        } disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-stone-300"
                          style={{ backgroundColor: getColorHexForUi(color) }}
                        />
                        {color}
                        {!hasStock && " · Agotado"}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                Este producto todavía no tiene variantes de color configuradas.
              </p>
            )}

            {sizes.length > 0 && (
              <div className="mt-5">
                <p className="mb-2.5 text-[10px] font-bold uppercase tracking-widest text-stone-600">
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
                        className={`flex h-11 min-w-12 items-center justify-center rounded-xl border px-3 text-sm font-bold transition ${
                          active
                            ? "border-stone-900 bg-stone-900 text-white"
                            : "border-stone-200 bg-white text-stone-800 hover:border-stone-400"
                        } disabled:cursor-not-allowed disabled:opacity-35`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedSizeVariants.length > 1 && (
              <div className="mt-5">
                <p className="mb-2.5 text-[10px] font-bold uppercase tracking-widest text-stone-600">
                  3. Selecciona la tienda
                </p>
                <div className="space-y-2">
                  {selectedSizeVariants.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={variant.stock <= 0}
                      aria-pressed={variant.id === selectedVariant?.id}
                      onClick={() => chooseStoreVariant(variant)}
                      className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs font-semibold transition ${
                        variant.id === selectedVariant?.id
                          ? "border-stone-900 bg-stone-100 text-stone-900"
                          : "border-stone-200 bg-white text-stone-700"
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      <span>{variant.store?.name || "Tienda"}</span>
                      <span>{variant.stock > 0 ? `${variant.stock} disponibles` : "Agotado"}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedVariant && (
              <p className="mt-4 text-xs font-medium text-stone-600" aria-live="polite">
                {selectedVariant.stock > 0
                  ? `${selectedVariant.stock} unidades disponibles en ${selectedVariant.store?.name || "la tienda seleccionada"}.`
                  : "Esta variante está agotada."}
              </p>
            )}

            {added && (
              <p className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900" role="status">
                <Check size={16} /> Añadido al carrito. Puedes seguir explorando aquí mismo.
              </p>
            )}
            {cartError && (
              <p className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800" role="alert">
                {cartError}
              </p>
            )}

            <div className="mt-auto pt-6">
              <Button
                type="button"
                onClick={handleAddToCart}
                disabled={!selectedVariant || selectedVariant.stock <= 0 || !Number.isFinite(price) || price <= 0}
                className="w-full rounded-2xl bg-stone-900 py-4 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-stone-700"
              >
                <ShoppingBag size={16} className="mr-2" />
                {selectedVariant?.stock ? "Añadir al carrito" : "Agotado en esta variante"}
              </Button>
              {!isDemo && <Link href={"/products/" + product.id} onClick={onClose} className="mt-3 block text-center text-xs font-bold uppercase tracking-wide text-stone-600 underline underline-offset-4 hover:text-stone-950">
                Ver ficha completa del producto
              </Link>}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
