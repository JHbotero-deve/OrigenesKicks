"use client";
import React from "react";
import { useCartStore } from "@/stores/useCartStore";
import { Button } from "@/components/ui/Button";
import { createOrder } from "@/lib/actions";
import { useAuth } from "@/contexts/AuthContext";
import { ShoppingBag, Trash2, X, CheckCircle2, ShieldCheck, MapPin, CreditCard, Truck } from "lucide-react";
import { PublicImage } from "@/components/ui/PublicImage";

export const CartDrawer: React.FC = () => {
  const { items, removeItem, clearCart, getTotalPrice } = useCartStore();
  const { user, dbUser } = useAuth();
  const [isOpen, setIsOpen] = React.useState(false);
  const [paymentMethod, setPaymentMethod] = React.useState("TRANSFERENCIA");
  const [address, setAddress] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [city, setCity] = React.useState("Medellín");
  const [neighborhood, setNeighborhood] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [acceptedTerms, setAcceptedTerms] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [customerName, setCustomerName] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [lastTrackingCode, setLastTrackingCode] = React.useState("");
  const [error, setError] = React.useState("");
  const [success, setSuccess] = React.useState("");

  const totalPrice = getTotalPrice();
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const requiresDelivery = paymentMethod !== "EFECTIVO";

  const resetCheckout = () => {
    setAddress("");
    setPhone("");
    setCity("Medellín");
    setNeighborhood("");
    setNotes("");
    setAcceptedTerms(false);
    setCustomerName("");
    setCustomerEmail("");
    setError("");
  };

  const handleCheckout = async () => {
    setError("");
    setSuccess("");
    const finalName = (dbUser?.name || customerName || "Cliente Orígenes Kicks").trim();
    const finalEmail = (user?.email || customerEmail).trim().toLowerCase();
    if (!finalName) return setError("Completa el nombre del cliente.");
    if (!finalEmail || !/^\S+@\S+\.\S+$/.test(finalEmail)) return setError("Ingresa un correo válido.");
    if (items.length === 0) return setError("El carrito está vacío.");
    if (new Set(items.map((item) => item.storeId).filter(Boolean)).size > 1) {
      return setError("El carrito puede incluir productos de una sola tienda. Retira los productos de otra tienda para continuar.");
    }
    if (requiresDelivery && (!address.trim() || !phone.trim() || !city.trim())) return setError("Completa ciudad, dirección y teléfono para coordinar la entrega.");
    if (requiresDelivery && !/^\+?[0-9\s()-]{7,20}$/.test(phone.trim())) return setError("Ingresa un número de teléfono válido.");
    if (notes.trim().length > 500) return setError("Las observaciones no pueden superar 500 caracteres.");
    if (!acceptedTerms) return setError("Debes aceptar las condiciones de compra para continuar.");

    setSubmitting(true);
    const shippingAddress = requiresDelivery ? {
      address: neighborhood.trim() ? address.trim() + " — Barrio: " + neighborhood.trim() : address.trim(),
      city: city.trim(),
      phone: phone.trim(),
    } : undefined;

    try {
      const res = await createOrder({
        clientId: dbUser?.id,
        customerName: finalName,
        customerEmail: finalEmail,
        items: items.map((item) => ({ variantId: item.variantId, quantity: item.quantity, unitPrice: item.price })),
        paymentMethod,
        totalAmount: totalPrice,
        shippingAddress,
        notes: notes.trim() || undefined,
      });

      if (res.success) {
        setLastTrackingCode(res.trackingCode ?? "");
        if (paymentMethod === "WOMPI") {
          if (!res.checkoutUrl) {
            setError("El pedido no devolvió una dirección válida para el pago. Contacta a soporte antes de volver a intentarlo.");
            return;
          }
          clearCart();
          resetCheckout();
          window.location.assign(res.checkoutUrl);
          return;
        }
        setSuccess("Pedido " + (res.trackingCode ?? "") + " creado correctamente. Guarda este código para consultar el estado en Rastrear.");
        clearCart();
        resetCheckout();
      } else {
        setError(res.error ?? "No se pudo crear el pedido. Revisa los datos e inténtalo nuevamente.");
      }
    } catch (checkoutError) {
      console.error("No se pudo completar el checkout:", checkoutError);
      setError("No se pudo completar el pedido por un problema de conexión. No vuelvas a enviarlo hasta revisar si quedó registrado.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="relative flex h-10 items-center gap-2 rounded-2xl border border-slate-700/80 bg-[#0e1525] px-3 text-white shadow-lg transition-all hover:border-[#b6f23a]/60 hover:bg-slate-800 active:scale-95 sm:px-5"
        aria-label={"Abrir carrito" + (totalCount ? ", " + totalCount + " productos" : "")}
      >
        <ShoppingBag size={17} className="text-[#b6f23a]" />
        <span className="hidden text-xs font-extrabold uppercase tracking-wide sm:inline">Carrito</span>
        {totalCount > 0 && (
          <span className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-[#b6f23a] px-1 text-[10px] font-black text-slate-950 shadow">
            {totalCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Carrito y checkout">
          <button type="button" className="absolute inset-0 bg-black/70 backdrop-blur-xs" aria-label="Cerrar carrito" onClick={() => setIsOpen(false)} />
          <aside className="relative flex h-dvh w-full max-w-lg flex-col overflow-hidden bg-white text-slate-900 shadow-2xl">
            <header className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-4 sm:px-6">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600">Orígenes Kicks</p>
                <h2 className="text-lg font-black uppercase italic tracking-tight text-slate-950 sm:text-xl">Carrito y compra</h2>
              </div>
              <button type="button" onClick={() => setIsOpen(false)} className="rounded-full p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-950" aria-label="Cerrar carrito">
                <X size={20} />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto">
              <section className="border-b border-slate-200 px-4 py-4 sm:px-6 sm:py-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Resumen</p>
                    <p className="text-sm font-bold text-slate-900">{totalCount} producto{totalCount === 1 ? "" : "s"}</p>
                  </div>
                  <span className="text-lg font-black text-slate-950">${totalPrice.toLocaleString("es-CO")}</span>
                </div>
                <div className="space-y-3">
                  {items.length === 0 ? (
                    <p className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-sm font-medium text-slate-500">
                      El carrito está vacío. Elige un par que te guste para empezar.
                    </p>
                  ) : (
                    items.map((item) => (
                      <div key={item.variantId} className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
                        {item.image ? (
                          <PublicImage src={item.image} alt={item.name} width={64} height={64} className="h-16 w-16 shrink-0 rounded-xl bg-white object-contain p-1" sizes="64px" />
                        ) : (
                          <div className="h-16 w-16 shrink-0 rounded-xl bg-slate-200" aria-hidden="true" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-black text-slate-900">{item.name}</p>
                          <p className="mt-1 text-[10px] font-bold uppercase text-slate-500">Talla {item.size} · {item.color}</p>
                          <p className="mt-1 text-sm font-black text-slate-950">${item.price.toLocaleString("es-CO")} · Cant. {item.quantity}</p>
                        </div>
                        <button type="button" onClick={() => removeItem(item.variantId)} className="self-start rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={"Eliminar " + item.name}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </section>

              {lastTrackingCode && items.length === 0 && (
                <section className="mx-4 my-5 rounded-3xl border-2 border-emerald-200 bg-emerald-50 p-5 text-center sm:mx-6">
                  <p className="text-[10px] font-black uppercase tracking-widest text-emerald-700">Pedido creado</p>
                  <p className="mt-2 text-2xl font-black tracking-widest text-slate-950">{lastTrackingCode}</p>
                  <p className="mt-2 text-xs font-medium text-emerald-950">Guarda este código. No necesitas crear cuenta para consultar su estado.</p>
                  <a href="/posventa" className="mt-4 inline-flex rounded-xl bg-slate-950 px-5 py-3 text-xs font-black uppercase text-[#b6f23a] hover:bg-slate-800">
                    Rastrear pedido
                  </a>
                </section>
              )}

              {items.length > 0 && (
                <section className="space-y-5 px-4 py-5 sm:px-6">
                  {user && dbUser ? (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-slate-500">Cliente</p>
                      <p className="text-sm font-black text-slate-900">{dbUser.name || "Cliente"}</p>
                      <p className="text-xs text-slate-600">{user.email}</p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <p className="text-sm font-black uppercase text-emerald-950">Tus datos</p>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                        Sin registro ni contraseñas. Solo necesitamos tu nombre y correo para enviarte el código de seguimiento.
                      </p>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} autoComplete="name" placeholder="Nombre completo" className="w-full rounded-xl border border-emerald-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900" />
                        <input value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} type="email" autoComplete="email" placeholder="Correo electrónico" className="w-full rounded-xl border border-emerald-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900" />
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="mb-3 flex items-center gap-2"><Truck size={17} className="text-emerald-600" /><h3 className="text-sm font-black uppercase italic text-slate-900">Datos de entrega</h3></div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ciudad" className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-600" />
                      <input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} placeholder="Barrio" className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-600" />
                    </div>
                    <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Dirección exacta y complemento" className="mt-3 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-600" />
                    <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="WhatsApp / teléfono de contacto" className="mt-3 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-600" />
                  </div>

                  <div>
                    <div className="mb-3 flex items-center gap-2"><CreditCard size={17} className="text-emerald-600" /><h3 className="text-sm font-black uppercase italic text-slate-900">Forma de pago</h3></div>
                    <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-bold text-slate-950 outline-none transition focus:border-emerald-600">
                      <option value="WOMPI">Wompi — pago en línea</option>
                      <option value="TRANSFERENCIA">Transferencia — Nequi / Daviplata</option>
                      <option value="CONTRA_ENTREGA_MEDELLIN">Contra-entrega — Medellín</option>
                      <option value="EFECTIVO">Pago en tienda física</option>
                    </select>
                    <div className="mt-3 rounded-xl bg-slate-100 p-3 text-xs leading-relaxed text-slate-600">
                      {paymentMethod === "WOMPI"
                        ? "Serás dirigido al Checkout seguro de Wompi para completar el pago."
                        : paymentMethod === "CONTRA_ENTREGA_MEDELLIN"
                          ? "Pagas al recibir el par en la puerta de tu casa."
                          : paymentMethod === "TRANSFERENCIA"
                            ? "Luego de reservar, te enviamos los datos de Nequi/Daviplata."
                            : "Finalizas la compra directamente en nuestra sede física."}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-[10px] font-black uppercase tracking-widest text-slate-500">Observaciones del pedido</label>
                    <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={3} placeholder="Apartamento, portería o indicaciones adicionales" className="w-full resize-none rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-600" />
                    <p className="mt-1 text-right text-[10px] text-slate-400">{notes.length}/500</p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex gap-3">
                      <ShieldCheck size={20} className="mt-0.5 shrink-0 text-emerald-600" />
                      <div>
                        <p className="text-xs font-black uppercase text-slate-900">Condiciones de compra</p>
                        <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-slate-600">
                          <li>• Reserva durante 24 horas.</li>
                          <li>• Precio y stock se validan al confirmar.</li>
                          <li>• Una reserva vencida libera el inventario automáticamente.</li>
                        </ul>
                      </div>
                    </div>
                    <label className="mt-4 flex cursor-pointer items-start gap-3 border-t border-slate-200 pt-4">
                      <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" />
                      <span className="text-xs font-semibold leading-relaxed text-slate-700">Acepto las condiciones de compra y el uso de mis datos para gestionar este pedido.</span>
                    </label>
                  </div>

                  {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">{error}</div>}
                  {success && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><div className="flex gap-2"><CheckCircle2 size={18} className="shrink-0 text-emerald-600" /><p className="text-xs font-bold leading-relaxed text-emerald-800">{success}</p></div></div>}

                  <div className="border-t border-slate-200 pt-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-slate-500">Total del pedido</span>
                      <span className="text-2xl font-black text-slate-950">${totalPrice.toLocaleString("es-CO")}</span>
                    </div>
                    <Button disabled={submitting} className="w-full rounded-2xl bg-gradient-to-r from-[#b6f23a] to-emerald-400 py-4 text-sm font-black uppercase tracking-wide text-slate-950 hover:brightness-105 shadow-lg" onClick={handleCheckout}>
                      {submitting ? "Procesando pedido..." : "Confirmar pedido"}
                    </Button>
                    <p className="mt-3 flex items-center justify-center gap-2 text-center text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      <MapPin size={12} /> No necesitas cuenta para comprar
                    </p>
                  </div>
                </section>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
