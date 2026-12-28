export type SpanUnit = 'D' | 'W' | 'M' | 'Y' | 'YTD' | 'ALL';
export interface Span {
    unit: SpanUnit;
    n: number;
}
/** '1D' | '5D' | '1W' | '1M' | '3M' | '6M' | 'YTD' | '1Y' | '5Y' | 'All' (any count), or `{ days }` and so on. */
export type SpanInput = string | {
    days?: number;
    weeks?: number;
    months?: number;
    years?: number;
};
export declare function parseSpan(s: SpanInput): Span | null;
/** UNIX seconds of the first instant of day number `days` in zone `tz` (DST-safe; a change AT midnight skips ahead). */
export declare function localMidnight(tz: string, days: number): number;
/** Day number of the first calendar day a span shows when it ends on day `day` ('D' counts calendar days); null for 'ALL'. */
export declare function spanStartDay(span: Span, day: number): number | null;
/** Start (UNIX seconds) of a calendar span that ends at `lastSec`. 'D' here is calendar days; 'ALL' gives -Infinity. */
export declare function spanStart(span: Span, lastSec: number, tz: string): number;
/**
 * First slot of `times` (ascending UNIX seconds) inside the span ending at the last slot. 'D' counts the distinct
 * local days present in the data (the last n sessions).
 */
export declare function spanFirstIndex(span: Span, times: ArrayLike<number>, count: number, tz: string): number;
