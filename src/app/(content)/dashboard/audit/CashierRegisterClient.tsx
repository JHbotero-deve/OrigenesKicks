"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Search, ShoppingCart, Plus, Minus, Trash2, CheckCircle2, DollarSign, CreditCard, Smartphone, Store, Receipt, Loader2, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createPosSale, type PosItemInput } from "@/lib/actions/pos-sale";

type VariantPOS = {
  id: string;
  size: string | null;
  color: string | null;
  stock: number;
  price: number | null;
};

type ProductPOS = {
  id: string;
  name: string;
  category: string;
  price: number;
  imageUrl: string | null;
  variants: VariantPOS[];
};

type CartItem = {
  variantId: string;
  productId: string;
  name: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
};

export default function CashierRegisterClient({
  stores,
  selectedStoreId,
  selectedStoreName,
  initialProducts,
  isOwner,
}: {
  stores: Array<{ id: string; name: string }>;
  selectedStoreId: string;
  selectedStoreName: string;
  initialProducts: ProductPOS[];
  isOwner: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("TODOS");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"EFECTIVO" | "NEQUI" | "DATAFONO">("EFECTIVO");
  const [cashReceived, setCashReceived] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successReceipt, setSuccessReceipt] = useState<{ trackingCode: string; totalAmount: number; invoiceId: string } | null>(null);

  const categories = useMemo(() => {
    const set = new Set(initialProducts.map((p) => p.category));
    return ["TODOS", ...Array.from(set)];
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    return initialProducts.filter((p) => {
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase());
      const matchCat = selectedCategory === "TODOS" || p.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [initialProducts, search, selectedCategory]);

  const addToCart = (product: ProductPOS, variant: VariantPOS) => {
    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.variantId === variant.id);
      if (existingIndex > -1) {
        const item = prev[existingIndex];
        if (item.quantity >= variant.stock) return prev;
        const copy = [...prev];
        copy[existingIndex] = { ...item, quantity: item.quantity + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          variantId: variant.id,
          productId: product.id,
          name: product.name,
          size: variant.size || "Única",
          color: variant.color || "Estándar",
          unitPrice: variant.price ?? product.price,
          quantity: 1,
          maxStock: variant.stock,
        },
      ];
    });
  };

  const updateQuantity = (variantId: string, delta: number) => {
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.variantId !== variantId) return item;
          const newQty = item.quantity + delta;
          if (newQty <= 0) return null;
          if (newQty > item.maxStock) return item;
          return { ...item, quantity: newQty };
        })
        .filter(Boolean) as CartItem[];
    });
  };

  const removeFromCart = (variantId: string) => {
    setCart((prev) => prev.filter((item) => item.variantId !== variantId));
  };

  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  }, [cart]);

  const cashNum = parseFloat(cashReceived) || 0;
  const changeDue = Math.max(0, cashNum - subtotal);

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setError("El ticket de caja está vacío.");
      return;
    }
    if (paymentMethod === "EFECTIVO" && cashNum < subtotal) {
      setError("El efectivo recibido es menor al total de la venta.");
      return;
    }

    setLoading(true);
    setError(null);

    const itemsInput: PosItemInput[] = cart.map((i) => ({
      variantId: i.variantId,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      productName: i.name,
      size: i.size,
      color: i.color,
    }));

    const res = (await createPosSale({
      storeId: selectedStoreId,
      customerName: customerName.trim() || undefined,
      paymentMethod,
      items: itemsInput,
    })) as { success: true; trackingCode: string; totalAmount: number; invoiceId: string } | { success: false; error?: string };

    setLoading(false);

    if (!res.success) {
      setError(res.error || "No se pudo procesar la venta en caja.");
      return;
    }

    setSuccessReceipt({
      trackingCode: res.trackingCode,
      totalAmount: res.totalAmount,
      invoiceId: res.invoiceId,
    });
  };

  const resetRegister = () => {
    setCart([]);
    setCustomerName("");
    setCashReceived("");
    setSuccessReceipt(null);
    router.refresh();
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-8 font-sans text-white">
      {/* Cabecera Caja Registradora */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block rounded-full border border-[#cca758]/30 bg-[#cca758]/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[#cca758]">
              Punto de Venta · Caja Registradora
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-[10px] font-black uppercase text-emerald-400">
              <Store size={12} /> {selectedStoreName}
            </span>
          </div>
          <h1 className="mt-2 text-2xl md:text-3xl font-black uppercase tracking-tight text-white flex items-center gap-3">
            <Receipt className="text-[#cca758]" size={32} />
            Terminal de Caja Rápida
          </h1>
          <p className="text-xs text-slate-400 font-medium mt-1">Registra ventas presenciales, controla stock al instante y genera tickets.</p>
        </div>

        {isOwner && stores.length > 1 && (
          <form action="/dashboard/audit" method="get" className="flex items-center gap-2 bg-[#0e1525] border border-slate-800 p-2.5 rounded-2xl">
            <label htmlFor="storeId" className="text-[11px] font-bold uppercase text-slate-300">Tienda:</label>
            <select
              id="storeId"
              name="storeId"
              defaultValue={selectedStoreId}
              onChange={(e) => e.target.form?.submit()}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-[#cca758]"
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </form>
        )}
      </div>

      {successReceipt ? (
        <div className="mx-auto max-w-lg rounded-[2rem] border-2 border-emerald-500/45 bg-[#0e1525] p-8 text-center shadow-2xl space-y-6">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-emerald-500/25 text-emerald-300 border border-emerald-500/40">
            <CheckCircle2 size={36} />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">¡Venta cobrada con éxito!</span>
            <h2 className="mt-1 font-['Space_Grotesk'] text-3xl font-black uppercase text-white">Ticket #{successReceipt.trackingCode}</h2>
            <p className="mt-2 text-xs text-slate-400">El inventario de la tienda ha sido actualizado y la venta quedó registrada.</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#090e1a] p-4 text-left space-y-2 text-xs">
            <div className="flex justify-between font-bold text-slate-300">
              <span>Total cobrado:</span>
              <span className="text-base font-black text-[#cca758]">
                ${successReceipt.totalAmount.toLocaleString("es-CO")} COP
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Método de pago:</span>
              <span className="uppercase text-white font-bold">{paymentMethod}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Tienda:</span>
              <span className="text-white font-bold">{selectedStoreName}</span>
            </div>
          </div>

          <div className="space-y-3">
            <a
              href={`/api/invoice/${successReceipt.invoiceId}`}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center rounded-xl bg-[#cca758] py-3 text-xs font-black uppercase text-slate-950 hover:brightness-105 transition font-bold"
            >
              📄 Ver / Imprimir Factura Oficial
            </a>
            <div className="flex gap-3">
              <Button type="button" onClick={() => window.print()} className="w-full">Imprimir Ticket</Button>
              <Button type="button" variant="outline" onClick={resetRegister} className="w-full">Nueva Venta</Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-6">
          {/* SECCIÓN IZQUIERDA: CATÁLOGO DE PRODUCTOS EN TIENDA */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between rounded-2xl border border-slate-800 bg-[#0e1525] p-4 shadow-xl">
              <div className="relative w-full sm:w-72">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar modelo, color..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#090e1a] py-2.5 pl-10 pr-4 text-xs font-bold text-white placeholder:text-slate-500 outline-none focus:border-[#cca758]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-xl px-3 py-1.5 text-[11px] font-black uppercase transition-all ${
                      selectedCategory === cat
                        ? "bg-[#cca758] text-slate-950 shadow-md"
                        : "border border-slate-800 bg-[#090e1a] text-slate-400 hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[600px] overflow-y-auto pr-1">
              {filteredProducts.length === 0 ? (
                <div className="col-span-full rounded-2xl border border-dashed border-slate-800 bg-[#0e1525] p-12 text-center text-slate-400 text-xs">
                  No hay productos con stock disponible en esta tienda.
                </div>
              ) : (
                filteredProducts.map((product) => (
                  <div key={product.id} className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0e1525] p-3 shadow-lg hover:border-slate-700 transition">
                    <div>
                      {product.imageUrl ? (
                        <div className="relative h-28 w-full overflow-hidden rounded-xl bg-slate-900 mb-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain p-1" />
                        </div>
                      ) : (
                        <div className="flex h-28 w-full items-center justify-center rounded-xl bg-slate-900 mb-2 text-slate-600 text-[10px] font-bold uppercase">Sin Foto</div>
                      )}
                      <p className="font-['Space_Grotesk'] text-xs font-black uppercase text-white line-clamp-1">{product.name}</p>
                      <p className="text-[11px] font-black text-[#cca758] mt-0.5">${(product.price).toLocaleString("es-CO")}</p>
                    </div>

                    <div className="mt-3 space-y-1.5 border-t border-slate-800/80 pt-2">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Tallas con stock:</p>
                      <div className="flex flex-wrap gap-1">
                        {product.variants.filter((v) => v.stock > 0).map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => addToCart(product, v)}
                            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-black text-white hover:border-[#cca758] hover:bg-[#cca758] hover:text-slate-950 transition"
                            title={`Color: ${v.color || "N/A"} · Stock: ${v.stock}`}
                          >
                            {v.size} <span className="text-[9px] opacity-70">({v.stock})</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* SECCIÓN DERECHA: TICKET DE CAJA REAL (CARRITO Y COBRO) */}
          <div className="flex flex-col rounded-[1.75rem] border border-slate-800 bg-[#0e1525] p-5 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="font-['Space_Grotesk'] text-lg font-black uppercase tracking-tight text-white flex items-center gap-2">
                <ShoppingCart size={18} className="text-[#cca758]" /> Ticket de Caja
              </h2>
              <span className="rounded-full bg-[#131d33] border border-slate-700 px-2.5 py-0.5 text-[10px] font-bold text-slate-300">
                {cart.reduce((acc, i) => acc + i.quantity, 0)} ítems
              </span>
            </div>

            {/* Lista de productos en el ticket */}
            <div className="flex-1 max-h-64 overflow-y-auto space-y-2.5 pr-1">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500 text-xs">
                  <ShoppingCart size={32} className="mb-2 opacity-30" />
                  Haz clic en las tallas del catálogo para agregarlas al ticket.
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.variantId} className="flex items-center justify-between rounded-xl bg-[#090e1a] p-3 text-xs border border-slate-800">
                    <div className="min-w-0 flex-1 pr-2">
                      <p className="font-black text-white truncate">{item.name}</p>
                      <p className="text-[10px] text-slate-400">Talla: {item.size} · Color: {item.color}</p>
                      <p className="text-[10px] font-bold text-[#cca758] mt-0.5">${(item.unitPrice * item.quantity).toLocaleString("es-CO")}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center rounded-lg border border-slate-700 bg-slate-900">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, -1)}
                          className="px-2 py-1 text-slate-300 hover:text-white"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="px-2 font-bold text-white text-xs">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, 1)}
                          className="px-2 py-1 text-slate-300 hover:text-white"
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.variantId)}
                        className="text-rose-400 hover:text-rose-300 p-1"
                        title="Quitar"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Datos del Cliente y Método de Pago */}
            <div className="space-y-3.5 border-t border-slate-800 pt-4">
              <label className="block">
                <span className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1 mb-1">
                  <User size={12} /> Nombre del cliente (opcional)
                </span>
                <input
                  type="text"
                  placeholder="Ej. Juan Pérez"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#090e1a] px-3 py-2 text-xs font-bold text-white outline-none focus:border-[#cca758]"
                />
              </label>

              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1.5">Método de pago</span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("EFECTIVO")}
                    className={`flex flex-col items-center justify-center rounded-xl p-2.5 text-[10px] font-black uppercase transition-all ${
                      paymentMethod === "EFECTIVO"
                        ? "bg-[#cca758] text-slate-950 shadow-md border border-[#cca758]"
                        : "border border-slate-800 bg-[#090e1a] text-slate-300 hover:bg-slate-900"
                    }`}
                  >
                    <DollarSign size={16} className="mb-1" /> Efectivo
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("NEQUI")}
                    className={`flex flex-col items-center justify-center rounded-xl p-2.5 text-[10px] font-black uppercase transition-all ${
                      paymentMethod === "NEQUI"
                        ? "bg-cyan-400 text-slate-950 shadow-md border border-cyan-400"
                        : "border border-slate-800 bg-[#090e1a] text-slate-300 hover:bg-slate-900"
                    }`}
                  >
                    <Smartphone size={16} className="mb-1" /> Nequi / QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("DATAFONO")}
                    className={`flex flex-col items-center justify-center rounded-xl p-2.5 text-[10px] font-black uppercase transition-all ${
                      paymentMethod === "DATAFONO"
                        ? "bg-violet-400 text-slate-950 shadow-md border border-violet-400"
                        : "border border-slate-800 bg-[#090e1a] text-slate-300 hover:bg-slate-900"
                    }`}
                  >
                    <CreditCard size={16} className="mb-1" /> Datáfono
                  </button>
                </div>
              </div>

              {paymentMethod === "EFECTIVO" && (
                <div className="space-y-1.5 rounded-xl border border-slate-800 bg-[#090e1a] p-3 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Efectivo recibido:</span>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      placeholder="0"
                      value={cashReceived}
                      onChange={(e) => setCashReceived(e.target.value)}
                      className="w-28 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-right font-bold text-white outline-none focus:border-[#cca758]"
                    />
                  </div>
                  <div className="flex justify-between font-bold text-slate-200 border-t border-slate-800 pt-1.5">
                    <span>Cambio a devolver:</span>
                    <span className={`font-black ${changeDue > 0 ? "text-emerald-400" : "text-white"}`}>
                      ${changeDue.toLocaleString("es-CO")} COP
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Totales y Botón Cobrar */}
            <div className="space-y-3 border-t border-slate-800 pt-4">
              <div className="flex justify-between items-center text-sm font-bold text-slate-300">
                <span>Total a Pagar:</span>
                <span className="font-['Space_Grotesk'] text-2xl font-black text-[#cca758]">
                  ${subtotal.toLocaleString("es-CO")} COP
                </span>
              </div>

              {error && (
                <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-center text-xs font-black uppercase text-rose-300">
                  {error}
                </p>
              )}

              <Button
                type="button"
                disabled={loading || cart.length === 0}
                onClick={handleCheckout}
                className="w-full rounded-2xl bg-gradient-to-r from-[#cca758] to-emerald-400 py-4 text-xs font-black uppercase tracking-wider text-slate-950 shadow-xl hover:brightness-105 disabled:opacity-50"
              >
                {loading ? <Loader2 className="animate-spin mx-auto" size={18} /> : `💳 COBRAR VENTA ($${subtotal.toLocaleString("es-CO")})`}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
