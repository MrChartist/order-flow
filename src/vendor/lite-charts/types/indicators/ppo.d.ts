import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface PpoOptions extends SourceOptions {
    fast?: number;
    slow?: number;
    signal?: number;
}
export interface PpoResult {
    ppo: IndicatorPoint[];
    signal: IndicatorPoint[];
    histogram: IndicatorPoint[];
}
export declare function ppo(rows: readonly IndicatorRow[], options?: PpoOptions): PpoResult;
