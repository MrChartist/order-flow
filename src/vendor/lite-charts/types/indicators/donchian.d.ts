import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface DonchianResult {
    upper: IndicatorPoint[];
    lower: IndicatorPoint[];
    middle: IndicatorPoint[];
}
export declare function donchian(rows: readonly IndicatorRow[], period?: number): DonchianResult;
