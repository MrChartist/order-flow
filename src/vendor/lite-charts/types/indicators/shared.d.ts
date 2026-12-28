import type { Time } from '../core/time.js';
/** The price an indicator reads from a candlestick row. */
export type PriceSource = 'close' | 'open' | 'high' | 'low' | 'hl2' | 'hlc3' | 'ohlc4';
/** A row the indicators read. Loose on purpose: a missing or non-numeric field is a bar with no value, not an error. */
export interface IndicatorRow {
    time: Time;
    value?: number;
    open?: number;
    high?: number;
    low?: number;
    close?: number;
    volume?: number;
}
/** One output row: a value, or `{ time }` alone where there is none. Accepted by line and histogram series. */
export interface IndicatorPoint {
    time: Time;
    value?: number;
}
export interface SourceOptions {
    /** Which price to read from candlestick rows. Default 'close'. */
    source?: PriceSource;
}
export declare const isNum: (v: unknown) => v is number;
/** The chosen price of one row; NaN when a needed field is missing or not a number. */
export declare function pick(r: IndicatorRow, source?: PriceSource): number;
/** Integer window length in [1, max]; a missing length takes `fallback`, a non-number becomes 1. */
export declare function period(p: number | undefined, fallback: number, max: number): number;
/** A multiplier or step: the given finite number, else the default. */
export declare function finiteOr(v: number | undefined, fallback: number): number;
/** One input column made safe: `x` carries the last finite value forward (a leading gap takes the first), `bad` marks the bars that had none. */
export interface Column {
    x: number[];
    bad: boolean[] | null;
}
export declare function column(rows: readonly IndicatorRow[], read: (r: IndicatorRow) => number): Column;
/** The bars that are bad in any of the columns. */
export declare function anyBad(cols: readonly Column[], len: number): boolean[] | null;
/** Output rows from a value array (NaN = no value); a bad bar is always `{ time }`. */
export declare function points(rows: readonly IndicatorRow[], values: ArrayLike<number>, bad: boolean[] | null): IndicatorPoint[];
export declare function emptyPoint(time: Time): IndicatorPoint;
/**
 * A stateful one-value step of an indicator, the same code for the batch call and the incremental `createIndicator`.
 * `push` takes the next finite input and returns the value (NaN while warming up). `mark` saves the state in O(1)
 * before a new bar; `rollback` returns to that mark, so the last bar can be replaced in O(1).
 */
export interface StepCore {
    push(x: number): number;
    mark(): void;
    rollback(): void;
}
/** Runs a core over a whole series the way the batch functions do. */
export declare function runCore(rows: readonly IndicatorRow[], source: PriceSource | undefined, core: StepCore): IndicatorPoint[];
