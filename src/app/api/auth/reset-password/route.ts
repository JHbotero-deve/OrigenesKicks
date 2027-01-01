import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { createClient } from "@/lib/supabase-server";
import { SESSION_COOKIE_NAME } from "@/lib/staff-session";

const STAFF_ROLES = ["OWNER", "ADMIN", "SELLER", "DELIVERY"];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const password = typeof body?.password === "string" ? body.password : "";
    if (password.length < 8 || password.length > 128) {
      return NextResponse.json({ error: "La contraseña debe tener entre 8 y 128 caracteres." }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    const email = user?.email?.trim().toLowerCase();
    if (userError || !email) {
      return NextResponse.json({ error: "El enlace de recuperación no es válido o ha vencido." }, { status: 401 });
    }

    const dbUser = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true } });
    if (!dbUser || !STAFF_ROLES.includes(dbUser.role)) {
      await supabase.auth.signOut();
      return NextResponse.json({ error: "Esta cuenta no tiene acceso al panel interno." }, { status: 403 });
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      return NextResponse.json({ error: "No se pudo actualizar la contraseña. Solicita un nuevo enlace." }, { status: 400 });
    }

    await supabase.auth.signOut({ scope: "global" });
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE_NAME, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("[reset-password] No se pudo actualizar la contraseña:", error);
    return NextResponse.json({ error: "No se pudo actualizar la contraseña. Solicita un nuevo enlace." }, { status: 500 });
  }
}