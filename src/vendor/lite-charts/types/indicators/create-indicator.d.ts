import type { MacdOptions, MacdResult } from './macd.js';
import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface PeriodOptions extends SourceOptions {
    period?: number;
}
export interface Indicator<Out, Batch> {
    /** Feed one bar; returns the output for it. */
    next(row: IndicatorRow): Out;
    /** Forget all state, then feed `rows` in order; returns what the batch function would. */
    seed(rows: readonly IndicatorRow[]): Batch;
    reset(): void;
}
export interface MacdPoint {
    macd: IndicatorPoint;
    signal: IndicatorPoint;
    histogram: IndicatorPoint;
}
export declare function createIndicator(kind: 'sma' | 'ema' | 'rsi', options?: PeriodOptions): Indicator<IndicatorPoint, IndicatorPoint[]>;
export declare function createIndicator(kind: 'macd', options?: MacdOptions): Indicator<MacdPoint, MacdResult>;
