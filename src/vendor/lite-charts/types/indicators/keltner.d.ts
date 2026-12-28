import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface KeltnerOptions {
    period?: number;
    mult?: number;
    atrPeriod?: number;
}
export interface KeltnerResult {
    upper: IndicatorPoint[];
    middle: IndicatorPoint[];
    lower: IndicatorPoint[];
}
export declare function keltner(rows: readonly IndicatorRow[], options?: KeltnerOptions): KeltnerResult;
