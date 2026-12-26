import type { IndicatorPoint, IndicatorRow, SourceOptions, StepCore } from './shared.js';
/** Ring buffer plus running sum; one bar in, one bar out, O(1) (the re-sum is once per `period` bars). */
export declare class SmaCore implements StepCore {
    private readonly p;
    private readonly buf;
    private n;
    private sum;
    private mSlot;
    private mOld;
    private mSum;
    private mN;
    constructor(p: number);
    mark(): void;
    rollback(): void;
    push(x: number): number;
}
export declare function sma(rows: readonly IndicatorRow[], period?: number, options?: SourceOptions): IndicatorPoint[];
