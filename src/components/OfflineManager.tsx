"use client";

import { useEffect, useState } from "react";
import { flushOfflineQueue, getOfflineQueue } from "@/lib/offline-queue";

export function OfflineManager() {
  const [isOnline, setIsOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine);
  const [pendingCount, setPendingCount] = useState(() => getOfflineQueue().length);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const updateQueueCount = () => {
      setPendingCount(getOfflineQueue().length);
    };

    const handleOnline = async () => {
      setIsOnline(true);
      const result = await flushOfflineQueue();
      setPendingCount(result.remaining);
      if (result.synced > 0) {
        setSyncMessage(`Sincronizadas ${result.synced} operaciones pendientes.`);
        setTimeout(() => setSyncMessage(null), 4000);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("origenes-offline-queue-updated", updateQueueCount);

    if (navigator.onLine && getOfflineQueue().length > 0) {
      handleOnline();
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("origenes-offline-queue-updated", updateQueueCount);
    };
  }, []);

  if (isOnline && pendingCount === 0 && !syncMessage) {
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
          Modo sin conexion activo. Los cambios operativos quedaran en cola local.
        </p>
      )}
      {isOnline && pendingCount > 0 && (
        <p className="text-orange-400">
          Sincronizando {pendingCount} operacion(es) pendiente(s)...
        </p>
      )}
      {syncMessage && <p className="text-emerald-400">{syncMessage}</p>}
    </div>
  );
}
