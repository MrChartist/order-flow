import type { AnySeriesDefinition, ChartApi, SeriesApi } from '../../api.js';
import type { Time } from '../../core/time.js';
import type { LineData } from '../../series/line.js';
export interface CompareOptions {
    /** The series that sets the pane, the axis and the percent base. It should be the first series on its scale. */
    base: SeriesApi<AnySeriesDefinition>;
    /** Only 'percent' for now. */
    mode: 'percent';
    /** Show the chip legend (default true). */
    legend: boolean;
}
export interface CompareAddOptions {
    /** Shown in the chip and the tooltip. */
    title: string;
    /** CSS colour; by default the next colour of a theme palette (re-picked when the theme changes). */
    color?: string;
}
/** A row to compare: a line value, or any row with a `close`. */
export type CompareRow = {
    time: Time;
} & ({
    value: number;
} | {
    close: number;
});
export interface CompareLine {
    readonly id: string;
    readonly title: string;
    readonly series: SeriesApi<AnySeriesDefinition>;
}
export interface CompareHandle {
    add(data: readonly CompareRow[], options: CompareAddOptions): CompareLine;
    /** Remove one compared line (by handle or id); false when it is not there. */
    remove(line: CompareLine | string): boolean;
    lines(): CompareLine[];
    /** Remove every line, give the axis its old mode back and take the legend away. */
    destroy(): void;
}
/** Percent change of `value` from `ref`, as the chart's percent axis would show it; NaN without a usable reference. */
export declare function percentChange(value: number, ref: number): number;
/** The scale that makes a line's first visible value equal the base's, so a percent axis shows each one's own change. */
export declare function rebaseFactor(baseRef: number, ownRef: number): number;
/** First non-zero finite number at or after the first row with time >= `fromSeconds` (the chart's percent base rule); NaN when none. */
export declare function firstVisibleRef(rows: readonly {
    time: Time;
}[], fromSeconds: number, valueOf?: (row: object) => number): number;
/** Rows `value * k`, same times. Pure. */
export declare function scaleRows(rows: readonly {
    time: Time;
    value: number;
}[], k: number): LineData[];
/** Signed percent text with arrow ("▲ +12.30%", "▼ −4.10%", "0.00%"), or '' for NaN. */
export declare function percentText(p: number): string;
export declare function createCompare(chart: ChartApi, options: Partial<CompareOptions> & {
    base: SeriesApi<AnySeriesDefinition>;
}): CompareHandle;
