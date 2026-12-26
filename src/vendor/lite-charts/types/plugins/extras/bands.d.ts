import type { ChartApi } from '../../api.js';
import type { Time } from '../../core/time.js';
import type { PriceLineStyle } from '../price-line.js';
import type { AnySeries, Removable } from './common.js';
export interface BandRow {
    time: Time;
    value?: number;
}
export interface BandsOptions {
    /** The upper edge. Rows without a `value` (whitespace) break the band. */
    upper: readonly BandRow[];
    lower: readonly BandRow[];
    /** CSS colour of the fill. Default: the theme's line colour at 14%. */
    fill?: string;
    /** Draw the two edges too (CSS colour). Default none: add line series for the edges if you want them. */
    lineColor?: string;
    /** Pass the chart to make autoscale keep the whole band in view. */
    chart?: ChartApi;
}
export interface BandsHandle extends Removable {
    setData(upper: readonly BandRow[], lower: readonly BandRow[]): void;
    applyOptions(options: Partial<BandsOptions>): void;
}
interface Edge {
    t: Float64Array;
    v: Float64Array;
}
/**
 * Pair two edges by time into parallel arrays (rows where either side is missing become NaN pairs), so the draw loop
 * walks one index. Times from both edges are merged; the result is ascending. Pure.
 */
export declare function pairEdges(a: Edge, b: Edge): {
    t: Float64Array;
    up: Float64Array;
    lo: Float64Array;
};
/** Min and max of the band between logical indices (rows paired by `pairEdges`), or null when none is finite. Pure. */
export declare function bandExtent(up: Float64Array, lo: Float64Array, from: number, to: number): {
    min: number;
    max: number;
} | null;
export declare function createBands(series: AnySeries, options: BandsOptions): BandsHandle;
export interface PartialPriceLineOptions {
    /** The bar the line starts at (the first bar at or after it when the time is not a bar). */
    fromTime: Time;
    price: number;
    /** CSS colour; default the theme's line colour. */
    color?: string;
    lineWidth: number;
    lineStyle: PriceLineStyle;
    /** Text at the right end, above the line. */
    title: string;
    /** A tag with the price on the axis. Default true. */
    axisLabelVisible: boolean;
}
export interface PartialPriceLineHandle extends Removable {
    applyOptions(options: Partial<PartialPriceLineOptions>): void;
    options(): Readonly<PartialPriceLineOptions>;
}
export declare function createPartialPriceLine(series: AnySeries, options: Partial<PartialPriceLineOptions> & {
    fromTime: Time;
    price: number;
}): PartialPriceLineHandle;
export interface SessionBreaksOptions {
    /** IANA zone whose midnight is the break. Default: the chart's own time zone. */
    timeZone?: string;
    /** CSS colour. Default: the theme's pane separator. */
    color?: string;
    lineStyle: PriceLineStyle;
}
export interface SessionBreaksHandle extends Removable {
    applyOptions(options: Partial<SessionBreaksOptions>): void;
}
/** Logical indices (in `[from, to]`) of the first bar of each new local day, from the bars' day numbers. Pure. */
export declare function dayStarts(dayOf: (i: number) => number, from: number, to: number): number[];
/** Bars are intraday when their median gap is under 90% of a day. */
export declare function isIntraday(gapsSeconds: readonly number[]): boolean;
export declare function createSessionBreaks(chart: ChartApi, options?: Partial<SessionBreaksOptions>): SessionBreaksHandle;
export interface VerticalLineOptions {
    time: Time;
    /** Short text in a chip at the top of the line. */
    label?: string;
    /** CSS colour of the line and the chip. Default: muted ink for the line, the crosshair tag colours for the chip. */
    color?: string;
    lineStyle: PriceLineStyle;
    lineWidth: number;
}
export interface VerticalLineHandle extends Removable {
    applyOptions(options: Partial<VerticalLineOptions>): void;
    options(): Readonly<VerticalLineOptions>;
}
/** Left edge of a chip `w` wide for a line at `x`: right of the line unless it would pass `right`, else left of it. Pure. */
export declare function chipLeft(x: number, w: number, left: number, right: number): number;
export declare function createVerticalLine(chart: ChartApi, options: Partial<VerticalLineOptions> & {
    time: Time;
}): VerticalLineHandle;
export {};
