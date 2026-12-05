"use client";

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

const notifyListeners = () => {
  listeners.forEach((listener) => listener());
};

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    window.addEventListener("online", notifyListeners);
    window.addEventListener("offline", notifyListeners);
  }

  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("online", notifyListeners);
      window.removeEventListener("offline", notifyListeners);
    }
  };
}

function getSnapshot() {
  return navigator.onLine;
}

export function useOnlineStatus() {
  return useSyncExternalStore(subscribe, getSnapshot, () => true);
}
