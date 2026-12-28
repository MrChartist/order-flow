import { type Pt } from '../geometry.js';
import type { ToolDefinition } from '../contract.js';
export declare const FIB_EXTENSION_LEVELS: readonly number[];
export declare const FIB_CHANNEL_LEVELS: readonly number[];
export declare const FIB_FAN_LEVELS: readonly number[];
export declare const FIB_ARC_LEVELS: readonly number[];
export declare const SPEED_FAN_LEVELS: readonly number[];
export declare const GANN_ANGLES: readonly {
    label: string;
    ratio: number;
}[];
export declare const GANN_BOX_LEVELS: readonly number[];
/** Trend-based extension: each level is C plus `ratio` times the A to B move (ratio 0 on C, 1 a full repeat). */
export declare function fibExtensionPrices(a: number, b: number, c: number, levels?: readonly number[]): number[];
/** The Fibonacci numbers 0, 1, 2, 3, 5, 8 ... (the repeated 1 dropped), `count` of them. */
export declare function fibSequence(count: number): number[];
export declare const fibExtension: ToolDefinition;
export declare const fibChannel: ToolDefinition;
export declare const fibFan: ToolDefinition;
export declare const fibSpeedFan: ToolDefinition;
export declare const fibArcs: ToolDefinition;
/** x of each time zone line: a + f * (b - a) for the Fibonacci numbers f, while inside `maxX` (at most 16). */
export declare function timeZoneXs(a: number, b: number, maxX: number, minX?: number): {
    f: number;
    x: number;
}[];
export declare const fibTimeZones: ToolDefinition;
/** Gann fan: through a, each angle's slope a multiple of the a-b slope (the person's own 1x1). Label anchor on the a-b box edge. */
export declare function gannRays(a: Pt, b: Pt): {
    label: string;
    ratio: number;
    to: Pt;
}[];
export declare const gannFan: ToolDefinition;
export declare const gannBox: ToolDefinition;
export declare const FIB_TOOLS: readonly ToolDefinition[];
