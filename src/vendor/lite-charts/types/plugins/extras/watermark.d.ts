import type { ChartApi } from '../../api.js';
import type { Removable } from './common.js';
export type WatermarkPosition = 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export interface WatermarkOptions {
    /** The big line. */
    text: string;
    /** Smaller lines under it (a name and a timeframe, say). */
    lines?: readonly string[];
    /** Default 'center'. */
    position: WatermarkPosition;
    /** 0..1 of the text colour over the background. Default 0.08. */
    opacity: number;
    /** CSS px of the big line; shrinks to fit the pane. Default 56. */
    fontSize: number;
    /** CSS colour. Default the theme's text colour. */
    color?: string;
}
export interface WatermarkHandle extends Removable {
    applyOptions(options: Partial<WatermarkOptions>): void;
    options(): Readonly<WatermarkOptions>;
}
/**
 * Where a block of `w` x `h` sits in a pane of `pane` (CSS px, relative to the pane's top-left): returns its top-left.
 * Pure.
 */
export declare function placeBlock(position: WatermarkPosition, w: number, h: number, pane: {
    width: number;
    height: number;
}): {
    x: number;
    y: number;
};
/** The font size that makes text `measured` px wide (at `size`) fit `max` px, never above `size`, never below 10. */
export declare function fitFontSize(size: number, measured: number, max: number): number;
export declare function createWatermark(chart: ChartApi, options: Partial<WatermarkOptions> & {
    text: string;
}): WatermarkHandle;
export interface ImageWatermarkOptions {
    /** A URL (loaded with `crossOrigin = 'anonymous'`, so a screenshot stays exportable) or a ready image / canvas / bitmap. */
    image: string | CanvasImageSource;
    position: WatermarkPosition;
    opacity: number;
    /** CSS px width the image is drawn at (height follows its ratio). Default 120. */
    width: number;
}
export interface ImageWatermarkHandle extends Removable {
    applyOptions(options: Partial<ImageWatermarkOptions>): void;
}
export declare function createImageWatermark(chart: ChartApi, options: Partial<ImageWatermarkOptions> & {
    image: string | CanvasImageSource;
}): ImageWatermarkHandle;
