import type { ChartPrimitive } from './primitive.js';
export type PriceLineStyle = 'solid' | 'dashed' | 'dotted';
export interface PriceLineOptions {
    price: number;
    /** CSS colour. Defaults to the theme's line colour. */
    color?: string;
    /** CSS px. Default 1. */
    lineWidth: number;
    /** Default 'dashed'. */
    lineStyle: PriceLineStyle;
    /** Text drawn on the plot at the right end of the line. Default none. */
    title: string;
    /** Tag with the price on the price axis. Default true. */
    axisLabelVisible: boolean;
}
/** The part of a series a price line needs. */
export interface PrimitiveOwner {
    attachPrimitive(primitive: ChartPrimitive): void;
    detachPrimitive(primitive: ChartPrimitive): void;
}
export interface PriceLineHandle {
    applyOptions(options: Partial<PriceLineOptions>): void;
    options(): Readonly<PriceLineOptions>;
    remove(): void;
}
/** Merge `patch` into `base`, validating every field it touches. Throws a TypeError naming the bad field. */
export declare function mergePriceLineOptions(base: PriceLineOptions, patch: Partial<PriceLineOptions>): PriceLineOptions;
/** Dash pattern in device px for a stroke `w` device px wide. */
export declare function dashPattern(style: PriceLineStyle, w: number): number[];
export declare function createPriceLine(series: PrimitiveOwner, options: Partial<PriceLineOptions> & {
    price: number;
}): PriceLineHandle;
