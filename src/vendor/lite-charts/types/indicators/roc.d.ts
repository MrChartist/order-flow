import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
/** Percent change over `p` bars of a finite series (NaN before bar `p` and where the earlier value is 0). */
export declare function rocValues(x: ArrayLike<number>, p: number): number[];
export declare function roc(rows: readonly IndicatorRow[], period?: number, options?: SourceOptions): IndicatorPoint[];
