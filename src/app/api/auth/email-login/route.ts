import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { STAFF_SESSION_COOKIE, signStaffSession } from "@/lib/staff-session";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: "Ingresa un correo electrónico válido." }, { status: 400 });
    }

    const configuredOwnerEmail = process.env.APP_OWNER_EMAIL?.trim().toLowerCase();
    const isConfiguredOwner = Boolean(configuredOwnerEmail && email === configuredOwnerEmail);

    let user: { id: string; email: string; name: string | null; role: string } | null = null;

    try {
      const dbUser = await prisma.user.findUnique({ where: { email } });
      if (isConfiguredOwner) {
        if (!dbUser) {
          user = await prisma.user.create({
            data: {
              email,
              password: "",
              name: email.split("@")[0].slice(0, 100),
              role: "OWNER",
            },
          });
        } else if (dbUser.role !== "OWNER") {
          user = await prisma.user.update({
            where: { id: dbUser.id },
            data: { role: "OWNER" },
          });
        } else {
          user = dbUser;
        }
      } else {
        user = dbUser;
      }
    } catch (dbErr) {
      console.error("[email-login] Error Prisma:", dbErr);
      if (isConfiguredOwner) {
        user = {
          id: "owner-fallback",
          email,
          name: email.split("@")[0].slice(0, 100),
          role: "OWNER",
        };
      } else {
        return NextResponse.json(
          { error: "Base de datos no disponible temporalmente. Intenta en unos segundos." },
          { status: 503 },
        );
      }
    }

    if (!user || user.role === "CLIENT") {
      return NextResponse.json(
        { error: "Este correo no está registrado en administración." },
        { status: 403 },
      );
    }

    await prisma.adminAccessLog.create({
      data: {
        userId: user.id === "owner-fallback" ? null : user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        action: "EMAIL_LOGIN",
        status: "SUCCESS",
        ipAddress: req.headers.get("x-forwarded-for") || null,
        userAgent: req.headers.get("user-agent") || null,
      },
    }).catch(() => {});

    const token = signStaffSession({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const response = NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });

    response.cookies.set(STAFF_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Error desconocido";
    console.error("Error en email-login:", err);
    return NextResponse.json(
      { error: `No se pudo iniciar sesión (${detail}).` },
      { status: 500 },
    );
  }
}
