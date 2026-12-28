import type { Time } from '../core/time.js';
import type { RowBase, SeriesDefinition } from './definition.js';
export interface LineData extends RowBase {
    time: Time;
    value: number;
}
export type LineStyle = 'solid' | 'dashed' | 'dotted';
export interface LineOptions {
    /** Defaults to the theme's line colour. */
    color?: string;
    /** CSS px. */
    lineWidth: number;
    lineStyle: LineStyle;
    /** 'simple' joins points directly; 'step' holds each value until the next bar. */
    lineType: 'simple' | 'step';
    /** Dot at the hovered value while the crosshair is on. */
    crosshairMarkerVisible: boolean;
}
export declare function applyLineStyle(ctx: CanvasRenderingContext2D, style: LineStyle, widthDev: number): void;
export declare const LineSeries: SeriesDefinition<LineData, LineOptions>;
