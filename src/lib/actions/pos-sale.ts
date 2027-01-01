"use server";

import { randomUUID } from "node:crypto";
import prisma from "@/lib/db";
import { requireRole, ROLES_APPROVE_ORDERS } from "@/lib/auth-guard";
import { revalidatePath } from "next/cache";
import { confirmOrderAsSale } from "@/lib/order-confirmation";

export type PosItemInput = {
  variantId: string;
  quantity: number;
  unitPrice: number;
  productName: string;
  size: string;
  color: string;
};

export type PosSaleResponse =
  | { success: false; error: string }
  | {
      success: true;
      pedidoId: string;
      trackingCode: string;
      totalAmount: number;
      invoiceId: string;
      customerName: string;
      customerPhone: string;
      customerDocument: string;
    };

function normalizeColombianPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.startsWith("57") && digits.length === 12 ? digits.slice(2) : digits;
}

export async function createPosSale(input: {
  storeId: string;
  customerName: string;
  customerPhone: string;
  customerDocument: string;
  paymentMethod: string;
  cashReceived?: number;
  items: PosItemInput[];
}): Promise<PosSaleResponse> {
  const auth = await requireRole(ROLES_APPROVE_ORDERS);
  if (!auth.ok) return { success: false, error: "No tienes permisos para cobrar en caja" };

  if (!input?.storeId || !Array.isArray(input.items) || input.items.length === 0 || input.items.length > 100) {
    return { success: false, error: "La caja requiere una tienda activa y entre 1 y 100 artículos." };
  }
  if (!["EFECTIVO", "NEQUI", "DATAFONO"].includes(input.paymentMethod)) {
    return { success: false, error: "Selecciona un método de pago válido." };
  }

  const name = typeof input.customerName === "string" ? input.customerName.trim() : "";
  const phone = typeof input.customerPhone === "string" ? normalizeColombianPhone(input.customerPhone) : "";
  const doc = typeof input.customerDocument === "string" ? input.customerDocument.trim() : "";

  if (name.length < 2 || name.length > 120) {
    return { success: false, error: "Ingresa el nombre del cliente (2 a 120 caracteres)." };
  }
  if (!/^\d{10}$/.test(phone)) {
    return { success: false, error: "Ingresa un celular colombiano válido de 10 dígitos." };
  }
  if (doc.length < 5 || doc.length > 30) {
    return { success: false, error: "Ingresa una Cédula o NIT válido." };
  }

  const variantIds = input.items.map((item) => item?.variantId);
  if (variantIds.some((id) => typeof id !== "string" || !id) || new Set(variantIds).size !== variantIds.length) {
    return { success: false, error: "El ticket contiene artículos inválidos o repetidos." };
  }

  try {
    const trackingCode = `POS-${randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;

    const result = await prisma.$transaction(async (tx) => {
      const store = await tx.store.findFirst({
        where: { id: input.storeId, active: true },
        select: { id: true },
      });
      if (!store) throw new Error("La tienda seleccionada no está activa.");

      const validatedItems: Array<{ variantId: string; quantity: number; unitPrice: number }> = [];
      for (const item of input.items) {
        if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) {
          throw new Error("La cantidad de uno de los artículos no es válida.");
        }

        const variant = await tx.variant.findFirst({
          where: {
            id: item.variantId,
            storeId: input.storeId,
            active: true,
            product: { is: { active: true } },
          },
          select: {
            id: true,
            stock: true,
            price: true,
            product: { select: { price: true } },
          },
        });

        if (!variant || variant.stock < item.quantity) {
          throw new Error("Stock insuficiente o artículo no disponible en la tienda seleccionada.");
        }

        const unitPrice = Number(variant.price ?? variant.product.price);
        if (!Number.isFinite(unitPrice) || unitPrice < 0) {
          throw new Error("El precio de uno de los artículos no es válido.");
        }

        validatedItems.push({ variantId: variant.id, quantity: item.quantity, unitPrice });
      }

      for (const item of validatedItems) {
        const updated = await tx.variant.updateMany({
          where: {
            id: item.variantId,
            storeId: input.storeId,
            active: true,
            stock: { gte: item.quantity },
          },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count !== 1) throw new Error("El inventario cambió durante el cobro. Actualiza el catálogo e inténtalo de nuevo.");
      }

      const totalAmount = validatedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      if (input.paymentMethod === "EFECTIVO" && (!Number.isFinite(input.cashReceived) || Number(input.cashReceived) < totalAmount)) {
        throw new Error("El efectivo recibido es menor al total actualizado de la venta.");
      }
      const client = await tx.user.upsert({
        where: { email: "pos-caja@origeneskicks.com" },
        update: {},
        create: {
          email: "pos-caja@origeneskicks.com",
          password: "POS_SYSTEM_USER",
          name: "Cliente en Caja / Tienda Física",
          role: "CLIENT",
        },
      });

      const pedido = await tx.pedido.create({
        data: {
          clientId: client.id,
          storeId: input.storeId,
          trackingCode,
          customerName: name,
          customerPhone: phone,
          customerEmail: "pos@origeneskicks.com",
          notes: `Cédula / NIT: ${doc}`,
          status: "RECIBIDO",
          paymentStatus: "APPROVED",
          paymentMethod: input.paymentMethod,
          totalAmount,
          items: {
            create: validatedItems.map((item) => ({
              variantId: item.variantId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
            })),
          },
        },
      });

      const confirmation = await confirmOrderAsSale(tx, pedido.id, auth.dbUser.id);
      return {
        pedidoId: pedido.id,
        trackingCode,
        totalAmount,
        invoiceId: confirmation.invoiceId,
        customerName: name,
        customerPhone: phone,
        customerDocument: doc,
      };
    });

    revalidatePath("/dashboard/store");
    revalidatePath("/dashboard/inventory");
    revalidatePath("/dashboard/orders");
    return { success: true, ...result };
  } catch (err) {
    console.error("[createPosSale] Error:", err);
    return { success: false, error: err instanceof Error ? err.message : "Error al registrar la venta en caja." };
  }
}
