export function generateWhatsAppLink(phone: string, message: string): string | undefined {
  const cleanedPhone = phone.replace(/\D/g, "");
  if (cleanedPhone.length !== 10 && !(cleanedPhone.length === 12 && cleanedPhone.startsWith("57"))) return undefined;
  const normalizedPhone = cleanedPhone.startsWith("57") ? cleanedPhone : `57${cleanedPhone}`;
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${normalizedPhone}?text=${encodedMessage}`;
}

export function buildOrderWhatsAppMessage(params: {
  trackingCode: string;
  customerName: string;
  customerPhone?: string;
  billingDocumentType?: string;
  billingDocumentNumber?: string;
  items: { name: string; size?: string | null; color?: string | null; quantity: number; price: number }[];
  totalAmount: number;
  paymentMethod: string;
  carrierPreference?: string | null;
  shippingAddress?: { address: string; city: string; phone: string };
  storePhone?: string;
}) {
  const targetPhone = params.storePhone?.trim() || process.env.NEXT_PUBLIC_STORE_PHONE?.trim() || "";
  if (!targetPhone) return undefined;

  const paymentLabels: Record<string, string> = {
    WOMPI: "Wompi",
    TRANSFERENCIA: "Transferencia",
    CONTRA_ENTREGA_MEDELLIN: "Contraentrega local",
    CONTRA_ENTREGA_NACIONAL: "Contraentrega nacional (envío por cotizar)",
    EFECTIVO: "En tienda",
  };

  const paymentText = paymentLabels[params.paymentMethod] || params.paymentMethod;
  const verifiedCustomerPhone = params.shippingAddress?.phone || params.customerPhone || "No indicado";

  const itemsList = params.items
    .map(
      (item) =>
        `• ${item.name} (${item.size ? `T.${item.size}` : ""}${item.color ? `/${item.color}` : ""}) x${item.quantity} - $${item.price.toLocaleString("es-CO")}`
    )
    .join("\n");

  const addressText = params.shippingAddress
    ? `📍 ${params.shippingAddress.address}, ${params.shippingAddress.city}`
    : "📍 Retiro en tienda";
  const carrierText = params.paymentMethod === "CONTRA_ENTREGA_NACIONAL"
    ? `\n🚚 *Transportadora preferida:* ${params.carrierPreference === "SIN_PREFERENCIA" ? "La que tenga cobertura y contraentrega" : params.carrierPreference || "Por definir"}\n📦 *Envío:* pendiente de cotización y confirmación antes del despacho.`
    : "";

  const totalLabel = params.paymentMethod === "CONTRA_ENTREGA_NACIONAL" ? "Subtotal calzado" : "Total";
  const message = `👟 *Pedido #${params.trackingCode}*
👤 *Cliente:* ${params.customerName} (${verifiedCustomerPhone})
🧾 *Documento:* ${params.billingDocumentType || "No indicado"} ${params.billingDocumentNumber || "No indicado"}
${addressText}${carrierText}

*Kicks:*
${itemsList}

💰 *${totalLabel}:* ${params.totalAmount.toLocaleString("es-CO")} (${paymentText})
¡Confirmo mis datos y pedido!`;

  return generateWhatsAppLink(targetPhone, message);
}
