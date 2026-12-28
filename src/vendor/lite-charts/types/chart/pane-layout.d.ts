export interface PaneBox {
    top: number;
    height: number;
}
export declare function layoutPanes(stretch: readonly number[], total: number, separator: number, minHeight: number): PaneBox[];
/**
 * Move the separator below pane `i` by `dy` px (positive = down): pane i grows, pane i + 1 shrinks by the same
 * amount, neither below `minHeight`. Returns the new heights (the input is not changed).
 */
export declare function moveSeparator(heights: readonly number[], i: number, dy: number, minHeight: number): number[];
/** The pane index at chart y (CSS px), or -1 when y falls on a separator or outside the panes. */
export declare function paneAt(boxes: readonly PaneBox[], y: number): number;
/**
 * The stretch factor that gives pane `i` a height of `px` while the other panes keep their factors (all heights
 * proportional to factors over `avail` px).
 */
export declare function stretchForHeight(stretch: readonly number[], i: number, px: number, avail: number): number;
