import { ProductList } from "@/features/products/ProductList";
import { StoresShowcase } from "@/components/layout/StoresShowcase";
import { PublicityStand } from "@/components/layout/PublicityStand";
import prisma from "@/lib/db";
import { releaseExpiredReservationsSafe } from "@/lib/reservations";
import type { Product, ProductStore, Variant } from "@/types/product";

export const dynamic = "force-dynamic";

export default async function HomeContent() {
  try {
    await releaseExpiredReservationsSafe();
  } catch (err) {
    console.error("[HomeContent] Error releasing reservations:", err);
  }

  let products: Awaited<ReturnType<typeof prisma.product.findMany>> = [];
  let variants: Awaited<ReturnType<typeof prisma.variant.findMany>> = [];
  let stores: Awaited<ReturnType<typeof prisma.store.findMany>> = [];

  try {
    [products, variants, stores] = await Promise.all([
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
    ]);
  } catch (err) {
    console.error("[HomeContent] Prisma error loading catalog:", err);
  }

  const storeMap = new Map<string, ProductStore>(
    stores.map((store) => [
      store.id,
      { id: store.id, name: store.name, phone: store.phone ?? null },
    ]),
  );

  const variantsByProduct = new Map<string, Variant[]>();

  for (const variant of variants) {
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

  const allProducts: Product[] = products.map((product) => ({
    id: product.id,
    name: product.name,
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

  return (
    <div className="space-y-12 pb-16">
      <section className="mx-auto max-w-[1600px] px-2 sm:px-4">
        <div className="mb-7 flex flex-col gap-2 border-b border-stone-200/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-700">
              Medellín · Catálogo directo
            </span>
            <h1 className="mt-2 text-2xl font-extrabold uppercase tracking-tight text-stone-900 sm:text-4xl">
              Orígenes Kicks
            </h1>
          </div>
          <p className="max-w-md text-xs font-medium text-stone-600 sm:text-sm">
            Explora los pares disponibles, gira el modelo en 3D y elige color y talla ahí mismo.
          </p>
        </div>

        {allProducts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-stone-300 bg-white py-16 text-center">
            <p className="text-sm font-bold text-stone-600">
              Aún no hay productos activos en el catálogo.
            </p>
          </div>
        ) : (
          <ProductList products={allProducts} />
        )}
      </section>

      <PublicityStand />
      <StoresShowcase stores={stores} />
    </div>
  );
}
