export type LiveInterval = '1m' | '5m' | '15m' | '1h' | '6h' | '1d';
export declare const INTERVAL_SECONDS: Readonly<Record<LiveInterval, number>>;
/** One bar: `time` is the bucket start in UNIX seconds. */
export interface LiveBar {
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}
/** What a provider's stream delivers: a trade, or a whole bar (an exchange that streams candles). */
export type LiveTick = {
    kind: 'trade';
    time: number;
    price: number;
    size: number;
    id?: string | number;
    replay?: boolean;
} | {
    kind: 'bar';
    bar: LiveBar;
    closed: boolean;
};
export interface HistoryRange {
    /** Bars wanted (the provider may return fewer). */
    limit: number;
    /** Return bars that START before this time (UNIX seconds); absent: the newest bars. */
    before?: number;
}
/** What a provider needs from the browser; injected so tests (and servers) can supply their own. */
export interface ProviderDeps {
    fetch: typeof fetch;
    WebSocket: typeof WebSocket;
    signal: AbortSignal;
}
export interface StreamHandlers {
    tick(t: LiveTick): void;
    /** Any message arrived (heartbeats included): the stream is alive. Optional for providers of your own. */
    alive?(): void;
    /** The stream is open and subscribed. */
    open(): void;
    /** The stream ended (not by `close()`): the caller reconnects. */
    closed(reason: string): void;
}
/**
 * A source of bars. `history` returns bars in ascending time; `subscribe` opens a stream and returns a function that
 * closes it (and must not call `closed` afterwards). Write one for any market: implement these, pass the object as
 * `provider`.
 */
export interface LiveProvider {
    id: string;
    /** Name for people ('Coinbase'); `id` when absent. */
    label?: string;
    /** The quote currency the exchange really prices `symbol` in ('USD', or 'USDT' on Binance); absent: unknown. */
    quote?(symbol: string): string | null;
    /** Intervals it can serve; others make `connectLive` try the next provider. */
    intervals: readonly LiveInterval[];
    /** Whether `history` can page back (`before`); false disables older-history loading. */
    canPageBack: boolean;
    history(symbol: string, interval: LiveInterval, range: HistoryRange, deps: ProviderDeps): Promise<LiveBar[]>;
    subscribe(symbol: string, interval: LiveInterval, on: StreamHandlers, deps: Omit<ProviderDeps, 'signal'>): () => void;
}
/**
 * An error of a request or a symbol, with what the reconnect logic needs to know: `status` (HTTP status, 0 when none)
 * and `permanent` (retrying cannot help: a 4xx other than 408 / 429, an unknown symbol, a malformed symbol).
 */
export declare class LiveError extends Error {
    status: number;
    permanent: boolean;
    constructor(message: string, status?: number, permanent?: boolean);
}
export declare function parseCoinbaseCandles(rows: unknown): LiveBar[];
export declare function parseCoinbaseMessage(m: unknown): LiveTick | null;
export declare const coinbase: LiveProvider;
export declare function parseBinanceKlines(rows: unknown): LiveBar[];
export declare function parseBinanceMessage(m: unknown): LiveTick | null;
/**
 * 'BTC-USD' -> 'BTCUSDT' (Binance quotes in USDT); other pairs joined; a joined symbol ('ETHBTC') passed through. Throws
 * a permanent LiveError for anything that is not letters and digits.
 */
export declare function binanceSymbol(symbol: string): string;
export declare const binance: LiveProvider;
export declare function parseKrakenOHLC(body: unknown): LiveBar[];
export declare function parseKrakenMessage(m: unknown): LiveTick[];
/** REST pair ('XBTUSD' for BTC) and WS symbol ('BTC/USD'). Throws a permanent LiveError for a symbol that is not a pair. */
export declare function krakenSymbols(symbol: string): {
    rest: string;
    ws: string;
};
export declare const kraken: LiveProvider;
export declare const PROVIDERS: Readonly<Record<'coinbase' | 'binance' | 'kraken', LiveProvider>>;
/** Bars in ascending time with duplicate times removed (the later one wins). */
export declare function dedupe(bars: LiveBar[]): LiveBar[];
