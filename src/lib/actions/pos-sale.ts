"use server";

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

export async function createPosSale(input: {
  storeId: string;
  customerName: string;
  customerPhone: string;
  customerDocument: string;
  paymentMethod: string;
  items: PosItemInput[];
}): Promise<PosSaleResponse> {
  const auth = await requireRole(ROLES_APPROVE_ORDERS);
  if (!auth.ok) return { success: false, error: "No tienes permisos para cobrar en caja" };

  if (!input.storeId || !input.items || input.items.length === 0) {
    return { success: false, error: "La caja requiere una tienda activa y al menos un producto en el ticket." };
  }

  const name = input.customerName?.trim();
  const phone = input.customerPhone?.trim().replace(/\D/g, "");
  const doc = input.customerDocument?.trim();

  if (!name || name.length < 2) {
    return { success: false, error: "Ingresa el nombre del cliente para respaldar la venta y cambios." };
  }
  if (!phone || phone.length < 7 || phone.length > 15) {
    return { success: false, error: "Ingresa un número de celular/WhatsApp válido para enviar la factura." };
  }
  if (!doc || doc.length < 5) {
    return { success: false, error: "Ingresa la Cédula o NIT del cliente para cambios y garantía." };
  }

  try {
    const trackingCode = `POS-${Date.now().toString().slice(-8)}`;
    const totalAmount = input.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

    const result = await prisma.$transaction(async (tx) => {
      for (const item of input.items) {
        const variant = await tx.variant.findUnique({
          where: { id: item.variantId },
          select: { id: true, stock: true },
        });
        if (!variant || variant.stock < item.quantity) {
          throw new Error(`Stock insuficiente para uno de los artículos seleccionados.`);
        }
      }

      for (const item of input.items) {
        await tx.variant.update({
          where: { id: item.variantId },
          data: { stock: { decrement: item.quantity } },
        });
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
            create: input.items.map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
              unitPrice: i.unitPrice,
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
