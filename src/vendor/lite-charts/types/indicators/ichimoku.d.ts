import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface IchimokuOptions {
    tenkan?: number;
    kijun?: number;
    senkouB?: number;
}
export interface IchimokuResult {
    tenkan: IndicatorPoint[];
    kijun: IndicatorPoint[];
    senkouA: IndicatorPoint[];
    senkouB: IndicatorPoint[];
    chikou: IndicatorPoint[];
}
export declare function ichimoku(rows: readonly IndicatorRow[], options?: IchimokuOptions): IchimokuResult;
export interface IchimokuFutureSlot {
    /** 1 is the slot right after the last bar. */
    barsAhead: number;
    senkouA?: number;
    senkouB?: number;
}
/** The part of the cloud past the last bar: `kijun - 1` slots, slot j shows the value computed on bar `n - (kijun - 1) + j`. */
export declare function ichimokuFuture(rows: readonly IndicatorRow[], options?: IchimokuOptions): IchimokuFutureSlot[];
