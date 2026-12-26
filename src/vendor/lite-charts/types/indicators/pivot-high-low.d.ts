import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface PivotHighLowOptions {
    left?: number;
    right?: number;
}
export interface PivotHighLowResult {
    high: IndicatorPoint[];
    low: IndicatorPoint[];
}
/** The pivots of raw high / low columns: `high[i]` / `low[i]` hold the price on a pivot bar, NaN elsewhere. */
export declare function scanPivots(highs: readonly number[], lows: readonly number[], left: number, right: number): {
    high: number[];
    low: number[];
};
export declare function pivotHighLow(rows: readonly IndicatorRow[], options?: PivotHighLowOptions): PivotHighLowResult;
