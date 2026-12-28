import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface KdjOptions {
    period?: number;
    kSmooth?: number;
    dSmooth?: number;
}
export interface KdjResult {
    k: IndicatorPoint[];
    d: IndicatorPoint[];
    j: IndicatorPoint[];
}
export declare function kdj(rows: readonly IndicatorRow[], options?: KdjOptions): KdjResult;
