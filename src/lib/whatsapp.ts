export function generateWhatsAppLink(phone: string, message: string) {
  const digits = phone.replace(/\D/g, "");
  const normalizedPhone = digits.startsWith("57") && digits.length === 12 ? digits : digits.length === 10 ? `57${digits}` : "";
  if (!normalizedPhone) return "";
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

export function buildOrderWhatsAppMessage(params: {
  trackingCode: string;
  customerName: string;
  customerPhone: string;
  storeName: string;
  items: { name: string; size?: string | null; color?: string | null; quantity: number; price: number }[];
  totalAmount: number;
  paymentMethod: string;
  carrierPreference?: string | null;
  shippingAddress?: { address: string; city: string; phone: string };
}) {
  const paymentLabels: Record<string, string> = {
    WOMPI: "Wompi",
    TRANSFERENCIA: "Transferencia",
    CONTRA_ENTREGA_MEDELLIN: "Contraentrega local",
    CONTRA_ENTREGA_NACIONAL: "Contraentrega nacional (envío por cotizar)",
    EFECTIVO: "En tienda",
  };
  const itemsList = params.items.map((item) => `• ${item.name} (${item.size ? `T.${item.size}` : ""}${item.color ? `/${item.color}` : ""}) x${item.quantity} - $${item.price.toLocaleString("es-CO")}`).join("\n");
  const addressText = params.shippingAddress ? `Dirección: ${params.shippingAddress.address}, ${params.shippingAddress.city}` : "Modalidad: retiro en tienda";
  const carrierText = params.paymentMethod === "CONTRA_ENTREGA_NACIONAL" ? `\nTransportadora preferida: ${params.carrierPreference === "SIN_PREFERENCIA" ? "La que tenga cobertura y contraentrega" : params.carrierPreference || "Por definir"}\nEnvío pendiente de cotización y confirmación.` : "";
  const totalLabel = params.paymentMethod === "CONTRA_ENTREGA_NACIONAL" ? "Subtotal calzado" : "Total";
  const message = `Hola ${params.customerName}, te contactamos de ${params.storeName}.\n\nTu pedido #${params.trackingCode} quedó registrado. Te compartimos el resumen:\n\n${itemsList}\n\n${addressText}${carrierText}\n\n${totalLabel}: $${params.totalAmount.toLocaleString("es-CO")} COP\nMedio de pago: ${paymentLabels[params.paymentMethod] || params.paymentMethod}\n\nSi necesitas corregir algún dato, responde a este mensaje. Gracias por elegirnos.`;
  return generateWhatsAppLink(params.customerPhone, message);
}
