import { notFound } from "next/navigation";
import prisma from "@/lib/db";
import { ProductDetailView } from "@/features/products/ProductDetailView";
import { getProductModel3dUrl } from "@/lib/product-media";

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

  if (!product) notFound();

  return (
    <ProductDetailView
      product={{
        id: product.id,
        name: product.name,
        description: product.description,
        basePrice: product.basePrice ?? product.price,
        discountPrice: product.discountPrice,
        imageUrl: product.imageUrl,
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
