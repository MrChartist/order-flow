import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface WeeksHighLowOptions {
    weeks?: number;
}
export interface WeeksHighLowResult {
    high: IndicatorPoint[];
    low: IndicatorPoint[];
}
export declare function weeksHighLow(rows: readonly IndicatorRow[], options?: WeeksHighLowOptions): WeeksHighLowResult;
