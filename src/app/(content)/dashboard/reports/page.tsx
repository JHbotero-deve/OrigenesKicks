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
  const { summary, closings } = await getFinancialReport(startDate, endDate);
  const differenceClass = summary.totalDiff === 0 ? "text-green-600" : "text-red-600";

  return (
    <main className="mx-auto w-full max-w-7xl space-y-8 p-4 sm:p-6 lg:p-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-gray-500">Administración · Solo propietario</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-gray-950">Reportes financieros</h1>
        <p className="mt-2 text-sm text-gray-500">Cierres de caja registrados durante el mes actual.</p>
      </header>
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Ventas registradas</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-gray-950">{money(summary.totalRevenue)}</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Efectivo reportado</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-gray-950">{money(summary.totalCash)}</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Transferencias</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-gray-950">{money(summary.totalTransfers)}</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Diferencia de caja</p>
          <p className={"mt-2 text-2xl font-black tracking-tight " + differenceClass}>{money(summary.totalDiff)}</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Pedidos incluidos</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-gray-950">{summary.totalOrders}</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Cierres consolidados</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-gray-950">{closings.length}</p>
        </div>
      </section>
      <p className="text-xs leading-5 text-gray-500">El informe consolida el último cierre guardado por tienda y día. No representa ventas en tiempo real ni incluye días sin cierre.</p>
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="font-bold text-gray-950">Detalle de cierres diarios</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-xs font-bold uppercase tracking-wide text-gray-500">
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
            <tbody className="divide-y divide-gray-100 text-sm">
              {closings.length === 0 ? (
                <tr><td colSpan={8} className="px-5 py-12 text-center text-gray-500">No hay cierres registrados este mes.</td></tr>
              ) : closings.map((closing) => {
                const difference = Number(closing.cashAmount) + Number(closing.transferAmount) - Number(closing.totalSales);
                return (
                  <tr key={closing.id} className="transition-colors hover:bg-gray-50">
                    <td className="px-5 py-4 font-medium text-gray-900">{dateLabel(closing.date)}</td>
                    <td className="px-5 py-4">{closing.store?.name || "Sin tienda"}</td>
                    <td className="px-5 py-4">{closing.closedBy?.name || closing.closedBy?.email || "Sin responsable"}</td>
                    <td className="px-5 py-4 font-semibold">{money(Number(closing.totalSales))}</td>
                    <td className="px-5 py-4">{money(Number(closing.cashAmount))}</td>
                    <td className="px-5 py-4">{money(Number(closing.transferAmount))}</td>
                    <td className={"px-5 py-4 font-bold " + (difference === 0 ? "text-green-600" : "text-red-600")}>{money(difference)}</td>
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
