export type PriceScaleMode = 'linear' | 'log' | 'percent';
export interface ScaleMargins {
    /** Share of the pane height left empty above the highest value, 0..1. */
    top: number;
    /** Share left empty below the lowest value, 0..1. */
    bottom: number;
}
export interface PriceScaleOptions {
    mode: PriceScaleMode;
    /** Fit the visible data on every repaint. Turned off by dragging the axis; double-click turns it back on. */
    autoScale: boolean;
    scaleMargins: ScaleMargins;
    /** Draw this scale's axis. Overlay scales (any id other than 'right') are never drawn. */
    visible: boolean;
}
export declare class PriceScaleModel {
    readonly id: string;
    options: PriceScaleOptions;
    /** Pixel height of the pane this scale spans. */
    height: number;
    /** Visible range in scale space (min at the bottom margin, max at the top margin). */
    min: number;
    max: number;
    /** Percent mode: the price that reads 0%. */
    base: number;
    constructor(id: string, options: PriceScaleOptions);
    isEmpty(): boolean;
    /** Price -> scale space. NaN when the price cannot be shown (log of a value <= 0, percent without a base). */
    toScale(price: number): number;
    fromScale(v: number): number;
    private innerTop;
    private innerHeight;
    /** y in CSS px from the top of the pane; NaN when the price cannot be shown. */
    priceToY(price: number): number;
    yToPrice(y: number): number;
    /** Fit [lo, hi] (prices). A flat range is opened symmetrically so a single value sits mid-pane. */
    fit(lo: number, hi: number): void;
    /** Stretch the range about its centre (factor > 1 shows more). Used by the axis drag. */
    scaleBy(factor: number): void;
    /** Move the range by `dy` CSS px (positive = content moves down). */
    shiftBy(dy: number): void;
    /** The prices at the top and bottom edges of the pane (margins included), for the tick planner. */
    edgePrices(): {
        lo: number;
        hi: number;
    };
}
