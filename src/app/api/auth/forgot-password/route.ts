import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { createClient } from "@/lib/supabase-server";

const STAFF_ROLES = ["OWNER", "ADMIN", "SELLER", "DELIVERY"];
const MESSAGE = "Si el correo corresponde a una cuenta activa del equipo, recibirás un enlace para restablecer tu contraseña.";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: "Ingresa un correo electrónico válido." }, { status: 400 });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (!appUrl) throw new Error("Falta configurar NEXT_PUBLIC_APP_URL.");
    const redirectTo = new URL("/auth/callback?next=/reset-password", appUrl).toString();
    const supabase = await createClient();
    const user = await prisma.user.findUnique({ where: { email }, select: { role: true } });
    const ownerEmail = process.env.APP_OWNER_EMAIL?.trim().toLowerCase();
    const isAllowed = Boolean(user && (STAFF_ROLES.includes(user.role) || email === ownerEmail));

    if (isAllowed) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) console.error("[forgot-password] Supabase no pudo enviar el enlace:", error.message);
    }

    const response = NextResponse.json({ ok: true, message: MESSAGE });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("[forgot-password] No se pudo procesar la solicitud:", error);
    return NextResponse.json({ error: "No se pudo procesar la solicitud. Intenta más tarde." }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
}