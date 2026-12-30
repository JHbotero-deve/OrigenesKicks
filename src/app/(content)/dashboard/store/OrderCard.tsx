'use client';

import { useState } from 'react';
import { confirmNationalShippingQuote } from '@/lib/actions/orders';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

type Role = 'OWNER' | 'ADMIN' | 'SELLER' | 'DELIVERY' | 'CLIENT';

type OrderStatus =
  | 'RECIBIDO'
  | 'CONFIRMADO'
  | 'PROCESANDO'
  | 'DESPACHADO'
  | 'ENTREGADO'
  | 'CANCELADO'
  | 'RECHAZADO';

type Order = {
  id: string;
  status: OrderStatus;
  client: {
    name: string | null;
    phone?: string | null;
  };
  paymentMethod: string | null;
  totalAmount: number;
  envio: { id: string; status: string; carrierPreference: string | null; phone: string | null; shippingCost: number | null; shippingQuoteConfirmed: boolean } | null;
};

const statusColors: Record<OrderStatus, string> = {
  RECIBIDO: 'bg-red-100 text-red-700 border-red-200',
  CONFIRMADO: 'bg-green-100 text-green-700 border-green-200',
  PROCESANDO: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  DESPACHADO: 'bg-blue-100 text-blue-700 border-blue-200',
  ENTREGADO: 'bg-gray-100 text-gray-700 border-gray-200',
  CANCELADO: 'bg-gray-100 text-gray-700 border-gray-200',
  RECHAZADO: 'bg-gray-100 text-gray-700 border-gray-200',
};

const nextStatus: Partial<Record<OrderStatus, { value: OrderStatus; label: string }>> = {
  RECIBIDO: { value: 'CONFIRMADO', label: 'PAGO RECIBIDO' },
  CONFIRMADO: { value: 'PROCESANDO', label: 'PREPARANDO' },
  PROCESANDO: { value: 'DESPACHADO', label: 'ENVIADO' },
  DESPACHADO: { value: 'ENTREGADO', label: 'ENTREGADO' },

};

export default function OrderCard({ order, role }: { order: Order; role: Role | null }) {
  const isOnline = useOnlineStatus();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [invoice, setInvoice] = useState<{ id: string; fullNumber: string } | null>(null);
  const [shippingCost, setShippingCost] = useState(order.envio?.shippingCost?.toString() ?? '');
  const [customerAcceptedQuote, setCustomerAcceptedQuote] = useState(false);

  const handleStatusChange = async (status: OrderStatus) => {
    if (!isOnline || !navigator.onLine) {
      setError('Necesitas conexión a internet para actualizar el pedido.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/orders/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: order.id, status }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(result.error || 'No se pudo actualizar el pedido');
        return;
      }

      if (result.invoice) {
        setInvoice(result.invoice);
        window.open('/api/invoice/' + result.invoice.id, '_blank', 'noopener,noreferrer');
      } else if (result.whatsappLink) {
        window.open(result.whatsappLink, '_blank', 'noopener,noreferrer');
      }

      window.location.reload();
    } catch {
      setError('No se pudo confirmar el resultado. Recarga el pedido antes de volver a intentarlo.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuoteConfirmation = async () => {
    const amount = Number(shippingCost);
    if (!customerAcceptedQuote) {
      setError('Confirma primero con el cliente el costo del envío y el total a pagar.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await confirmNationalShippingQuote(order.envio?.id ?? '', amount, customerAcceptedQuote);
      if (!result.success) {
        setError(result.error || 'No se pudo guardar la cotización.');
        return;
      }
      window.location.reload();
    } catch {
      setError('No se pudo confirmar la cotización. Actualiza el pedido antes de reintentar.');
    } finally {
      setLoading(false);
    }
  };

  const sendShippingQuote = () => {
    const phone = order.envio?.phone?.replace(/\D/g, '') ?? '';
    if (!phone || !shippingCost || Number(shippingCost) <= 0) return;
    const normalizedPhone = phone.startsWith('57') ? phone : '57' + phone;
    const total = order.totalAmount + Number(shippingCost);
    const money = (value: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(value);
    const message = 'Hola ' + (order.client.name || 'cliente') + ', confirmamos el envío de tu pedido Orígenes Kicks. Calzado: ' + money(order.totalAmount) + '. Envío: ' + money(Number(shippingCost)) + '. Total contraentrega: ' + money(total) + '. Pagarás al recibir tus zapatos. ¿Confirmas este valor para autorizar el despacho?';
    window.open('https://wa.me/' + normalizedPhone + '?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
  };

  const canManageOrder = role === 'OWNER' || role === 'ADMIN';
  const canDispatch = role === 'SELLER' || role === 'DELIVERY';
  const action = order.status === 'DESPACHADO' && order.envio
    ? undefined
    : canManageOrder
      ? nextStatus[order.status]
      : canDispatch && (order.status === 'PROCESANDO' || order.status === 'DESPACHADO')
        ? nextStatus[order.status]
        : undefined;

  const isNationalCod = order.paymentMethod === 'CONTRA_ENTREGA_NACIONAL';
  const canConfirmQuote = role === 'OWNER' || role === 'ADMIN' || role === 'SELLER';
  const actionLabel = order.status === 'RECIBIDO' && isNationalCod ? 'CONFIRMAR PEDIDO · PAGA AL RECIBIR' : action?.label;

  return (
    <div className='flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm'>
      <div className='flex w-full items-center gap-4 md:w-auto'>
        <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-800'>
          OK
        </div>

        <div className='min-w-0'>
          <p className='truncate text-lg font-bold text-gray-900'>{order.client.name}</p>
          <p className='text-sm text-gray-500'>{order.client.phone || 'Sin teléfono'}</p>
          <span className={`mt-1 inline-flex rounded-full border px-2 py-1 text-xs font-semibold ${statusColors[order.status]}`}>
            {order.status}
          </span>
          {error && (
            <p className='mt-2 text-sm font-medium text-red-600' role='alert'>
              {error}
            </p>
          )}
          {invoice && (
            <p className='mt-2 text-sm font-bold text-green-700' role='status'>Factura generada: {invoice.fullNumber}</p>
          )}
        </div>
      </div>

      {isNationalCod && order.envio && (
        <div className='w-full rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950'>
          <p className='font-black uppercase'>Contraentrega nacional</p>
          <p className='mt-1 text-xs'>Transportadora preferida: {order.envio.carrierPreference === 'SIN_PREFERENCIA' ? 'La que tenga cobertura y recaudo contraentrega' : order.envio.carrierPreference || 'Por definir'}</p>
          {order.envio.shippingQuoteConfirmed && order.envio.shippingCost != null ? (
            <p className='mt-2 text-xs font-bold'>Envío: {new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(order.envio.shippingCost)} · Total a recaudar: {new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(order.totalAmount + order.envio.shippingCost)}</p>
          ) : (
            <div className='mt-3 space-y-2'>
              <label className='block text-xs font-bold' htmlFor={'shipping-cost-' + order.id}>Costo cotizado del envío (COP)</label>
              <input id={'shipping-cost-' + order.id} type='number' min='1' max='500000' step='1000' value={shippingCost} onChange={(event) => setShippingCost(event.target.value)} className='min-h-10 w-full rounded-lg border border-amber-300 bg-white px-3 text-sm text-slate-900' placeholder='Ej. 18000' />
              <button type='button' onClick={sendShippingQuote} disabled={!order.envio.phone || !shippingCost || Number(shippingCost) <= 0} className='min-h-10 w-full rounded-lg border border-emerald-700 bg-white px-3 py-2 text-xs font-black uppercase text-emerald-800 disabled:opacity-50'>Enviar total al cliente por WhatsApp</button>
              {canConfirmQuote && (
                <>
                  <label className='flex items-start gap-2 text-xs font-semibold'>
                    <input type='checkbox' checked={customerAcceptedQuote} onChange={(event) => setCustomerAcceptedQuote(event.target.checked)} className='mt-0.5' />
                    Ya confirmé con el cliente la cobertura, el costo del envío y el total a pagar al recibir.
                  </label>
                  <button type='button' onClick={handleQuoteConfirmation} disabled={loading || !customerAcceptedQuote || !shippingCost || Number(shippingCost) <= 0 || order.status === 'RECIBIDO'} className='min-h-10 w-full rounded-lg bg-amber-900 px-3 py-2 text-xs font-black uppercase text-white disabled:opacity-50'>Registrar cotización confirmada</button>
                </>
              )}
            </div>
          )}
          {!order.envio.shippingQuoteConfirmed && <p className='mt-2 text-[11px] font-semibold'>No se puede despachar hasta registrar esta cotización y la aceptación del cliente.</p>}
        </div>
      )}

      {action && (
        <button
          type='button'
          onClick={() => handleStatusChange(action.value)}
          disabled={loading || !isOnline}
          className='min-h-11 w-full rounded-xl bg-gray-900 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:w-auto'
        >
          {!isOnline ? 'Sin conexión' : loading ? 'Procesando...' : actionLabel}
        </button>
      )}
    </div>
  );
}
