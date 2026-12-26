/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */
import {
  HistogramSeries
} from "./chunk-ZDUEG7VX.js";
import {
  AreaSeries,
  BarSeries,
  BaselineSeries
} from "./chunk-4TU3Q3OS.js";
import {
  CandlestickSeries,
  LineSeries
} from "./chunk-NBL6UZTQ.js";

// src/element/series-map.ts
var SERIES_TYPES = {
  candlestick: { exportName: "CandlestickSeries", shape: "ohlc", def: CandlestickSeries },
  line: { exportName: "LineSeries", shape: "value", def: LineSeries },
  area: { exportName: "AreaSeries", shape: "value", def: AreaSeries },
  bar: { exportName: "BarSeries", shape: "ohlc", def: BarSeries },
  histogram: { exportName: "HistogramSeries", shape: "value", def: HistogramSeries },
  baseline: { exportName: "BaselineSeries", shape: "value", def: BaselineSeries }
};
function isSeriesTypeName(value) {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(SERIES_TYPES, value);
}
function seriesShape(type) {
  return SERIES_TYPES[type].shape;
}
function resolveSeriesDefinition(type) {
  return SERIES_TYPES[type]?.def ?? null;
}

export {
  isSeriesTypeName,
  seriesShape,
  resolveSeriesDefinition
};
