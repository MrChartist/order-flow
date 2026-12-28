import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface BandwidthOptions extends SourceOptions {
    period?: number;
    mult?: number;
}
export declare function bollingerBandwidth(rows: readonly IndicatorRow[], options?: BandwidthOptions): IndicatorPoint[];
