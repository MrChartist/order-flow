import type { Time } from '../../../core/time.js';
import type { RowBase, SeriesDefinition } from '../../../series/definition.js';
export interface HeatmapData extends RowBase {
    time: Time;
    /** Price of the bottom edge of the first bucket. */
    low: number;
    /** Price height of one bucket (above 0). */
    step: number;
    /** One intensity per bucket, bottom first, 0..1. */
    cells: readonly number[];
    /** Filled in by the series: the price at the centre of the most intense bucket. */
    value?: number;
}
export interface HeatmapOptions {
    /** CSS colour of the full-intensity cell. Default: the theme's line colour. */
    color?: string;
    /** Opacity of a full-intensity cell. Default 0.95. */
    maxOpacity: number;
    /** Below this intensity a cell is not drawn. Default 0.04. */
    floor: number;
}
/** Price at the centre of the most intense bucket (the lowest one on a tie). */
export declare function peakPrice(r: Pick<HeatmapData, 'low' | 'step' | 'cells'>): number;
export declare const HeatmapSeries: SeriesDefinition<HeatmapData, HeatmapOptions>;
