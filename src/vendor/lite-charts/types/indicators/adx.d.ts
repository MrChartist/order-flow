import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface AdxResult {
    adx: IndicatorPoint[];
    plusDI: IndicatorPoint[];
    minusDI: IndicatorPoint[];
}
export declare function adx(rows: readonly IndicatorRow[], period?: number): AdxResult;
