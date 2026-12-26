import type { IndicatorPoint, IndicatorRow, SourceOptions } from './shared.js';
export interface LinRegChannelOptions extends SourceOptions {
    period?: number;
    deviations?: number;
}
export interface LinRegChannelResult {
    upper: IndicatorPoint[];
    middle: IndicatorPoint[];
    lower: IndicatorPoint[];
}
export declare function linRegChannel(rows: readonly IndicatorRow[], options?: LinRegChannelOptions): LinRegChannelResult;
