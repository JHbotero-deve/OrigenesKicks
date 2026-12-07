import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("[logout] No se pudo cerrar la sesión de Supabase:", error.message);
      return NextResponse.json({ error: "No se pudo cerrar la sesión." }, { status: 502 });
    }
  } catch (error) {
    console.error("[logout] Error:", error);
    return NextResponse.json({ error: "No se pudo cerrar la sesión." }, { status: 500 });
  }

  response.cookies.set("ok_staff_session", "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
