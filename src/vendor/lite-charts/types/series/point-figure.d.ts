import type { Time } from '../core/time.js';
import type { RowBase, SeriesDefinition } from './definition.js';
export interface PointFigureData extends RowBase {
    time: Time;
    open: number;
    high: number;
    low: number;
    close: number;
    /** X column (true) or O column (false). */
    up: boolean;
}
export interface PointFigureOptions {
    /** Price of one box. Required for marks; the `pointFigure` transform returns the one it used. Default 1. */
    box: number;
    /** Colour of X columns. Defaults to the theme's up colour. */
    upColor?: string;
    /** Colour of O columns. Defaults to the theme's down colour. */
    downColor?: string;
}
/** Smallest glyph side, device px, for X and O strokes; below it the column is drawn as a bar. */
export declare const GLYPH_MIN = 5;
export interface PointFigureLayout {
    mode: 'glyphs' | 'bars' | 'fold';
    /** Glyph box (device px). */
    gw: number;
    gh: number;
}
/** Look for a column spacing and box height in device px (pure, tested). */
export declare function pointFigureLayout(spacing: number, cellH: number): PointFigureLayout;
export declare const PointFigureSeries: SeriesDefinition<PointFigureData, PointFigureOptions>;
