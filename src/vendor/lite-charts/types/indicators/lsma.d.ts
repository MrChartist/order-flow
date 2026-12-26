import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface LsmaOptions extends SourceOptions {
    offset?: number;
}
export declare function lsma(rows: readonly IndicatorRow[], period?: number, options?: LsmaOptions): IndicatorPoint[];
