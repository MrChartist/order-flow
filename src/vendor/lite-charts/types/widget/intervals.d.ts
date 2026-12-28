import { type Span } from '../core/span.js';
/** Canonical text of an interval ('1d' and '1D' are a day, '60' is an hour, '1M' is a month); null when unreadable. */
export declare function normalizeInterval(text: string): string | null;
/** Seconds of an interval (a month is 30.44 days); NaN when unreadable. */
export declare function intervalSeconds(text: string): number;
/** The interval typed as digits: minutes ('5' is 5m, '60' is 1h, '240' is 4h, '1440' is 1D). */
export declare function intervalFromDigits(digits: string): string | null;
/** Sort intervals by length. */
export declare function sortIntervals(list: readonly string[]): string[];
/** The interval of `available` closest to `wanted` in length (log scale). */
export declare function nearestInterval(wanted: string, available: readonly string[]): string | null;
/** Calendar seconds a span covers (approximate for months; trading days count as calendar days). */
export declare function spanSeconds(span: Span, lastSec: number): number;
/** The usual interval for a range key: about 150 to 1500 bars, at the finest interval that stays under the cap. */
export declare const SPAN_TARGET: Readonly<Record<string, string>>;
/**
 * The interval of `available` that suits range key `key`: the preferred one when offered, else the nearest. Returns
 * null for an unknown key.
 */
export declare function intervalForSpan(key: string, available: readonly string[]): string | null;
/** Bars to ask a feed for so that range key `key` is filled at `interval` (plus a margin for indicator warm-up). */
export declare function barsForSpan(key: string, interval: string, lastSec: number): number;
/** Human words for an interval in a menu: '15 minutes', '4 hours', '1 day'. */
export declare function intervalWords(text: string, words: {
    minutes: string;
    hours: string;
    days: string;
    weeks: string;
    months: string;
}): string;
/** Live provider intervals ('1d') to widget text ('1D') and back. */
export declare const toLiveInterval: (i: string) => string;
export declare const fromLiveInterval: (i: string) => string;
