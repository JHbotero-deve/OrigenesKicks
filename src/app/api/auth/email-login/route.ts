import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { createAdminClient } from "@/lib/supabase-admin";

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
    let isStaff = isConfiguredOwner;

    if (!isConfiguredOwner) {
      try {
        const user = await prisma.user.findUnique({
          where: { email },
          select: { role: true },
        });
        isStaff = Boolean(user && STAFF_ROLES.includes(user.role));
      } catch (error) {
        console.error("[email-login] Error consultando personal en BD:", error);
      }
    }

    if (!isStaff) {
      return NextResponse.json({
        ok: true,
        message: "Si el correo está habilitado, recibirás un enlace de acceso.",
      });
    }

    const supabaseAdmin = createAdminClient();
    const redirectTo = new URL("/auth/callback", req.url).toString();

    const { data, error } = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email,
      options: {
        redirectTo,
      },
    });

    if (error || !data?.properties?.action_link) {
      console.error("[email-login] Error generando enlace con admin:", error?.message);
      return NextResponse.json(
        { error: "No se pudo generar el enlace de acceso. Intenta de nuevo." },
        { status: 502 },
      );
    }

    const actionLink = data.properties.action_link;
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const from = process.env.MAIL_FROM?.trim();

    if (apiKey && from) {
      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          from,
          to: [email],
          subject: "Orígenes Kicks · Tu enlace de acceso seguro",
          html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;background:#070d1a;color:#ffffff;border-radius:12px;"><h2>Orígenes Kicks</h2><p>Haz clic en el siguiente botón para iniciar sesión en tu panel de administración:</p><a href="${actionLink}" style="display:inline-block;padding:12px 24px;background:#b6f23a;color:#070d1a;font-weight:bold;text-decoration:none;border-radius:8px;margin-top:16px;">Iniciar Sesión</a><p style="margin-top:24px;font-size:12px;color:#94a3b8;">Si no solicitaste este enlace, puedes ignorar este correo.</p></div>`,
        }),
        cache: "no-store",
      });

      if (!emailRes.ok) {
        const detail = await emailRes.text();
        console.error("[email-login] Error enviando con Resend:", emailRes.status, detail);
      }
    } else {
      console.warn("[email-login] RESEND_API_KEY o MAIL_FROM no configurados.");
    }

    const response = NextResponse.json({
      ok: true,
      message: "Enlace enviado. Revisa tu bandeja de entrada o spam.",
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