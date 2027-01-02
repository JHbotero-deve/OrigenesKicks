import { ProductList } from "@/features/products/ProductList";
import { PromoBanner } from "@/features/products/PromoBanner";
import { SpecialOffersSection } from "@/features/products/SpecialOffersSection";
import { ShoeShowcase3D } from "@/features/products/ShoeShowcase3D";
import { CyberShoeShowcase } from "@/features/products/CyberShoeShowcase";
import { StoresShowcase } from "@/components/layout/StoresShowcase";
import { PublicityStand } from "@/components/layout/PublicityStand";
import prisma from "@/lib/db";
import { releaseExpiredReservationsSafe } from "@/lib/reservations";
import { isProductGlbUrl } from "@/lib/product-media";
import type { Product, ProductStore, Variant } from "@/types/product";
import { getDemoProducts } from "@/lib/demo-products";
import { getStorefrontStyle } from "@/lib/storefront-theme";

export const dynamic = "force-dynamic";

export default async function HomeContent() {
  try {
    await releaseExpiredReservationsSafe();
  } catch (err) {
    console.warn("[HomeContent] Error de conexión al verificar reservas:", err instanceof Error ? err.message : err);
  }

  let products: Awaited<ReturnType<typeof prisma.product.findMany>> = [];
  let variants: Awaited<ReturnType<typeof prisma.variant.findMany>> = [];
  let stores: Awaited<ReturnType<typeof prisma.store.findMany>> = [];
  let catalogLoaded = false;

  try {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("DB Timeout")), 8000)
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
          orderBy: { createdAt: "asc" },
        }),
      ]),
      timeoutPromise,
    ])) as any;
    catalogLoaded = true;
  } catch (err) {
    console.warn("[HomeContent] Base de datos no disponible o lenta:", err instanceof Error ? err.message : err);
  }

  const storeMap = new Map<string, ProductStore>(
    stores.map((store) => [
      store.id,
      { id: store.id, name: store.name, phone: store.phone ?? null },
    ]),
  );

  const variantsByProduct = new Map<string, Variant[]>();

  for (const variant of variants) {
    if (storeMap.size > 0 && !storeMap.has(variant.storeId)) continue;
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

  const isDemoCatalog = !catalogLoaded || products.length === 0;
  const allProducts: Product[] = isDemoCatalog
    ? getDemoProducts()
    : products.map((product) => ({
        id: product.id,
        name: product.name,
        category: product.category ?? "Calzado",
        description: product.description ?? null,
        basePrice: Number(product.basePrice ?? product.price ?? 0),
        discountPrice: product.discountPrice == null ? null : Number(product.discountPrice),
        isSpecial: Boolean(product.isSpecial),
        salesCount: Number(product.salesCount ?? 0),
        active: Boolean(product.active),
        imageUrl: product.imageUrl ?? null,
        cardBackgroundUrl: product.cardBackgroundUrl ?? null,
        galleryUrls: product.galleryUrls ?? [],
        model3dUrl: product.model3dUrl ?? null,
        variants: variantsByProduct.get(product.id) ?? [],
      }));

  const showcaseProducts = !isDemoCatalog
    ? allProducts
        .filter((product) => isProductGlbUrl(product.model3dUrl))
        .filter((product) => (product.variants ?? []).some((variant) => variant.stock > 0))
        .sort((a, b) => b.salesCount - a.salesCount)
        .slice(0, 6)
        .map((product) => ({
          id: product.id,
          name: product.name,
          model3dUrl: product.model3dUrl || "",
          imageUrl: product.imageUrl,
        }))
    : [];

  const specialProducts = allProducts.filter(
    (product) =>
      product.isSpecial ||
      (product.discountPrice != null &&
        Number(product.discountPrice) > 0 &&
        Number(product.discountPrice) < Number(product.basePrice)),
  );
  const storefrontSettings = stores[0]?.storefrontSettings ?? null;

  return (
    <div className="storefront-theme min-h-screen w-full space-y-8 px-2 pb-16 sm:space-y-10 sm:px-4 lg:px-6" style={getStorefrontStyle(storefrontSettings)}>
      {showcaseProducts.length > 0 && <ShoeShowcase3D products={showcaseProducts} />}
      <PromoBanner />

      {specialProducts.length > 0 && (
        <SpecialOffersSection specialProducts={specialProducts} />
      )}

      <section>
        <div className="mb-6 flex flex-col gap-2 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-block rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-wider" style={{ borderColor: "var(--store-primary)", color: "var(--store-primary)", backgroundColor: "color-mix(in srgb, var(--store-primary) 12%, transparent)" }}>
              Catálogo en vivo
            </span>
            <h2 className="mt-2 font-['Space_Grotesk'] text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
              Elige tus próximos Kicks
            </h2>
          </div>
          <p className="max-w-md text-xs font-medium sm:text-sm" style={{ color: "var(--store-text)" }}>
            Explora las fotografías de cada modelo, elige tu talla y compra con envío directo.
          </p>
        </div>

        {allProducts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-800 bg-[#0d1424]/90 py-16 text-center">
            <p className="text-sm font-bold text-slate-400">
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
