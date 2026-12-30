"use server";
import prisma from "@/lib/db";
import { revalidatePath } from "next/cache";

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.startsWith("57") && digits.length === 12 ? digits.slice(2) : digits;
}

export async function submitVerifiedOrderReviews(input: {
  trackingCode: string;
  phone: string;
  productReviews: { productId: string; rating: number; quality: "GOOD" | "REGULAR" | "BAD"; comment?: string }[];
  deliveryRating: number;
  deliveryComment?: string;
}) {
  if (!input || typeof input.trackingCode !== "string" || typeof input.phone !== "string") return { success: false, error: "Verifica el código del pedido y el teléfono." };
  const trackingCode = input.trackingCode.trim().toUpperCase();
  const phone = normalizePhone(input.phone);
  if (!/^OK-[A-F0-9]{10}$/.test(trackingCode) || phone.length < 7 || phone.length > 15) return { success: false, error: "Verifica el código del pedido y el teléfono." };
  if (!Number.isInteger(input.deliveryRating) || input.deliveryRating < 1 || input.deliveryRating > 5) return { success: false, error: "Califica la experiencia de entrega." };
  if (!Array.isArray(input.productReviews) || input.productReviews.length < 1 || input.productReviews.length > 20) return { success: false, error: "No se encontraron productos para calificar." };
  if (input.deliveryComment !== undefined && (typeof input.deliveryComment !== "string" || input.deliveryComment.length > 1000)) return { success: false, error: "El comentario de entrega es demasiado largo." };
  if (input.productReviews.some((item) => !item || typeof item.productId !== "string" || typeof item.quality !== "string" || (item.comment !== undefined && typeof item.comment !== "string"))) return { success: false, error: "Revisa las calificaciones y comentarios de los productos." };
  const ids = input.productReviews.map((item) => item.productId);
  if (new Set(ids).size !== ids.length) return { success: false, error: "Hay productos repetidos en la evaluación." };
  if (input.productReviews.some((item) => !item.productId || !Number.isInteger(item.rating) || item.rating < 1 || item.rating > 5 || !["GOOD", "REGULAR", "BAD"].includes(item.quality) || (item.comment?.length || 0) > 1000)) return { success: false, error: "Revisa las calificaciones y comentarios de los productos." };

  try {
    const order = await prisma.pedido.findUnique({
      where: { trackingCode },
      include: {
        envio: { select: { phone: true } },
        items: {
          include: {
            variant: {
              select: {
                productId: true,
                product: { select: { slug: true } },
              },
            },
          },
        },
      },
    });
    const orderPhone = normalizePhone(order?.customerPhone || order?.envio?.phone || "");
    if (!order || order.status !== "ENTREGADO" || !orderPhone || orderPhone !== phone) return { success: false, error: "No fue posible verificar una compra entregada con esos datos." };
    const purchased = new Map(order.items.map((item) => [item.variant.productId, item.variant.product.slug] as const));
    if (input.productReviews.some((item) => !purchased.has(item.productId))) return { success: false, error: "Solo puedes calificar productos incluidos en este pedido." };

    await prisma.$transaction(async (tx) => {
      for (const item of input.productReviews) {
        await tx.productReview.upsert({
          where: { pedidoId_productId: { pedidoId: order.id, productId: item.productId } },
          create: { pedidoId: order.id, productId: item.productId, rating: item.rating, quality: item.quality, comment: item.comment?.trim() || null },
          update: { rating: item.rating, quality: item.quality, comment: item.comment?.trim() || null },
        });
      }
      await tx.deliveryReview.upsert({
        where: { pedidoId: order.id },
        create: { pedidoId: order.id, rating: input.deliveryRating, comment: input.deliveryComment?.trim() || null },
        update: { rating: input.deliveryRating, comment: input.deliveryComment?.trim() || null },
      });
    });
    for (const slug of new Set(purchased.values())) revalidatePath("/products/" + slug);
    revalidatePath("/opiniones");
    return { success: true };
  } catch (error) {
    console.error("[submitVerifiedOrderReviews] Error:", error);
    return { success: false, error: "No se pudieron guardar las opiniones." };
  }
}
