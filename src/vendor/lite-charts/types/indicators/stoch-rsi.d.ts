import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface StochRsiOptions extends SourceOptions {
    rsiPeriod?: number;
    stochPeriod?: number;
    kSmooth?: number;
    dSmooth?: number;
}
export interface StochRsiResult {
    k: IndicatorPoint[];
    d: IndicatorPoint[];
}
export declare function stochRsi(rows: readonly IndicatorRow[], options?: StochRsiOptions): StochRsiResult;
