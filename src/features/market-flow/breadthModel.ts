import type { FlowStock } from './marketFlowModel';

const MINUTE = 60_000;
/** A stock counts as up or down past this move since the previous close, %: the board's own floor for the day. */
export const BREADTH_FLOOR = 0.5;
export interface BreadthPoint { at: number; up: number; down: number }

/** How many stocks (indices left out) stood up and down at the end of each minute of the session. */
export function breadthOf(stocks: ReadonlyArray<Pick<FlowStock, 'kind' | 'futDay' | 'candles'>>): BreadthPoint[] {
  const read = stocks.filter(stock => stock.kind === 'stock' && stock.futDay && stock.candles.length > 0);
  if (!read.length) return [];
  let first = Infinity;
  let last = 0;
  for (const { candles } of read) { first = Math.min(first, candles[0].at); last = Math.max(last, candles[candles.length - 1].at); }
  const out = Array.from({ length: Math.round((last - first) / MINUTE) + 1 }, (_, i) => ({ at: first + (i + 1) * MINUTE, up: 0, down: 0 }));
  for (const { candles, futDay } of read) {
    let next = 0;
    let side = 0;
    for (let i = 0; i < out.length; i++) {
      // A minute without a trade keeps the last price.
      while (next < candles.length && candles[next].at < out[i].at) { const move = (candles[next++].close / futDay!.priceFrom - 1) * 100; side = move >= BREADTH_FLOOR ? 1 : move <= -BREADTH_FLOOR ? -1 : 0; }
      if (side > 0) out[i].up++; else if (side < 0) out[i].down++;
    }
  }
  return out;
}
