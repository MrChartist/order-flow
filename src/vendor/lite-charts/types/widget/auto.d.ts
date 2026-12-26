import { defineTerminalElement, setTerminalLoad, setTerminalModules } from './element.js';
import type { Widget, WidgetOptions } from './types.js';
export declare const EXTRAS_FILE = "chartist-lite-extras.iife.min.js";
/** Where the extras file is: `setAssetBase(url)` wins, then `data-extras` on this script tag, then this script's folder. */
export declare function setAssetBase(url: string | null): void;
/**
 * The extras file's URL: `setAssetBase(url)` (a folder) first; then the terminal tag's `data-extras` (a file URL, or
 * "off" to never load them); then the terminal file's own folder. Null when it cannot be known (the terminal was
 * injected in a way that leaves no script tag to read and nothing was set) or turned off.
 */
export declare function extrasUrl(): string | null;
/**
 * Load the extras once, however many widgets ask at the same time: one script element with `src` (no eval, no inline
 * code, so a strict CSP that allows this origin for the terminal allows it too), the terminal tag's `nonce` copied,
 * `data-extras-integrity` passed on with `crossorigin="anonymous"`. A failure is not remembered: the next use tries
 * again.
 */
export declare function loadExtras(): Promise<unknown>;
type Container = HTMLElement | string;
/** createWidget with live data and drawings available, and the extras loaded on first use (`load.extras` wins). */
export declare function createWidget(container: Container, options?: WidgetOptions): Widget;
export { defineTerminalElement, setTerminalModules, setTerminalLoad };
export * from './index.js';
