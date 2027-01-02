import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { createClient, createAdminClient } from "@/lib/supabase-server";
import { verifyPassword, SESSION_COOKIE_NAME } from "@/lib/staff-session";

const STAFF_ROLES = ["OWNER", "ADMIN", "SELLER", "DELIVERY"];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !/^\S+@\S+\.\S+$/.test(email) || !password || password.length > 128) {
      return NextResponse.json({ error: "Correo o contraseña incorrectos." }, { status: 400 });
    }

    let dbUser = await prisma.user.findUnique({ where: { email } });
    const ownerEmail = process.env.APP_OWNER_EMAIL?.trim().toLowerCase();
    const isConfiguredOwner = Boolean(ownerEmail && email === ownerEmail);
    if (!dbUser || (!STAFF_ROLES.includes(dbUser.role) && !isConfiguredOwner)) {
      return NextResponse.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
    }

    const supabase = await createClient();
    let authResult = await supabase.auth.signInWithPassword({ email, password });

    // Migra credenciales antiguas solo ante credenciales rechazadas y si el hash existente coincide.
    if (authResult.error?.status === 400 && dbUser.password && verifyPassword(password, dbUser.password)) {
      const admin = createAdminClient();
      const { data: listed, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (listError) throw listError;

      const existingAuthUser = listed.users.find((item) => item.email?.toLowerCase() === email);
      if (existingAuthUser) {
        const { error } = await admin.auth.admin.updateUserById(existingAuthUser.id, { password, email_confirm: true });
        if (error) throw error;
      } else {
        const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
        if (error) throw error;
      }
      authResult = await supabase.auth.signInWithPassword({ email, password });
    }

    if (authResult.error || !authResult.data.user) {
      return NextResponse.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
    }

    if (dbUser.password) {
      dbUser = await prisma.user.update({ where: { id: dbUser.id }, data: { password: "" } });
    }
    if (isConfiguredOwner && dbUser.role !== "OWNER") {
      dbUser = await prisma.user.update({ where: { id: dbUser.id }, data: { role: "OWNER" } });
    }
    if (!STAFF_ROLES.includes(dbUser.role)) {
      await supabase.auth.signOut();
      return NextResponse.json({ error: "Esta cuenta no tiene acceso al panel interno." }, { status: 403 });
    }

    await prisma.adminAccessLog.create({
      data: { userId: dbUser.id, email: dbUser.email, name: dbUser.name, role: dbUser.role, action: "STAFF_LOGIN_SUCCESS", status: "SUCCESS" },
    }).catch(() => {});

    const response = NextResponse.json({ ok: true, role: dbUser.role, redirectTo: dbUser.role === "SELLER" ? "/dashboard/store" : "/dashboard" });
    response.cookies.set(SESSION_COOKIE_NAME, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("[login] Error iniciando sesión:", error);
    return NextResponse.json({ error: "No se pudo validar el acceso. Intenta de nuevo." }, { status: 500 });
  }
}