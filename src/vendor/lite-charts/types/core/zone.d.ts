/** True when `tz` is a zone this runtime's Intl understands ('UTC' always is). */
export declare function isValidTimeZone(tz: string): boolean;
/** The zone of the machine running the code. Read on call, never at import (SSR-safe). */
export declare function localTimeZone(): string;
/**
 * UTC offset of zone `tz` at instant `epochMs`, in ms (Kolkata +19800000; New York -14400000 in summer,
 * -18000000 in winter). Resolved to the whole UTC minute, so a change on a half hour (America/St_Johns,
 * Australia/Lord_Howe) is exact. Honesty note: a change undone within one week (A -> B -> A between two samples)
 * would be missed.
 */
export declare function zoneOffsetMs(tz: string, epochMs: number): number;
/** Whole days since 1970-01-01 in zone `tz`. */
export declare function zoneDayNumber(tz: string, epochMs: number): number;
/** Minutes past local midnight in zone `tz`, 0..1439. */
export declare function zoneMinuteOfDay(tz: string, epochMs: number): number;
/** Days since 1970-01-01 of a civil date (Hinnant's days_from_civil). */
export declare function daysFromCivil(year: number, month: number, day: number): number;
/** The civil date of a day number, packed as yyyymmdd (Hinnant's civil_from_days). No allocation. */
export declare function civilKeyFromDays(dayNum: number): number;
/** 0 = Sunday ... 6 = Saturday of a day number (1970-01-01 was a Thursday). */
export declare function weekdayOfDay(dayNum: number): number;
/** Monday-based week id of a day number. */
export declare function weekKeyOfDay(dayNum: number): number;
