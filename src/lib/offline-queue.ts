export interface OfflineAction {
  id: string;
  endpoint: string;
  method: "POST" | "PATCH" | "PUT" | "DELETE";
  payload: unknown;
  createdAt: string;
  label: string;
}

const STORAGE_KEY = "origenes_kicks_offline_queue_v1";

export function getOfflineQueue(): OfflineAction[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOfflineQueue(items: OfflineAction[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("origenes-offline-queue-updated"));
}

export function enqueueOfflineAction(
  action: Omit<OfflineAction, "id" | "createdAt">
): OfflineAction {
  const item: OfflineAction = {
    ...action,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  const current = getOfflineQueue();
  saveOfflineQueue([...current, item]);
  return item;
}

export async function flushOfflineQueue(): Promise<{
  synced: number;
  failed: number;
  remaining: number;
}> {
  if (typeof window === "undefined" || !navigator.onLine) {
    const remaining = getOfflineQueue().length;
    return { synced: 0, failed: 0, remaining };
  }

  const queue = getOfflineQueue();
  if (queue.length === 0) {
    return { synced: 0, failed: 0, remaining: 0 };
  }

  const remaining: OfflineAction[] = [];
  let synced = 0;
  let failed = 0;

  for (const item of queue) {
    try {
      const response = await fetch(item.endpoint, {
        method: item.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.payload),
      });

      if (response.ok) {
        synced += 1;
      } else if (response.status >= 400 && response.status < 500) {
        failed += 1;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  saveOfflineQueue(remaining);
  return { synced, failed, remaining: remaining.length };
}