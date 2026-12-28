import { type Pt } from '../geometry.js';
import type { BarAccess, ToolDefinition, View } from '../contract.js';
export interface Regression {
    slope: number;
    intercept: number;
    sd: number;
    n: number;
}
/**
 * Least-squares line through (x, y) pairs with the population standard deviation of the vertical residuals (the
 * classic linear-regression channel). Null with fewer than two points.
 */
export declare function leastSquares(xs: ArrayLike<number>, ys: ArrayLike<number>): Regression | null;
/** Regression of closes against logical index over the bars from time t0 to t1 (inclusive), cached by bar version. */
export declare function regressionOver(bars: BarAccess, view: Pick<View, 'logical'>, t0: number, t1: number): Regression | null;
export declare const regression: ToolDefinition;
export declare const flatChannel: ToolDefinition;
export declare const disjointChannel: ToolDefinition;
export type PitchforkKind = 'andrews' | 'schiff' | 'modifiedSchiff' | 'inside';
export interface PitchforkLines {
    origin: Pt;
    target: Pt;
    dir: Pt;
    tines: [Pt, Pt];
}
/**
 * - Andrews: median from P0 through the midpoint of P1 / P2; tines through P1 and P2.
 * - Schiff: as Andrews, but the median starts at P0's x and the P0 / P1 mid-price.
 * - Modified Schiff: the median starts at the midpoint of P0 and P1 (time and price).
 * - Inside: the median runs from the P0 / P1 midpoint through P2; tines through P0 and P1.
 */
export declare function pitchforkLines(kind: PitchforkKind, p0: Pt, p1: Pt, p2: Pt): PitchforkLines;
export declare const pitchfork: ToolDefinition;
export declare const schiffPitchfork: ToolDefinition;
export declare const modifiedSchiffPitchfork: ToolDefinition;
export declare const insidePitchfork: ToolDefinition;
export declare const CHANNEL_TOOLS: readonly ToolDefinition[];
