import prisma from "@/lib/db";
import { requireRole, ROLES_OWNER_ONLY } from "@/lib/auth-guard";
import { redirect } from "next/navigation";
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
  const closings = await prisma.dailyClosing.findMany({
    where: { date: { gte: startDate, lt: endDate } },
    include: {
      store: { select: { name: true } },
      closedBy: { select: { name: true, email: true } },
    },
    orderBy: { date: "desc" },
  });

  const summary = closings.reduce((total, closing) => ({
    revenue: total.revenue + Number(closing.totalSales),
    cash: total.cash + Number(closing.cashAmount),
    transfers: total.transfers + Number(closing.transferAmount),
    difference: total.difference + Number(closing.cashAmount) + Number(closing.transferAmount) - Number(closing.totalSales),
    orders: total.orders + closing.totalOrders,
  }), { revenue: 0, cash: 0, transfers: 0, difference: 0, orders: 0 });

  return (
    <main className="mx-auto w-full max-w-7xl space-y-8 p-4 sm:p-6 lg:p-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-gray-500">Administración · Solo propietario</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-gray-950">Reportes financieros</h1>
        <p className="mt-2 text-sm text-gray-500">Cierres de caja registrados durante el mes actual.</p>
      </header>
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          ["Ventas registradas", summary.revenue],
          ["Efectivo reportado", summary.cash],
          ["Transferencias", summary.transfers],
          ["Diferencia de caja", summary.difference],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-500">{label}</p>
            <p className="mt-2 text-2xl font-black tracking-tight text-gray-950">{money(Number(value))}</p>
          </div>
        ))}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Pedidos en cierres</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-gray-950">{summary.orders}</p>
        </div>
      </section>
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
                    <td className={`px-5 py-4 font-bold ${difference === 0 ? "text-green-600" : "text-red-600"}`}>{money(difference)}</td>
                    <td className="px-5 py-4">{closing.pendingOrders}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <p className="text-xs text-gray-500">Los totales corresponden a los cierres guardados en la base de datos; no incluyen ventas que aún no tengan cierre registrado.</p>
    </main>
  );
}
