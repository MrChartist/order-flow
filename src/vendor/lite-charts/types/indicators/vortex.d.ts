import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface VortexResult {
    plus: IndicatorPoint[];
    minus: IndicatorPoint[];
}
export declare function vortex(rows: readonly IndicatorRow[], period?: number): VortexResult;
