import type { LiveBar, LiveTick } from './providers.js';
export declare class BarBuilder {
    /** The forming bar (the newest), or null before any bar. */
    last: LiveBar | null;
    private seconds;
    private seen;
    private order;
    constructor(intervalSeconds: number, last?: LiveBar | null);
    /** Bucket start of a time. */
    bucket(time: number): number;
    /**
     * Apply one tick. Returns the bar to show (a copy), or null when the tick changed nothing (late, duplicate or bad).
     */
    apply(t: LiveTick): LiveBar | null;
}
/** Jittered exponential backoff: 1 s, 2 s, 4 s ... up to 30 s, each +/- 30% (`rand` in [0, 1)). */
export declare function backoffMs(attempt: number, rand: number): number;
/** The bad-print guard's settings (`LiveOptions.guard`). */
export interface TickGuard {
    /**
     * A price is dropped when it is further from the last close than `maxJump` times the recent range (the high-low span
     * of the last 50 bars, never taken as under 5% of the price). Default 20: with a calm range that is a full 100% of the
     * price in ONE tick, which no real fast market prints, while a unit mistake (x100) or a corrupt message is caught.
     */
    maxJump: number;
    /** Seconds of tolerance past the reference time (the later of the clock and the newest bar plus one interval). Default 900, or two intervals if longer. */
    futureSeconds: number;
}
export declare const DEFAULT_GUARD: TickGuard;
/** High-low span of the last `n` bars (0 for none). */
export declare function recentRange(bars: readonly LiveBar[], n?: number): number;
/**
 * The guard on everything that reaches the chart (history bars, streamed bars and trades). Deliberately generous: it
 * only drops what cannot be a real print.
 * - a time that is not finite or is far in the future: later than `ref` (the later of the visitor's clock and the newest
 *   bar's time plus one interval, so a slow clock does not drop real ticks) plus max(`futureSeconds`, two intervals).
 *   One such time would otherwise open a bar in the future that every later tick is "older" than, freezing the chart;
 * - a price that is not finite or not positive, or a bar whose high is under its low;
 * - with a last close `last`, a price further from it than `guard.maxJump` x max(`range`, 5% of `last`) (see
 *   `TickGuard`). Pass `guard: null` to keep only the time and positivity rules.
 */
export declare function plausibleTick(t: LiveTick, nowSec: number, intervalSec: number, last: number | null, range?: number, guard?: TickGuard | null, newestBar?: number): boolean;
/** A bar passes when its time is finite and not after `limit`, and its prices are positive with high >= low. */
export declare function plausibleBar(b: LiveBar, limit: number): boolean;
