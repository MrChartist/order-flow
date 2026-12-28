import type { Time } from '../core/time.js';
import type { RowBase, SeriesDefinition } from './definition.js';
export interface BarData extends RowBase {
    time: Time;
    open: number;
    high: number;
    low: number;
    close: number;
}
export interface BarOptions {
    /** Defaults follow the theme's up and down colours. */
    upColor?: string;
    downColor?: string;
    /** Draw the open tick. Default true. */
    openVisible: boolean;
    /** Use a one-device-pixel stem when bars are narrow (under 8 CSS px apart). Default true. */
    thinBars: boolean;
}
/** Bars closer than this many CSS px count as narrow for `thinBars`. */
export declare const THIN_BELOW_CSS = 8;
export interface BarGeometry {
    /** Stem width, whole device px. */
    stem: number;
    /** Length of each tick, beyond the stem, whole device px. */
    tick: number;
}
/** Stem width and tick length for a spacing in device px (pure, tested). */
export declare function barGeometry(spacingDev: number, ratio: number, thin: boolean): BarGeometry;
export declare const BarSeries: SeriesDefinition<BarData, BarOptions>;
