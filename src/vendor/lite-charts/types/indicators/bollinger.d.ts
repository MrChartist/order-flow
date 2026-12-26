import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface BollingerOptions extends SourceOptions {
    period?: number;
    /** Width in standard deviations. Default 2. */
    mult?: number;
}
export interface BollingerResult {
    basis: IndicatorPoint[];
    upper: IndicatorPoint[];
    lower: IndicatorPoint[];
}
export declare function bollinger(rows: readonly IndicatorRow[], options?: BollingerOptions): BollingerResult;
