/**
 * Monotonic-deque sliding extreme. Per bar, the index of the extreme inside the trailing `span` bars (the LAST one on
 * ties), or -1 until the span has filled.
 */
export declare function slidingExtremeIndex(values: readonly number[], span: number, mode: 'max' | 'min'): number[];
/**
 * Rolling mean and population standard deviation (sliding Welford update). A flat window is exactly 0: whenever the
 * running M2 collapses against its recent peak (or every `period` bars) it is recomputed two-pass, so no cancellation
 * residue survives a volatility spike leaving the window. NaN until the window has filled.
 */
export declare function rollingMeanStd(values: readonly number[], period: number): {
    mean: number[];
    std: number[];
};
