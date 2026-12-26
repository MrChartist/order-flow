import type { AnySeriesDefinition } from '../api.js';
import type { ChartTypeInfo, WidgetBar } from './types.js';
export declare const CORE_CHART_TYPES: readonly ChartTypeInfo[];
/** Icon for a chart type id (known ids get their glyph; others a candle). */
export declare function chartTypeIcon(id: string): string;
export interface TransformsLike {
    CHART_TYPES?: readonly ChartTypeInfo[];
    applyChartType?: unknown;
}
/** The list to offer. */
export declare function chartTypeList(t: TransformsLike | null | undefined): readonly ChartTypeInfo[];
/** Series definition, data and options for chart type `id` (falls back to candles when the type is unknown or fails). */
export declare function resolveChartType(id: string, rows: readonly WidgetBar[], t: TransformsLike | null | undefined): {
    definition: AnySeriesDefinition;
    data: readonly unknown[];
    options?: Record<string, unknown>;
    transformed: boolean;
};
