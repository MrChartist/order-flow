export interface ThemeColors {
    background: string;
    /** Axis text. */
    text: string;
    /** Secondary text (the attribution link). */
    mutedText: string;
    grid: string;
    /** Line between stacked panes. */
    paneSeparator: string;
    crosshair: string;
    /** Crosshair axis tags: fill and text. */
    tagBackground: string;
    tagText: string;
    /** Candles, bars and other marks of a rise / fall (not for text: see upText / downText). */
    up: string;
    down: string;
    /** Text and arrows of a rise / fall (legend change): at least 4.5:1 on the background. */
    upText: string;
    downText: string;
    /** Default colour of a histogram (volume): quiet ink that sits behind price. */
    volume: string;
    /** Default colour of a line series. */
    line: string;
    focusRing: string;
}
export declare const lightTheme: Readonly<ThemeColors>;
export declare const darkTheme: Readonly<ThemeColors>;
/**
 * Black or white, whichever reads better on `fill` (WCAG relative luminance). Accepts #rgb, #rrggbb and rgb()/rgba();
 * anything else gets white.
 */
export declare function readableTextOn(fill: string): string;
export declare function parseColor(c: string): [number, number, number] | null;
