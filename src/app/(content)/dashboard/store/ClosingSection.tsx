"use client";

import { useState } from "react";
import { performDailyClosing } from "@/lib/actions/finance";
import { DollarSign, CheckCircle2, AlertTriangle, TrendingUp, TrendingDown } from "lucide-react";

type Role = "OWNER" | "ADMIN" | "SELLER" | "DELIVERY" | "CLIENT";

export default function ClosingSection({
  totals,
  storeId,
  role,
}: {
  totals: { totalSales: unknown; totalOrders: number };
  storeId: string | null;
  role: Role | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ cashAmount: "", transferAmount: "", observations: "" });

  const expected = Number(totals.totalSales ?? 0);
  const canClose = role === "OWNER" || role === "ADMIN";

  const cashVal = Number(formData.cashAmount || 0);
  const transferVal = Number(formData.transferAmount || 0);
  const enteredTotal = cashVal + transferVal;
  const difference = enteredTotal - expected;

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(amount);

  const handleClose = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await performDailyClosing({
        storeId: storeId ?? "",
        cashAmount: cashVal,
        transferAmount: transferVal,
        observations: formData.observations,
      });

      if (result.success) {
        setIsOpen(false);
        setFormData({ cashAmount: "", transferAmount: "", observations: "" });
        const diff = Number(result.difference ?? 0);
        alert(`✅ Cierre de caja registrado exitosamente.\n\nDiferencia de arqueo: ${formatMoney(diff)}`);
        window.location.reload();
      } else {
        alert(result.error);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mt-8 rounded-2xl border border-slate-800 bg-[#0e1525] p-6 text-white shadow-lg">
      {!isOpen ? (
        canClose ? (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-black uppercase text-white flex items-center gap-2">
                <DollarSign size={20} className="text-[#b6f23a]" /> Cierre Diario de Caja
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Regístralo al finalizar la jornada para cuadrar efectivo, transferencias y ventas del sistema.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              disabled={!storeId}
              className="rounded-xl bg-gradient-to-r from-[#b6f23a] to-emerald-400 px-6 py-3.5 text-xs font-black uppercase text-slate-950 hover:brightness-105 disabled:opacity-40 shadow-md"
            >
              Hacer Arqueo y Cierre de Caja
            </button>
          </div>
        ) : null
      ) : (
        <form onSubmit={handleClose} className="space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-xl font-black uppercase text-white flex items-center gap-2">
              <DollarSign size={22} className="text-[#b6f23a]" /> Formulario de Arqueo y Cierre
            </h3>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-xs font-bold text-slate-400 hover:text-white"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="cashAmount" className="mb-1 block text-xs font-bold uppercase text-slate-300">
                💵 Efectivo físico en caja
              </label>
              <input
                id="cashAmount"
                type="number"
                min="0"
                step="1"
                required
                placeholder="0"
                value={formData.cashAmount}
                onChange={(e) => setFormData({ ...formData, cashAmount: e.target.value })}
                className="w-full rounded-xl border border-slate-800 bg-[#090e1a] p-3 text-lg font-black text-white outline-none focus:border-[#b6f23a]"
              />
            </div>

            <div>
              <label htmlFor="transferAmount" className="mb-1 block text-xs font-bold uppercase text-slate-300">
                📲 Transferencias (Nequi / Daviplata / Wompi)
              </label>
              <input
                id="transferAmount"
                type="number"
                min="0"
                step="1"
                required
                placeholder="0"
                value={formData.transferAmount}
                onChange={(e) => setFormData({ ...formData, transferAmount: e.target.value })}
                className="w-full rounded-xl border border-slate-800 bg-[#090e1a] p-3 text-lg font-black text-white outline-none focus:border-[#b6f23a]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="closing-observations" className="mb-1 block text-xs font-bold uppercase text-slate-300">
              Observaciones o anotaciones de la jornada
            </label>
            <textarea
              id="closing-observations"
              rows={2}
              placeholder="Detalles sobre entregas pendientes, vales o notas del turno..."
              value={formData.observations}
              onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
              className="w-full rounded-xl border border-slate-800 bg-[#090e1a] p-3 text-xs text-white outline-none focus:border-[#b6f23a] resize-none"
            />
          </div>

          {/* Resumen de Arqueo en Vivo */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-slate-800 bg-[#090e1a] p-4 text-center">
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">Ventas en Sistema</p>
              <p className="mt-1 text-lg font-black text-white">{formatMoney(expected)}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">Total en Caja / Bancos</p>
              <p className="mt-1 text-lg font-black text-emerald-400">{formatMoney(enteredTotal)}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">Arqueo (Diferencia)</p>
              {difference === 0 ? (
                <p className="mt-1 text-base font-black text-emerald-300 flex items-center justify-center gap-1">
                  <CheckCircle2 size={16} /> Cuadre Perfecto
                </p>
              ) : difference > 0 ? (
                <p className="mt-1 text-base font-black text-cyan-300 flex items-center justify-center gap-1">
                  <TrendingUp size={16} /> Sobrante: +{formatMoney(difference)}
                </p>
              ) : (
                <p className="mt-1 text-base font-black text-rose-400 flex items-center justify-center gap-1">
                  <TrendingDown size={16} /> Faltante: {formatMoney(difference)}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !storeId}
            className="w-full rounded-xl bg-gradient-to-r from-[#b6f23a] to-emerald-400 py-4 text-xs font-black uppercase text-slate-950 hover:brightness-105 disabled:opacity-40 shadow-lg"
          >
            {loading ? "Guardando Cierre..." : "🔒 Confirmar y Cerrar Jornada de Caja"}
          </button>
        </form>
      )}
    </section>
  );
}
