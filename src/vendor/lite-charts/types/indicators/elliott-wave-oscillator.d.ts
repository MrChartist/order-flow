import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface EwoOptions extends SourceOptions {
    fast?: number;
    slow?: number;
}
export declare function elliottWaveOscillator(rows: readonly IndicatorRow[], options?: EwoOptions): IndicatorPoint[];
