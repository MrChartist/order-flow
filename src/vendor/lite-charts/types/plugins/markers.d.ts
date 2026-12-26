import type { Time } from '../core/time.js';
import type { PrimitiveOwner } from './price-line.js';
export type MarkerPosition = 'aboveBar' | 'belowBar' | 'inBar';
export type MarkerShape = 'arrowUp' | 'arrowDown' | 'circle' | 'square';
export interface SeriesMarker {
    time: Time;
    position: MarkerPosition;
    shape: MarkerShape;
    /** CSS colour. Arrows default to the theme's up / down colour, circle and square to its line colour. */
    color?: string;
    /** Short label next to the shape (16 characters at most; longer text is cut with an ellipsis). */
    text?: string;
    /** Multiplier on the base shape size (10 CSS px). Default 1; between 0.5 and 4. */
    size?: number;
}
/** What the series must offer: its rows (for the bar's high and low) plus the primitive hooks. */
export interface MarkerSeries extends PrimitiveOwner {
    data(): readonly object[];
}
export interface SeriesMarkersHandle {
    setMarkers(markers: readonly SeriesMarker[]): void;
    markers(): readonly SeriesMarker[];
    remove(): void;
}
export declare const MARKER_BASE_SIZE = 10;
export declare const MARKER_MAX_TEXT = 16;
interface Prepared {
    /** Time in seconds (sort key and bar lookup). */
    t: number;
    m: SeriesMarker;
    size: number;
    text: string;
}
/** Validate markers and return stable-sorted copies (by time). Throws a TypeError naming marker and field. */
export declare function prepareMarkers(markers: readonly SeriesMarker[]): Prepared[];
/**
 * Stacks markers on one bar. `reset` with the bar's y extent (CSS px, y grows downward), then `place` each marker in
 * order: the centre y of its shape lands in `shapeY` and of its text in `textY` (NaN when it has none). Above and
 * below markers stack outward from the bar, each leaving `gap` px; in-bar markers fan out from the bar's middle.
 */
export declare class StackCursor {
    shapeY: number;
    textY: number;
    private top;
    private bottom;
    private mid;
    private inCount;
    reset(barTopY: number, barBottomY: number): void;
    place(position: MarkerPosition, size: number, textH: number, gap: number): void;
}
/** Index of the row whose time is `seconds`, or -1. Rows are in ascending time order. */
export declare function findRow(rows: readonly {
    time: Time;
}[], seconds: number): number;
/** Lowest and highest price a row draws: its high / low when it has them, else its value or close. */
export declare function rowExtent(row: object): [number, number] | null;
export declare function createSeriesMarkers(series: MarkerSeries, markers?: readonly SeriesMarker[]): SeriesMarkersHandle;
export {};
