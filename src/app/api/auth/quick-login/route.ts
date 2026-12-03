import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { createAdminClient } from "@/lib/supabase-admin";

const STAFF_ROLES = new Set(["OWNER", "ADMIN", "SELLER", "DELIVERY"]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawEmail =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!rawEmail || !rawEmail.includes("@")) {
      return NextResponse.json(
        { error: "Ingresa un correo electronico valido." },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { email: rawEmail },
      select: { id: true, email: true, role: true },
    });

    if (!dbUser || !STAFF_ROLES.has(dbUser.role)) {
      return NextResponse.json(
        {
          error:
            "Este correo no esta habilitado para acceso rapido operativo. Inicia sesion con contrasena.",
        },
        { status: 403 }
      );
    }

    const supabaseAdmin = createAdminClient();

    const { data: linkData, error: linkError } =
      await supabaseAdmin.auth.admin.generateLink({
        type: "magiclink",
        email: rawEmail,
      });

    if (linkError || !linkData?.properties?.action_link) {
      return NextResponse.json(
        { error: "No se pudo generar el enlace de acceso rapido." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      actionLink: linkData.properties.action_link,
    });
  } catch (error) {
    console.error("Error en quick-login:", error);
    return NextResponse.json(
      { error: "Error interno del servidor al procesar el acceso rapido." },
      { status: 500 }
    );
  }
}