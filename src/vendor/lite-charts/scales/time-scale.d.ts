export interface TimeScaleOptions {
    /** CSS px between bar centres at first show and after a reset. */
    barSpacing: number;
    /** Narrowest spacing for zooming; never stops a zoom-out before the whole series fits. */
    minBarSpacing: number;
    maxBarSpacing: number;
    /** Empty bars kept right of the last bar at first show and after a reset. */
    rightOffset: number;
}
export interface LogicalRange {
    from: number;
    to: number;
}
export declare class TimeScaleModel {
    options: TimeScaleOptions;
    width: number;
    /** Number of logical slots (distinct times). */
    count: number;
    barSpacing: number;
    rightOffset: number;
    constructor(options: TimeScaleOptions);
    last(): number;
    rightIndex(): number;
    indexToX(i: number): number;
    xToIndex(x: number): number;
    visibleLogicalRange(): LogicalRange | null;
    /** Inclusive bar indices that touch the plot, clipped to the data. Null when none. */
    visibleBars(): {
        from: number;
        to: number;
    } | null;
    setVisibleLogicalRange(r: LogicalRange): void;
    /** Zoom by `factor` (> 1 = closer) keeping the bar under `anchorX` in place. */
    zoom(anchorX: number, factor: number): void;
    /** Move the content by `dx` CSS px (positive = drag to the right = show older bars). */
    pan(dx: number): void;
    /** Show every bar (and the default right offset), within the spacing limits. */
    fitContent(): void;
    scrollToRealTime(): void;
    reset(): void;
    /** New bars were appended: keep a scrolled-back view still (a view at the live edge follows the new bar). */
    onAppend(added: number): void;
    /**
     * The narrowest spacing allowed: `minBarSpacing`, or less when that is what it takes to show the whole series in
     * the width (so `fitContent` and a full zoom-out always show every bar; the painters then draw a compressed form).
     */
    minSpacing(): number;
    /**
     * The series got shorter (`setData` with fewer rows). When the view was scrolled back past what is left, it would
     * show a couple of bars: return to the live edge instead. Returns true when the view was reset.
     */
    onShrink(prevCount: number): boolean;
    maxSpacing(): number;
    /** Keep the spacing in range and at least a couple of bars on screen. */
    clamp(): void;
}
