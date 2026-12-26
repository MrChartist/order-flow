import type { Time } from '../core/time.js';
import type { IndicatorRow, PriceSource } from '../indicators/shared.js';
export type { PriceSource };
/** An input row: a candlestick (`open`, `high`, `low`, `close`, `volume?`) or a plain `{ time, value }`. */
export type TransformRow = IndicatorRow;
/** One output bar of a transform. */
export interface BrickRow {
    /** Time of the source bar that completed this row. Several rows of one transform may share it (an ordinal axis keeps them all). */
    time: Time;
    open: number;
    high: number;
    low: number;
    close: number;
    /** Volume of the source bars since the previous output row (credited to the first row a bar produces). */
    volume: number;
    /** Index in the input array of the bar that completed this row. */
    sourceIndex: number;
}
/**
 * How a size (brick, box, range, reversal) is given: a price amount, an ATR (`atr` = period, `multiplier` default 1),
 * or a percentage of the last completed bar's price. ATR and percent sizes are measured on the rows given and then
 * fixed; the returned size says what was chosen.
 */
export type SizeSpec = number | {
    atr: number;
    multiplier?: number;
} | {
    percent: number;
};
/** Most output rows a transform makes before it stops (a brick far smaller than the price moves would make millions). */
export declare const MAX_ROWS = 100000;
export declare const isNum: (v: unknown) => v is number;
export declare function timeOk(t: unknown): t is Time;
export declare function cloneTime(t: Time): Time;
/** The price a transform reads from a row, NaN when the row cannot be used. */
export declare function priceOf(r: TransformRow | null | undefined, source: PriceSource): number;
export declare function volumeOf(r: TransformRow): number;
/**
 * A "nice" size scaled to the instrument's own price level: about 60 boxes across the highest high to the lowest low
 * of the rows, snapped to 1, 2 or 5 times a power of ten. Ported from the host's `autoBoxSize`. Never throws; 1 when
 * there is nothing to measure.
 */
export declare function autoBoxSize(rows: readonly TransformRow[]): number;
/** Wilder ATR(period) of the true OHLC at the last COMPLETED bar (the forming last row is left out); NaN when there are too few rows. */
export declare function atrAtLastCompleted(rows: readonly TransformRow[], period: number): number;
/**
 * A size spec measured on the rows: a usable number is returned as it is; `{ atr }` and `{ percent }` are measured on
 * `rows` and rounded to two significant figures. NaN for anything unusable (missing, zero, too little data).
 */
export declare function measureSize(rows: readonly TransformRow[], spec: SizeSpec | undefined, source: PriceSource): number;
/** `measureSize`, or `fallback(rows)` when the spec is unusable (and 1 when even that is not a positive number). */
export declare function resolveSize(rows: readonly TransformRow[], spec: SizeSpec | undefined, source: PriceSource, fallback: (rows: readonly TransformRow[]) => number): number;
/** The host's default for renko: ATR(14) at the last completed bar, else the automatic box size. */
export declare function defaultBrick(rows: readonly TransformRow[], source: PriceSource): number;
/**
 * Base of the incremental transforms. A core appends to `out` as bars are fed. `mark()` remembers the state before a
 * bar, `rollback()` returns to it, so a bar that is replaced (a live tick on the forming bar) is undone and fed again
 * without touching the bars before it. Output rows are only ever appended, so a rollback is a truncation.
 */
export declare abstract class Core<Out> {
    out: Out[];
    private markLen;
    abstract step(row: TransformRow, index: number): void;
    protected abstract save(): void;
    protected abstract restore(): void;
    mark(): void;
    rollback(): void;
}
