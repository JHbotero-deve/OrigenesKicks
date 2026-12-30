"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Package, AlertTriangle, ArrowUpRight, ArrowDownLeft, Search, PlusCircle, MinusCircle,
  History, Boxes, RefreshCw, User, Clock, X, ChevronRight,
} from "lucide-react";
import { PublicImage } from "@/components/ui/PublicImage";
import { adjustInventory, getInventoryLogs } from "@/lib/actions/inventory";

export interface InventoryVariantItem {
  id: string;
  productId: string;
  productName: string;
  imageUrl: string | null;
  size: string | null;
  color: string | null;
  sku: string | null;
  stock: number;
}

export interface InventoryLogItem {
  id: string;
  changeType: string;
  quantity: number;
  reason: string | null;
  createdAt: string;
  productName: string;
  imageUrl: string | null;
  size: string | null;
  sku: string | null;
  storeName: string;
  performedByName: string;
}

type InventoryProduct = {
  id: string;
  name: string;
  imageUrl: string | null;
  variants: {
    id: string;
    productId: string;
    size: string | null;
    color: string | null;
    sku: string | null;
    stock: number;
  }[];
};

export const InventoryKardexView = ({ initialProducts }: { initialProducts: InventoryProduct[] }) => {
  const [activeTab, setActiveTab] = useState<"stock" | "kardex">("stock");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"ALL" | "LOW" | "OUT">("ALL");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(24);
  const [logs, setLogs] = useState<InventoryLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [modalVariant, setModalVariant] = useState<InventoryVariantItem | null>(null);
  const [adjustType, setAdjustType] = useState<"IN" | "OUT">("IN");
  const [adjustQuantity, setAdjustQuantity] = useState(1);
  const [adjustReason, setAdjustReason] = useState("");
  const [submittingAdjust, setSubmittingAdjust] = useState(false);
  const [adjustMessage, setAdjustMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const allVariants = useMemo<InventoryVariantItem[]>(() => initialProducts.flatMap((product) =>
    product.variants.map((variant) => ({
      id: variant.id,
      productId: product.id,
      productName: product.name,
      imageUrl: product.imageUrl,
      size: variant.size,
      color: variant.color,
      sku: variant.sku,
      stock: variant.stock,
    })),
  ), [initialProducts]);

  const totalStock = allVariants.reduce((sum, variant) => sum + variant.stock, 0);
  const outOfStockCount = allVariants.filter((variant) => variant.stock <= 0).length;
  const lowStockCount = allVariants.filter((variant) => variant.stock > 0 && variant.stock <= 2).length;

  const filteredProducts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return initialProducts.filter((product) => {
      const productMatches = !term || product.name.toLowerCase().includes(term);
      const matchingVariants = product.variants.filter((variant) => {
        const matchesTerm = !term || productMatches ||
          (variant.sku || "").toLowerCase().includes(term) ||
          (variant.size || "").toLowerCase().includes(term) ||
          (variant.color || "").toLowerCase().includes(term);
        const matchesStatus = filterStatus === "ALL" ||
          (filterStatus === "LOW" && variant.stock > 0 && variant.stock <= 2) ||
          (filterStatus === "OUT" && variant.stock <= 0);
        return matchesTerm && matchesStatus;
      });
      return matchingVariants.length > 0;
    });
  }, [initialProducts, searchTerm, filterStatus]);

  const selectedProduct = initialProducts.find((product) => product.id === selectedProductId) || null;

  const fetchLogs = async () => {
    setLoadingLogs(true);
    try {
      const result = await getInventoryLogs(100);
      if (result.success && result.logs) setLogs(result.logs);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    if (activeTab !== "kardex") return;
    let cancelled = false;
    getInventoryLogs(100).then((result) => {
      if (!cancelled && result.success && result.logs) setLogs(result.logs);
    }).finally(() => {
      if (!cancelled) setLoadingLogs(false);
    });
    return () => { cancelled = true; };
  }, [activeTab]);

  const handleOpenAdjust = (variant: InventoryVariantItem, type: "IN" | "OUT") => {
    setModalVariant(variant);
    setAdjustType(type);
    setAdjustQuantity(1);
    setAdjustReason(type === "IN" ? "Lote de reposición de fábrica" : "Baja por venta manual / deterioro");
    setAdjustMessage(null);
  };

  const handleConfirmAdjust = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!modalVariant) return;
    if (!Number.isInteger(adjustQuantity) || adjustQuantity < 1) {
      setAdjustMessage({ text: "La cantidad debe ser un entero mayor a 0.", ok: false });
      return;
    }
    if (adjustType === "OUT" && adjustQuantity > modalVariant.stock) {
      setAdjustMessage({ text: `No puedes retirar más de las ${modalVariant.stock} unidades en existencia.`, ok: false });
      return;
    }
    if (adjustReason.trim().length < 3) {
      setAdjustMessage({ text: "Ingresa un motivo válido (mínimo 3 letras).", ok: false });
      return;
    }
    setSubmittingAdjust(true);
    setAdjustMessage(null);
    try {
      const result = await adjustInventory({
        variantId: modalVariant.id,
        quantity: adjustType === "IN" ? adjustQuantity : -adjustQuantity,
        reason: adjustReason.trim(),
        changeType: adjustType === "IN" ? "ENTRADA_STOCK" : "RETIRO_MANUAL",
      });
      if (!result.success) {
        setAdjustMessage({ text: result.error || "No se pudo realizar el movimiento.", ok: false });
        return;
      }
      setAdjustMessage({ text: "Movimiento registrado correctamente en Kardex.", ok: true });
      window.setTimeout(() => window.location.reload(), 700);
    } catch (error) {
      setAdjustMessage({ text: error instanceof Error ? error.message : "No se pudo realizar el movimiento.", ok: false });
    } finally {
      setSubmittingAdjust(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-4">
          <div className="flex items-center gap-2 text-slate-400"><Boxes size={18} className="text-[#b6f23a]" /><span className="text-[11px] font-bold uppercase">Total existencias</span></div>
          <p className="mt-2 text-2xl font-black text-white sm:text-3xl">{totalStock} <span className="text-xs font-normal text-slate-400">pares</span></p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-4">
          <div className="flex items-center gap-2 text-slate-400"><Package size={18} className="text-cyan-400" /><span className="text-[11px] font-bold uppercase">Variantes / SKU</span></div>
          <p className="mt-2 text-2xl font-black text-cyan-300 sm:text-3xl">{allVariants.length}</p>
        </div>
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="flex items-center gap-2 text-amber-300"><AlertTriangle size={18} /><span className="text-[11px] font-bold uppercase">Por reponer (≤2)</span></div>
          <p className="mt-2 text-2xl font-black text-amber-300 sm:text-3xl">{lowStockCount}</p>
        </div>
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
          <div className="flex items-center gap-2 text-rose-300"><AlertTriangle size={18} /><span className="text-[11px] font-bold uppercase">Agotados</span></div>
          <p className="mt-2 text-2xl font-black text-rose-300 sm:text-3xl">{outOfStockCount}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setActiveTab("stock")} className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider transition ${activeTab === "stock" ? "bg-[#b6f23a] text-slate-950" : "border border-slate-800 bg-[#0e1525] text-slate-300 hover:border-slate-700"}`}><Boxes size={15} /> Modelos</button>
          <button type="button" onClick={() => { if (activeTab !== "kardex") setLoadingLogs(true); setActiveTab("kardex"); }} className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider transition ${activeTab === "kardex" ? "bg-[#b6f23a] text-slate-950" : "border border-slate-800 bg-[#0e1525] text-slate-300 hover:border-slate-700"}`}><History size={15} /> Kardex / Historial</button>
        </div>
        {activeTab === "kardex" && <button type="button" onClick={fetchLogs} disabled={loadingLogs} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0e1525] px-3 py-1.5 text-xs text-slate-300 disabled:opacity-50"><RefreshCw size={14} className={loadingLogs ? "animate-spin text-[#b6f23a]" : ""} /> Actualizar</button>}
      </div>

      {activeTab === "stock" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#090e1a] p-3">
            <div className="relative min-w-[220px] max-w-sm flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="search" placeholder="Buscar modelo, talla, color o SKU..." value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setVisibleCount(24); }} className="w-full rounded-xl border border-slate-800 bg-[#0e1525] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-[#b6f23a] focus:outline-none" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => { setFilterStatus("ALL"); setVisibleCount(24); }} className={`rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase ${filterStatus === "ALL" ? "bg-slate-700 text-white" : "text-slate-400"}`}>Todos ({initialProducts.length})</button>
              <button type="button" onClick={() => { setFilterStatus("LOW"); setVisibleCount(24); }} className={`rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase ${filterStatus === "LOW" ? "bg-amber-500/20 text-amber-300" : "text-slate-400"}`}>Reponer ({lowStockCount})</button>
              <button type="button" onClick={() => { setFilterStatus("OUT"); setVisibleCount(24); }} className={`rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase ${filterStatus === "OUT" ? "bg-rose-500/20 text-rose-300" : "text-slate-400"}`}>Agotados ({outOfStockCount})</button>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-[#0e1525] p-10 text-center text-sm text-slate-400">No se encontraron modelos con esos criterios.</div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {filteredProducts.slice(0, visibleCount).map((product) => {
                  const stock = product.variants.reduce((sum, variant) => sum + variant.stock, 0);
                  const low = product.variants.filter((variant) => variant.stock > 0 && variant.stock <= 2).length;
                  const out = product.variants.filter((variant) => variant.stock <= 0).length;
                  return (
                    <button key={product.id} type="button" onClick={() => setSelectedProductId(product.id)} className="group min-w-0 rounded-2xl border border-slate-800 bg-[#0e1525] p-2.5 text-left transition hover:border-[#b6f23a]/60 hover:bg-[#111d31] focus:outline-none focus:ring-2 focus:ring-[#b6f23a]">
                      <div className="relative mb-2 flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[radial-gradient(circle_at_top,#1b2a43,#080d18)] p-2">
                        <PublicImage src={product.imageUrl || "/placeholder-shoe.svg"} alt={product.name} width={320} height={320} className="h-full w-full object-contain transition duration-300 group-hover:scale-105" sizes="(max-width: 640px) 50vw, 20vw" />
                        <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/75 px-2 py-1 text-[10px] font-black text-white">{stock} pares</span>
                      </div>
                      <p className="truncate text-xs font-black uppercase text-white" title={product.name}>{product.name}</p>
                      <p className="mt-1 text-[10px] text-slate-400">{product.variants.length} tallas / variantes</p>
                      <div className="mt-2 flex items-center justify-between gap-1 text-[10px]">
                        <span className={stock <= 0 ? "text-rose-300" : low || out ? "text-amber-300" : "text-emerald-300"}>{stock <= 0 ? "Agotado" : low || out ? "Revisar stock" : "Disponible"}</span>
                        <ChevronRight size={14} className="text-slate-500 group-hover:text-[#b6f23a]" />
                      </div>
                    </button>
                  );
                })}
              </div>
              {visibleCount < filteredProducts.length && <div className="text-center"><button type="button" onClick={() => setVisibleCount((count) => count + 24)} className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-bold text-slate-300 hover:border-[#b6f23a] hover:text-[#b6f23a]">Cargar más modelos ({filteredProducts.length - visibleCount} restantes)</button></div>}
            </>
          )}
        </div>
      )}

      {activeTab === "kardex" && (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0e1525]">
          <div className="flex items-center justify-between border-b border-slate-800 bg-[#090e1a] px-4 py-3">
            <h3 className="flex items-center gap-2 text-xs font-black uppercase text-white"><History size={16} className="text-[#b6f23a]" /> Registros de entradas, ventas y ajustes</h3>
            <span className="text-[10px] font-bold uppercase text-slate-400">Total: {logs.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs text-slate-200">
              <thead className="border-b border-slate-800 bg-[#090e1a] text-[10px] font-bold uppercase text-slate-400"><tr><th className="px-4 py-3">Fecha / Hora</th><th className="px-4 py-3">Movimiento</th><th className="px-4 py-3">Producto / Variante</th><th className="px-4 py-3 text-center">Cantidad</th><th className="px-4 py-3">Usuario</th><th className="px-4 py-3">Motivo</th></tr></thead>
              <tbody className="divide-y divide-slate-800">
                {loadingLogs ? <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Cargando registros Kardex...</td></tr> : logs.length === 0 ? <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No hay movimientos registrados.</td></tr> : logs.map((log) => {
                  const positive = log.quantity > 0;
                  return <tr key={log.id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-400"><Clock size={12} className="mr-1 inline" />{new Date(log.createdAt).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" })}</td>
                    <td className="px-4 py-3">{positive ? <span className="inline-flex items-center gap-1 text-emerald-300"><ArrowDownLeft size={12} />{log.changeType || "ENTRADA"}</span> : <span className="inline-flex items-center gap-1 text-rose-300"><ArrowUpRight size={12} />{log.changeType || "SALIDA"}</span>}</td>
                    <td className="px-4 py-3 font-bold text-white"><div>{log.productName}</div><div className="text-[10px] text-slate-400">Talla: {log.size || "N/A"} | Ref: {log.sku || "N/A"}</div></td>
                    <td className="px-4 py-3 text-center"><span className={positive ? "font-black text-emerald-400" : "font-black text-rose-400"}>{positive ? `+${log.quantity}` : log.quantity}</span></td>
                    <td className="px-4 py-3 text-slate-300"><User size={13} className="mr-1 inline" />{log.performedByName}</td>
                    <td className="max-w-xs truncate px-4 py-3 text-slate-400" title={log.reason || ""}>{log.reason || "Sin motivo"}</td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedProduct && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="inventory-product-title">
          <div className="my-4 w-full max-w-2xl rounded-2xl border border-slate-700 bg-[#0e1525] p-4 text-white shadow-2xl sm:p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#090e1a] p-1"><PublicImage src={selectedProduct.imageUrl || "/placeholder-shoe.svg"} alt={selectedProduct.name} width={160} height={160} className="h-full w-full object-contain" /></div>
                <div className="min-w-0"><h3 id="inventory-product-title" className="text-base font-black uppercase">{selectedProduct.name}</h3><p className="text-xs text-slate-400">{selectedProduct.variants.reduce((sum, variant) => sum + variant.stock, 0)} pares en {selectedProduct.variants.length} variantes</p></div>
              </div>
              <button type="button" onClick={() => setSelectedProductId(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white" aria-label="Cerrar detalle"><X size={18} /></button>
            </div>
            <div className="max-h-[55vh] space-y-2 overflow-y-auto">
              {selectedProduct.variants.map((variant) => {
                const item: InventoryVariantItem = { id: variant.id, productId: selectedProduct.id, productName: selectedProduct.name, imageUrl: selectedProduct.imageUrl, size: variant.size, color: variant.color, sku: variant.sku, stock: variant.stock };
                return <div key={variant.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#090e1a] p-3">
                  <div className="min-w-[130px] flex-1"><p className="text-sm font-black">Talla {variant.size || "Única"} <span className="font-normal text-slate-400">{variant.color ? `· ${variant.color}` : ""}</span></p><p className="text-[10px] text-slate-500">SKU: {variant.sku || "N/A"}</p></div>
                  <div className="min-w-[70px] text-right"><p className={variant.stock <= 0 ? "font-black text-rose-300" : variant.stock <= 2 ? "font-black text-amber-300" : "font-black text-[#b6f23a]"}>{variant.stock} und.</p><p className="text-[10px] text-slate-500">{variant.stock <= 0 ? "Agotado" : variant.stock <= 2 ? "Reponer" : "Disponible"}</p></div>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => handleOpenAdjust(item, "IN")} className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 px-2 py-1.5 text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/10"><PlusCircle size={12} /> Entrada</button>
                    <button type="button" disabled={variant.stock <= 0} onClick={() => handleOpenAdjust(item, "OUT")} className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-2 py-1.5 text-[10px] font-bold text-rose-300 hover:bg-rose-500/10 disabled:opacity-30"><MinusCircle size={12} /> Retiro</button>
                  </div>
                </div>;
              })}
            </div>
          </div>
        </div>
      )}

      {modalVariant && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="inventory-adjust-title">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-slate-800 bg-[#0e1525] p-5 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 id="inventory-adjust-title" className="text-sm font-black uppercase">{adjustType === "IN" ? "Registrar entrada de stock" : "Registrar retiro de stock"}</h3>
              <button type="button" onClick={() => setModalVariant(null)} className="text-slate-400 hover:text-white" aria-label="Cerrar"><X size={18} /></button>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#090e1a] p-3 text-xs"><p className="font-bold uppercase">{modalVariant.productName}</p><p className="text-slate-400">Talla: {modalVariant.size || "Única"} · SKU: {modalVariant.sku || "N/A"}</p><p className="mt-1 text-[#b6f23a]">Stock actual: {modalVariant.stock}</p></div>
            <form onSubmit={handleConfirmAdjust} className="space-y-3">
              <label className="block text-[11px] font-bold uppercase text-slate-300">Cantidad
                <input type="number" min={1} max={adjustType === "OUT" ? modalVariant.stock : 100000} value={adjustQuantity} onChange={(event) => setAdjustQuantity(Number(event.target.value))} className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090e1a] p-3 text-sm font-black text-white" required />
              </label>
              <label className="block text-[11px] font-bold uppercase text-slate-300">Motivo / Observación
                <textarea value={adjustReason} onChange={(event) => setAdjustReason(event.target.value)} minLength={3} maxLength={500} rows={3} required className="mt-1 w-full resize-none rounded-xl border border-slate-800 bg-[#090e1a] p-3 text-xs text-white" />
              </label>
              {adjustMessage && <p role="status" className={adjustMessage.ok ? "rounded-lg bg-emerald-500/10 p-2 text-xs text-emerald-300" : "rounded-lg bg-rose-500/10 p-2 text-xs text-rose-300"}>{adjustMessage.text}</p>}
              <button type="submit" disabled={submittingAdjust} className="w-full rounded-xl bg-[#b6f23a] px-4 py-3 text-xs font-black uppercase text-slate-950 disabled:opacity-50">{submittingAdjust ? "Registrando..." : "Confirmar movimiento"}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
