/**
 * A future's session as minutes: the shapes and the adding-together of its
 * listed months. Shared by the page and the server (server/index.mjs builds
 * the whole-market futures file with it), so it imports nothing: Node runs it
 * as it stands.
 */

/** One 1-minute candle of the future: its start, closing price (₹) and open interest (units). The rest when the source has it. */
export interface FuturesCandle {
  at: number;
  close: number;
  oi: number;
  open?: number;
  high?: number;
  low?: number;
  /** Units traded in the minute. */
  volume?: number;
  /** Units traded at the ask (buyers lifting) and at the bid (sellers hitting), when the source streams ticks. */
  buy?: number;
  sell?: number;
}

export interface FuturesSeries {
  symbol: string;
  /** Expiry of the future whose price is read: the nearest listed on or after the session. */
  contractDate: string;
  /** Every futures month whose open interest is added, nearest first. */
  months: string[];
  /** Previous session's near-month close and all-months open interest, the Day window's base. */
  prevClose: number | null;
  prevOi: number | null;
  /** The session's 1-minute candles, oldest first: near-month close, all-months open interest. */
  candles: FuturesCandle[];
}

/** One listed futures month as read: its previous session and its 1-minute candles. */
export interface FuturesMonth { date: string; prevClose: number | null; prevOi: number | null; candles: FuturesCandle[] }

/**
 * Adds the months together, minute by minute on the near month's candles. A
 * month with no print yet in a minute counts its last open interest — its
 * previous session's before its first candle — as the exchange's open
 * interest stays put until it changes.
 */
export function combineMonths(symbol: string, months: readonly FuturesMonth[]): FuturesSeries | null {
  const near = months[0];
  if (!near) return null;
  const others = months.slice(1).map(month => ({ ...month, cursor: -1 }));
  const candles = near.candles.map(candle => {
    let oi = candle.oi;
    for (const month of others) {
      while (month.cursor + 1 < month.candles.length && month.candles[month.cursor + 1].at <= candle.at) month.cursor++;
      oi += month.cursor >= 0 ? month.candles[month.cursor].oi : month.prevOi ?? 0;
    }
    return { ...candle, oi };
  });
  // A month listed today has no previous session: it held nothing then.
  const prevOi = near.prevOi == null ? null : months.reduce((sum, month) => sum + (month.prevOi ?? 0), 0);
  return { symbol, contractDate: near.date, months: months.map(month => month.date), prevClose: near.prevClose, prevOi, candles };
}

// ── The whole market's futures in one file ──────────────────────────────────

/**
 * One series, packed: minutes, prices, open interest and volume each as a
 * first value and then differences, in paise and units. A session's prices
 * differ by a few paise a minute, so 217 names compress to a few hundred KB
 * and arrive in one answer instead of 217.
 */
export interface PackedSeries {
  s: string;
  d: string;
  m: string[];
  pc: number | null;
  po: number | null;
  /** Epoch minute of the first candle, then minute steps. */
  t: number[];
  c: number[];
  o: number[];
  /** Units a minute; absent when the source has no volume. */
  v?: number[];
}

/** `/api/futures`: every series that changed since the version asked for; `none` are the names with no future listed. */
export interface FuturesFile { schema: 1; session: string; at: number; version: number; series: PackedSeries[]; none: string[]; failed: string[]; pending: number }

const MINUTE = 60_000;
const steps = (values: number[]) => values.map((value, i) => (i ? value - values[i - 1] : value));
const sums = (values: readonly number[]) => { let sum = 0; return values.map(value => (sum += value)); };

export function packSeries(series: FuturesSeries): PackedSeries {
  const { candles } = series;
  return {
    s: series.symbol, d: series.contractDate, m: series.months, pc: series.prevClose, po: series.prevOi,
    t: steps(candles.map(candle => Math.round(candle.at / MINUTE))),
    c: steps(candles.map(candle => Math.round(candle.close * 100))),
    o: steps(candles.map(candle => Math.round(candle.oi))),
    ...(candles.some(candle => candle.volume != null) ? { v: candles.map(candle => Math.round(candle.volume ?? 0)) } : {}),
  };
}

export function unpackSeries(packed: PackedSeries): FuturesSeries {
  const t = sums(packed.t);
  const c = sums(packed.c);
  const o = sums(packed.o);
  return {
    symbol: packed.s, contractDate: packed.d, months: packed.m, prevClose: packed.pc, prevOi: packed.po,
    candles: t.map((minute, i) => ({ at: minute * MINUTE, close: c[i] / 100, oi: o[i], ...(packed.v ? { volume: packed.v[i] } : {}) })),
  };
}

// ── Live ticks ──────────────────────────────────────────────────────────────

/**
 * One underlying's latest reading, as the server's stream sends it:
 *   [symbol, epoch ms, near price, all-months OI, near volume today, spot,
 *    total bid quantity, total ask quantity, units bought at the ask, units sold at the bid,
 *    session average price, how many months the OI adds together]
 */
export type LiveTick = [string, number, number, number, number, number, number, number, number, number, number, number];

/** A tick's own answer to "who is pressing", 0–1 (0.5 even), and the rest of what the figures beside a name need. */
export interface LiveBook {
  /** Buyers' share of the quantity waiting in the order book. */
  bidShare: number | null;
  /** Buyers' share of the quantity traded since the server began listening: lifted at the ask against hit at the bid. */
  buyShare: number | null;
  vwap: number | null;
  volume: number;
}
export function bookOf(tick: LiveTick | undefined): LiveBook | null {
  if (!tick) return null;
  const share = (a: number, b: number) => (a + b > 0 ? a / (a + b) : null);
  return { bidShare: share(tick[6], tick[7]), buyShare: share(tick[8], tick[9]), vwap: tick[10] > 0 ? tick[10] : null, volume: tick[4] };
}

/** A series with a tick folded in: the forming minute is replaced, a new minute appended. Never mutates; returns the same series when nothing moved. */
export function applyTick(series: FuturesSeries, tick: LiveTick): FuturesSeries {
  const [, at, price] = tick;
  if (!(price > 0)) return series;
  const minute = Math.floor(at / MINUTE) * MINUTE;
  const { candles } = series;
  const last = candles.at(-1);
  if (last && last.at > minute) return series;
  // Open interest over a different set of months is not comparable: the price still counts, the OI waits for the next file.
  const oi = tick[11] === series.months.length || !last ? tick[3] : last.oi;
  if (last && last.at === minute) {
    if (last.close === price && last.oi === oi) return series;
    const next = candles.slice(0, -1);
    next.push({ ...last, close: price, oi });
    return { ...series, candles: next };
  }
  return { ...series, candles: [...candles, { at: minute, close: price, oi }] };
}

/** A series as it stood at `cut`: only the minutes finished by then. */
export function cutSeries(series: FuturesSeries, cut: number): FuturesSeries {
  const { candles } = series;
  let lo = 0;
  let hi = candles.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (candles[mid].at + MINUTE <= cut) lo = mid + 1; else hi = mid; }
  return lo === candles.length ? series : { ...series, candles: candles.slice(0, lo) };
}
