"use client";

import React, { useState } from "react";
import Link from "next/link";
import { TransparentProductImage } from "@/components/ui/TransparentProductImage";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import { getProductModel3dUrl, isProductGlbUrl } from "@/lib/product-media";
import type { Product } from "@/types/product";
import { Eye, Rotate3d } from "lucide-react";

interface ProductModelStandProps {
  products: Product[];
}

export const ProductModelStand: React.FC<ProductModelStandProps> = ({ products }) => {
  const [activeView3dId, setActiveView3dId] = useState<string | null>(null);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => {
        const model3dUrl = getProductModel3dUrl(product.model3dUrl);
        const show3d = activeView3dId === product.id && Boolean(model3dUrl);

        return (
          <article
            key={product.id}
            className="group relative flex flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-transparent p-4 text-slate-100 shadow-[0_16px_42px_rgba(0,0,0,0.3)] transition duration-300 hover:-translate-y-1 hover:border-white/25 hover:shadow-[0_24px_55px_rgba(0,0,0,0.45)]"
          >
            {/* Category Badge */}
            <div className="absolute left-4 top-4 z-20 flex items-center gap-1.5">
              <span className="rounded-full border border-[#b6f23a]/30 bg-[#b6f23a]/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#b6f23a]">
                {product.category || "Streetwear"}
              </span>
            </div>

            {/* 3D / Photo Toggle */}
            <div className="absolute right-4 top-4 z-20 flex items-center gap-1.5">
              {model3dUrl && (
                <button
                  type="button"
                  onClick={() => setActiveView3dId(show3d ? null : product.id)}
                  aria-label={show3d ? "Ver fotografía" : "Ver modelo 3D"}
                  className="flex h-7 px-2.5 items-center justify-center gap-1 rounded-full border border-cyan-400/40 bg-slate-950/85 text-[10px] font-black text-cyan-300 backdrop-blur-md transition hover:bg-cyan-400 hover:text-slate-950 shadow"
                >
                  <Rotate3d size={12} /> {show3d ? "Foto" : "3D"}
                </button>
              )}
            </div>

            {/* Product Image / 3D Stage (Transparent Background) */}
            <div className="relative aspect-square w-full overflow-hidden bg-transparent my-2">
              {show3d ? (
                <Product3DViewer
                  modelUrl={model3dUrl}
                  posterUrl={product.imageUrl ?? undefined}
                  productName={product.name}
                  compact
                  seamless
                  className="!h-full !min-h-0"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <TransparentProductImage
                    src={product.imageUrl || "/placeholder-shoe.svg"}
                    alt={product.name}
                    className="h-full w-full object-contain p-6 drop-shadow-[0_20px_25px_rgba(0,0,0,0.3)] pointer-events-none transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              )}
            </div>

            {/* Product Info (Name & Category Only - No Prices, No Sizes, No Cart Buttons) */}
            <div className="mt-auto pt-3 text-center">
              <Link href={`/products/${product.id}`} className="block group/link">
                <h3 className="font-['Space_Grotesk'] text-base font-black uppercase tracking-tight text-white transition group-hover/link:text-[#b6f23a]">
                  {product.name}
                </h3>
              </Link>
              <p className="mt-1 line-clamp-1 text-xs text-slate-400">
                {product.description || "Modelo exclusivo de calzado urbano."}
              </p>

              <div className="mt-4 flex items-center justify-center gap-2">
                <Link
                  href={`/products/${product.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-black uppercase text-slate-200 transition hover:border-[#b6f23a] hover:bg-[#b6f23a]/15 hover:text-[#b6f23a]"
                >
                  <Eye size={14} /> Ver Modelo
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};
