import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface UltimateOptions {
    p1?: number;
    p2?: number;
    p3?: number;
}
export declare function ultimateOscillator(rows: readonly IndicatorRow[], options?: UltimateOptions): IndicatorPoint[];
