/** The address of one name's chart as a page of its own: the board's address with `?chart=SYMBOL`. */
const KEY = 'chart';

export const chartLink = (symbol: string): string => `?${KEY}=${encodeURIComponent(symbol)}`;

/** The name whose chart the address asks for; null is the board. */
export function chartInAddress(search: string = window.location.search): string | null {
  return new URLSearchParams(search).get(KEY)?.trim().toUpperCase() || null;
}
