import type { Widget, WidgetBar, WidgetOptions, WidgetRowInput } from './types.js';
export declare const RANGE_KEYS: readonly ["1D", "5D", "1M", "3M", "6M", "YTD", "1Y", "5Y", "All"];
export declare const DEFAULT_INTERVALS: string[];
/** Readable numbers: no grouping, true minus, precision from the size. */
export declare function formatValue(v: number): string;
/** The computed value at a bar time (rows are in time order), or undefined where there is none (a warm-up bar, a gap). */
export declare function valueAtTime(arr: readonly {
    time: unknown;
    value?: number;
}[] | undefined, t: unknown): number | undefined;
/** Read one input row into a bar (null when unusable). Seconds or milliseconds, 'YYYY-MM-DD' or ISO text. */
export declare function toBar(r: WidgetRowInput | null | undefined): WidgetBar | null;
/** Rows into sorted bars, one per time (the later row wins). */
export declare function toBars(rows: readonly WidgetRowInput[] | null | undefined): WidgetBar[];
/** "UTC+5:30" / "UTC−4" for an offset in ms. */
export declare function offsetLabel(ms: number): string;
type Container = HTMLElement | string;
export declare function createWidget(container: Container, options?: WidgetOptions): Widget;
export {};
