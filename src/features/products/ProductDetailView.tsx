"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useCartStore } from "@/stores/useCartStore";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import {
  ShoppingBag,
  ChevronLeft,
  MessageCircle,
  X,
  Rotate3d,
  Eye,
  ShieldCheck,
  Truck,
  Zap,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";
import { TransparentProductImage } from "@/components/ui/TransparentProductImage";
import { getProductModel3dUrl, isProductGlbUrl, isProductVideoUrl } from "@/lib/product-media";
import { getColorHexForUi } from "@/lib/utils";

interface ProductVariant {
  id: string;
  storeId: string;
  size: string;
  color: string;
  stock: number;
  store?: { name?: string | null; phone?: string | null } | null;
}

interface ProductDetail {
  id: string;
  name: string;
  description?: string | null;
  basePrice: number | string;
  discountPrice?: number | string | null;
  imageUrl?: string | null;
  galleryUrls?: string[];
  model3dUrl?: string | null;
  gender?: string | null;
  category?: string | null;
  usage?: string | null;
  variants: ProductVariant[];
  reviewSummary?: {
    average: number;
    count: number;
    reviews: { rating: number; quality: string; comment: string | null; createdAt: string }[];
  };
}

interface Props {
  product: ProductDetail;
}

export const ProductDetailView: React.FC<Props> = ({ product }) => {
  const { addItem } = useCartStore();
  const [cartError, setCartError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const basePrice = Number(product.basePrice);
  const discountPrice = product.discountPrice == null ? null : Number(product.discountPrice);
  const hasValidDiscount =
    Number.isFinite(basePrice) &&
    discountPrice !== null &&
    Number.isFinite(discountPrice) &&
    discountPrice > 0 &&
    discountPrice < basePrice;
  const salePrice = hasValidDiscount && discountPrice !== null ? discountPrice : basePrice;
  const discountPercent =
    hasValidDiscount && basePrice > 0 ? Math.round(((basePrice - salePrice) / basePrice) * 100) : 0;

  const initialVariant = variants.find((variant) => variant.stock > 0) ?? variants[0] ?? null;
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(initialVariant);
  const model3dUrl = getProductModel3dUrl(product.model3dUrl);
  const galleryImages = Array.from(
    new Set([product.imageUrl, ...(product.galleryUrls ?? [])].filter((url): url is string => Boolean(url))),
  );
  const [selectedImageUrl, setSelectedImageUrl] = useState(galleryImages[0] || "/placeholder-shoe.svg");
  const [view3d, setView3d] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const availableColors = Array.from(new Set(variants.map((variant) => variant.color).filter(Boolean)));
  const selectedColorVariants = variants.filter((variant) => variant.color === selectedVariant?.color);
  const availableSizes = Array.from(new Set(selectedColorVariants.map((variant) => variant.size).filter(Boolean)));
  const selectedSizeVariants = selectedColorVariants.filter((variant) => variant.size === selectedVariant?.size);

  const handleWhatsApp = () => {
    const storePhone = selectedVariant?.store?.phone?.replace(/\D/g, "");
    if (!storePhone) return;

    const message = encodeURIComponent(
      `Hola. Estoy interesado en ${product.name} en talla ${selectedVariant?.size}. ¿Tienen disponibilidad inmediata?`,
    );
    window.open(`https://wa.me/${storePhone}?text=${message}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="mx-auto max-w-7xl px-2 py-3 sm:px-4 sm:py-6">
      {/* Top Breadcrumb & Store Badge */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-[#0e1525] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-slate-200 transition-all duration-150 hover:scale-105 active:scale-95 hover:border-[#cca758] hover:text-[#cca758]"
        >
          <ChevronLeft size={16} /> Volver a la vitrina
        </Link>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-300">
            {product.gender ?? "UNISEX"} · {product.category ?? "Urbano"}
          </span>
          <span className="rounded-full border border-[#cca758]/30 bg-[#cca758]/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#cca758]">
            Fábrica Nacional
          </span>
        </div>
      </div>

      {/* Main Grid: Cyber Studio Stage (Left) & Control Panel (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.75fr] lg:gap-8">

        {/* CYBER STUDIO SHOWCASE STAGE */}
        <div className="relative flex flex-col overflow-hidden rounded-[2rem] border border-cyan-500/25 bg-gradient-to-b from-[#060b17] via-[#091124] to-[#040710] p-4 text-white shadow-[0_24px_70px_rgba(0,0,0,0.7)] backdrop-blur-2xl sm:p-6 lg:p-8">

          {/* Cyber Neon Glow Accents */}
          <div className="pointer-events-none absolute -left-20 top-1/3 h-72 w-72 rounded-full bg-cyan-400/15 blur-[100px]" />
          <div className="pointer-events-none absolute -right-20 bottom-1/3 h-72 w-72 rounded-full bg-[#cca758]/15 blur-[100px]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-16 h-28 bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.18)_0%,transparent_70%)]" />

          {/* Top Stage Badges & Controls */}
          <div className="relative z-20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {hasValidDiscount && discountPercent > 0 && (
                <span className="rounded-full bg-[#cca758] px-3 py-1 text-xs font-black uppercase text-slate-950 shadow-[0_0_16px_rgba(182,242,58,0.4)]">
                  -{discountPercent}% OFF
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/30 bg-[#090e1a]/85 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-300 backdrop-blur-md">
                <Zap size={12} className="text-cyan-400" /> Exhibición HD 360°
              </span>
            </div>

            {model3dUrl && (
              <button
                type="button"
                aria-label={view3d ? "Ver fotografías del producto" : isProductGlbUrl(model3dUrl) ? "Activar modelo 3D real" : "Reproducir video 360"}
                onClick={() => setView3d(!view3d)}
                className="inline-flex items-center gap-2 rounded-full border border-cyan-400/50 bg-[#070d19]/90 px-4 py-2 text-xs font-black uppercase tracking-wider text-cyan-300 shadow-xl backdrop-blur-md transition-all duration-150 hover:scale-105 active:scale-90 hover:bg-cyan-400 hover:text-slate-950"
              >
                {view3d ? <Eye size={15} /> : <Rotate3d size={15} />}
                {view3d ? "Ver fotos" : isProductGlbUrl(model3dUrl) ? "Modelo 3D Real" : "Video 360°"}
              </button>
            )}
          </div>

          {/* Floating Interactive Hotspots (Pro Tech Annotations) */}
          <div className="pointer-events-none absolute left-6 top-20 z-20 hidden sm:block">
            <div className="flex items-center gap-2 rounded-xl border border-cyan-400/30 bg-[#070c18]/90 px-3 py-1.5 text-[11px] font-bold text-cyan-200 backdrop-blur-md shadow-lg">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
              </span>
              Estructura Anatómica
            </div>
          </div>

          <div className="pointer-events-none absolute right-6 bottom-24 z-20 hidden sm:block">
            <div className="flex items-center gap-2 rounded-xl border border-[#cca758]/40 bg-[#070c18]/90 px-3 py-1.5 text-[11px] font-bold text-[#cca758] backdrop-blur-md shadow-lg">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#cca758] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#cca758]" />
              </span>
              Amortiguación Superior
            </div>
          </div>

          {/* Center Stage Media Viewer (Zero Box Background) */}
          <div className="relative my-auto flex h-[340px] w-full items-center justify-center p-4 sm:h-[460px] sm:p-6 lg:h-[540px]">
            {view3d && model3dUrl ? (
              <Product3DViewer
                key={`${product.id}-${model3dUrl}`}
                modelUrl={model3dUrl}
                posterUrl={selectedImageUrl}
                productName={product.name}
                seamless
                className="!h-full !w-full !bg-transparent"
              />
            ) : (
              <TransparentProductImage
                src={selectedImageUrl || "/placeholder-shoe.svg"}
                alt={product.name}
                className="h-full w-full object-contain p-2 drop-shadow-[0_28px_40px_rgba(0,0,0,0.85)] transition-transform duration-500 hover:scale-105"
              />
            )}
          </div>

          {/* Bottom Thumbnails Gallery Carousel */}
          {!view3d && galleryImages.length > 1 && (
            <div className="relative z-20 mt-auto pt-4 border-t border-slate-800/80">
              <div className="flex items-center justify-center gap-2 sm:gap-3">
                {galleryImages.map((url, index) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setSelectedImageUrl(url)}
                    aria-label={`Ver vista ${index + 1}`}
                    aria-pressed={selectedImageUrl === url}
                    className={`h-16 w-16 overflow-hidden rounded-xl border-2 bg-[#090e1a]/90 p-1 transition-all duration-150 hover:scale-105 active:scale-95 ${
                      selectedImageUrl === url ? "border-[#cca758] shadow-[0_0_12px_rgba(182,242,58,0.3)] ring-1 ring-[#cca758]" : "border-slate-800 hover:border-slate-600"
                    }`}
                  >
                    <TransparentProductImage src={url} alt={`${product.name}, vista ${index + 1}`} className="h-full w-full object-contain" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT SELECTION & PURCHASE CONTROL PANEL */}
        <div className="flex flex-col justify-between rounded-[2rem] border border-slate-800 bg-[#090e1a]/95 p-5 text-slate-100 shadow-2xl sm:p-7">

          {/* Header & Product Title */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#cca758]">
                {product.usage ?? "Diario"} · {product.category ?? "Urbano"}
              </span>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[10px] font-bold uppercase text-emerald-300">
                {hasValidDiscount ? "En oferta" : "Precio directo"}
              </span>
            </div>

            <h1 className="mt-3 break-words font-['Space_Grotesk'] text-2xl font-black uppercase italic leading-tight tracking-tight text-white sm:text-4xl">
              {product.name}
            </h1>

            <p className="mt-2.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
              {product.description || "Diseñados para acompañar el ritmo del día a día con comodidad y estilo de alta gama."}
            </p>

            {/* PRECIO DESTACADO DIRECTO */}
            <div className="mt-5 rounded-2xl border border-slate-800 bg-[#050811] p-4 shadow-inner">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Precio directo de fábrica</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-3">
                <p className="font-['Space_Grotesk'] text-3xl font-black text-[#cca758] sm:text-4xl">
                  ${salePrice.toLocaleString("es-CO")}
                </p>
                {hasValidDiscount && (
                  <p className="text-base font-bold text-slate-500 line-through">
                    ${basePrice.toLocaleString("es-CO")}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* SELECTORES DE COLOR Y TALLA (DIRECTOS EN PRINCIPAL) */}
          <div className="my-6 space-y-5">
            {/* 1. Color */}
            {availableColors.length > 0 && (
              <div>
                <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
                  1. Color: <span className="text-white font-extrabold">{selectedVariant?.color}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {availableColors.map((color) => {
                    const colorVariants = variants.filter((variant) => variant.color === color);
                    const variantForColor = colorVariants.find((variant) => variant.stock > 0) ?? colorVariants[0];
                    const hasStock = colorVariants.some((variant) => variant.stock > 0);
                    const active = selectedVariant?.color === color;
                    return (
                      <button
                        type="button"
                        key={color}
                        onClick={() => {
                          if (variantForColor) setSelectedVariant(variantForColor);
                          setAdded(false);
                          setCartError(null);
                        }}
                        disabled={!hasStock}
                        className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold uppercase transition-all duration-150 hover:scale-105 active:scale-95 disabled:opacity-35 ${
                          active
                            ? "border-[#cca758] bg-[#cca758]/20 text-white ring-1 ring-[#cca758]"
                            : "border-slate-800 bg-[#050811] text-slate-300 hover:border-slate-600"
                        }`}
                      >
                        <span className="h-3.5 w-3.5 rounded-full border border-white/30" style={{ backgroundColor: getColorHexForUi(color) }} />
                        {color}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. Elige tu Talla (DESTACADA EN PRINCIPAL) */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  2. Elige tu Talla
                </p>
                <button
                  type="button"
                  onClick={() => setShowSizeGuide(true)}
                  className="text-xs font-bold text-[#cca758] underline underline-offset-4 hover:text-emerald-300 transition-all active:scale-95"
                >
                  Guía de tallas
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-4 xl:grid-cols-5">
                {availableSizes.map((size) => {
                  const sizeVariants = selectedColorVariants.filter((variant) => variant.size === size);
                  const hasStock = sizeVariants.some((variant) => variant.stock > 0);
                  const nextVariant =
                    sizeVariants.find((variant) => variant.storeId === selectedVariant?.storeId && variant.stock > 0) ??
                    sizeVariants.find((variant) => variant.stock > 0) ??
                    sizeVariants[0];
                  const active = selectedVariant?.size === size;
                  return (
                    <button
                      type="button"
                      key={size}
                      onClick={() => {
                        if (nextVariant) setSelectedVariant(nextVariant);
                        setAdded(false);
                        setCartError(null);
                      }}
                      disabled={!hasStock}
                      aria-pressed={active}
                      className={`flex h-12 flex-col items-center justify-center rounded-xl border px-2 text-sm font-black transition-all duration-150 hover:scale-105 active:scale-90 disabled:cursor-not-allowed disabled:opacity-25 ${
                        active
                          ? "border-[#cca758] bg-[#cca758] text-slate-950 shadow-[0_0_18px_rgba(182,242,58,0.35)]"
                          : "border-slate-800 bg-[#050811] text-slate-200 hover:border-cyan-400/60"
                      }`}
                    >
                      <span className="text-base">{size}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Seleccionar Sede (si existen múltiples) */}
            {selectedSizeVariants.length > 1 && (
              <div>
                <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">3. Elige Sede</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {selectedSizeVariants.map((variant) => (
                    <button
                      type="button"
                      key={variant.id}
                      disabled={variant.stock <= 0}
                      onClick={() => setSelectedVariant(variant)}
                      aria-pressed={selectedVariant?.id === variant.id}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition-all duration-150 hover:scale-[1.01] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${
                        selectedVariant?.id === variant.id
                          ? "border-[#cca758] bg-[#cca758]/20 text-white"
                          : "border-slate-800 bg-[#050811] text-slate-300"
                      }`}
                    >
                      <span className="block">{variant.store?.name || "Tienda"}</span>
                      <span className="mt-0.5 block text-[11px] text-slate-400">
                        {variant.stock > 0 ? `${variant.stock} disponibles` : "Agotado"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedVariant ? (
              <div className="rounded-xl border border-slate-800 bg-[#050811] px-3.5 py-2.5 text-xs text-slate-300">
                Sede <strong className="text-white">{selectedVariant.store?.name || "Principal"}</strong> · Color{" "}
                <strong className="text-white">{selectedVariant.color}</strong> · Talla{" "}
                <strong className="text-white">{selectedVariant.size}</strong> ·{" "}
                <strong className="text-[#cca758]">{selectedVariant.stock} pares disponibles</strong>
              </div>
            ) : (
              <p className="text-sm font-bold text-amber-300">Este producto no tiene tallas disponibles.</p>
            )}
          </div>

          {/* BOTONES DE ACCIÓN DIRECTA */}
          <div className="mt-auto space-y-3 border-t border-slate-800/80 pt-5">
            {added && (
              <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-3 text-xs font-bold text-emerald-200">
                <CheckCircle2 size={16} /> ¡Par añadido al carrito! Abre el carrito arriba para finalizar tu pedido.
              </p>
            )}
            {cartError && (
              <p role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs font-bold text-rose-200">
                {cartError}
              </p>
            )}

            <Button
              className="w-full rounded-2xl bg-gradient-to-r from-[#cca758] to-emerald-400 py-4 text-sm font-black uppercase tracking-wider text-slate-950 shadow-[0_10px_28px_rgba(16,185,129,0.28)] transition-all duration-150 hover:brightness-110 hover:scale-[1.01] active:scale-[0.97] sm:py-5 sm:text-base"
              onClick={() => {
                if (!selectedVariant || selectedVariant.stock <= 0 || !Number.isFinite(salePrice) || salePrice <= 0) return;
                const addedToCart = addItem({
                  variantId: selectedVariant.id,
                  storeId: selectedVariant.storeId,
                  name: product.name,
                  price: salePrice,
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
              }}
              disabled={!selectedVariant || selectedVariant.stock <= 0 || !Number.isFinite(salePrice) || salePrice <= 0}
            >
              <ShoppingBag size={20} className="mr-2" />
              {selectedVariant?.stock ? `Añadir al carrito ($${salePrice.toLocaleString("es-CO")})` : "Agotado en esta talla"}
            </Button>

            <Button
              className="w-full rounded-2xl border border-slate-700 bg-[#050811] py-3.5 text-xs font-extrabold uppercase tracking-wider text-slate-100 hover:border-emerald-400/60 hover:bg-slate-800 transition-all duration-150 hover:scale-[1.01] active:scale-[0.97]"
              onClick={handleWhatsApp}
              disabled={!selectedVariant?.store?.phone}
            >
              <MessageCircle size={18} className="mr-2 text-[#cca758]" />
              Preguntar por WhatsApp
            </Button>

            <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] text-slate-400">
              <div className="flex items-center gap-2 rounded-xl bg-[#050811] px-3 py-2">
                <Truck size={14} className="shrink-0 text-[#cca758]" />
                <span>Pago al recibir según cobertura</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-[#050811] px-3 py-2">
                <ShieldCheck size={14} className="shrink-0 text-cyan-400" />
                <span>Garantía directa</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECCIÓN DE RESEÑAS VERIFICADAS */}
      {product.reviewSummary && (
        <section className="mt-10 rounded-3xl border border-slate-800 bg-[#090e1a] p-5 text-slate-100 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black uppercase">Opiniones verificadas</h2>
              <p className="mt-1 text-xs text-slate-400">Solo compradores con pedidos entregados pueden calificar.</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-black text-[#cca758]">{product.reviewSummary.average.toFixed(1)} / 5</p>
              <p className="text-xs text-slate-400">{"★".repeat(Math.round(product.reviewSummary.average))} · {product.reviewSummary.count} opiniones</p>
            </div>
          </div>
          {product.reviewSummary.reviews.length > 0 ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {product.reviewSummary.reviews.map((review, index) => (
                <article key={index} className="rounded-2xl border border-slate-800 bg-[#050811] p-4">
                  <p className="text-[#eab308]">{"★".repeat(review.rating)}{"☆".repeat(5-review.rating)}</p>
                  <p className="mt-1 text-[10px] font-bold uppercase text-slate-400">
                    Compra verificada · {review.quality === "GOOD" ? "Buena calidad" : review.quality === "REGULAR" ? "Calidad regular" : "Mala calidad"}
                  </p>
                  {review.comment && <p className="mt-2 text-sm text-slate-200">{review.comment}</p>}
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-5 text-sm text-slate-400">Este producto aún no tiene opiniones. Sé el primero en compartir tu experiencia después de recibir tu compra.</p>
          )}
        </section>
      )}

      {/* GUÍA DE TALLAS MODAL */}
      {showSizeGuide && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl border border-slate-700 bg-[#0e1525] p-6 text-slate-100 shadow-2xl sm:p-8">
            <button
              type="button"
              aria-label="Cerrar guía de tallas"
              onClick={() => setShowSizeGuide(false)}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X size={20} />
            </button>

            <h2 className="font-['Space_Grotesk'] text-2xl font-black uppercase italic text-white">Guía de tallas</h2>
            <p className="mt-1 text-xs font-medium text-slate-400">Mide tu pie en centímetros para asegurar el ajuste perfecto.</p>

            <div className="mt-5 overflow-hidden rounded-2xl border border-slate-800 bg-[#050811]">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-900 text-[10px] font-black uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Centímetros</th>
                    <th className="px-4 py-3">Talla COL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-medium text-slate-200">
                  {[
                    { cm: "25.0 - 25.5", talla: "38" },
                    { cm: "25.6 - 26.0", talla: "39" },
                    { cm: "26.1 - 26.5", talla: "40" },
                    { cm: "26.6 - 27.0", talla: "41" },
                    { cm: "27.1 - 27.5", talla: "42" },
                    { cm: "27.6 - 28.0", talla: "43" },
                    { cm: "28.1 - 28.5", talla: "44" },
                  ].map((row) => (
                    <tr key={row.talla}>
                      <td className="px-4 py-2.5 font-semibold">{row.cm} cm</td>
                      <td className="px-4 py-2.5 font-black text-[#cca758]">{row.talla}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
