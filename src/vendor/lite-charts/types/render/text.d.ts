export declare class TextPainter {
    private family;
    private size;
    private widths;
    private digitW;
    private ctx;
    constructor(ctx: CanvasRenderingContext2D);
    setFont(family: string, size: number): void;
    fontSize(): number;
    font(weight: number): string;
    /** Width in CSS px of `text` at `weight`, tabular figures. Cached. */
    measure(text: string, weight?: number): number;
    /** Natural width of a run, with the font already set on the context. Cached. */
    private runWidth;
    /**
     * Baseline offset that puts the middle of the figures (digit top to baseline) on `y`. 'middle' centres the em box,
     * which sits a pixel or so low or high depending on the font; the figures' own ink is what must look centred in a tag.
     */
    private baselineShift;
    private digitWidth;
    /**
     * Draw `text` with tabular figures. The context must already carry the CSS-px transform. `x` is the left edge,
     * centre or right edge per `align`; `y` is where the middle of the figures lands (digits look centred in a tag at
     * every DPR).
     */
    draw(text: string, x: number, y: number, color: string, weight?: number, align?: 'left' | 'center' | 'right'): void;
}
