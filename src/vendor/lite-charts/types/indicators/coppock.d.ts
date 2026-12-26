import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface CoppockOptions extends SourceOptions {
    rocLong?: number;
    rocShort?: number;
    wma?: number;
}
export declare function coppock(rows: readonly IndicatorRow[], options?: CoppockOptions): IndicatorPoint[];
