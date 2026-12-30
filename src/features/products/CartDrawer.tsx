"use client";
import React from "react";
import Link from "next/link";
import { useCartStore } from "@/stores/useCartStore";
import { Button } from "@/components/ui/Button";
import { createOrder } from "@/lib/actions";
import { useAuth } from "@/contexts/AuthContext";
import { ShoppingBag, Trash2, X, CheckCircle2, ShieldCheck, MapPin, CreditCard, Truck, ArrowRight, MessageCircle } from "lucide-react";
import { PublicImage } from "@/components/ui/PublicImage";

export const CartDrawer: React.FC = () => {
  const { items, removeItem, clearCart, getTotalPrice } = useCartStore();
  const { user, dbUser } = useAuth();
  const [isOpen, setIsOpen] = React.useState(false);
  const [paymentMethod, setPaymentMethod] = React.useState("TRANSFERENCIA");
  const [carrierPreference, setCarrierPreference] = React.useState<"COORDINADORA" | "SERVIENTREGA" | "TCC" | "SIN_PREFERENCIA">("SIN_PREFERENCIA");
  const [address, setAddress] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [city, setCity] = React.useState("Medellín");
  const [neighborhood, setNeighborhood] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [acceptedTerms, setAcceptedTerms] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [customerName, setCustomerName] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [billingDocumentType, setBillingDocumentType] = React.useState("CC");
  const [billingDocumentNumber, setBillingDocumentNumber] = React.useState("");
  const [lastTrackingCode, setLastTrackingCode] = React.useState("");
  const [lastWhatsAppLink, setLastWhatsAppLink] = React.useState("");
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
    setCarrierPreference("SIN_PREFERENCIA");
    setNotes("");
    setAcceptedTerms(false);
    setCustomerName("");
    setCustomerEmail("");
    setBillingDocumentType("CC");
    setBillingDocumentNumber("");
    setError("");
  };

  const handleCheckout = async () => {
    setError("");
    setSuccess("");
    const finalName = (customerName || dbUser?.name || "").trim();
    const finalEmail = (customerEmail || user?.email || "").trim().toLowerCase();
    const finalPhone = phone.trim();
    const finalDocumentNumber = billingDocumentNumber.trim().toUpperCase();
    if (finalName.length < 2) return setError("Completa el nombre del cliente.");
    if (!finalEmail || !/^\S+@\S+\.\S+$/.test(finalEmail)) return setError("Ingresa un correo válido.");
    if (!/^\+?[0-9\s()-]{7,20}$/.test(finalPhone)) return setError("Ingresa un teléfono o WhatsApp válido.");
    if (!["CC", "NIT", "CE", "PASAPORTE", "TI"].includes(billingDocumentType)) return setError("Selecciona el tipo de documento.");
    if (!/^[A-Z0-9.-]{5,20}$/.test(finalDocumentNumber)) return setError("Ingresa un número de documento válido.");
    if (items.length === 0) return setError("El carrito está vacío.");
    if (new Set(items.map((item) => item.storeId).filter(Boolean)).size > 1) {
      return setError("El carrito puede incluir productos de una sola tienda. Retira los productos de otra tienda para continuar.");
    }
    if (requiresDelivery && (!address.trim() || !city.trim())) return setError("Completa ciudad y dirección para coordinar la entrega.");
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
        customerPhone: finalPhone,
        billingDocumentType,
        billingDocumentNumber: finalDocumentNumber,
        items: items.map((item) => ({ variantId: item.variantId, quantity: item.quantity, unitPrice: item.price })),
        paymentMethod,
        carrierPreference: paymentMethod === "CONTRA_ENTREGA_NACIONAL" ? carrierPreference : undefined,
        totalAmount: totalPrice,
        shippingAddress,
        notes: notes.trim() || undefined,
      });

      if (res.success) {
        setLastTrackingCode(res.trackingCode ?? "");
        setLastWhatsAppLink(res.whatsappLink ?? "");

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
        setSuccess("Pedido " + (res.trackingCode ?? "") + " creado correctamente. Tu reserva por 24h está activa.");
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
            {/* Header Profesional con botón de cierre claro */}
            <header className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-slate-950 px-4 py-4 text-white sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#b6f23a] text-slate-950 font-black">
                  <ShoppingBag size={20} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#b6f23a]">Orígenes Kicks</p>
                  <h2 className="text-base font-black uppercase italic tracking-tight text-white sm:text-lg">
                    Carrito de Compras
                  </h2>
                </div>
              </div>

              {/* Botón Salir / Cerrar bien claro */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700 hover:text-white"
                aria-label="Cerrar ventana de carrito"
              >
                <X size={16} />
                <span>Salir</span>
              </button>
            </header>

            {/* Cuerpo desplegable */}
            <div className="flex-1 overflow-y-auto">
              <section className="border-b border-slate-200 px-4 py-4 sm:px-6 sm:py-5">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Resumen de Selección</p>
                    <p className="text-sm font-bold text-slate-900">{totalCount} producto{totalCount === 1 ? "" : "s"}</p>
                  </div>
                  <span className="text-lg font-black text-slate-950">${totalPrice.toLocaleString("es-CO")}</span>
                </div>

                <div className="space-y-3">
                  {items.length === 0 ? (
                    <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-6 text-center space-y-3">
                      <ShoppingBag size={36} className="mx-auto text-slate-400" />
                      <div>
                        <p className="text-sm font-black uppercase text-slate-800">El carrito está vacío</p>
                        <p className="text-xs text-slate-500 mt-0.5">Explora el catálogo y elige el par que más te guste.</p>
                      </div>
                      <div className="pt-2 flex justify-center gap-2">
                        <Link
                          href="/products"
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-black uppercase text-[#b6f23a] hover:bg-slate-800"
                        >
                          Ir a la Tienda <ArrowRight size={14} />
                        </Link>
                        <button
                          onClick={() => setIsOpen(false)}
                          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                        >
                          Cerrar
                        </button>
                      </div>
                    </div>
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
                <section className="mx-4 my-5 rounded-3xl border-2 border-emerald-200 bg-emerald-50 p-5 text-center sm:mx-6 space-y-3">
                  <p className="text-[10px] font-black uppercase tracking-widest text-emerald-700">Pedido Creado con Éxito</p>
                  <p className="text-2xl font-black tracking-widest text-slate-950">{lastTrackingCode}</p>
                  <p className="text-xs font-medium text-emerald-950 leading-relaxed">
                    Tu reserva de 24h quedó registrada. {lastWhatsAppLink ? "Abre WhatsApp para enviar los datos del pedido a la tienda." : "El WhatsApp de la tienda aún no está configurado; conserva tu código para consultarlo."}
                  </p>
                  <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
                    {lastWhatsAppLink && (
                      <a
                        href={lastWhatsAppLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs font-black uppercase text-white hover:bg-emerald-700 shadow-md"
                      >
                        <MessageCircle size={16} /> Enviar verificación y pedido
                      </a>
                    )}
                    <a
                      href="/posventa"
                      className="inline-flex items-center justify-center rounded-xl bg-slate-950 px-5 py-3 text-xs font-black uppercase text-[#b6f23a] hover:bg-slate-800"
                    >
                      Rastrear Pedido
                    </a>
                  </div>
                </section>
              )}

              {items.length > 0 && (
                <section className="space-y-5 px-4 py-5 sm:px-6">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <p className="text-sm font-black uppercase text-emerald-950">Datos para el pedido y la factura</p>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-900">Usaremos estos datos para registrar la compra y preparar el soporte de facturación.</p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <input value={customerName || dbUser?.name || ""} onChange={(e) => setCustomerName(e.target.value)} autoComplete="name" placeholder="Nombre completo / razón social" className="w-full rounded-xl border border-emerald-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900" />
                      <input value={customerEmail || user?.email || ""} onChange={(e) => setCustomerEmail(e.target.value)} type="email" autoComplete="email" placeholder="Correo electrónico" className="w-full rounded-xl border border-emerald-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900" />
                      <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="WhatsApp / teléfono de contacto" className="w-full rounded-xl border border-emerald-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900 sm:col-span-2" />
                      <select value={billingDocumentType} onChange={(e) => setBillingDocumentType(e.target.value)} className="w-full rounded-xl border border-emerald-200 bg-white p-3 text-sm text-slate-900 outline-none focus:border-slate-900">
                        <option value="CC">Cédula de ciudadanía</option>
                        <option value="NIT">NIT</option>
                        <option value="CE">Cédula de extranjería</option>
                        <option value="PASAPORTE">Pasaporte</option>
                        <option value="TI">Tarjeta de identidad</option>
                      </select>
                      <input value={billingDocumentNumber} onChange={(e) => setBillingDocumentNumber(e.target.value)} autoComplete="off" inputMode="text" placeholder="Número de documento" className="w-full rounded-xl border border-emerald-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900" />
                    </div>
                  </div>

                  <div>
                    <div className="mb-3 flex items-center gap-2"><Truck size={17} className="text-emerald-600" /><h3 className="text-sm font-black uppercase italic text-slate-900">Dirección de Entrega</h3></div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ciudad" className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-600" />
                      <input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} placeholder="Barrio" className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-600" />
                    </div>
                    <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Dirección exacta y complemento" className="mt-3 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-600" />
                    <p className="mt-3 text-xs text-slate-500">El teléfono de contacto se registra en los datos de facturación.</p>
                  </div>

                  <div>
                    <div className="mb-3 flex items-center gap-2"><CreditCard size={17} className="text-emerald-600" /><h3 className="text-sm font-black uppercase italic text-slate-900">Forma de Pago</h3></div>
                    <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-bold text-slate-950 outline-none transition focus:border-emerald-600">
                      <option value="WOMPI">Wompi — tarjeta / PSE / Nequi online</option>
                      <option value="TRANSFERENCIA">Transferencia directa — Nequi / Daviplata</option>
                      <option value="CONTRA_ENTREGA_MEDELLIN">Contraentrega — Medellín y Valle de Aburrá</option>
                      <option value="CONTRA_ENTREGA_NACIONAL">Contraentrega nacional — paga al recibir</option>
                      <option value="EFECTIVO">Pago en tienda física</option>
                    </select>
                  </div>

                  {paymentMethod === "CONTRA_ENTREGA_NACIONAL" && (
                    <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                      <div>
                        <p className="text-sm font-black uppercase text-emerald-950">Transportadora preferida</p>
                        <p className="mt-1 text-xs leading-relaxed text-emerald-900">Selecciona una preferencia. Orígenes Kicks verificará cobertura, disponibilidad del recaudo y tarifa antes de autorizar el despacho.</p>
                      </div>
                      <select value={carrierPreference} onChange={(e) => setCarrierPreference(e.target.value as "COORDINADORA" | "SERVIENTREGA" | "TCC" | "SIN_PREFERENCIA")} className="w-full rounded-xl border border-emerald-300 bg-white p-3 text-sm font-bold text-slate-950 outline-none focus:border-emerald-600">
                        <option value="SIN_PREFERENCIA">La que tenga cobertura y contraentrega</option>
                        <option value="COORDINADORA">Coordinadora</option>
                        <option value="SERVIENTREGA">Servientrega</option>
                        <option value="TCC">TCC</option>
                      </select>
                      <p className="text-xs font-semibold leading-relaxed text-emerald-950">El envío se cotiza según el destino. Te confirmaremos el valor total por WhatsApp. No despacharemos sin tu confirmación.</p>
                    </div>
                  )}

                  <div>
                    <label className="mb-2 block text-[10px] font-black uppercase tracking-widest text-slate-500">Observaciones (Opcional)</label>
                    <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={2} placeholder="Indicaciones de entrega, piso, portería..." className="w-full resize-none rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-600" />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" />
                      <span className="text-xs font-semibold leading-relaxed text-slate-700">Acepto las condiciones de compra y reserva por 24h.</span>
                    </label>
                  </div>

                  {success && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><div className="flex gap-2"><CheckCircle2 size={18} className="shrink-0 text-emerald-600" /><p className="text-xs font-bold leading-relaxed text-emerald-800">{success}</p></div></div>}
                </section>
              )}
            </div>

            {/* STICKY FOOTER FIJO: SIEMPRE VISIBLE CON BOTÓN DE COMPRAR Y SALIR */}
            {items.length > 0 && (
              <footer className="shrink-0 border-t border-slate-200 bg-white p-4 shadow-[0_-8px_20px_rgba(0,0,0,0.08)] sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">{paymentMethod === "CONTRA_ENTREGA_NACIONAL" ? "Subtotal zapatos · envío por cotizar" : "Total a Pagar"}</span>
                  <span className="text-2xl font-black text-slate-950">${totalPrice.toLocaleString("es-CO")}</span>
                </div>

                <div className="flex flex-col gap-2">
                  {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">{error}</div>}
                  <Button
                    disabled={submitting}
                    className="w-full rounded-2xl bg-gradient-to-r from-[#b6f23a] to-emerald-400 py-4 text-sm font-black uppercase tracking-wider text-slate-950 shadow-lg hover:brightness-105 active:scale-[0.99] disabled:opacity-50"
                    onClick={handleCheckout}
                  >
                    {submitting ? "Procesando Pedido..." : paymentMethod === "CONTRA_ENTREGA_NACIONAL" ? "SOLICITAR CONTRAENTREGA" : "🛒 CONFIRMAR COMPRA Y PAGAR"}
                  </Button>

                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 py-2.5 text-xs font-bold uppercase text-slate-700 hover:bg-slate-200"
                  >
                    Seguir comprando / Salir
                  </button>
                </div>
              </footer>
            )}
          </aside>
        </div>
      )}
    </>
  );
};
