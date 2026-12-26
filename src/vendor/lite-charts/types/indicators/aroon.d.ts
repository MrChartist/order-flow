import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface AroonResult {
    up: IndicatorPoint[];
    down: IndicatorPoint[];
}
export declare function aroon(rows: readonly IndicatorRow[], period?: number): AroonResult;
