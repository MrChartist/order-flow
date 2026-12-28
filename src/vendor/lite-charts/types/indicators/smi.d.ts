import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface SmiOptions {
    kPeriod?: number;
    dPeriod?: number;
    emaPeriod?: number;
}
export interface SmiResult {
    smi: IndicatorPoint[];
    signal: IndicatorPoint[];
}
export declare function smi(rows: readonly IndicatorRow[], options?: SmiOptions): SmiResult;
