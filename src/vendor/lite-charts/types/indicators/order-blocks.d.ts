import type { Time } from '../core/time.js';
import type { IndicatorPoint, IndicatorRow } from './shared.js';
export interface OrderBlocksOptions {
    /** Bars each side that make a swing high or low. Default 5. */
    swing?: number;
    /** How far the move must go, in average true ranges. Default 1; 0 takes every break. */
    strength?: number;
    /** Newest standing blocks a side that `bull` and `bear` read. Default 3. */
    count?: number;
    /** The zone is the candle's body instead of its whole range. Default false. */
    body?: boolean;
    /** A wick beyond the far edge breaks a block (default false: a close). */
    wickBreak?: boolean;
}
export interface OrderBlock {
    side: 'bull' | 'bear';
    top: number;
    bottom: number;
    /** The candle the block is made of: its row and time. */
    index: number;
    time: Time;
    /** The row whose close broke structure; the block exists from there on. */
    confirmed: number;
    state: 'fresh' | 'tested' | 'broken';
    /** The row that broke the block, or null while it stands. */
    end: number | null;
}
export interface OrderBlocksResult {
    bull: IndicatorPoint[];
    bear: IndicatorPoint[];
    blocks: OrderBlock[];
}
export declare function orderBlocks(rows: readonly IndicatorRow[], options?: OrderBlocksOptions): OrderBlocksResult;
/** The blocks worth drawing: the newest `count` still standing a side and, with `broken`, the newest `count` broken ones. */
export declare function visibleOrderBlocks(blocks: readonly OrderBlock[], count?: number, broken?: boolean): OrderBlock[];
