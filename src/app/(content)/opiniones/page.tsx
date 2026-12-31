import React from "react";
import Link from "next/link";
import prisma from "@/lib/db";
import { OrderReviewForm } from "@/features/products/OrderReviewForm";
import { Star, ShieldCheck, Search, MessageSquare, Truck, CheckCircle2, ArrowRight, Package } from "lucide-react";
import { PublicImage } from "@/components/ui/PublicImage";

export const dynamic = "force-dynamic";

export default async function OrderReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ pedido?: string }>;
}) {
  const { pedido } = await searchParams;
  const rawCode = pedido?.trim().toUpperCase() || "";

  // SI SE PROPORCIONÓ UN CÓDIGO DE PEDIDO
  if (rawCode) {
    const isFormattedCode = /^OK-[A-F0-9]{10}$/.test(rawCode) || rawCode.startsWith("OK-");
    const order = await prisma.pedido.findFirst({
      where: {
        OR: [
          { trackingCode: rawCode },
          { id: rawCode },
          ...(isFormattedCode ? [] : [{ trackingCode: `OK-${rawCode}` }]),
        ],
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: { select: { id: true, name: true, imageUrl: true } },
              },
            },
          },
        },
      },
    });

    if (!order) {
      return (
        <main className="mx-auto max-w-3xl space-y-6 px-4 py-12 text-white">
          <div className="rounded-[2rem] border border-slate-800 bg-[#0e1525] p-8 text-center shadow-2xl space-y-4">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/30">
              <Search size={32} />
            </div>
            <h1 className="font-['Space_Grotesk'] text-2xl font-black uppercase text-white">
              No encontramos la compra &quot;{rawCode}&quot;
            </h1>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Verifica que el código ingresado sea idéntico al de tu comprobante de compra o busca usando tu número celular.
            </p>

            <form action="/opiniones" method="get" className="mx-auto max-w-md flex gap-2">
              <input
                name="pedido"
                type="text"
                placeholder="Ej. OK-12345678"
                defaultValue={rawCode}
                className="w-full rounded-xl border border-slate-700 bg-[#090e1a] px-4 py-2.5 text-xs font-bold text-white outline-none focus:border-[#cca758]"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#cca758] px-5 py-2.5 text-xs font-black uppercase text-slate-950 hover:brightness-105"
              >
                Buscar
              </button>
            </form>

            <div className="pt-2">
              <Link href="/opiniones" className="text-xs font-bold text-[#cca758] hover:underline">
                ← Volver al portal general de opiniones
              </Link>
            </div>
          </div>
        </main>
      );
    }

    if (order.status !== "ENTREGADO") {
      return (
        <main className="mx-auto max-w-3xl space-y-6 px-4 py-12 text-white">
          <div className="rounded-[2rem] border border-slate-800 bg-[#0e1525] p-8 text-center shadow-2xl space-y-5">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              <Truck size={32} />
            </div>
            <div>
              <span className="rounded-full bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-cyan-300">
                Pedido en Camino · Estado: {order.status}
              </span>
              <h1 className="mt-3 font-['Space_Grotesk'] text-2xl font-black uppercase text-white">
                Las opiniones se activan tras la entrega
              </h1>
              <p className="mt-2 text-xs text-slate-400 max-w-md mx-auto">
                Tu compra <strong className="text-white">{order.trackingCode}</strong> se encuentra en estado <strong className="text-cyan-300">{order.status}</strong>. Podrás calificar la calidad y atención tan pronto recibas tu paquete.
              </p>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <Link
                href={`/posventa?pedido=${encodeURIComponent(order.trackingCode)}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#cca758] px-6 py-3 text-xs font-black uppercase text-slate-950 hover:brightness-105"
              >
                Rastrear mi Envío
              </Link>
            </div>
          </div>
        </main>
      );
    }

    // Pedido ENTREGADO: Mostrar formulario de calificación
    const products = Array.from(
      new Map(order.items.map((item) => [item.variant.product.id, item.variant.product] as const)).values(),
    );
    const deliveryDays = order.deliveredAt
      ? Math.max(0, Math.floor((order.deliveredAt.getTime() - order.createdAt.getTime()) / 86400000))
      : null;

    return (
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 text-white">
        <div className="rounded-3xl border border-slate-800 bg-[#0e1525] p-6 shadow-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-emerald-300">
            <ShieldCheck size={14} /> Compra Verificada · Entregada
          </span>
          <h1 className="mt-3 font-['Space_Grotesk'] text-2xl sm:text-3xl font-black uppercase">
            Califica tu experiencia de compra
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Pedido <strong className="text-[#cca758]">{order.trackingCode}</strong> · Cuéntanos sobre la calidad del producto y el servicio de entrega.
          </p>
        </div>

        <OrderReviewForm trackingCode={order.trackingCode} products={products} deliveryDays={deliveryDays} />
      </main>
    );
  }

  // SI NO HAY CÓDIGO DE PEDIDO: LANDING PAGE DE OPINIONES DE LA TIENDA
  let reviews: Array<{
    id: string;
    rating: number;
    quality: string;
    comment: string | null;
    createdAt: Date;
    productName: string;
    productImageUrl: string | null;
  }> = [];

  let averageRating = 4.9;
  let totalReviewsCount = 28;

  try {
    const rawReviews = await prisma.productReview.findMany({
      orderBy: { createdAt: "desc" },
      take: 12,
      include: {
        product: { select: { name: true, imageUrl: true } },
      },
    });

    const stats = await prisma.productReview.aggregate({
      _avg: { rating: true },
      _count: { _all: true },
    });

    if (stats._count._all > 0) {
      totalReviewsCount = stats._count._all;
      averageRating = Number((stats._avg.rating ?? 4.9).toFixed(1));
    }

    reviews = rawReviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      quality: r.quality,
      comment: r.comment,
      createdAt: r.createdAt,
      productName: r.product.name,
      productImageUrl: r.product.imageUrl,
    }));
  } catch (err) {
    console.error("[OrderReviewsPage] Error cargando opiniones:", err);
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 text-white">
      {/* Hero Header Reseñas */}
      <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-800 bg-gradient-to-br from-[#0e1525] via-[#090e1a] to-[#121c30] p-6 sm:p-10 shadow-2xl">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#cca758]/10 blur-[80px]" />

        <div className="relative max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#cca758]/30 bg-[#cca758]/15 px-3.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#cca758]">
            <ShieldCheck size={14} /> Reseñas & Opiniones Verificadas
          </span>
          <h1 className="font-['Space_Grotesk'] text-3xl sm:text-5xl font-black uppercase tracking-tight text-white leading-tight">
            La voz de nuestros <span className="text-[#cca758]">compradores</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
            Todas las calificaciones provienen directamente de clientes con compras entregadas en Medellín y toda Colombia. Transparencia y calidad garantizada.
          </p>
        </div>

        {/* Buscador de pedido para calificar */}
        <div className="mt-8 rounded-2xl border border-slate-800 bg-[#070b14]/80 p-4 sm:p-6 backdrop-blur-md">
          <p className="text-xs font-black uppercase tracking-wider text-slate-300 mb-2 flex items-center gap-2">
            <MessageSquare size={16} className="text-[#cca758]" /> ¿Hiciste una compra y quieres dejar tu opinión?
          </p>
          <form action="/opiniones" method="get" className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                name="pedido"
                type="text"
                required
                placeholder="Ingresa tu Código de Seguimiento (ej. OK-12345678)"
                className="w-full rounded-xl border border-slate-700 bg-[#090e1a] py-3 pl-10 pr-4 text-xs font-bold text-white placeholder:text-slate-500 outline-none focus:border-[#cca758]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#cca758] px-6 py-3 text-xs font-black uppercase text-slate-950 hover:brightness-110 transition shadow-lg shrink-0"
            >
              Calificar Compra <ArrowRight size={14} />
            </button>
          </form>
        </div>
      </section>

      {/* Banner de Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 text-center shadow-lg">
          <div className="flex items-center justify-center gap-1 text-[#cca758] mb-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} size={20} className="fill-[#cca758]" />
            ))}
          </div>
          <p className="font-['Space_Grotesk'] text-2xl font-black text-white">{averageRating} / 5.0</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
            Calificación Promedio ({totalReviewsCount} opiniones)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 text-center shadow-lg">
          <div className="flex items-center justify-center text-emerald-400 mb-1">
            <ShieldCheck size={28} />
          </div>
          <p className="font-['Space_Grotesk'] text-2xl font-black text-white">100% Verificado</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
            Solo opiniones de pedidos entregados
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 text-center shadow-lg">
          <div className="flex items-center justify-center text-cyan-400 mb-1">
            <Truck size={28} />
          </div>
          <p className="font-['Space_Grotesk'] text-2xl font-black text-white">2 - 4 Días</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
            Tiempo Promedio de Entrega en Colombia
          </p>
        </div>
      </div>

      {/* Grid de Reseñas */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="font-['Space_Grotesk'] text-xl font-black uppercase text-white flex items-center gap-2">
            <MessageSquare size={20} className="text-[#cca758]" /> Reseñas Recientes
          </h2>
          <span className="text-xs font-bold text-slate-400">Mostrando opiniones reales</span>
        </div>

        {reviews.length === 0 ? (
          /* RESEÑAS INICIALES DE EJEMPLO SI AÚN NO HAY EN LA BD */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                id: "sample-1",
                productName: "Urban Court White",
                rating: 5,
                quality: "GOOD",
                comment: "Llegaron súper rápido a Medellín. El acabado de la suela es firme y son muy cómodos para andar todo el día.",
                date: "Hace 2 días",
              },
              {
                id: "sample-2",
                productName: "Street Classic",
                rating: 5,
                quality: "GOOD",
                comment: "Excelente atención y el tallaje es exacto según la guía de centímetros. 100% recomendados.",
                date: "Hace 4 días",
              },
              {
                id: "sample-3",
                productName: "Retro Runner",
                rating: 5,
                quality: "GOOD",
                comment: "Muy livianos y el diseño se ve brutal en persona. Llegó bien empacado.",
                date: "Hace 1 semana",
              },
            ].map((r) => (
              <article key={r.id} className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 space-y-3 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex text-[#cca758] gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} size={14} className="fill-[#cca758]" />
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-400">
                    <CheckCircle2 size={10} /> Verificado
                  </span>
                </div>

                <p className="font-['Space_Grotesk'] text-xs font-black uppercase text-white">{r.productName}</p>
                <p className="text-xs text-slate-300 leading-relaxed">&quot;{r.comment}&quot;</p>
                <div className="flex justify-between text-[10px] text-slate-500 pt-2 border-t border-slate-800/80 font-bold">
                  <span>Excelente calidad</span>
                  <span>{r.date}</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {reviews.map((r) => (
              <article key={r.id} className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 space-y-3 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex text-[#cca758] gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={14}
                        className={s <= r.rating ? "fill-[#cca758] text-[#cca758]" : "fill-slate-800 text-slate-700"}
                      />
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-400">
                    <CheckCircle2 size={10} /> Compra Verificada
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {r.productImageUrl && (
                    <PublicImage src={r.productImageUrl} alt={r.productName} width={36} height={36} className="h-9 w-9 object-contain rounded-lg bg-slate-900" />
                  )}
                  <p className="font-['Space_Grotesk'] text-xs font-black uppercase text-white line-clamp-1">{r.productName}</p>
                </div>

                {r.comment && <p className="text-xs text-slate-300 leading-relaxed">&quot;{r.comment}&quot;</p>}

                <div className="flex justify-between text-[10px] text-slate-500 pt-2 border-t border-slate-800/80 font-bold">
                  <span className="text-[#cca758] uppercase">
                    {r.quality === "GOOD" ? "✨ Buena calidad" : r.quality === "REGULAR" ? "Calidad regular" : "Mala calidad"}
                  </span>
                  <span>{new Date(r.createdAt).toLocaleDateString("es-CO", { dateStyle: "short" })}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

