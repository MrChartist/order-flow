export interface LegendEntry {
    title: string;
    /** Colour dot before the title (single-value series), or '' for none. */
    dot: string;
    /** "O 110.11  H 111.54  L 108.84  C 110.51", or one value. Empty when the series has no row at that bar. */
    values: string;
    /** Change from the previous close (OHLC rows): text with sign and arrow, and its direction. */
    change: {
        text: string;
        dir: 1 | -1 | 0;
    } | null;
}
type Row = Record<string, unknown>;
/** True for a row with open, high, low and close. */
export declare function isOhlc(row: Row | null): boolean;
/**
 * Values and change of one row. `prev` is the series' previous row (its close is the base of the change; without it
 * the bar's own open is). `fmt` formats a price; `single` is the value of a single-value row.
 */
export declare function describeRow(row: Row | null, prev: Row | null, fmt: (v: number) => string, single: (r: Row) => number): Pick<LegendEntry, 'values' | 'change'>;
export interface LegendStyle {
    fontFamily: string;
    fontSize: number;
    text: string;
    muted: string;
    up: string;
    down: string;
    background: string;
}
/** One pane's legend box. `update` writes the DOM only when the text or the place changed. */
export declare class LegendBox {
    readonly host: HTMLElement;
    private body;
    private doc;
    private key;
    constructor(doc: Document, parent: HTMLElement);
    hide(): void;
    update(entries: readonly LegendEntry[], box: {
        left: number;
        top: number;
        maxWidth: number;
    }, st: LegendStyle): void;
    private line;
    private span;
    remove(): void;
}
/** A colour with its alpha set (hex or rgb/rgba); anything else is returned unchanged. */
export declare function withOpacity(color: string, alpha: number): string;
export {};
