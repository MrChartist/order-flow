import type { Pt, Rect } from './geometry.js';
import type { Drawing, Proj, ToolDefinition, ToolId, View } from './contract.js';
/** Body hit (as opposed to a handle index). */
export declare const BODY = 100;
export type Registry = ReadonlyMap<string, ToolDefinition>;
export declare function registry(defs: readonly ToolDefinition[]): Registry;
/** Where a drawing's handles are (one per editable point, unless the tool says otherwise). */
export declare function handlePoints(def: ToolDefinition, d: Drawing, pts: readonly Proj[], view: View): Pt[];
/** What `p` hits on a drawing: a handle index, `BODY`, or -1. `tol` is larger on touch. */
export declare function hitWith(def: ToolDefinition, d: Drawing, pts: readonly Proj[], p: Pt, tol: number, view: View): number;
/** The box a drawing can paint in, or null for one that may paint anywhere in the pane (always considered visible). */
export declare function paintBox(def: ToolDefinition | undefined, pts: readonly Pt[], pad?: number): Rect | null;
/** Two rectangles overlap. */
export declare function overlaps(a: Rect, b: Rect): boolean;
/** A view with no mappings (pure hit tests on given points). */
export declare function plainView(rect: Rect, measure?: (t: string) => number): View;
export interface ToolGroup {
    id: string;
    label: string;
    tools: readonly ToolId[];
}
/** Rail groups for a set of tools, in rail order, each with its tools in the set's order; empty groups left out. */
export declare function groupsFor(defs: readonly ToolDefinition[]): ToolGroup[];
/** Shortcut keys of a set of tools (the first tool to claim a key keeps it). */
export declare function keysFor(defs: readonly ToolDefinition[]): Partial<Record<ToolId, string>>;
