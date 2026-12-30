import prisma from "@/lib/db";
import { OrderReviewForm } from "@/features/products/OrderReviewForm";

export const dynamic = "force-dynamic";

export default async function OrderReviewsPage({ searchParams }: { searchParams: Promise<{ pedido?: string }> }) {
  const { pedido } = await searchParams;
  const code = pedido?.trim().toUpperCase() || "";
  if (!/^OK-[A-F0-9]{10}$/.test(code)) {
    return <main className="mx-auto max-w-3xl p-6 text-white"><h1 className="text-2xl font-black">Código de pedido inválido</h1><p className="mt-2 text-slate-400">Regresa al rastreo e ingresa el código de tu compra.</p></main>;
  }
  const order = await prisma.pedido.findUnique({
    where: { trackingCode: code },
    include: {
      items: {
        include: {
          variant: {
            include: {
              product: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });
  if (!order || order.status !== "ENTREGADO") {
    return <main className="mx-auto max-w-3xl p-6 text-white"><h1 className="text-2xl font-black">Opiniones disponibles después de la entrega</h1><p className="mt-2 text-slate-400">Solo puedes calificar productos de una compra entregada.</p></main>;
  }
  const products = Array.from(new Map(order.items.map((item) => [item.variant.product.id, item.variant.product] as const)).values());
  const deliveryDays = order.deliveredAt ? Math.max(0, Math.floor((order.deliveredAt.getTime() - order.createdAt.getTime()) / 86400000)) : null;
  return <main className="mx-auto max-w-3xl space-y-5 px-4 py-8 text-white"><div><p className="text-xs font-black uppercase tracking-widest text-[#b6f23a]">Compra verificada</p><h1 className="mt-2 text-2xl font-black uppercase">Califica tu experiencia</h1><p className="mt-2 text-sm text-slate-400">Pedido {order.trackingCode}. La opinión se guarda solo después de verificar tu teléfono.</p></div><OrderReviewForm trackingCode={order.trackingCode} products={products} deliveryDays={deliveryDays}/></main>;
}
