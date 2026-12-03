import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import prisma from "@/lib/db";

const STAFF_ROLES = new Set(["OWNER", "ADMIN", "SELLER", "DELIVERY"]);
const GENERIC_MESSAGE = "Si el correo corresponde a una cuenta activa del equipo, enviaremos un enlace de acceso. Revisa tu bandeja de entrada.";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Ingresa un correo electronico valido." }, { status: 400 });
    }
    const user = await prisma.user.findUnique({ where: { email }, select: { role: true } });
    if (user && STAFF_ROLES.has(user.role)) {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
      const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
      if (!url || !key) {
        return NextResponse.json({ error: "El servicio de acceso no esta configurado." }, { status: 503 });
      }
      const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
      const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
      if (error) console.error("No se pudo enviar el enlace de acceso:", error.message);
    }
    return NextResponse.json({ success: true, message: GENERIC_MESSAGE }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Error al solicitar acceso por correo:", error);
    return NextResponse.json({ error: "No se pudo procesar la solicitud de acceso." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
