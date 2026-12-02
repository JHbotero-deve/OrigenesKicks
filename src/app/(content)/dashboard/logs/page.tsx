import prisma from "@/lib/db";
import { requireRole, ROLES_OWNER_ONLY } from "@/lib/auth-guard";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AuditLogsPage() {
  const auth = await requireRole(ROLES_OWNER_ONLY);
  if (!auth.ok) {
    if (auth.reason === "NOT_LOGGED_IN") redirect("/login?error=required");
    return <div className="p-8 text-center font-bold text-red-600">ACCESO DENEGADO: Solo el propietario puede consultar los registros de auditoría.</div>;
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
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex items-end justify-between border-b-2 border-black pb-4">
        <div>
          <h1 className="text-3xl font-black uppercase italic tracking-tighter">Seguridad auditada</h1>
          <p className="text-xs font-bold uppercase tracking-widest text-gray-500">Kardex centralizado de movimientos</p>
        </div>
        <span className="rounded bg-red-100 px-2 py-1 text-[10px] font-black text-red-700">MODO AUDITORÍA ACTIVO</span>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
        <table className="w-full min-w-[850px] text-left">
          <thead className="border-b bg-gray-50">
            <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400">
              <th className="p-4">Fecha/hora</th>
              <th className="p-4">Usuario/responsable</th>
              <th className="p-4">Tipo</th>
              <th className="p-4">Producto (talla/color)</th>
              <th className="p-4">Cantidad</th>
              <th className="p-4">Motivo/proveedor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {logs.length === 0 ? (
              <tr><td colSpan={6} className="p-10 text-center text-gray-500">No hay movimientos registrados.</td></tr>
            ) : logs.map((log) => (
              <tr key={log.id} className="transition-colors hover:bg-gray-50">
                <td className="p-4 text-[11px] font-bold text-gray-500">{new Date(log.createdAt).toLocaleString("es-CO")}</td>
                <td className="p-4">
                  <p className="text-xs font-black uppercase italic">{log.performedBy?.name || "Usuario sin nombre"}</p>
                  <p className="text-[9px] text-gray-400">{log.performedBy?.email || "—"} ({log.performedBy?.role || "—"})</p>
                </td>
                <td className="p-4 text-[9px] font-black uppercase">{log.changeType}</td>
                <td className="p-4">
                  <p className="text-xs font-bold text-gray-800">{log.variant.product.name}</p>
                  <p className="text-[9px] uppercase text-gray-400">Talla: {log.variant.size || "—"} | Color: {log.variant.color || "—"}</p>
                </td>
                <td className="p-4 font-black italic">{log.quantity > 0 ? `+${log.quantity}` : log.quantity}</td>
                <td className="p-4">
                  <p className="text-[10px] font-medium text-gray-600">{log.reason || "—"}</p>
                  {log.provider && <p className="mt-0.5 text-[9px] font-black uppercase text-blue-600">{log.provider.name}</p>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
