import prisma from "@/lib/db";
import { requireRole, ROLES_MANAGE_CATALOG } from "@/lib/auth-guard";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { AlertTriangle, Package } from "lucide-react";
import Link from "next/link";
import { ManualRemovalForm } from "@/features/dashboard/ManualRemovalForm";
import { PublicImage } from "@/components/ui/PublicImage";

export const dynamic = 'force-dynamic';

export default async function InventoryPage() {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) {
    if (auth.reason === "NOT_LOGGED_IN") redirect("/login?error=required");
    return <div>Acceso denegado</div>;
  }

  const isOwner = auth.dbUser.role === "OWNER";
  if (!isOwner && !auth.dbUser.workStoreId) return <div>Tu usuario no tiene una tienda asignada.</div>;

  let products: Awaited<ReturnType<typeof prisma.product.findMany<{
    include: {
      variants: true;
    };
  }>>> = [];

  try {
    products = await prisma.product.findMany({
      include: {
        variants: { where: isOwner ? {} : { storeId: auth.dbUser.workStoreId! } },
      },
    });
  } catch (err) {
    console.error("[InventoryPage] DB error or missing table:", err);
    products = [];
  }

  // Filtrar variantes con bajo stock (<= 2)
  const lowStockVariants = products.flatMap(p =>
    p.variants.filter(v => v.stock > 0 && v.stock <= 2).map(v => ({
      ...v,
      productName: p.name,
      imageUrl: p.imageUrl
    }))
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-['Space_Grotesk'] text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">Inventario de la Fábrica</h1>
          <p className="text-xs text-slate-400 sm:text-sm">Control real de lo que tenemos en bodega y vitrina.</p>
        </div>
      </div>

      {/* Alertas Críticas */}
      {lowStockVariants.length > 0 && (
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 sm:p-6">
          <div className="mb-4 flex items-center gap-2 text-amber-300">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <h2 className="text-base font-black uppercase italic sm:text-lg">¡Pilas! Queda muy poco de esto:</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {lowStockVariants.map(variant => (
              <div key={variant.id} className="flex items-center gap-4 rounded-xl border border-slate-800 bg-[#0e1525] p-4">
                {variant.imageUrl && (
                  <div className="h-12 w-12 shrink-0 rounded-lg bg-white p-1">
                    <PublicImage src={variant.imageUrl} alt={variant.productName} width={48} height={48} className="h-full w-full object-contain" sizes="48px" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold uppercase text-white">{variant.productName}</p>
                  <p className="text-[11px] text-slate-400">Talla: {variant.size} | Ref: {variant.sku}</p>
                  <p className="text-sm font-black text-amber-300">¡Solo quedan {variant.stock} pares!</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabla General de Inventario */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0e1525] shadow-lg">
        <div className="flex items-center gap-2 border-b border-slate-800 bg-[#090e1a] p-4 text-slate-100">
          <Package className="h-5 w-5 text-[#b6f23a]" />
          <h2 className="text-sm font-bold uppercase">Resumen General</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm text-slate-200">
            <thead className="border-b border-slate-800 bg-[#090e1a] text-[10px] font-bold uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3 sm:px-6">Kicks / Modelo</th>
                <th className="px-4 py-3 sm:px-6">Talla</th>
                <th className="px-4 py-3 sm:px-6">Referencia</th>
                <th className="px-4 py-3 text-center sm:px-6">En Existencia</th>
                <th className="px-4 py-3 text-center sm:px-6">Estado</th>
                <th className="px-4 py-3 text-right sm:px-6">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {products.flatMap(p => p.variants.map(v => (
                <tr key={v.id} className="transition-colors hover:bg-slate-800/40">
                  <td className="px-4 py-4 font-bold text-white sm:px-6">{p.name}</td>
                  <td className="px-4 py-4 italic text-slate-300 sm:px-6">{v.size}</td>
                  <td className="px-4 py-4 font-mono text-[11px] text-slate-400 sm:px-6">{v.sku}</td>
                  <td className="px-4 py-4 text-center sm:px-6">
                    <span className={`font-black ${v.stock <= 2 ? 'text-rose-400' : 'text-[#b6f23a]'}`}>
                      {v.stock}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-center sm:px-6">
                    {v.stock <= 0 ? (
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-400">Agotado</span>
                    ) : v.stock <= 2 ? (
                      <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-300">Reponer</span>
                    ) : (
                      <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">OK</span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-right sm:px-6">
                    <ManualRemovalForm
                      variantId={v.id}
                      productName={p.name}
                      size={v.size}
                      currentStock={v.stock}
                    />
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-center">
        <Link href="/dashboard">
          <Button variant="outline" size="sm" className="border-slate-700 bg-[#0e1525] text-slate-100 hover:border-[#b6f23a] hover:bg-slate-800 hover:text-[#b6f23a]">Volver al Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}

