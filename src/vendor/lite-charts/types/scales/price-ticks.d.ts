export type PriceTickMode = 'linear' | 'log' | 'percent';
export interface PriceTickInput {
    pMin: number;
    pMax: number;
    /** Pixel height the range spans. */
    priceH: number;
    mode: PriceTickMode;
    /** Least vertical distance between two ticks, CSS px. */
    minGapPx: number;
    /** Percent mode: the price that reads 0%. */
    anchor?: number;
    /** Linear mode: smallest allowed step (the minimum price move). */
    minStep?: number;
}
export interface PriceTick {
    price: number;
    /** Percent mode: the tick's change from the anchor, in percent. */
    pct?: number;
}
/** The 1-2-5 x 10^n step at or above `range / target`. */
export declare function niceStep(range: number, target: number): number;
/** The next coarser step on the 1-2-5 ladder. */
export declare function nextNiceStep(step: number): number;
/** Decimals a 1-2-5 step needs so no two ticks print alike (0..10). */
export declare function stepDecimals(step: number): number;
/** Ticks for the price axis, ascending. Empty for a range that cannot be drawn. */
export declare function priceTicks(input: PriceTickInput): PriceTick[];
