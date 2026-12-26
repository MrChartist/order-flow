import type { ChartApi } from '../../api.js';
import type { Removable } from './common.js';
export interface GoToRealtimeOptions {
    /** Distance in CSS px from the plot's right edge and from the top pane's bottom edge. Default 12 and 12. */
    right: number;
    bottom: number;
    /** Accessible name. Default 'Go to the latest bar'. */
    label: string;
}
export interface GoToRealtimeHandle extends Removable {
    applyOptions(options: Partial<GoToRealtimeOptions>): void;
    /** True while the button is showing. */
    visible(): boolean;
}
/** The newest bar is out of view once its centre has left the plot (the core's `isAtRealTime()` rule, as a pure function). */
export declare function newestBarHidden(scrollPosition: number): boolean;
export declare function createGoToRealtimeButton(chart: ChartApi, options?: Partial<GoToRealtimeOptions>): GoToRealtimeHandle;
