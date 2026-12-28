import type { Time } from '../core/time.js';
import type { RowBase, SeriesDefinition } from './definition.js';
import { type LineStyle } from './line.js';
export interface StepLineData extends RowBase {
    time: Time;
    value: number;
}
export interface StepLineOptions {
    /** Defaults to the theme's line colour. */
    color?: string;
    /** CSS px. */
    lineWidth: number;
    lineStyle: LineStyle;
    /** Where the jump happens: 'after' holds each value until the next bar (default), 'before' jumps at the previous bar, 'middle' halfway. */
    stepAt: 'after' | 'before' | 'middle';
    crosshairMarkerVisible: boolean;
}
export declare const StepLineSeries: SeriesDefinition<StepLineData, StepLineOptions>;
