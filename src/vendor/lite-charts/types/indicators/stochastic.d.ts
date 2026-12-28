import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface StochasticOptions {
    kPeriod?: number;
    dPeriod?: number;
}
export interface StochasticResult {
    k: IndicatorPoint[];
    d: IndicatorPoint[];
}
export declare function stochastic(rows: readonly IndicatorRow[], options?: StochasticOptions): StochasticResult;
