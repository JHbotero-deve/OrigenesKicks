import { NextResponse } from "next/server";
import { z } from "zod";
import type { Role } from "@prisma/client";
import prisma from "@/lib/db";
import { requireRole } from "@/lib/auth-guard";
import { createAdminClient } from "@/lib/supabase-admin";

const StaffSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
  role: z.enum(["SELLER", "DELIVERY", "ADMIN"]),
  workStoreId: z.string().trim().min(1).max(128),
});

export async function POST(request: Request) {
  const auth = await requireRole(["OWNER", "ADMIN"]);
  if (!auth.ok || !auth.dbUser) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const body = await request.json().catch(() => null);
  const parsed = StaffSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Datos inválidos" }, { status: 400 });

  const { name, email, password, role, workStoreId } = parsed.data;
  const ownerEmail = process.env.APP_OWNER_EMAIL?.trim().toLowerCase();
  if (ownerEmail && email === ownerEmail) {
    return NextResponse.json({ error: "El correo del propietario está reservado y no puede asignarse como otra cuenta." }, { status: 409 });
  }
  if (auth.dbUser.role === "ADMIN" && role === "ADMIN") {
    return NextResponse.json({ error: "Un administrador de tienda solo puede crear vendedores y domiciliarios." }, { status: 403 });
  }
  if (auth.dbUser.role === "ADMIN" && (!auth.dbUser.workStoreId || workStoreId !== auth.dbUser.workStoreId)) {
    return NextResponse.json({ error: "Solo puedes crear personal para tu tienda asignada." }, { status: 403 });
  }

  const store = await prisma.store.findFirst({ where: { id: workStoreId, active: true }, select: { id: true, name: true } });
  if (!store) return NextResponse.json({ error: "La tienda seleccionada no existe o está inactiva." }, { status: 400 });
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true } });
  if (existing && existing.role !== "CLIENT") {
    return NextResponse.json({ error: "Ya existe una cuenta interna con ese correo." }, { status: 409 });
  }

  const supabase = createAdminClient();
  const { data: listed, error: listError } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listError) return NextResponse.json({ error: "No se pudo verificar la cuenta de autenticación." }, { status: 503 });
  const existingAuthUser = listed.users.find((item) => item.email?.toLowerCase() === email);

  let authUserId: string;
  if (existingAuthUser) {
    const { data: updated, error } = await supabase.auth.admin.updateUserById(existingAuthUser.id, { password, email_confirm: true });
    if (error || !updated.user) return NextResponse.json({ error: error?.message || "No se pudo actualizar la cuenta de autenticación." }, { status: 400 });
    authUserId = updated.user.id;
  } else {
    const { data: created, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !created?.user) return NextResponse.json({ error: error?.message || "No se pudo crear la cuenta." }, { status: 400 });
    authUserId = created.user.id;
  }

  try {
    const saved = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: { name, password: "", role, workStoreId },
          select: { id: true, email: true, name: true, role: true, workStoreId: true, createdAt: true },
        })
      : await prisma.user.create({
          data: { id: authUserId, email, name, password: "", role, workStoreId },
          select: { id: true, email: true, name: true, role: true, workStoreId: true, createdAt: true },
        });

    await prisma.adminAccessLog.create({
      data: {
        userId: auth.dbUser.id,
        email: auth.dbUser.email,
        name: auth.dbUser.name,
        role: auth.dbUser.role,
        action: "STAFF_CREATE " + saved.email + " -> " + saved.role,
        status: "SUCCESS",
        ipAddress: request.headers.get("x-real-ip")?.slice(0, 64) ?? null,
        userAgent: request.headers.get("user-agent")?.slice(0, 512) ?? null,
      },
    }).catch(() => {});
    return NextResponse.json({ success: true, user: { ...saved, workStore: { id: store.id, name: store.name } } });
  } catch (error) {
    if (!existingAuthUser) await supabase.auth.admin.deleteUser(authUserId).catch(() => {});
    console.error("Error guardando miembro de equipo:", error);
    return NextResponse.json({ error: "No se pudo completar el registro." }, { status: 500 });
  }
}

export async function GET() {
  const auth = await requireRole(["OWNER", "ADMIN"]);
  if (!auth.ok || !auth.dbUser) return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  const staff = await prisma.user.findMany({
    where: auth.dbUser.role === "OWNER"
      ? { role: { in: ["SELLER", "DELIVERY", "ADMIN", "OWNER"] } }
      : { role: { in: ["SELLER", "DELIVERY"] }, workStoreId: auth.dbUser.workStoreId ?? "__NO_STORE__" },
    select: { id: true, name: true, email: true, role: true, workStoreId: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(staff);
}

const UpdateRoleSchema = z.object({
  userId: z.string().trim().min(1).max(128),
  role: z.enum(["SELLER", "DELIVERY", "ADMIN"]),
});

export async function PATCH(request: Request) {
  const auth = await requireRole(["OWNER", "ADMIN"]);
  if (!auth.ok || !auth.dbUser) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const body = await request.json().catch(() => null);
  const parsed = UpdateRoleSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Datos inválidos" }, { status: 400 });

  const { userId, role } = parsed.data;
  const isOwner = auth.dbUser.role === "OWNER";
  if (!isOwner && role === "ADMIN") {
    return NextResponse.json({ error: "Solo el propietario puede asignar el rol de administrador." }, { status: 403 });
  }
  const editableRoles: Role[] = isOwner ? ["ADMIN", "SELLER", "DELIVERY"] : ["SELLER", "DELIVERY"];
  const storeId = auth.dbUser.workStoreId;
  if (!isOwner && !storeId) return NextResponse.json({ error: "Tu cuenta no tiene una tienda asignada." }, { status: 403 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const target = await tx.user.findFirst({
        where: { id: userId, role: { in: editableRoles }, ...(isOwner ? {} : { workStoreId: storeId }) },
        select: { id: true, email: true, role: true, name: true },
      });
      if (!target) return { kind: "NOT_FOUND" as const };
      if (target.role === role) return { kind: "UNCHANGED" as const };
      const updated = await tx.user.updateMany({
        where: { id: target.id, role: target.role, ...(isOwner ? {} : { workStoreId: storeId }) },
        data: { role },
      });
      if (updated.count !== 1) return { kind: "CONFLICT" as const };
      await tx.adminAccessLog.create({
        data: {
          userId: auth.dbUser.id,
          email: auth.dbUser.email,
          name: auth.dbUser.name,
          role: auth.dbUser.role,
          action: "ROLE_CHANGE " + target.email + ": " + target.role + " -> " + role,
          status: "SUCCESS",
          ipAddress: request.headers.get("x-real-ip")?.slice(0, 64) ?? null,
          userAgent: request.headers.get("user-agent")?.slice(0, 512) ?? null,
        },
      });
      return { kind: "UPDATED" as const, name: target.name, role };
    });
    if (result.kind === "NOT_FOUND") return NextResponse.json({ error: "El usuario no existe o no tienes permiso para cambiar su rol." }, { status: 404 });
    if (result.kind === "CONFLICT") return NextResponse.json({ error: "El rol cambió mientras procesábamos la solicitud. Recarga e inténtalo de nuevo." }, { status: 409 });
    return NextResponse.json({ success: true, changed: result.kind === "UPDATED", ...(result.kind === "UPDATED" ? { name: result.name, role: result.role } : {}) });
  } catch (error) {
    console.error("No se pudo actualizar el rol del usuario:", error);
    return NextResponse.json({ error: "No se pudo actualizar el rol. Inténtalo de nuevo." }, { status: 500 });
  }
}