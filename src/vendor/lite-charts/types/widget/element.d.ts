import type { WidgetModules, WidgetOptions } from './types.js';
/** Modules every terminal element gets (the one-tag build passes live and drawings here). */
export declare function setTerminalModules(m: WidgetModules): void;
/** Loaders every terminal element gets (the one-tag build passes the extras' loader here: loaded on first use). */
export declare function setTerminalLoad(l: WidgetOptions['load']): void;
/** Widget options from the element's attributes (pure apart from the getter). */
export declare function terminalOptions(get: (name: string) => string | null, has: (name: string) => boolean): WidgetOptions;
export declare function defineTerminalElement(tagName?: string): CustomElementConstructor | null;
