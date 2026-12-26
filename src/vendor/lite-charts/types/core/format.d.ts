/** U+2212 MINUS SIGN: as wide as "+" in tabular figures, and read as "minus" by screen readers. */
export declare const MINUS_SIGN = "\u2212";
/** Text with a leading hyphen-minus turned into the true minus; "-0.00" loses its sign. */
export declare function withMinus(text: string): string;
/** `value` with exactly `precision` decimals (0..10), no grouping, true minus. */
export declare function formatPrice(value: number, precision: number): string;
/** A percentage with sign: "+1.50%", "−2.00%", "0.00%". */
export declare function formatPercent(value: number, precision: number): string;
/** Decimals a minimum price move needs (0.01 -> 2, 0.25 -> 2, 5 -> 0). */
export declare function precisionOfMinMove(minMove: number): number;
export declare const MONTH_NAMES: readonly ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export declare const WEEKDAY_NAMES: readonly ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export type DateOrder = 'day-month' | 'month-day';
export interface TimeTextOptions {
    /** 12-hour clock ("9:15 AM"); default is the 24-hour clock ("09:15"). */
    hours12?: boolean;
    /** "29 Sep" (default) or "Sep 29". */
    dateOrder?: DateOrder;
}
export declare function formatClock(hour: number, minute: number, hours12?: boolean): string;
export declare function formatDayMonth(month: number, day: number, order?: DateOrder): string;
export declare const formatMonth: (month: number) => string;
/**
 * The crosshair's full time stamp. Intraday: weekday, date and clock; daily and weekly: weekday and date;
 * monthly: month and year; yearly: the year.
 */
export declare function formatStamp(f: {
    year: number;
    month: number;
    day: number;
    minute: number;
    weekday: number;
}, kind: 'intraday' | 'daily' | 'weekly' | 'monthly' | 'yearly', opts?: TimeTextOptions): string;
/**
 * A series' price format from what the caller gave: `minMove` alone sets the precision it needs (0.25 -> 2, 5 -> 0),
 * `precision` alone sets `minMove` to 10^-precision; both are kept as given. Bad numbers fall back to the defaults.
 */
export declare function resolvePriceFormat(given: {
    precision?: unknown;
    minMove?: unknown;
} | undefined): {
    precision: number;
    minMove: number;
};
