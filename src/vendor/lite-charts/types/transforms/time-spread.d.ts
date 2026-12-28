import type { Time } from '../core/time.js';
/** Seconds of a time value (UNIX seconds, 'YYYY-MM-DD' or { year, month, day }); NaN when it cannot be read. */
export declare function timeNum(t: unknown): number;
/**
 * Copy of `rows` with strictly ascending times (see the file header). `previous` is the time the first row must come
 * after (the last row already on a chart when appending). Rows whose time cannot be read are dropped.
 */
export declare function spreadTimes<T extends {
    time: Time;
}>(rows: readonly T[], previous?: Time): T[];
