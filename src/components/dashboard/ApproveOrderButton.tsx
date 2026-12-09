"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { approveOrder } from "@/lib/actions";

export function ApproveOrderButton({
  pedidoId,
  disabled,
  label,
}: {
  pedidoId: string;
  disabled: boolean;
  label: string;
}) {
  const isOnline = useOnlineStatus();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleApprove = async () => {
    if (!isOnline || !navigator.onLine) {
      setError("Necesitas conexión a internet para validar el pago.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await approveOrder(pedidoId);
      if (!result.success) {
        setError(result.error || "No se pudo aprobar el pedido.");
        return;
      }

      window.location.reload();
    } catch (error) {
      console.error("Error al aprobar el pedido:", error);
      setError("No se pudo confirmar el resultado. Recarga el pedido antes de volver a intentarlo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {!isOnline && (
        <p className="mb-2 text-xs font-semibold text-amber-700" role="status">
          Sin conexión. La aprobación requiere internet.
        </p>
      )}
      {error && <p className="mb-2 text-xs font-semibold text-red-700" role="alert">{error}</p>}
      <Button
        type="button"
        onClick={handleApprove}
        disabled={disabled || loading || !isOnline}
        className="w-full bg-gradient-to-r from-emerald-400 to-teal-400 py-4 text-xs font-black uppercase italic text-slate-950 hover:from-emerald-300 hover:to-teal-300 shadow-[0_4px_16px_rgba(16,185,129,0.2)]"
      >
        {loading ? "Procesando..." : !isOnline ? "Sin conexión" : label}
      </Button>
    </div>
  );
}

