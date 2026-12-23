import type { ThemeColors } from './theme.js';
import type { DateOrder } from './format.js';
import type { Time } from './time.js';
import type { PriceScaleOptions } from '../scales/price-scale.js';
import type { TimeScaleOptions } from '../scales/time-scale.js';
export type ThemeName = 'light' | 'dark' | 'auto';
export type DeepPartial<T> = {
    [K in keyof T]?: T[K] extends (...args: never[]) => unknown ? T[K] : T[K] extends readonly unknown[] ? T[K] : T[K] extends object ? DeepPartial<T[K]> : T[K];
};
export interface LocalizationOptions {
    /** Replaces the price text everywhere (axis, last value, crosshair). */
    priceFormatter?: (price: number) => string;
    /** Replaces the crosshair's time stamp. Receives the bar's time as given in the data. */
    timeFormatter?: (time: Time) => string;
    /** 12-hour clock on the axis and crosshair. Default false (24-hour). */
    hours12: boolean;
    /** "29 Sep" ('day-month', default) or "Sep 29" ('month-day'). */
    dateOrder: DateOrder;
    /** Text shown centred in a chart that has no data yet. Default 'No data'; '' shows nothing. */
    noDataText: string;
}
export interface CrosshairOptions {
    /** 'normal' follows the pointer; 'magnet' snaps the horizontal line to the first series' value; 'hidden'. */
    mode: 'normal' | 'magnet' | 'hidden';
    /** Axis tags under the crosshair lines. */
    labels: boolean;
}
export interface InteractionOptions {
    /**
     * Wheel and trackpad. `'auto'` (default): a plain vertical wheel zooms only when the chart has focus (clicked or
     * tabbed into) or the page cannot scroll that way, so a chart never traps page scrolling; ctrl/cmd + wheel (and a
     * trackpad pinch) always zooms; a horizontal wheel pans. `true`: a vertical wheel always zooms. `'modifier'`: only
     * ctrl/cmd + wheel zooms. `false`: the chart ignores the wheel. Zoom is anchored at the pointer.
     */
    wheelZoom: boolean | 'auto' | 'modifier';
    /** Mouse, pen and one-finger drag pans; a drag on the price axis stretches the price scale. */
    dragPan: boolean;
    /** Two-finger pinch zoom. */
    pinchZoom: boolean;
    /** A fast drag keeps gliding after release (off under prefers-reduced-motion). */
    kinetic: boolean;
    /** Arrows pan, + and - zoom, Home and End jump, when the chart has focus. */
    keyboard: boolean;
    /** Double-click resets the view and turns autoscale back on. */
    doubleClickReset: boolean;
}
export interface ChartTimeScaleOptions extends TimeScaleOptions {
    visible: boolean;
    /**
     * IANA zone the axis and crosshair read instants in, e.g. 'America/New_York', 'Asia/Kolkata', 'local'.
     * Default 'UTC'. Business-day data (YYYY-MM-DD) are dates and ignore it.
     */
    timeZone: string;
}
export interface AttributionOptions {
    visible: boolean;
    /**
     * 'axis-corner' (default): the empty cell under the price axis, beside the time axis, so it never covers data; it
     * falls back to the top pane's bottom-left corner when no price axis is drawn. The others are corners of the top pane.
     */
    position: 'axis-corner' | 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';
}
export interface ChartOptions {
    /** CSS px; ignored while `autoSize` is on. */
    width: number;
    height: number;
    /** Follow the container's size (ResizeObserver). */
    autoSize: boolean;
    theme: ThemeName;
    /** Overrides applied over the built-in theme (light and dark alike). */
    colors: Partial<ThemeColors>;
    fontFamily: string;
    /** CSS px; never below 12. */
    fontSize: number;
    grid: {
        vertLines: boolean;
        horzLines: boolean;
    };
    crosshair: CrosshairOptions;
    timeScale: ChartTimeScaleOptions;
    rightPriceScale: PriceScaleOptions;
    /** The left axis of the top pane; shown only while a series uses `priceScaleId: 'left'`. */
    leftPriceScale: PriceScaleOptions;
    localization: LocalizationOptions;
    interaction: InteractionOptions;
    attribution: AttributionOptions;
    /**
     * The built-in legend at the top-left of each pane: each titled series' name and the hovered bar's values (the last
     * bar when nothing is hovered). Shown for panes that have a series with a `title`. `legend: false` hides it.
     */
    legend: {
        visible: boolean;
    };
    /** Accessible name of the chart. */
    ariaLabel: string;
    /** Spoken help for keyboard users (the chart's accessible description). */
    ariaDescription: string;
}
export declare const SYSTEM_FONT = "-apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif";
export declare const MIN_FONT_SIZE = 12;
export declare function defaultChartOptions(): ChartOptions;
/** A plain object from any realm (an iframe's `{}` has another `Object.prototype`, whose own prototype is null). */
export declare function isPlainObject(v: unknown): v is Record<string, unknown>;
/** Merge `patch` into `target` in place (plain objects recurse; anything else replaces). Returns target. */
export declare function mergeInto<T extends object>(target: T, patch: unknown): T;
/** CSS `touch-action` for the chart: the browser keeps every gesture the chart does not handle. */
export declare function touchActionFor(o: Pick<InteractionOptions, 'dragPan' | 'pinchZoom'>): string;
