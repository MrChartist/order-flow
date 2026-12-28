import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface PercentBOptions extends SourceOptions {
    period?: number;
    mult?: number;
}
export declare function percentB(rows: readonly IndicatorRow[], options?: PercentBOptions): IndicatorPoint[];
