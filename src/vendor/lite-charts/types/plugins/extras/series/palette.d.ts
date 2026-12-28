import type { ThemeColors } from '../../../core/theme.js';
/** True when a colour is dark (perceived luminance under 50%). */
export declare function isDarkBackground(color: string): boolean;
/**
 * Six distinct series colours for a theme, none purple, each at least 4.5:1 against the background: amber, teal, olive, slate, rose, green (the first four carry no up / down meaning).
 */
export declare function seriesPalette(colors: Readonly<ThemeColors>): string[];
/** `color` with its alpha set; unchanged when it cannot be parsed. */
export declare function alphaOf(color: string, alpha: number): string;
