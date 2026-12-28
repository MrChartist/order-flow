import type { Time } from '../core/time.js';
/** Seconds of a time, or NaN when it cannot be read (never throws). */
export declare function safeSeconds(time: Time): number;
/** Whole days since 1970-01-01 of the calendar day this bar falls on. */
export declare function dayNumber(time: Time, seconds: number, zone: string): number;
export type Bucket = 'day' | 'week' | 'month';
/** A number that is equal for two bars exactly when they are in the same bucket. */
export declare function bucketKey(bucket: Bucket, day: number): number;
/** The zone if this runtime knows it, else 'UTC' (a bad zone name must not throw). */
export declare function safeZone(zone: string): string;
