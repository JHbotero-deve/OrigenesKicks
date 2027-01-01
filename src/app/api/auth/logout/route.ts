import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { SESSION_COOKIE_NAME } from "@/lib/staff-session";

export async function POST() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" }).catch((error) => {
    console.error("[logout] No se pudo cerrar la sesión:", error);
  });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}