/** Properties a host page commonly sets on every div, canvas or link; reset on each element the chart creates. */
export declare const BASE_RESET: Readonly<Record<string, string>>;
/** Write `props` (kebab-case names) as important inline styles. */
export declare function css(el: {
    style: CSSStyleDeclaration;
}, props: Readonly<Record<string, string>>): void;
/** Reset an element, then write `props`. */
export declare function cssReset(el: {
    style: CSSStyleDeclaration;
}, props?: Readonly<Record<string, string>>): void;
