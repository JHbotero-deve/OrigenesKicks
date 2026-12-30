import assert from "node:assert/strict";
import { test } from "node:test";
import { buildOrderWhatsAppMessage } from "../src/lib/whatsapp.ts";

const order = {
  trackingCode: "OK-ABC123",
  customerName: "Cliente Prueba",
  customerPhone: "3001234567",
  billingDocumentType: "CC",
  billingDocumentNumber: "1234567890",
  items: [{ name: "Tenis", size: "40", quantity: 1, price: 150000 }],
  totalAmount: 150000,
  paymentMethod: "TRANSFERENCIA",
};

test("no genera un enlace de WhatsApp si no existe un teléfono de tienda configurado", () => {
  const previousPhone = process.env.NEXT_PUBLIC_STORE_PHONE;
  process.env.NEXT_PUBLIC_STORE_PHONE = "";
  try {
    assert.equal(buildOrderWhatsAppMessage(order), undefined);
  } finally {
    if (previousPhone === undefined) delete process.env.NEXT_PUBLIC_STORE_PHONE;
    else process.env.NEXT_PUBLIC_STORE_PHONE = previousPhone;
  }
});

test("genera un enlace manual con teléfono y documento de facturación", () => {
  const link = buildOrderWhatsAppMessage({ ...order, storePhone: "3007654321" });
  assert.ok(link);
  const url = new URL(link);
  assert.equal(url.hostname, "wa.me");
  assert.equal(url.pathname, "/573007654321");
  const message = url.searchParams.get("text") || "";
  assert.match(message, /3001234567/);
  assert.match(message, /CC 1234567890/);
  assert.match(message, /OK-ABC123/);
});

test("rechaza números de WhatsApp que no tienen formato colombiano válido", () => {
  assert.equal(buildOrderWhatsAppMessage({ ...order, storePhone: "123" }), undefined);
});
