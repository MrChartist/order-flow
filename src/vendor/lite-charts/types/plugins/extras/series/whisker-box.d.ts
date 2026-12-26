import type { Time } from '../../../core/time.js';
import type { RowBase, SeriesDefinition } from '../../../series/definition.js';
export interface WhiskerBoxData extends RowBase {
    time: Time;
    min: number;
    q1: number;
    median: number;
    q3: number;
    max: number;
}
export interface WhiskerBoxOptions {
    /** CSS colour. Default: the theme's line colour. */
    color?: string;
    /** Box fill opacity 0..1. Default 0.22. */
    fillOpacity: number;
}
/** Box width in whole device px for a bar spacing: 60% of it, odd, never under 3, never over 40. Pure. */
export declare function boxWidth(spacing: number): number;
export declare const WhiskerBoxSeries: SeriesDefinition<WhiskerBoxData, WhiskerBoxOptions>;
