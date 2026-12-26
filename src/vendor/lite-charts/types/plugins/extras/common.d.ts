import type { AnySeriesDefinition, ChartApi, SeriesApi } from '../../api.js';
import type { ThemeColors } from '../../core/theme.js';
import type { TimeKind } from '../../core/time.js';
import type { Time } from '../../core/time.js';
import { css, cssReset } from '../../render/dom.js';
import type { CssRect } from '../primitive.js';
export type AnySeries = SeriesApi<AnySeriesDefinition>;
export type Elem = HTMLElement;
/** What every handle returned by an extras plugin can do: take the plugin away and leave nothing behind. */
export interface Removable {
    remove(): void;
    /** The same as `remove()`. */
    destroy(): void;
}
export declare function isDarkColor(color: string): boolean;
/** The theme colours the chart is using now (built-in theme by name or system preference, plus `colors`). */
export declare function resolveColors(chart: ChartApi): ThemeColors;
export declare function withAlpha(color: string, alpha: number): string;
/** `a` mixed with `b` (`t` of b, 0..1) as an opaque rgb colour; `a` unchanged when either cannot be parsed. */
export declare function mixColors(a: string, b: string, t: number): string;
/** WCAG contrast ratio of two colours (1..21); 1 when either cannot be parsed. */
export declare function contrastRatio(a: string, b: string): number;
/** The accent for alerts and the replay marker: amber, readable as text on the theme's background (4.5:1). No purple. */
export declare function accentFor(colors: Readonly<ThemeColors>): string;
export { seriesPalette } from './series/palette.js';
export interface UiState {
    colors: Readonly<ThemeColors>;
    fontFamily: string;
    fontSize: number;
    /** The top pane's plot rectangle in chart CSS px. */
    plot: CssRect;
    pixelRatio: number;
    dark: boolean;
}
export interface ChartUi {
    state(): UiState;
    /** `fn` runs after every main repaint of the chart (a pan, a data change, a theme change, a resize). */
    onFrame(fn: (s: UiState) => void): () => void;
    release(): void;
}
/** Acquire the shared per-chart theme and geometry feed. Call `release()` when the plugin goes. */
export declare function useChartUi(chart: ChartApi): ChartUi;
export declare function reducedMotion(chart: ChartApi): boolean;
export interface DomHost {
    host: Elem;
    /** Where the plugin's elements go: the shadow root (open), or the host itself when shadow DOM is unavailable. */
    root: ShadowRoot | Elem;
    doc: Document;
    destroy(): void;
}
/**
 * One absolutely placed zero-size host inside the chart's root, with an open shadow root and important CSSOM resets,
 * so page CSS and a strict CSP cannot reach it. `interactive` hosts keep pointer, wheel and key events away from the
 * chart; others are invisible to the pointer (`pointer-events: none` is set on the host and must be re-enabled on a
 * child that wants events).
 */
export declare function createHost(chart: ChartApi, name: string, interactive: boolean, z?: number, placement?: {
    parent?: Elem;
    inline?: boolean;
}): DomHost;
/** An element with the resets and `styles` written, optionally appended to `parent`. */
export declare function make(doc: Document, tag: string, styles: Readonly<Record<string, string>>, parent?: Node): Elem;
export { css, cssReset };
/** Font shorthand for chart text. */
export declare function fontOf(ui: UiState, weight?: number, size?: number): string;
/** The chart's price text for one series: the localization formatter, else the series' own precision. */
export declare function formatterFor(chart: ChartApi, series: AnySeries): (v: number) => string;
export declare function zoneOf(chart: ChartApi): string;
export interface Calendar {
    year: number;
    month: number;
    day: number;
    minute: number;
    weekday: number;
    dayNum: number;
}
/** Calendar fields of a time in seconds: a business day on the UTC calendar, an instant in `zone`. */
export declare function calendarOf(seconds: number, zone: string, businessDay: boolean): Calendar;
/** Bar granularity of a series' rows (median gap of the last bars). */
export declare function kindOfRows(rows: readonly {
    time: Time;
}[], ordinal?: boolean): TimeKind;
/** The crosshair's time stamp for a bar (the chart's own `timeFormatter` when set). */
export declare function stampText(chart: ChartApi, time: Time, kind: TimeKind): string;
/** Index of the first row with time >= `seconds` (rows ascending). */
export declare function lowerBoundRows(rows: readonly {
    time: Time;
}[], seconds: number): number;
/** Index of the row at exactly `seconds`, or -1. */
export declare function rowIndexAt(rows: readonly {
    time: Time;
}[], seconds: number): number;
/** The single number a row stands for: `value`, else `close`, else NaN. */
export declare function numberOf(row: object | null | undefined): number;
/** Rows carrying open, high, low and close. */
export declare function isOhlcRow(row: object | null | undefined): boolean;
/** Top y (chart CSS px) of pane `index`: panes are stacked with a 1 px separator. */
export declare function paneTopOf(chart: ChartApi, index: number): number;
/** Every series of the chart, pane by pane. */
export declare function allSeries(chart: ChartApi): AnySeries[];
/** Make a handle with `remove` and the `destroy` alias. */
export declare function removable<T extends Removable>(h: Omit<T, keyof Removable>, remove: () => void): T;
/** Per-frame throttle: `fn` runs at most once per animation frame, at the end. Returns `{ run, cancel }`. */
export declare function frameThrottle(chart: ChartApi, fn: () => void): {
    run(): void;
    cancel(): void;
};
export interface Readout {
    title: string;
    color: string;
    /** Text for the series at `seconds` (a percent for a compare line), or null for none. */
    text(seconds: number): string | null;
}
export declare function setReadout(series: object, r: Readout | null): void;
export declare function readoutOf(series: object): Readout | undefined;
/** A focus ring on keyboard focus only (CSSOM cannot write `:focus-visible`), read on the element itself. */
export declare function focusRing(el: Elem, color: () => string): void;
/** One-path line icon on a 24 grid, currentColor stroke, hidden from assistive technology. */
export declare function iconEl(doc: Document, path: string, px?: number, strokeWidth?: number): SVGSVGElement;
/** The surface of a floating control: chart background, hairline, soft shadow (stronger in dark). */
export declare function surfaceStyle(ui: UiState): Record<string, string>;
/** A rounded-rectangle path (arcs, so it needs no `roundRect` support). Does not begin or fill the path. */
export declare function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void;
