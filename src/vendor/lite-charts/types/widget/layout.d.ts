export interface BarItem {
    id: string;
    /** CSS px the item takes, gap included. */
    width: number;
    /** Higher stays longer. Items at or above `KEEP` never collapse. */
    priority: number;
}
export declare const KEEP = 1000;
/**
 * Items that fit in `available` px, dropping the lowest priority first (ties: the later item goes first). When anything
 * is dropped, `moreWidth` px are reserved for the More button. Order is kept.
 */
export declare function collapseBar(items: readonly BarItem[], available: number, moreWidth: number): {
    visible: string[];
    overflow: string[];
};
/** Menus become bottom sheets at phone width or on a narrow coarse pointer. */
export declare function useSheets(width: number, coarse: boolean): boolean;
