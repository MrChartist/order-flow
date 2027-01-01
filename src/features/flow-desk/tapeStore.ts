import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { marketSessionBounds } from '@/lib/marketSession';
import {
  BIG_KEPT, DEPTH_STEP_MS, depthColumn, foldPrint, keepBig, MINUTE_MS, RECENT_KEPT, unpackColumn, unpackMinute,
  type Book, type DepthColumn, type FlowTotalsFile, type Print, type TapeKind, type TapeMinute, type TapeSnapshot, type TapeUpdate,
} from '@/lib/orderFlow';

/**
 * One name's tape in the page: the whole session when it is opened, then each
 * trade and the book as the server sends them. It is held outside React and
 * changed in place, as it grows by tens of trades a second; `version` says
 * that it has changed.
 */
const API = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
/** Trades reach the screen at most this often. */
const COMMIT_MS = 400;
const POLL_MS = 15_000;
const RETRY_MS = 4_000;

export type TapeState = 'loading' | 'live' | 'lost' | 'failed';

export class TapeStore {
  readonly symbol: string;
  version = 0;
  state: TapeState = 'loading';
  session = '';
  kind: TapeKind = 'none';
  band = 1;
  lot = 1;
  /** The market's clock when last heard. */
  at = 0;
  seq = 0;
  minutes: TapeMinute[] = [];
  big: Print[] = [];
  recent: Print[] = [];
  depth: DepthColumn[] = [];
  book: Book | null = null;

  private listeners = new Set<() => void>();
  private source: EventSource | null = null;
  private timer = 0;
  private commitTimer = 0;
  private committedAt = 0;
  private stopSoon = 0;
  private asking: AbortController | null = null;

  constructor(symbol: string) { this.symbol = symbol; }

  readonly snapshot = () => this.version;
  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    window.clearTimeout(this.stopSoon);
    if (!this.source && !this.timer) this.start();
    return () => {
      this.listeners.delete(listener);
      // Strict mode mounts twice: only a real leave closes the stream.
      if (!this.listeners.size) this.stopSoon = window.setTimeout(() => { if (!this.listeners.size) this.stop(); }, 100);
    };
  };

  private start() {
    if (typeof EventSource === 'undefined') {
      void this.ask();
      this.timer = window.setInterval(() => void this.ask(), POLL_MS);
      return;
    }
    const source = new EventSource(`${API}/api/flow/${encodeURIComponent(this.symbol)}/stream`);
    this.source = source;
    source.addEventListener('tape', event => this.load(JSON.parse((event as MessageEvent<string>).data) as TapeSnapshot));
    source.addEventListener('trades', event => this.apply(JSON.parse((event as MessageEvent<string>).data) as TapeUpdate));
    source.onerror = () => {
      this.set(this.minutes.length ? 'lost' : 'failed');
      // The browser opens it again by itself, unless the server turned it away.
      if (source.readyState === 2) window.setTimeout(() => { if (this.source === source) { this.stop(); if (this.listeners.size) this.start(); } }, RETRY_MS);
    };
  }

  private stop() {
    this.source?.close();
    this.source = null;
    this.asking?.abort();
    window.clearInterval(this.timer);
    window.clearTimeout(this.commitTimer);
    this.timer = 0;
    this.commitTimer = 0;
  }

  private async ask() {
    this.asking?.abort();
    const controller = this.asking = new AbortController();
    try {
      const res = await fetch(`${API}/api/flow/${encodeURIComponent(this.symbol)}`, { cache: 'no-store', signal: controller.signal });
      if (!res.ok) throw new Error(String(res.status));
      this.load(await res.json() as TapeSnapshot);
    } catch { if (!controller.signal.aborted) this.set(this.minutes.length ? 'lost' : 'failed'); }
  }

  load(first: TapeSnapshot) {
    this.session = first.session;
    this.kind = first.kind;
    this.band = first.band;
    this.lot = Math.max(1, first.lot);
    this.at = first.at;
    this.seq = first.seq;
    this.minutes = first.minutes.map(unpackMinute);
    this.big = first.big;
    this.recent = first.recent;
    this.depth = first.depth.map(unpackColumn);
    this.book = first.book;
    this.set('live', true);
  }

  apply(next: TapeUpdate) {
    this.at = next.at;
    next.prints.forEach((print, i) => {
      // Trades already in the snapshot can come once more on the stream.
      if (next.from + i + 1 <= this.seq) return;
      foldPrint(this.minutes, print, this.band);
      keepBig(this.big, print, BIG_KEPT);
      this.recent.push(print);
    });
    this.seq = Math.max(this.seq, next.from + next.prints.length);
    if (this.recent.length > RECENT_KEPT * 1.2) this.recent = this.recent.slice(-RECENT_KEPT);
    for (const packed of next.minutes ?? []) {
      const minute = unpackMinute(packed);
      const i = this.minutes.findIndex(item => item.at >= minute.at);
      if (i < 0) this.minutes.push(minute);
      else if (this.minutes[i].at === minute.at) { if (this.minutes[i].est) this.minutes[i] = minute; } else this.minutes.splice(i, 0, minute);
    }
    if (next.book) {
      this.book = next.book;
      const column = depthColumn(next.book, this.band, Math.floor(next.book.at / DEPTH_STEP_MS) * DEPTH_STEP_MS);
      if (column) {
        if (this.depth.at(-1)?.at === column.at) this.depth[this.depth.length - 1] = column;
        else if ((this.depth.at(-1)?.at ?? 0) < column.at) this.depth.push(column);
      }
    }
    this.set('live');
  }

  private set(state: TapeState, now = false) {
    const turned = state !== this.state;
    this.state = state;
    const wait = now || turned ? 0 : Math.max(0, this.committedAt + COMMIT_MS - Date.now());
    if (!wait) this.commit();
    else this.commitTimer ||= window.setTimeout(() => this.commit(), wait);
  }

  private commit() {
    window.clearTimeout(this.commitTimer);
    this.commitTimer = 0;
    this.committedAt = Date.now();
    this.version++;
    for (const listener of this.listeners) listener();
  }
}

/** The tape of a name, kept live while the component stands. Read the store again whenever `version` moves. */
export function useTape(symbol: string): { tape: TapeStore; version: number } {
  const tape = useMemo(() => new TapeStore(symbol), [symbol]);
  const version = useSyncExternalStore(tape.subscribe, tape.snapshot, tape.snapshot);
  return { tape, version };
}

/** What a tape holds at a moment: everything when `cut` is null, else only what had happened by then. */
export interface TapeView {
  kind: TapeKind;
  session: string;
  symbol: string;
  band: number;
  lot: number;
  now: number;
  past: boolean;
  minutes: TapeMinute[];
  big: Print[];
  recent: Print[];
  /** `recent` is only the largest trades: the rest are not kept one by one this far back. */
  thinned: boolean;
  depth: DepthColumn[];
  book: Book | null;
}

export function tapeAt(tape: TapeStore, cut: number | null): TapeView {
  const { kind, session, symbol, band, lot } = tape;
  // After hours the desk stands where trading stopped: "the last minute" is then the session's last, not an empty one.
  const over = session !== '' && tape.at > marketSessionBounds(Date.parse(`${session}T12:00:00+05:30`)).close;
  const now = over && tape.minutes.length ? tape.minutes[tape.minutes.length - 1].at + MINUTE_MS : tape.at;
  if (cut == null) return { kind, session, symbol, band, lot, now, past: false, minutes: tape.minutes, big: tape.big, recent: tape.recent, thinned: false, depth: tape.depth, book: tape.book };
  const until = <T extends { at: number }>(items: T[], span: number) => items.filter(item => item.at + span <= cut);
  const depth = until(tape.depth, DEPTH_STEP_MS);
  const recent = tape.recent.filter(print => print[0] <= cut);
  return {
    kind, session, symbol, band, lot, now: cut, past: true, minutes: until(tape.minutes, MINUTE_MS), big: tape.big.filter(print => print[0] <= cut),
    // Only the latest trades are kept one by one; before them the largest stand in.
    recent: recent.length ? recent : tape.big.filter(print => print[0] <= cut),
    thinned: !recent.length,
    depth, book: bookOf(depth.at(-1), band),
  };
}

/** A book put back together from the column kept of it: one level a row, no order counts. */
function bookOf(column: DepthColumn | undefined, band: number): Book | null {
  if (!column) return null;
  const book: Book = { at: column.at, bids: [], asks: [] };
  const middle = (column.bid + column.ask) / 2;
  column.sizes.forEach((units, i) => {
    if (!units) return;
    const price = Math.round((column.row + i) * band * 100) / 100;
    if (price <= middle) book.bids.unshift([price, units, 0]); else book.asks.push([price, units, 0]);
  });
  return book;
}

const TOTALS_MS = 5_000;
/** Every name's buys and sells, asked for again every few seconds while shown. */
export function useFlowTotals(cut: number | null, active = true): FlowTotalsFile | null {
  const [held, setHeld] = useState<FlowTotalsFile | null>(null);
  useEffect(() => {
    if (!active) return undefined;
    const controller = new AbortController();
    let timer = 0;
    const ask = async () => {
      let pending = true;
      try {
        const res = await fetch(`${API}/api/flow${cut == null ? '' : `?until=${cut}`}`, { cache: 'no-store', signal: controller.signal });
        if (res.ok) { const file = await res.json() as FlowTotalsFile; pending = file.pending > 0; setHeld(file); }
      } catch { /* asked again below */ }
      if (!controller.signal.aborted && (cut == null || pending)) timer = window.setTimeout(() => void ask(), pending ? 800 : TOTALS_MS);
    };
    // Dragging the time slider asks once it rests.
    timer = window.setTimeout(() => void ask(), cut == null ? 0 : 150);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [cut, active]);
  return held;
}
