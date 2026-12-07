"use client";

import React from "react";
import { Button } from "@/components/ui/Button";
import { useCartStore } from "@/stores/useCartStore";
import Link from "next/link";
import { Zap, ShoppingBag, ShieldCheck } from "lucide-react";
import { PublicImage } from "@/components/ui/PublicImage";

interface ProductVariant { id: string; size: string; color: string; stock: number; }
interface ProductCardData {
  id: string; name: string; description?: string | null;
  basePrice: number | string; discountPrice?: number | string | null;
  imageUrl?: string | null; model3dUrl?: string | null;
  usage?: string | null; gender?: string | null; category?: string | null;
  variants?: ProductVariant[];
}
interface Props { product: ProductCardData; }

export const ProductCard: React.FC<Props> = ({ product }) => {
  const { addItem } = useCartStore();
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const availableVariants = variants.filter((variant) => variant.stock > 0);
  const [selectedVariant, setSelectedVariant] = React.useState<ProductVariant | null>(
    availableVariants[0] ?? variants[0] ?? null,
  );
  const salePrice = Number(product.discountPrice ?? product.basePrice);
  const basePrice = Number(product.basePrice);
  const hasDiscount = Number.isFinite(salePrice) && Number.isFinite(basePrice) && salePrice < basePrice;

  return (
    <div className="group overflow-hidden rounded-[2.5rem] border border-slate-800/80 bg-slate-900/95 p-4 shadow-[0_15px_40px_rgba(0,0,0,0.5)] backdrop-blur-md transition-all duration-500 hover:border-slate-700 hover:shadow-[0_20px_50px_rgba(0,0,0,0.7)] flex flex-col h-full relative">
      <div className="absolute top-6 left-6 z-10 flex flex-col gap-1.5">
        <span className="bg-lime-400 text-slate-950 text-[9px] font-black px-3 py-1 rounded-full uppercase italic tracking-tighter shadow-md">Fábrica Nacional</span>
        <span className="bg-slate-800 text-slate-200 text-[9px] font-black px-3 py-1 rounded-full uppercase italic tracking-tighter border border-slate-700">{product.usage ?? "Diario"}</span>
      </div>

      <div className="relative aspect-square overflow-hidden rounded-[2rem] bg-slate-950/60 mb-4 flex items-center justify-center border border-slate-800/50">
        <PublicImage
          src={product.imageUrl || "/placeholder-shoe.svg"}
          alt={product.name}
          width={600}
          height={600}
          className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-700 filter drop-shadow-md"
          sizes="(max-width: 768px) 100vw, 600px"
        />
      </div>

      <div className="px-2 flex flex-col flex-1">
        <div className="flex justify-between items-start mb-2">
          <div>
            <h3 className="text-lg font-black uppercase italic tracking-tight text-slate-100 leading-tight">{product.name}</h3>
            <p className="text-[10px] text-lime-400 font-bold uppercase tracking-widest mt-1">{product.gender ?? "UNISEX"} • {product.category ?? "General"}</p>
          </div>
          <div className="text-right">
            {hasDiscount && <p className="text-[10px] text-slate-500 line-through font-bold">${basePrice.toLocaleString("es-CO")}</p>}
            <p className="text-xl font-black italic text-slate-100">${salePrice.toLocaleString("es-CO")}</p>
          </div>
        </div>

        <p className="text-xs text-slate-400 line-clamp-2 mb-4 font-medium italic">{product.description || "Diseñados para tu día a día y tus rutinas de deporte."}</p>

        <div className="mb-6">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Selecciona tu Talla</p>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => (
              <button
                type="button"
                key={variant.id}
                disabled={variant.stock <= 0}
                onClick={() => setSelectedVariant(variant)}
                className={`w-9 h-9 rounded-xl text-[11px] font-black transition-all border-2 disabled:opacity-20 disabled:cursor-not-allowed ${
                  selectedVariant?.id === variant.id
                    ? "border-lime-400 bg-lime-400 text-slate-950 shadow-md"
                    : "border-slate-700 bg-slate-800/80 text-slate-300 hover:border-slate-500 hover:bg-slate-800"
                }`}
              >
                {variant.size}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-6">
          <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-400 uppercase"><Zap size={12} className="text-lime-400" /> Rendimiento Diario</div>
          <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-400 uppercase"><ShieldCheck size={12} className="text-lime-400" /> Entrega Segura</div>
        </div>

        <div className="mt-auto flex gap-2 pt-2 border-t border-slate-800/80">
          <Button
            className="flex-1 bg-lime-400 text-slate-950 font-black italic uppercase text-xs py-4 rounded-2xl hover:bg-lime-300 transition-colors shadow-lg"
            disabled={!selectedVariant || selectedVariant.stock <= 0}
            onClick={() => {
              if (!selectedVariant || selectedVariant.stock <= 0) return;
              addItem({ variantId: selectedVariant.id, name: product.name, price: salePrice, quantity: 1, size: selectedVariant.size, color: selectedVariant.color, image: product.imageUrl ?? undefined });
            }}
          >
            <ShoppingBag size={16} className="mr-2" /> Añadir al Carrito
          </Button>
          {product.model3dUrl && (
            <Link href={"/products/" + product.id} aria-label={"Ver " + product.name + " y activar el visor 3D"}>
              <Button type="button" variant="outline" className="rounded-2xl border-2 border-slate-700 bg-slate-800 text-slate-200 py-4 px-4 font-black text-xs hover:bg-slate-700 hover:border-slate-600" title="Ver en 3D">
                3D
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
