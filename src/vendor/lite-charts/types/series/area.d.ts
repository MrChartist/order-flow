import type { Time } from '../core/time.js';
import type { RowBase, SeriesDefinition, SeriesDrawScope } from './definition.js';
export interface AreaData extends RowBase {
    time: Time;
    value: number;
}
export interface AreaOptions {
    /** Line colour. Defaults to the theme's line colour. */
    lineColor?: string;
    /** CSS px. */
    lineWidth: number;
    /** Fill colour at the top of the gradient. Defaults to the line colour at 28% opacity. */
    topColor?: string;
    /** Fill colour at the pane bottom. Defaults to the line colour fully transparent. */
    bottomColor?: string;
    /** Dot at the hovered value while the crosshair is on. */
    crosshairMarkerVisible: boolean;
}
/** `color` with its alpha replaced; a colour that cannot be parsed is returned unchanged. */
export declare function withAlpha(color: string, alpha: number): string;
/**
 * Visible rows as device points in the scratch arrays (one per pixel column, a single NaN entry per gap).
 * `valueOf` picks the number a row plots. Returns the point count. Shared by area and baseline.
 */
export declare function collectPoints<R extends RowBase>(s: Pick<SeriesDrawScope<R, unknown>, 'rows' | 'from' | 'to' | 'x' | 'y'> & {
    barSpacing?: number;
}, valueOf: (r: R) => number): {
    n: number;
    xs: Float64Array;
    ys: Float64Array;
};
export declare const AreaSeries: SeriesDefinition<AreaData, AreaOptions>;
