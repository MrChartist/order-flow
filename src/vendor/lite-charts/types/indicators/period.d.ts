import type { IndicatorRow } from './shared.js';
export type Anchor = 'day' | 'week' | 'month' | 'year';
export declare const ANCHORS: Anchor[];
/** Seconds of each row's time (NaN where unreadable). */
export declare const secondsOf: (rows: readonly IndicatorRow[]) => number[];
/** Day number of each row in `zone` (NaN where the time cannot be read). */
export declare function daysOf(rows: readonly IndicatorRow[], zone: string, secs?: number[]): number[];
/** A number equal for two days exactly when they are in the same period. */
export declare function periodKey(anchor: Anchor, day: number): number;
/** True when two neighbouring readable bars share a day. A single bar is not intraday (it has no spacing to read). */
export declare function isIntraday(days: readonly number[]): boolean;
/**
 * The period one size up from a bar: intraday bars take the day, daily bars the week, weekly bars the month, monthly
 * bars the year (daily / weekly / monthly by the median gap of the newest 64 bars: up to 3.5 days, up to 12 days).
 */
export declare function autoAnchor(secs: readonly number[], days: readonly number[]): Anchor;
export interface Hlc3 {
    high: number;
    low: number;
    close: number;
}
/**
 * Per bar: `map` of the high, low and close of the last completed period before the bar's own (null before the first
 * completed period). Bars of one period share one result. Causal: appending bars never changes an earlier value.
 */
export declare function stepped<T>(keys: readonly number[], hi: readonly number[], lo: readonly number[], cl: readonly number[], map: (h: Hlc3) => T): (T | null)[];
