import type { BarAccess, ToolDefinition } from '../contract.js';
export declare const priceRange: ToolDefinition;
export declare const dateRange: ToolDefinition;
export declare const datePriceRange: ToolDefinition;
export interface VwapSeries {
    from: number;
    vwap: Float64Array;
    sd: Float64Array;
    weighted: boolean;
}
/**
 * Cumulative VWAP of the typical price (high + low + close) / 3 from the first bar at or after `time` to the last bar,
 * with the volume-weighted standard deviation for bands. Bars without volume weigh 1 each when no bar in the span has
 * volume (then it is a time-weighted average, and `weighted` is false); a bar with no volume adds no weight otherwise.
 */
export declare function anchoredVwap(bars: BarAccess, time: number): VwapSeries | null;
export declare const anchoredVwapTool: ToolDefinition;
export interface Profile {
    bins: number;
    low: number;
    high: number;
    volume: Float64Array;
    poc: number;
    vaLow: number;
    vaHigh: number;
    weighted: boolean;
}
/**
 * Volume by price over the bars from t0 to t1: each bar's volume is spread evenly across the bins its low to high
 * range covers (count 1 per bar when no bar has volume). The point of control is the fullest bin; the value area is
 * the 70% of the volume grown outwards from it, the larger neighbour first.
 */
export declare function volumeProfile(bars: BarAccess, t0: number, t1: number, bins?: number): Profile | null;
export declare const volumeProfileTool: ToolDefinition;
export declare const RANGE_TOOLS: readonly ToolDefinition[];
