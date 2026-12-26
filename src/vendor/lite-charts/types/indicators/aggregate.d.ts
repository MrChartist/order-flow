import type { Time } from '../core/time.js';
import type { Bucket } from './time-util.js';
import type { IndicatorRow } from './shared.js';
export type AggregateBy = {
    every: number;
} | Bucket;
export interface AggregatedBar {
    time: Time;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}
export declare function aggregate(rows: readonly IndicatorRow[], by: AggregateBy, zone?: string): AggregatedBar[];
