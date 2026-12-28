import type { Time } from '../core/time.js';
import type { RowBase, SeriesDefinition } from './definition.js';
export interface HistogramData extends RowBase {
    time: Time;
    value: number;
    /** Colour of this column; the series colour when absent. */
    color?: string;
}
export interface HistogramOptions {
    /** Series colour. Defaults to the theme's quiet `volume` ink, so volume sits behind price. */
    color?: string;
    /** The value columns grow from. Default 0. */
    base: number;
}
export declare function histogramColumn(spacingDev: number, ratio: number): {
    width: number;
    columns: boolean;
};
export declare const HistogramSeries: SeriesDefinition<HistogramData, HistogramOptions>;
