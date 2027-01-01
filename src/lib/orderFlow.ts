/**
 * The tape: what traded at each price, minute by minute, and what stood
 * waiting in the order book. The shapes and the adding-up, shared by the
 * server (server/flow) and the page (src/features/flow-desk), so both fold a
 * trade in the same way. It imports nothing: Node runs it as it stands.
 *
 * Prices are in rupees, quantities in units (shares, not lots), times in
 * epoch milliseconds. A price is filed under a row: row r holds every trade
 * from r × band up to, not including, (r + 1) × band.
 */

/**
 * Where a tape came from, best first:
 *   trades     every change in the day's traded volume, with its price and side, as the feed sent it
 *   estimated  one-minute candles with volume: the sides are worked out from how far price moved
 *   modelled   a replay or the demo: real or simulated prices, simulated trades and order book
 *   none       the source has neither trades nor volume
 */
export type TapeKind = 'trades' | 'estimated' | 'modelled' | 'none';

/** One trade as it reached us: [epoch ms, price, units, side]; side is 1 at the ask (a buyer in a hurry), -1 at the bid. */
export type Print = [number, number, number, number];

export interface TapeMinute {
  at: number;
  open: number;
  high: number;
  low: number;
  close: number;
  /** Units bought at the ask and sold at the bid. */
  buy: number;
  sell: number;
  /** The highest and lowest that buys less sells stood at within the minute. */
  top: number;
  bottom: number;
  prints: number;
  /** The lowest row traded, then units bought and sold for it and each row above: [buy, sell, buy, sell, …]. */
  row: number;
  cells: number[];
  /** Units bought and sold at the exact high, then at the exact low: [buy, sell, buy, sell]. An auction is finished when one side is nought. */
  ends: [number, number, number, number];
  /** Worked out from a candle, not from trades. */
  est: boolean;
}

/** One side of the book: [price, units, orders], best price first. Orders is 0 when the source has none. */
export type BookLevel = [number, number, number];
export interface Book { at: number; bids: BookLevel[]; asks: BookLevel[] }

/** The book through time, one column each DEPTH_STEP_MS: everything waiting at each row, lowest first. */
export interface DepthColumn { at: number; bid: number; ask: number; row: number; sizes: number[] }

export const MINUTE_MS = 60_000;
export const DEPTH_STEP_MS = 15_000;
/** The biggest trades of the session kept for the chart, and the latest ones for the tape. */
export const BIG_KEPT = 300;
export const RECENT_KEPT = 1000;

const BANDS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50];
/** The height of one row for a price: the round step nearest to one hundredth of a percent. */
export function bandFor(price: number): number {
  const want = Math.max(1e-9, price * 1e-4);
  return BANDS.reduce((best, band) => (Math.abs(Math.log(band / want)) < Math.abs(Math.log(best / want)) ? band : best), BANDS[0]);
}
/** The exchange's own price step for futures, near enough to lay modelled trades on. */
export const tickFor = (price: number): number => (price < 250 ? 0.01 : price < 20_000 ? 0.05 : 0.1);

export const rowOf = (price: number, band: number): number => Math.floor(price / band + 1e-6);

/** A row further than this from the minute's others is a bad print, not a trade. */
const ROWS_MOST = 4000;

export function newMinute(at: number, price: number, est = false): TapeMinute {
  return { at, open: price, high: price, low: price, close: price, buy: 0, sell: 0, top: 0, bottom: 0, prints: 0, row: 0, cells: [], ends: [0, 0, 0, 0], est };
}

/** Adds units to a row of the minute, growing it up or down as needed. */
export function addCell(minute: TapeMinute, row: number, buy: number, sell: number): boolean {
  const { cells } = minute;
  if (!cells.length) minute.row = row;
  if (Math.abs(row - minute.row) > ROWS_MOST) return false;
  while (row < minute.row) { cells.unshift(0, 0); minute.row--; }
  let at = (row - minute.row) * 2;
  while (at >= cells.length) cells.push(0, 0);
  cells[at] += buy;
  cells[++at] += sell;
  return true;
}

/**
 * Folds one trade into the minutes, in place: into the last one, or a new one
 * after it. A trade older than the last minute is left out.
 */
export function foldPrint(minutes: TapeMinute[], print: Print, band: number): TapeMinute | null {
  const [at, price, units] = print;
  if (!(price > 0) || !(units > 0)) return null;
  const start = Math.floor(at / MINUTE_MS) * MINUTE_MS;
  let minute = minutes[minutes.length - 1];
  if (minute && minute.at > start) return null;
  if (!minute || minute.at < start) {
    minute = newMinute(start, price);
    minutes.push(minute);
  }
  return addPrint(minute, print, band) ? minute : null;
}

/** Adds one trade to a stretch of them. Side 0 (nothing says who was in a hurry) is split evenly. */
export function addPrint(minute: TapeMinute, [, price, units, side]: Print, band: number): boolean {
  const buy = side > 0 ? units : side < 0 ? 0 : units / 2;
  const sell = units - buy;
  if (!addCell(minute, rowOf(price, band), buy, sell)) return false;
  const { ends } = minute;
  if (price > minute.high || !minute.prints) { ends[0] = 0; ends[1] = 0; }
  if (price < minute.low || !minute.prints) { ends[2] = 0; ends[3] = 0; }
  minute.high = Math.max(minute.high, price);
  minute.low = Math.min(minute.low, price);
  if (price === minute.high) { ends[0] += buy; ends[1] += sell; }
  if (price === minute.low) { ends[2] += buy; ends[3] += sell; }
  minute.close = price;
  minute.buy += buy;
  minute.sell += sell;
  const delta = minute.buy - minute.sell;
  minute.top = Math.max(minute.top, delta);
  minute.bottom = Math.min(minute.bottom, delta);
  minute.prints++;
  return true;
}

/** Keeps the largest trades, in time order. Returns true when this one is among them. */
export function keepBig(big: Print[], print: Print, most = BIG_KEPT): boolean {
  if (big.length < most) { big.push(print); return true; }
  let least = 0;
  for (let i = 1; i < big.length; i++) if (big[i][2] < big[least][2]) least = i;
  if (print[2] <= big[least][2]) return false;
  big.splice(least, 1);
  big.push(print);
  return true;
}

/** The book as one depth column: what waits at each row between its furthest levels. */
export function depthColumn(book: Book, band: number, at = book.at): DepthColumn | null {
  const levels = [...book.bids, ...book.asks].filter(level => level[0] > 0 && level[1] > 0);
  if (!levels.length) return null;
  const rows = levels.map(level => rowOf(level[0], band));
  const row = Math.min(...rows);
  const last = Math.max(...rows);
  if (last - row > ROWS_MOST) return null;
  const sizes = new Array<number>(last - row + 1).fill(0);
  levels.forEach((level, i) => { sizes[rows[i] - row] += level[1]; });
  return { at, bid: book.bids[0]?.[0] ?? 0, ask: book.asks[0]?.[0] ?? 0, row, sizes };
}

// ── Candles without trades ──────────────────────────────────────────────────

/** The standard normal's share below x (Abramowitz and Stegun 7.1.26). */
export function normalShare(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const tail = (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(x * x) / 2);
  return x >= 0 ? 1 - tail / 2 : tail / 2;
}

export interface VolumeCandle { at: number; close: number; open?: number; high?: number; low?: number; volume?: number; buy?: number; sell?: number }

/**
 * Minutes from candles alone, for a source that gives volume but no trades.
 * The sides are the bulk volume classification of Easley, López de Prado and
 * O'Hara (2012): buyers' share is where the minute's price change falls on a
 * normal curve as wide as the session's changes. The volume is spread evenly
 * over the minute's range. Where the candle counted its sides, they are used.
 */
export function estimateMinutes(candles: readonly VolumeCandle[], band: number): TapeMinute[] {
  const changes = candles.map((candle, i) => candle.close - (i ? candles[i - 1].close : candle.open ?? candle.close));
  const spread = Math.sqrt(changes.reduce((sum, change) => sum + change * change, 0) / Math.max(1, changes.length));
  const out: TapeMinute[] = [];
  candles.forEach((candle, i) => {
    const volume = candle.volume ?? 0;
    if (!(volume > 0) || !(candle.close > 0)) return;
    const open = candle.open ?? candles[i - 1]?.close ?? candle.close;
    const minute = newMinute(candle.at, open, true);
    minute.high = Math.max(open, candle.close, candle.high ?? 0);
    minute.low = Math.min(open, candle.close, candle.low ?? Infinity);
    minute.close = candle.close;
    const counted = (candle.buy ?? 0) + (candle.sell ?? 0);
    const share = counted > 0 ? (candle.buy ?? 0) / counted : spread > 0 ? normalShare(changes[i] / spread) : 0.5;
    const from = rowOf(minute.low, band);
    const to = Math.max(from, Math.min(from + ROWS_MOST, rowOf(minute.high, band)));
    const each = volume / (to - from + 1);
    for (let row = from; row <= to; row++) addCell(minute, row, each * share, each * (1 - share));
    minute.buy = volume * share;
    minute.sell = volume - minute.buy;
    minute.top = Math.max(0, minute.buy - minute.sell);
    minute.bottom = Math.min(0, minute.buy - minute.sell);
    out.push(minute);
  });
  return out;
}

/** Trades where they were heard, the estimate where they were not, or where less than half the minute's volume was. */
export function fillMinutes(heard: readonly TapeMinute[], estimated: readonly TapeMinute[]): TapeMinute[] {
  const held = new Map(heard.map(minute => [minute.at, minute]));
  const last = heard.at(-1)?.at ?? 0;
  for (const minute of estimated) {
    const mine = held.get(minute.at);
    if (!mine || (minute.at < last && mine.buy + mine.sell < (minute.buy + minute.sell) / 2)) held.set(minute.at, minute);
  }
  return [...held.values()].sort((a, b) => a.at - b.at);
}

// ── Over the wire ───────────────────────────────────────────────────────────

/** A minute as a row: [epoch minute, open, high, low, close, buy, sell, top, bottom, prints, est, ends, row, cells]. */
export type PackedMinute = [number, number, number, number, number, number, number, number, number, number, 0 | 1, number[], number, number[]];
/** A depth column as a row: [epoch ms, best bid, best ask, lowest row, sizes]. */
export type PackedColumn = [number, number, number, number, number[]];

const units = (value: number) => Math.round(value);
const rupees = (value: number) => Math.round(value * 100) / 100;

export const packMinute = (m: TapeMinute): PackedMinute => [
  m.at / MINUTE_MS, rupees(m.open), rupees(m.high), rupees(m.low), rupees(m.close), units(m.buy), units(m.sell), units(m.top), units(m.bottom), m.prints, m.est ? 1 : 0,
  m.ends.map(units), m.row, m.cells.map(units),
];
export const unpackMinute = (p: PackedMinute): TapeMinute => ({
  at: p[0] * MINUTE_MS, open: p[1], high: p[2], low: p[3], close: p[4], buy: p[5], sell: p[6], top: p[7], bottom: p[8], prints: p[9], est: p[10] === 1,
  ends: p[11] as TapeMinute['ends'], row: p[12], cells: p[13],
});
export const packColumn = (c: DepthColumn): PackedColumn => [c.at, rupees(c.bid), rupees(c.ask), c.row, c.sizes.map(units)];
export const unpackColumn = (p: PackedColumn): DepthColumn => ({ at: p[0], bid: p[1], ask: p[2], row: p[3], sizes: p[4] });

/** Everything about one name's tape, as the stream opens with it. */
export interface TapeSnapshot {
  schema: 1;
  symbol: string;
  session: string;
  kind: TapeKind;
  /** When it was taken, by the provider's clock. */
  at: number;
  /** The last trade counted in it: later ones come on the stream. */
  seq: number;
  band: number;
  lot: number;
  minutes: PackedMinute[];
  big: Print[];
  recent: Print[];
  depth: PackedColumn[];
  book: Book | null;
}

/**
 * A session's trades one by one, as differences so that they pack small: for
 * each, milliseconds and paise since the one before, and units, below nought
 * when sold. `even` lists those that nothing gives a side to.
 */
export interface TradesFile { schema: 1; symbol: string; session: string; /** The last trade in it, counted as the stream counts. */ seq: number; at: number[]; paise: number[]; units: number[]; even: number[] }

export function packTrades(prints: Iterable<Readonly<Print>>): Pick<TradesFile, 'at' | 'paise' | 'units' | 'even'> {
  const out = { at: [] as number[], paise: [] as number[], units: [] as number[], even: [] as number[] };
  let before = 0;
  let paid = 0;
  for (const [at, price, size, side] of prints) {
    const paise = Math.round(price * 100);
    if (!side) out.even.push(out.at.length);
    out.at.push(at - before);
    out.paise.push(paise - paid);
    out.units.push(side < 0 ? -size : size);
    before = at;
    paid = paise;
  }
  return out;
}
export function unpackTrades({ at, paise, units: sizes, even }: Pick<TradesFile, 'at' | 'paise' | 'units' | 'even'>): Print[] {
  let time = 0;
  let paid = 0;
  const out = at.map((by, i): Print => { time += by; paid += paise[i]; return [time, paid / 100, Math.abs(sizes[i]), sizes[i] < 0 ? -1 : 1]; });
  for (const i of even) if (out[i]) out[i][3] = 0;
  return out;
}

/** Where the session before this one traded, for the same future. */
export interface BeforeFile { schema: 1; symbol: string; session: string; kind: TapeKind; high: number | null; low: number | null; close: number | null; poc: number | null; vah: number | null; val: number | null }

/** One moment somewhere in the market, from `/api/flow/scan`. */
export interface ScanEvent { s: string; kind: string; at: number; price: number; tone: 1 | -1; title: string; detail: string }
export interface ScanFile { schema: 1; session: string; at: number; pending: number; events: ScanEvent[] }

/** What happened since: the trades after `from`, the book as it stands, and any minutes worked out again. */
export interface TapeUpdate { at: number; from: number; prints: Print[]; book?: Book | null; minutes?: PackedMinute[] }

/** One name in `/api/flow`: units bought and sold over the day, the last hour and the last 15 minutes, and how the two have run since the open. */
export interface FlowTotal {
  s: string;
  kind: TapeKind;
  price: number;
  day: [number, number];
  hour: [number, number];
  quarter: [number, number];
  /** Bought and sold in the session's largest trades. */
  big: [number, number];
  /** Buys less sells since the open, in lots, every quarter of an hour; and the volume likewise. */
  run: number[];
  vol?: number[];
}
export interface FlowTotalsFile { schema: 1; session: string; at: number; pending: number; totals: FlowTotal[] }
