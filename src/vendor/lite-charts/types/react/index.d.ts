import type { ChartApi, MouseEventParams } from '../api.js';
import type { ChartProps, SeriesSpec } from './controller.js';
export { ChartController } from './controller.js';
export type { ChartProps, SeriesSpec, SeriesRow, ChartOptionsInput, ControllerDeps } from './controller.js';
export { deepEqual, diffData, planSeries, seriesKey, MAX_TAIL_UPDATES } from './diff.js';
export type { DataChange, SeriesPlan, KeyedSeries } from './diff.js';
export type { SeriesTypeName } from '../element/series-map.js';
/** The part of React this wrapper uses. `import * as React from 'react'` satisfies it (React 18 and 19). */
export interface ReactLike<E = unknown> {
    createElement(type: string, props: Record<string, unknown> | null, ...children: never[]): E;
    useRef<T>(initial: T): {
        current: T;
    };
    useEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void;
    useState<S>(initial: S): [S, (value: S) => void];
}
export interface ChartistChartProps extends ChartProps {
    className?: string;
    /** Inline style of the container. The default is `{ position: 'relative', width: '100%' }` plus `height`. */
    style?: Record<string, string | number | undefined>;
    /** Height in CSS px (number) or any CSS length (string). Default 360. Ignored if `style.height` is set. */
    height?: number | string;
    /** Accessible name of the chart (same as `options.ariaLabel`). */
    ariaLabel?: string;
}
export interface UseChartistResult {
    /** Give this to the container: `<div ref={containerRef} />`. */
    containerRef: {
        current: HTMLElement | null;
    };
    /** The chart API once created (null on the server and for the first render). */
    chart: ChartApi | null;
}
export interface ChartistReact<E> {
    ChartistChart: (props: ChartistChartProps) => E;
    useChartist: (props: ChartProps) => UseChartistResult;
}
export declare const DEFAULT_REACT_HEIGHT = 360;
/** Build the component and the hook from your React. Call it once, at module level. */
export declare function createChartistReact<E>(React: ReactLike<E>): ChartistReact<E>;
export type { MouseEventParams };
export type { SeriesSpec as ChartistSeries };
