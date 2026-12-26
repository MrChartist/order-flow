import type { SeriesDefinition } from '../series/definition.js';
import type { Time } from '../core/time.js';
import { type PriceSource, type SizeSpec, type TransformRow } from './shared.js';
export type ChartTypeId = 'candles' | 'hollow' | 'bars' | 'highLow' | 'line' | 'stepLine' | 'area' | 'hlcArea' | 'baseline' | 'columns' | 'heikinAshi' | 'renko' | 'lineBreak' | 'kagi' | 'pointFigure' | 'rangeBars';
export interface ChartTypeInput {
    key: string;
    label: string;
    type: 'number' | 'boolean';
    default: number | boolean;
    min?: number;
    max?: number;
}
export interface ChartType {
    id: ChartTypeId;
    name: string;
    /** 'series': the rows are drawn as they are. 'transform': the rows are first turned into bricks, lines, segments or columns. */
    kind: 'series' | 'transform';
    /** One bar no longer means one source bar, so bars are not evenly spaced in time (a time axis should label bricks, not a calendar). */
    irregularTime: boolean;
    inputs: ChartTypeInput[];
}
export declare const CHART_TYPES: readonly ChartType[];
/** The registry entry for an id, or undefined. */
export declare function chartType(id: string): ChartType | undefined;
/**
 * Settings for `applyChartType`, keyed like the `inputs` above. A size of 0 (or none) means automatic. Sizes also take
 * `{ atr: period }` or `{ percent }`. `reversal` is a percentage for Kagi and a number of boxes for point and figure.
 */
export interface ChartTypeOptions {
    brick?: SizeSpec;
    box?: SizeSpec;
    range?: SizeSpec;
    reversal?: number | SizeSpec;
    lines?: number;
    /** Baseline: the base price; 0 or none takes the first close. */
    base?: number;
    /** The price a transform reads from each bar. Default 'close'. */
    source?: PriceSource;
    /** Extra series options, merged over the ones the chart type sets (e.g. `{ title: 'DEMO' }`). */
    series?: Record<string, unknown>;
    /**
     * Irregular types only. Default false: an ordinal definition, true times (the chart's axis labels the bricks). True:
     * the plain definition and times spread to be unique (`spreadTimes`), for a host that keeps a calendar axis.
     */
    calendarTime?: boolean;
}
export interface ChartTypeData {
    time: Time;
    [key: string]: unknown;
}
export interface ChartTypeInfo {
    /** Renko brick size used. */
    brick?: number;
    /** Point and figure box size used. */
    box?: number;
    /** Range bars range used. */
    range?: number;
    /** Kagi: the reversal (percent of the extreme, or a price amount when `reversalMode` is 'price'); point and figure: boxes. */
    reversal?: number;
    reversalMode?: 'percent' | 'price';
    /** Line break: lines used. */
    lines?: number;
    /**
     * Irregular types: rows whose time had to move off their source bar's time to stay unique. Always 0 on the default
     * ordinal axis (no time moves); counts the `spreadTimes` moves with `calendarTime: true`.
     */
    shifted?: number;
}
export interface AppliedChartType {
    /** Give to `chart.addSeries`. */
    definition: SeriesDefinition<any, any>;
    /** Give to `series.setData`. Transform rows also carry `sourceIndex` (index in the cleaned input) and `volume`. */
    data: ChartTypeData[];
    /** Give to `chart.addSeries` as its options. */
    options: Record<string, unknown>;
    info?: ChartTypeInfo;
}
/** Rows with a readable time, strictly ascending: unreadable dropped, older dropped, a repeated time keeps the last. */
export declare function cleanRows<T extends TransformRow>(rows: readonly T[]): T[];
/**
 * The series definition, data and options for chart type `id` over `rows`. Throws only for an id that is not in
 * `CHART_TYPES`; bad rows never throw.
 */
export declare function applyChartType(id: ChartTypeId, rows: readonly TransformRow[], options?: ChartTypeOptions): AppliedChartType;
