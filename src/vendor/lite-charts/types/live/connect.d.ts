import type { AnySeriesDefinition, ChartApi, SeriesApi } from '../api.js';
import { type TickGuard } from './bars.js';
import { type LiveBar, type LiveInterval, type LiveProvider } from './providers.js';
type AnySeries = SeriesApi<AnySeriesDefinition>;
export type LiveStatus = 'connecting' | 'live' | 'reconnecting' | 'offline' | 'error';
export type ProviderName = 'coinbase' | 'binance' | 'kraken';
export interface LiveOptions {
    /** 'BTC-USD' (default), 'ETH-USD', 'SOL-USD' ... mapped per provider; unknown symbols pass through. */
    symbol?: string;
    interval?: LiveInterval;
    /** A built-in name (tried first, the others after it if its history fails) or your own provider (used alone). Default 'coinbase'. */
    provider?: ProviderName | LiveProvider;
    /** A histogram (or any single-value series) that gets each bar's volume. */
    volumeSeries?: AnySeries;
    /** With the chart, older history loads when the view reaches the left edge. */
    chart?: ChartApi;
    /** Bars loaded at start and per older page. Default 500. */
    history?: number;
    onStatus?: (status: LiveStatus, info: LiveInfo) => void;
    onError?: (error: Error) => void;
    /** After history is loaded ('history') and after each frame's updates ('update'), with the bars that changed. */
    onBars?: (kind: 'history' | 'update', bars: readonly LiveBar[]) => void;
    /**
     * The bad-print guard (see `plausibleTick`): `{ maxJump, futureSeconds }` to tune it, `false` to keep only the rules
     * that cannot drop a real print (finite, positive prices; no far-future time). Default `{ maxJump: 20, futureSeconds: 900 }`.
     */
    guard?: Partial<TickGuard> | false;
    /** Injection points (tests, other environments). Default: the browser's. */
    fetch?: typeof fetch;
    WebSocket?: typeof WebSocket;
    env?: Partial<LiveEnv>;
}
/** What is streaming: the provider really in use (after any fallback) and the currency it quotes in. */
export interface LiveInfo {
    /** Provider id ('coinbase'), or null before one answered. */
    provider: string | null;
    /** Provider name for people ('Coinbase'), or null. */
    providerLabel: string | null;
    /** The symbol asked for ('BTC-USD'). */
    symbol: string;
    /** The pair as the provider quotes it ('BTC-USDT' on Binance for 'BTC-USD'), or the symbol when unknown. */
    pair: string;
    /** Quote currency in use ('USD', 'USDT'), or null when unknown. */
    quote: string | null;
    interval: LiveInterval;
}
/** The browser parts connectLive uses, replaceable for tests. */
export interface LiveEnv {
    requestAnimationFrame(cb: () => void): number;
    cancelAnimationFrame(id: number): void;
    setTimeout(cb: () => void, ms: number): unknown;
    clearTimeout(id: unknown): void;
    random(): number;
    now(): number;
    /** For pausing while hidden; null: never pause. */
    document: Pick<Document, 'hidden' | 'addEventListener' | 'removeEventListener'> | null;
    /** For pausing while offline; null: never pause. */
    window: Pick<Window, 'addEventListener' | 'removeEventListener'> & {
        navigator?: {
            onLine?: boolean;
        };
    } | null;
}
export interface LiveHandle {
    status(): LiveStatus;
    /** The provider in use (after fallback), or null. */
    provider(): string | null;
    symbol(): string;
    interval(): LiveInterval;
    setInterval(interval: LiveInterval): void;
    setSymbol(symbol: string): void;
    /** Provider, pair and quote currency in use (see `LiveInfo`). */
    info(): LiveInfo;
    /** Start again after status 'error' (permanent failures stop retrying until this is called). */
    retry(): void;
    /** Load one page of older history; resolves to the bars added (0 at the start of the data or without paging). */
    loadOlder(): Promise<number>;
    /** Stop: closes the stream, aborts requests, clears timers and listeners. */
    disconnect(): void;
}
/** Limits (exported for tests and documentation). */
export declare const LIVE_LIMITS: {
    /** Each history request (and each older page) is abandoned after this long, and the next provider is tried. */
    readonly fetchTimeoutMs: 10000;
    /** A socket that has not opened by then is closed and retried. */
    readonly openTimeoutMs: 10000;
    /** The backoff resets only after a tick, or after the socket stayed open this long. */
    readonly stableMs: 30000;
    /** A reconnect within this long of the last history load subscribes again without reloading history. */
    readonly historyReuseMs: 10000;
    /** Rounds in a row that fail permanently before giving up with status 'error'. */
    readonly permanentFailures: 3;
    /** Starts allowed per rolling hour; further ones wait. */
    readonly startsPerHour: 30;
    /** A stream with no message for max(this, 3 intervals capped at `staleCapMs`) is reconnected. */
    readonly staleMinMs: 60000;
    readonly staleCapMs: 300000;
};
export declare function connectLive(series: AnySeries, options?: LiveOptions): LiveHandle;
export {};
