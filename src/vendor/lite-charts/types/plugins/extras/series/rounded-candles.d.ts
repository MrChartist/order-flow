import type { SeriesDefinition } from '../../../series/definition.js';
import type { CandlestickData, CandlestickOptions } from '../../../series/candlestick.js';
export interface RoundedCandlesOptions extends CandlestickOptions {
    /** 0 (square) to 1 (fully round ends) of half the body width. Default 0.5. */
    radius: number;
}
/** The corner radius in device px for a body `w` wide and `h` tall. Pure. */
export declare function cornerRadius(radius: number, w: number, h: number): number;
export declare const RoundedCandlesSeries: SeriesDefinition<CandlestickData, RoundedCandlesOptions>;
