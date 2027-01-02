"use server";

import { randomBytes } from "node:crypto";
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
      invoiceNumber: string;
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
  if (!auth.ok) return { success: false, error: "No tienes permisos para registrar ventas en caja." };

  if (!input.storeId || !Array.isArray(input.items) || input.items.length === 0) {
    return { success: false, error: "La caja requiere una tienda activa y al menos un producto en el ticket." };
  }
  if (input.items.length > 50) return { success: false, error: "El ticket contiene demasiados artículos." };
  if (!["EFECTIVO", "NEQUI", "DATAFONO"].includes(input.paymentMethod)) {
    return { success: false, error: "El método de pago no es válido." };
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
  if (auth.dbUser.role !== "OWNER" && auth.dbUser.workStoreId !== input.storeId) {
    return { success: false, error: "No tienes permiso para registrar ventas en esta tienda." };
  }

  const quantities = new Map<string, number>();
  for (const item of input.items) {
    if (!item?.variantId || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) {
      return { success: false, error: "Hay una variante o cantidad inválida en el ticket." };
    }
    const quantity = (quantities.get(item.variantId) ?? 0) + item.quantity;
    if (quantity > 100) return { success: false, error: "La cantidad de una variante supera el límite permitido." };
    quantities.set(item.variantId, quantity);
  }

  try {
    const trackingCode = `POS-${Date.now().toString().slice(-8)}-${randomBytes(2).toString("hex").toUpperCase()}`;

    const result = await prisma.$transaction(async (tx) => {
      const store = await tx.store.findFirst({
        where: { id: input.storeId, active: true },
        select: { id: true },
      });
      if (!store) throw new Error("La tienda seleccionada no existe o está inactiva.");

      const variants = await tx.variant.findMany({
        where: { id: { in: [...quantities.keys()] } },
        include: { product: true, store: { select: { active: true } } },
      });
      if (variants.length !== quantities.size) throw new Error("Uno de los productos del ticket ya no existe.");

      const saleItems = variants.map((variant) => {
        const quantity = quantities.get(variant.id) ?? 0;
        if (!variant.active || !variant.product.active || !variant.store.active || variant.storeId !== input.storeId) {
          throw new Error("Uno de los productos no está disponible en la tienda seleccionada.");
        }
        const unitPrice = Number(variant.price ?? variant.product.price);
        if (!Number.isFinite(unitPrice) || unitPrice <= 0) throw new Error("El precio de uno de los productos no es válido.");
        return { variantId: variant.id, quantity, unitPrice };
      });

      let totalAmount = 0;
      for (const item of saleItems) {
        const updated = await tx.variant.updateMany({
          where: { id: item.variantId, storeId: input.storeId, active: true, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count !== 1) throw new Error("Stock insuficiente o modificado. Actualiza el ticket e inténtalo de nuevo.");
        totalAmount += item.unitPrice * item.quantity;
      }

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
          items: { create: saleItems },
        },
      });

      const confirmation = await confirmOrderAsSale(tx, pedido.id, auth.dbUser.id);
      return {
        pedidoId: pedido.id,
        trackingCode,
        totalAmount,
        invoiceId: confirmation.invoiceId,
        invoiceNumber: confirmation.fullNumber,
        customerName: name,
        customerPhone: phone,
        customerDocument: doc,
      };
    });

    revalidatePath("/dashboard/audit");
    revalidatePath("/dashboard/store");
    revalidatePath("/dashboard/inventory");
    revalidatePath("/dashboard/orders");
    return { success: true, ...result };
  } catch (err) {
    console.error("[createPosSale] Error:", err);
    return { success: false, error: err instanceof Error ? err.message : "Error al registrar la venta en caja." };
  }
}
