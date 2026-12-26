import { type IncrementalTransform } from './incremental.js';
import { type BrickRow, type PriceSource, type TransformRow } from './shared.js';
export interface LineBreakOptions {
    /** Lines that must be broken to reverse. Default 3; a whole number from 1 to 100. */
    lines?: number;
    /** Price a bar contributes. Default 'close'. */
    source?: PriceSource;
}
export interface LineBreakResult {
    rows: BrickRow[];
    /** The number of lines used. */
    lines: number;
}
export declare function lineBreak(rows: readonly TransformRow[], options?: LineBreakOptions): LineBreakResult;
/** Line break that takes bars one at a time (see `createRenko`); `size` is the number of lines. */
export declare function createLineBreak(rows: readonly TransformRow[], options?: LineBreakOptions): IncrementalTransform<BrickRow>;
