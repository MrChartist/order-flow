import type { Time } from '../core/time.js';
import type { RowBase, SeriesDefinition } from './definition.js';
export interface CandlestickData extends RowBase {
    time: Time;
    open: number;
    high: number;
    low: number;
    close: number;
}
export interface CandlestickOptions {
    /** Defaults follow the theme's up and down colours. */
    upColor?: string;
    downColor?: string;
    wickVisible: boolean;
    wickUpColor?: string;
    wickDownColor?: string;
}
export declare const CandlestickSeries: SeriesDefinition<CandlestickData, CandlestickOptions>;
