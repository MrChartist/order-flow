import type { ContractSeries } from '../options-scanner/contractScanModel';
import { normalShare } from '@/lib/orderFlow';
import { premiumLevel } from '../market-flow/insights';

/**
 * Where option positions may push the price. Each strike's gamma times its
 * open interest is how much its hedgers must trade for a 1% move. The usual
 * convention decides the sign: dealers are taken to be long the calls and
 * short the puts. That is an assumption, not a record: nobody publishes who
 * holds what.
 */
export interface StrikeRow {
  strike: number;
  call: number;
  put: number;
  /** Open interest added since the previous close, units; null when the source has no previous figure. */
  callAdded: number | null;
  putAdded: number | null;
  /** Implied volatility, % a year, from the strike's out-of-the-money option. */
  iv: number | null;
  /** ₹ crore of futures the hedgers must trade for a 1% move: above nought they lean against it, below they go with it. */
  gamma: number;
}
export interface GammaReading {
  rows: StrikeRow[];
  spot: number;
  /** All strikes together, ₹ crore a 1% move. */
  net: number;
  /** The price where the total changes sign; null when it does not within 6% of spot. */
  flip: number | null;
  callWall: number | null;
  putWall: number | null;
  years: number;
}

const YEAR_MS = 365 * 86_400_000;
const CRORE = 1e7;
const density = (x: number) => Math.exp(-(x * x) / 2) / Math.sqrt(2 * Math.PI);

/** Black-Scholes at no interest: premium and gamma. `vol` is a share (0.14 for 14%). */
export function blackScholes(spot: number, strike: number, years: number, vol: number, call: boolean): { price: number; gamma: number } {
  const root = vol * Math.sqrt(years);
  const d1 = (Math.log(spot / strike) + (vol * vol * years) / 2) / root;
  const d2 = d1 - root;
  const price = call ? spot * normalShare(d1) - strike * normalShare(d2) : strike * normalShare(-d2) - spot * normalShare(-d1);
  return { price, gamma: density(d1) / (spot * root) };
}

/** The volatility that gives a premium; null when none between 1% and 300% does. */
export function impliedVol(price: number, spot: number, strike: number, years: number, call: boolean): number | null {
  if (!(price > 0) || !(years > 0)) return null;
  let low = 0.01;
  let high = 3;
  if (blackScholes(spot, strike, years, low, call).price > price || blackScholes(spot, strike, years, high, call).price < price) return null;
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (blackScholes(spot, strike, years, mid, call).price > price) high = mid; else low = mid;
  }
  return (low + high) / 2;
}

const readings = new WeakMap<ContractSeries, GammaReading | null>();
export function gammaReading(series: ContractSeries): GammaReading | null {
  if (readings.has(series)) return readings.get(series)!;
  const made = readGamma(series);
  readings.set(series, made);
  return made;
}

function readGamma(series: ContractSeries): GammaReading | null {
  const { spot } = series;
  // On expiry day's last hours gamma goes to infinity at spot; an hour's worth of time keeps it finite.
  const years = Math.max((Date.parse(`${series.expiry}T15:30:00+05:30`) - series.at) / YEAR_MS, 1 / (365 * 24));
  const strikes = new Map<number, StrikeRow & { callPrice: number; putPrice: number; callIv: number | null; putIv: number | null }>();
  for (const quote of series.quotes) {
    const row = strikes.get(quote.strike) ?? { strike: quote.strike, call: 0, put: 0, callAdded: null, putAdded: null, iv: null, gamma: 0, callPrice: 0, putPrice: 0, callIv: null, putIv: null };
    const added = quote.prevOi == null ? null : quote.oi - quote.prevOi;
    const fresh = quote.volume > 0 ? quote.ltp : 0;
    if (quote.side === 'CE') Object.assign(row, { call: quote.oi, callAdded: added, callPrice: fresh, callIv: quote.iv }); else Object.assign(row, { put: quote.oi, putAdded: added, putPrice: fresh, putIv: quote.iv });
    strikes.set(quote.strike, row);
  }
  const all = [...strikes.values()].sort((a, b) => a.strike - b.strike);
  if (!all.length) return null;
  // Volatility is read against the price the premiums were set at; gamma below, at spot as it is.
  const level = premiumLevel(all.map(row => ({ strike: row.strike, call: row.callPrice, put: row.putPrice })), spot);
  for (const row of all) {
    const call = row.strike >= level;
    const given = call ? row.callIv : row.putIv;
    const found = impliedVol(call ? row.callPrice : row.putPrice, level, row.strike, years, call);
    row.iv = given != null && given > 0 ? given : found != null ? found * 100 : null;
  }
  // A strike nobody traded today takes the volatility of the nearest that was.
  const known = all.filter(row => row.iv != null);
  if (!known.length) return null;
  const ivAt = (strike: number) => known.reduce((best, row) => (Math.abs(row.strike - strike) < Math.abs(best.strike - strike) ? row : best)).iv! / 100;
  const vols = all.map(row => (row.iv != null ? row.iv / 100 : ivAt(row.strike)));
  const at = (price: number) => all.map((row, i) => (row.call - row.put) * blackScholes(price, row.strike, years, vols[i], true).gamma * price * price * 0.01 / CRORE);
  at(spot).forEach((value, i) => { all[i].gamma = value; });
  const net = all.reduce((sum, row) => sum + row.gamma, 0);
  const sum = (price: number) => at(price).reduce((a, b) => a + b, 0);
  // The crossing nearest to spot, out to 6% either side.
  let flip: number | null = null;
  const STEPS = 48;
  for (let k = 1; k <= STEPS && flip == null; k++) {
    for (const way of [1, -1]) {
      const a = spot * (1 + way * 0.06 * ((k - 1) / STEPS));
      const b = spot * (1 + way * 0.06 * (k / STEPS));
      const [from, to] = [sum(a), sum(b)];
      if (from === 0 || from * to >= 0) continue;
      flip = a + (b - a) * (from / (from - to));
      break;
    }
  }
  const heaviest = (value: (row: StrikeRow) => number) => { const best = all.reduce((a, b) => (value(b) > value(a) ? b : a)); return value(best) > 0 ? best.strike : null; };
  return {
    rows: all.map(({ strike, call, put, callAdded, putAdded, iv, gamma }) => ({ strike, call, put, callAdded, putAdded, iv, gamma })),
    spot, net, flip, callWall: heaviest(row => row.call), putWall: heaviest(row => row.put), years,
  };
}
