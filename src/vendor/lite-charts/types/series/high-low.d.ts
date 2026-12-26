import type { Time } from '../core/time.js';
import type { RowBase, SeriesDefinition } from './definition.js';
export interface HighLowData extends RowBase {
    time: Time;
    high: number;
    low: number;
    /** Optional, for the direction colour. */
    open?: number;
    close?: number;
}
export interface HighLowOptions {
    /** Defaults follow the theme's up and down colours. */
    upColor?: string;
    downColor?: string;
}
export declare const HighLowSeries: SeriesDefinition<HighLowData, HighLowOptions>;
