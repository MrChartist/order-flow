import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface McGinleyOptions extends SourceOptions {
    period?: number;
    k?: number;
}
export declare function mcginley(rows: readonly IndicatorRow[], options?: McGinleyOptions): IndicatorPoint[];
