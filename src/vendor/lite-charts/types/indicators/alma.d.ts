import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface AlmaOptions extends SourceOptions {
    window?: number;
    offset?: number;
    sigma?: number;
}
export declare function alma(rows: readonly IndicatorRow[], options?: AlmaOptions): IndicatorPoint[];
