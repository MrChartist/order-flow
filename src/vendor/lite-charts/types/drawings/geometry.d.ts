export interface Pt {
    x: number;
    y: number;
}
export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}
/** Distance from p to the segment a-b. */
export declare function distToSegment(p: Pt, a: Pt, b: Pt): number;
/** Distance from p to a polyline. */
export declare function distToPolyline(p: Pt, pts: readonly Pt[]): number;
/**
 * The visible part of the line through a and b inside `r`: 'segment' a to b, 'ray' from a through b onwards,
 * 'extended' both ways. Null when nothing is inside (or a equals b for the unbounded modes).
 */
export declare function clipLine(a: Pt, b: Pt, r: Rect, mode: 'segment' | 'ray' | 'extended'): [Pt, Pt] | null;
/** Douglas-Peucker simplification (iterative, keeps the first and last point). */
export declare function simplifyPath<T extends Pt>(points: readonly T[], tolerance?: number): T[];
/** Wing, tip, wing of an arrow head `size` px long at `tip`, pointing away from `tail` (capped at half the line). */
export declare function arrowHead(tail: Pt, tip: Pt, size: number): [Pt, Pt, Pt] | null;
/** `b` moved so a-b is horizontal, vertical or at 45 degrees (the nearest), projected onto that direction. */
export declare function constrainAngle(a: Pt, b: Pt): Pt;
export declare const FIB_LEVELS: readonly number[];
/** Price of each retracement level from `start` to `end`: level 0 at the end, 1 at the start. */
export declare function fibPrices(start: number, end: number, levels?: readonly number[]): number[];
/** Readable span of seconds: "45m", "3h 20m", "4d 6h", "12w". */
export declare function formatSpan(seconds: number): string;
export interface MeasureStats {
    change: number;
    percent: number;
    bars: number;
    seconds: number;
    dir: 1 | -1 | 0;
}
/** From a to b: price change, percent of a, bars between (logical) and time span. */
export declare function measureStats(a: {
    logical: number;
    price: number;
    time: number;
}, b: {
    logical: number;
    price: number;
    time: number;
}): MeasureStats;
export interface PositionStats {
    reward: number;
    risk: number;
    ratio: number;
    targetPct: number;
    stopPct: number;
}
/** Reward, risk and their ratio of a position from entry to target, stopped at stop (long or short alike). */
export declare function positionStats(entry: number, target: number, stop: number): PositionStats;
/** The price among open, high, low and close of `row` nearest to `price` (rows without them: their value). */
export declare function nearestOhlc(row: Record<string, unknown> | null, price: number): number;
/** Inside the rectangle spanned by a and b, grown by `tol`. */
export declare function inBox(p: Pt, a: Pt, b: Pt, tol?: number): boolean;
/** Point inside a polygon (even-odd rule). */
export declare function inPolygon(p: Pt, poly: readonly Pt[]): boolean;
/** Distance from p to a closed polygon's edges. */
export declare function distToPolygon(p: Pt, poly: readonly Pt[]): number;
/** Points on the ellipse with centre c and radii rx, ry (n segments). */
export declare function ellipsePoints(c: Pt, rx: number, ry: number, n?: number): Pt[];
/** The circle through three points, or null when they are on one line. */
export declare function circleThrough(a: Pt, b: Pt, c: Pt): {
    x: number;
    y: number;
    r: number;
} | null;
/**
 * Samples of the circular arc from a to c through b (n segments); a straight a-c when the three are on one line.
 * Ported in spirit from the host engine's arc tool (PROVENANCE.md).
 */
export declare function arcThrough(a: Pt, b: Pt, c: Pt, n?: number): Pt[];
/**
 * Quadratic Bezier from start to end bent towards `control` (de Casteljau), n segments. Ported from the host engine's
 * `curveSampling.ts` (PROVENANCE.md), simplified to the quadratic form.
 */
export declare function sampleBezier(start: Pt, end: Pt, control: Pt, n?: number): Pt[];
/**
 * Corners of the rectangle whose base is a-b and whose height is the signed distance of c from that base (host
 * engine `curveSampling.ts`, PROVENANCE.md). Null when the base has no length.
 */
export declare function rotatedRectCorners(a: Pt, b: Pt, c: Pt): [Pt, Pt, Pt, Pt] | null;
/** Bounding boxes of consecutive chunks of a long polyline, so a hit test walks only the chunks near the pointer. */
export declare function chunkBoxes(pts: readonly Pt[], size?: number): Rect[];
/** Distance from p to a polyline, walking only the chunks (from `chunkBoxes(pts, size)`) within `tol` of p. */
export declare function distToPolylineChunked(p: Pt, pts: readonly Pt[], boxes: readonly Rect[], tol: number, size?: number): number;
/** Evenly thinned to at most `max` points, keeping the first and the last. */
export declare function capPoints<T>(pts: readonly T[], max: number): T[];
/** Angle of a-b in degrees as a person reads it on screen (up is positive), -180 to 180. */
export declare function screenAngle(a: Pt, b: Pt): number;
