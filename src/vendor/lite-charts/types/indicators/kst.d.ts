import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface KstResult {
    kst: IndicatorPoint[];
    signal: IndicatorPoint[];
}
export declare function kst(rows: readonly IndicatorRow[], options?: SourceOptions): KstResult;
