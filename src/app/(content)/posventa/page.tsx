"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import {
  Search,
  CheckCircle2,
  Package,
  Truck,
  Home,
  Clock,
  XCircle,
} from 'lucide-react';
import { PublicityStand } from '@/components/layout/PublicityStand';

type OrderStatus =
  | 'RECIBIDO'
  | 'CONFIRMADO'
  | 'PROCESANDO'
  | 'DESPACHADO'
  | 'ENTREGADO'
  | 'CANCELADO'
  | 'RECHAZADO';

type TrackingResponse = {
  success: boolean;
  trackingCode?: string;
  status?: OrderStatus;
  city?: string;
  storePhone?: string | null;
  storeName?: string | null;
  items?: string[];
  message?: string;
};

const SAMPLE_CODES: Array<{ code: string; hint: string }> = [
  { code: 'OK-A1B2C3D4E5', hint: 'Formato estándar de rastreo' },
  { code: 'OK-MDE-202601', hint: 'Ejemplo entrega Medellín' },
  { code: 'OK-ENV-884210', hint: 'Ejemplo despacho en ruta' },
];

export default function PosventaPage() {
  const [orderId, setOrderId] = useState('');
  const [orderData, setOrderData] = useState<TrackingResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const checkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = orderId.trim();

    if (!code) return;

    setLoading(true);
    setError('');
    setOrderData(null);

    try {
      const response = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderCode: code }),
      });
      const result = (await response.json()) as TrackingResponse;

      if (!response.ok || !result.success) {
        setError(result.message || 'No se pudo consultar el pedido');
        return;
      }

      setOrderData(result);
    } catch {
      setError('No se pudo conectar con el servidor');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { label: 'RECIBIDO', icon: Clock, desc: 'Esperando confirmación de pago' },
    { label: 'CONFIRMADO', icon: CheckCircle2, desc: 'Pago verificado con éxito' },
    { label: 'PROCESANDO', icon: Package, desc: 'Tus Kicks están siendo empacados' },
    { label: 'DESPACHADO', icon: Truck, desc: 'En camino a tu dirección' },
    { label: 'ENTREGADO', icon: Home, desc: 'Pedido entregado' },
  ];

  const isClosedOrder = orderData?.status === 'CANCELADO' || orderData?.status === 'RECHAZADO';
  const currentStepIndex = orderData?.status
    ? steps.findIndex((step) => step.label === orderData.status)
    : -1;

  const phone = String(orderData?.storePhone || '').replace(/\D/g, '');
  const whatsappMessage = orderData?.status
    ? `Hola. Mi pedido ${orderData.trackingCode || orderId.trim().toUpperCase()} aparece como ${orderData.status}. Necesito información sobre el envío.`
    : '';

  return (
    <div className="space-y-10 pb-16">
      <section className="mx-auto mt-6 max-w-4xl px-4">
        <div className="rounded-3xl bg-black px-6 py-8 text-center text-white shadow-lg sm:px-8">
          <span className="mb-3 inline-block rounded-full bg-blue-600 px-3 py-1 text-[9px] font-black uppercase tracking-widest">
            Soporte Orígenes Kicks
          </span>
          <h1 className="text-2xl font-black uppercase tracking-tight sm:text-4xl">
            Rastreo de Kicks
          </h1>
          <p className="mt-2 text-xs font-medium text-gray-300">
            Consulta el estado actual de tu pedido con tu código de seguimiento.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4">
        <div className="relative rounded-3xl border border-gray-200 bg-white p-6 shadow-xl sm:p-8">
          <form onSubmit={checkOrder} className="space-y-4">
            <label htmlFor="order-code" className="block text-xs font-black uppercase tracking-wider text-gray-700">
              Código de seguimiento
            </label>
            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <input
                id="order-code"
                type="text"
                placeholder="Ej. OK-A1B2C3D4E5"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="w-full rounded-2xl border-2 border-gray-200 bg-gray-50 py-3.5 pl-11 pr-4 text-center text-base font-black uppercase tracking-widest text-gray-900 outline-none transition-colors focus:border-blue-600"
                required
                minLength={4}
                maxLength={80}
                autoComplete="off"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-bold text-gray-500">Ejemplos:</span>
              {SAMPLE_CODES.map((sample) => (
                <button
                  key={sample.code}
                  type="button"
                  onClick={() => {
                    setOrderId(sample.code);
                    setError('');
                  }}
                  title={sample.hint}
                  className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 font-mono text-xs font-bold text-gray-800 transition-colors hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700"
                >
                  {sample.code}
                </button>
              ))}
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-black py-4 text-xs font-black uppercase tracking-wider text-white transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Consultando...' : 'Verificar estado del pedido'}
            </Button>
          </form>

          {error && (
            <p className="mt-6 text-center text-xs font-black uppercase text-red-600" role="alert">
              {error}
            </p>
          )}

          {orderData?.success && orderData.items && (
            <div className="mt-8 space-y-8 border-t border-gray-100 pt-8">
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-100 bg-gray-50 p-5 md:flex-row md:items-center">
                <div className="text-center md:text-left">
                  <p className="text-[10px] font-black uppercase text-gray-400">Código de seguimiento</p>
                  <p className="text-base font-black uppercase tracking-widest text-blue-600">
                    {orderData.trackingCode || orderId.trim().toUpperCase()}
                  </p>
                  <p className="mt-2 text-[10px] font-black uppercase text-gray-400">Resumen del pedido</p>
                  <p className="text-sm font-black uppercase">{orderData.items.join(' + ')}</p>
                </div>
                <div className="text-center md:text-right">
                  <p className="text-[10px] font-black uppercase text-gray-400">Destino</p>
                  <p className="text-base font-black uppercase text-blue-600">{orderData.city || 'Medellín'}</p>
                </div>
              </div>

              {isClosedOrder ? (
                <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-red-100 bg-red-50 p-6 text-center">
                  <XCircle className="text-red-600" size={32} aria-hidden="true" />
                  <div>
                    <p className="text-sm font-black uppercase text-red-700">
                      Pedido {orderData.status === 'CANCELADO' ? 'cancelado' : 'rechazado'}
                    </p>
                    <p className="mt-1 text-xs font-bold text-red-500">
                      Este pedido no continuará con el proceso de entrega.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                  {steps.map((step, idx) => {
                    const isCompleted = idx <= currentStepIndex;
                    const isCurrent = idx === currentStepIndex;
                    const Icon = step.icon;

                    return (
                      <div
                        key={step.label}
                        className={`flex flex-col items-center text-center ${isCompleted ? 'opacity-100' : 'opacity-35'}`}
                      >
                        <div
                          className={`mb-3 flex h-12 w-12 items-center justify-center rounded-2xl transition-all ${
                            isCurrent
                              ? 'bg-blue-600 text-white shadow-md'
                              : isCompleted
                                ? 'bg-black text-white'
                                : 'bg-gray-100 text-gray-400'
                          }`}
                        >
                          <Icon size={20} aria-hidden="true" />
                        </div>
                        <p
                          className={`mb-1 text-[10px] font-black uppercase ${
                            isCurrent ? 'text-blue-600' : 'text-gray-800'
                          }`}
                        >
                          {step.label}
                        </p>
                        <p className="text-[10px] font-medium leading-tight text-gray-500">
                          {step.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-blue-600 p-5 text-white md:flex-row">
                <p className="text-xs font-black uppercase">¿Necesitas ayuda con el envío?</p>
                {phone ? (
                  <a
                    href={`https://wa.me/${phone}?text=${encodeURIComponent(whatsappMessage)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl bg-white px-6 py-2.5 text-xs font-black uppercase text-black transition-transform hover:scale-105"
                  >
                    Hablar con la sucursal
                  </a>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </section>

      <PublicityStand />
    </div>
  );
}
