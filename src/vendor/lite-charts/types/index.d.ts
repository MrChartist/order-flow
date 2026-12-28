import type { ChartApi } from './api.js';
import type { ChartOptions, DeepPartial } from './core/options.js';
export declare const version = "0.1.0";
/**
 * Create a chart inside `container` (an element or its id). The chart fills the container and follows its size
 * unless `autoSize: false` and a `width`/`height` are given.
 */
export declare function createChart(container: HTMLElement | string, options?: DeepPartial<ChartOptions> & {
    attribution?: boolean | DeepPartial<ChartOptions['attribution']>;
}): ChartApi;
export { CandlestickSeries } from './series/candlestick.js';
export type { CandlestickData, CandlestickOptions } from './series/candlestick.js';
export { LineSeries } from './series/line.js';
export type { LineData, LineOptions, LineStyle } from './series/line.js';
export { AreaSeries } from './series/area.js';
export type { AreaData, AreaOptions } from './series/area.js';
export { BarSeries } from './series/bar.js';
export type { BarData, BarOptions } from './series/bar.js';
export { HistogramSeries } from './series/histogram.js';
export type { HistogramData, HistogramOptions } from './series/histogram.js';
export { BaselineSeries } from './series/baseline.js';
export type { BaselineData, BaselineOptions } from './series/baseline.js';
export { createPriceLine } from './plugins/price-line.js';
export type { PriceLineOptions, PriceLineHandle, PriceLineStyle } from './plugins/price-line.js';
export { createSeriesMarkers } from './plugins/markers.js';
export type { SeriesMarker, SeriesMarkersHandle, MarkerPosition, MarkerShape } from './plugins/markers.js';
export { lightTheme, darkTheme } from './core/theme.js';
export { formatPrice, formatPercent, MINUS_SIGN } from './core/format.js';
export { crispCoord, deviceWidth, hairline } from './render/pixel.js';
export { decimateColumns, createColumns } from './render/decimate.js';
export type { ColumnAccess, Columns } from './render/decimate.js';
export type { ChartApi, SeriesApi, TimeScaleApi, PriceScaleApi, MouseEventParams, MouseEventHandler, TimeRange, Point, AnySeriesDefinition, LogicalRangeChangeHandler, PaneApi, ChartPointerEvent, ChartPointerHandler, } from './api.js';
export type { ChartOptions, DeepPartial, LocalizationOptions, CrosshairOptions, InteractionOptions, ChartTimeScaleOptions, AttributionOptions, ThemeName, } from './core/options.js';
export type { ThemeColors } from './core/theme.js';
export type { Time, BusinessDay } from './core/time.js';
export type { SpanInput } from './core/span.js';
export type { PriceScaleOptions, PriceScaleMode, ScaleMargins } from './scales/price-scale.js';
export type { LogicalRange } from './scales/time-scale.js';
export type { SeriesDefinition, SeriesDrawScope, SeriesCommonOptions, PriceFormat, RowBase, WhitespaceData, DeviceRect, RowOf, OptionsOf, InputOf, OrdinalAxis, } from './series/definition.js';
export type { ChartPrimitive, PrimitiveDrawScope, PrimitiveHost, PriceAxisLabel, CssRect } from './plugins/primitive.js';
