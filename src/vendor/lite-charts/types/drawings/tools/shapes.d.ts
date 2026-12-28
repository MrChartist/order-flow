import { type Pt } from '../geometry.js';
import type { Proj, ToolDefinition } from '../contract.js';
/** Inside or on the ellipse inscribed in the box a-b, with tolerance in px. */
export declare function hitEllipse(a: Pt, b: Pt, p: Pt, tol: number): boolean;
export declare const ellipse: ToolDefinition;
export declare const triangle: ToolDefinition;
export declare const rotatedRectangle: ToolDefinition;
export declare const polyline: ToolDefinition;
/** Samples of an arc drawing: from the first point to the second, through the third (a straight line until it is placed). */
export declare function arcSamples(pts: readonly Proj[]): Pt[];
export declare const arc: ToolDefinition;
/** Samples of a curve drawing: start, end, bent towards the third point (the control point). */
export declare function curveSamples(pts: readonly Proj[]): Pt[];
export declare const curve: ToolDefinition;
export declare const SHAPE_TOOLS: readonly ToolDefinition[];
