import { useSyncExternalStore } from 'react';

/** The reader's starred names, kept in this browser. */
const KEY = 'orderFlow:watchlist:v1';
const listeners = new Set<() => void>();
let held: ReadonlySet<string> | null = null;

function read(): ReadonlySet<string> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return new Set(Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : []);
  } catch { return new Set(); }
}
const snapshot = () => (held ??= read());
const tell = () => { for (const listener of listeners) listener(); };

export function toggleStar(symbol: string): void {
  const next = new Set(snapshot());
  if (!next.delete(symbol)) next.add(symbol);
  held = next;
  try { localStorage.setItem(KEY, JSON.stringify([...next])); } catch { /* blocked: the stars last this visit */ }
  tell();
}

// Another tab starred something.
const onStorage = (event: StorageEvent) => { if (event.key === KEY || event.key === null) { held = null; tell(); } };
function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener('storage', onStorage);
  listeners.add(listener);
  return () => { listeners.delete(listener); if (!listeners.size) window.removeEventListener('storage', onStorage); };
}

export function useWatchlist(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** Tests start from an empty list. */
export function forgetWatchlist(): void { held = null; tell(); }
