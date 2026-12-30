import prisma from "@/lib/db";
import { getSessionUser } from "@/lib/auth-guard";
import CashierRegisterClient from "./CashierRegisterClient";

export const dynamic = "force-dynamic";

export default async function CashierRegisterPage({ searchParams }: { searchParams: Promise<{ storeId?: string }> }) {
  const [{ dbUser }, params] = await Promise.all([getSessionUser(), searchParams]);
  const isOwner = dbUser?.role === "OWNER";
  const requestedStoreId = params.storeId;

  let stores: Array<{ id: string; name: string }> = [];
  try {
    stores = await prisma.store.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    });
  } catch (err) {
    console.error("[CashierRegisterPage] Error cargando tiendas:", err);
  }

  const selectedStore = isOwner
    ? stores.find((s) => s.id === requestedStoreId) ?? stores.find((s) => s.id === dbUser?.workStoreId) ?? stores[0] ?? null
    : stores.find((s) => s.id === dbUser?.workStoreId) ?? stores[0] ?? null;

  const storeId = selectedStore?.id ?? "";

  // Cargar productos con sus variantes y stock para la tienda seleccionada
  let products: Array<{
    id: string;
    name: string;
    category: string;
    price: number;
    imageUrl: string | null;
    variants: Array<{
      id: string;
      size: string | null;
      color: string | null;
      stock: number;
      price: number | null;
    }>;
  }> = [];

  if (storeId) {
    try {
      const rawProducts = await prisma.product.findMany({
        where: { active: true },
        include: {
          variants: {
            where: { storeId, active: true },
            select: { id: true, size: true, color: true, stock: true, price: true },
          },
        },
        orderBy: { displayOrder: "asc" },
      });

      products = rawProducts
        .filter((p) => p.variants.some((v) => v.stock > 0))
        .map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          price: p.price,
          imageUrl: p.imageUrl,
          variants: p.variants.map((v) => ({
            id: v.id,
            size: v.size,
            color: v.color,
            stock: v.stock,
            price: v.price,
          })),
        }));
    } catch (err) {
      console.error("[CashierRegisterPage] Error cargando inventario POS:", err);
    }
  }

  return (
    <CashierRegisterClient
      stores={stores}
      selectedStoreId={storeId}
      selectedStoreName={selectedStore?.name ?? "Sin tienda"}
      initialProducts={products}
      isOwner={isOwner}
    />
  );
}
