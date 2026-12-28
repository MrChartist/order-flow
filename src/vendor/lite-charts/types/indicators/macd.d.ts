import type { IndicatorPoint, IndicatorRow, SourceOptions, StepCore } from './shared.js';
export interface MacdOptions extends SourceOptions {
    fast?: number;
    slow?: number;
    signal?: number;
}
export interface MacdResult {
    macd: IndicatorPoint[];
    signal: IndicatorPoint[];
    histogram: IndicatorPoint[];
}
export declare class MacdCore implements StepCore {
    private readonly fast;
    private readonly slow;
    private readonly sig;
    /** After a `push`: the macd line (also the return value), the signal and the histogram; NaN while warming up. */
    macd: number;
    signal: number;
    histogram: number;
    constructor(fast: number, slow: number, signal: number);
    mark(): void;
    rollback(): void;
    push(x: number): number;
}
export declare function macd(rows: readonly IndicatorRow[], options?: MacdOptions): MacdResult;
