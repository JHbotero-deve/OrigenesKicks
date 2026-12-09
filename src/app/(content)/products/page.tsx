import { ProductList } from "@/features/products/ProductList";
import { PromoBanner } from "@/features/products/PromoBanner";
import { SpecialOffersSection } from "@/features/products/SpecialOffersSection";
import { StoresShowcase } from "@/components/layout/StoresShowcase";
import { PublicityStand } from "@/components/layout/PublicityStand";
import prisma from "@/lib/db";
import { releaseExpiredReservationsSafe } from "@/lib/reservations";
import type { Product, ProductStore, Variant } from "@/types/product";
import { getDemoProducts } from "@/lib/demo-products";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  try {
    await releaseExpiredReservationsSafe();
  } catch (err) {
    console.error("[ProductsPage] Error releasing reservations:", err);
  }

  let products: Awaited<ReturnType<typeof prisma.product.findMany>> = [];
  let variants: Awaited<ReturnType<typeof prisma.variant.findMany>> = [];
  let stores: Awaited<ReturnType<typeof prisma.store.findMany>> = [];
  let catalogLoaded = false;

  try {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Tiempo de espera agotado al conectar con el catálogo")), 8000)
    );
    [products, variants, stores] = (await Promise.race([
      Promise.all([
        prisma.product.findMany({
          where: { active: true },
          orderBy: [{ displayOrder: "asc" }, { salesCount: "desc" }],
        }),
        prisma.variant.findMany({
          where: { active: true },
        }),
        prisma.store.findMany({
          where: { active: true },
        }),
      ]),
      timeoutPromise,
    ])) as any;
    catalogLoaded = true;
  } catch (err) {
    console.error("[ProductsPage] Prisma error loading catalog:", err);
    if (process.env.NODE_ENV === "production") {
      throw err;
    }
  }

  const storeMap = new Map<string, ProductStore>(
    stores.map((store) => [
      store.id,
      { id: store.id, name: store.name, phone: store.phone ?? null },
    ]),
  );

  const variantsByProduct = new Map<string, Variant[]>();

  for (const variant of variants) {
    if (!storeMap.has(variant.storeId)) continue;
    const list = variantsByProduct.get(variant.productId) ?? [];
    list.push({
      id: variant.id,
      productId: variant.productId,
      storeId: variant.storeId,
      size: String(variant.size ?? ""),
      color: String(variant.color ?? ""),
      stock: Number(variant.stock ?? 0),
      sku: variant.sku ?? null,
      store: storeMap.get(variant.storeId) ?? null,
    });
    variantsByProduct.set(variant.productId, list);
  }

  const isDemoCatalog = !catalogLoaded && process.env.NODE_ENV !== "production";
  const allProducts: Product[] = isDemoCatalog
    ? getDemoProducts()
    : products.map((product) => ({
        id: product.id,
        name: product.name,
        category: product.category || "Calzado",
        description: product.description ?? null,
        basePrice: Number(product.basePrice ?? product.price ?? 0),
        discountPrice: product.discountPrice == null ? null : Number(product.discountPrice),
        isSpecial: Boolean(product.isSpecial),
        salesCount: Number(product.salesCount ?? 0),
        active: Boolean(product.active),
        imageUrl: product.imageUrl ?? null,
        model3dUrl: product.model3dUrl ?? null,
        variants: variantsByProduct.get(product.id) ?? [],
      }));

  const specialProducts = allProducts.filter((product) => product.isSpecial);

  return (
    <div className="mx-auto max-w-[1600px] space-y-10 pb-14">
      <PromoBanner featuredProducts={allProducts.slice(0, 3)} />

      {specialProducts.length > 0 && (
        <SpecialOffersSection specialProducts={specialProducts} />
      )}

      <section>
        <div className="mb-6 flex flex-col gap-2 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-300">
              Medellín · Vitrina directa
            </span>
            <h2 className="mt-2 font-['Space_Grotesk'] text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
              Catálogo completo
            </h2>
          </div>
          <p className="max-w-md text-xs font-medium text-slate-300 sm:text-sm">
            Gira el calzado en 360°, elige color y talla y arma tu pedido en un solo lugar.
          </p>
        </div>

        {allProducts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-800 bg-[#0d1424]/90 py-16 text-center">
            <p className="text-sm font-semibold text-slate-400">
              Aún no hay productos activos en el catálogo.
            </p>
          </div>
        ) : (
          <ProductList products={allProducts} isDemo={isDemoCatalog} />
        )}
      </section>

      <PublicityStand />
      <StoresShowcase stores={stores} />
    </div>
  );
}