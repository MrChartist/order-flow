/** The address of the desk as a page of its own: the board's address with `?desk=SYMBOL`. */
const KEY = 'desk';

export const deskLink = (symbol: string): string => `?${KEY}=${encodeURIComponent(symbol)}`;

/** The name whose desk the address asks for; null is anything else. */
export function deskInAddress(search: string = window.location.search): string | null {
  return new URLSearchParams(search).get(KEY)?.trim().toUpperCase() || null;
}
