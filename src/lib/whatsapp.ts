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
  const targetPhone =
    params.storePhone ||
    process.env.NEXT_PUBLIC_STORE_PHONE ||
    params.shippingAddress?.phone ||
    "573001234567";

  const paymentLabels: Record<string, string> = {
    WOMPI: "Wompi (Pago en línea)",
    TRANSFERENCIA: "Transferencia (Nequi / Daviplata)",
    CONTRA_ENTREGA_MEDELLIN: "Pago Contra-Entrega (Medellín)",
    EFECTIVO: "Pago en Tienda Física",
  };

  const paymentText = paymentLabels[params.paymentMethod] || params.paymentMethod;

  const itemsList = params.items
    .map(
      (item) =>
        `• *${item.name}* (Talla: ${item.size || "N/A"}${item.color ? ` / ${item.color}` : ""}) x${item.quantity} ➔ $${item.price.toLocaleString("es-CO")}`
    )
    .join("\n");

  const addressText = params.shippingAddress
    ? `🚚 *Entrega:* ${params.shippingAddress.address}, ${params.shippingAddress.city} (Tel: ${params.shippingAddress.phone})`
    : "📍 *Retiro:* Tienda física Orígenes Kicks";

  const message = `👋 ¡Hola Orígenes Kicks!
Acabo de realizar la siguiente reserva desde la tienda online:

📌 *Código de Pedido:* ${params.trackingCode}
👤 *Cliente:* ${params.customerName}
📱 *Contacto:* ${params.customerPhone || params.shippingAddress?.phone || "No indicado"}

👟 *Detalle del Pedido:*
${itemsList}

💰 *Total a pagar:* $${params.totalAmount.toLocaleString("es-CO")}
💳 *Método de Pago:* ${paymentText}
${addressText}

Quedo atento a la confirmación de mi reserva. ¡Muchas gracias!`;

  return generateWhatsAppLink(targetPhone, message);
}
