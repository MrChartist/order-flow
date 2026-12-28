import type { LevelOptions } from './levels.js';
import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface PreviousHighLowResult {
    high: IndicatorPoint[];
    low: IndicatorPoint[];
    close: IndicatorPoint[];
}
export declare function previousHighLow(rows: readonly IndicatorRow[], options?: LevelOptions): PreviousHighLowResult;
