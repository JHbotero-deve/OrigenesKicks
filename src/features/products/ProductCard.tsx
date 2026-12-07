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
    <div className="group relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-slate-800/90 bg-[#0d121d]/95 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/50 hover:shadow-[0_24px_60px_rgba(6,182,212,0.16)]">
      <div className="absolute left-6 top-6 z-10 flex flex-col gap-1.5">
        <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[9px] font-black uppercase tracking-wider text-emerald-300 backdrop-blur-sm">
          Fábrica Nacional
        </span>
        <span className="rounded-full border border-slate-700/80 bg-[#121927]/90 px-3 py-1 text-[9px] font-black uppercase tracking-wider text-slate-300">
          {product.usage ?? "Diario"}
        </span>
      </div>

      <div className="relative mb-4 flex aspect-square items-center justify-center overflow-hidden rounded-[1.5rem] border border-slate-800/80 bg-gradient-to-b from-[#131b2e] via-[#0b101b] to-[#080c14]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-cyan-500/10 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-violet-500/10 blur-2xl" />
        <PublicImage
          src={product.imageUrl || "/placeholder-shoe.svg"}
          alt={product.name}
          width={600}
          height={600}
          className="relative z-[1] h-full w-full object-contain p-4 drop-shadow-[0_14px_24px_rgba(0,0,0,0.75)] transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, 600px"
        />
      </div>

      <div className="flex flex-1 flex-col px-2">
        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-black uppercase tracking-tight text-slate-100">
              {product.name}
            </h3>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-cyan-400">
              {product.gender ?? "UNISEX"} • {product.category ?? "General"}
            </p>
          </div>
          <div className="shrink-0 text-right">
            {hasDiscount && (
              <p className="text-[10px] font-bold text-slate-500 line-through">
                ${basePrice.toLocaleString("es-CO")}
              </p>
            )}
            <p className="text-xl font-black tracking-tight text-white">
              ${salePrice.toLocaleString("es-CO")}
            </p>
          </div>
        </div>

        <p className="mb-4 line-clamp-2 text-xs font-medium text-slate-400">
          {product.description || "Diseñados para tu día a día y tus rutinas de deporte."}
        </p>

        <div className="mb-5">
          <p className="mb-2 text-[9px] font-black uppercase tracking-widest text-slate-400">
            Selecciona tu Talla
          </p>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => (
              <button
                type="button"
                key={variant.id}
                disabled={variant.stock <= 0}
                onClick={() => setSelectedVariant(variant)}
                className={`h-9 min-w-[2.25rem] rounded-xl px-2 text-[11px] font-black transition-all border disabled:cursor-not-allowed disabled:opacity-25 ${
                  selectedVariant?.id === variant.id
                    ? "border-cyan-300 bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.35)]"
                    : "border-slate-800 bg-[#131a29] text-slate-300 hover:border-cyan-400/50 hover:text-white"
                }`}
              >
                {variant.size}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl border border-slate-800/70 bg-[#0a0e17]/80 px-3 py-2">
          <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase text-slate-300">
            <Zap size={12} className="shrink-0 text-emerald-400" /> Rendimiento Diario
          </div>
          <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase text-slate-300">
            <ShieldCheck size={12} className="shrink-0 text-cyan-400" /> Entrega Segura
          </div>
        </div>

        <div className="mt-auto flex gap-2 border-t border-slate-800/80 pt-3">
          <Button
            className="flex-1 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 py-3.5 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_8px_24px_rgba(16,185,129,0.25)] transition-all hover:from-emerald-300 hover:to-teal-300"
            disabled={!selectedVariant || selectedVariant.stock <= 0}
            onClick={() => {
              if (!selectedVariant || selectedVariant.stock <= 0) return;
              addItem({
                variantId: selectedVariant.id,
                name: product.name,
                price: salePrice,
                quantity: 1,
                size: selectedVariant.size,
                color: selectedVariant.color,
                image: product.imageUrl ?? undefined,
              });
            }}
          >
            <ShoppingBag size={15} className="mr-2" /> Añadir al Carrito
          </Button>
          {product.model3dUrl && (
            <Link href={"/products/" + product.id} aria-label={"Ver " + product.name + " y activar el visor 3D"}>
              <Button
                type="button"
                variant="outline"
                className="rounded-xl border border-violet-400/40 bg-violet-500/10 px-4 py-3.5 text-xs font-black text-violet-200 hover:border-violet-400 hover:bg-violet-500/20"
                title="Ver en 3D"
              >
                3D
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
