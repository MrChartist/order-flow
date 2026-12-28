import type { Pt, Rect } from './geometry.js';
import type { Drawing, Proj, RenderCtx, ToolDefinition, ToolId, View } from './contract.js';
import { BODY, groupsFor, keysFor, overlaps, type ToolGroup } from './engine.js';
import { ALL_TOOLS } from './tools/all.js';
import { BASIC_TOOLS } from './tools/basic.js';
export type { Anchor, Drawing, DrawingStyle, Proj, RenderCtx, ToolDefinition, ToolId, BuiltinToolId, View } from './contract.js';
export { BODY, overlaps, ALL_TOOLS, BASIC_TOOLS, groupsFor, keysFor };
export type { ToolGroup };
export { colorOf } from './paint.js';
/** Name and point count of a tool (a `ToolDefinition` is one). */
export interface ToolInfo {
    id: ToolId;
    label: string;
    points: number;
}
/** Every built-in tool. */
export declare const TOOLS: readonly ToolDefinition[];
export declare const toolInfo: (id: ToolId) => ToolDefinition | undefined;
/** How the toolbar groups every built-in tool. */
export declare const TOOL_GROUPS: readonly ToolGroup[];
/**
 * Single-key shortcuts while the chart has focus (no modifier). Chosen not to clash with the chart's keys (arrows,
 * + and -, Home, End, Enter, Space, Escape) or the drawing keys (Delete, Backspace, Shift + H, ctrl / cmd + Z / Y).
 */
export declare const TOOL_KEYS: Readonly<Partial<Record<ToolId, string>>>;
/** What `p` hits on a built-in drawing: a handle index, `BODY`, or -1 (`rect` or a full view). */
export declare function hitDrawing(d: Drawing, pts: readonly Proj[], p: Pt, tol: number, rect: Rect | View, measure?: (t: string) => number): number;
/** Handles of a built-in drawing. */
export declare function handlePoints(d: Drawing, pts: readonly Proj[], rect: Rect | View): Pt[];
/** Paint a built-in drawing (body, then labels). */
export declare function renderDrawing(rc: RenderCtx, d: Drawing, pts: readonly Proj[], extra?: number): void;
export declare function renderLabels(rc: RenderCtx, d: Drawing, pts: readonly Proj[]): void;
/** The pixel box a built-in drawing can paint in, or null for one that may paint anywhere in the pane. */
export declare function paintBox(d: Drawing, pts: readonly Proj[]): Rect | null;
