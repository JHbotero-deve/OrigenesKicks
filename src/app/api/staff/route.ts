import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Role } from '@prisma/client';
import prisma from '@/lib/db';
import { requireRole } from '@/lib/auth-guard';
import { createAdminClient } from '@/lib/supabase-admin';

const StaffSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
  role: z.enum(['SELLER', 'DELIVERY', 'ADMIN']),
  workStoreId: z.string().trim().min(1).max(128),
});

/**
 * Crear una cuenta de trabajador o administrador.
 *
 * Restringido a OWNER y ADMIN. Un ADMIN puede crear SELLER/DELIVERY,
 * pero el rol OWNER nunca se puede asignar por esta vía (solo se crea
 * manualmente en la base de datos por quien administra el proyecto).
 */
export async function POST(request: Request) {
  const { ok, dbUser } = await requireRole(['OWNER', 'ADMIN']);
  if (!ok || !dbUser) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = StaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }, { status: 400 });
  }

  const { name, email, password, role, workStoreId } = parsed.data;

  if (dbUser.role === 'ADMIN' && role === 'ADMIN') {
    return NextResponse.json({ error: 'Un ADMIN no puede crear otro ADMIN.' }, { status: 403 });
  }
  if (dbUser.role === 'ADMIN' && (!dbUser.workStoreId || workStoreId !== dbUser.workStoreId)) {
    return NextResponse.json({ error: 'Solo puedes crear personal para tu tienda asignada.' }, { status: 403 });
  }
  const store = await prisma.store.findFirst({ where: { id: workStoreId, active: true }, select: { id: true } });
  if (!store) return NextResponse.json({ error: 'La tienda seleccionada no existe o está inactiva.' }, { status: 400 });

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: 'Ya existe una cuenta con ese correo' }, { status: 409 });
  }

  const supabase = createAdminClient();
  const { data: created, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (authError || !created?.user) {
    return NextResponse.json({ error: authError?.message || 'No se pudo crear la cuenta' }, { status: 400 });
  }

  try {
    await prisma.user.create({
      data: { id: created.user.id, email, name, password: '', role, workStoreId },
    });
  } catch {
    await supabase.auth.admin.deleteUser(created.user.id).catch(() => {});
    return NextResponse.json({ error: 'No se pudo completar el registro' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

/**
 * Lista el personal existente (para la pantalla de gestión de usuarios).
 */
export async function GET() {
  const auth = await requireRole(['OWNER', 'ADMIN']);
  if (!auth.ok || !auth.dbUser) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  }

  const staff = await prisma.user.findMany({
    where: auth.dbUser.role === 'OWNER'
      ? { role: { in: ['SELLER', 'DELIVERY', 'ADMIN', 'OWNER'] } }
      : { role: { in: ['SELLER', 'DELIVERY', 'ADMIN'] }, workStoreId: auth.dbUser.workStoreId ?? '__NO_STORE__' },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(staff);
}

const UpdateRoleSchema = z.object({
  userId: z.string().trim().min(1).max(128),
  role: z.enum(['SELLER', 'DELIVERY', 'ADMIN']),
});

export async function PATCH(request: Request) {
  const auth = await requireRole(['OWNER', 'ADMIN']);
  if (!auth.ok || !auth.dbUser) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = UpdateRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Datos inválidos' },
      { status: 400 },
    );
  }

  const { userId, role } = parsed.data;
  const isOwner = auth.dbUser.role === 'OWNER';
  const editableRoles: Role[] = isOwner
    ? ['ADMIN', 'SELLER', 'DELIVERY']
    : ['SELLER', 'DELIVERY'];
  const storeId = auth.dbUser.workStoreId;

  if (!isOwner && !storeId) {
    return NextResponse.json(
      { error: 'Tu cuenta no tiene una tienda asignada para gestionar personal.' },
      { status: 403 },
    );
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const target = await tx.user.findFirst({
        where: {
          id: userId,
          role: { in: editableRoles },
          ...(isOwner ? {} : { workStoreId: storeId }),
        },
        select: { id: true, email: true, role: true, name: true },
      });

      if (!target) return { kind: 'NOT_FOUND' as const };
      if (target.role === role) return { kind: 'UNCHANGED' as const };

      const updated = await tx.user.updateMany({
        where: {
          id: target.id,
          role: target.role,
          ...(isOwner ? {} : { workStoreId: storeId }),
        },
        data: { role },
      });

      if (updated.count !== 1) return { kind: 'CONFLICT' as const };

      const ipAddress = request.headers.get('x-real-ip')?.slice(0, 64) ?? null;
      const userAgent = request.headers.get('user-agent')?.slice(0, 512) ?? null;

      await tx.adminAccessLog.create({
        data: {
          userId: auth.dbUser.id,
          email: auth.dbUser.email,
          name: auth.dbUser.name,
          role: auth.dbUser.role,
          action: `ROLE_CHANGE ${target.email}: ${target.role} -> ${role}`,
          status: 'SUCCESS',
          ipAddress,
          userAgent,
        },
      });

      return { kind: 'UPDATED' as const, name: target.name, role };
    });

    if (result.kind === 'NOT_FOUND') {
      return NextResponse.json(
        { error: 'El usuario no existe o no tienes permiso para cambiar su rol.' },
        { status: 404 },
      );
    }
    if (result.kind === 'CONFLICT') {
      return NextResponse.json(
        { error: 'El rol cambió mientras procesábamos la solicitud. Recarga e inténtalo de nuevo.' },
        { status: 409 },
      );
    }

    return NextResponse.json({
      success: true,
      changed: result.kind === 'UPDATED',
      ...(result.kind === 'UPDATED' ? { name: result.name, role: result.role } : {}),
    });
  } catch (error) {
    console.error('No se pudo actualizar el rol del usuario:', error);
    return NextResponse.json(
      { error: 'No se pudo actualizar el rol. Inténtalo de nuevo.' },
      { status: 500 },
    );
  }
}
