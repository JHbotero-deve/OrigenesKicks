import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, ROLES_OWNER_ONLY } from "@/lib/auth-guard";
import { hashPassword } from "@/lib/staff-session";
import type { Role } from "@prisma/client";

const ALLOWED_STAFF_ROLES: Role[] = ["OWNER", "ADMIN", "SELLER", "DELIVERY"];

export async function GET() {
  const auth = await requireRole(ROLES_OWNER_ONLY);
  if (!auth.ok) {
    return NextResponse.json({ error: "Acceso denegado." }, { status: auth.reason === "NOT_LOGGED_IN" ? 401 : 403 });
  }

  const [staff, stores] = await Promise.all([
    prisma.user.findMany({
      where: { role: { in: ["OWNER", "ADMIN", "SELLER", "DELIVERY"] } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        workStoreId: true,
        workStore: { select: { id: true, name: true } },
        createdAt: true,
      },
    }),
    prisma.store.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return NextResponse.json({ ok: true, staff, stores });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(ROLES_OWNER_ONLY);
  if (!auth.ok || !auth.dbUser) {
    return NextResponse.json({ error: "Acceso denegado." }, { status: auth.reason === "NOT_LOGGED_IN" ? 401 : 403 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 100) : "";
    const password = typeof body?.password === "string" ? body.password.trim() : "";
    const role = typeof body?.role === "string" ? (body.role.trim().toUpperCase() as Role) : null;
    const workStoreId = typeof body?.workStoreId === "string" && body.workStoreId.trim() ? body.workStoreId.trim() : null;

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: "Ingresa un correo electrónico válido." }, { status: 400 });
    }
    if (!role || !ALLOWED_STAFF_ROLES.includes(role)) {
      return NextResponse.json({ error: "Selecciona un rol válido (Dueño, Administrador, Cajero o Domiciliario)." }, { status: 400 });
    }
    if (!workStoreId) {
      return NextResponse.json({ error: "Selecciona una tienda activa para el personal." }, { status: 400 });
    }

    const storeExists = await prisma.store.findFirst({ where: { id: workStoreId, active: true }, select: { id: true } });
    if (!storeExists) {
      return NextResponse.json({ error: "La tienda seleccionada no existe o está inactiva." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (!existing && password.length < 4) {
      return NextResponse.json({ error: "Asigna una contraseña inicial de al menos 4 caracteres." }, { status: 400 });
    }

    const hashed = password.length >= 4 ? hashPassword(password) : undefined;

    const saved = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            name: name || existing.name || email.split("@")[0].slice(0, 100),
            role,
            workStoreId,
            ...(hashed ? { password: hashed } : {}),
          },
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            workStoreId: true,
            workStore: { select: { id: true, name: true } },
            createdAt: true,
          },
        })
      : await prisma.user.create({
          data: {
            email,
            password: hashed!,
            name: name || email.split("@")[0].slice(0, 100),
            role,
            workStoreId,
          },
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            workStoreId: true,
            workStore: { select: { id: true, name: true } },
            createdAt: true,
          },
        });

    await prisma.adminAccessLog.create({
      data: {
        userId: auth.dbUser.id,
        email: auth.dbUser.email,
        name: auth.dbUser.name,
        role: auth.dbUser.role,
        action: `STAFF_UPSERT ${saved.email} -> ${saved.role}`,
        status: "SUCCESS",
      },
    }).catch(() => {});

    return NextResponse.json({ ok: true, user: saved });
  } catch (err) {
    console.error("Error guardando miembro de equipo:", err);
    return NextResponse.json({ error: "No se pudo guardar el registro." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireRole(ROLES_OWNER_ONLY);
  if (!auth.ok || !auth.dbUser) {
    return NextResponse.json({ error: "Acceso denegado." }, { status: auth.reason === "NOT_LOGGED_IN" ? 401 : 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Falta el identificador del usuario." }, { status: 400 });
    }

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: "Usuario no encontrado." }, { status: 404 });
    }
    if (target.id === auth.dbUser.id) {
      return NextResponse.json({ error: "No puedes revocar tu propio acceso." }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: target.id },
      data: { role: "CLIENT", workStoreId: null },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Error revocando acceso:", err);
    return NextResponse.json({ error: "No se pudo revocar el acceso." }, { status: 500 });
  }
}