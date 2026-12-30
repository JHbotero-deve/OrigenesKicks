import prisma from "@/lib/db";
import { requireRole, ROLES_APPROVE_ORDERS } from "@/lib/auth-guard";
import { redirect } from "next/navigation";
import CashierRegisterClient from "./CashierRegisterClient";

export const dynamic = "force-dynamic";

export default async function CashierRegisterPage({ searchParams }: { searchParams: Promise<{ storeId?: string }> }) {
  const auth = await requireRole(ROLES_APPROVE_ORDERS);
  if (!auth.ok) {
    if (auth.reason === "NOT_LOGGED_IN") redirect("/login?error=required");
    return <div>Acceso denegado</div>;
  }

  const { dbUser } = auth;
  const [{ storeId: requestedStoreId }] = await Promise.all([searchParams]);
  const isOwner = dbUser.role === "OWNER";

  if (!isOwner && !dbUser.workStoreId) {
    return <div>Tu usuario no tiene una tienda asignada.</div>;
  }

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
    ? stores.find((s) => s.id === requestedStoreId) ?? stores.find((s) => s.id === dbUser.workStoreId) ?? stores[0] ?? null
    : stores.find((s) => s.id === dbUser.workStoreId) ?? null;
  const storeId = selectedStore?.id ?? "";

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
            where: { storeId, active: true, stock: { gt: 0 } },
            select: { id: true, size: true, color: true, stock: true, price: true },
          },
        },
        orderBy: { displayOrder: "asc" },
      });

      products = rawProducts
        .filter((product) => product.variants.length > 0)
        .map((product) => ({
          id: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          imageUrl: product.imageUrl,
          variants: product.variants,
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
