import type { AnySeriesDefinition } from '../api.js';
export type SeriesTypeName = 'candlestick' | 'line' | 'area' | 'bar' | 'histogram' | 'baseline';
/** Row shape each type reads: `ohlc` needs open/high/low/close, `value` needs one number. */
export type RowShape = 'ohlc' | 'value';
interface Entry {
    exportName: string;
    shape: RowShape;
    def: AnySeriesDefinition;
}
export declare const SERIES_TYPES: Readonly<Record<SeriesTypeName, Entry>>;
export declare function isSeriesTypeName(value: unknown): value is SeriesTypeName;
export declare function seriesShape(type: SeriesTypeName): RowShape;
/** The core definition for a type name (null only for a name that is not a series type). */
export declare function resolveSeriesDefinition(type: SeriesTypeName): AnySeriesDefinition | null;
export {};
