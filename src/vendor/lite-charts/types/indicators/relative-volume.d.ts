import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface RelativeVolumeOptions {
    period?: number;
    mode?: 'cumulative' | 'regular';
    zone?: string;
}
export declare function relativeVolume(rows: readonly IndicatorRow[], options?: RelativeVolumeOptions): IndicatorPoint[];
