import type { InteractionOptions } from '../core/options.js';
import type { ChartPointerEvent, ChartPointerHandler } from '../api.js';
export type HitArea = 'pane' | 'price' | 'time' | 'none';
export interface InputTarget {
    readonly root: HTMLElement;
    readonly win: Window;
    interaction(): InteractionOptions;
    hit(x: number, y: number): HitArea;
    /** A drag starts at this point (chart CSS px): the chart notes the pane and axis under it. */
    gestureStart(point: {
        x: number;
        y: number;
    }): void;
    /** Keyboard inspect mode: the crosshair steps bar by bar and each bar is announced. */
    inspecting(): boolean;
    toggleInspect(): void;
    inspectStep(bars: number): void;
    inspectEdge(edge: 'first' | 'last'): void;
    /** Pointer position in CSS px relative to the chart, or null to hide the crosshair. */
    setCrosshair(point: {
        x: number;
        y: number;
    } | null): void;
    /** Move the content by dx (time) and dy (price, used only when the price scale is not autoscaling). */
    pan(dx: number, dy: number): void;
    zoom(anchorX: number, factor: number): void;
    /** Stretch the price scale from an axis drag of dy px. */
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
    /** Plugin pointer handlers (drawing tools), asked first. */
    pointerHandlers(): readonly ChartPointerHandler[];
    /** A pointer position as a plugin event. */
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
    /** The chart's own cursor for an area ('' for the default); a plugin's forced cursor wins. */
    setRootCursor(cursor: string): void;
    /** The attribution link (or its host): pointer input on it is left to the browser so it can be clicked. */
    isLink(target: EventTarget | null): boolean;
    /** The chart or one of its parts has keyboard / click focus. */
    hasFocus(): boolean;
    /** Could the page (or a scrollable ancestor) scroll by this wheel delta? */
    pageCanScroll(dx: number, dy: number): boolean;
}
/**
 * What a wheel event does. Pure: `zoom` (anchored at the pointer), `pan` (by -dx), or `none` (left to the page,
 * no preventDefault). See `InteractionOptions.wheelZoom`.
 */
export declare function wheelAction(mode: boolean | 'auto' | 'modifier', e: {
    dx: number;
    dy: number;
    modifier: boolean;
}, focused: boolean, pageCanScroll: boolean): 'zoom' | 'pan' | 'none';
/** A touch held this long without moving is a long press (plugins: `ChartPointerHandler.longPress`). */
export declare const LONG_PRESS_MS = 350;
export declare class InputController {
    private t;
    private pointers;
    private mode;
    private start;
    private last;
    private moved;
    private pinchDist;
    private pinchMid;
    private samples;
    private kineticRaf;
    private owner;
    private ownerPane;
    private off;
    private pressTimer;
    constructor(target: InputTarget);
    destroy(): void;
    private local;
    private capture;
    private down;
    private move;
    private clearPress;
    private up;
    private maybeKinetic;
    private stopKinetic;
    private wheel;
    private key;
}
