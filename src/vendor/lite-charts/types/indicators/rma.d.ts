import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export declare function rma(rows: readonly IndicatorRow[], period?: number, options?: SourceOptions): IndicatorPoint[];
export declare const smma: typeof rma;
