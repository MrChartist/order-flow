import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface TsiOptions extends SourceOptions {
    long?: number;
    short?: number;
    signal?: number;
}
export interface TsiResult {
    tsi: IndicatorPoint[];
    signal: IndicatorPoint[];
}
export declare function tsi(rows: readonly IndicatorRow[], options?: TsiOptions): TsiResult;
