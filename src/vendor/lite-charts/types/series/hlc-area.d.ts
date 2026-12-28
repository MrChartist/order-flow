import type { Time } from '../core/time.js';
import type { RowBase, SeriesDefinition } from './definition.js';
export interface HlcAreaData extends RowBase {
    time: Time;
    high: number;
    low: number;
    close: number;
}
export interface HlcAreaOptions {
    /** Colour of the close line and the band. Defaults to the theme's line colour. */
    lineColor?: string;
    /** CSS px, the close line. */
    lineWidth: number;
    /** Band fill. Defaults to the line colour at 16% opacity. */
    bandColor?: string;
    crosshairMarkerVisible: boolean;
}
export declare const HlcAreaSeries: SeriesDefinition<HlcAreaData, HlcAreaOptions>;
