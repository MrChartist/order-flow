import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface VolumeMaResult {
    volume: IndicatorPoint[];
    ma: IndicatorPoint[];
}
export declare function volumeMa(rows: readonly IndicatorRow[], period?: number): VolumeMaResult;
