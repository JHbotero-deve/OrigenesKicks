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
  canReview?: boolean;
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
    <div className="mx-auto max-w-4xl space-y-8 pb-14">
      <section>
        <div className="rounded-[1.75rem] border border-emerald-400/25 bg-gradient-to-br from-[#0e2420] via-[#0e1525] to-[#131d33] px-5 py-7 text-center text-white shadow-xl sm:rounded-[2rem] sm:px-8 sm:py-9">
          <span className="mb-3 inline-block rounded-full border border-[#b6f23a]/30 bg-[#b6f23a]/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[#b6f23a]">
            Soporte Orígenes Kicks
          </span>
          <h1 className="font-['Space_Grotesk'] text-2xl font-black uppercase tracking-tight sm:text-4xl">
            Rastreo de Kicks
          </h1>
          <p className="mt-2 text-xs font-medium text-slate-300 sm:text-sm">
            Consulta en tiempo real en qué parte del proceso va tu pedido.
          </p>
        </div>
      </section>

      <section>
        <div className="relative rounded-[1.75rem] border border-slate-800 bg-[#0e1525]/95 p-5 text-slate-100 shadow-xl sm:rounded-[2rem] sm:p-8">
          <form onSubmit={checkOrder} className="space-y-4">
            <label htmlFor="order-code" className="block text-xs font-black uppercase tracking-wider text-slate-300">
              Código de seguimiento
            </label>
            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="order-code"
                type="text"
                placeholder="Ej. OK-A1B2C3D4E5"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="w-full rounded-2xl border-2 border-slate-700 bg-[#090e1a] py-3.5 pl-11 pr-4 text-center text-sm font-black uppercase tracking-widest text-white outline-none transition-colors focus:border-[#b6f23a] sm:text-base"
                required
                minLength={4}
                maxLength={80}
                autoComplete="off"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-bold text-slate-400">Ejemplos:</span>
              {SAMPLE_CODES.map((sample) => (
                <button
                  key={sample.code}
                  type="button"
                  onClick={() => {
                    setOrderId(sample.code);
                    setError('');
                  }}
                  title={sample.hint}
                  className="rounded-lg border border-slate-700 bg-[#131d33] px-2.5 py-1.5 font-mono text-[11px] font-bold text-slate-200 transition-colors hover:border-[#b6f23a] hover:text-[#b6f23a]"
                >
                  {sample.code}
                </button>
              ))}
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-gradient-to-r from-[#b6f23a] to-emerald-400 py-4 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_6px_24px_rgba(16,185,129,0.24)] transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Consultando...' : 'Verificar estado del pedido'}
            </Button>
          </form>

          {error && (
            <p className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-center text-xs font-black uppercase text-rose-300" role="alert">
              {error}
            </p>
          )}

          {orderData?.success && orderData.items && (
            <div className="mt-8 space-y-6 border-t border-slate-800 pt-7">
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-700/70 bg-[#131d33] p-4 sm:p-5 md:flex-row md:items-center">
                <div className="text-center md:text-left">
                  <p className="text-[10px] font-black uppercase text-slate-400">Código de seguimiento</p>
                  <p className="text-base font-black uppercase tracking-widest text-[#b6f23a]">
                    {orderData.trackingCode || orderId.trim().toUpperCase()}
                  </p>
                  <p className="mt-2 text-[10px] font-black uppercase text-slate-400">Resumen del pedido</p>
                  <p className="text-sm font-bold text-white">{orderData.items.join(' + ')}</p>
                </div>
                <div className="text-center md:text-right">
                  <p className="text-[10px] font-black uppercase text-slate-400">Destino</p>
                  <p className="text-base font-black uppercase text-cyan-300">{orderData.city || 'Medellín'}</p>
                </div>
              </div>

              {orderData.canReview && (
                <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-5 text-center">
                  <p className="text-sm font-black uppercase text-emerald-200">Tu compra fue entregada</p>
                  <p className="mt-1 text-xs text-slate-300">Cuéntanos cómo te fue con la calidad del producto y el tiempo de entrega.</p>
                  <a href={"/opiniones?pedido=" + encodeURIComponent(orderData.trackingCode || orderId.trim().toUpperCase())} className="mt-4 inline-flex rounded-xl bg-[#b6f23a] px-5 py-3 text-xs font-black uppercase text-slate-950">Calificar compra</a>
                </div>
              )}

              {isClosedOrder ? (
                <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-rose-500/30 bg-rose-500/10 p-6 text-center">
                  <XCircle className="text-rose-400" size={32} aria-hidden="true" />
                  <div>
                    <p className="text-sm font-black uppercase text-rose-300">
                      Pedido {orderData.status === 'CANCELADO' ? 'cancelado' : 'rechazado'}
                    </p>
                    <p className="mt-1 text-xs font-medium text-rose-200">
                      Este pedido no continuará con el proceso de entrega.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-5 sm:gap-4">
                  {steps.map((step, idx) => {
                    const isCompleted = idx <= currentStepIndex;
                    const isCurrent = idx === currentStepIndex;
                    const Icon = step.icon;

                    return (
                      <div
                        key={step.label}
                        className={`flex items-center gap-3 rounded-2xl border p-3 sm:flex-col sm:border-0 sm:bg-transparent sm:p-0 sm:text-center ${
                          isCurrent
                            ? 'border-[#b6f23a]/50 bg-[#b6f23a]/10'
                            : isCompleted
                              ? 'border-slate-700 bg-[#131d33] sm:bg-transparent'
                              : 'border-slate-800/60 bg-[#090e1a] opacity-40 sm:bg-transparent'
                        }`}
                      >
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-all sm:mb-2 sm:h-12 sm:w-12 ${
                            isCurrent
                              ? 'bg-[#b6f23a] text-slate-950 shadow-[0_0_16px_rgba(182,242,58,0.4)]'
                              : isCompleted
                                ? 'bg-slate-800 text-slate-100'
                                : 'bg-slate-900 text-slate-500'
                          }`}
                        >
                          <Icon size={20} aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`text-[11px] font-black uppercase ${
                              isCurrent ? 'text-[#b6f23a]' : 'text-slate-200'
                            }`}
                          >
                            {step.label}
                          </p>
                          <p className="text-[11px] font-medium leading-tight text-slate-400">
                            {step.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#b6f23a] to-emerald-400 p-5 text-slate-950 md:flex-row">
                <p className="text-center text-xs font-black uppercase md:text-left">¿Necesitas ayuda con el envío?</p>
                {phone ? (
                  <a
                    href={`https://wa.me/${phone}?text=${encodeURIComponent(whatsappMessage)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full rounded-xl bg-slate-950 px-6 py-3 text-center text-xs font-black uppercase text-[#b6f23a] transition-transform hover:scale-105 md:w-auto"
                  >
                    Hablar con la sede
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
