import { type BrickRow, type PriceSource, type SizeSpec, type TransformRow } from './shared.js';
export interface PointFigureRow extends BrickRow {
    /** true for an X column (rising), false for an O column. */
    up: boolean;
}
export interface PointFigureOptions {
    /** Box size: a price amount, `{ atr: period }`, `{ percent }`. Default: about 60 boxes across the data. */
    box?: SizeSpec;
    /** Boxes of reversal. Default 3; a whole number from 1 to 20. */
    reversal?: number;
    /** Price a bar contributes. Default 'close'. */
    source?: PriceSource;
}
export interface PointFigureResult {
    rows: PointFigureRow[];
    /** The box size used. */
    box: number;
    /** The reversal, in boxes. */
    reversal: number;
}
export declare function pointFigure(rows: readonly TransformRow[], options?: PointFigureOptions): PointFigureResult;
