import type { ToolDefinition } from '../contract.js';
/** Change, percent, bars and screen angle of an info line, as one label. */
export declare function infoText(d: {
    points: {
        time: number;
        price: number;
    }[];
}, a: {
    x: number;
    y: number;
    l: number;
}, b: {
    x: number;
    y: number;
    l: number;
}, fmt: (p: number) => string): {
    text: string;
    dir: number;
};
export declare const infoLine: ToolDefinition;
export declare const trendAngle: ToolDefinition;
export declare const crossLine: ToolDefinition;
export declare const horizontalSegment: ToolDefinition;
export declare const LINE_TOOLS: readonly ToolDefinition[];
