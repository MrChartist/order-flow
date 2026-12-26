import type { Time } from '../core/time.js';
import type { RowBase, SeriesDefinition } from './definition.js';
export interface KagiData extends RowBase {
    time: Time;
    open: number;
    close: number;
    high: number;
    low: number;
    startYang?: boolean;
    endYang?: boolean;
    flipAt?: number | null;
}
export interface KagiOptions {
    /** Colour of the thick (yang) line. Defaults to the theme's up colour. */
    yangColor?: string;
    /** Colour of the thin (yin) line. Defaults to the theme's down colour. */
    yinColor?: string;
    /** CSS px. Default 3. */
    yangWidth: number;
    /** CSS px. Default 1.25. */
    yinWidth: number;
}
export declare const KagiSeries: SeriesDefinition<KagiData, KagiOptions>;
