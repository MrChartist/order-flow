import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface SarOptions {
    step?: number;
    max?: number;
}
export interface SarResult {
    line: IndicatorPoint[];
    up: IndicatorPoint[];
    down: IndicatorPoint[];
    direction: (1 | -1)[];
}
export declare function parabolicSar(rows: readonly IndicatorRow[], options?: SarOptions): SarResult;
