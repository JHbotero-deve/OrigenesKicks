import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import {
  hashPassword,
  SESSION_COOKIE_NAME,
  signStaffToken,
  verifyPassword,
} from "@/lib/staff-session";

const STAFF_ROLES = ["OWNER", "ADMIN", "SELLER", "DELIVERY"];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: "Ingresa un correo electrónico válido." }, { status: 400 });
    }
    if (!password || password.length < 4) {
      return NextResponse.json({ error: "Ingresa tu contraseña (mínimo 4 caracteres)." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user || !STAFF_ROLES.includes(user.role)) {
      return NextResponse.json(
        { error: "Correo o contraseña incorrectos, o usuario sin acceso al panel." },
        { status: 401 },
      );
    }

    // Si es un miembro nuevo registrado sin contraseña inicial, activa su contraseña en el primer ingreso
    if (!user.password) {
      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashPassword(password) },
      });
    } else if (!verifyPassword(password, user.password)) {
      return NextResponse.json(
        { error: "Correo o contraseña incorrectos." },
        { status: 401 },
      );
    }

    const token = signStaffToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    await prisma.adminAccessLog.create({
      data: {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        action: "STAFF_LOGIN_SUCCESS",
        status: "SUCCESS",
      },
    }).catch(() => {});

    const response = NextResponse.json({
      ok: true,
      role: user.role,
      redirectTo: user.role === "SELLER" ? "/dashboard/store" : "/dashboard",
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("[login] Error iniciando sesión:", error);
    return NextResponse.json(
      { error: "No se pudo validar el inicio de sesión en la base de datos." },
      { status: 500 },
    );
  }
}