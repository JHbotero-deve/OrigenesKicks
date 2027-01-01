"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Star, CheckCircle2, Truck, ShieldCheck, Loader2, MessageSquare, ThumbsUp } from "lucide-react";
import { submitVerifiedOrderReviews } from "@/lib/actions/reviews";

type Product = { id: string; name: string };

function InteractiveStars({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
}) {
  const [hoverValue, setHoverValue] = useState(0);

  return (
    <div className="space-y-1">
      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{label}</p>
      <div className="flex items-center gap-1.5" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= (hoverValue || value);
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${star} estrellas`}
              onMouseEnter={() => setHoverValue(star)}
              onMouseLeave={() => setHoverValue(0)}
              onClick={() => onChange(star)}
              className="p-1 transition-transform hover:scale-110 focus:outline-none"
            >
              <Star
                size={26}
                className={
                  active
                    ? "fill-[#cca758] text-[#cca758] drop-shadow-[0_0_8px_rgba(204,167,88,0.5)]"
                    : "fill-slate-800 text-slate-700"
                }
              />
            </button>
          );
        })}
        {value > 0 && (
          <span className="ml-2 text-xs font-black text-[#cca758]">
            {value === 5 ? "¡Excelente! 5/5" : value === 4 ? "Muy bueno 4/5" : value === 3 ? "Regular 3/5" : "Bajo 2/5"}
          </span>
        )}
      </div>
    </div>
  );
}

export function OrderReviewForm({
  trackingCode,
  products,
  deliveryDays,
}: {
  trackingCode: string;
  products: Product[];
  deliveryDays: number | null;
}) {
  const [phone, setPhone] = useState("");
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [qualities, setQualities] = useState<Record<string, "GOOD" | "REGULAR" | "BAD">>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [deliveryRating, setDeliveryRating] = useState(0);
  const [deliveryComment, setDeliveryComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const missingProduct = products.find((p) => !ratings[p.id] || !qualities[p.id]);
    if (missingProduct) {
      setError(`Por favor asigna las estrellas y la calidad para "${missingProduct.name}".`);
      return;
    }

    if (!deliveryRating) {
      setError("Por favor califica tu experiencia con el tiempo y estado de la entrega.");
      return;
    }

    setLoading(true);

    try {
      const result = await submitVerifiedOrderReviews({
        trackingCode,
        phone,
        productReviews: products.map((p) => ({
          productId: p.id,
          rating: ratings[p.id] || 5,
          quality: qualities[p.id] || "GOOD",
          comment: comments[p.id],
        })),
        deliveryRating,
        deliveryComment,
      });

      if (!result.success) {
        setError(result.error || "No se pudieron guardar tus opiniones.");
        return;
      }

      setSubmitted(true);
    } catch {
      setError("Ocurrió un error inesperado al conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-[2rem] border border-emerald-500/40 bg-[#0e1525] p-8 text-center shadow-2xl space-y-6">
        <div className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
          <CheckCircle2 size={48} />
        </div>

        <div>
          <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-3.5 py-1 text-[10px] font-black uppercase tracking-widest text-emerald-300">
            ¡Opiniones Guardadas y Verificadas!
          </span>
          <h2 className="mt-3 font-['Space_Grotesk'] text-3xl font-black uppercase text-white">
            ¡Muchas gracias por tu reseña!
          </h2>
          <p className="mt-2 text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
            Tus calificaciones y comentarios han sido verificados para el pedido <strong className="text-[#cca758]">{trackingCode}</strong> y ya están visibles para la comunidad de compradores.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href="/products"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#cca758] px-5 py-3.5 text-xs font-black uppercase text-slate-950 hover:brightness-105 transition shadow-lg"
          >
            Volver a la Vitrina
          </Link>
          <Link
            href="/opiniones"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3.5 text-xs font-bold uppercase text-white hover:border-[#cca758] transition"
          >
            Ver Todas las Opiniones
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 text-white font-sans">
      {/* Verificación de Teléfono */}
      <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 shadow-xl space-y-3">
        <div className="flex items-center gap-2 text-[#cca758]">
          <ShieldCheck size={20} />
          <h2 className="font-['Space_Grotesk'] text-sm font-black uppercase text-white">
            Paso 1: Verificación de Comprador
          </h2>
        </div>
        <p className="text-xs text-slate-400">
          Para garantizar que todas las opiniones sean 100% reales, confirma el número de celular asociado a la orden <strong className="text-white">{trackingCode}</strong>.
        </p>

        <div>
          <label className="mb-1.5 block text-[10px] font-black uppercase tracking-wider text-slate-400">
            Teléfono celular de la compra *
          </label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            inputMode="tel"
            autoComplete="tel"
            required
            className="w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 text-sm font-bold text-white outline-none focus:border-[#cca758]"
            placeholder="Ej. 3001234567"
          />
        </div>
      </div>

      {/* Evaluación de Productos */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-white">
          <MessageSquare size={20} className="text-[#cca758]" />
          <h2 className="font-['Space_Grotesk'] text-sm font-black uppercase">
            Paso 2: Califica tus productos ({products.length})
          </h2>
        </div>

        {products.map((product) => (
          <div key={product.id} className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 shadow-xl space-y-4">
            <h3 className="font-['Space_Grotesk'] text-base font-black uppercase text-[#cca758]">
              {product.name}
            </h3>

            <InteractiveStars
              label="Calificación general *"
              value={ratings[product.id] || 0}
              onChange={(val) => setRatings((prev) => ({ ...prev, [product.id]: val }))}
            />

            <div>
              <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                Calidad percibida *
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { v: "GOOD", t: "✨ Excelente / Buena calidad" },
                  { v: "REGULAR", t: "😐 Regular" },
                  { v: "BAD", t: "👎 No cumplió expectativas" },
                ].map((q) => {
                  const active = qualities[product.id] === q.v;
                  return (
                    <button
                      key={q.v}
                      type="button"
                      onClick={() => setQualities((prev) => ({ ...prev, [product.id]: q.v as any }))}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-black uppercase transition ${
                        active
                          ? "border-[#cca758] bg-[#cca758]/20 text-[#cca758] shadow-md"
                          : "border-slate-800 bg-[#090e1a] text-slate-400 hover:text-white"
                      }`}
                    >
                      {q.t}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[10px] font-black uppercase tracking-wider text-slate-400">
                Tu opinión detallada (opcional)
              </label>
              <textarea
                value={comments[product.id] || ""}
                onChange={(e) => setComments((prev) => ({ ...prev, [product.id]: e.target.value }))}
                maxLength={1000}
                rows={3}
                className="w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#cca758]"
                placeholder="¿Qué tal el ajuste, la suela, la comodidad y el acabado? Comparte tu experiencia."
              />
            </div>
          </div>
        ))}
      </div>

      {/* Experiencia de Entrega */}
      <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Truck size={20} className="text-cyan-400" />
            <h2 className="font-['Space_Grotesk'] text-sm font-black uppercase text-white">
              Paso 3: Tiempo y experiencia de entrega
            </h2>
          </div>
          {deliveryDays !== null && (
            <span className="rounded-full bg-cyan-400/10 border border-cyan-400/30 px-2.5 py-0.5 text-[10px] font-black text-cyan-300">
              Entrega en {deliveryDays === 0 ? "menos de 24 horas" : `${deliveryDays} día(s)`}
            </span>
          )}
        </div>

        <InteractiveStars
          label="¿Qué tal fue la atención y el tiempo de despacho? *"
          value={deliveryRating}
          onChange={setDeliveryRating}
        />

        <div>
          <label className="mb-1.5 block text-[10px] font-black uppercase tracking-wider text-slate-400">
            Comentario de logística (opcional)
          </label>
          <textarea
            value={deliveryComment}
            onChange={(e) => setDeliveryComment(e.target.value)}
            maxLength={1000}
            rows={2}
            className="w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#cca758]"
            placeholder="¿Llegó bien empacado? ¿Cómo fue el trato del mensajero?"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-center text-xs font-black text-rose-300">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-2xl bg-gradient-to-r from-[#cca758] to-emerald-400 py-4 text-xs font-black uppercase tracking-wider text-slate-950 shadow-xl hover:brightness-105 disabled:opacity-50 transition flex items-center justify-center gap-2"
      >
        {loading ? <Loader2 className="animate-spin" size={18} /> : <><ThumbsUp size={16} /> Enviar Opiniones Verificadas</>}
      </button>
    </form>
  );
}

