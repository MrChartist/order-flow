import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface OpeningRangeOptions {
    minutes?: number;
    /** Session open, minutes after local midnight in `zone`. Default 555 (09:15). */
    open?: number;
    zone?: string;
}
export interface OpeningRangeResult {
    high: IndicatorPoint[];
    low: IndicatorPoint[];
}
export declare function openingRange(rows: readonly IndicatorRow[], options?: OpeningRangeOptions): OpeningRangeResult;
