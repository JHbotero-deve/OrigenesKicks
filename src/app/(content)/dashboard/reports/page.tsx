import { redirect } from "next/navigation";
import { getFinancialReport } from "@/lib/actions/finance";
import { requireRole, ROLES_OWNER_ONLY } from "@/lib/auth-guard";
import { startOfBogotaMonth, startOfNextBogotaMonth } from "@/lib/date";

export const dynamic = "force-dynamic";

const money = (value: number) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(value);
const dateLabel = (value: Date) => new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", day: "2-digit", month: "short", year: "numeric" }).format(value);

export default async function ReportsPage() {
  const auth = await requireRole(ROLES_OWNER_ONLY);
  if (!auth.ok) {
    if (auth.reason === "NOT_LOGGED_IN") redirect("/login?error=required");
    return <div className="p-8 text-center font-bold text-red-600">ACCESO DENEGADO: Solo el propietario puede consultar reportes financieros.</div>;
  }

  const startDate = startOfBogotaMonth();
  const endDate = startOfNextBogotaMonth();
  let summary = { totalRevenue: 0, totalCash: 0, totalTransfers: 0, totalDiff: 0, totalOrders: 0 };
  let closings: Awaited<ReturnType<typeof getFinancialReport>>["closings"] = [];
  try {
    const report = await getFinancialReport(startDate, endDate);
    summary = report.summary;
    closings = report.closings;
  } catch (err) {
    console.error("[ReportsPage] Error cargando reporte financiero:", err);
  }
  const differenceClass = summary.totalDiff === 0 ? "text-[#b6f23a]" : "text-rose-400";

  return (
    <main className="mx-auto w-full max-w-7xl space-y-8 p-4 sm:p-6 lg:p-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b6f23a]">Administración · Solo propietario</p>
        <h1 className="mt-2 font-['Space_Grotesk'] text-3xl font-black tracking-tight text-white">Reportes financieros</h1>
        <p className="mt-2 text-sm text-slate-400">Cierres de caja registrados durante el mes actual.</p>
      </header>
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Ventas registradas</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-white">{money(summary.totalRevenue)}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Efectivo reportado</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-white">{money(summary.totalCash)}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Transferencias</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-white">{money(summary.totalTransfers)}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Diferencia de caja</p>
          <p className={"mt-2 text-2xl font-black tracking-tight " + differenceClass}>{money(summary.totalDiff)}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Pedidos incluidos</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-white">{summary.totalOrders}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Cierres consolidados</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-white">{closings.length}</p>
        </div>
      </section>
      <p className="text-xs leading-5 text-slate-400">El informe consolida el último cierre guardado por tienda y día. No representa ventas en tiempo real ni incluye días sin cierre.</p>
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0e1525] shadow-sm">
        <div className="border-b border-slate-800 px-5 py-4">
          <h2 className="font-bold text-white">Detalle de cierres diarios</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-slate-200">
            <thead>
              <tr className="border-b border-slate-800 bg-[#090e1a] text-xs font-bold uppercase tracking-wide text-slate-400">
                <th className="px-5 py-4">Fecha</th>
                <th className="px-5 py-4">Tienda</th>
                <th className="px-5 py-4">Responsable</th>
                <th className="px-5 py-4">Ventas</th>
                <th className="px-5 py-4">Efectivo</th>
                <th className="px-5 py-4">Transferencias</th>
                <th className="px-5 py-4">Diferencia</th>
                <th className="px-5 py-4">Pendientes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-sm">
              {closings.length === 0 ? (
                <tr><td colSpan={8} className="px-5 py-12 text-center text-slate-400">No hay cierres registrados este mes.</td></tr>
              ) : closings.map((closing) => {
                const difference = Number(closing.cashAmount) + Number(closing.transferAmount) - Number(closing.totalSales);
                return (
                  <tr key={closing.id} className="transition-colors hover:bg-slate-800/40">
                    <td className="px-5 py-4 font-medium text-white">{dateLabel(closing.date)}</td>
                    <td className="px-5 py-4">{closing.store?.name || "Sin tienda"}</td>
                    <td className="px-5 py-4">{closing.closedBy?.name || closing.closedBy?.email || "Sin responsable"}</td>
                    <td className="px-5 py-4 font-semibold text-white">{money(Number(closing.totalSales))}</td>
                    <td className="px-5 py-4">{money(Number(closing.cashAmount))}</td>
                    <td className="px-5 py-4">{money(Number(closing.transferAmount))}</td>
                    <td className={"px-5 py-4 font-bold " + (difference === 0 ? "text-[#b6f23a]" : "text-rose-400")}>{money(difference)}</td>
                    <td className="px-5 py-4">{closing.pendingOrders}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
