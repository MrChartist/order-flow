import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface EnvelopeOptions extends SourceOptions {
    period?: number;
    /** Distance of each edge from the middle, in percent. Default 10. */
    percent?: number;
    type?: 'sma' | 'ema' | 'rma' | 'wma' | 'vwma' | 'hma';
}
export interface EnvelopeResult {
    upper: IndicatorPoint[];
    middle: IndicatorPoint[];
    lower: IndicatorPoint[];
}
export declare function envelope(rows: readonly IndicatorRow[], options?: EnvelopeOptions): EnvelopeResult;
