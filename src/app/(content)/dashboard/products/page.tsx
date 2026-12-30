import { requireRole, ROLES_MANAGE_CATALOG } from "@/lib/auth-guard";
import { ProductEditorPro } from "@/features/dashboard/ProductEditorPro";
import { ProductOrderManager } from "@/features/dashboard/ProductOrderManager";
import prisma from "@/lib/db";
import { isMissingDatabaseColumn } from "@/lib/prisma-errors";

type ProductOrderItem = {
  id: string;
  name: string;
  imageUrl: string | null;
  price: number;
  basePrice: number;
  discountPrice: number | null;
  category: string;
  description: string | null;
  displayOrder: number;
};

export const dynamic = "force-dynamic";

export default async function ProductsAdminPage() {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) {
    return <main className="p-6 text-slate-100"><h1 className="text-xl font-black">Acceso denegado</h1></main>;
  }

  let canReorder = true;
  let products: ProductOrderItem[] = [];

  try {
    const orderedProducts = await prisma.product.findMany({
      where: { active: true },
      orderBy: [{ displayOrder: "asc" }, { salesCount: "desc" }],
      select: {
        id: true,
        name: true,
        imageUrl: true,
        price: true,
        basePrice: true,
        discountPrice: true,
        category: true,
        description: true,
        displayOrder: true,
      },
    });
    products = orderedProducts.map((product) => ({
      ...product,
      price: Number(product.price),
      basePrice: Number(product.basePrice ?? product.price),
      discountPrice: product.discountPrice === null ? null : Number(product.discountPrice),
    }));
  } catch (error) {
    if (isMissingDatabaseColumn(error, "display_order")) {
      canReorder = false;
      try {
        const legacyProducts = await prisma.product.findMany({
          where: { active: true },
          orderBy: { salesCount: "desc" },
          select: { id: true, name: true, imageUrl: true, price: true, basePrice: true, discountPrice: true, category: true, description: true },
        });
        products = legacyProducts.map((product) => ({
          ...product,
          price: Number(product.price),
          basePrice: Number(product.basePrice ?? product.price),
          discountPrice: product.discountPrice === null ? null : Number(product.discountPrice),
          category: product.category,
          description: product.description,
          displayOrder: 0,
        }));
      } catch (legacyErr) {
        console.error("[ProductsAdminPage] Legacy query error:", legacyErr);
      }
    } else {
      console.error("[ProductsAdminPage] Prisma error:", error);
    }
  }

  const stores = await prisma.store.findMany({
    where: { active: true, ...(auth.dbUser.role === "OWNER" ? {} : { id: auth.dbUser.workStoreId ?? "__NO_STORE__" }) },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
      <ProductEditorPro stores={stores} canChooseStore={auth.dbUser.role === "OWNER"} />
      <ProductOrderManager
        key={products.map((product) => product.id).join(",")}
        initialProducts={products}
        canReorder={canReorder}
      />
    </main>
  );
}
