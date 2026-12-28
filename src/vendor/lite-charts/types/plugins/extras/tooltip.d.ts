import type { ChartApi } from '../../api.js';
import type { ThemeColors } from '../../core/theme.js';
import type { Time } from '../../core/time.js';
import type { AnySeries, Elem, Removable, UiState } from './common.js';
export type TooltipMode = 'floating' | 'tracking' | 'magnifier';
export interface TooltipChange {
    /** "▲ +1.20 (+1.10%)": arrow, sign, amount and percent. */
    text: string;
    dir: 1 | -1 | 0;
    amount: string;
    percent: string;
}
/** The numbers of one row as text, ready to lay out. Pure. */
export interface BarText {
    kind: 'ohlc' | 'value' | 'none';
    /** O, H, L, C (empty for a value row). */
    cells: {
        label: string;
        value: string;
    }[];
    /** The close, or the value. */
    value: string;
    change: TooltipChange | null;
}
export interface TooltipEntry {
    title: string;
    /** Mark colour: up / down for candles, the line colour otherwise. */
    color: string;
    text: BarText;
    /** A plugin-owned readout (a compare line's percent) replaces the numbers. */
    readout: string | null;
}
export interface TooltipInfo {
    time: Time;
    stamp: string;
    entries: TooltipEntry[];
}
export interface TooltipOptions {
    mode: TooltipMode;
    /** Series to list; by default every visible series that has a title. */
    series?: readonly AnySeries[];
    /** Replace the card text: one string (lines split at "\n") or an array of lines. Set with textContent. */
    format?: (info: TooltipInfo) => string | readonly string[];
}
export interface TooltipHandle extends Removable {
    applyOptions(options: Partial<TooltipOptions>): void;
    options(): Readonly<TooltipOptions>;
}
/** Text of a change from `base`: sign, arrow and percent, never colour alone. `null` when it cannot be computed. */
export declare function describeChange(close: number, base: number, fmt: (v: number) => string): TooltipChange | null;
/**
 * Text of one bar. The change of a candle is from the previous close (its own open for the first bar); of a value
 * row from the previous value.
 */
export declare function describeBar(row: object | null, prev: object | null, fmt: (v: number) => string): BarText;
interface Size {
    w: number;
    h: number;
}
interface Pt {
    x: number;
    y: number;
}
/**
 * Where a card follows a pointer: right and below by `gap`, flipped to the left / above when it would leave `bounds`,
 * then kept inside. `above` puts it over the pointer first (a finger covers what is below it).
 */
export declare function placeFloating(pointer: Pt, size: Size, bounds: Size, gap?: number, above?: boolean): Pt;
/**
 * A card pinned over a bar: centred on `barX`, its bottom `gap` above `topY` (the bar's high). With no room above it
 * goes below `bottomY` (the low). `plot` limits the card sideways.
 */
export declare function placeTracking(barX: number, topY: number, bottomY: number, size: Size, plot: {
    x: number;
    width: number;
    height: number;
}, gap?: number): Pt & {
    below: boolean;
};
interface Style {
    colors: Readonly<ThemeColors>;
    ui: UiState;
}
/** Build the card body for a mode (plain DOM, textContent only). */
export declare function renderCard(doc: Document, card: Elem, info: TooltipInfo, mode: TooltipMode, st: Style, format?: TooltipOptions['format']): void;
export declare function createTooltip(chart: ChartApi, options?: Partial<TooltipOptions>): TooltipHandle;
export {};
