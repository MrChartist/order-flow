import type { AnySeriesDefinition, ChartApi, SeriesApi } from '../api.js';
import type { ThemeColors } from '../core/theme.js';
import { type Time } from '../core/time.js';
import { type Pt } from './geometry.js';
import type { Drawing, DrawingOptions, DrawingStyle, ToolDefinition, ToolId } from './contract.js';
import { type Registry } from './engine.js';
type AnySeries = SeriesApi<AnySeriesDefinition>;
export interface DrawingSpec {
    tool: ToolId;
    /** Times as UNIX seconds, 'YYYY-MM-DD' or a business-day object. */
    points: {
        time: Time | number;
        price: number;
    }[];
    style?: Partial<DrawingStyle>;
    text?: string;
    pane?: number;
    locked?: boolean;
    id?: string;
    /** Tool options (Fibonacci `levels`, anchored VWAP `bands`, regression `deviations`). */
    options?: DrawingOptions;
}
export interface DrawingToolsOptions {
    /**
     * The built-in toolbar: `true` (a rail floating at the left of the plot) or `{ position: 'left' | 'top' }`. A host
     * with chrome of its own passes `container` (its left bar, a bottom sheet): the rail is mounted there with no card
     * look (the host's bar is the surface) as a column (`variant: 'rail'`) or a row (`'bar'`), and scrolls inside it;
     * flyouts still open over the chart. `styleContainer` places the selected drawing's style bar too. Default false.
     */
    toolbar?: boolean | {
        position?: 'left' | 'top';
        container?: HTMLElement;
        variant?: 'rail' | 'bar';
        styleContainer?: HTMLElement;
    };
    /** The tools on offer: `BASIC_TOOLS` (default, the first fifteen), `ALL_TOOLS`, or any subset or tools of your own. */
    tools?: readonly ToolDefinition[];
    /** Snap points to the nearest open, high, low or close (ctrl / cmd held inverts it). Default true. */
    magnet?: boolean;
    /** Stay on the tool after a drawing is finished. Default false (back to the cursor). */
    keepDrawing?: boolean;
    /** Style of new drawings. */
    defaultStyle?: Partial<DrawingStyle>;
    /** Volume for the anchored VWAP and the volume profile when the series' rows carry none (a volume histogram). */
    volumeSeries?: AnySeries;
    /** Opt-in persistence: drawings are saved under `key` after every change and loaded at start. */
    persist?: {
        key: string;
        storage?: Pick<Storage, 'getItem' | 'setItem'>;
    };
    /**
     * The single-letter tool keys (`TOOL_KEYS`) and Shift + H on the focused chart. Default true. Off, those keys go on
     * to the page; Escape, Delete, the arrows on a selected drawing and ctrl / cmd + Z keep working. See `setShortcuts`.
     */
    shortcuts?: boolean;
}
/** 'hidden': `setHidden` changed the state (the handler gets null; read `hidden()`). */
export type DrawingEvent = 'created' | 'changed' | 'removed' | 'selected' | 'hidden' | 'error';
export interface DrawingToolsController {
    setTool(id: ToolId | null): void;
    tool(): ToolId | null;
    /** The tools on offer (the `tools` option). */
    tools(): readonly ToolDefinition[];
    drawings(): Drawing[];
    /** Add a drawing; throws a TypeError for a bad spec and a RangeError past `LIMITS.drawings`. */
    add(spec: DrawingSpec): Drawing;
    update(id: string, patch: Partial<Omit<DrawingSpec, 'id' | 'tool'>>): Drawing | null;
    remove(id: string): boolean;
    clear(): void;
    select(id: string | null): void;
    selected(): Drawing | null;
    exportJSON(): string;
    /**
     * Load drawings from `exportJSON` text ('replace' by default, or 'append'). Returns how many were added. Ids that
     * clash are given new ones. Past the limits (`LIMITS`), the rest is left out and an 'error' event says so.
     */
    importJSON(json: string, mode?: 'replace' | 'append'): number;
    on(event: 'error', handler: (error: Error) => void): () => void;
    on(event: Exclude<DrawingEvent, 'error'>, handler: (drawing: Drawing | null) => void): () => void;
    undo(): boolean;
    redo(): boolean;
    canUndo(): boolean;
    canRedo(): boolean;
    setMagnet(on: boolean): void;
    magnet(): boolean;
    setKeepDrawing(on: boolean): void;
    keepDrawing(): boolean;
    setHidden(on: boolean): void;
    hidden(): boolean;
    /** Turn the single-letter tool keys and Shift + H on or off (the `shortcuts` option). */
    setShortcuts(on: boolean): void;
    shortcuts(): boolean;
    /**
     * Show or hide the toolbar's rail (and close its flyout) without destroying anything: drawings stay painted and can
     * still be selected, moved and deleted, and the selected drawing's style bar still shows. A host that closes its
     * drawing panel uses this with `setTool(null)` and `setShortcuts(false)`. No effect without a toolbar.
     */
    setToolbarVisible(on: boolean): void;
    toolbarVisible(): boolean;
    /** Theme colours in use (from the last paint): for a toolbar or legend of your own. */
    colors(): Readonly<ThemeColors> | null;
    destroy(): void;
}
/** What the toolbar module provides to the controller. */
export interface DrawingToolsUi {
    sync(): void;
    /** Show or hide the rail (the style bar and the text editor are not affected). */
    setRailVisible(on: boolean): void;
    /** Edit a note's text; `done` gets the text, or null when cancelled or left empty. */
    editText(d: Drawing, at: Pt, done?: (text: string | null) => void): void;
    destroy(): void;
}
export declare const FORMAT = "chartist-lite-drawings";
/** JSON format version: 2 adds tool options and the new tools (version 1 exports load unchanged, see `migrate`). */
export declare const VERSION = 2;
/** Limits that keep a page fast whatever is imported or saved. */
export declare const LIMITS: {
    /** Drawings per chart. */
    readonly drawings: 2000;
    /** Points of one freehand drawing (brush, highlighter): longer strokes are thinned evenly. */
    readonly freehandPoints: 2000;
    /** Characters of JSON `importJSON` and persistence accept. */
    readonly jsonChars: 4000000;
};
/**
 * Validate a spec into a drawing (throws a TypeError naming the problem). `tools`: the definitions that may be used
 * (default BASIC_TOOLS).
 */
export declare function normalizeSpec(spec: DrawingSpec, base: DrawingStyle, tools?: readonly ToolDefinition[] | Registry): Drawing;
/** Drawings as versioned JSON (times in UNIX seconds, so they survive zoom, resize, time zone and data updates). */
export declare function drawingsToJSON(list: readonly Drawing[]): string;
/**
 * Bring an export of an older version to the current one. Version 1 had no tool options: a Fibonacci retracement gets
 * the levels it was drawn with (the default set). Brushes longer than `LIMITS.freehandPoints` are thinned on load.
 */
export declare function migrate(data: {
    version: number;
    drawings: unknown[];
}): {
    version: number;
    drawings: unknown[];
};
/** Parse `drawingsToJSON` text; unknown tools and bad entries are skipped; clashing ids get new ones. */
export declare function drawingsFromJSON(json: string, base: DrawingStyle, tools?: readonly ToolDefinition[] | Registry): Drawing[];
export declare function createDrawingTools(chart: ChartApi, series: AnySeries, options?: DrawingToolsOptions): DrawingToolsController;
export {};
