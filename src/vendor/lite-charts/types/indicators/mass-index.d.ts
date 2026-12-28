import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface MassIndexOptions {
    emaPeriod?: number;
    sumPeriod?: number;
}
export declare function massIndex(rows: readonly IndicatorRow[], options?: MassIndexOptions): IndicatorPoint[];
