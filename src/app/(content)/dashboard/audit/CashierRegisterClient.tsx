"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  DollarSign,
  CreditCard,
  Smartphone,
  Store,
  Receipt,
  Loader2,
  User,
  Filter,
  Grid,
  List,
  Printer,
  FileText,
  Package,
  AlertTriangle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createPosSale, type PosItemInput } from "@/lib/actions/pos-sale";
import { PublicImage } from "@/components/ui/PublicImage";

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
  const [onlyInStock, setOnlyInStock] = useState(true);
  const [viewMode, setViewMode] = useState<"GRID" | "LIST">("GRID");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerDocument, setCustomerDocument] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"EFECTIVO" | "NEQUI" | "DATAFONO">("EFECTIVO");
  const [cashReceived, setCashReceived] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successReceipt, setSuccessReceipt] = useState<{
    trackingCode: string;
    totalAmount: number;
    invoiceId: string;
    invoiceNumber: string;
    date: string;
    customerName: string;
    customerPhone: string;
    customerDocument: string;
  } | null>(null);

  const categories = useMemo(() => {
    const set = new Set(initialProducts.map((p) => p.category || "Calzado"));
    return ["TODOS", ...Array.from(set)];
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    return initialProducts.filter((p) => {
      const matchSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.category || "").toLowerCase().includes(search.toLowerCase()) ||
        p.variants.some((v) => `${v.size || ""} ${v.color || ""}`.toLowerCase().includes(search.toLowerCase()));
      const matchCat = selectedCategory === "TODOS" || p.category === selectedCategory;
      const hasStock = p.variants.some((v) => v.stock > 0);
      const matchStock = !onlyInStock || hasStock;
      return matchSearch && matchCat && matchStock;
    });
  }, [initialProducts, search, selectedCategory, onlyInStock]);

  const totalCatalogItems = initialProducts.length;
  const inStockItemsCount = useMemo(
    () => initialProducts.filter((p) => p.variants.some((v) => v.stock > 0)).length,
    [initialProducts],
  );

  const addToCart = (product: ProductPOS, variant: VariantPOS) => {
    if (variant.stock <= 0) return;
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

  const clearCart = () => {
    setCart([]);
    setError(null);
  };

  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  }, [cart]);

  const cashNum = parseFloat(cashReceived) || 0;
  const changeDue = Math.max(0, cashNum - subtotal);

  const addQuickCash = (amount: number) => {
    setCashReceived((prev) => {
      const current = parseFloat(prev) || 0;
      return String(current + amount);
    });
  };

  const setExactCash = () => {
    setCashReceived(String(subtotal));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setError("El ticket de caja está vacío. Selecciona al menos un artículo.");
      return;
    }
    if (!customerName.trim() || customerName.trim().length < 2) {
      setError("Ingresa el nombre del cliente para respaldar la venta y cambios.");
      return;
    }
    const digits = customerPhone.replace(/\D/g, "");
    const cleanPhone = digits.startsWith("57") && digits.length === 12 ? digits.slice(2) : digits;
    if (!/^\d{10}$/.test(cleanPhone)) {
      setError("Ingresa un celular colombiano válido de 10 dígitos.");
      return;
    }
    if (!customerDocument.trim() || customerDocument.trim().length < 5) {
      setError("Ingresa el número de Cédula o NIT del cliente para cambios y garantía.");
      return;
    }
    if (paymentMethod === "EFECTIVO" && cashNum < subtotal) {
      setError("El efectivo recibido es menor al total a pagar.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const itemsInput: PosItemInput[] = cart.map((i) => ({
        variantId: i.variantId,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        productName: i.name,
        size: i.size,
        color: i.color,
      }));

      const res = await createPosSale({
        storeId: selectedStoreId,
        customerName: customerName.trim(),
        customerPhone: cleanPhone,
        customerDocument: customerDocument.trim(),
        paymentMethod,
        cashReceived: paymentMethod === "EFECTIVO" ? cashNum : undefined,
        items: itemsInput,
      });

      if (!res.success) {
        setError(res.error || "No se pudo procesar la venta en caja.");
        return;
      }

      setSuccessReceipt({
        trackingCode: res.trackingCode,
        totalAmount: res.totalAmount,
        invoiceId: res.invoiceId,
        invoiceNumber: res.invoiceNumber,
        customerName: res.customerName,
        customerPhone: res.customerPhone,
        customerDocument: res.customerDocument,
        date: new Date().toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" }),
      });
    } catch {
      setError("No se pudo confirmar la respuesta. Verifica el historial de pedidos antes de repetir el cobro.");
    } finally {
      setLoading(false);
    }
  };

  const resetRegister = () => {
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerDocument("");
    setCashReceived("");
    setSuccessReceipt(null);
    setError(null);
    router.refresh();
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-3 sm:p-6 font-sans text-white">
      {/* Header POS Terminal */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-3xl border border-slate-800 bg-[#0e1525] p-5 shadow-2xl">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#cca758]/30 bg-[#cca758]/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[#cca758]">
              <Sparkles size={12} /> Punto de Venta · Caja Registradora
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-[10px] font-black uppercase text-emerald-400">
              <Store size={12} /> {selectedStoreName}
            </span>
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-black uppercase tracking-tight text-white flex items-center gap-3">
            <Receipt className="text-[#cca758]" size={32} />
            Terminal de Caja Rápida
          </h1>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Registra ventas presenciales, deduce stock en tiempo real e imprime tickets oficiales instantáneamente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-[#090e1a] px-3.5 py-2 text-xs font-bold text-slate-300">
            <Package size={16} className="text-[#cca758]" />
            <span>Catálogo: <strong className="text-white">{inStockItemsCount}</strong>/{totalCatalogItems} con stock</span>
          </div>

          {isOwner && stores.length > 1 && (
            <form action="/dashboard/audit" method="get" className="flex items-center gap-2 bg-[#090e1a] border border-slate-800 p-2 rounded-2xl">
              <label htmlFor="storeId" className="text-[10px] font-black uppercase text-slate-400 pl-1">Sede:</label>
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
      </div>

      {successReceipt ? (
        /* VISTA DE TICKET COBRADO CON ÉXITO Y ENVÍO DE FACTURA */
        <div className="mx-auto max-w-xl rounded-[2.5rem] border-2 border-emerald-500/50 bg-[#0e1525] p-6 sm:p-8 text-center shadow-2xl space-y-6">
          <div className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
            <CheckCircle2 size={48} />
          </div>

          <div>
            <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-emerald-300">
              ¡Venta cobrada con éxito!
            </span>
            <h2 className="mt-2 font-['Space_Grotesk'] text-3xl font-black uppercase text-white">
              Ticket #{successReceipt.trackingCode}
            </h2>
            <p className="mt-1 text-xs text-slate-400">{successReceipt.date} · {selectedStoreName}</p>
          </div>

          {/* DATOS DEL CLIENTE PARA CAMBIOS Y GARANTÍA */}
          <div className="rounded-2xl border border-slate-800 bg-[#090e1a] p-4 text-left space-y-2 text-xs">
            <div className="flex justify-between border-b border-slate-800/80 pb-2">
              <span className="text-slate-400 font-bold">Cliente:</span>
              <span className="text-white font-black">{successReceipt.customerName}</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/80 pb-2">
              <span className="text-slate-400 font-bold">Cédula / NIT (Cambios):</span>
              <span className="text-[#cca758] font-black">{successReceipt.customerDocument}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-bold">Celular WhatsApp:</span>
              <span className="text-cyan-300 font-black">+57 {successReceipt.customerPhone}</span>
            </div>
          </div>

          {/* VISTA PREVIA DEL TICKET TÉRMICO */}
          <div className="rounded-2xl border border-slate-800 bg-[#080d17] p-5 text-left space-y-3 text-xs font-mono border-dashed">
            <div className="text-center border-b border-slate-800 pb-3">
              <p className="font-bold text-sm text-white uppercase tracking-wider">ORÍGENES KICKS</p>
              <p className="text-[10px] text-slate-400">{selectedStoreName}</p>
              <p className="text-[10px] text-slate-400">Recibo POS No. {successReceipt.trackingCode}</p>
              <p className="text-[10px] text-emerald-400 font-bold mt-1">Cédula Cliente: {successReceipt.customerDocument}</p>
            </div>

            <div className="space-y-1.5 border-b border-slate-800 pb-3">
              <p className="font-sans text-[11px] font-bold text-slate-400 uppercase">Detalle del ticket:</p>
              {cart.map((item) => (
                <div key={item.variantId} className="flex justify-between text-slate-200">
                  <span>{item.quantity}x {item.name} ({item.size})</span>
                  <span className="font-bold">${(item.unitPrice * item.quantity).toLocaleString("es-CO")}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1 pt-1 font-sans">
              <div className="flex justify-between font-bold text-slate-200 text-sm">
                <span>TOTAL COBRADO:</span>
                <span className="text-[#cca758] font-black text-base">${successReceipt.totalAmount.toLocaleString("es-CO")} COP</span>
              </div>
              <div className="flex justify-between text-slate-400 text-xs">
                <span>Método de Pago:</span>
                <span className="text-white font-bold uppercase">{paymentMethod}</span>
              </div>
              {paymentMethod === "EFECTIVO" && (
                <>
                  <div className="flex justify-between text-slate-400 text-xs">
                    <span>Efectivo Recibido:</span>
                    <span className="text-white font-bold">${cashNum.toLocaleString("es-CO")} COP</span>
                  </div>
                  <div className="flex justify-between text-emerald-400 text-xs font-bold">
                    <span>Cambio Entregado:</span>
                    <span>${changeDue.toLocaleString("es-CO")} COP</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* BOTÓN ENVIAR FACTURA POR WHATSAPP Y ACCIONES */}
          {(() => {
            const domain = typeof window !== "undefined" ? window.location.origin : "";
            const invoiceUrl = `${domain}/api/invoice/${successReceipt.invoiceId}`;
            const itemsText = cart.map((i) => `${i.quantity}x ${i.name} (Talla ${i.size}) - $${(i.unitPrice * i.quantity).toLocaleString("es-CO")}`).join("\\n");
            const waMessage = `Hola ${successReceipt.customerName}, gracias por tu compra en ${selectedStoreName}.\\n\\n🧾 *Comprobante de venta:* ${successReceipt.trackingCode}\\n*Factura:* ${successReceipt.invoiceNumber}\\n*Fecha:* ${successReceipt.date}\\n*Cliente:* ${successReceipt.customerName}\\n*Cédula/NIT:* ${successReceipt.customerDocument}\\n\\n*Detalle:*\\n${itemsText}\\n\\n*Método de pago:* ${paymentMethod}\\n*Total pagado:* $${successReceipt.totalAmount.toLocaleString("es-CO")} COP\\n\\nConserva este mensaje como comprobante de tu compra. Para solicitar la factura imprimible, responde a este chat.\\n\\nGracias por elegirnos.`;
            const waLink = `https://wa.me/57${successReceipt.customerPhone}?text=${encodeURIComponent(waMessage)}`;

            return (
              <div className="space-y-3 pt-2">
                <a
                  href={waLink}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 py-4 text-xs font-black uppercase text-slate-950 hover:brightness-110 transition shadow-xl"
                >
                  <Smartphone size={18} /> Enviar comprobante al cliente por WhatsApp (+57 {successReceipt.customerPhone})
                </a>

                <a
                  href={invoiceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#cca758] py-3 text-xs font-black uppercase text-slate-950 hover:brightness-105 transition shadow-lg"
                >
                  <FileText size={16} /> Ver / Imprimir Factura
                </a>

                <div className="grid grid-cols-2 gap-3">
                  <Button type="button" onClick={() => window.print()} className="w-full flex items-center justify-center gap-1.5">
                    <Printer size={14} /> Ticket Térmico
                  </Button>
                  <Button type="button" variant="outline" onClick={resetRegister} className="w-full flex items-center justify-center gap-1.5">
                    <RotateCcw size={14} /> Nueva Venta
                  </Button>
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        /* VISTA PRINCIPAL DEL PUNTO DE VENTA */
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-6 items-start">
          {/* SECCIÓN IZQUIERDA: BUSCADOR Y CATÁLOGO DE PRODUCTOS */}
          <div className="space-y-4">
            {/* Barra de Filtros y Control */}
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between rounded-2xl border border-slate-800 bg-[#0e1525] p-4 shadow-xl">
              <div className="relative w-full sm:w-72">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar modelo, color..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#090e1a] py-2 pl-10 pr-4 text-xs font-bold text-white placeholder:text-slate-500 outline-none focus:border-[#cca758]"
                />
              </div>

              {/* Categorías */}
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

              {/* Toggles de Stock y Vista */}
              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => setOnlyInStock((prev) => !prev)}
                  className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[10px] font-bold uppercase transition ${
                    onlyInStock
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-slate-800 bg-[#090e1a] text-slate-400"
                  }`}
                  title="Ocultar productos sin stock"
                >
                  <Filter size={12} /> Stock &gt; 0
                </button>

                <div className="flex rounded-xl border border-slate-800 bg-[#090e1a] p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("GRID")}
                    className={`p-1.5 rounded-lg transition ${viewMode === "GRID" ? "bg-slate-800 text-white" : "text-slate-500 hover:text-slate-300"}`}
                    title="Vista Cuadrícula"
                  >
                    <Grid size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("LIST")}
                    className={`p-1.5 rounded-lg transition ${viewMode === "LIST" ? "bg-slate-800 text-white" : "text-slate-500 hover:text-slate-300"}`}
                    title="Vista Lista Compacta"
                  >
                    <List size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Grid o Lista de Productos */}
            {filteredProducts.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-800 bg-[#0e1525] p-12 text-center text-slate-400 text-xs space-y-3">
                <AlertTriangle size={32} className="mx-auto text-amber-400 opacity-60" />
                <p className="font-bold text-slate-300 text-sm">No se encontraron productos disponibles.</p>
                <p className="max-w-md mx-auto text-slate-400">
                  {onlyInStock
                    ? "Los modelos actuales no tienen unidades con stock asignado para esta sede. Puedes desmarcar la casilla 'Stock > 0' arriba para ver el catálogo completo o ajustar el inventario en Administración."
                    : "Intenta cambiar el término de búsqueda o selecciona otra categoría."}
                </p>
                {onlyInStock && (
                  <button
                    type="button"
                    onClick={() => setOnlyInStock(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:border-[#cca758]"
                  >
                    Mostrar todo el catálogo sin filtrar stock
                  </button>
                )}
              </div>
            ) : viewMode === "GRID" ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[640px] overflow-y-auto pr-1">
                {filteredProducts.map((product) => {
                  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
                  const availableVariants = product.variants.filter((v) => v.stock > 0);

                  return (
                    <div
                      key={product.id}
                      className="group flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#0e1525] p-3 shadow-lg hover:border-[#cca758]/50 transition duration-200"
                    >
                      <div>
                        {/* Img Container */}
                        <div className="relative mb-2 flex h-28 w-full items-center justify-center overflow-hidden rounded-xl bg-slate-900/90 p-1">
                          {product.imageUrl ? (
                            <PublicImage
                              src={product.imageUrl}
                              alt={product.name}
                              width={240}
                              height={180}
                              className="h-full w-full object-contain p-1 transition duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] font-bold uppercase text-slate-600">
                              Sin Foto
                            </div>
                          )}

                          <span className={`absolute top-1.5 right-1.5 rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
                            totalStock > 3
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                              : totalStock > 0
                                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                : "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                          }`}>
                            {totalStock > 0 ? `${totalStock} disp.` : "Agotado"}
                          </span>
                        </div>

                        <span className="text-[9px] font-extrabold uppercase text-[#cca758] tracking-wider block">
                          {product.category}
                        </span>
                        <h3 className="font-['Space_Grotesk'] text-xs font-black uppercase text-white line-clamp-1" title={product.name}>
                          {product.name}
                        </h3>
                        <p className="font-['Space_Grotesk'] text-sm font-black text-[#cca758] mt-0.5">
                          ${product.price.toLocaleString("es-CO")}
                        </p>
                      </div>

                      {/* Tallas con Stock */}
                      <div className="mt-3 border-t border-slate-800/80 pt-2 space-y-1.5">
                        <p className="text-[10px] font-bold uppercase text-slate-400">Seleccionar Talla:</p>
                        {availableVariants.length === 0 ? (
                          <p className="text-[10px] text-rose-400 font-bold">Sin stock en esta tienda</p>
                        ) : (
                          <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                            {availableVariants.map((v) => (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => addToCart(product, v)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-black text-white hover:border-[#cca758] hover:bg-[#cca758] hover:text-slate-950 transition"
                                title={`Color: ${v.color || "Estándar"} · Stock: ${v.stock}`}
                              >
                                {v.size} <span className="text-[9px] opacity-70">({v.stock})</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* VISTA DE LISTA COMPACTA PARA COBRO RÁPIDO */
              <div className="rounded-2xl border border-slate-800 bg-[#0e1525] overflow-hidden max-h-[640px] overflow-y-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="border-b border-slate-800 bg-[#090e1a] text-[10px] uppercase text-slate-400 font-bold">
                    <tr>
                      <th className="p-3">Producto</th>
                      <th className="p-3">Categoría</th>
                      <th className="p-3">Precio</th>
                      <th className="p-3">Tallas Disponibles</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredProducts.map((product) => (
                      <tr key={product.id} className="hover:bg-slate-900/50">
                        <td className="p-3 font-bold text-white flex items-center gap-2">
                          {product.imageUrl && (
                            <PublicImage src={product.imageUrl} alt={product.name} width={32} height={32} className="h-8 w-8 object-contain rounded bg-slate-900" />
                          )}
                          <span>{product.name}</span>
                        </td>
                        <td className="p-3 text-slate-400">{product.category}</td>
                        <td className="p-3 font-bold text-[#cca758]">${product.price.toLocaleString("es-CO")}</td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1">
                            {product.variants.filter((v) => v.stock > 0).map((v) => (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => addToCart(product, v)}
                                className="rounded-md border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-[#cca758] hover:text-slate-950"
                              >
                                {v.size} ({v.stock})
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* SECCIÓN DERECHA: TICKET DE CAJA REAL (TICKET POS) */}
          <div className="sticky top-4 flex flex-col rounded-[2rem] border border-slate-800 bg-[#0e1525] p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="font-['Space_Grotesk'] text-lg font-black uppercase tracking-tight text-white flex items-center gap-2">
                <ShoppingCart size={20} className="text-[#cca758]" /> Ticket de Caja
              </h2>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#131d33] border border-slate-700 px-2.5 py-0.5 text-[10px] font-bold text-slate-300">
                  {cart.reduce((acc, i) => acc + i.quantity, 0)} ítems
                </span>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-slate-400 hover:text-rose-400 transition"
                    title="Vaciar ticket"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Lista de Productos en el Ticket */}
            <div className="flex-1 max-h-56 overflow-y-auto space-y-2 pr-1">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center text-slate-500 text-xs">
                  <ShoppingCart size={36} className="mb-2 opacity-25" />
                  <p className="font-bold text-slate-400">El ticket de caja está vacío.</p>
                  <p className="text-[11px] text-slate-500 mt-1">Haz clic en las tallas del catálogo para agregarlas.</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.variantId} className="flex items-center justify-between rounded-xl bg-[#090e1a] p-2.5 text-xs border border-slate-800">
                    <div className="min-w-0 flex-1 pr-2">
                      <p className="font-black text-white truncate">{item.name}</p>
                      <p className="text-[10px] text-slate-400">Talla: {item.size} · Color: {item.color}</p>
                      <p className="text-[11px] font-black text-[#cca758] mt-0.5">
                        ${(item.unitPrice * item.quantity).toLocaleString("es-CO")}
                      </p>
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
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Datos Cliente para Cambios & Garantía */}
            <div className="space-y-2.5 border-t border-slate-800 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-[#cca758] flex items-center gap-1">
                  <User size={12} /> Registro para Cambios y Garantía
                </span>
                <span className="text-[9px] text-slate-400 font-semibold">Obligatorio</span>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-300 mb-1">Nombre y Apellido *</label>
                <input
                  type="text"
                  placeholder="Ej. Juan Pérez"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#090e1a] px-3 py-2 text-xs font-bold text-white placeholder:text-slate-500 outline-none focus:border-[#cca758]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-300 mb-1">WhatsApp / Celular *</label>
                  <input
                    type="tel"
                    placeholder="3001234567"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#090e1a] px-3 py-2 text-xs font-bold text-white placeholder:text-slate-500 outline-none focus:border-[#cca758]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-300 mb-1">Cédula / NIT *</label>
                  <input
                    type="text"
                    placeholder="1017123456"
                    value={customerDocument}
                    onChange={(e) => setCustomerDocument(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#090e1a] px-3 py-2 text-xs font-bold text-white placeholder:text-slate-500 outline-none focus:border-[#cca758]"
                  />
                </div>
              </div>
              <p className="text-[9px] text-slate-400 font-medium">
                Al finalizar, podrás compartir el comprobante por WhatsApp.
              </p>
            </div>

              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1.5">Método de pago</span>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("EFECTIVO")}
                    className={`flex flex-col items-center justify-center rounded-xl p-2 text-[10px] font-black uppercase transition ${
                      paymentMethod === "EFECTIVO"
                        ? "bg-[#cca758] text-slate-950 shadow-md border border-[#cca758]"
                        : "border border-slate-800 bg-[#090e1a] text-slate-300 hover:bg-slate-900"
                    }`}
                  >
                    <DollarSign size={14} className="mb-0.5" /> Efectivo
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("NEQUI")}
                    className={`flex flex-col items-center justify-center rounded-xl p-2 text-[10px] font-black uppercase transition ${
                      paymentMethod === "NEQUI"
                        ? "bg-cyan-400 text-slate-950 shadow-md border border-cyan-400"
                        : "border border-slate-800 bg-[#090e1a] text-slate-300 hover:bg-slate-900"
                    }`}
                  >
                    <Smartphone size={14} className="mb-0.5" /> Nequi / QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("DATAFONO")}
                    className={`flex flex-col items-center justify-center rounded-xl p-2 text-[10px] font-black uppercase transition ${
                      paymentMethod === "DATAFONO"
                        ? "bg-violet-400 text-slate-950 shadow-md border border-violet-400"
                        : "border border-slate-800 bg-[#090e1a] text-slate-300 hover:bg-slate-900"
                    }`}
                  >
                    <CreditCard size={14} className="mb-0.5" /> Datáfono
                  </button>
                </div>
              </div>

              {/* Botones de Cobro Rápido en Efectivo */}
              {paymentMethod === "EFECTIVO" && (
                <div className="space-y-2 rounded-xl border border-slate-800 bg-[#090e1a] p-3 text-xs">
                  <div className="flex justify-between items-center text-slate-400">
                    <span>Efectivo Recibido:</span>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      placeholder="0"
                      value={cashReceived}
                      onChange={(e) => setCashReceived(e.target.value)}
                      className="w-28 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-right font-black text-white outline-none focus:border-[#cca758]"
                    />
                  </div>

                  {/* Billetes rápidos */}
                  <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800/80">
                    <button
                      type="button"
                      onClick={setExactCash}
                      className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[9px] font-black text-emerald-300 hover:bg-emerald-500/20"
                    >
                      Exacto
                    </button>
                    <button
                      type="button"
                      onClick={() => addQuickCash(20000)}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[9px] font-bold text-slate-300 hover:text-white"
                    >
                      +$20k
                    </button>
                    <button
                      type="button"
                      onClick={() => addQuickCash(50000)}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[9px] font-bold text-slate-300 hover:text-white"
                    >
                      +$50k
                    </button>
                    <button
                      type="button"
                      onClick={() => addQuickCash(100000)}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[9px] font-bold text-slate-300 hover:text-white"
                    >
                      +$100k
                    </button>
                  </div>

                  <div className="flex justify-between font-bold text-slate-200 border-t border-slate-800 pt-1.5">
                    <span>Cambio a devolver:</span>
                    <span className={`font-black ${changeDue > 0 ? "text-emerald-400" : "text-white"}`}>
                      ${changeDue.toLocaleString("es-CO")} COP
                    </span>
                  </div>
                </div>
              )}

            {/* Totales y Botón Cobrar */}
            <div className="space-y-3 border-t border-slate-800 pt-3">
              <div className="flex justify-between items-center text-sm font-bold text-slate-300">
                <span>Total a Pagar:</span>
                <span className="font-['Space_Grotesk'] text-2xl font-black text-[#cca758]">
                  ${subtotal.toLocaleString("es-CO")} COP
                </span>
              </div>

              {error && (
                <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-center text-xs font-black text-rose-300">
                  {error}
                </p>
              )}

              <Button
                type="button"
                disabled={loading || cart.length === 0}
                onClick={handleCheckout}
                className="w-full rounded-2xl bg-gradient-to-r from-[#cca758] to-emerald-400 py-3.5 text-xs font-black uppercase tracking-wider text-slate-950 shadow-xl hover:brightness-105 disabled:opacity-40"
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

