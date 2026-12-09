export function generateWhatsAppLink(phone: string, message: string) {
  const cleanedPhone = phone.replace(/\D/g, "");
  if (!cleanedPhone) return "#";
  const normalizedPhone = cleanedPhone.startsWith("57") ? cleanedPhone : `57${cleanedPhone}`;
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${normalizedPhone}?text=${encodedMessage}`;
}

export function buildOrderWhatsAppMessage(params: {
  trackingCode: string;
  customerName: string;
  customerPhone?: string;
  items: { name: string; size?: string | null; color?: string | null; quantity: number; price: number }[];
  totalAmount: number;
  paymentMethod: string;
  shippingAddress?: { address: string; city: string; phone: string };
  storePhone?: string;
}) {
  // El número destino SIEMPRE debe ser el WhatsApp oficial de la TIENDA.
  const targetPhone =
    params.storePhone?.trim() ||
    process.env.NEXT_PUBLIC_STORE_PHONE?.trim() ||
    "573001234567";

  const paymentLabels: Record<string, string> = {
    WOMPI: "Wompi (Pago seguro en línea)",
    TRANSFERENCIA: "Transferencia directa (Nequi / Daviplata)",
    CONTRA_ENTREGA_MEDELLIN: "Pago Contra-Entrega (Medellín y V. de Aburrá)",
    EFECTIVO: "Pago en Tienda Física",
  };

  const paymentText = paymentLabels[params.paymentMethod] || params.paymentMethod;
  const verifiedCustomerPhone = params.shippingAddress?.phone || params.customerPhone || "No indicado";

  const itemsList = params.items
    .map(
      (item) =>
        `👟 *${item.name}*\n   • Talla: *${item.size || "N/A"}* | Color: *${item.color || "Negro"}*\n   • Cantidad: *${item.quantity}* ➔ *$${item.price.toLocaleString("es-CO")} COP*`
    )
    .join("\n\n");

  const addressDetails = params.shippingAddress
    ? `📍 *UBICACIÓN Y DIRECCIÓN DE ENTREGA:*
• *Dirección y Barrio:* ${params.shippingAddress.address}
• *Ciudad:* ${params.shippingAddress.city}
• *Teléfono de Contacto:* *${verifiedCustomerPhone}*`
    : "🏢 *MODALIDAD:* Retiro directo en tienda física Orígenes Kicks";

  const message = `🔥 *NUEVO PEDIDO CONFIRMADO — ORÍGENES KICKS* 🔥
───────────────────────────────

📌 *CÓDIGO DE RESERVA:* *${params.trackingCode}*
👤 *Cliente:* ${params.customerName}
📱 *Teléfono de Verificación:* *${verifiedCustomerPhone}*

${addressDetails}

⏰ *HORARIO DE ENTREGA:*
• Coordinación inmediata de despacho (24h a 48h).

───────────────────────────────
🛒 *PRODUCTOS SELECCIONADOS:*

${itemsList}

───────────────────────────────
💰 *MOMTO TOTAL:* *$${params.totalAmount.toLocaleString("es-CO")} COP*
💳 *MÉTODO DE PAGO:* ${paymentText}
⏳ *ESTADO:* Reserva activa por 24 horas.

───────────────────────────────
Quedo a la espera de la confirmación del envío. ¡Muchas gracias! 🙌`;

  return generateWhatsAppLink(targetPhone, message);
}
