"use server";

import prisma from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { requireRole, ROLES_MANAGE_CATALOG } from '@/lib/auth-guard';

export async function adjustInventory(data: {
  variantId: string;
  quantity: number;
  reason: string;
  storeId?: string;
  changeType?: string;
}) {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);

  if (!auth.ok) {
    return { success: false, error: 'No tienes permisos para ajustar el inventario' };
  }

  const quantity = Number(data.quantity);
  const reason = data.reason?.trim();
  const changeType = data.changeType?.trim() || (quantity > 0 ? 'ENTRADA_STOCK' : 'AJUSTE_MANUAL');

  if (!data.variantId || !Number.isInteger(quantity) || quantity === 0) {
    return { success: false, error: 'La cantidad debe ser un entero diferente de cero' };
  }

  if (Math.abs(quantity) > 100000) {
    return { success: false, error: 'La cantidad del ajuste excede el límite permitido' };
  }

  if (!reason || reason.length < 3 || reason.length > 500) {
    return { success: false, error: 'La razón del ajuste es obligatoria y debe tener entre 3 y 500 caracteres' };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const variant = await tx.variant.findUnique({
        where: { id: data.variantId },
        select: { id: true, stock: true, storeId: true },
      });

      if (!variant) throw new Error('Variante de producto no encontrada');

      const user = auth.dbUser;
      const effectiveStoreId =
        user.role === 'OWNER'
          ? data.storeId ?? variant.storeId
          : user.workStoreId;

      if (!effectiveStoreId || variant.storeId !== effectiveStoreId) {
        throw new Error('La variante no pertenece a la tienda autorizada');
      }

      if (quantity < 0 && variant.stock < Math.abs(quantity)) {
        throw new Error('La cantidad solicitada excede el stock disponible (tienes ' + variant.stock + ', solicitas ' + Math.abs(quantity) + ')');
      }

      const update = await tx.variant.updateMany({
        where: {
          id: variant.id,
          storeId: effectiveStoreId,
          ...(quantity < 0 ? { stock: { gte: Math.abs(quantity) } } : {}),
        },
        data: { stock: { increment: quantity } },
      });

      if (update.count !== 1) {
        throw new Error('El stock cambió durante el ajuste. Inténtalo nuevamente');
      }

      await tx.inventoryLog.create({
        data: {
          variantId: variant.id,
          storeId: effectiveStoreId,
          changeType,
          quantity,
          reason,
          performedById: user.id,
        },
      });
    });

    revalidatePath('/dashboard/inventory');
    revalidatePath('/dashboard/store');
    revalidatePath('/products');

    return { success: true };
  } catch (error) {
    console.error('Error adjusting inventory:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'No se pudo ajustar el inventario',
    };
  }
}

export async function getInventoryLogs(limit = 50) {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) {
    return { success: false, error: 'No tienes permisos para ver el Kardex de inventario' };
  }

  try {
    const isOwner = auth.dbUser.role === 'OWNER';
    const storeIdFilter = isOwner ? {} : { storeId: auth.dbUser.workStoreId! };

    const logs = await prisma.inventoryLog.findMany({
      where: storeIdFilter,
      orderBy: { createdAt: 'desc' },
      take: Math.min(200, Math.max(1, limit)),
      include: {
        variant: {
          include: {
            product: { select: { name: true, imageUrl: true } },
          },
        },
        performedBy: { select: { name: true, email: true } },
        store: { select: { name: true } },
      },
    });

    return {
      success: true,
      logs: logs.map((log) => ({
        id: log.id,
        changeType: log.changeType,
        quantity: log.quantity,
        reason: log.reason,
        createdAt: log.createdAt.toISOString(),
        productName: log.variant.product.name,
        imageUrl: log.variant.product.imageUrl,
        size: log.variant.size,
        sku: log.variant.sku,
        storeName: log.store?.name || 'Tienda Principal',
        performedByName: log.performedBy?.name || log.performedBy?.email || 'Sistema',
      })),
    };
  } catch (error) {
    console.error('Error fetching inventory logs:', error);
    return { success: false, error: 'Error consultando Kardex de inventario' };
  }
}

