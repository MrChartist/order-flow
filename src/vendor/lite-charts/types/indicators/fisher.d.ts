import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface FisherResult {
    fisher: IndicatorPoint[];
    trigger: IndicatorPoint[];
}
export declare function fisher(rows: readonly IndicatorRow[], period?: number): FisherResult;
