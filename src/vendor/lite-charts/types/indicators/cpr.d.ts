import type { LevelOptions } from './levels.js';
import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface CprResult {
    top: IndicatorPoint[];
    pivot: IndicatorPoint[];
    bottom: IndicatorPoint[];
}
export declare function cpr(rows: readonly IndicatorRow[], options?: LevelOptions): CprResult;
