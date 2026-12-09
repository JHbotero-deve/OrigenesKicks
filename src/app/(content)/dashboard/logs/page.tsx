import prisma from "@/lib/db";
import { requireRole, ROLES_OWNER_ONLY } from "@/lib/auth-guard";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function InventoryLogsPage() {
  const auth = await requireRole(ROLES_OWNER_ONLY);
  if (!auth.ok) {
    if (auth.reason === "NOT_LOGGED_IN") redirect("/login?error=required");
    return <div className="p-8 text-center font-bold text-red-600">ACCESO DENEGADO: Solo el propietario puede consultar el historial de inventario.</div>;
  }

  const logs = await prisma.inventoryLog.findMany({
    include: {
      variant: { include: { product: true } },
      performedBy: { select: { name: true, email: true, role: true } },
      provider: true,
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="font-['Space_Grotesk'] text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">Historial de inventario</h1>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Kardex centralizado de movimientos</p>
        </div>
        <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-3 py-1 text-[10px] font-black text-rose-300">CONSULTA RESTRINGIDA</span>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#0e1525] shadow-sm">
        <table className="w-full min-w-[850px] text-left text-slate-200">
          <thead className="border-b border-slate-800 bg-[#090e1a]">
            <tr className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              <th className="p-4">Fecha/hora</th>
              <th className="p-4">Usuario/responsable</th>
              <th className="p-4">Tipo</th>
              <th className="p-4">Producto (talla/color)</th>
              <th className="p-4">Cantidad</th>
              <th className="p-4">Motivo/proveedor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {logs.length === 0 ? (
              <tr><td colSpan={6} className="p-10 text-center text-slate-400">No hay movimientos registrados.</td></tr>
            ) : logs.map((log) => (
              <tr key={log.id} className="transition-colors hover:bg-slate-800/40">
                <td className="p-4 text-[11px] font-bold text-slate-300">{new Date(log.createdAt).toLocaleString("es-CO", { timeZone: "America/Bogota" })}</td>
                <td className="p-4"><p className="text-xs font-black uppercase text-white">{log.performedBy?.name || "Usuario sin nombre"}</p><p className="text-[10px] text-slate-400">{log.performedBy?.email || "—"} ({log.performedBy?.role || "—"})</p></td>
                <td className="p-4 text-[10px] font-black uppercase text-cyan-300">{log.changeType}</td>
                <td className="p-4"><p className="text-xs font-bold text-white">{log.variant.product.name}</p><p className="text-[10px] uppercase text-slate-400">Talla: {log.variant.size || "—"} | Color: {log.variant.color || "—"}</p></td>
                <td className="p-4 font-black text-[#b6f23a]">{log.quantity > 0 ? `+${log.quantity}` : log.quantity}</td>
                <td className="p-4"><p className="text-xs font-medium text-slate-300">{log.reason || "—"}</p>{log.provider && <p className="mt-0.5 text-[10px] font-black uppercase text-cyan-300">{log.provider.name}</p>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}