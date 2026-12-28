export interface BusinessDay {
    year: number;
    /** 1-12. */
    month: number;
    day: number;
}
/** UNIX seconds, `YYYY-MM-DD`, or a business-day object. */
export type Time = number | string | BusinessDay;
export declare function isBusinessDayInput(time: Time): boolean;
/** Seconds for a time value. Throws a plain-words error for anything else. */
export declare function timeToSeconds(time: Time): number;
export declare function businessDayToSeconds(d: BusinessDay): number;
/** Bar granularity, inferred from the data; decides which calendar boundaries the time axis may label. */
export type TimeKind = 'intraday' | 'daily' | 'weekly' | 'monthly' | 'yearly';
/**
 * The bar granularity of a sorted run of times (seconds), from the median gap of up to the last 256 gaps.
 * The median ignores weekends and holidays (a 3-day gap among 1-day gaps) and the odd missing bar. `ordinal` (bricks:
 * times repeat and are unevenly spaced) reads the smallest positive gap instead, the closest thing to the source bars'
 * interval that the bricks still show.
 */
export declare function inferTimeKind(times: ArrayLike<number>, count: number, ordinal?: boolean): TimeKind;
/** A copy of a time value, so a stored row never shares an object with the caller. */
export declare function copyTime(time: Time): Time;
