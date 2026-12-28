import { type IncrementalTransform } from './incremental.js';
import { type BrickRow, type PriceSource, type SizeSpec, type TransformRow } from './shared.js';
export interface RenkoOptions {
    /** Brick size: a price amount, `{ atr: period }`, `{ percent }`. Default: ATR(14) at the last completed bar. */
    brick?: SizeSpec;
    /** Price a bar contributes. Default 'close'. */
    source?: PriceSource;
}
export interface RenkoResult {
    rows: BrickRow[];
    /** The brick size used. */
    brick: number;
}
/** Renko bricks of `rows` (ascending times). Never throws; a brick larger than every move gives no rows. */
export declare function renko(rows: readonly TransformRow[], options?: RenkoOptions): RenkoResult;
/**
 * Renko that takes bars one at a time. The brick size is measured once on `rows` (the history) and then fixed, so a
 * live tick never re-bricks the past. `update(bar)` feeds a new bar or replaces the last one and returns what changed
 * at the end; the result always equals `renko(allBarsSoFar, { brick: size })`.
 */
export declare function createRenko(rows: readonly TransformRow[], options?: RenkoOptions): IncrementalTransform<BrickRow>;
