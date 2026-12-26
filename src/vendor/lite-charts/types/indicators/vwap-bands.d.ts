import type { Anchor } from './period.js';
import type { IndicatorRow } from './shared.js';
import type { VwapBandsResult, VwapPrice } from './vwap-acc.js';
export interface VwapBandsOptions {
    anchor?: Anchor | 'none';
    zone?: string;
    source?: VwapPrice;
    /** Three band widths in deviations. Default [1, 2, 3]. */
    multipliers?: number[];
}
export type { VwapBandsResult };
export declare function vwapBands(rows: readonly IndicatorRow[], options?: VwapBandsOptions): VwapBandsResult;
