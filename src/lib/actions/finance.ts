"use server";

import prisma from '@/lib/db';
import { requireRole, ROLES_APPROVE_ORDERS, ROLES_OWNER_ONLY } from '@/lib/auth-guard';
import { startOfBogotaDay, startOfNextBogotaDay } from '@/lib/date';

const EMPTY_FINANCIAL_REPORT = {
  closings: [] as Array<{
    id: string;
    storeId: string | null;
    date: Date;
    totalSales: unknown;
    cashAmount: unknown;
    transferAmount: unknown;
    observations: string | null;
    totalOrders: number;
    pendingOrders: number;
    store: { name: string } | null;
    closedBy: { name: string | null; email: string } | null;
  }>,
  summary: { totalRevenue: 0, totalCash: 0, totalTransfers: 0, totalOrders: 0, totalDiff: 0 },
};

export async function calculateDailyTotals(storeId?: string) {
  const auth = await requireRole(ROLES_APPROVE_ORDERS);
  if (!auth.ok) {
    return { totalSales: 0, totalOrders: 0 };
  }

  const user = auth.dbUser;
  if (user.role !== 'OWNER' && (!user.workStoreId || (storeId && storeId !== user.workStoreId))) {
    return { totalSales: 0, totalOrders: 0 };
  }
  const effectiveStoreId = user.role === 'OWNER' ? storeId : user.workStoreId;
  const today = startOfBogotaDay();
  const tomorrow = startOfNextBogotaDay();

  try {
    const orders = await prisma.pedido.aggregate({
      where: {
        ...(effectiveStoreId ? { storeId: effectiveStoreId } : {}),
        status: { in: ['CONFIRMADO', 'PROCESANDO', 'DESPACHADO', 'ENTREGADO'] },
        createdAt: { gte: today, lt: tomorrow },
      },
      _sum: { totalAmount: true },
      _count: { id: true },
    });

    return {
      totalSales: Number(orders._sum.totalAmount || 0),
      totalOrders: orders._count.id || 0,
    };
  } catch (err) {
    console.error('[calculateDailyTotals] Prisma error:', err);
    return { totalSales: 0, totalOrders: 0 };
  }
}

export async function performDailyClosing(data: {
  storeId: string;
  cashAmount: number;
  transferAmount: number;
  observations?: string;
}) {
  const auth = await requireRole(ROLES_APPROVE_ORDERS);

  if (!auth.ok) {
    return { success: false, error: 'No tienes permisos para realizar el cierre' };
  }

  const cashAmount = Number(data.cashAmount);
  const transferAmount = Number(data.transferAmount);

  if (
    !data.storeId ||
    !Number.isFinite(cashAmount) ||
    cashAmount < 0 ||
    !Number.isFinite(transferAmount) ||
    transferAmount < 0
  ) {
    return { success: false, error: 'Los valores del cierre no son válidos' };
  }

  const user = auth.dbUser;
  if (user.role !== 'OWNER' && user.role !== 'ADMIN') {
    return { success: false, error: 'No tienes permisos para cerrar caja' };
  }

  if (user.role !== 'OWNER' && data.storeId !== user.workStoreId) {
    return { success: false, error: 'No tienes acceso a esta tienda' };
  }

  const today = startOfBogotaDay();
  const tomorrow = startOfNextBogotaDay();

  try {
    const result = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${data.storeId}), hashtext(${today.toISOString()}))`;

      const dailyOrders = await tx.pedido.groupBy({
        by: ['status'],
        where: {
          storeId: data.storeId,
          createdAt: { gte: today, lt: tomorrow },
        },
        _sum: { totalAmount: true },
        _count: { _all: true },
      });
      const confirmedStatuses = ['CONFIRMADO', 'PROCESANDO', 'DESPACHADO', 'ENTREGADO'];
      const totalSales = dailyOrders
        .filter((order) => confirmedStatuses.includes(order.status))
        .reduce((sum, order) => sum + Number(order._sum.totalAmount ?? 0), 0);
      const totalOrders = dailyOrders
        .filter((order) => confirmedStatuses.includes(order.status))
        .reduce((sum, order) => sum + order._count._all, 0);
      const pendingOrders = dailyOrders.find((order) => order.status === 'RECIBIDO')?._count._all ?? 0;

      const closingData = {
        closedById: user.id,
        totalSales,
        totalOrders,
        pendingOrders,
        cashAmount,
        transferAmount,
        observations: data.observations?.trim() || null,
      };

      const existing = await tx.dailyClosing.findFirst({
        where: {
          storeId: data.storeId,
          date: { gte: today, lt: tomorrow },
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true },
      });

      const closing = existing
        ? await tx.dailyClosing.update({ where: { id: existing.id }, data: closingData })
        : await tx.dailyClosing.create({ data: { storeId: data.storeId, ...closingData } });

      return { closing, totalSales };
    });

    return {
      success: true,
      closing: {
        id: result.closing.id,
        storeId: result.closing.storeId,
        date: result.closing.date,
        totalSales: Number(result.closing.totalSales),
        totalOrders: result.closing.totalOrders,
        pendingOrders: result.closing.pendingOrders,
        cashAmount: Number(result.closing.cashAmount),
        transferAmount: Number(result.closing.transferAmount),
        difference: cashAmount + transferAmount - result.totalSales,
      },
      difference: cashAmount + transferAmount - result.totalSales,
    };
  } catch (err) {
    console.error('[performDailyClosing] Prisma error:', err);
    return { success: false, error: 'No se pudo guardar el cierre de caja' };
  }
}

export async function getFinancialReport(startDate: Date, endDate: Date, storeId?: string) {
  const auth = await requireRole(ROLES_OWNER_ONLY);

  if (!auth.ok) {
    return EMPTY_FINANCIAL_REPORT;
  }

  if (
    !(startDate instanceof Date) ||
    !(endDate instanceof Date) ||
    !Number.isFinite(startDate.getTime()) ||
    !Number.isFinite(endDate.getTime()) ||
    startDate >= endDate
  ) {
    return EMPTY_FINANCIAL_REPORT;
  }

  try {
    const storedClosings = await prisma.dailyClosing.findMany({
      where: {
        date: { gte: startDate, lt: endDate },
        ...(storeId ? { storeId } : {}),
      },
      include: {
        store: { select: { name: true } },
        closedBy: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const latestClosingByStoreAndDay = new Map<string, (typeof storedClosings)[number]>();
    const bogotaDay = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });

    for (const closing of storedClosings) {
      const key = `${closing.storeId ?? ''}:${bogotaDay.format(closing.date)}`;
      if (!latestClosingByStoreAndDay.has(key)) {
        latestClosingByStoreAndDay.set(key, closing);
      }
    }

    const closings = [...latestClosingByStoreAndDay.values()].sort(
      (a, b) => a.date.getTime() - b.date.getTime(),
    );
    const totalRevenue = closings.reduce((sum, c) => sum + Number(c.totalSales), 0);
    const totalCash = closings.reduce((sum, c) => sum + Number(c.cashAmount), 0);
    const totalTransfers = closings.reduce((sum, c) => sum + Number(c.transferAmount), 0);
    const totalOrders = closings.reduce((sum, c) => sum + c.totalOrders, 0);
    const totalDiff = closings.reduce(
      (sum, c) => sum + Number(c.cashAmount) + Number(c.transferAmount) - Number(c.totalSales),
      0,
    );

    return {
      closings,
      summary: { totalRevenue, totalCash, totalTransfers, totalOrders, totalDiff },
    };
  } catch (err) {
    console.error('[getFinancialReport] Prisma error:', err);
    return EMPTY_FINANCIAL_REPORT;
  }
}

export async function getInventoryLossReport(startDate: Date, endDate: Date, storeId?: string) {
  const auth = await requireRole(ROLES_OWNER_ONLY);

  if (!auth.ok) {
    return { details: [], summary: { totalUnitsMoved: 0 } };
  }

  try {
    const logs = await prisma.inventoryLog.findMany({
      where: {
        createdAt: { gte: startDate, lt: endDate },
        changeType: 'ADJUSTMENT',
        quantity: { lt: 0 },
        ...(storeId ? { storeId } : {}),
      },
      include: { variant: { include: { product: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const report = logs.map((log) => ({
      date: log.createdAt,
      product: log.variant.product.name,
      quantity: Math.abs(log.quantity),
      reason: log.reason,
      type: log.changeType,
    }));

    return {
      details: report,
      summary: {
        totalUnitsMoved: report.reduce((sum, item) => sum + item.quantity, 0),
      },
    };
  } catch (err) {
    console.error('[getInventoryLossReport] Prisma error:', err);
    return { details: [], summary: { totalUnitsMoved: 0 } };
  }
}
