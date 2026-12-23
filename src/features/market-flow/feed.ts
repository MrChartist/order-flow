import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { applyTick, combineMonths, unpackSeries, type FuturesCandle, type FuturesFile, type FuturesMonth, type FuturesSeries, type LiveTick } from '@/lib/futuresSeries';
import { isMarketSessionTime } from '@/lib/marketSession';
import { parseMarketFile, type ContractMarket } from '../options-scanner/contractScanModel';

/**
 * The page's data, all from its own server (server/index.mjs), whichever
 * provider feeds it.
 *
 *   /api/market    every underlying's option chain, a new file each minute
 *   /api/futures   every underlying's futures in one answer; afterwards only
 *                  what changed since the version held
 *   /api/stream    pushed: live ticks, and word that a new file is ready
 *
 * One FlowFeed holds it all outside React. Ticks are folded in as they come
 * and handed to React at most once every COMMIT_MS, so a busy second is one
 * redraw. Where the stream cannot open (an old proxy, a test), the files are
 * asked for on a timer instead.
 */

const API = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

/** Ticks reach the board at most this often. */
export const COMMIT_MS = 1000;
const POLL_MS = 60_000;
const RETRY_MS = 3_000;

/** How the provider's own connection stands (Dhan: its live feed). */
export interface FeedHealth {
  state: 'starting' | 'live' | 'polling' | 'refused';
  message: string | null;
  backfill: { read: number; total: number } | null;
}

export interface FeedStatus {
  provider: { id: string; label: string; alwaysLive: boolean; streams?: boolean };
  ready: boolean;
  clock?: number;
  /** The session the server's provider is on: today's, or a recorded day being replayed. */
  session?: string;
  lastError: { message: string } | null;
  feed?: FeedHealth | null;
}

export interface FeedSnapshot {
  market: ContractMarket | null;
  /** Null: no future is listed for the name. */
  series: ReadonlyMap<string, FuturesSeries | null>;
  failed: ReadonlySet<string>;
  ticks: ReadonlyMap<string, LiveTick>;
  status: FeedStatus | null;
  /** The stream is open. */
  connected: boolean;
  /** When the last tick arrived, by this computer's clock; null before one has. */
  tickAt: number | null;
  error: string | null;
}

const EMPTY: FeedSnapshot = { market: null, series: new Map(), failed: new Set(), ticks: new Map(), status: null, connected: false, tickAt: null, error: null };

export async function fetchMarket(signal?: AbortSignal): Promise<ContractMarket | null> {
  // `no-cache`: ask every time, but take "not changed" for an answer.
  const res = await fetch(`${API}/api/market`, { cache: 'no-cache', signal });
  if (!res.ok) throw new Error(res.status === 503 ? ((await res.json().catch(() => null))?.error ?? 'The market is still loading.') : `Market ${res.status}`);
  return parseMarketFile(await res.json());
}

/** One underlying's months with everything the source has a minute: open, high, low, volume and who traded. The detail's chart asks for it. */
export async function fetchFutures(symbol: string, session: string, signal?: AbortSignal): Promise<FuturesSeries | null> {
  const res = await fetch(`${API}/api/futures/${encodeURIComponent(symbol)}?session=${session}`, { cache: 'no-store', signal });
  if (!res.ok) throw new Error(`Futures ${symbol}: ${res.status}`);
  const body = await res.json() as { months: FuturesMonth[] };
  return combineMonths(symbol, body.months ?? []);
}

export class FlowFeed {
  private held: FeedSnapshot = EMPTY;
  private draft: FeedSnapshot = EMPTY;
  private listeners = new Set<() => void>();
  private users = 0;
  private source: EventSource | null = null;
  private stopSoon = 0;
  private commitTimer = 0;
  private committedAt = 0;
  private timer = 0;
  private version = 0;
  private marketBusy = false;
  private marketAgain = false;
  private futuresBusy = false;
  private futuresAgain = false;
  private askedAt = 0;

  readonly snapshot = () => this.held;
  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    if (this.users++ === 0) { window.clearTimeout(this.stopSoon); if (!this.timer) this.start(); }
    return () => {
      this.listeners.delete(listener);
      // Strict mode mounts twice: only a real leave closes the stream.
      if (--this.users === 0) this.stopSoon = window.setTimeout(() => this.stop(), 100);
    };
  };

  readonly refresh = () => { this.set({ error: null }, true); void this.loadMarket(); void this.loadFutures(); };

  private start() {
    void this.loadStatus();
    void this.loadMarket();
    void this.loadFutures();
    this.openStream();
    this.timer = window.setInterval(() => this.beat(), RETRY_MS);
    document.addEventListener('visibilitychange', this.onVisible);
  }

  private stop() {
    if (this.users) return;
    window.clearInterval(this.timer);
    window.clearTimeout(this.commitTimer);
    this.timer = 0;
    this.commitTimer = 0;
    this.source?.close();
    this.source = null;
    this.version = 0;
    document.removeEventListener('visibilitychange', this.onVisible);
    this.held = this.draft = EMPTY;
  }

  private readonly onVisible = () => { if (document.visibilityState === 'visible') this.commit(); };

  /** Changes the draft; React hears of it at once for a file, within COMMIT_MS for ticks. A hidden tab hears when it is looked at. */
  private set(change: Partial<FeedSnapshot>, now = false) {
    this.draft = { ...this.draft, ...change };
    if (document.visibilityState === 'hidden' && this.held.market) return;
    const wait = now ? 0 : Math.max(0, this.committedAt + COMMIT_MS - Date.now());
    if (!wait) this.commit();
    else this.commitTimer ||= window.setTimeout(() => this.commit(), wait);
  }

  private commit() {
    window.clearTimeout(this.commitTimer);
    this.commitTimer = 0;
    if (this.held === this.draft) return;
    this.committedAt = Date.now();
    this.held = this.draft;
    for (const listener of this.listeners) listener();
  }

  /** Every few seconds: ask again for what is missing, and for everything each minute when nothing is pushed. */
  private beat() {
    const { market, status, connected, error } = this.draft;
    if (!status) void this.loadStatus();
    if (!market || error) void this.loadMarket();
    if (!this.version) void this.loadFutures();
    const moving = Boolean(status?.provider.alwaysLive) || isMarketSessionTime(Date.now());
    if (!connected && moving && document.visibilityState !== 'hidden' && Date.now() - this.askedAt >= POLL_MS) { void this.loadMarket(); void this.loadFutures(); }
  }

  private async loadStatus() {
    try {
      const res = await fetch(`${API}/api/status`, { cache: 'no-store' });
      if (res.ok) this.set({ status: await res.json() as FeedStatus }, true);
    } catch { /* the next beat asks again */ }
  }

  private async loadMarket() {
    if (this.marketBusy) { this.marketAgain = true; return; }
    this.marketBusy = true;
    try {
      const next = await fetchMarket();
      const held = this.draft.market;
      const session = this.draft.status?.session;
      // A file from an earlier session is not today's board; one no newer than the one held is the same file.
      if (next && !(session && next.date < session) && !(held && next.at <= held.at && next.date === held.date)) this.set({ market: next, error: null }, true);
      else if (this.draft.error) this.set({ error: null }, true);
    } catch (error) {
      this.set({ error: String((error as Error)?.message ?? error) }, true);
    } finally {
      this.marketBusy = false;
      if (this.marketAgain) { this.marketAgain = false; void this.loadMarket(); }
    }
  }

  private async loadFutures() {
    if (this.futuresBusy) { this.futuresAgain = true; return; }
    this.futuresBusy = true;
    this.askedAt = Date.now();
    try {
      const res = await fetch(`${API}/api/futures?since=${this.version}`, { cache: 'no-cache' });
      if (res.ok) {
        const file = await res.json() as FuturesFile;
        const fresh = file.session !== this.draft.status?.session && this.version > 0;
        const series = new Map(fresh ? [] : this.draft.series);
        for (const packed of file.series) {
          const tick = this.draft.ticks.get(packed.s);
          const whole = unpackSeries(packed);
          series.set(packed.s, tick ? applyTick(whole, tick) : whole);
        }
        for (const symbol of file.none) series.set(symbol, null);
        for (const symbol of file.failed) if (!series.has(symbol)) series.set(symbol, null);
        this.version = file.version;
        this.set({ series, failed: new Set(file.failed) }, true);
        if (file.pending > 0 && !this.draft.connected) this.futuresAgain = true;
      }
    } catch { /* the next beat, or the next word from the stream, asks again */ } finally {
      this.futuresBusy = false;
      if (this.futuresAgain) { this.futuresAgain = false; window.setTimeout(() => { if (this.timer) void this.loadFutures(); }, 400); }
    }
  }

  private openStream() {
    if (typeof EventSource === 'undefined') return;
    const source = new EventSource(`${API}/api/stream`);
    this.source = source;
    const read = <T,>(event: Event) => JSON.parse((event as MessageEvent<string>).data) as T;
    let opened = false;
    source.addEventListener('hello', event => {
      const status = read<FeedStatus>(event);
      const rolled = this.draft.status?.session && status.session !== this.draft.status.session;
      if (rolled) this.version = 0;
      this.set({ status, connected: true, ...(rolled ? { series: new Map(), ticks: new Map(), market: null } : {}) }, true);
      // Back after a gap: the minutes missed are in the file.
      if (opened) { this.version = 0; void this.loadMarket(); void this.loadFutures(); }
      opened = true;
    });
    source.addEventListener('ticks', event => this.fold(read<LiveTick[]>(event)));
    source.addEventListener('market', () => void this.loadMarket());
    source.addEventListener('futures', event => { if (read<{ version: number }>(event).version > this.version) void this.loadFutures(); });
    source.addEventListener('feed', event => { const { status } = this.draft; if (status) this.set({ status: { ...status, feed: read<FeedHealth | null>(event) } }); });
    source.onerror = () => { if (this.draft.connected) this.set({ connected: false }, true); };
  }

  private fold(rows: LiveTick[]) {
    const ticks = new Map(this.draft.ticks);
    const series = new Map(this.draft.series);
    for (const row of rows) {
      ticks.set(row[0], row);
      const held = series.get(row[0]);
      if (held) series.set(row[0], applyTick(held, row));
    }
    this.set({ ticks, series, tickAt: Date.now() });
  }
}

export const flowFeed = new FlowFeed();

/** Everything the server has said, as one snapshot. */
export function useFlowFeed(): FeedSnapshot {
  return useSyncExternalStore(flowFeed.subscribe, flowFeed.snapshot, flowFeed.snapshot);
}

/** The whole session of one underlying with open, high, low, volume and trade sides; the closing prices held stand in until it arrives. */
export function useFullSeries(symbol: string, session: string, light: ReadonlyArray<Pick<FuturesCandle, 'at' | 'close' | 'oi' | 'volume'>>) {
  const [full, setFull] = useState<{ symbol: string; series: FuturesSeries } | null>(null);
  // Asked again when a minute closes: the finished minute then has its true high, low and volume.
  const minutes = light.length;
  useEffect(() => {
    const controller = new AbortController();
    fetchFutures(symbol, session, controller.signal).then(series => { if (series) setFull({ symbol, series }); }).catch(() => { /* the light series stands */ });
    return () => controller.abort();
  }, [symbol, session, minutes]);
  return useMemo(() => {
    const rich = full && full.symbol === symbol ? new Map(full.series.candles.map(candle => [candle.at, candle])) : null;
    return light.map((candle, i) => {
      const held = rich?.get(candle.at);
      const open = held?.open ?? light[i - 1]?.close ?? candle.close;
      // The forming minute's close moves on after the file was read: its range follows.
      return {
        at: candle.at, close: candle.close, oi: candle.oi, open,
        high: Math.max(held?.high ?? open, open, candle.close), low: Math.min(held?.low ?? open, open, candle.close),
        volume: held?.volume ?? candle.volume ?? null, buy: held?.buy ?? null, sell: held?.sell ?? null,
      };
    });
  }, [full, light, symbol]);
}
export type FullCandle = ReturnType<typeof useFullSeries>[number];
