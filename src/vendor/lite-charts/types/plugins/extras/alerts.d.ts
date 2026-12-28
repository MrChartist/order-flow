import type { ChartApi } from '../../api.js';
import type { Time } from '../../core/time.js';
import type { AnySeries } from './common.js';
export interface PriceAlert {
    id: string;
    price: number;
    /** True once it has fired (it stays drawn, muted, until removed or moved). */
    triggered: boolean;
    /** Once triggered: which way the price crossed it. */
    direction?: 'up' | 'down';
    /** Once triggered: the price that crossed it. */
    value?: number;
    /** Once triggered: the time of the bar that crossed it, when it is a number (UNIX seconds). */
    time?: number;
}
export interface AlertTrigger {
    id: string;
    price: number;
    direction: 'up' | 'down';
    /** The price that crossed it. */
    value: number;
    time: Time | undefined;
}
export interface PriceAlertsOptions {
    /** Called once per alert when the price crosses it. Throwing here never breaks the chart. */
    onTrigger?: (trigger: AlertTrigger) => void;
    /** Called after an alert is added, moved, removed or imported. */
    onChange?: (alerts: readonly PriceAlert[]) => void;
    /** Remove an alert as soon as it has fired. Default false (it stays, muted). */
    removeOnTrigger: boolean;
    /** Show the "+" beside the crosshair price. Default true. */
    addButton: boolean;
    /**
     * Watch the series' `update` and `setData` (default true). False: the host feeds every new price with `check()` and
     * calls `rebase()` after replacing the history (for a series whose rows are not the prices to watch, such as Renko
     * bricks built from source bars).
     */
    watch: boolean;
    /** The current price to start from (and after `rebase()`, `importJSON()` or a move). Default: the series' last value. */
    lastPrice?: () => number | null;
    /** At most this many alerts: `add` throws a RangeError and the "+" does nothing past it. Default no limit. */
    maxAlerts?: number;
}
export interface PriceAlertsHandle {
    /** A copy of every alert, in the order they were added. */
    alerts(): PriceAlert[];
    /** Add an alert at `price`; returns it. */
    add(price: number): PriceAlert;
    /** Remove one alert; false when there is none with that id. */
    remove(id: string): boolean;
    clear(): void;
    /** Feed a price by hand (`update()` does this for you). Returns what fired. */
    check(value: number, time?: Time): AlertTrigger[];
    /** Start again from the current price (`lastPrice`) without firing: after the history was replaced. */
    rebase(): void;
    /**
     * Where the chips were drawn last (pane px, top to bottom): each chip's alert ids (more than one for a collapsed
     * "N alerts" group), its centre `y` and its line's `line` (a group: the mean). The dragged alert is last.
     */
    placements(): PlacedChip[];
    exportJSON(): string;
    /** Replace all alerts from `exportJSON()` text or its parsed object. Throws a TypeError naming the problem. */
    importJSON(json: string | object): void;
    applyOptions(options: Partial<PriceAlertsOptions>): void;
    /** Take the plugin away: restores the series' `update` and `setData`, removes the pointer hook and the primitive. */
    destroy(): void;
}
/** Which alerts a move of the price from `prev` to `next` crosses, in the order the price meets them. Pure. */
export declare function crossings(prev: number | null, next: number, levels: readonly {
    id: string;
    price: number;
}[]): {
    id: string;
    direction: 'up' | 'down';
}[];
/** `price` snapped to a multiple of `minMove` and written with the series' precision (as a number). */
export declare function snapPrice(price: number, minMove: number, precision: number): number;
/** The id of the line nearest `y` within `tolerance` px (ys in the same space), or null. Pure. */
export declare function nearestLine(lines: readonly {
    id: string;
    y: number;
}[], y: number, tolerance: number): string | null;
export declare const ALERTS_FORMAT = "chartist-lite-alerts";
export declare function alertsToJSON(alerts: readonly PriceAlert[]): string;
/** Parse and validate exported alerts. Throws a TypeError naming the bad field. */
export declare function alertsFromJSON(json: string | object): PriceAlert[];
/** A placed chip: its centre `y` and the `line` it belongs to (a group: the mean of its lines). */
export interface PlacedChip {
    ids: string[];
    y: number;
    line: number;
}
/**
 * Where the alert chips go along the pane's height (pure; all in the same px space). Each chip sits as close as it
 * can to its own line; chips that would overlap are stacked edge to edge (`gap` apart) around the mean of their lines,
 * kept inside [`top`, `bottom`] and out of the `obstacles` bands. Order is the lines' order (ties: input order), so
 * nothing jumps while prices tick. A stack of more than `maxStack` chips, or more than fit, collapses into one group
 * (`ids.length > 1`) at the mean of its lines. Lines are { id, y }.
 */
export declare function layoutAlertChips(lines: readonly {
    id: string;
    y: number;
}[], o: {
    height: number;
    gap?: number;
    top: number;
    bottom: number;
    maxStack?: number;
    obstacles?: readonly {
        y0: number;
        y1: number;
    }[];
}): PlacedChip[];
export declare function createPriceAlerts(chart: ChartApi, series: AnySeries, options?: Partial<PriceAlertsOptions>): PriceAlertsHandle;
