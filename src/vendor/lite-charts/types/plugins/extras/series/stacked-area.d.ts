import type { Time } from '../../../core/time.js';
import type { RowBase, SeriesDefinition } from '../../../series/definition.js';
export interface StackedAreaData extends RowBase {
    time: Time;
    /** One non-negative number per layer, bottom layer first. Every row of a series has the same count. */
    values: readonly number[];
    /** The total, filled in by the series (`values` summed). */
    value?: number;
}
export interface StackedAreaOptions {
    /** One CSS colour per layer; missing ones come from the theme palette. */
    colors?: readonly string[];
    /** Fill opacity 0..1. Default 0.78. */
    fillOpacity: number;
    /** CSS px of the line along each layer's top edge. Default 1.5. */
    lineWidth: number;
}
export declare const StackedAreaSeries: SeriesDefinition<StackedAreaData, StackedAreaOptions>;
