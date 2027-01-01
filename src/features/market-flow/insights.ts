import type { ContractSeries } from '../options-scanner/contractScanModel';

/**
 * What an option chain says beyond its heaviest strikes. Each figure is the
 * plain market definition, from the file's own premiums and open interest.
 */
export interface OptionInsight {
  /** The strike at which option buyers as a whole would be paid least at expiry. */
  maxPain: number | null;
  /** The at-the-money call and put together, ₹: what the market charges for a move either way by expiry. */
  straddle: number | null;
  /** The straddle as % of spot: the move priced in by expiry. */
  expectedMovePct: number | null;
  /** The volatility that straddle implies, % a year (Brenner–Subrahmanyam: straddle ≈ 0.8 × spot × σ × √t). */
  atmIv: number | null;
  /** The strikes where the most call and put open interest was added since the previous close. */
  callAdded: { strike: number; units: number } | null;
  putAdded: { strike: number; units: number } | null;
}

const YEAR_MS = 365 * 24 * 60 * 60_000;
const cache = new WeakMap<ContractSeries, OptionInsight>();

export function maxPainOf(series: Pick<ContractSeries, 'quotes'>): number | null {
  const calls = new Map<number, number>();
  const puts = new Map<number, number>();
  for (const quote of series.quotes) if (quote.oi > 0) { const side = quote.side === 'CE' ? calls : puts; side.set(quote.strike, (side.get(quote.strike) ?? 0) + quote.oi); }
  const strikes = [...new Set([...calls.keys(), ...puts.keys()])].sort((a, b) => a - b);
  if (!calls.size || !puts.size) return null;
  // One pass each way: the payout to calls grows as the settlement rises, to puts as it falls.
  const pay = new Map<number, number>();
  let units = 0;
  let owed = 0;
  strikes.forEach((strike, i) => { if (i) owed += units * (strike - strikes[i - 1]); units += calls.get(strike) ?? 0; pay.set(strike, owed); });
  units = 0;
  owed = 0;
  for (let i = strikes.length - 1; i >= 0; i--) {
    if (i < strikes.length - 1) owed += units * (strikes[i + 1] - strikes[i]);
    units += puts.get(strikes[i]) ?? 0;
    pay.set(strikes[i], (pay.get(strikes[i]) ?? 0) + owed);
  }
  return strikes.reduce((best, strike) => ((pay.get(strike) ?? Infinity) < (pay.get(best) ?? Infinity) ? strike : best), strikes[0]);
}

/**
 * The price the premiums themselves were set against: strike + call − put, the
 * same at every strike (put-call parity), read where the two are closest. Live
 * it is the forward, a little off spot. In a replay, whose premiums are the
 * closing ones while spot moves through the day, it is where spot closed, and
 * measuring them against any other price makes volatility out of the gap.
 */
export function premiumLevel(pairs: Iterable<{ strike: number; call: number; put: number }>, spot: number): number {
  const close = [...pairs].filter(pair => pair.call > 0 && pair.put > 0 && Math.abs(pair.strike / spot - 1) <= 0.1)
    .sort((a, b) => Math.abs(a.call - a.put) - Math.abs(b.call - b.put)).slice(0, 3).map(pair => pair.strike + pair.call - pair.put).sort((a, b) => a - b);
  // The middle of three: one stale premium does not move it.
  return close[close.length >> 1] ?? spot;
}

export function optionInsight(series: ContractSeries): OptionInsight {
  const held = cache.get(series);
  if (held) return held;
  let nearest: number | null = null;
  const legs = new Map<number, { CE?: number; PE?: number }>();
  let callAdded: OptionInsight['callAdded'] = null;
  let putAdded: OptionInsight['putAdded'] = null;
  for (const quote of series.quotes) {
    // Only a premium traded today prices today's move.
    if (quote.ltp > 0 && quote.volume > 0) { const leg = legs.get(quote.strike) ?? {}; leg[quote.side] = quote.ltp; legs.set(quote.strike, leg); }
    if (quote.prevOi == null) continue;
    const units = quote.oi - quote.prevOi;
    if (!(units > 0)) continue;
    if (quote.side === 'CE') { if (!callAdded || units > callAdded.units) callAdded = { strike: quote.strike, units }; }
    else if (!putAdded || units > putAdded.units) putAdded = { strike: quote.strike, units };
  }
  const level = premiumLevel([...legs].map(([strike, leg]) => ({ strike, call: leg.CE ?? 0, put: leg.PE ?? 0 })), series.spot);
  for (const [strike, leg] of legs) if (leg.CE && leg.PE && (nearest == null || Math.abs(strike - level) < Math.abs(nearest - level))) nearest = strike;
  // A pair far from the money is mostly intrinsic value, not a price for the move.
  const pair = nearest != null && Math.abs(nearest / level - 1) <= 0.03 ? legs.get(nearest)! : null;
  const straddle = pair ? pair.CE! + pair.PE! : null;
  const years = (Date.parse(`${series.expiry}T15:30:00+05:30`) - series.at) / YEAR_MS;
  const expectedMovePct = straddle == null ? null : (straddle / series.spot) * 100;
  // Under a few hours the square root of time goes to nought and the figure means nothing.
  const atmIv = expectedMovePct == null || !(years > 3 / (24 * 365)) ? null : expectedMovePct / (0.8 * Math.sqrt(years));
  const insight = { maxPain: maxPainOf(series), straddle, expectedMovePct, atmIv, callAdded, putAdded };
  cache.set(series, insight);
  return insight;
}
