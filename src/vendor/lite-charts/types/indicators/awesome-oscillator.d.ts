import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface AwesomeOptions {
    fast?: number;
    slow?: number;
}
export declare function awesomeOscillator(rows: readonly IndicatorRow[], options?: AwesomeOptions): IndicatorPoint[];
