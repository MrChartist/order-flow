import type { Time } from '../core/time.js';
import type { ChartPrimitive } from './primitive.js';
import type { PrimitiveOwner } from './price-line.js';
export interface PriceZone {
    /** The bar the box starts on. */
    from: Time;
    /** The bar it ends on; null or absent runs on to the right edge. */
    to?: Time | null;
    top: number;
    bottom: number;
    color: string;
    /** Written inside the box when it fits. */
    text?: string;
    /** Drawn fainter with a dashed edge: used up, broken. */
    faded?: boolean;
}
export interface ZonesHandle {
    setZones(zones: readonly PriceZone[]): void;
    zones(): readonly PriceZone[];
    remove(): void;
}
/** The primitive alone, reading its zones on every paint (the widget's indicators use it). */
export declare function zonesPrimitive(read: () => readonly PriceZone[]): ChartPrimitive;
/** Draw `zones` on a series (or a pane); prices map through its scale. */
export declare function createZones(series: PrimitiveOwner, zones?: readonly PriceZone[]): ZonesHandle;
