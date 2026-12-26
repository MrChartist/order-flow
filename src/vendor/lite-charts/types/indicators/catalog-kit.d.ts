import type { Time } from '../core/time.js';
import type { IndicatorRow } from './shared.js';
export type IndicatorCategory = 'trend' | 'momentum' | 'volatility' | 'volume' | 'other';
export type InputValue = number | string | boolean;
export type IndicatorParams = Record<string, InputValue | undefined>;
export interface IndicatorInput {
    key: string;
    label: string;
    type: 'int' | 'float' | 'source' | 'bool' | 'select';
    default: number | string | boolean;
    min?: number;
    max?: number;
    step?: number;
    options?: string[];
}
/**
 * How one output is drawn. `tone` is a colour role: 'line' is the accent, 'up' / 'down' the rising and falling colours,
 * 'muted' a quiet neutral (bands, guides), a number picks further accents (1 is the second accent, 2 the third...).
 * A 'histogram' is drawn as bars: tone 'line' (the default) colours each bar by its sign ('up' at or above zero, 'down'
 * below), any other tone is one colour. 'band-upper' and 'band-lower' are the two edges of one band, paired in list order
 * (the first upper with the first lower, and so on); 'markers' are isolated values drawn as dots, not joined. 'zone' outputs
 * are shaded boxes: the spec's `zones(rows, params)` gives them, and the rows of `compute` hold the figure for the legend.
 */
export interface IndicatorOutput {
    key: string;
    label: string;
    kind: 'line' | 'histogram' | 'band-upper' | 'band-lower' | 'markers' | 'zone';
    tone?: 'line' | 'up' | 'down' | 'muted' | number;
}
/** One box of a 'zone' output, between two prices; `from` and `to` are rows, `to` null while it runs on. */
export interface IndicatorZone {
    output: string;
    from: number;
    to: number | null;
    top: number;
    bottom: number;
    text?: string;
    /** Used up: drawn fainter. */
    faded?: boolean;
}
export type IndicatorResult = Record<string, {
    time: Time;
    value?: number;
}[]>;
export interface IndicatorSpec {
    id: string;
    name: string;
    shortName: string;
    category: IndicatorCategory;
    /** Drawn on the price pane (true) or in a pane of its own (false). */
    overlay: boolean;
    inputs: IndicatorInput[];
    outputs: IndicatorOutput[];
    /** Horizontal reference lines for an oscillator pane (e.g. 30 and 70 for RSI). */
    guides?: number[];
    compute(rows: readonly IndicatorRow[], params?: IndicatorParams): IndicatorResult;
    /** The boxes of the 'zone' outputs. Never throws. */
    zones?(rows: readonly IndicatorRow[], params?: IndicatorParams): IndicatorZone[];
}
/** The values `run` reads: every input present, clamped, of the declared type. */
export type Resolved = Record<string, any>;
interface Def extends Omit<IndicatorSpec, 'compute' | 'zones'> {
    /** An object of output arrays by key (an indicator's own result object is fine). */
    run(rows: readonly IndicatorRow[], v: Resolved): object;
    boxes?(rows: readonly IndicatorRow[], v: Resolved): IndicatorZone[];
}
export declare const SOURCES: string[];
export declare const ZONES: string[];
/** One param made safe against its input declaration. */
export declare function resolveInput(input: IndicatorInput, raw: unknown): InputValue;
export declare function resolveParams(spec: Pick<IndicatorSpec, 'inputs'>, params: IndicatorParams | undefined): Resolved;
/** "RSI 14", "BB 20 2", "MACD 12 26 9": the short name, then the numbers (and any choice) the indicator is set to. */
export declare function legendLabel(spec: Pick<IndicatorSpec, 'shortName' | 'inputs'>, params?: IndicatorParams): string;
export declare function define(d: Def): IndicatorSpec;
export declare const int: (key: string, label: string, def: number, min?: number, max?: number, step?: number) => IndicatorInput;
export declare const flt: (key: string, label: string, def: number, min: number, max: number, step?: number) => IndicatorInput;
export declare const period: (def: number, label?: string, key?: string, max?: number) => IndicatorInput;
export declare const source: (def?: string) => IndicatorInput;
export declare const select: (key: string, label: string, def: string, options: string[]) => IndicatorInput;
export declare const bool: (key: string, label: string, def: boolean) => IndicatorInput;
export declare const line: (key: string, label: string, tone?: IndicatorOutput["tone"]) => IndicatorOutput;
export declare const hist: (key: string, label: string, tone?: IndicatorOutput["tone"]) => IndicatorOutput;
export declare const upper: (key: string, label: string) => IndicatorOutput;
export declare const lower: (key: string, label: string) => IndicatorOutput;
export declare const dots: (key: string, label: string, tone?: IndicatorOutput["tone"]) => IndicatorOutput;
export declare const zone: (key: string, label: string, tone: IndicatorOutput["tone"]) => IndicatorOutput;
export {};
