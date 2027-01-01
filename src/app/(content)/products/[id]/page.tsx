import { notFound } from "next/navigation";
import prisma from "@/lib/db";
import { ProductDetailView } from "@/features/products/ProductDetailView";
import { getProductModel3dUrl } from "@/lib/product-media";
import { getDemoProducts } from "@/lib/demo-products";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await prisma.product.findFirst({
    where: { active: true, OR: [{ id }, { slug: id }] },
    include: {
      variants: {
        where: { active: true, store: { is: { active: true } } },
        include: { store: { select: { name: true, phone: true } } },
        orderBy: [{ color: "asc" }, { size: "asc" }],
      },
    },
  });

  if (!product) {
    const fallback = getDemoProducts().find((item) => item.id === id);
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

  const [reviewStats, recentReviews] = await Promise.all([
    prisma.productReview.aggregate({ where: { productId: product.id }, _avg: { rating: true }, _count: { _all: true } }),
    prisma.productReview.findMany({ where: { productId: product.id }, orderBy: { createdAt: "desc" }, take: 6, select: { rating: true, quality: true, comment: true, createdAt: true } }),
  ]);

  return (
    <ProductDetailView
      product={{
        reviewSummary: { average: reviewStats._avg.rating ?? 0, count: reviewStats._count._all, reviews: recentReviews.map((review) => ({ ...review, createdAt: review.createdAt.toISOString() })) },
        id: product.id,
        name: product.name,
        description: product.description,
        basePrice: product.basePrice ?? product.price,
        discountPrice: product.discountPrice,
        imageUrl: product.imageUrl,
        galleryUrls: product.galleryUrls ?? [],
        model3dUrl: getProductModel3dUrl(product.model3dUrl),
        variants: product.variants.map((variant) => ({
          id: variant.id,
          storeId: variant.storeId,
          size: variant.size ?? "",
          color: variant.color ?? "",
          stock: variant.stock,
          store: variant.store,
        })),
      }}
    />
  );
}
