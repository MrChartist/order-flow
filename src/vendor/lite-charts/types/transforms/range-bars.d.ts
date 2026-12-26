import { type IncrementalTransform } from './incremental.js';
import { type BrickRow, type PriceSource, type SizeSpec, type TransformRow } from './shared.js';
export interface RangeBarsOptions {
    /** Range of every bar: a price amount, `{ atr: period }`, `{ percent }`. Default: about 60 ranges across the data. */
    range?: SizeSpec;
    /** Price a bar contributes. Default 'close'. */
    source?: PriceSource;
}
export interface RangeBarsResult {
    rows: BrickRow[];
    /** The range used. */
    range: number;
}
export declare function rangeBars(rows: readonly TransformRow[], options?: RangeBarsOptions): RangeBarsResult;
/** Range bars that take bars one at a time (see `createRenko`); the range is measured once on `rows` and then fixed. */
export declare function createRangeBars(rows: readonly TransformRow[], options?: RangeBarsOptions): IncrementalTransform<BrickRow>;
