import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuthenticatedUser } from '@/lib/auth-guard';
import { DEFAULT_BRAND_NAME } from '@/lib/brand';

function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await requireAuthenticatedUser();

  if (!auth.ok) {
    return new NextResponse('No autorizado', { status: 401 });
  }

  const factura = await prisma.factura.findUnique({
    where: { id },
    include: {
      items: true,
      pedido: { include: { store: true, envio: true } },
    },
  });

  if (!factura) {
    return new NextResponse('Factura no encontrada', { status: 404 });
  }

  const isOwner = auth.dbUser.role === 'OWNER';
  const isAdmin = auth.dbUser.role === 'ADMIN';
  const sameStore = Boolean(auth.dbUser.workStoreId && factura.pedido.storeId === auth.dbUser.workStoreId);
  const isPrivileged = isOwner || (isAdmin && sameStore);
  if (!isPrivileged && factura.pedido.clientId !== auth.dbUser.id) {
    return new NextResponse('No autorizado', { status: 403 });
  }

  const store = factura.pedido.store;
  const customerPhone = factura.pedido.customerPhone || factura.pedido.envio?.phone || 'No especificado';
  const customerDocument = factura.pedido.notes?.startsWith('Cédula / NIT:')
    ? factura.pedido.notes.replace(/^Cédula \/ NIT:\s*/, '').trim()
    : null;

  const paymentLabels: Record<string, string> = {
    WOMPI: 'Wompi (Pago en Línea)',
    TRANSFERENCIA: 'Transferencia (Nequi / Daviplata)',
    CONTRA_ENTREGA_MEDELLIN: 'Pago Contra-Entrega',
    EFECTIVO: 'Efectivo en Tienda',
    NEQUI: 'Nequi / QR',
    DATAFONO: 'Datáfono',
  };

  const paymentText = paymentLabels[factura.paymentMethod] || factura.paymentMethod;

  const html = `
    <!DOCTYPE html>
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Recibo de Venta ${escapeHtml(factura.fullNumber)} - ${DEFAULT_BRAND_NAME}</title>
        <style>
          * { box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 30px; color: #1e293b; background: #f8fafc; }
          .container { max-width: 800px; margin: 0 auto; background: #ffffff; padding: 40px; border-radius: 16px; border: 1px solid #e2e8f0; shadow: 0 4px 6px -1px rgba(0,0,0,0.1); }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 20px; align-items: flex-start; }
          .brand { font-size: 24px; font-weight: 900; font-style: italic; text-transform: uppercase; letter-spacing: -0.5px; color: #0f172a; }
          .brand span { color: #10b981; }
          .info-grid { margin-top: 24px; display: grid; grid-template-columns: 1fr 1fr; gap: 24px; background: #f8fafc; p-4; padding: 16px; border-radius: 12px; }
          table { width: 100%; border-collapse: collapse; margin-top: 24px; }
          th { background: #0f172a; color: #ffffff; text-align: left; padding: 12px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
          td { padding: 12px; border-bottom: 1px solid #e2e8f0; font-size: 13px; font-weight: 500; }
          .total-box { margin-top: 24px; text-align: right; background: #0f172a; color: #ffffff; padding: 20px; border-radius: 12px; }
          .total-amount { font-size: 26px; font-weight: 900; color: #10b981; margin-top: 6px; }
          .print-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; max-width: 800px; margin-left: auto; margin-right: auto; }
          .btn-print { background: #10b981; color: #0f172a; border: none; padding: 10px 20px; border-radius: 10px; font-weight: 900; text-transform: uppercase; font-size: 12px; cursor: pointer; }
          .footer { margin-top: 40px; font-size: 11px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 20px; }
          @media print {
            body { padding: 0; background: #fff; }
            .container { border: none; padding: 0; shadow: none; }
            .no-print { display: none !important; }
          }
        </style>
      </head>
      <body>
        <div class="print-bar no-print">
          <span style="font-size: 12px; font-weight: bold; color: #64748b;">Comprobante Digital de Caja</span>
          <button onclick="window.print()" class="btn-print">🖨️ Imprimir Recibo / Guardar PDF</button>
        </div>

        <div class="container">
          <div class="header">
            <div>
              <div class="brand">${escapeHtml(store?.name || DEFAULT_BRAND_NAME)}</div>
              <div style="font-size: 13px; font-weight: bold; margin-top: 4px;">${escapeHtml(store?.name || 'Sede Central')}</div>
              <div style="font-size: 11px; color: #64748b; margin-top: 2px;">${escapeHtml(store?.address || 'Dirección no especificada')} — ${escapeHtml(store?.city || 'Ciudad')}</div>
              <div style="font-size: 11px; color: #64748b;">Contacto / WhatsApp: ${escapeHtml(store?.phone || '300 123 4567')}</div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 10px; font-weight: 900; uppercase; tracking-wider; color: #64748b;">COMPROBANTE DE CAJA</div>
              <div style="font-size: 22px; font-weight: 900; color: #10b981; font-family: monospace;">${escapeHtml(factura.fullNumber)}</div>
              <div style="font-size: 11px; color: #64748b; margin-top: 4px;">Fecha: ${escapeHtml(new Date(factura.issueDate).toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' }))}</div>
            </div>
          </div>

          <div class="info-grid">
            <div>
              <div style="font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase;">DATOS DEL CLIENTE</div>
              <div style="font-size: 14px; font-weight: 800; color: #0f172a; margin-top: 2px;">${escapeHtml(factura.customerName)}</div>
              <div style="font-size: 12px; color: #475569;">${escapeHtml(factura.customerEmail || 'Sin correo registrado')}</div>
              <div style="font-size: 12px; color: #475569;">Teléfono: <strong>${escapeHtml(customerPhone)}</strong></div>
              ${customerDocument ? `<div style="font-size: 12px; color: #475569;">Cédula / NIT: <strong>${escapeHtml(customerDocument)}</strong></div>` : ''}
            </div>
            <div style="text-align: right;">
              <div style="font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase;">FORMA DE PAGO</div>
              <div style="font-size: 13px; font-weight: 800; color: #0f172a; margin-top: 2px;">${escapeHtml(paymentText)}</div>
              <div style="font-size: 11px; color: #10b981; font-weight: bold; margin-top: 4px;">Estado: VENTA CONFIRMADA</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Producto / Referencia</th>
                <th>Talla</th>
                <th style="text-align: center;">Cant.</th>
                <th style="text-align: right;">Precio Unit.</th>
                <th style="text-align: right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${factura.items.map(item => `
                <tr>
                  <td>${escapeHtml(item.productName)}</td>
                  <td>${escapeHtml(item.size || 'Única')}</td>
                  <td style="text-align: center;">${item.quantity}</td>
                  <td style="text-align: right;">$${Number(item.unitPrice).toLocaleString('es-CO')}</td>
                  <td style="text-align: right;">$${Number(item.lineTotal).toLocaleString('es-CO')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="total-box">
            <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase; font-weight: bold;">Subtotal: $${Number(factura.subtotal).toLocaleString('es-CO')} | IVA (19%): $${Number(factura.taxAmount).toLocaleString('es-CO')}</div>
            <div style="font-size: 12px; font-weight: bold; text-transform: uppercase; margin-top: 4px;">TOTAL PAGADO</div>
            <div class="total-amount">$${Number(factura.totalAmount).toLocaleString('es-CO')} COP</div>
          </div>

          <div class="footer">
            <p><strong>${escapeHtml(store?.name || DEFAULT_BRAND_NAME)}</strong> — Sistema de Ventas e Inventario.</p>
            <p>Gracias por su compra.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return new NextResponse(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
    },
  });
}
