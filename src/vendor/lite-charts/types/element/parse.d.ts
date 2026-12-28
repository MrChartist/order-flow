import type { ThemeName } from '../core/options.js';
import type { RowShape, SeriesTypeName } from './series-map.js';
export type Row = Record<string, unknown> & {
    time: unknown;
};
export interface ElementConfig {
    type: SeriesTypeName;
    theme: ThemeName;
    /** A CSS length, already validated. */
    height: string;
    /** null leaves the chart default (UTC). */
    timeZone: string | null;
    volume: boolean;
    attribution: boolean;
    ariaLabel: string | null;
}
export declare const DEFAULT_HEIGHT = "360px";
/** Boolean attribute: absent = fallback, empty or any word except false/0/off/no/hidden = true. */
export declare function parseBoolAttr(value: string | null, fallback: boolean): boolean;
export declare function parseHeight(value: string | null): {
    height: string;
    issue?: string;
};
/** Read the element's settings from its attributes. `issues` lists values that were ignored, in plain words. */
export declare function parseElementConfig(get: (name: string) => string | null): {
    config: ElementConfig;
    issues: string[];
};
/** A time as the chart takes it: UNIX seconds, 'YYYY-MM-DD', or a business-day object (passed through). */
export declare function parseTime(value: unknown, where?: string): unknown;
/** Seconds for sorting (date strings read as UTC midnight). */
export declare function timeKey(time: unknown): number;
/** Split CSV text into records. Quoted fields, doubled quotes, comma, semicolon or tab delimiters, CRLF, BOM. */
export declare function splitCsv(text: string): string[][];
/** Rows from an array of objects (JSON, or the `.data` property): keys are renamed to the canonical names, times parsed. */
export declare function canonicalRows(input: unknown): Row[];
/** Rows from a fetched or inline text: JSON (an array, or an object holding `data` or `rows`) or CSV. */
export declare function parseRows(text: string): Row[];
/** Sorted by time (stable). Returns the same array when it already is. */
export declare function sortRows<T extends {
    time: unknown;
}>(rows: T[]): T[];
/** Rows in the shape a series type reads. A row with no usable numbers becomes a whitespace row `{ time }`. */
export declare function shapeRows(rows: readonly Row[], shape: RowShape, type?: SeriesTypeName): Record<string, unknown>[];
/** Shape rows for a named type. */
export declare function shapeRowsForType(rows: readonly Row[], type: SeriesTypeName): Record<string, unknown>[];
/** Volume column as histogram rows; rows without a volume are whitespace. */
export declare function volumeRows(rows: readonly Row[]): Record<string, unknown>[];
