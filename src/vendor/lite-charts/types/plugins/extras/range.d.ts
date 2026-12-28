export declare const RANGE_KEYS: readonly ["1D", "5D", "1M", "3M", "6M", "YTD", "1Y", "5Y", "All"];
export type RangeKey = typeof RANGE_KEYS[number];
export interface Civil {
    year: number;
    month: number;
    day: number;
}
export declare const isLeapYear: (y: number) => boolean;
export declare function daysInMonth(year: number, month: number): number;
export declare function civilOfDay(dayNum: number): Civil;
/** `c` moved by `n` months; a day that does not exist in the target month falls on its last day (31 Mar - 1 month = 29 Feb in a leap year). */
export declare function addMonths(c: Civil, n: number): Civil;
/**
 * Day number (days since 1970-01-01) of the first calendar day a span shows when it ends on `lastDay`; null for
 * 'All'. 1D is the last day alone, 5D the last five calendar days, the month and year spans reach back to the same
 * date (clamped to month end), YTD starts on 1 January of the last day's year.
 */
export declare function rangeStartDay(key: RangeKey, lastDay: number): number | null;
/** UNIX seconds of local midnight that starts day `dayNum` in `zone` (the first instant of that day): the core's `localMidnight`. */
export declare const zoneMidnightSeconds: (zone: string, dayNum: number) => number;
export interface ResolvedRange {
    /** Seconds of the span's first instant, not before the first bar. */
    from: number;
    to: number;
    /** The data is shorter than the span: `from` was moved up to the first bar. */
    clamped: boolean;
}
/**
 * The span `key` ends at `last` (seconds, the last bar). `businessDay`: the times are dates (UTC midnights), so the
 * zone is ignored. `first` is the first bar, which a span never reaches back past.
 */
export declare function resolveRange(key: RangeKey, first: number, last: number, zone: string, businessDay: boolean): ResolvedRange;
/**
 * The logical range for a span: from half a bar before the first bar in it, to the last bar plus `rightOffset` bars
 * of air. At least `minBars` bars show (a 1D span on daily bars is one bar wide and would zoom to nothing).
 * `fromLogical` may be fractional or negative (a time before the data).
 */
export declare function logicalRangeFor(fromLogical: number, lastLogical: number, rightOffset: number, minBars?: number): {
    from: number;
    to: number;
};
