/**
 * Which terminal widget a component is rendered inside, if any.
 *
 * A workspace page keeps its choices (view, window, columns, overlays) under
 * fixed localStorage keys and owns a few fixed element ids. That is right for a
 * route, where one copy exists. The terminal can show several widgets that are
 * built from the same page — Open Interest as a profile, as a change view and
 * as a strike PCR — and each must remember its own choices and keep its own ids.
 *
 * The terminal wraps every widget in `WidgetScopeContext` with the widget's
 * type as the scope. Outside it (the routes) the scope is null and every key
 * and id is exactly what it always was, so a route is byte-for-byte unchanged.
 */

import { createContext, useContext } from 'react';

export const WidgetScopeContext = createContext<string | null>(null);

/** The scope of the widget this component sits in, or null on a route. */
export function useWidgetScope(): string | null {
  return useContext(WidgetScopeContext);
}

/** Marks a storage key as one widget's own. A route's key (no scope) is returned unchanged. */
export function scopedKey(key: string, scope: string | null): string {
  return scope ? `${key}@tw:${scope}` : key;
}

/** `scopedKey` for the widget this component sits in. */
export function useScopedKey(key: string): string {
  return scopedKey(key, useWidgetScope());
}
