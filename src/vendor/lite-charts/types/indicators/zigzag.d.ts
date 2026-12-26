import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface ZigZagOptions {
    /** Minimum percent move between swing points. Default 5. */
    deviation?: number;
    /** Bars each side of a pivot. Default 10. */
    legs?: number;
}
export declare function zigzag(rows: readonly IndicatorRow[], options?: ZigZagOptions): IndicatorPoint[];
