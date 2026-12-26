import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface ElderRayResult {
    bull: IndicatorPoint[];
    bear: IndicatorPoint[];
}
export declare function elderRay(rows: readonly IndicatorRow[], period?: number): ElderRayResult;
