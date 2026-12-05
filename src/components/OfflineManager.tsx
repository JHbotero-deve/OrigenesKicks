"use client";

import { useEffect, useState } from "react";
import { flushOfflineQueue, getOfflineQueue } from "@/lib/offline-queue";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export function OfflineManager() {
  const isOnline = useOnlineStatus();
  const [pendingCount, setPendingCount] = useState(0);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
        console.error("No se pudo registrar el modo offline:", error);
      });
    }

    const updateQueueCount = () => {
      setPendingCount(getOfflineQueue().length);
    };

    const initialQueueTimer = window.setTimeout(updateQueueCount, 0);

    const handleOnline = async () => {
      setSyncError(null);
      try {
        const result = await flushOfflineQueue();
        setPendingCount(result.remaining);
        if (result.failed > 0) {
          // Mostrar mensaje genérico + detalles en consola
          setSyncError(`${result.failed} operación(es) no se pudieron sincronizar.`);
          // Log detalles de errores para debugging
          result.details.slice(0, 3).forEach((detail) => {
            if (detail.error) {
              console.warn("Error en operación offline:", detail.id, detail.error);
            }
          });
        }
        if (result.synced > 0) {
          setSyncMessage(`Sincronizadas ${result.synced} operaciones pendientes.`);
          setTimeout(() => setSyncMessage(null), 4000);
        }
      } catch (error) {
        console.error("Error al sincronizar operaciones pendientes:", error);
        setSyncError("No se pudieron sincronizar las operaciones pendientes.");
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("origenes-offline-queue-updated", updateQueueCount);

    if (navigator.onLine && getOfflineQueue().length > 0) {
      handleOnline();
    }

    return () => {
      window.clearTimeout(initialQueueTimer);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("origenes-offline-queue-updated", updateQueueCount);
    };
  }, []);

  if (isOnline && pendingCount === 0 && !syncMessage && !syncError) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 max-w-xs rounded-2xl border border-neutral-800 bg-black/95 px-4 py-3 text-xs font-bold text-white shadow-2xl"
    >
      {!isOnline && (
        <p className="text-amber-400">
          Sin conexión. Las operaciones necesitan internet; solo hay acceso a páginas públicas guardadas.
        </p>
      )}
      {isOnline && pendingCount > 0 && (
        <p className="text-orange-400">
          Sincronizando {pendingCount} operacion(es) pendiente(s)...
        </p>
      )}
      {syncError && <p className="text-red-400">{syncError}</p>}
      {syncMessage && <p className="text-emerald-400">{syncMessage}</p>}
    </div>
  );
}
