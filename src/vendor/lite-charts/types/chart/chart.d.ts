import type { AnySeriesDefinition, ChartApi, ChartPointerEvent, ChartPointerHandler, MouseEventHandler, PaneApi, PriceScaleApi, SeriesApi, TimeScaleApi } from '../api.js';
import { type ChartOptions, type DeepPartial } from '../core/options.js';
import { type Time } from '../core/time.js';
import { TimeIndex } from '../core/time-index.js';
import type { ChartPrimitive } from '../plugins/primitive.js';
import { PriceScaleModel } from '../scales/price-scale.js';
import { TimeScaleModel } from '../scales/time-scale.js';
import type { RowBase } from '../series/definition.js';
import { SeriesModel } from '../series/series-model.js';
import { type HitArea, type InputTarget } from './input.js';
type AnyModel = SeriesModel<RowBase, object>;
export declare class Chart implements ChartApi, InputTarget {
    readonly root: HTMLDivElement;
    readonly win: Window;
    private doc;
    private container;
    private opts;
    private main;
    private top;
    private mainText;
    private topText;
    private link;
    private live;
    private input;
    readonly index: TimeIndex;
    readonly ts: TimeScaleModel;
    private paneList;
    private series;
    private handles;
    private cssW;
    private cssH;
    private plotL;
    private plotW;
    private leftW;
    private rightW;
    private panesH;
    private timeH;
    private colors;
    private timeTicks;
    private needsInitialView;
    private lastRange;
    /** x: plot-relative, y: pane-relative, CSS px. */
    private cross;
    private inspect;
    private drag;
    private dirty;
    private raf;
    private removed;
    private crossSubs;
    private clickSubs;
    private rangeSubs;
    private rtSubs;
    private removeSubs;
    private lastRT;
    private cleanups;
    /** Price-scale options a NEW pane starts from: the chart's creation options plus later chart-level patches only. */
    private paneScaleDefaults;
    private pendingView;
    private handlers;
    private forcedCursor;
    private rootCursor;
    private linkAnchor;
    private darkQuery;
    private motionQuery;
    constructor(container: HTMLElement, options?: DeepPartial<ChartOptions>);
    private applyOptionPatch;
    private zone;
    applyOptions(patch: DeepPartial<ChartOptions> & {
        attribution?: unknown;
    }): void;
    options(): Readonly<ChartOptions>;
    private resolveColors;
    private syncDom;
    /**
     * The attribution link. It lives in a closed shadow root on a small host, so the page's `a {}` / `a::after {}`
     * rules cannot restyle it; every style is a CSSOM write (CSP-safe). Pointer input on it is left to the browser
     * (see `isLink`), so a click opens it.
     */
    private makeLink;
    /** True for an event target that is the attribution link (or its host): input leaves it to the browser. */
    isLink(target: EventTarget | null): boolean;
    private placeLink;
    private watchPixelRatio;
    invalidate(mask: number): void;
    paint(): void;
    private frame;
    private measure;
    private newPane;
    /** A keyboard-reachable separator above a pane: drag or arrow keys move it. */
    private makeDivider;
    /** Set pane heights in px: the stretch factors become the heights, so proportions survive a resize. */
    private applyHeights;
    private paneOf;
    /** Pane index for a requested index: an index past the last pane adds one pane. */
    private claimPane;
    /** Remove every empty pane below the top one; later series move up. */
    private prunePanes;
    moveSeries(model: AnyModel, i: number): void;
    ensureScale(id: string, paneIndex?: number): PriceScaleModel;
    scaleFor(m: AnyModel): PriceScaleModel;
    addSeries<D extends AnySeriesDefinition>(def: D, options?: object, paneIndex?: number): SeriesApi<D>;
    removeSeries(api: SeriesApi<AnySeriesDefinition>): void;
    /** The kind of time the OTHER series use (true = business days), or null when none has data. */
    private kindOf;
    /**
     * The series that makes an ordinal (brick) axis: the first one whose definition has `ordinal`; null for a calendar
     * axis. Every other series of an ordinal chart is placed row for row (row i at slot i) while its times match.
     */
    get lead(): AnyModel | null;
    setSeriesData(model: AnyModel, data: readonly (Record<string, unknown> & {
        time: Time;
    })[]): void;
    updateSeries(model: AnyModel, row: Record<string, unknown> & {
        time: Time;
    }, append?: boolean): void;
    /** Remove the last `n` rows of a series: O(n) on an ordinal axis, an axis rebuild on a calendar one. */
    popSeries(model: AnyModel, n: number): void;
    private rebuildIndex;
    /** The time of slot `i` as given in the data (the first series holding it), else seconds. */
    private timeAt;
    attachTo(list: ChartPrimitive[], p: ChartPrimitive, series: unknown): void;
    detachFrom(list: ChartPrimitive[], p: ChartPrimitive): void;
    attachPrimitive(p: ChartPrimitive): void;
    detachPrimitive(p: ChartPrimitive): void;
    private seriesIn;
    private mainSeriesOf;
    private formatOf;
    private precisionOf;
    /** Axis / tag / crosshair text for a price on a scale. */
    private priceText;
    private autoscale;
    /** Ticks for each pane's left and right axis, and the width each side needs. */
    private planPriceAxes;
    private layout;
    private paintMain;
    /** The newest bar is in view (not scrolled back into history). */
    atRealTime(): boolean;
    private drawSeries;
    private drawPriceLines;
    private primitiveScope;
    private eachPrimitive;
    private drawPrimitives;
    private tagHeight;
    /** Axis extent of a side in CSS px: [x0, x1) and where its text is right-aligned. */
    private axisBox;
    /** `y` is chart-relative CSS px. */
    private drawTag;
    private drawPriceAxis;
    private crossShownAt;
    private paintOverlay;
    /** The crosshair's price tag on one axis; the axis under it is blanked to whole labels first. y is pane-relative. */
    private crossTag;
    private focusVisible;
    /** The chart or one of its parts has focus (works inside a shadow root, where the document sees only the host). */
    hasFocus(): boolean;
    /** Could the page scroll by (dx, dy) from the chart's position? Walks the scrollable ancestors and the page. */
    pageCanScroll(dx: number, dy: number): boolean;
    /** The first visible series of a pane, preferring the right scale. */
    private leadSeries;
    private crossY;
    private stampText;
    /** Write each pane's legend (DOM); a pane's box is touched only when its text or place changed. */
    private syncLegends;
    /** Spoken text for a bar: its stamp, then each series' values ("open, high, low, close" or one value). */
    describeSlot(slot: number): string;
    inspecting(): boolean;
    toggleInspect(): void;
    private endInspect;
    inspectStep(bars: number): void;
    inspectEdge(edge: 'first' | 'last'): void;
    private inspectAt;
    pointerHandlers(): readonly ChartPointerHandler[];
    addPointerHandler(h: ChartPointerHandler): () => void;
    setCursor(cursor: string | null): void;
    setRootCursor(cursor: string): void;
    pluginEvent(p: {
        x: number;
        y: number;
    }, e: {
        pointerType?: string;
        shiftKey: boolean;
        altKey: boolean;
        ctrlKey: boolean;
        metaKey: boolean;
    }, pane?: number): ChartPointerEvent;
    /** Median gap of the last bars (seconds), for extrapolating times past the data. */
    private barStep;
    timeToLogical(time: Time | number): number | null;
    logicalToTime(logical: number): number | null;
    interaction(): import("..").InteractionOptions;
    hit(x: number, y: number): HitArea;
    gestureStart(p: {
        x: number;
        y: number;
    }): void;
    private eventParams;
    private fireCross;
    /** `point` is chart-relative (from the input layer). */
    setCrosshair(point: {
        x: number;
        y: number;
    } | null): void;
    private refreshCrossSlot;
    private dragScale;
    pan(dx: number, dy: number): void;
    zoom(anchorX: number, factor: number): void;
    stretchPrice(dy: number): void;
    resetView(): void;
    panBars(bars: number): void;
    zoomCentre(factor: number): void;
    home(): void;
    end(): void;
    click(point: {
        x: number;
        y: number;
    }): void;
    paneWidth(): number;
    reducedMotion(): boolean;
    focusChanged(): void;
    private applyView;
    timeScale(): TimeScaleApi;
    /**
     * A handle on one scale of one pane. A pane that does not exist is an error (RangeError), never silently pane 0.
     * The handle stays bound to that scale: after `series.moveToPane`, take a new one with `series.priceScale()`.
     */
    priceScale(id?: string, paneIndex?: number): PriceScaleApi;
    panes(): PaneApi[];
    resize(width: number, height: number): void;
    subscribeCrosshairMove(h: MouseEventHandler): void;
    unsubscribeCrosshairMove(h: MouseEventHandler): void;
    subscribeClick(h: MouseEventHandler): void;
    unsubscribeClick(h: MouseEventHandler): void;
    takeScreenshot(): HTMLCanvasElement;
    element(): HTMLElement;
    /** Run `fn` once when the chart is removed (plugins drop their own listeners there). Returns an unsubscribe. */
    onRemove(fn: () => void): () => void;
    remove(): void;
}
export {};
