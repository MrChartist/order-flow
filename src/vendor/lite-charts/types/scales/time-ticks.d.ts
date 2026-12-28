import type { TimeKind } from '../core/time.js';
import { type CalendarFields } from '../core/time-index.js';
import { type TimeTextOptions } from '../core/format.js';
/** 1 clock / day number, 2 session date, 3 month, 4 year. */
export type TickLevel = 1 | 2 | 3 | 4;
export interface TimeTick {
    /** Logical index of the bar the tick sits on. */
    index: number;
    /** Bar centre, CSS px from the plot's left edge (grid line). */
    x: number;
    /** Text centre: `x`, slid inward when the text would overhang an edge. */
    textX: number;
    text: string;
    level: TickLevel;
    width: number;
}
export interface TimeTickInput {
    cal: CalendarFields;
    /** Slots in the series. */
    count: number;
    /** First and last visible logical index (inclusive, clipped to the data). */
    from: number;
    to: number;
    /** Bar-centre x of logical index i (CSS px). */
    xOf: (i: number) => number;
    barSpacing: number;
    plotW: number;
    kind: TimeKind;
    measure: (text: string, weight: number) => number;
    text?: TimeTextOptions;
    /** Least clear space between two labels. Default 12. */
    minGapPx?: number;
    /** Extra room a rung needs beyond its own text before it is used. Default 26. */
    cadencePadPx?: number;
    /** Clear space between a label and the plot edge. Default 4. */
    edgePadPx?: number;
    /**
     * Optional: the slots that open a day / a month (`TimeIndex.dayStarts` / `monthStarts`). With them the planner
     * visits only those slots for the day, month and year cadences, so 100k bars in view cost a few thousand checks.
     */
    starts?: {
        day: Int32Array;
        dayCount: number;
        month: Int32Array;
        monthCount: number;
    };
    /** Ordinal (brick) axes: rewrite each label for the brick it sits on (`OrdinalAxis.tickText`). */
    tickText?: (level: TickLevel, text: string, date: {
        year: number;
        month: number;
        day: number;
    }, opts: TimeTextOptions) => string;
}
export declare const tickWeight: (level: TickLevel) => number;
export declare function planTimeTicks(input: TimeTickInput): TimeTick[];
