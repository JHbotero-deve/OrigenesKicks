export interface OfflineAction {
  id: string;
  endpoint: string;
  method: "POST" | "PATCH" | "PUT" | "DELETE";
  payload: unknown;
  createdAt: string;
  label: string;
  retryCount: number;
  maxRetries: number;
  priority: "CRITICAL" | "HIGH" | "NORMAL" | "LOW";
  lastError?: string;
  lastErrorTime?: string;
  expiresAt?: string;
}

const STORAGE_KEY = "origenes_kicks_offline_queue_v1";
const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_PRIORITY: "NORMAL" = "NORMAL";
const ACTION_TTL_MS = 24 * 60 * 60 * 1000; // 24 horas

function isExpired(action: OfflineAction): boolean {
  if (!action.expiresAt) return false;
  return new Date(action.expiresAt) < new Date();
}

function deduplicateActions(actions: OfflineAction[]): OfflineAction[] {
  const seen = new Set<string>();
  return actions.filter((action) => {
    const key = `${action.method}:${action.endpoint}:${JSON.stringify(action.payload)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    // Remover acciones expiradas durante la deduplicación
    if (isExpired(action)) return false;
    return true;
  });
}

function getNextRetryDelay(attempt: number): number {
  // Backoff exponencial: 1s, 2s, 4s, 8s, etc.
  return Math.pow(2, attempt) * 1000;
}

export function getOfflineQueue(): OfflineAction[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OfflineAction[];
    // Filtrar acciones expiradas
    return parsed.filter((action) => !isExpired(action));
  } catch {
    return [];
  }
}

function saveOfflineQueue(items: OfflineAction[], dispatchEvent = true): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  // Solo dispatch si el parámetro lo indica (usar false para actualizaciones intermedias)
  if (dispatchEvent) {
    window.dispatchEvent(new Event("origenes-offline-queue-updated"));
  }
}

export function enqueueOfflineAction(
  action: Omit<OfflineAction, "id" | "createdAt" | "retryCount" | "maxRetries" | "priority" | "lastError" | "lastErrorTime" | "expiresAt">
): OfflineAction {
  const now = new Date();
  const item: OfflineAction = {
    ...action,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now.toISOString(),
    retryCount: 0,
    maxRetries: DEFAULT_MAX_RETRIES,
    priority: DEFAULT_PRIORITY,
    lastError: undefined,
    lastErrorTime: undefined,
    // Establecer TTL: 24 horas desde creación si no tiene expiry
    expiresAt: new Date(now.getTime() + ACTION_TTL_MS).toISOString(),
  };

  const current = getOfflineQueue();
  // Filtrar duplicados y expiradas, luego añadir el nuevo item
  const filtered = deduplicateActions([...current, item]);
  saveOfflineQueue(filtered);
  return item;
}

export async function flushOfflineQueue(): Promise<{
  synced: number;
  failed: number;
  remaining: number;
  details: { id: string; error?: string }[];
}> {
  if (typeof window === "undefined") {
    return { synced: 0, failed: 0, remaining: 0, details: [] };
  }

  const queue = getOfflineQueue();
  
  if (queue.length === 0) {
    return { synced: 0, failed: 0, remaining: 0, details: [] };
  }

  // Filtrar acciones expiradas antes de procesar
  const nonExpired = queue.filter((action) => !isExpired(action));
  
  // Si todas expiraron, limpiar la cola
  if (nonExpired.length === 0) {
    saveOfflineQueue([]);
    return { synced: 0, failed: 0, remaining: 0, details: [] };
  }

  // Separar por prioridad: CRITICAL primero, luego HIGH, luego NORMAL, luego LOW
  const priorityOrder: Record<string, number> = {
    CRITICAL: 0,
    HIGH: 1,
    NORMAL: 2,
    LOW: 3,
  };

  const sortedQueue = nonExpired.sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
  );

  const remaining: OfflineAction[] = [];
  const syncedCount = 0;
  const failedCount = 0;
  const details: { id: string; error?: string }[] = [];

  // Para tracking - usaremos closures mutables
  let synced = 0;
  let failed = 0;

  // Procesar acciones con prioridad y retrasos exponenciales
  for (const item of sortedQueue) {
    const retryDelay = getNextRetryDelay(item.retryCount);
    
    try {
      // Pequeño retraso para backoff exponencial si ha habido reintentos previos
      if (item.retryCount > 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelay));
      }

      const response = await fetch(item.endpoint, {
        method: item.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.payload),
      });

      if (response.ok) {
        synced += 1;
        details.push({ id: item.id });
      } else if (response.status >= 400 && response.status < 500) {
        // Error 4xx (cliente): marcar como fallida permanentemente
        // Incluir información del error si está disponible
        const errorText = await response.text();
        failed += 1;
        details.push({
          id: item.id,
          error: `Error cliente (${response.status}): ${errorText.substring(0, 200)}`,
        });
        // Incrementar retryCount para registro, pero no reintentar
        item.retryCount += 1;
      } else {
        // Error 5xx (servidor): reintentar
        item.retryCount += 1;
        
        if (item.retryCount <= item.maxRetries) {
          // Añadir de nuevo a la cola con retryCount incrementado
          remaining.push(item);
          // Guardar progreso intermediario
          saveOfflineQueue(remaining, false);
          // Detener procesamiento temporal y reintentar después
          // Los items restantes se reintentarán en el próximo flush
          details.push({
            id: item.id,
            error: `Error servidor (${response.status}), reintentando...`,
          });
        } else {
          // Máximo de reintentos alcanzado
          failed += 1;
          details.push({
            id: item.id,
            error: `Máximo de ${item.maxRetries} reintentos alcanzado`,
          });
        }
      }
    } catch (error) {
      // Error de red o fetch error
      item.retryCount += 1;
      
      if (item.retryCount <= item.maxRetries) {
        remaining.push(item);
        saveOfflineQueue(remaining, false);
        details.push({
          id: item.id,
          error: `Error de red, reintentando (${item.retryCount}/${item.maxRetries})`,
        });
      } else {
        failed += 1;
        details.push({
          id: item.id,
          error: `Error de red después de ${item.maxRetries} reintentos: ${(error as Error).message}`,
        });
      }
    }
  }

  // Guardar cola restante con los retryCounts actualizados
  saveOfflineQueue(remaining);
  
  return {
    synced: synced,
    failed: failed,
    remaining: remaining.length,
    details,
  };
}