import type { ChartApi } from '../../api.js';
import type { Removable, UiState } from './common.js';
import type { RangeKey, ResolvedRange } from './range.js';
export interface RangeChange extends ResolvedRange {
    key: RangeKey;
}
export interface RangeSwitcherOptions {
    /** Default all nine: 1D 5D 1M 3M 6M YTD 1Y 5Y All. */
    ranges: readonly RangeKey[];
    /** Called when the user picks a range (not for `select()` made in code). */
    onChange?: (key: RangeKey, range: RangeChange) => void;
    /** Where it sits over the plot. Default 'bottom-left'. Ignored with `container`. */
    position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
    /** Mount it in your own element instead of over the chart. */
    container?: HTMLElement;
    /** Accessible name of the group. Default 'Visible range'. */
    label: string;
}
export interface RangeSwitcherHandle extends Removable {
    /** Show a range (like a user click without `onChange`); null clears the selection. */
    select(key: RangeKey | null): void;
    selected(): RangeKey | null;
    applyOptions(options: Partial<RangeSwitcherOptions>): void;
}
/** Index to focus after `key` in a group of `n` (wrapping), or -1 when the key moves nothing. Pure. */
export declare function nextIndex(key: string, index: number, n: number): number;
/** Label, track, thumb and unselected-label colours for a theme, solid so they read over candles. */
export declare function switcherColors(ui: Pick<UiState, 'colors' | 'dark'>): {
    track: string;
    thumb: string;
    label: string;
    selected: string;
};
export declare function createRangeSwitcher(chart: ChartApi, options?: Partial<RangeSwitcherOptions>): RangeSwitcherHandle;
