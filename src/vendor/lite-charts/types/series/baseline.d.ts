import type { Time } from '../core/time.js';
import type { RowBase, SeriesDefinition } from './definition.js';
export interface BaselineData extends RowBase {
    time: Time;
    value: number;
}
export interface BaselineOptions {
    /** The level the line is split around. Default 0. */
    baseValue: number;
    /** Colour above the base. Defaults to the theme's up colour. */
    upColor?: string;
    /** Colour below the base. Defaults to the theme's down colour. */
    downColor?: string;
    /** CSS px. */
    lineWidth: number;
    /** Opacity of the fills between the line and the base, 0 to 1. Default 0.18. */
    fillOpacity: number;
    crosshairMarkerVisible: boolean;
}
/**
 * x where the segment (x0,y0)-(x1,y1) meets the horizontal level `level`. The caller guarantees the ends are on
 * opposite sides; a flat or already-touching segment returns the nearer end.
 */
export declare function crossingX(x0: number, y0: number, x1: number, y1: number, level: number): number;
/** 0 above the level (smaller y), 1 below it, `prev` when exactly on it. */
export declare function sideOf(y: number, level: number, prev: number): number;
/**
 * Trace the parts of the polyline that lie on `side` into the current path: strokes (fill = false) or polygons
 * closed along the level (fill = true). NaN y entries are gaps. Exported for tests through a recording sink.
 */
export declare function traceSide(sink: Pick<CanvasRenderingContext2D, 'moveTo' | 'lineTo' | 'closePath'>, xs: ArrayLike<number>, ys: ArrayLike<number>, n: number, level: number, side: number, fill: boolean): void;
export declare const BaselineSeries: SeriesDefinition<BaselineData, BaselineOptions>;
