export type Attrs = Record<string, string | number | boolean | undefined | null>;
export declare function h<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, cls?: string, attrs?: Attrs, kids?: (Node | string | null | undefined)[]): HTMLElementTagNameMap[K];
/** A button: icon and/or text; `label` is its accessible name and tooltip. */
export declare function btn(doc: Document, opts: {
    icon?: string;
    text?: string;
    label: string;
    cls?: string;
    attrs?: Attrs;
    onClick?: (ev: MouseEvent) => void;
    iconPx?: number;
}): HTMLButtonElement;
export interface LayerOptions {
    /** The control that opened it (focus returns there). */
    opener?: HTMLElement | null;
    /** 'menu': arrow keys move between items; 'dialog': Tab is trapped. */
    kind: 'menu' | 'dialog';
    /** Bottom sheet (phones) instead of a popover. */
    sheet?: boolean;
    /** A dimmed scrim behind (dialogs and sheets). */
    scrim?: boolean;
    onClose?: () => void;
    /** Element to focus first. */
    focus?: HTMLElement | null;
}
/** The open menus and dialogs of one widget, topmost last. */
export declare class Layers {
    private host;
    private root;
    private stack;
    constructor(host: HTMLElement, root: ShadowRoot);
    get open(): boolean;
    top(): HTMLElement | null;
    /** Show `el` (already filled) as a layer. Returns a function that closes it. */
    push(el: HTMLElement, opts: LayerOptions): (returnFocus?: boolean) => void;
    /** A press outside the topmost popover (no scrim) closes it. Called from the widget's pointerdown listener. */
    pointerDown(path: EventTarget[]): void;
    closeAll(returnFocus?: boolean): void;
    private key;
}
type El = HTMLElement;
/** Place a popover under (or above) `anchor`, inside `box` (both in client px), with an 8 px margin. */
export declare function placePopover(el: El, anchor: DOMRect, box: DOMRect, prefer?: 'below' | 'above', align?: 'start' | 'end'): void;
export {};
