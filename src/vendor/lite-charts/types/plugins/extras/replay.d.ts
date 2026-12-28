import type { ChartApi } from '../../api.js';
import type { Time } from '../../core/time.js';
import type { AnySeries, Removable } from './common.js';
export type ReplaySpeed = 1 | 2 | 4 | 10;
export declare const REPLAY_SPEEDS: readonly ReplaySpeed[];
export interface ReplayOptions {
    /** The full history to replay, ascending in time (the rows `series.setData` accepts). */
    data: readonly ({
        time: Time;
    } & Record<string, unknown>)[];
    /** Called after every change of the shown bar. */
    onStep?: (info: ReplayInfo) => void;
    /** Called when replay starts, ends (reached the last bar) or exits. */
    onState?: (info: ReplayInfo) => void;
    /** Mount the strip in your own element instead of over the chart. */
    container?: HTMLElement;
    /** Strip position over the plot. Default 'bottom'. Ignored with `container`. */
    position: 'top' | 'bottom';
}
export interface ReplayInfo {
    active: boolean;
    playing: boolean;
    /** Index of the last shown row in `data` (-1 when not active). */
    index: number;
    length: number;
    speed: ReplaySpeed;
    time: Time | undefined;
}
export interface ReplayHandle extends Removable {
    /** Begin replay at a bar: a time (the first bar at or after it) or a row index. */
    start(at: Time | number): void;
    play(): void;
    pause(): void;
    /** Move by `bars` (negative goes back). Pauses playback. */
    step(bars?: number): void;
    setSpeed(speed: ReplaySpeed): void;
    /** Leave replay: all the data again. */
    exit(): void;
    /** Arm the "click a bar to start" mode. */
    pick(on?: boolean): void;
    info(): ReplayInfo;
    applyOptions(options: Partial<Omit<ReplayOptions, 'data'>>): void;
}
/** Bars per second at 1x. */
export declare const BASE_BAR_MS = 800;
/**
 * One animation frame of playback: `carry` ms are banked, `dt` ms passed; at most ONE bar is released per frame (a
 * hidden tab or a slow frame never bursts). Returns the bar count (0 or 1) and the new carry (always under one interval).
 */
export declare function tickReplay(carry: number, dt: number, speed: number, baseMs?: number): {
    steps: 0 | 1;
    carry: number;
};
/** Index of the first row at or after `seconds`, or `n - 1` when every row is earlier; null for no rows. */
export declare function startIndexAt(times: readonly number[], seconds: number): number | null;
/** Move an index by `bars` inside `[0, last]`. */
export declare const stepIndex: (index: number, bars: number, last: number) => number;
export declare function createReplay(chart: ChartApi, series: AnySeries, options: Partial<ReplayOptions> & {
    data: ReplayOptions['data'];
}): ReplayHandle;
