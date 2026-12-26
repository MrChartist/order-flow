import type { IndicatorPoint, IndicatorRow, SourceOptions, StepCore } from './shared.js';
export declare class RsiCore implements StepCore {
    private readonly p;
    private n;
    private prev;
    private gain;
    private loss;
    private mN;
    private mPrev;
    private mGain;
    private mLoss;
    constructor(p: number);
    mark(): void;
    rollback(): void;
    private read;
    push(x: number): number;
}
export declare function rsi(rows: readonly IndicatorRow[], period?: number, options?: SourceOptions): IndicatorPoint[];
