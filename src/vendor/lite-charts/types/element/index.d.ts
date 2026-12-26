import type { ChartApi, SeriesApi } from '../api.js';
import type { AnySeriesDefinition } from '../api.js';
export type { ElementConfig, Row } from './parse.js';
export { parseElementConfig, parseRows, canonicalRows, shapeRowsForType, volumeRows, splitCsv, parseTime, DEFAULT_HEIGHT } from './parse.js';
export type { SeriesTypeName } from './series-map.js';
export interface ChartistReadyDetail {
    chart: ChartApi;
}
export interface ChartistErrorDetail {
    message: string;
    error: unknown;
}
/** The live connector, registered by the element-live build (`auto-live.ts`); absent in the plain element build. */
type LiveConnect = (series: SeriesApi<AnySeriesDefinition>, options: Record<string, unknown>) => {
    disconnect(): void;
    setInterval(i: string): void;
    setSymbol(s: string): void;
    status(): string;
};
/** Called by the element-live build so `<chartist-chart live>` can stream. */
export declare function setElementLive(fn: LiveConnect): void;
/** The widget, registered by the terminal build (`src/widget/auto.ts`) so `<chartist-chart widget>` is the full workspace. */
type WidgetFactory = (frame: HTMLElement, get: (n: string) => string | null, has: (n: string) => boolean) => {
    chart: ChartApi;
    destroy(): void;
    on(e: string, f: (d: unknown) => void): () => void;
};
export declare function setElementWidget(fn: WidgetFactory): void;
/**
 * Register the custom element. Returns the class, or null where there is no DOM (server rendering). Calling it twice
 * for one tag name returns the first class. Pass another tag name to register under it.
 */
export declare function defineChartistElement(tagName?: string): CustomElementConstructor | null;
