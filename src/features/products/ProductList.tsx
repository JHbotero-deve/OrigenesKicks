"use client";

import React, { useState } from "react";
import { Product } from "@/types/product";
import { X, Rotate3d, ShoppingBag } from "lucide-react";
import { Product3DViewer } from "@/components/products/Product3DViewer";
import { Button } from "@/components/ui/Button";
import { PublicImage } from "@/components/ui/PublicImage";
import { ProductQuickView } from "@/features/products/ProductQuickView";
import { getProductModel3dUrl } from "@/lib/product-media";

interface ProductListProps {
  products: Product[];
}

export const ProductList: React.FC<ProductListProps> = ({ products }) => {
  const [active3DProductId, setActive3DProductId] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const openQuickView = (product: Product) => {
    setActive3DProductId(null);
    setSelectedProduct(product);
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => {
          const variants = product.variants ?? [];
          const price = Number(product.discountPrice ?? product.basePrice);
          const basePrice = Number(product.basePrice);
          const hasDiscount = Number.isFinite(price) && Number.isFinite(basePrice) && price < basePrice;
          const model3dUrl = getProductModel3dUrl(product.model3dUrl);
          const has3D = Boolean(model3dUrl);
          const colorsCount = new Set(variants.map((variant) => variant.color).filter(Boolean)).size;
          const sizesCount = new Set(variants.map((variant) => variant.size).filter(Boolean)).size;

          return (
            <article key={product.id} className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[2.5rem] border border-gray-100 bg-white p-4 shadow-sm transition-all duration-300 hover:border-blue-300 hover:shadow-2xl">
              {product.salesCount > 10 && (
                <div className="absolute right-[-38px] top-6 z-10 rotate-45 bg-black px-10 py-1 text-[8px] font-black uppercase italic tracking-widest text-white shadow-lg">
                  Los más pedidos
                </div>
              )}

              <div className="relative mb-5 aspect-square overflow-hidden rounded-[2rem] bg-[#F8F9FA] flex items-center justify-center">
                {active3DProductId === product.id && has3D ? (
                  <>
                    <Product3DViewer
                      modelUrl={model3dUrl}
                      posterUrl={product.imageUrl ?? undefined}
                      productName={product.name}
                      className="!h-full !min-h-0 rounded-[2rem]"
                    />
                    <button
                      type="button"
                      onClick={() => setActive3DProductId(null)}
                      className="absolute right-3 top-3 z-20 rounded-full bg-black/85 p-2 text-white shadow-xl"
                      aria-label="Cerrar modelo 3D"
                    >
                      <X size={16} />
                    </button>
                  </>
                ) : (
                  <>
                    <PublicImage
                      src={product.imageUrl || "/placeholder-shoe.svg"}
                      alt={product.name}
                      width={600}
                      height={600}
                      className="h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 600px"
                    />
                    {has3D && (
                      <button
                        type="button"
                        onClick={() => setActive3DProductId(product.id)}
                        className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-black px-3.5 py-2 text-[9px] font-black uppercase italic tracking-wider text-white shadow-xl transition-colors hover:bg-blue-600"
                        aria-label={"Ver " + product.name + " en 3D"}
                      >
                        <Rotate3d size={14} /> 3D
                      </button>
                    )}
                  </>
                )}
              </div>

              <div className="flex flex-1 flex-col px-2">
                <button
                  type="button"
                  onClick={() => openQuickView(product)}
                  className="block min-w-0 text-left"
                >
                  <h3 className="break-words text-lg font-black uppercase italic leading-tight tracking-tight text-gray-900 hover:text-blue-600">
                    {product.name}
                  </h3>
                </button>
                <p className="mt-1.5 text-[9px] font-bold uppercase tracking-widest text-gray-500">
                  {product.category || "Calzado nacional"}
                </p>
                <div className="mt-3 flex flex-wrap items-end gap-2">
                  <span className="text-2xl font-black italic text-gray-950">
                    ${price.toLocaleString("es-CO")}
                  </span>
                  {hasDiscount && (
                    <span className="text-xs font-bold text-gray-400 line-through">
                      ${basePrice.toLocaleString("es-CO")}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 border-t border-gray-100 px-2 pt-4">
                <p className="mb-3 text-[9px] font-bold uppercase tracking-widest text-gray-500">
                  {colorsCount} colores · {sizesCount} tallas {has3D ? "· Modelo 3D" : "· Fotografía"}
                </p>
                <Button
                  type="button"
                  onClick={() => openQuickView(product)}
                  className="w-full rounded-2xl bg-black py-3.5 text-[10px] font-black uppercase italic text-white shadow-md hover:bg-blue-600"
                >
                  <ShoppingBag size={15} className="mr-2" /> Ver producto y elegir talla
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      {selectedProduct && (
        <ProductQuickView
          key={selectedProduct.id}
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </>
  );
};

