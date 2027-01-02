import { getTodaysOrders } from "@/lib/actions/orders";
import { calculateDailyTotals } from "@/lib/actions/finance";
import { getSessionUser } from "@/lib/auth-guard";
import prisma from "@/lib/db";
import OrderCard from "./OrderCard";
import ClosingSection from "./ClosingSection";
import StoreControls from "./StoreControls";
import StoreSettingsCard from "./StoreSettingsCard";
import CreateStoreCard from "./CreateStoreCard";

export const dynamic = "force-dynamic";

export default async function StorePage({ searchParams }: { searchParams: Promise<{ storeId?: string | string[] }> }) {
  const [{ dbUser }, params] = await Promise.all([getSessionUser(), searchParams]);
  const role = dbUser?.role ?? null;
  const isOwner = role === "OWNER";
  const requestedStoreId = typeof params.storeId === "string" ? params.storeId : undefined;
  let stores: Array<{ id: string; name: string; phone: string | null; address: string | null; city: string | null; storefrontSettings: unknown }> = [];
  let assignedStore: { id: string; name: string; phone: string | null; address: string | null; city: string | null; storefrontSettings: unknown } | null = null;
  try {
    stores = isOwner
      ? await prisma.store.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, phone: true, address: true, city: true, storefrontSettings: true } })
      : [];
    assignedStore = !isOwner && dbUser?.workStoreId
      ? await prisma.store.findFirst({ where: { id: dbUser.workStoreId, active: true }, select: { id: true, name: true, phone: true, address: true, city: true, storefrontSettings: true } })
      : null;
  } catch (err) {
    console.error("[StorePage] Error cargando tiendas:", err);
  }
  const selectedStore = isOwner
    ? stores.find((store) => store.id === requestedStoreId) ?? stores.find((store) => store.id === dbUser?.workStoreId) ?? stores[0] ?? null
    : assignedStore;
  const storeId = selectedStore?.id ?? null;
  const queryStoreId = storeId ?? "__NO_STORE__";

  let orders: Awaited<ReturnType<typeof getTodaysOrders>> = [];
  let totals: Awaited<ReturnType<typeof calculateDailyTotals>> = { totalSales: 0, totalOrders: 0 };
  try {
    [orders, totals] = await Promise.all([
      getTodaysOrders(queryStoreId),
      calculateDailyTotals(queryStoreId),
    ]);
  } catch (err) {
    console.error("[StorePage] Error cargando pedidos/totales del dia:", err);
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl bg-gray-950 p-6 text-white shadow-sm sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Operación</p>
          <h1 className="mt-2 text-3xl font-black">{role === "DELIVERY" ? "Modo reparto" : "Modo tienda"}</h1>
          <p className="mt-1 text-gray-300">{role === "DELIVERY" ? "Consulta los pedidos del día y actualiza su despacho." : "Gestiona pedidos y consulta la operación diaria de tu tienda."}</p>
          <p className="mt-2 text-xs font-semibold text-slate-400">{selectedStore?.name ?? "No tienes una tienda activa asignada"}</p>
        </div>
        <div className="sm:text-right">
          {role === "DELIVERY" ? (
            <>
              <p className="text-sm font-semibold uppercase text-slate-400">Pedidos hoy</p>
              <p className="text-3xl font-black">{orders.length}</p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold uppercase text-slate-400">Ventas hoy</p>
              <p className="text-3xl font-black">
                {new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(Number(totals.totalSales ?? 0))}
              </p>
            </>
          )}
        </div>
      </header>

      {isOwner && stores.length > 1 && (
        <form action="/dashboard/store" method="get" className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#121927] p-4 sm:flex-row sm:items-center">
          <label htmlFor="storeId" className="text-xs font-bold uppercase text-slate-300">Consultar otra tienda</label>
          <select id="storeId" name="storeId" defaultValue={storeId ?? ""} className="min-h-10 flex-1 rounded-lg border border-slate-700 bg-[#090c12] px-3 text-sm text-white">
            {stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
          </select>
          <button type="submit" className="min-h-10 rounded-lg bg-[#cca758] px-4 text-xs font-black uppercase text-black">Ver tienda</button>
        </form>
      )}

      {selectedStore && <StoreSettingsCard key={selectedStore.id} store={selectedStore} role={role} />}

      <CreateStoreCard isOwner={isOwner} />

      <StoreControls storeId={storeId} role={role} />

      <section className="space-y-4">
        <h2 className="px-1 text-xl font-black text-slate-100">Pedidos de hoy</h2>
        {orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-[#121927] px-6 py-12 text-center text-slate-400">
            No hay pedidos registrados hoy.
          </div>
        ) : (
          orders.map((order) => <OrderCard key={order.id} order={order} role={role} />)
        )}
      </section>

      <ClosingSection totals={totals} storeId={storeId} role={role} />
    </div>
  );
}
