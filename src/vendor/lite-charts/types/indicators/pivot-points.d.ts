import type { LevelOptions } from './levels.js';
import type { IndicatorPoint, IndicatorRow } from './shared.js';
export type PivotKind = 'classic' | 'fibonacci' | 'woodie' | 'camarilla';
export declare const PIVOT_KINDS: PivotKind[];
export interface PivotPointsOptions extends LevelOptions {
    kind?: PivotKind;
}
export type PivotLevelKey = 'pp' | 'r1' | 'r2' | 'r3' | 'r4' | 's1' | 's2' | 's3' | 's4';
export type PivotPointsResult = Record<PivotLevelKey, IndicatorPoint[]>;
export declare function pivotPoints(rows: readonly IndicatorRow[], options?: PivotPointsOptions): PivotPointsResult;
