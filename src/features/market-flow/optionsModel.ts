import type { ContractMarket } from '../options-scanner/contractScanModel';
import { nearSeries } from './marketFlowModel';

/** One option of one underlying's nearest expiry, measured since the previous close. */
export interface OptionRow {
  id: string;
  symbol: string;
  kind: 'index' | 'stock';
  strike: number;
  side: 'CE' | 'PE';
  price: number;
  changePct: number | null;
  /** Open interest now and what was added since the previous close, in lots. */
  oiLots: number;
  addedLots: number | null;
  addedPct: number | null;
  /** What the added (or closed) positions are worth at the last price, ₹ crore, signed. */
  addedValue: number | null;
  /** Premium traded today, ₹ crore. */
  traded: number;
  /** Units traded today over the open interest at the previous close. */
  turnover: number | null;
  /** Strike against spot, %. */
  distancePct: number;
  reading: OptionReading | null;
}
export interface OptionReading { text: string; lean: 'bullish' | 'bearish' }

export type OptionPreset = 'unusual' | 'opened' | 'closed' | 'traded';
export type OptionKey = 'contract' | 'price' | 'change' | 'added' | 'reading' | 'addedPct' | 'value' | 'traded' | 'turnover' | 'oi' | 'distance';

const CRORE = 1e7;
/** Unusual: at least this many times yesterday's open interest traded, and enough money to matter. */
export const UNUSUAL_TURNOVER = 5;
export const UNUSUAL_CRORE = 1;

/**
 * Who was probably behind the change: positions opened with the price rising
 * were wanted by buyers, with it falling by writers; closed, the same the
 * other way. An inference from two figures, as every build-up is.
 */
export function readingOf(side: 'CE' | 'PE', priceChange: number | null, added: number | null): OptionReading | null {
  if (!priceChange || !added) return null;
  const up = priceChange > 0;
  const call = side === 'CE';
  const text = added > 0 ? `${call ? 'Calls' : 'Puts'} ${up ? 'bought' : 'written'}` : `${call ? 'Call' : 'Put'} ${up ? 'writers covering' : 'buyers leaving'}`;
  return { text, lean: up === call ? 'bullish' : 'bearish' };
}

/** Every option that traded today, across the names shown. */
export function optionRows(market: ContractMarket, symbols: ReadonlySet<string>, now?: number): OptionRow[] {
  const out: OptionRow[] = [];
  for (const symbol of symbols) {
    const series = nearSeries(market, symbol, now);
    if (!series || !(series.spot > 0)) continue;
    const lot = Math.max(1, series.lot);
    for (const quote of series.quotes) {
      // Untraded today: its price is an earlier session's, and says nothing of today.
      if (!(quote.volume > 0) || !(quote.ltp > 0)) continue;
      const added = quote.prevOi == null ? null : quote.oi - quote.prevOi;
      const change = quote.prevClose ? quote.ltp - quote.prevClose : null;
      out.push({
        id: `${symbol}|${quote.strike}|${quote.side}`, symbol, kind: series.kind, strike: quote.strike, side: quote.side, price: quote.ltp,
        changePct: change == null ? null : (change / quote.prevClose!) * 100,
        oiLots: quote.oi / lot, addedLots: added == null ? null : added / lot, addedPct: added != null && quote.prevOi ? (added / quote.prevOi) * 100 : null,
        addedValue: added == null ? null : (added * quote.ltp) / CRORE,
        traded: (quote.volume * (quote.avgPrice || quote.ltp)) / CRORE,
        turnover: quote.prevOi ? quote.volume / quote.prevOi : null,
        distancePct: (quote.strike / series.spot - 1) * 100,
        reading: readingOf(quote.side, change, added),
      });
    }
  }
  return out;
}

export const OPTION_VALUE: Record<OptionKey, (row: OptionRow) => number | string | null> = {
  contract: row => row.symbol, price: row => row.price, change: row => row.changePct, added: row => row.addedLots, reading: row => row.reading?.text ?? null,
  addedPct: row => row.addedPct, value: row => row.addedValue, traded: row => row.traded, turnover: row => row.turnover, oi: row => row.oiLots, distance: row => row.distancePct,
};

const PRESET: Record<OptionPreset, { fits: (row: OptionRow) => boolean; key: OptionKey; down: boolean }> = {
  unusual: { fits: row => (row.turnover ?? 0) >= UNUSUAL_TURNOVER && row.traded >= UNUSUAL_CRORE, key: 'traded', down: true },
  opened: { fits: row => (row.addedLots ?? 0) > 0, key: 'value', down: true },
  closed: { fits: row => (row.addedLots ?? 0) < 0, key: 'value', down: false },
  traded: { fits: () => true, key: 'traded', down: true },
};
export const presetSort = (preset: OptionPreset) => ({ key: PRESET[preset].key, down: PRESET[preset].down });

export interface OptionFilter { preset: OptionPreset; scope: 'all' | 'stock' | 'index'; side: 'both' | 'CE' | 'PE'; text: string; only: ReadonlySet<string> | null }

export function pickOptions(rows: readonly OptionRow[], filter: OptionFilter, sort: { key: OptionKey; down: boolean }): OptionRow[] {
  const text = filter.text.trim().toLowerCase();
  const { fits } = PRESET[filter.preset];
  const value = OPTION_VALUE[sort.key];
  return rows
    .filter(row => fits(row) && (filter.scope === 'all' || row.kind === filter.scope) && (filter.side === 'both' || row.side === filter.side)
      && (!filter.only || filter.only.has(row.symbol)) && (!text || row.symbol.toLowerCase().includes(text)))
    .sort((a, b) => {
      const x = value(a);
      const y = value(b);
      if (x == null || y == null) return Number(x == null) - Number(y == null);
      const order = typeof x === 'string' ? x.localeCompare(String(y)) : x - Number(y);
      return (sort.down ? -order : order) || b.traded - a.traded;
    });
}
