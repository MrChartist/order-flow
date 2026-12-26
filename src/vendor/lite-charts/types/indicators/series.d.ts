export declare const nanArray: (n: number) => number[];
/** Integer length >= 1; a value that is not a finite number takes `fallback` (for the studies that read raw columns). */
export declare function len(v: number | undefined, fallback: number): number;
/** The carry-forward clean-up of a computed series: last finite value carried on, a leading gap takes the first finite one (0 if none). */
export declare function carry(values: ArrayLike<number>): number[];
/** Simple mean over finite input (running sum, exact re-sum once per window). */
export declare function smaCore(x: ArrayLike<number>, p: number): number[];
/** EMA seeded with the mean of the first `p` values. */
export declare function emaCore(x: ArrayLike<number>, p: number): number[];
/** Wilder RSI of a finite series (first value on bar `p`). */
export declare function rsiCore(x: ArrayLike<number>, p: number): number[];
export declare const emaOf: (values: ArrayLike<number>, p: number) => number[];
export declare const smaOf: (values: ArrayLike<number>, p: number) => number[];
export declare const wmaOf: (values: ArrayLike<number>, p: number) => number[];
/** Simple mean where a window holding a no-value gives no value (running sum, exact re-sum once per window). */
export declare function meanStrict(values: ArrayLike<number>, period: number): number[];
export declare function smaN(x: ArrayLike<number>, length: number): number[];
/** Recursive average with a mean seed; a non-finite input starts it again. `step(prev, value)` is the update. */
export declare function recursiveN(x: ArrayLike<number>, length: number, step: (prev: number, value: number) => number): number[];
export declare function emaN(x: ArrayLike<number>, length: number): number[];
export declare const rmaN: (x: ArrayLike<number>, length: number) => number[];
/** Linearly weighted mean, newest weight `length`, oldest 1. */
export declare function wmaN(x: ArrayLike<number>, length: number): number[];
/** Population standard deviation over each window. */
export declare function stdevN(x: ArrayLike<number>, length: number): number[];
export declare const highestN: (x: ArrayLike<number>, length: number) => number[];
export declare const lowestN: (x: ArrayLike<number>, length: number) => number[];
/** Weights 1, 2, 2, 1 over the last four bars (oldest first). */
export declare function swmaN(x: ArrayLike<number>): number[];
/** x[i] - x[i - length]. */
export declare function changeN(x: ArrayLike<number>, length: number): number[];
export type MaType = 'sma' | 'ema' | 'rma' | 'wma' | 'vwma' | 'hma';
export declare const MA_TYPES: MaType[];
/** Hull average: WMA(2 * WMA(floor(n / 2)) - WMA(n), round(sqrt(n))). */
export declare function hmaN(x: ArrayLike<number>, length: number): number[];
/** Volume-weighted mean: sum(x * volume) / sum(volume); a zero volume sum gives no value. */
export declare function vwmaN(src: ArrayLike<number>, vol: ArrayLike<number>, length: number): number[];
/** A moving average by name (unknown names are SMA); `vwma` reads `vol`. */
export declare function maN(type: string, x: ArrayLike<number>, length: number, vol: ArrayLike<number>): number[];
