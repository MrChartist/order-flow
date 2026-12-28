import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface ChaikinOptions {
    fast?: number;
    slow?: number;
}
export declare function chaikinOscillator(rows: readonly IndicatorRow[], options?: ChaikinOptions): IndicatorPoint[];
