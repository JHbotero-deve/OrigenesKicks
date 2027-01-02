import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, ROLES_OWNER_ONLY } from "@/lib/auth-guard";

export async function GET() {
  const auth = await requireRole(ROLES_OWNER_ONLY);
  if (!auth.ok) return NextResponse.json({ error: "Acceso denegado." }, { status: auth.reason === "NOT_LOGGED_IN" ? 401 : 403 });

  const [staff, stores] = await Promise.all([
    prisma.user.findMany({
      where: { role: { in: ["OWNER", "ADMIN", "SELLER", "DELIVERY"] } },
      orderBy: { createdAt: "desc" },
      select: { id: true, email: true, name: true, role: true, workStoreId: true, workStore: { select: { id: true, name: true } }, createdAt: true },
    }),
    prisma.store.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return NextResponse.json({ ok: true, staff, stores });
}

export async function POST() {
  const auth = await requireRole(ROLES_OWNER_ONLY);
  if (!auth.ok) return NextResponse.json({ error: "Acceso denegado." }, { status: auth.reason === "NOT_LOGGED_IN" ? 401 : 403 });
  return NextResponse.json({ error: "Endpoint retirado. Usa la gestión interna de personal." }, { status: 410 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireRole(ROLES_OWNER_ONLY);
  if (!auth.ok || !auth.dbUser) return NextResponse.json({ error: "Acceso denegado." }, { status: auth.reason === "NOT_LOGGED_IN" ? 401 : 403 });

  try {
    const id = new URL(req.url).searchParams.get("id")?.trim();
    if (!id) return NextResponse.json({ error: "Falta el identificador del usuario." }, { status: 400 });
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return NextResponse.json({ error: "Usuario no encontrado." }, { status: 404 });
    if (target.id === auth.dbUser.id) return NextResponse.json({ error: "No puedes revocar tu propio acceso." }, { status: 400 });
    await prisma.user.update({ where: { id: target.id }, data: { role: "CLIENT", workStoreId: null } });
    await prisma.adminAccessLog.create({
      data: { userId: auth.dbUser.id, email: auth.dbUser.email, name: auth.dbUser.name, role: auth.dbUser.role, action: "STAFF_ACCESS_REVOKED " + target.email, status: "SUCCESS" },
    }).catch(() => {});
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error revocando acceso:", error);
    return NextResponse.json({ error: "No se pudo revocar el acceso." }, { status: 500 });
  }
}