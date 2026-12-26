import type { IndicatorPoint, IndicatorRow } from './shared.js';
export type VwapPrice = 'hlc3' | 'hl2' | 'ohlc4' | 'close';
export interface VwapBandsResult {
    vwap: IndicatorPoint[];
    upper1: IndicatorPoint[];
    lower1: IndicatorPoint[];
    upper2: IndicatorPoint[];
    lower2: IndicatorPoint[];
    upper3: IndicatorPoint[];
    lower3: IndicatorPoint[];
}
export declare const BAND_KEYS: readonly ["vwap", "upper1", "lower1", "upper2", "lower2", "upper3", "lower3"];
/** Three band multipliers: each a finite number >= 0, else 1, 2, 3. */
export declare function multipliers(m?: readonly number[]): [number, number, number];
export declare function accumulator(): {
    add(price: number, volume: number): void;
    reset(): void;
    /** Writes vwap and the bands into `out[k][i]`; leaves NaN until volume has accumulated. */
    read(out: number[][], i: number, m: readonly number[]): void;
};
export declare const newBands: (n: number) => number[][];
export declare function bandsResult(rows: readonly IndicatorRow[], out: number[][]): VwapBandsResult;
export declare const priceOf: (r: IndicatorRow, source: VwapPrice) => number;
