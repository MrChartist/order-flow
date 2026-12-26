import type { IndicatorRow, PriceSource } from './shared.js';
export interface Hlc {
    h: number[];
    l: number[];
    c: number[];
    bad: boolean[] | null;
}
/** High, low and close as clean columns, and the bars where any of them is bad. */
export declare function hlc(rows: readonly IndicatorRow[]): Hlc;
/** High and low as clean columns (the studies that read no close), and the bars where either is bad. */
export declare function hl(rows: readonly IndicatorRow[]): {
    h: number[];
    l: number[];
    bad: boolean[] | null;
};
/** The chosen price as a clean column. */
export declare function closeCol(rows: readonly IndicatorRow[], source?: PriceSource): import("./shared.js").Column;
/** Volume the way the kernel cleans it: a missing, negative or non-numeric volume counts as 0 (the bar is not bad). */
export declare function volCol(rows: readonly IndicatorRow[]): number[];
/** A raw column: the value, or NaN where it is not a finite number. */
export declare function rawCol(rows: readonly IndicatorRow[], read: (r: IndicatorRow) => number): number[];
/** The chosen price as a raw column. */
export declare const rawPrice: (rows: readonly IndicatorRow[], source?: PriceSource) => number[];
