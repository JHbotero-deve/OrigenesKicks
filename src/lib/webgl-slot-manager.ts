"use client";

type Listener = () => void;

const MAX_ACTIVE_WEBGL_SLOTS = 8;

const visibleCards = new Map<string, number>();
let activeOrder: string[] = [];
const listeners = new Set<Listener>();
let sequence = 0;

function recomputeActive() {
  const ranked = Array.from(visibleCards.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_ACTIVE_WEBGL_SLOTS)
    .map(([id]) => id);

  const changed =
    ranked.length !== activeOrder.length ||
    ranked.some((id, idx) => activeOrder[idx] !== id);

  if (changed) {
    activeOrder = ranked;
    listeners.forEach((listener) => listener());
  }
}

export function setCardVisible(id: string, visible: boolean) {
  if (visible) {
    if (!visibleCards.has(id)) {
      visibleCards.set(id, ++sequence);
    }
  } else {
    visibleCards.delete(id);
  }
  recomputeActive();
}

export function prioritizeCard(id: string) {
  visibleCards.set(id, ++sequence + 10000);
  recomputeActive();
}

export function isCard3DActive(id: string): boolean {
  return activeOrder.includes(id);
}

export function subscribeWebGLSlots(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
