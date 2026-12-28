import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface HistoricalVolatilityOptions extends SourceOptions {
    period?: number;
    annualisation?: number;
}
export declare function historicalVolatility(rows: readonly IndicatorRow[], options?: HistoricalVolatilityOptions): IndicatorPoint[];
