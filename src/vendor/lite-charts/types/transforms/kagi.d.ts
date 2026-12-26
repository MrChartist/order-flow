import { type BrickRow, type PriceSource, type SizeSpec, type TransformRow } from './shared.js';
export interface KagiRow extends BrickRow {
    /** Thick (yang) line at the start of the segment. */
    startYang: boolean;
    /** Thick line at the end of the segment. */
    endYang: boolean;
    /** Price where the thickness changes inside this segment, or null. */
    flipAt: number | null;
}
export interface KagiOptions {
    /**
     * Reversal: a price amount, `{ atr: period, multiplier? }`, or `{ percent }` of the extreme (the segment's end).
     * Default `{ percent: 4 }`.
     */
    reversal?: SizeSpec;
    /** Price a bar contributes. Default 'close'. */
    source?: PriceSource;
}
export interface KagiResult {
    rows: KagiRow[];
    /** The reversal used: a percentage of the extreme when `mode` is 'percent', else a price amount. */
    reversal: number;
    mode: 'percent' | 'price';
}
export declare function kagi(rows: readonly TransformRow[], options?: KagiOptions): KagiResult;
