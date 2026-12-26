import type { Time } from '../core/time.js';
import type { RowBase, SeriesDefinition } from './definition.js';
export interface ColumnData extends RowBase {
    time: Time;
    value: number;
    /** Direction of the bar; derived from `open` and `close` when those are given. */
    up?: boolean;
}
export interface ColumnOptions {
    /** Defaults follow the theme's up and down colours. */
    upColor?: string;
    downColor?: string;
    /** The value columns grow from. Default: the bottom of the pane (price columns). Use 0 for volume. */
    base?: number;
    /** Opacity of the columns, 0 to 1. Default 1. */
    opacity: number;
}
export declare const ColumnSeries: SeriesDefinition<ColumnData, ColumnOptions>;
