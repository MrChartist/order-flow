/** How to read a row. `first` / `last` default to `low` / `high` readers when omitted. */
export interface ColumnAccess<R> {
    high(row: R): number;
    low(row: R): number;
    /** Value of the column's first row (open of a candle, value of a line). */
    first?(row: R): number;
    /** Value of the column's last row (close of a candle, value of a line). */
    last?(row: R): number;
}
/** Columns in left-to-right order; arrays are valid in [0, count). */
export interface Columns {
    count: number;
    /** Device-pixel column (integer x of its left edge). */
    x: Float64Array;
    high: Float64Array;
    low: Float64Array;
    first: Float64Array;
    last: Float64Array;
    /** Number of rows folded into each column. */
    rows: Int32Array;
}
export declare function createColumns(capacity?: number): Columns;
/**
 * Fold rows `from..to` (null rows skipped; rows whose high or low is not finite skipped) into device-pixel columns,
 * where `x(i)` is row i's centre in device px. Writes into `out` (default: one shared buffer, valid until the next
 * call that uses it) and returns it. No allocation once the buffer is large enough.
 */
export declare function decimateColumns<R>(rows: readonly (R | null)[], from: number, to: number, x: (i: number) => number, acc: ColumnAccess<R>, out?: Columns): Columns;
