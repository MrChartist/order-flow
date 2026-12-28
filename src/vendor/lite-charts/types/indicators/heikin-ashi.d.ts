import type { Time } from '../core/time.js';
import type { IndicatorRow } from './shared.js';
export interface HeikinAshiBar {
    time: Time;
    open?: number;
    high?: number;
    low?: number;
    close?: number;
}
export declare function heikinAshi(rows: readonly IndicatorRow[]): HeikinAshiBar[];
