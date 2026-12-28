import type { Anchor } from './period.js';
import type { IndicatorRow } from './shared.js';
export interface LevelOptions {
    /** The period the levels come from. 'auto' (default) follows the bar spacing: intraday bars use the previous day,
     *  daily bars the previous week, weekly bars the previous month, monthly bars the previous year. */
    period?: 'auto' | Anchor;
    /** IANA zone that defines a day. Default 'UTC'. */
    zone?: string;
}
export interface LevelInput {
    keys: number[];
    hi: number[];
    lo: number[];
    cl: number[];
}
export declare function levelInput(rows: readonly IndicatorRow[], o: LevelOptions): LevelInput;
