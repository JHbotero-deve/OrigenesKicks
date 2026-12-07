import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { createClient } from "@/lib/supabase-server";

const STAFF_ROLES = ["OWNER", "ADMIN", "SELLER", "DELIVERY"];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: "Ingresa un correo electrónico válido." }, { status: 400 });
    }

    const configuredOwnerEmail = process.env.APP_OWNER_EMAIL?.trim().toLowerCase();
    const isConfiguredOwner = Boolean(configuredOwnerEmail && email === configuredOwnerEmail);
    let isStaff = false;

    try {
      const user = await prisma.user.findUnique({
        where: { email },
        select: { role: true },
      });
      isStaff = Boolean(user && STAFF_ROLES.includes(user.role));
    } catch (error) {
      console.error("[email-login] No se pudo verificar el personal:", error);
      return NextResponse.json(
        { error: "No se pudo validar el acceso en este momento. Intenta de nuevo." },
        { status: 503 },
      );
    }

    if (!isConfiguredOwner && !isStaff) {
      return NextResponse.json({
        ok: true,
        message: "Si el correo está habilitado, recibirás un enlace de acceso.",
      });
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: new URL("/auth/callback", req.url).toString(),
        shouldCreateUser: true,
      },
    });

    if (error) {
      console.error("[email-login] Supabase no pudo enviar el enlace:", error.message);
      return NextResponse.json(
        { error: "No se pudo enviar el enlace de acceso. Intenta de nuevo." },
        { status: 502 },
      );
    }

    const response = NextResponse.json({
      ok: true,
      message: "Si el correo está habilitado, recibirás un enlace de acceso.",
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("[email-login] Error:", error);
    return NextResponse.json(
      { error: "No se pudo iniciar el proceso de acceso." },
      { status: 500 },
    );
  }
}
