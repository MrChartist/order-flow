import type { ChartApi } from '../api.js';
import type { DrawingToolsController, DrawingToolsUi } from './controller.js';
import type { ToolDefinition, ToolId } from './contract.js';
export declare const ICONS: Readonly<Record<string, string>>;
/** Tooltip text of a tool: its name and its key. */
export declare function toolTitle(id: ToolId, defs?: readonly ToolDefinition[]): string;
/**
 * Where a flyout goes inside the chart box (all in chart px): beside a vertical rail's button (else below a horizontal
 * one); moved up so it ends inside the box, flipped to the other side when there is no room, and given a smaller height
 * (it scrolls) when the chart is shorter than the list. Width never exceeds the box.
 */
export declare function placeFlyout(button: {
    left: number;
    top: number;
    right: number;
    bottom: number;
}, chartBox: {
    width: number;
    height: number;
}, want: {
    width: number;
    height: number;
}, vertical: boolean): {
    left: number;
    top: number;
    width: number;
    height: number;
};
/** Where the toolbar goes: inside the chart (default), or a host's own containers (see `DrawingToolsOptions.toolbar`). */
export interface ToolbarMount {
    /** The host's element for the rail (its left chrome bar, a bottom sheet); the rail fills it and scrolls inside it. */
    container?: HTMLElement;
    /** 'rail' (a column) or 'bar' (a row), for a rail in `container`. */
    variant?: 'rail' | 'bar';
    /** The host's element for the style bar of the selected drawing; default: floating over the chart. */
    styleContainer?: HTMLElement;
}
export declare function createToolbar(chart: ChartApi, ctl: DrawingToolsController, position: 'left' | 'top', mount?: ToolbarMount): DrawingToolsUi;
