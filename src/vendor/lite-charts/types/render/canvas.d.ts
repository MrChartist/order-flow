/** The pure size rule: the backing store for a CSS length. */
export declare function backingStoreSize(css: number, dpr: number, reported: number | null): number;
export declare class CanvasLayer {
    readonly canvas: HTMLCanvasElement;
    readonly ctx: CanvasRenderingContext2D;
    cssW: number;
    cssH: number;
    /** Device pixels per CSS pixel, horizontally and vertically (equal except by a rounding hair). */
    hpr: number;
    vpr: number;
    private reportedW;
    private reportedH;
    private reportedForW;
    private reportedForH;
    private observer;
    constructor(doc: Document, onDeviceResize: () => void);
    /** Size the canvas; returns true when the backing store changed (its content is then cleared). */
    resize(cssW: number, cssH: number, dpr: number): boolean;
    destroy(): void;
}
