import type { AnySeriesDefinition, ChartApi, MouseEventParams } from '../api.js';
import type { ChartOptions, DeepPartial } from '../core/options.js';
import type { SeriesTypeName } from '../element/series-map.js';
export type ChartOptionsInput = DeepPartial<ChartOptions> & {
    attribution?: boolean | DeepPartial<ChartOptions['attribution']>;
};
/** One input row: a time plus the fields of its series type (index signature `any` so interface-typed rows fit). */
export type SeriesRow = {
    time: unknown;
    [field: string]: any;
};
export interface SeriesSpec {
    /** Keeps the series when the list is reordered; defaults to the position in the list. */
    id?: string;
    /** A type name, or a series definition from the core (`CandlestickSeries`). */
    type: SeriesTypeName | AnySeriesDefinition;
    data?: readonly SeriesRow[];
    options?: Record<string, unknown>;
}
export interface ChartProps {
    options?: ChartOptionsInput;
    series?: readonly SeriesSpec[];
    onReady?: (chart: ChartApi) => void;
    onCrosshairMove?: (params: MouseEventParams) => void;
}
export interface ControllerDeps {
    createChart: (container: HTMLElement, options?: ChartOptionsInput) => ChartApi;
}
export declare class ChartController {
    readonly chart: ChartApi;
    private live;
    private order;
    private options;
    private props;
    private destroyed;
    private readonly crosshair;
    constructor(container: HTMLElement, props: ChartProps, deps?: ControllerDeps);
    /** Apply the props of a new render. Cheap when nothing changed. */
    apply(props: ChartProps): void;
    destroy(): void;
    private syncSeries;
}
