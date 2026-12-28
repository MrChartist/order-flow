import type { IndicatorPoint, IndicatorRow } from './shared.js';
/** ATR over finite columns; NaN during warm-up. Also used by supertrend. */
export declare function atrValues(highs: readonly number[], lows: readonly number[], closes: readonly number[], period: number): number[];
export declare function atr(rows: readonly IndicatorRow[], period?: number): IndicatorPoint[];
