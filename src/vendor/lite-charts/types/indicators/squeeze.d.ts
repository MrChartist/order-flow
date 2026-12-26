import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface SqueezeOptions {
    bbPeriod?: number;
    bbMult?: number;
    kcPeriod?: number;
    kcMult?: number;
}
export interface SqueezeResult {
    momentum: IndicatorPoint[];
    on: IndicatorPoint[];
    off: IndicatorPoint[];
}
export declare function squeeze(rows: readonly IndicatorRow[], options?: SqueezeOptions): SqueezeResult;
