import type { FullCandle } from './feed';

export interface Bar { at: number; open: number; high: number; low: number; close: number; volume: number; oi: number; delta: number | null; vwap: number | null }
const MINUTE = 60_000;

/** One-minute candles as bars of `span` minutes counted from the open, with the session's running average price and running buy-minus-sell. */
export function barsOf(candles: readonly FullCandle[], span: number, open: number): Bar[] {
  const out: Bar[] = [];
  let units = 0;
  let paid = 0;
  let delta = 0;
  let heard = false;
  for (const candle of candles) {
    const volume = candle.volume ?? 0;
    units += volume;
    paid += volume * ((candle.high + candle.low + candle.close) / 3);
    if (candle.buy || candle.sell) { heard = true; delta += (candle.buy ?? 0) - (candle.sell ?? 0); }
    const at = open + Math.floor((candle.at - open) / (span * MINUTE)) * span * MINUTE;
    let bar = out.at(-1);
    if (!bar || bar.at !== at) {
      bar = { at, open: candle.open, high: candle.high, low: candle.low, close: candle.close, volume: 0, oi: candle.oi, delta: null, vwap: null };
      out.push(bar);
    }
    bar.high = Math.max(bar.high, candle.high);
    bar.low = Math.min(bar.low, candle.low);
    bar.close = candle.close;
    bar.oi = candle.oi;
    bar.volume += volume;
    bar.vwap = units > 0 ? paid / units : null;
    bar.delta = heard ? delta : null;
  }
  return out;
}
