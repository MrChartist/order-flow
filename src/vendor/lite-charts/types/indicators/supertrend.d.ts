import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface SupertrendOptions {
    period?: number;
    multiplier?: number;
}
export interface SupertrendResult {
    line: IndicatorPoint[];
    up: IndicatorPoint[];
    down: IndicatorPoint[];
    direction: (1 | -1)[];
}
export declare function supertrend(rows: readonly IndicatorRow[], options?: SupertrendOptions): SupertrendResult;
