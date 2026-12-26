import type { Time } from '../core/time.js';
import type { RowBase, SeriesDefinition } from './definition.js';
export interface HollowCandlestickData extends RowBase {
    time: Time;
    open: number;
    high: number;
    low: number;
    close: number;
}
export interface HollowCandlestickOptions {
    /** Defaults follow the theme's up and down colours. */
    upColor?: string;
    downColor?: string;
    wickVisible: boolean;
}
/** Is the bar up-coloured: its close is not below the previous close (the first bar: its own open). */
export declare function isUpBar(r: HollowCandlestickData, prevClose: number): boolean;
export declare const HollowCandlestickSeries: SeriesDefinition<HollowCandlestickData, HollowCandlestickOptions>;
