/** Plain-object and array deep equality (numbers by `Object.is`; functions and class instances by reference). */
export declare function deepEqual(a: unknown, b: unknown): boolean;
export type DataChange<R> = 
/** Nothing to do. */
{
    kind: 'same';
}
/** Same rows up to the old last bar: send these rows (the old last bar, then newer ones) to `update`. */
 | {
    kind: 'update';
    rows: readonly R[];
}
/** Anything else: `setData` with the new array. */
 | {
    kind: 'set';
};
/** A burst of appended bars larger than this is sent as one `setData`. */
export declare const MAX_TAIL_UPDATES = 64;
/**
 * Compare the previous and next rows of one series. A new array with the same rows is `same`; the last bar changed
 * and/or a few bars appended is `update`; a change anywhere earlier, a shorter array or a long append is `set`.
 */
export declare function diffData<R extends {
    time: unknown;
}>(prev: readonly R[] | undefined, next: readonly R[] | undefined): DataChange<R>;
export interface KeyedSeries {
    key: string;
    type: unknown;
}
export interface SeriesPlan {
    /** Keys to add, in the order given. */
    add: string[];
    /** Keys to remove. */
    remove: string[];
    /** Keys that stay (same key and type). */
    keep: string[];
}
/** Which series to add, remove or keep, by key; a changed type is a remove plus an add. */
export declare function planSeries(prev: readonly KeyedSeries[], next: readonly KeyedSeries[]): SeriesPlan;
/** The key of series `index`: its `id` when given, else its position. */
export declare function seriesKey(id: string | undefined, index: number): string;
