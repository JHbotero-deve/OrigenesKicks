import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth-guard";

export async function GET() {
  try {
    const { authUser, dbUser } = await getSessionUser();

    if (!authUser) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    if (!dbUser) {
      return NextResponse.json({ error: "Usuario no encontrado en la base de datos" }, { status: 404 });
    }

    return NextResponse.json({
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role,
    });
  } catch (err) {
    console.error("[GET /api/user] Error:", err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
