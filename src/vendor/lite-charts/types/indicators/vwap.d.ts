import type { IndicatorPoint, IndicatorRow, PriceSource } from './shared.js';
export interface VwapOptions {
    /** IANA zone that defines "a day". Default 'UTC'. */
    zone?: string;
    /** Price weighted by volume. Default 'hlc3'. */
    source?: PriceSource;
    /** 'day' (default) restarts each calendar day; 'none' never restarts. */
    reset?: 'day' | 'none';
}
export declare function vwap(rows: readonly IndicatorRow[], options?: VwapOptions): IndicatorPoint[];
