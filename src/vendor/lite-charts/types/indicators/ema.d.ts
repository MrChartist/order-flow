import type { IndicatorPoint, IndicatorRow, SourceOptions, StepCore } from './shared.js';
export declare class EmaCore implements StepCore {
    private readonly p;
    private readonly k;
    private n;
    private sum;
    private ema;
    private mN;
    private mSum;
    private mEma;
    constructor(p: number);
    mark(): void;
    rollback(): void;
    push(x: number): number;
}
export declare function ema(rows: readonly IndicatorRow[], period?: number, options?: SourceOptions): IndicatorPoint[];
