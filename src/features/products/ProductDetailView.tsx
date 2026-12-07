"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useCartStore } from "@/stores/useCartStore";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import { ShoppingBag, ChevronLeft, MessageCircle, X } from "lucide-react";
import Link from "next/link";
import { PublicImage } from "@/components/ui/PublicImage";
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
  model3dUrl?: string | null;
  gender?: string | null;
  category?: string | null;
  usage?: string | null;
  variants: ProductVariant[];
}

interface Props {
  product: ProductDetail;
}

export const ProductDetailView: React.FC<Props> = ({ product }) => {
  const { addItem } = useCartStore();
  const [cartError, setCartError] = useState<string | null>(null);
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

  const initialVariant = variants.find((variant) => variant.stock > 0) ?? variants[0] ?? null;
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(initialVariant);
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
    <div className="max-w-7xl mx-auto px-4 py-8">
      <Link href="/products" className="inline-flex items-center gap-2 text-xs font-black uppercase italic text-gray-400 hover:text-black mb-8 transition-colors">
        <ChevronLeft size={16} /> Volver a la Vitrina
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-16">
        <div className="relative">
          <div className="w-full rounded-[3rem] overflow-hidden bg-white shadow-sm border border-gray-100 transition-all duration-500">
            {view3d ? (
              <Product3DViewer
                modelUrl={product.model3dUrl}
                posterUrl={product.imageUrl ?? undefined}
                productName={product.name}
              />
            ) : (
              <div className="h-[360px] sm:h-[500px] lg:h-[700px] flex items-center justify-center p-12">
                <PublicImage
                  src={product.imageUrl || "/placeholder-shoe.svg"}
                  alt={product.name}
                  width={1000}
                  height={1000}
                  className="w-full h-full object-contain mix-blend-multiply drop-shadow-2xl"
                  sizes="(max-width: 1024px) 100vw, 60vw"
                />
              </div>
            )}

            {product.model3dUrl && (
              <button
                type="button"
                aria-label={view3d ? "Ver fotografía del producto" : "Activar visor 360 o 3D"}
                onClick={() => setView3d(!view3d)}
                className="absolute bottom-8 right-8 bg-black text-white px-8 py-4 rounded-2xl font-black uppercase italic text-[10px] tracking-widest shadow-2xl hover:bg-blue-600 transition-all z-20"
              >
                {view3d ? "Ver Foto Real" : "Activar Visor 360° / 3D"}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col">
          <div className="mb-12">
            <span className="bg-blue-100 text-blue-800 text-[10px] font-black px-3 py-1 rounded-full uppercase italic mb-4 inline-block">
              Fábrica Nacional
            </span>
            <h1 className="text-4xl sm:text-5xl md:text-6xl break-words font-black uppercase italic tracking-tighter text-gray-900 leading-none mb-4">
              {product.name}
            </h1>
            <p className="text-sm font-bold text-blue-600 uppercase tracking-widest mb-6">
              {product.gender ?? "UNISEX"} • {product.category ?? "General"} • {product.usage ?? "Diario"}
            </p>
            <p className="text-gray-500 font-medium italic leading-relaxed text-xl">
              {product.description || "Diseñados para acompañar el ritmo del día a día."}
            </p>
          </div>

          <div className="mb-12">
            <div className="flex justify-between items-end mb-4">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Tallas Disponibles</p>
              <button
                type="button"
                onClick={() => setShowSizeGuide(true)}
                className="text-[9px] font-black text-blue-600 uppercase underline decoration-black hover:text-black transition-colors"
              >
                Guía de Hormas
              </button>
            </div>
            {availableColors.length > 0 && (
              <div className="mb-6">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Colores Disponibles</p>
                <div className="flex flex-wrap gap-3">
                  {availableColors.map((color) => {
                    const colorVariants = variants.filter((variant) => variant.color === color);
                    const variantForColor = colorVariants.find((variant) => variant.stock > 0) ?? colorVariants[0];
                    const hasStock = colorVariants.some((variant) => variant.stock > 0);
                    const active = selectedVariant?.color === color;
                    return (
                      <button
                        type="button"
                        key={color}
                        onClick={() => variantForColor && setSelectedVariant(variantForColor)}
                        disabled={!hasStock}
                        className={`inline-flex items-center gap-2 rounded-full border-2 px-3 py-2 text-[10px] font-black uppercase transition-all ${active ? "border-black bg-black text-white scale-105" : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"}`}
                      >
                        <span className="h-4 w-4 rounded-full border border-black/10 shadow-inner" style={{ backgroundColor: getColorHexForUi(color) }} />
                        {color}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              {availableSizes.map((size) => {
                const sizeVariants = selectedColorVariants.filter((variant) => variant.size === size);
                const hasStock = sizeVariants.some((variant) => variant.stock > 0);
                const nextVariant = sizeVariants.find((variant) => variant.storeId === selectedVariant?.storeId && variant.stock > 0) ?? sizeVariants.find((variant) => variant.stock > 0) ?? sizeVariants[0];
                return (
                  <button
                    type="button"
                    key={size}
                    onClick={() => nextVariant && setSelectedVariant(nextVariant)}
                    disabled={!hasStock}
                    aria-pressed={selectedVariant?.size === size}
                    className={`w-16 h-16 rounded-2xl text-sm font-black transition-all border-2 flex flex-col items-center justify-center leading-none disabled:cursor-not-allowed disabled:opacity-40 ${
                      selectedVariant?.size === size
                        ? "border-black bg-black text-white shadow-lg scale-110"
                        : "border-gray-100 text-gray-400 hover:border-gray-300 bg-white"
                    }`}
                  >
                    <span className="text-lg">{size}</span>
                    <span className="text-[7px] mt-1 opacity-60 uppercase">Nac</span>
                  </button>
                );
              })}
            </div>
            {selectedSizeVariants.length > 1 && (
              <div className="mt-6">
                <p className="mb-3 text-[10px] font-black uppercase tracking-widest text-gray-400">Elige la tienda</p>
                <div className="flex flex-wrap gap-2">
                  {selectedSizeVariants.map((variant) => (
                    <button
                      type="button"
                      key={variant.id}
                      disabled={variant.stock <= 0}
                      onClick={() => setSelectedVariant(variant)}
                      aria-pressed={selectedVariant?.id === variant.id}
                      className={`rounded-xl border px-3 py-2 text-left text-[10px] font-bold disabled:cursor-not-allowed disabled:opacity-40 ${selectedVariant?.id === variant.id ? "border-black bg-black text-white" : "border-gray-200 bg-white text-gray-600"}`}
                    >
                      <span className="block">{variant.store?.name || "Tienda"}</span>
                      <span className="mt-1 block text-[9px] opacity-70">{variant.stock > 0 ? variant.stock + " disponibles" : "Agotado"}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!selectedVariant && (
              <p className="mt-4 text-sm font-bold text-gray-500">Este producto no tiene tallas disponibles.</p>
            )}

            {selectedVariant && (
              <div className="mt-6 p-4 rounded-2xl bg-gray-50 border border-gray-100 inline-flex items-center gap-3">
                <p className="text-[11px] font-bold text-gray-600 uppercase leading-tight">
                  Tienda <span className="text-black">{selectedVariant.store?.name || "—"}</span> | Color <span className="text-black">{selectedVariant.color}</span> |{" "}
                  <span className="text-black">{selectedVariant.stock} pares disponibles.</span>
                </p>
              </div>
            )}
          </div>

          <div className="mt-auto pt-12 border-t border-gray-100">
            <div className="flex justify-between items-end mb-10">
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase mb-1">Precio Directo de Fábrica</p>
                {hasValidDiscount && (
                  <p className="text-lg font-bold text-gray-400 line-through">
                    ${basePrice.toLocaleString()}
                  </p>
                )}
                <p className="text-3xl sm:text-4xl lg:text-5xl font-black italic text-gray-900">
                  ${salePrice.toLocaleString()}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-green-600 uppercase bg-green-50 px-3 py-1 rounded-full border border-green-100">
                  {hasValidDiscount ? "Precio en oferta" : "Precio competitivo"}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <Button
                className="w-full py-5 sm:py-7 lg:py-10 bg-black text-white font-black italic uppercase text-xl rounded-[2.5rem] shadow-2xl hover:bg-blue-600 transition-all flex items-center justify-center gap-4"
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
                  setCartError(
                    addedToCart
                      ? null
                      : "El carrito solo puede incluir productos de una tienda. Finaliza o vacía el pedido actual antes de elegir otra tienda.",
                  );
                }}
                disabled={!selectedVariant || selectedVariant.stock <= 0 || !Number.isFinite(salePrice) || salePrice <= 0}
              >
                <ShoppingBag size={28} />
                {selectedVariant?.stock ? "Añadir al Carrito" : "Agotado en esta talla"}
              </Button>
              {cartError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{cartError}</p>}

              <Button
                className="w-full py-6 bg-white text-black border-2 border-black font-black italic uppercase text-sm rounded-[2.5rem] hover:bg-gray-50 transition-all flex items-center justify-center gap-3"
                onClick={handleWhatsApp}
                disabled={!selectedVariant?.store?.phone}
              >
                <MessageCircle size={20} className="text-green-600" />
                Consultar Disponibilidad por WhatsApp
              </Button>
            </div>
          </div>
        </div>
      </div>

      {showSizeGuide && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-[3rem] p-8 relative shadow-2xl animate-in zoom-in-95 duration-300">
            <button
              type="button"
              aria-label="Cerrar guía de tallas"
              onClick={() => setShowSizeGuide(false)}
              className="absolute top-6 right-6 p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X size={24} />
            </button>

            <h2 className="text-2xl font-black uppercase italic mb-2">Guía de Tallas</h2>
            <p className="text-gray-500 text-xs font-bold mb-6 uppercase tracking-widest">Mide tu pie en cm para asegurar el ajuste.</p>

            <div className="overflow-hidden rounded-2xl border border-gray-100">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-400 text-[10px] font-black uppercase italic">
                  <tr>
                    <th className="px-4 py-3">Centímetros</th>
                    <th className="px-4 py-3">Talla</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700 font-medium">
                  {[
                    { cm: "25.0 - 25.5", talla: "38" },
                    { cm: "25.6 - 26.0", talla: "39" },
                    { cm: "26.1 - 26.5", talla: "40" },
                    { cm: "26.6 - 27.0", talla: "41" },
                    { cm: "27.1 - 27.5", talla: "42" },
                    { cm: "27.6 - 28.0", talla: "43" },
                    { cm: "28.1 - 28.5", talla: "44" },
                  ].map((row) => (
                    <tr key={row.talla} className="hover:bg-blue-50 transition-colors">
                      <td className="px-4 py-3 font-bold">{row.cm} cm</td>
                      <td className="px-4 py-3 font-black text-black">{row.talla}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 p-4 bg-blue-50 rounded-2xl border border-blue-100">
              <p className="text-[10px] font-bold text-blue-800 leading-tight text-center italic">
                Mide tu pie al final del día para obtener una referencia más consistente.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

