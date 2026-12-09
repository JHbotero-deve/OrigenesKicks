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
  // El número destino SIEMPRE debe ser el WhatsApp oficial de la TIENDA, no el del cliente.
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
        `  • *${item.name}* — Talla: *${item.size || "N/A"}* (${item.color || "Negro"}) x${item.quantity} ➔ *$${item.price.toLocaleString("es-CO")}*`
    )
    .join("\n");

  const addressDetails = params.shippingAddress
    ? `📍 *Dirección de Entrega:* ${params.shippingAddress.address}
🏙️ *Ciudad:* ${params.shippingAddress.city}`
    : "🏢 *Modalidad:* Retiro en tienda física Orígenes Kicks";

  const message = `👋 *¡Hola Orígenes Kicks!*
Acabo de realizar la siguiente reserva desde la tienda online:

📌 *Código de Pedido:* *${params.trackingCode}*
👤 *Nombre Cliente:* ${params.customerName}
📱 *Teléfono de Contacto (Verificación):* *${verifiedCustomerPhone}*

${addressDetails}
⏰ *Horario de Coordinación:* Entregas en 24h a 48h previa confirmación.

👟 *Detalle del Pedido:*
${itemsList}

💰 *VALOR TOTAL DEL PEDIDO:* *$${params.totalAmount.toLocaleString("es-CO")} COP*
💳 *Forma de Pago Seleccionada:* ${paymentText}

Por favor confírmenme la reserva y la hora estimada de entrega. ¡Muchas gracias!`;

  return generateWhatsAppLink(targetPhone, message);
}
