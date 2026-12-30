"use server";

import prisma from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { requireRole, ROLES_APPROVE_ORDERS, ROLES_DISPATCH } from '@/lib/auth-guard';
import { confirmOrderAsSale } from '@/lib/order-confirmation';
import { startOfBogotaDay, startOfNextBogotaDay } from '@/lib/date';

type OrderStatus = 'CONFIRMADO' | 'PROCESANDO' | 'DESPACHADO' | 'ENTREGADO' | 'CANCELADO';

export type StoreOrder = {
  id: string;
  status: 'RECIBIDO' | 'CONFIRMADO' | 'PROCESANDO' | 'DESPACHADO' | 'ENTREGADO' | 'CANCELADO' | 'RECHAZADO';
  client: { name: string | null };
  paymentMethod: string | null;
  totalAmount: number;
  envio: { id: string; status: string; carrierPreference: string | null; phone: string | null; shippingCost: number | null; shippingQuoteConfirmed: boolean } | null;
};

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  const auth = await requireRole(ROLES_DISPATCH);

  if (!auth.ok) {
    return { success: false, error: 'No tienes permisos para actualizar pedidos' };
  }

  if (!orderId || !status) {
    return { success: false, error: 'Datos del pedido incompletos' };
  }

  try {
    const order = await prisma.pedido.findUnique({
      where: { id: orderId },
      include: {
        client: { select: { name: true } },
        items: { select: { variantId: true, quantity: true } },
        envio: { select: { id: true, status: true, carrierPreference: true, phone: true, shippingCost: true, shippingQuoteConfirmed: true } },
      },
    });

    if (!order) {
      return { success: false, error: 'Pedido no encontrado' };
    }

    const user = auth.dbUser;
    if (user.role !== 'OWNER' && order.storeId !== user.workStoreId) {
      return { success: false, error: 'No tienes acceso a este pedido' };
    }

    const managerTransitions: Record<string, OrderStatus[]> = {
      RECIBIDO: ['CONFIRMADO', 'CANCELADO'],
      CONFIRMADO: ['PROCESANDO'],
      PROCESANDO: ['DESPACHADO'],
      DESPACHADO: ['ENTREGADO'],
      ENTREGADO: [],
      CANCELADO: [],
      RECHAZADO: [],
    };
    // Dispatch roles (SELLER, DELIVERY) pueden confirmar pedidos RECIBIDO
    // - Para WOMPI: requiere paymentStatus APPROVED
    // - Para otros métodos (efectivo, transferencia): confirmación directa
    const dispatchTransitions: Record<string, OrderStatus[]> = {
      RECIBIDO: ['CONFIRMADO'],  // PUEDE CONFIRMAR (con validaciones de pago abajo)
      CONFIRMADO: [],
      PROCESANDO: ['DESPACHADO'],
      DESPACHADO: ['ENTREGADO'],
      ENTREGADO: [],
      CANCELADO: [],
      RECHAZADO: [],
    };
    if (status === 'DESPACHADO' && order.paymentMethod === 'CONTRA_ENTREGA_NACIONAL' && (!order.envio?.shippingQuoteConfirmed || order.envio.shippingCost == null)) {
      return { success: false, error: 'No se puede despachar: primero cotiza el envío, confirma el total con el cliente y registra esa confirmación.' };
    }

    if (status === 'ENTREGADO' && order.envio) {
      return { success: false, error: 'Actualiza la entrega desde el control de envío para registrar su estado y devolución.' };
    }

    const allowedTransitions =
      user.role === 'OWNER' || user.role === 'ADMIN'
        ? managerTransitions
        : dispatchTransitions;

    if (!allowedTransitions[order.status]?.includes(status)) {
      return { success: false, error: 'Cambio de estado no permitido' };
    }

    let invoice: { id: string; fullNumber: string } | null = null;

    if (status === 'CONFIRMADO' && order.status === 'RECIBIDO') {
      if (order.paymentMethod === 'WOMPI' && order.paymentStatus !== 'APPROVED') {
        return { success: false, error: 'No se puede confirmar una venta Wompi sin pago aprobado.' };
      }

      const result = await prisma.$transaction(async (tx) => {
        const current = await tx.pedido.findUnique({
          where: { id: order.id },
          select: { status: true, paymentMethod: true, paymentStatus: true },
        });

        if (!current || current.status !== 'RECIBIDO') {
          throw new Error('El pedido ya fue procesado.');
        }

        if (current.paymentMethod === 'WOMPI' && current.paymentStatus !== 'APPROVED') {
          throw new Error('No se puede confirmar una venta Wompi sin pago aprobado.');
        }

        return confirmOrderAsSale(tx, order.id, user.id);
      });

      if (!result.success) {
        return { success: false, error: 'No se pudo registrar la venta y generar la factura' };
      }

      invoice = {
        id: result.invoiceId,
        fullNumber: result.fullNumber,
      };
    } else {
      await prisma.$transaction(async (tx) => {
        const current = await tx.pedido.findUnique({
          where: { id: orderId },
          select: { status: true, paymentMethod: true, paymentStatus: true, storeId: true },
        });

        if (!current) throw new Error('Pedido no encontrado.');
        if (current.status !== order.status) {
          throw new Error('El pedido cambió de estado. Actualiza la página e inténtalo de nuevo.');
        }
        if (user.role !== 'OWNER' && (!user.workStoreId || current.storeId !== user.workStoreId)) {
          throw new Error('No tienes acceso a este pedido.');
        }

        if (status === 'CANCELADO') {
          if (current.paymentMethod === 'WOMPI' && current.paymentStatus === 'APPROVED') {
            throw new Error('No se puede cancelar un pedido Wompi pagado sin gestionar primero el reembolso.');
          }

          const claimed = await tx.pedido.updateMany({
            where: { id: orderId, status: current.status },
            data: { status: 'CANCELADO' },
          });

          if (claimed.count !== 1) {
            throw new Error('El pedido cambió mientras se procesaba la cancelación.');
          }

          for (const item of order.items) {
            const restored = await tx.variant.updateMany({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });

            if (restored.count !== 1) {
              throw new Error('No se pudo restaurar el inventario del pedido cancelado.');
            }

            await tx.inventoryLog.create({
              data: {
                variantId: item.variantId,
                storeId: current.storeId,
                changeType: 'RETURN',
                quantity: item.quantity,
                reason: `Pedido cancelado · #${order.id.slice(0, 8)}`,
                performedById: user.id,
              },
            });
          }

          return;
        }

        const updated = await tx.pedido.updateMany({
          where: { id: orderId, status: current.status },
          data: { status, ...(status === 'ENTREGADO' ? { deliveredAt: new Date() } : {}) },
        });
        if (updated.count !== 1) throw new Error("El pedido cambió mientras se procesaba la actualización.");
      });
    }

    revalidatePath('/dashboard/store');
    revalidatePath('/dashboard/inventory');
    revalidatePath('/products');

    return {
      success: true,
      whatsappLink: null,
      invoice,
    };
  } catch (error) {
    console.error('Error updating order status:', error);
    return { success: false, error: 'No se pudo actualizar el pedido' };
  }
}

export async function confirmNationalShippingQuote(shippingId: string, shippingCost: number, customerAccepted: boolean) {
  const auth = await requireRole(ROLES_APPROVE_ORDERS);
  if (!auth.ok) return { success: false, error: "No tienes permisos para confirmar la cotización." };
  if (customerAccepted !== true) return { success: false, error: "Debes confirmar que el cliente aceptó el valor total." };
  if (!shippingId || !Number.isFinite(shippingCost) || shippingCost <= 0 || shippingCost > 500000) {
    return { success: false, error: "Ingresa un costo de envío válido." };
  }

  try {
    const envio = await prisma.envio.findUnique({
      where: { id: shippingId },
      include: { pedido: { select: { storeId: true, status: true, paymentMethod: true } } },
    });
    if (!envio) return { success: false, error: "Envío no encontrado." };
    if (envio.pedido.paymentMethod !== "CONTRA_ENTREGA_NACIONAL") {
      return { success: false, error: "Esta cotización solo aplica a pedidos de contraentrega nacional." };
    }
    if (!["CONFIRMADO", "PROCESANDO"].includes(envio.pedido.status)) {
      return { success: false, error: "Confirma primero el pedido antes de registrar el costo del envío." };
    }
    if (auth.dbUser.role !== "OWNER" && envio.pedido.storeId !== auth.dbUser.workStoreId) {
      return { success: false, error: "No tienes acceso a este pedido." };
    }

    const updated = await prisma.envio.updateMany({
      where: { id: shippingId, status: "PENDIENTE" },
      data: { shippingCost, shippingQuoteConfirmed: true },
    });
    if (updated.count !== 1) return { success: false, error: "El envío cambió o ya fue despachado. Actualiza la página." };

    revalidatePath("/dashboard/store");
    revalidatePath("/dashboard/orders");
    return { success: true };
  } catch (error) {
    console.error("Error confirmando cotización nacional:", error);
    return { success: false, error: "No se pudo guardar la cotización del envío." };
  }
}

export async function getTodaysOrders(storeId?: string): Promise<StoreOrder[]> {
  const auth = await requireRole(ROLES_DISPATCH);

  if (!auth.ok) {
    return [];
  }

  const user = auth.dbUser;
  if (user.role !== 'OWNER' && (!user.workStoreId || (storeId && storeId !== user.workStoreId))) return [];
  const effectiveStoreId = user.role === 'OWNER' ? storeId : user.workStoreId;

  const orders = await prisma.pedido.findMany({
    where: {
      ...(effectiveStoreId ? { storeId: effectiveStoreId } : {}),
      createdAt: { gte: startOfBogotaDay(), lt: startOfNextBogotaDay() },
    },
    select: {
      id: true,
      status: true,
      client: { select: { name: true } },
      envio: { select: { id: true, status: true, carrierPreference: true, phone: true, shippingCost: true, shippingQuoteConfirmed: true } },
      paymentMethod: true,
      totalAmount: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return orders;
}

