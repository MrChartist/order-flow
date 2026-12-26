import type { Core, TransformRow } from './shared.js';
/** What one `update` changed: output rows from index `from` onward are now `rows` (everything before is untouched). */
export interface TransformDelta<Out> {
    from: number;
    rows: Out[];
    /** Rows the update took back (the output had `from + removed` rows before): pop them, then append `rows`. */
    removed: number;
}
export interface IncrementalTransform<Out> {
    /** The chosen size (brick, range or lines), fixed when the transform was created. */
    readonly size: number;
    /** All output rows so far (do not modify). */
    readonly rows: readonly Out[];
    /**
     * Feed one bar. A bar with the same time as the previous one REPLACES it (its effect is undone, then the new version
     * is applied); a later time is a new bar; an older time is ignored. Never throws.
     */
    update(row: TransformRow): TransformDelta<Out>;
}
export declare function makeIncremental<Out>(core: Core<Out>, size: number, history: readonly TransformRow[]): IncrementalTransform<Out>;
