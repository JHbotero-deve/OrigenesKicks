import prisma from "@/lib/db";
import { requireRole, ROLES_MANAGE_CATALOG } from "@/lib/auth-guard";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { InventoryKardexView } from "@/features/dashboard/InventoryKardexView";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) {
    if (auth.reason === "NOT_LOGGED_IN") redirect("/login?error=required");
    return <div>Acceso denegado</div>;
  }

  const isOwner = auth.dbUser.role === "OWNER";
  if (!isOwner && !auth.dbUser.workStoreId) return <div>Tu usuario no tiene una tienda asignada.</div>;

  let products: {
    id: string;
    name: string;
    imageUrl: string | null;
    variants: {
      id: string;
      productId: string;
      size: string | null;
      color: string | null;
      sku: string | null;
      stock: number;
    }[];
  }[] = [];

  try {
    const rawProducts = await prisma.product.findMany({
      where: { active: true },
      select: {
        id: true,
        name: true,
        imageUrl: true,
        variants: {
          where: isOwner ? { active: true } : { storeId: auth.dbUser.workStoreId!, active: true },
          select: {
            id: true,
            productId: true,
            size: true,
            color: true,
            sku: true,
            stock: true,
          },
        },
      },
    });

    products = rawProducts;
  } catch (err) {
    console.error("[InventoryPage] DB error:", err);
    products = [];
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-block rounded-full border border-[#b6f23a]/30 bg-[#b6f23a]/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#b6f23a]">
            Sistema Kardex & Control de Stock
          </span>
          <h1 className="mt-2 font-['Space_Grotesk'] text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
            Inventario en Tiempo Real
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Control preciso de existencias en bodega, entradas de stock y auditoría de movimientos.
          </p>
        </div>
      </div>

      {/* Vista principal de Inventario y Kardex */}
      <InventoryKardexView initialProducts={products} />

      <div className="text-center pt-4">
        <Link href="/dashboard">
          <Button variant="outline" size="sm" className="border-slate-700 bg-[#0e1525] text-slate-100 hover:border-[#b6f23a] hover:bg-slate-800 hover:text-[#b6f23a]">
            Volver al Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
