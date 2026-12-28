import { type Time } from '../core/time.js';
import type { TimeIndex } from '../core/time-index.js';
import type { ChartPrimitive } from '../plugins/primitive.js';
import type { RowBase, SeriesCommonOptions, SeriesDefinition } from './definition.js';
/** `pos` of a row that is not on the axis (ordinal mode: it does not line up with the brick rows). */
export declare const OFF = 2147483647;
export type UpdateKind = 'replace' | 'append' | 'insert';
export declare class SeriesModel<R extends RowBase = RowBase, O extends object = object> {
    readonly def: SeriesDefinition<R, O>;
    options: O & SeriesCommonOptions;
    rows: (R | null)[];
    times: Float64Array<ArrayBuffer>;
    count: number;
    /** Slot on the time axis of each row. */
    pos: Int32Array<ArrayBuffer>;
    /** `def.value(row)` of each row (NaN for whitespace): the typed fast path for dense drawing (scope.values). */
    vals: Float64Array<ArrayBuffer>;
    /** `def.low(row, options)` / `def.high(row, options)` of each row (NaN for whitespace), for dense drawing. */
    lows: Float64Array<ArrayBuffer>;
    highs: Float64Array<ArrayBuffer>;
    private fillRow;
    /** null while empty; else whether the times were given as business days. */
    businessDays: boolean | null;
    primitives: ChartPrimitive[];
    /** The pane the series draws in (0 = top). */
    paneIndex: number;
    constructor(def: SeriesDefinition<R, O>, options: O & SeriesCommonOptions);
    private extLo;
    private extHi;
    private extOk;
    private vMin;
    private vMax;
    private vOk;
    /** Block minima / maxima of `vals` (NaN for a block holding a gap), all valid on return. */
    valueBlocks(): {
        size: number;
        min: Float64Array;
        max: Float64Array;
    };
    /** Forget cached extremes (options changed: a histogram's base, say). */
    invalidateExtents(): void;
    /** Lowest low and highest high of rows a..b into out[0], out[1] (+Infinity / -Infinity when none). */
    extents(a: number, b: number, out: Float64Array): void;
    /** Bumped on every data change (setData, update). */
    version: number;
    private dataCache;
    /** The non-whitespace rows, as one array cached until the next change (O(n) once per change, then O(1)). */
    data(): readonly R[];
    /**
     * Replace every row. Throws on unsorted or duplicate times, naming the row. `kind` is the kind of time the chart's
     * other series use (true = business days), checked BEFORE anything changes, so a rejected call leaves the series as
     * it was. `dup` (an ordinal chart): repeated times are allowed; `axis`: row i must have the time of slot i while the
     * axis has one (every series of an ordinal chart but the one that makes the axis).
     */
    setData(input: readonly (Record<string, unknown> & {
        time: Time;
    })[], kind?: boolean | null, dup?: boolean, axis?: TimeIndex | null): void;
    /**
     * Replace the last row (same time) or add one after it. 'insert' means the time is new to the shared axis but
     * not after its last slot: the caller must rebuild the axis. Throws for a time before the last row. `append` with
     * `dup` (an ordinal chart) adds a row with the same time as the last one; `axis` as in `setData` (checked first).
     */
    update(row: Record<string, unknown> & {
        time: Time;
    }, kind?: boolean | null, append?: boolean, dup?: boolean, axis?: TimeIndex | null): {
        kind: UpdateKind;
        t: number;
    };
    /** Remove the last `n` rows. */
    pop(n: number): void;
    remap(index: TimeIndex): void;
    /** Inclusive row range whose slots fall in [fromSlot, toSlot]; null when none. */
    rowRange(fromSlot: number, toSlot: number): {
        from: number;
        to: number;
    } | null;
    /** Row index at slot exactly, or -1. */
    rowAtSlot(slot: number): number;
    private lowerBound;
    /** The last non-whitespace row (`skip` = 1: the one before it), or null. */
    lastRow(skip?: number): R | null;
}
