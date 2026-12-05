"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Eye, ShoppingBag, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import { PublicImage } from "@/components/ui/PublicImage";
import { useCartStore } from "@/stores/useCartStore";
import { getColorHexForUi } from "@/lib/utils";
import type { Product, Variant } from "@/types/product";

export function ProductQuickView({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const variants = product.variants ?? [];
  const initialVariant = variants.find((variant) => variant.stock > 0) ?? variants[0] ?? null;
  const [selectedColor, setSelectedColor] = useState(initialVariant?.color ?? "");
  const [selectedSize, setSelectedSize] = useState(initialVariant?.size ?? "");
  const [selectedVariantId, setSelectedVariantId] = useState(initialVariant?.id ?? "");
  const [show3d, setShow3d] = useState(Boolean(product.model3dUrl));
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
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-quick-view-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="relative max-h-[92dvh] w-full max-w-6xl overflow-y-auto rounded-[2rem] bg-white shadow-2xl sm:rounded-[2.5rem]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar vista del producto"
          className="absolute right-4 top-4 z-30 rounded-full bg-black p-2.5 text-white shadow-lg transition hover:bg-orange-600"
        >
          <X size={20} />
        </button>

        <div className="grid gap-6 p-4 sm:p-7 lg:grid-cols-[1.05fr_0.95fr] lg:gap-9 lg:p-9">
          <div className="min-w-0">
            <div className="relative h-[min(62vh,560px)] min-h-[320px] overflow-hidden rounded-[1.75rem] bg-[#f7f7f7]">
              {show3d && product.model3dUrl ? (
                <Product3DViewer
                  modelUrl={product.model3dUrl}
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
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                {product.model3dUrl
                  ? "El modelo 3D corresponde al producto; no cambia según el color."
                  : "Este producto aún no tiene un modelo 3D cargado."}
              </p>
              {product.model3dUrl && (
                <button
                  type="button"
                  onClick={() => setShow3d((current) => !current)}
                  className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-[10px] font-black uppercase tracking-wide text-gray-800 transition hover:border-orange-500 hover:text-orange-600"
                >
                  {show3d ? <Eye size={14} /> : <span aria-hidden="true">3D</span>}
                  {show3d ? "Ver fotografía" : "Ver modelo 3D"}
                </button>
              )}
            </div>
          </div>

          <div className="flex min-w-0 flex-col pt-8 lg:pt-2">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-600">
              Orígenes Kicks · Vista rápida
            </p>
            <h2
              id="product-quick-view-title"
              className="mt-2 break-words text-3xl font-black uppercase italic leading-tight tracking-tight text-gray-950 sm:text-4xl"
            >
              {product.name}
            </h2>
            <p className="mt-3 text-sm leading-6 text-gray-600">
              {product.description || "Calzado pensado para acompañarte todos los días."}
            </p>
            <div className="mt-4 flex items-end gap-3">
              <span className="text-3xl font-black italic text-gray-950">
                ${price.toLocaleString("es-CO")}
              </span>
              {hasDiscount && (
                <span className="pb-1 text-sm font-bold text-gray-400 line-through">
                  ${basePrice.toLocaleString("es-CO")}
                </span>
              )}
            </div>

            {colors.length > 0 ? (
              <div className="mt-7">
                <p className="mb-3 text-[10px] font-black uppercase tracking-widest text-gray-500">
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
                        className={`inline-flex items-center gap-2 rounded-full border-2 px-3 py-2 text-[10px] font-black uppercase transition ${
                          active
                            ? "border-black bg-black text-white"
                            : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"
                        } disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        <span
                          className="h-4 w-4 rounded-full border border-black/15"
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
              <p className="mt-7 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-800">
                Este producto todavía no tiene variantes de color y talla configuradas.
              </p>
            )}

            {sizes.length > 0 && (
              <div className="mt-6">
                <p className="mb-3 text-[10px] font-black uppercase tracking-widest text-gray-500">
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
                        className={`flex h-12 min-w-12 items-center justify-center rounded-xl border-2 px-3 text-sm font-black transition ${
                          active
                            ? "border-black bg-black text-white"
                            : "border-gray-200 bg-gray-50 text-gray-800 hover:border-orange-400"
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
              <div className="mt-6">
                <p className="mb-3 text-[10px] font-black uppercase tracking-widest text-gray-500">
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
                      className={`flex w-full items-center justify-between rounded-xl border-2 p-3 text-left text-xs font-bold transition ${
                        variant.id === selectedVariant?.id
                          ? "border-black bg-gray-50"
                          : "border-gray-200"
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
              <p className="mt-4 text-xs font-semibold text-gray-500" aria-live="polite">
                {selectedVariant.stock > 0
                  ? `${selectedVariant.stock} unidades disponibles en ${selectedVariant.store?.name || "la tienda seleccionada"}.`
                  : "Esta variante está agotada."}
              </p>
            )}

            {added && (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm font-bold text-green-800" role="status">
                <Check size={16} /> Añadido al carrito. Puedes seguir viendo el catálogo.
              </p>
            )}
            {cartError && (
              <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700" role="alert">
                {cartError}
              </p>
            )}

            <div className="mt-auto flex flex-col gap-3 pt-7">
              <Button
                type="button"
                onClick={handleAddToCart}
                disabled={!selectedVariant || selectedVariant.stock <= 0 || !Number.isFinite(price) || price <= 0}
                className="w-full rounded-2xl bg-black py-4 text-xs font-black uppercase italic text-white hover:bg-orange-600"
              >
                <ShoppingBag size={16} className="mr-2" />
                {selectedVariant?.stock ? "Añadir al carrito" : "Agotado en esta variante"}
              </Button>
              <Link
                href={`/products/${product.id}`}
                className="text-center text-[10px] font-black uppercase tracking-wider text-gray-500 underline decoration-gray-300 underline-offset-4 hover:text-orange-600"
              >
                Ver ficha completa
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
