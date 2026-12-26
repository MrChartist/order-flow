import type { Time } from '../core/time.js';
import type { IndicatorRow } from './shared.js';
import type { VwapBandsResult, VwapPrice } from './vwap-acc.js';
export interface AnchoredVwapOptions {
    /** The anchor: the first bar at or after this time starts the line. */
    from?: Time;
    source?: VwapPrice;
    multipliers?: number[];
}
export declare function anchoredVwap(rows: readonly IndicatorRow[], options?: AnchoredVwapOptions): VwapBandsResult;
