/** A CSS length in whole device pixels, never under one. */
export declare function deviceWidth(cssWidth: number, ratio: number): number;
/**
 * The device coordinate where a stroke `width` device px wide must be centred to cover whole pixels: a pixel centre
 * (x.5) for an odd width, a pixel edge for an even one.
 */
export declare function crispCoord(cssValue: number, width: number, ratio: number): number;
/** The hairline a screen asks for: one CSS pixel where the ratio is whole, else the whole part of it. */
export declare function hairline(ratio: number): number;
/** Below this spacing (device px) candles are drawn as aggregated one-pixel columns. */
export declare const COLUMN_MODE_BELOW = 3;
export interface CandleLayout {
    mode: 'bars' | 'columns';
    /** Body width, whole device px, same parity as the wick so the wick sits on the exact centre. */
    body: number;
    /** Wick thickness, whole device px. */
    wick: number;
}
/** Body and wick widths for a bar spacing in device px. */
export declare function candleLayout(spacingDev: number, ratio: number): CandleLayout;
/** [top, height) in whole device px for device y values a and b (any order); height at least 1. */
export declare function snapSpan(aDev: number, bDev: number): {
    top: number;
    h: number;
};
