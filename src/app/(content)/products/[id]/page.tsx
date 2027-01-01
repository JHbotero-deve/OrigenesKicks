import { notFound } from "next/navigation";
import prisma from "@/lib/db";
import { ProductDetailView } from "@/features/products/ProductDetailView";
import { getProductModel3dUrl } from "@/lib/product-media";
import { getDemoProducts } from "@/lib/demo-products";

export const dynamic = "force-dynamic";

function findDemoFallback(idParam: string) {
  const normalized = idParam.trim().toLowerCase();
  const demoList = getDemoProducts();
  return (
    demoList.find((item) => item.id.toLowerCase() === normalized) ||
    demoList.find((item) => item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === normalized) ||
    demoList.find((item) => item.name.toLowerCase().includes(normalized)) ||
    demoList[0] ||
    null
  );
}

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let product: any = null;
  try {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("DB Timeout")), 6000)
    );
    product = await Promise.race([
      prisma.product.findFirst({
        where: { active: true, OR: [{ id }, { slug: id }] },
        include: {
          variants: {
            where: { active: true, store: { is: { active: true } } },
            include: { store: { select: { name: true, phone: true } } },
            orderBy: [{ color: "asc" }, { size: "asc" }],
          },
        },
      }),
      timeoutPromise,
    ]);
  } catch (err) {
    console.warn("[ProductDetailPage] Error o timeout al consultar producto en BD:", err instanceof Error ? err.message : err);
  }

  if (!product) {
    const fallback = findDemoFallback(id);
    if (!fallback) notFound();
    return (
      <ProductDetailView
        product={{
          id: fallback.id,
          name: fallback.name,
          description: fallback.description,
          basePrice: fallback.basePrice,
          discountPrice: fallback.discountPrice,
          imageUrl: fallback.imageUrl,
          galleryUrls: fallback.galleryUrls ?? [],
          model3dUrl: getProductModel3dUrl(fallback.model3dUrl),
          variants: (fallback.variants ?? []).map((variant) => ({
            id: variant.id,
            storeId: variant.storeId ?? "medellin-principal",
            size: variant.size,
            color: variant.color,
            stock: variant.stock,
            store: variant.store ?? { name: "Orígenes Kicks", phone: null },
          })),
        }}
      />
    );
  }

  let reviewSummary: { average: number; count: number; reviews: any[] } | undefined = undefined;
  try {
    const [reviewStats, recentReviews] = await Promise.all([
      prisma.productReview.aggregate({
        where: { productId: product.id },
        _avg: { rating: true },
        _count: { _all: true },
      }),
      prisma.productReview.findMany({
        where: { productId: product.id },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { rating: true, quality: true, comment: true, createdAt: true },
      }),
    ]);
    reviewSummary = {
      average: reviewStats._avg.rating ?? 0,
      count: reviewStats._count._all,
      reviews: recentReviews.map((review) => ({
        ...review,
        createdAt: review.createdAt.toISOString(),
      })),
    };
  } catch (err) {
    console.warn("[ProductDetailPage] No se pudieron cargar reseñas:", err instanceof Error ? err.message : err);
  }

  return (
    <ProductDetailView
      product={{
        reviewSummary,
        id: product.id,
        name: product.name,
        description: product.description,
        basePrice: Number(product.basePrice ?? product.price ?? 0),
        discountPrice: product.discountPrice == null ? null : Number(product.discountPrice),
        imageUrl: product.imageUrl,
        galleryUrls: product.galleryUrls ?? [],
        model3dUrl: getProductModel3dUrl(product.model3dUrl),
        variants: (product.variants ?? []).map((variant: any) => ({
          id: variant.id,
          storeId: variant.storeId,
          size: variant.size ?? "",
          color: variant.color ?? "",
          stock: Number(variant.stock ?? 0),
          store: variant.store,
        })),
      }}
    />
  );
}
