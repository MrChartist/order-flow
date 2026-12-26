import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface KlingerOptions {
    fast?: number;
    slow?: number;
    signal?: number;
}
export interface KlingerResult {
    kvo: IndicatorPoint[];
    signal: IndicatorPoint[];
}
export declare function klinger(rows: readonly IndicatorRow[], options?: KlingerOptions): KlingerResult;
