"use client";

import React, { useState, useEffect } from "react";
import {
  Package,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownLeft,
  Search,
  PlusCircle,
  MinusCircle,
  History,
  Boxes,
  RefreshCw,
  User,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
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

export const InventoryKardexView = ({
  initialProducts,
}: {
  initialProducts: {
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
  }[];
}) => {
  const [activeTab, setActiveTab] = useState<"stock" | "kardex">("stock");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"ALL" | "LOW" | "OUT">("ALL");

  // Historial Kardex
  const [logs, setLogs] = useState<InventoryLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Estado del Modal de Ajuste/Entrada
  const [modalVariant, setModalVariant] = useState<InventoryVariantItem | null>(null);
  const [adjustType, setAdjustType] = useState<"IN" | "OUT">("IN");
  const [adjustQuantity, setAdjustQuantity] = useState(1);
  const [adjustReason, setAdjustReason] = useState("");
  const [submittingAdjust, setSubmittingAdjust] = useState(false);
  const [adjustMessage, setAdjustMessage] = useState<{ text: string; ok: boolean } | null>(null);

  // Aplanar la lista de variantes para filtrado y búsqueda fácil
  const allVariants: InventoryVariantItem[] = initialProducts.flatMap((p) =>
    p.variants.map((v) => ({
      id: v.id,
      productId: p.id,
      productName: p.name,
      imageUrl: p.imageUrl,
      size: v.size,
      color: v.color,
      sku: v.sku,
      stock: v.stock,
    }))
  );

  const fetchLogs = async () => {
    setLoadingLogs(true);
    const res = await getInventoryLogs(100);
    if (res.success && res.logs) {
      setLogs(res.logs);
    }
    setLoadingLogs(false);
  };

  useEffect(() => {
    if (activeTab !== "kardex") return;
    let cancelled = false;

    getInventoryLogs(100).then((res) => {
      if (cancelled) return;
      if (res.success && res.logs) {
        setLogs(res.logs);
      }
      setLoadingLogs(false);
    });

    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  // Filtrado de la lista de existencias
  const filteredVariants = allVariants.filter((v) => {
    const matchesSearch =
      v.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (v.sku && v.sku.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (v.size && v.size.includes(searchTerm));

    if (!matchesSearch) return false;

    if (filterStatus === "LOW") return v.stock > 0 && v.stock <= 2;
    if (filterStatus === "OUT") return v.stock <= 0;
    return true;
  });

  // Estadísticas globales del inventario
  const totalStock = allVariants.reduce((sum, v) => sum + v.stock, 0);
  const outOfStockCount = allVariants.filter((v) => v.stock <= 0).length;
  const lowStockCount = allVariants.filter((v) => v.stock > 0 && v.stock <= 2).length;

  const handleOpenAdjust = (variant: InventoryVariantItem, type: "IN" | "OUT") => {
    setModalVariant(variant);
    setAdjustType(type);
    setAdjustQuantity(1);
    setAdjustReason(type === "IN" ? "Lote de reposición de fábrica" : "Baja por venta manual / deterioro");
    setAdjustMessage(null);
  };

  const handleConfirmAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalVariant) return;

    if (adjustQuantity < 1) {
      setAdjustMessage({ text: "La cantidad debe ser mayor a 0.", ok: false });
      return;
    }

    if (adjustType === "OUT" && adjustQuantity > modalVariant.stock) {
      setAdjustMessage({
        text: `No puedes retirar más de las ${modalVariant.stock} unidades en existencia.`,
        ok: false,
      });
      return;
    }

    if (adjustReason.trim().length < 3) {
      setAdjustMessage({ text: "Ingresa un motivo válido (mínimo 3 letras).", ok: false });
      return;
    }

    setSubmittingAdjust(true);
    setAdjustMessage(null);

    const actualQuantity = adjustType === "IN" ? adjustQuantity : -adjustQuantity;
    const changeTypeLabel = adjustType === "IN" ? "ENTRADA_STOCK" : "RETIRO_MANUAL";

    const res = await adjustInventory({
      variantId: modalVariant.id,
      quantity: actualQuantity,
      reason: adjustReason.trim(),
      changeType: changeTypeLabel,
    });

    if (res.success) {
      setAdjustMessage({ text: "🚀 Movimiento registrado correctamente en Kardex.", ok: true });
      setTimeout(() => {
        setModalVariant(null);
        window.location.reload();
      }, 1000);
    } else {
      setAdjustMessage({ text: res.error || "No se pudo realizar el movimiento.", ok: false });
    }
    setSubmittingAdjust(false);
  };

  return (
    <div className="space-y-6">
      {/* Tarjetas de Estadísticas Principales */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-4">
          <div className="flex items-center gap-2 text-slate-400">
            <Boxes size={18} className="text-[#b6f23a]" />
            <span className="text-[11px] font-bold uppercase">Total Existencias</span>
          </div>
          <p className="mt-2 text-2xl font-black text-white sm:text-3xl">{totalStock} <span className="text-xs font-normal text-slate-400">pares</span></p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-4">
          <div className="flex items-center gap-2 text-slate-400">
            <Package size={18} className="text-cyan-400" />
            <span className="text-[11px] font-bold uppercase">Referencias SKU</span>
          </div>
          <p className="mt-2 text-2xl font-black text-cyan-300 sm:text-3xl">{allVariants.length}</p>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="flex items-center gap-2 text-amber-300">
            <AlertTriangle size={18} />
            <span className="text-[11px] font-bold uppercase">Por Reponer (≤2)</span>
          </div>
          <p className="mt-2 text-2xl font-black text-amber-300 sm:text-3xl">{lowStockCount}</p>
        </div>

        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
          <div className="flex items-center gap-2 text-rose-300">
            <AlertTriangle size={18} />
            <span className="text-[11px] font-bold uppercase">Agotados (0)</span>
          </div>
          <p className="mt-2 text-2xl font-black text-rose-300 sm:text-3xl">{outOfStockCount}</p>
        </div>
      </div>

      {/* Selector de Pestaña (Stock vs Kardex) */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("stock")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider transition ${
              activeTab === "stock"
                ? "bg-[#b6f23a] text-slate-950 shadow-md"
                : "border border-slate-800 bg-[#0e1525] text-slate-300 hover:border-slate-700"
            }`}
          >
            <Boxes size={15} /> Existencias en Bodega
          </button>
          <button
            onClick={() => { setLoadingLogs(true); setActiveTab("kardex"); }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider transition ${
              activeTab === "kardex"
                ? "bg-[#b6f23a] text-slate-950 shadow-md"
                : "border border-slate-800 bg-[#0e1525] text-slate-300 hover:border-slate-700"
            }`}
          >
            <History size={15} /> Kardex / Historial de Movimientos
          </button>
        </div>

        {activeTab === "kardex" && (
          <button
            onClick={fetchLogs}
            disabled={loadingLogs}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0e1525] px-3 py-1.5 text-xs text-slate-300 hover:border-slate-700 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loadingLogs ? "animate-spin text-[#b6f23a]" : ""} /> Actualizar
          </button>
        )}
      </div>

      {/* PESTAÑA 1: TABLA DE EXISTENCIAS */}
      {activeTab === "stock" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#090e1a] p-3">
            <div className="relative flex-1 max-w-sm">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por modelo, SKU o talla..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-[#0e1525] pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:border-[#b6f23a] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setFilterStatus("ALL")}
                className={`rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase transition ${
                  filterStatus === "ALL" ? "bg-slate-700 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                Todos ({allVariants.length})
              </button>
              <button
                onClick={() => setFilterStatus("LOW")}
                className={`rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase transition ${
                  filterStatus === "LOW" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "text-slate-400 hover:text-white"
                }`}
              >
                Reponer ({lowStockCount})
              </button>
              <button
                onClick={() => setFilterStatus("OUT")}
                className={`rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase transition ${
                  filterStatus === "OUT" ? "bg-rose-500/20 text-rose-300 border border-rose-500/30" : "text-slate-400 hover:text-white"
                }`}
              >
                Agotados ({outOfStockCount})
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0e1525]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-xs text-slate-200">
                <thead className="border-b border-slate-800 bg-[#090e1a] text-[10px] font-bold uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Modelo / Producto</th>
                    <th className="px-4 py-3">Talla / Color</th>
                    <th className="px-4 py-3">Referencia SKU</th>
                    <th className="px-4 py-3 text-center">Stock Disponible</th>
                    <th className="px-4 py-3 text-center">Estado</th>
                    <th className="px-4 py-3 text-right">Ajuste Kardex</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredVariants.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                        No se encontraron productos en la bodega con esos criterios.
                      </td>
                    </tr>
                  ) : (
                    filteredVariants.map((item) => (
                      <tr key={item.id} className="transition-colors hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-bold text-white">
                          <div className="flex items-center gap-3">
                            {item.imageUrl ? (
                              <div className="h-9 w-9 shrink-0 rounded-lg bg-white p-0.5">
                                <PublicImage
                                  src={item.imageUrl}
                                  alt={item.productName}
                                  width={36}
                                  height={36}
                                  className="h-full w-full object-contain"
                                />
                              </div>
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-500">
                                <Package size={18} />
                              </div>
                            )}
                            <span className="truncate max-w-[200px]">{item.productName}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-slate-100">Talla {item.size || "Única"}</span>
                          {item.color && <span className="ml-1 text-slate-400">({item.color})</span>}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-400">{item.sku || "N/A"}</td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`text-sm font-black ${
                              item.stock <= 0
                                ? "text-slate-500"
                                : item.stock <= 2
                                ? "text-amber-400"
                                : "text-[#b6f23a]"
                            }`}
                          >
                            {item.stock}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {item.stock <= 0 ? (
                            <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-400">
                              Agotado
                            </span>
                          ) : item.stock <= 2 ? (
                            <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                              Reponer
                            </span>
                          ) : (
                            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                              OK
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenAdjust(item, "IN")}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-500/20"
                              title="Sumar lote o entrada de stock"
                            >
                              <PlusCircle size={13} /> Entrar
                            </button>
                            <button
                              onClick={() => handleOpenAdjust(item, "OUT")}
                              disabled={item.stock <= 0}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-30"
                              title="Retirar stock o ajustar baja"
                            >
                              <MinusCircle size={13} /> Retirar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 2: KARDEX DE AUDITORÍA */}
      {activeTab === "kardex" && (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0e1525]">
          <div className="flex items-center justify-between border-b border-slate-800 bg-[#090e1a] px-4 py-3">
            <h3 className="text-xs font-black uppercase text-white flex items-center gap-2">
              <History size={16} className="text-[#b6f23a]" /> Registros de Entradas, Ventas y Ajustes
            </h3>
            <span className="text-[10px] font-bold uppercase text-slate-400">Total auditados: {logs.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs text-slate-200">
              <thead className="border-b border-slate-800 bg-[#090e1a] text-[10px] font-bold uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Fecha / Hora</th>
                  <th className="px-4 py-3">Movimiento</th>
                  <th className="px-4 py-3">Producto / Variante</th>
                  <th className="px-4 py-3 text-center">Cantidad</th>
                  <th className="px-4 py-3">Usuario Responsable</th>
                  <th className="px-4 py-3">Motivo / Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {loadingLogs ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      Cargando registros Kardex...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      No hay movimientos de inventario registrados aún.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => {
                    const isPositive = log.quantity > 0;
                    return (
                      <tr key={log.id} className="transition-colors hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                          <div className="flex items-center gap-1.5">
                            <Clock size={12} className="text-slate-500" />
                            {new Date(log.createdAt).toLocaleString("es-CO", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {isPositive ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-300">
                              <ArrowDownLeft size={12} /> {log.changeType || "ENTRADA"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[10px] font-black uppercase text-rose-300">
                              <ArrowUpRight size={12} /> {log.changeType || "SALIDA"}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-bold text-white">
                          <div>{log.productName}</div>
                          <div className="text-[10px] text-slate-400">
                            Talla: {log.size || "N/A"} | Ref: {log.sku || "N/A"}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`font-black text-sm ${isPositive ? "text-emerald-400" : "text-rose-400"}`}>
                            {isPositive ? `+${log.quantity}` : log.quantity}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          <div className="flex items-center gap-1.5">
                            <User size={13} className="text-slate-400" />
                            <span>{log.performedByName}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-400 italic max-w-xs truncate" title={log.reason || ""}>
                          {log.reason || "Ajuste sin motivo indicado"}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL DE AJUSTE/ENTRADA KARDEX */}
      {modalVariant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0e1525] p-6 text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-black uppercase flex items-center gap-2">
                {adjustType === "IN" ? (
                  <span className="text-emerald-400 flex items-center gap-1">
                    <PlusCircle size={18} /> Registrar Entrada de Stock
                  </span>
                ) : (
                  <span className="text-rose-400 flex items-center gap-1">
                    <MinusCircle size={18} /> Registrar Retiro de Stock
                  </span>
                )}
              </h3>
              <button
                onClick={() => setModalVariant(null)}
                className="text-slate-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#090e1a] p-3 text-xs space-y-1">
              <p className="font-bold text-white uppercase">{modalVariant.productName}</p>
              <p className="text-slate-400">Talla: <strong>{modalVariant.size}</strong> | Ref: <strong>{modalVariant.sku}</strong></p>
              <p className="text-[#b6f23a]">Stock Actual en Bodega: <strong>{modalVariant.stock} unidades</strong></p>
            </div>

            <form onSubmit={handleConfirmAdjust} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Cantidad a {adjustType === "IN" ? "Sumar (+)" : "Restar (-)"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={adjustType === "OUT" ? modalVariant.stock : 100000}
                  value={adjustQuantity}
                  onChange={(e) => setAdjustQuantity(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-800 bg-[#090e1a] p-2.5 font-black text-sm text-white focus:border-[#b6f23a] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Motivo / Observación del movimiento
                </label>
                <textarea
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Ej: Lote recibido de fábrica, venta directa local, devolución..."
                  className="w-full rounded-xl border border-slate-800 bg-[#090e1a] p-2.5 text-xs text-white focus:border-[#b6f23a] focus:outline-none resize-none"
                  rows={3}
                  required
                />
              </div>

              {adjustMessage && (
                <p
                  className={`rounded-xl border p-3 text-xs font-bold ${
                    adjustMessage.ok
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-rose-500/40 bg-rose-500/15 text-rose-300"
                  }`}
                >
                  {adjustMessage.text}
                </p>
              )}

              <div className="flex items-center gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalVariant(null)}
                  className="flex-1 border-slate-800 text-slate-300 hover:bg-slate-800"
                  disabled={submittingAdjust}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={submittingAdjust}
                  className={`flex-1 font-black uppercase text-xs py-3 ${
                    adjustType === "IN"
                      ? "bg-emerald-400 text-slate-950 hover:bg-emerald-300"
                      : "bg-rose-500 text-white hover:bg-rose-600"
                  }`}
                >
                  {submittingAdjust ? "Guardando..." : "Confirmar en Kardex"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
