"use server";

import { DEFAULT_BRAND_NAME } from "@/lib/brand";

type OrderEmailItem = { name: string; size: string; color?: string; quantity: number; price?: number };

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char] || char);
}

async function sendEmail(to: string, subject: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.MAIL_FROM?.trim() || `${DEFAULT_BRAND_NAME} <onboarding@resend.dev>`;

  if (!apiKey || !from) {
    console.warn("[MAIL] RESEND_API_KEY o MAIL_FROM no configurados.");
    return { success: false, error: "EMAIL_NOT_CONFIGURED" };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
      cache: "no-store",
    });

    if (!response.ok) {
      console.error("[MAIL] Resend:", response.status);
      return { success: false, error: "EMAIL_SEND_FAILED" };
    }

    return { success: true };
  } catch (error) {
    console.error("[MAIL] Error de conexión con Resend:", error);
    return { success: false, error: "EMAIL_SEND_FAILED" };
  }
}

export async function sendOrderEmail(to: string, orderId: string, total: number, items: OrderEmailItem[]) {
  const itemsHtml = items.map((item) => `<li>${escapeHtml(item.name)} · Talla ${escapeHtml(item.size)} · Cant. ${item.quantity}</li>`).join("");
  return sendEmail(
    to,
    `${DEFAULT_BRAND_NAME} · Pedido #${orderId.slice(0, 8)}`,
    `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto"><h1>${DEFAULT_BRAND_NAME}</h1><p>Tu reserva fue registrada correctamente.</p><p><strong>Pedido:</strong> #${orderId.slice(0, 8)}</p><ul>${itemsHtml}</ul><p><strong>Total:</strong> $${total.toLocaleString("es-CO")}</p><p>Tienes 24 horas para confirmar el pago.</p></div>`,
  );
}

export async function sendInvoiceEmail(to: string, invoiceNumber: string, pdfUrl: string) {
  return sendEmail(
    to,
    `${DEFAULT_BRAND_NAME} · Factura ${invoiceNumber}`,
    `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto"><h1>Factura ${escapeHtml(invoiceNumber)}</h1><p>Tu factura está disponible.</p><p><a href="${encodeURI(pdfUrl)}">Ver factura</a></p></div>`,
  );
}
