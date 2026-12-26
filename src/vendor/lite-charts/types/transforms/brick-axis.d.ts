import type { TimeTextOptions } from '../core/format.js';
import type { OrdinalAxis, SeriesDefinition } from '../series/definition.js';
import type { TransformDelta } from './incremental.js';
/** The first days of a month that still count as opening it (room for a weekend or holiday start). */
export declare const BRICK_MONTH_OPEN_DAYS = 7;
/**
 * Label text on a brick axis. `level`: 1 clock time or day number, 2 session date, 3 month, 4 year; `text` is what a
 * calendar axis prints for that boundary; `date` the brick's date in the chart's zone.
 */
export declare function brickTickText(level: 1 | 2 | 3 | 4, text: string, date: {
    year: number;
    month: number;
    day: number;
}, opts?: TimeTextOptions): string;
/** The ordinal axis the brick types use. */
export declare const BRICK_AXIS: OrdinalAxis;
/**
 * The same series definition with an ordinal (brick) time axis: a chart holding a series of it places rows by row
 * order and labels the axis with `brickTickText`. One object per definition (cached), so `===` comparisons hold.
 * `applyChartType` uses it for the brick types; use it yourself when you feed `renko()` rows to `addSeries`.
 */
export declare function ordinalSeries<D extends SeriesDefinition<any, any>>(definition: D): D;
/** What `applyDelta` needs of a series (a `SeriesApi`). */
export interface DeltaTarget {
    update(row: never, options?: {
        append?: boolean;
    }): void;
    pop(count?: number): void;
}
/**
 * Apply one `update` of an incremental transform (`createRenko`, `createLineBreak`, `createRangeBars`) to a series on
 * an ordinal axis: the rows it rolled back are popped, the new ones appended. O(changed rows). `map` turns a brick
 * into that series' row, e.g. `b => ({ time: b.time, value: b.volume })` for a volume histogram fed the same deltas.
 */
export declare function applyDelta<Out extends {
    time: unknown;
}>(series: DeltaTarget, delta: TransformDelta<Out>, map?: (row: Out) => object): void;
