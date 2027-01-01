import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { marketSessionBounds } from '@/lib/marketSession';
import {
  BIG_KEPT, DEPTH_STEP_MS, depthColumn, foldPrint, keepBig, MINUTE_MS, RECENT_KEPT, unpackColumn, unpackMinute, unpackTrades,
  type BeforeFile, type Book, type DepthColumn, type FlowTotalsFile, type Print, type ScanFile, type TapeKind, type TapeMinute, type TapeSnapshot, type TapeUpdate, type TradesFile,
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
/** How long the book's own readings are kept for "added and pulled". */
const BOOKS_MS = 45_000;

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
  /** Every trade of the session, once they have been fetched; null until then. */
  trades: Print[] | null = null;
  /** The book as it stood over the last minute or so, oldest first. */
  books: Book[] = [];
  private tradesSeq = 0;
  private tradesAsk: AbortController | null = null;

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
    this.tradesAsk?.abort();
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
    this.books = first.book ? [first.book] : [];
    this.trades = null;
    this.set('live', true);
    if (first.kind === 'trades' || first.kind === 'modelled') void this.askTrades();
  }

  /** The session's trades one by one. They come after the snapshot, so the charts need not wait for them. */
  private async askTrades(wait = RETRY_MS) {
    this.tradesAsk?.abort();
    const controller = this.tradesAsk = new AbortController();
    const { session } = this;
    try {
      const res = await fetch(`${API}/api/flow/${encodeURIComponent(this.symbol)}/trades`, { cache: 'no-store', signal: controller.signal });
      if (!res.ok) throw new Error(String(res.status));
      const file = await res.json() as TradesFile;
      if (controller.signal.aborted || file.session !== session || this.session !== session) return;
      this.takeTrades(file);
    } catch {
      // The desk works without them; they are asked for again while someone looks.
      if (!controller.signal.aborted) window.setTimeout(() => { if (this.tradesAsk === controller && this.listeners.size) void this.askTrades(Math.min(60_000, wait * 2)); }, wait);
    }
  }
  takeTrades(file: TradesFile) {
    const trades = unpackTrades(file);
    // The stream may have run on past the file, or be a little behind it.
    const more = this.seq - file.seq;
    if (more > this.recent.length) return;
    if (more > 0) trades.push(...this.recent.slice(-more));
    this.trades = trades;
    this.tradesSeq = Math.max(file.seq, this.seq);
    this.set(this.state, true);
  }

  apply(next: TapeUpdate) {
    this.at = next.at;
    next.prints.forEach((print, i) => {
      // Trades already in the snapshot can come once more on the stream.
      if (next.from + i + 1 <= this.seq) return;
      foldPrint(this.minutes, print, this.band);
      keepBig(this.big, print, BIG_KEPT);
      this.recent.push(print);
      if (this.trades && next.from + i + 1 > this.tradesSeq) { this.trades.push(print); this.tradesSeq = next.from + i + 1; }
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
      this.books.push(next.book);
      while (this.books.length > 2 && this.books[1].at < next.book.at - BOOKS_MS) this.books.shift();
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
  /** Every trade one by one, or null while they are not to be had. */
  trades: Print[] | null;
  /** The book some half a minute before, to see what was added and pulled. */
  earlier: Book | null;
  /** `earlier` is known by whole rows only. */
  earlierByRow: boolean;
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
  if (cut == null) return { kind, session, symbol, band, lot, now, past: false, minutes: tape.minutes, big: tape.big, recent: tape.recent, thinned: false, depth: tape.depth, book: tape.book, trades: tape.trades, ...bookBefore(tape, tape.book?.at ?? 0) };
  const until = <T extends { at: number }>(items: T[], span: number) => items.filter(item => item.at + span <= cut);
  const depth = until(tape.depth, DEPTH_STEP_MS);
  // With every trade at hand any moment has its own tape; without, only the latest are kept one by one, and before them the largest stand in.
  const trades = tape.trades ? tape.trades.slice(0, countUntil(tape.trades, cut)) : null;
  const recent = trades ? trades.slice(-RECENT_KEPT) : tape.recent.filter(print => print[0] <= cut);
  return {
    kind, session, symbol, band, lot, now: cut, past: true, minutes: until(tape.minutes, MINUTE_MS), big: tape.big.filter(print => print[0] <= cut),
    recent: recent.length ? recent : tape.big.filter(print => print[0] <= cut),
    thinned: !recent.length,
    depth, book: bookOf(depth.at(-1), band), trades, earlier: bookOf(depth.at(-1 - CHANGE_MS / DEPTH_STEP_MS), band), earlierByRow: true,
  };
}

/** How long "just now" is for what was added to the book and pulled from it. */
export const CHANGE_MS = 30_000;
function bookBefore(tape: TapeStore, now: number): Pick<TapeView, 'earlier' | 'earlierByRow'> {
  const held = tape.books.filter(book => book.at <= now - CHANGE_MS).at(-1);
  if (held) return { earlier: held, earlierByRow: false };
  // Just opened: the history of the book stands in.
  const column = tape.depth.filter(item => item.at + DEPTH_STEP_MS <= now - CHANGE_MS + DEPTH_STEP_MS / 2).at(-1);
  return { earlier: column && column.at > now - CHANGE_MS * 2 ? bookOf(column, tape.band) : null, earlierByRow: true };
}
/** How many trades had come by a moment; they are in time order. */
function countUntil(trades: readonly Print[], until: number): number {
  let low = 0;
  let high = trades.length;
  while (low < high) { const middle = (low + high) >> 1; if (trades[middle][0] <= until) low = middle + 1; else high = middle; }
  return low;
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

/** Where the session before traded; null until it is known, or when the source cannot say. */
export function useBefore(symbol: string, session: string): BeforeFile | null {
  const [held, setHeld] = useState<BeforeFile | null>(null);
  useEffect(() => {
    setHeld(null);
    if (!session) return undefined;
    const controller = new AbortController();
    void fetch(`${API}/api/flow/${encodeURIComponent(symbol)}/before`, { signal: controller.signal }).then(async res => { if (res.ok) setHeld(await res.json() as BeforeFile); }).catch(() => { /* the chart does without */ });
    return () => controller.abort();
  }, [symbol, session]);
  return held;
}

const SCAN_MS = 20_000;
/** Order-flow moments across every name, asked for again while shown. */
export function useScan(cut: number | null, active = true): ScanFile | null {
  const [held, setHeld] = useState<ScanFile | null>(null);
  useEffect(() => {
    if (!active) return undefined;
    const controller = new AbortController();
    let timer = 0;
    const ask = async () => {
      let wait = SCAN_MS;
      try {
        const res = await fetch(`${API}/api/flow/scan${cut == null ? '' : `?until=${cut}`}`, { cache: 'no-store', signal: controller.signal });
        if (res.ok) { const file = await res.json() as ScanFile; if (file.pending) wait = 1_000; else if (cut != null) wait = 0; setHeld(file); }
      } catch { /* asked again below */ }
      if (!controller.signal.aborted && wait) timer = window.setTimeout(() => void ask(), wait);
    };
    timer = window.setTimeout(() => void ask(), cut == null ? 0 : 250);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [cut, active]);
  return held;
}
