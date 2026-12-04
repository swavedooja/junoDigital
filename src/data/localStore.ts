import { useSyncExternalStore } from 'react';

// ─── Browser-local data store ────────────────────────────────────────
//
// ⚠️ Stand-in for a backend. Data lives in this browser's localStorage only:
// changes made on one device are not seen on another, and clearing site data
// resets everything to the seed. Swap the read/write here (or the modules that
// use it) for API calls when a backend exists.

export interface LocalStore<T> {
  read: () => T;
  /** Saves and notifies subscribers. Throws if storage is full or unavailable. */
  write: (value: T) => void;
  /** React hook: the current value, re-rendering on change (also from other tabs). */
  useValue: () => T;
}

export function createLocalStore<T>(key: string, seed: () => T): LocalStore<T> {
  let cache: T | undefined;
  const listeners = new Set<() => void>();

  const read = (): T => {
    if (cache === undefined) {
      try {
        const raw = localStorage.getItem(key);
        cache = raw ? (JSON.parse(raw) as T) : seed();
      } catch {
        cache = seed();
      }
    }
    return cache;
  };

  const write = (value: T) => {
    // Write first: if storage is full this throws and the in-memory state stays unchanged.
    localStorage.setItem(key, JSON.stringify(value));
    cache = value;
    listeners.forEach((listener) => listener());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) {
        cache = undefined;
        listener();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  };

  return {
    read,
    write,
    useValue: () => useSyncExternalStore(subscribe, read),
  };
}

export const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** True when a storage write failed because the browser's quota is used up. */
export const isQuotaError = (error: unknown): boolean =>
  error instanceof DOMException &&
  (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');
