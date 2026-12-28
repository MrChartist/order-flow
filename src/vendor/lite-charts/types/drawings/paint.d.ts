import { type Pt } from './geometry.js';
import type { Drawing, RenderCtx } from './contract.js';
export declare const colorOf: (d: Drawing, c: RenderCtx["colors"]) => string;
/** `color` at opacity `a` (hex #RRGGBB or rgb / rgba; anything else is returned as is). */
export declare function alpha(color: string, a: number): string;
/** Stroke the current path with the drawing's width (+ `extra`) and dash. `width` overrides the drawing's. */
export declare function stroke(rc: RenderCtx, d: Drawing, color: string, extra?: number, dash?: 'solid' | 'dashed', width?: number): void;
/** A thin secondary stroke (guides, levels): 1 px (+ extra), the colour at `a`. */
export declare function guide(rc: RenderCtx, d: Drawing, color: string, extra?: number, a?: number, dash?: 'solid' | 'dashed'): void;
/** y on whole device pixels for a horizontal stroke of `width` (default: the drawing's). */
export declare function crispY(rc: RenderCtx, d: Drawing, y: number, width?: 3 | 1 | 2): number;
export declare function crispX(rc: RenderCtx, d: Drawing, x: number, width?: 3 | 1 | 2): number;
/** Label text size: the chart's, never under 12 px. */
export declare const labelPx: (rc: {
    fontSize: number;
}) => number;
/** A small label: text on a rounded backing in the background colour, kept inside the pane. Returns its box. */
export declare function label(rc: RenderCtx, text: string, x: number, y: number, color: string, align?: 'left' | 'center' | 'right', opts?: {
    fill?: string;
    border?: string;
    weight?: number;
}): {
    x: number;
    y: number;
    w: number;
    h: number;
};
export declare function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void;
/** A signed figure: '+' or a true minus in front when the body has a non-zero digit. */
export declare const sign: (v: number, body: string) => string;
/** Text and arrow for a direction: '▲ ' / '▼ ' / ''. */
export declare const arrowFor: (dir: number) => string;
/** Text colour of a direction (the theme's up / down text colours, ink when flat). */
export declare const dirText: (rc: RenderCtx, dir: number) => string;
/** Mark colour of a direction. */
export declare const dirMark: (rc: RenderCtx, dir: number) => string;
/** Path through `pts` (closed when `close`). */
export declare function path(ctx: CanvasRenderingContext2D, pts: readonly Pt[], close?: boolean): void;
/** Fill a polygon with `color` at `a`. */
export declare function fillPoly(rc: RenderCtx, pts: readonly Pt[], color: string, a: number): void;
/** Add the visible part of the line a-b ('segment' | 'ray' | 'extended') to the path; false when nothing shows. */
export declare function lineTo(rc: RenderCtx, a: Pt, b: Pt, mode: 'segment' | 'ray' | 'extended'): boolean;
/** A filled arrow head at `tip`, pointing away from `tail`. */
export declare function head(rc: RenderCtx, tail: Pt, tip: Pt, size: number, color: string): void;
/** A ring of radius r (a point marker). */
export declare function dot(rc: RenderCtx, p: Pt, r: number, color: string, filled?: boolean): void;
/** y of the line a-b at x (a's y when vertical). */
export declare function lineYAt(a: Pt, b: Pt, x: number): number;
/** Every point is drawable. */
export declare const finite: (pts: readonly Pt[], n?: number) => boolean;
/** Set the label font on the context (for text painted directly). */
export declare function font(rc: RenderCtx, weight?: number, px?: number): void;
/**
 * Label y positions that do not overlap: given wanted ys (any order), returns for each whether it fits (at least one
 * label height from the last kept one, in y order). Used by tools with many level labels.
 */
export declare function spaced(ys: readonly number[], gap: number): boolean[];
