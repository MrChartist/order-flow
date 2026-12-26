import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface RviResult {
    rvi: IndicatorPoint[];
    signal: IndicatorPoint[];
}
export declare function rvi(rows: readonly IndicatorRow[], period?: number): RviResult;
