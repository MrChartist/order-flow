import { type TimeKind } from './time.js';
/** Calendar fields of every slot, in the display zone. Views stay valid until the next `rebuild`/`append`. */
export interface CalendarFields {
    ok: Uint8Array;
    year: Int32Array;
    month: Uint8Array;
    day: Uint8Array;
    /** Whole days since 1970-01-01 in the display zone. */
    dayNum: Int32Array;
    /** Minutes past local midnight. */
    minute: Int16Array;
}
export declare class TimeIndex {
    /** Distinct times in seconds, ascending; valid in [0, count). */
    times: Float64Array;
    count: number;
    cal: CalendarFields;
    kind: TimeKind;
    /**
     * Slots that open a new calendar day / month in the display zone (slot 0 included), ascending. Every day, week,
     * month and year boundary is one of them, so the time-axis planner can skip the bars between them when tens of
     * thousands are in view.
     */
    dayStarts: Int32Array;
    dayStartCount: number;
    monthStarts: Int32Array;
    monthStartCount: number;
    /** True when the data are business days (dates): the calendar is then read on UTC. */
    businessDays: boolean;
    /** Rows by order, times may repeat (see the file header). */
    ordinal: boolean;
    /** Smallest positive gap between neighbouring slots (ordinal mode). */
    minGap: number;
    private zone;
    /** Set the display zone; returns true when it changed (the calendar is re-read). */
    setZone(tz: string): boolean;
    displayZone(): string;
    /**
     * Replace the union with the merge of these sorted lists (each strictly ascending). Ordinal: the first list's times
     * as they are, one slot per row (non-decreasing, repeats kept).
     */
    rebuild(lists: readonly {
        times: ArrayLike<number>;
        count: number;
    }[], businessDays: boolean, ordinal?: boolean): void;
    private gap;
    /** Add a time after the last one (ordinal: at or after it). O(1) amortised. */
    append(t: number): number;
    /** Keep the first `n` slots (ordinal rows removed from the end). O(removed). */
    truncate(n: number): void;
    /** Index of exact time `t` (the first slot holding it), or -1. */
    indexOf(t: number): number;
    /** First index whose time is >= t (`upper`: > t); count when none. */
    lowerBound(t: number, upper?: boolean): number;
    /** Width of the virtual-time span the bricks of one time share (ordinal), else `step`. */
    span(step: () => number): number;
    /** Virtual time of slot k (its time in calendar mode). */
    private vt;
    /**
     * Time (seconds) at a fractional logical index: interpolated between slots, extrapolated by `step` per slot past
     * either end (`step` is asked only then). Ordinal slots use their virtual times (file header). Null with no data or a non-finite index.
     */
    timeOf(l: number, step: () => number): number | null;
    /** Inverse of `timeOf`: an exact time gives the first slot holding it. Null with no data or a non-finite time. */
    logicalOf(t: number, step: () => number): number | null;
    private ensure;
    private pushStart;
    private readCalendar;
}
/** First position in `list[0, count)` whose value is >= v. */
export declare function lowerBoundInt(list: Int32Array, count: number, v: number): number;
/**
 * The slot of every time of one series in the union, by a merge walk (both ascending). Returns -1 for a time that
 * is missing from the union (never, when the union was built from this series).
 */
export declare function mapToUnion(index: TimeIndex, times: ArrayLike<number>, count: number, out: Int32Array): void;
