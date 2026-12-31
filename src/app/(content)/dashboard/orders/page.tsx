import prisma from "@/lib/db";
import { requireAuthenticatedUser } from "@/lib/auth-guard";
import { Button } from "@/components/ui/Button";
import { ApproveOrderButton } from "@/components/dashboard/ApproveOrderButton";
import { ShippingStatusController } from "@/components/dashboard/ShippingStatusController";
import { PublicImage } from "@/components/ui/PublicImage";
import Link from "next/link";
import { buildOrderWhatsAppMessage } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok || !auth.dbUser) return null;

  const isStaff = ["OWNER", "ADMIN", "SELLER", "DELIVERY"].includes(auth.dbUser.role);
  const isOwner = auth.dbUser.role === "OWNER";
  const canApprovePayments = ["OWNER", "ADMIN", "SELLER"].includes(auth.dbUser.role);
  const canManageInventory = isOwner || auth.dbUser.role === "ADMIN";

  let orders: Awaited<ReturnType<typeof prisma.pedido.findMany<{
    include: {
      client: { select: { name: true; email: true } };
      store: true;
      envio: true;
      factura: { select: { id: true; fullNumber: true } };
      items: { include: { variant: { include: { product: true } } } };
    };
  }>>> = [];

  try {
    orders = await prisma.pedido.findMany({
      where: isStaff ? (isOwner ? {} : { storeId: auth.dbUser.workStoreId ?? "__NO_STORE__" }) : { clientId: auth.dbUser.id },
      include: {
        client: { select: { name: true, email: true } },
        store: true,
        envio: true,
        factura: { select: { id: true, fullNumber: true } },
        items: { include: { variant: { include: { product: true } } } },
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (err) {
    console.error("[OrdersPage] DB error or missing table:", err);
    orders = [];
  }

  const confirmedOrders = orders.filter((order) => ["CONFIRMADO","PROCESANDO","DESPACHADO","ENTREGADO"].includes(order.status));
  const totalSales = confirmedOrders.reduce((sum, order) => sum + Number(order.totalAmount), 0);
  const pendingReservations = orders.filter((order) => order.status === "RECIBIDO").length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-['Space_Grotesk'] text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">{isStaff ? "Pedidos y ventas" : "Mis compras y reservas"}</h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">{isStaff ? "Cada reserva, venta y salida queda registrada." : "Consulta el estado de tus pedidos y reservas de 24 horas."}</p>
        </div>
        {canManageInventory && <Link href="/dashboard/inventory"><Button variant="outline" size="sm" className="border-slate-700 bg-[#0e1525] text-slate-100 hover:border-[#cca758] hover:bg-slate-800 hover:text-[#cca758]">Ver inventario</Button></Link>}
      </div>

      {isStaff && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 text-white"><p className="text-[10px] font-black uppercase tracking-widest text-[#cca758]">Ventas registradas</p><p className="mt-1 text-2xl font-black italic">{"$"}{totalSales.toLocaleString("es-CO")}</p></div>
          <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 text-white"><p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Movimientos</p><p className="mt-1 text-2xl font-black italic">{orders.length}</p></div>
          <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-5 text-white"><p className="text-[10px] font-black uppercase tracking-widest text-cyan-300">Reservas activas</p><p className="mt-1 text-2xl font-black italic">{pendingReservations}</p></div>
        </div>
      )}

      <div className="space-y-4">
        {orders.map((order) => {
          const isPending = order.status === "RECIBIDO";
          const storePhone = order.store?.phone?.replace(/\D/g, "");
          const isWompiPending = order.paymentMethod === "WOMPI" && order.paymentStatus !== "APPROVED";
          const envio = order.envio;
          const shippingAddress = envio && envio.address && envio.city && envio.phone
            ? {
                address: envio.address,
                city: envio.city,
                phone: envio.phone,
              } as { address: string; city: string; phone: string }
            : undefined;

          const whatsappLink = buildOrderWhatsAppMessage({
            trackingCode: order.trackingCode || order.id.slice(0, 8).toUpperCase(),
            customerName: order.customerName || order.client.name || "Cliente",
            customerPhone: order.envio?.phone ? String(order.envio.phone) : undefined,
            items: order.items.map((i) => ({
              name: i.variant.product.name,
              size: i.variant.size ?? undefined,
              color: i.variant.color ?? undefined,
              quantity: i.quantity,
              price: Number(i.unitPrice),
            })),
            totalAmount: Number(order.totalAmount),
            paymentMethod: order.paymentMethod || "TRANSFERENCIA",
            shippingAddress,
            storePhone: order.store?.phone ? String(order.store.phone) : undefined,
          });

          return (
            <article key={order.id} className="rounded-[1.5rem] border border-slate-800 bg-[#0e1525] p-4 text-slate-100 shadow-lg sm:p-6">
              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={"rounded-full px-3 py-1 text-[10px] font-black uppercase " + (order.status === "CONFIRMADO" ? "bg-[#cca758] text-slate-950" : order.status === "CANCELADO" || order.status === "RECHAZADO" ? "bg-rose-500/20 text-rose-300 border border-rose-500/40" : "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40")}>
                    {isPending ? "RESERVADO · 24H" : order.status}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-slate-400">#{order.id.slice(0,8).toUpperCase()}</span>
                  {order.store?.name && <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10px] font-black uppercase text-slate-300">{order.store.name}</span>}
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div><p className="meta-label">Total</p><p className="text-lg font-black text-[#cca758]">{"$"}{Number(order.totalAmount).toLocaleString("es-CO")}</p></div>
                  <div><p className="meta-label">Pago</p><p className="text-[11px] font-black uppercase text-slate-200">{order.paymentMethod?.replace(/_/g," ") || "Pendiente"}</p><p className="text-[10px] text-slate-400">{order.paymentStatus === "COLLECTED_BY_CARRIER" ? "Cobrado por transportadora · pendiente de giro" : order.paymentStatus || "PENDING"}</p></div>
                  <div><p className="meta-label">Fecha</p><p className="text-[11px] font-bold text-slate-200">{new Date(order.createdAt).toLocaleString("es-CO", { timeZone: "America/Bogota" })}</p></div>
                  <div><p className="meta-label">Cliente</p><p className="truncate text-[11px] font-bold text-slate-200">{order.customerName || order.client.name || order.customerEmail || order.client.email}</p></div>
                </div>

                {order.paymentMethod === "CONTRA_ENTREGA_NACIONAL" && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">
                    <p className="font-black uppercase">Contraentrega nacional · pago pendiente de recaudo</p>
                    <p className="mt-1">Transportadora preferida: {order.envio?.carrierPreference === "SIN_PREFERENCIA" ? "Cualquiera con cobertura" : order.envio?.carrierPreference || "Por definir"}</p>
                    <p className="mt-1">Verifica cobertura y tarifa, confirma el total con el cliente y autoriza el despacho manualmente. No se genera guía ni se envía automáticamente.</p>
                  </div>
                )}

                <div className="space-y-2 border-t border-slate-800 pt-4">
                  {order.items.map((item) => <div key={item.id} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#090e1a] p-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white p-0.5">{item.variant.product.imageUrl && <PublicImage src={item.variant.product.imageUrl} alt={item.variant.product.name} width={40} height={40} className="h-full w-full object-contain" sizes="40px" />}</div>
                    <div className="min-w-0 flex-1"><p className="truncate text-xs font-black uppercase text-white">{item.variant.product.name}</p><p className="text-[10px] uppercase text-slate-400">Talla {item.variant.size || "-"} · {item.variant.color || "-"} · {item.quantity} unidad(es)</p></div>
                  </div>)}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {!isStaff && isPending && storePhone && (
                    <a href={whatsappLink} target="_blank" rel="noopener noreferrer">
                      <Button className="w-full bg-emerald-500 py-3.5 text-xs font-black uppercase text-slate-950 hover:bg-emerald-400">Enviar verificación de datos y pedido</Button>
                    </a>
                  )}

                  {canApprovePayments && isPending && (
                    <ApproveOrderButton
                      pedidoId={order.id}
                      disabled={isWompiPending}
                      label={isWompiPending ? "Esperando aprobación Wompi" : order.paymentMethod === "CONTRA_ENTREGA_NACIONAL" ? "Confirmar pedido y preparar despacho" : "Validar pago y facturar"}
                    />
                  )}

                  {isStaff && order.envio && (
                    (order.status === "DESPACHADO" || (order.status === "RECHAZADO" && order.envio.status === "FALLIDO")) && (
                      <ShippingStatusController shippingId={order.envio.id} currentStatus={order.envio.status} />
                    )
                  )}

                  {order.factura && <a href={"/api/invoice/" + order.factura.id} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center rounded-2xl border border-slate-700 bg-[#090e1a] px-4 py-3 text-xs font-black uppercase text-slate-100 hover:border-[#cca758] hover:text-[#cca758]">Ver recibo {order.factura.fullNumber}</a>}
                </div>

                {isPending && order.expiresAt && <p className="text-[10px] font-bold uppercase tracking-wide text-cyan-300">Reserva válida hasta {new Date(order.expiresAt).toLocaleString("es-CO", { timeZone: "America/Bogota" })}. Si vence sin pago/confirmación, el stock vuelve a estar disponible.</p>}
              </div>
            </article>
          );
        })}

        {orders.length === 0 && <div className="rounded-3xl border border-dashed border-slate-800 bg-[#0e1525] py-20 text-center text-sm font-black uppercase italic text-slate-400">No hay pedidos registrados.</div>}
      </div>
    </div>
  );
}

