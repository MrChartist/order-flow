import { type Pt } from '../geometry.js';
import type { Anchor, DrawingOptions, Proj, View } from '../contract.js';
/** A ring of radius 2 around (x, y) for an icon (the "point" of a line tool); lines stop at its edge. */
export declare const ring: (x: number, y: number) => string;
/** The line a-b (segment, ray or extended) passes within `tol` of p, inside the pane. */
export declare function nearLine(p: Pt, a: Pt, b: Pt, tol: number, view: View, mode?: 'segment' | 'ray' | 'extended'): boolean;
export declare const inside: (p: Pt, a: Pt, b: Pt, tol: number) => boolean;
/** Keep the second point at the first one's price (horizontal tools). */
export declare const level: (pts: readonly Anchor[], i: number, a: Anchor) => Anchor[];
/** Options reader for a `levels` array (Fibonacci): numbers from -5 to 10, at most 24. */
export declare function levelsReader(defaults: readonly number[]): (raw: unknown) => DrawingOptions | undefined;
export declare const levelsOf: (o: DrawingOptions | undefined, defaults: readonly number[]) => readonly number[];
/** Format a ratio for a level label: 0.618, 1, 1.272 (no trailing zeros). */
export declare const ratioText: (r: number) => string;
/** Projected points are all finite. */
export declare const ok: (pts: readonly Proj[], n: number) => boolean;
