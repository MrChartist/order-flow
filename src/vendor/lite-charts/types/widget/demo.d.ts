import type { SymbolInfo, WidgetBar } from './types.js';
/** Pairs the live module streams from public exchange APIs (each checked against the providers' endpoints). */
export declare const CRYPTO_SYMBOLS: readonly SymbolInfo[];
/** `count` bars ending at `endSec` (aligned to the interval), a calm random walk with volume. */
export declare function demoBars(symbol: string, interval: string, count?: number, endSec?: number): WidgetBar[];
