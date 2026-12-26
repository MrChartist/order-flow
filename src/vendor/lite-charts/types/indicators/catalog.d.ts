import type { IndicatorSpec } from './catalog-kit.js';
export type { IndicatorCategory, IndicatorInput, IndicatorOutput, IndicatorParams, IndicatorResult, IndicatorSpec, IndicatorZone, InputValue, } from './catalog-kit.js';
export { legendLabel, resolveParams } from './catalog-kit.js';
/** Every indicator, by category: trend, momentum, volatility, volume, other. */
export declare const INDICATORS: IndicatorSpec[];
/** The spec with this id, or undefined. */
export declare function getIndicator(id: string): IndicatorSpec | undefined;
