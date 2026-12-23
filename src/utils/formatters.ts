const PRICE_FORMAT = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });

/**
 * Format spot prices, strike prices, and option premiums (LTP) with 2 decimal
 * places. No digit grouping — values never carry commas (UX, 05 Aug).
 */
export function fmtPrice(price: number | undefined | null): string {
  if (price === undefined || price === null || isNaN(price)) return '—';
  return PRICE_FORMAT.format(price);
}
