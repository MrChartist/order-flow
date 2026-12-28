import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface ConnorsRsiOptions extends SourceOptions {
    rsiPeriod?: number;
    streakPeriod?: number;
    rankPeriod?: number;
}
export declare function connorsRsi(rows: readonly IndicatorRow[], options?: ConnorsRsiOptions): IndicatorPoint[];
