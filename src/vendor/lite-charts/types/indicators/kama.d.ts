import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface KamaOptions extends SourceOptions {
    er?: number;
    fast?: number;
    slow?: number;
}
export declare function kama(rows: readonly IndicatorRow[], options?: KamaOptions): IndicatorPoint[];
