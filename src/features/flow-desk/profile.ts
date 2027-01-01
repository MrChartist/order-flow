import { MINUTE_MS, type TapeMinute } from '../../lib/orderFlow.ts';

/**
 * Where the session traded: volume by price with its value area, the average
 * price and its bands, and the market profile (time at price).
 */

/** The share of a session's volume, or time, that its value area holds. */
export const VALUE_SHARE = 0.7;

/** Rows grown out from the heaviest one, the heavier neighbour pair first, until they hold `share` of the whole. Indexes, both inclusive. */
export function valueArea(weights: readonly number[], share = VALUE_SHARE): { poc: number; low: number; high: number } | null {
  const whole = weights.reduce((sum, weight) => sum + weight, 0);
  if (!(whole > 0)) return null;
  const middle = (weights.length - 1) / 2;
  let poc = 0;
  // A tie goes to the row nearest the middle of the range.
  weights.forEach((weight, i) => { if (weight > weights[poc] || (weight === weights[poc] && Math.abs(i - middle) < Math.abs(poc - middle))) poc = i; });
  let low = poc;
  let high = poc;
  let held = weights[poc];
  while (held < whole * share && (low > 0 || high < weights.length - 1)) {
    const up = (weights[high + 1] ?? 0) + (weights[high + 2] ?? 0);
    const down = (weights[low - 1] ?? 0) + (weights[low - 2] ?? 0);
    if (low === 0 || (high < weights.length - 1 && up >= down)) { for (let k = 0; k < 2 && high < weights.length - 1; k++) held += weights[++high]; }
    else for (let k = 0; k < 2 && low > 0; k++) held += weights[--low];
  }
  return { poc, low, high };
}

export interface VolumeProfile {
  /** Height of a row in rupees, and the lowest row. */
  height: number;
  row: number;
  buys: number[];
  sells: number[];
  total: number;
  most: number;
  /** Prices: the middle of the heaviest row, and the value area's outer edges. */
  poc: number;
  vah: number;
  val: number;
  /** Rows where trade gathered, and rows price hurried through, as prices. */
  high: number[];
  thin: number[];
}

export function volumeProfile(minutes: readonly TapeMinute[], band: number, merge: number): VolumeProfile | null {
  let low = Infinity;
  let high = -Infinity;
  for (const minute of minutes) {
    if (!minute.cells.length) continue;
    low = Math.min(low, Math.floor(minute.row / merge));
    high = Math.max(high, Math.floor((minute.row + minute.cells.length / 2 - 1) / merge));
  }
  if (high < low) return null;
  const buys = new Array<number>(high - low + 1).fill(0);
  const sells = new Array<number>(high - low + 1).fill(0);
  for (const minute of minutes) {
    for (let i = 0; i < minute.cells.length; i += 2) {
      const at = Math.floor((minute.row + i / 2) / merge) - low;
      buys[at] += minute.cells[i];
      sells[at] += minute.cells[i + 1];
    }
  }
  const totals = buys.map((buy, i) => buy + sells[i]);
  const area = valueArea(totals);
  if (!area) return null;
  const height = band * merge;
  const mid = (i: number) => (low + i + 0.5) * height;
  const nodes = volumeNodes(totals);
  return {
    height, row: low, buys, sells, total: totals.reduce((sum, value) => sum + value, 0), most: totals[area.poc],
    poc: mid(area.poc), vah: (low + area.high + 1) * height, val: (low + area.low) * height, high: nodes.high.map(mid), thin: nodes.thin.map(mid),
  };
}

/** Peaks and troughs of the smoothed profile that stand clear of what is around them. */
export function volumeNodes(totals: readonly number[], most = 3): { high: number[]; thin: number[] } {
  const n = totals.length;
  if (n < 12) return { high: [], thin: [] };
  const reach = Math.max(1, Math.round(n / 40));
  const smooth = totals.map((_, i) => {
    let sum = 0;
    let weight = 0;
    for (let k = -2 * reach; k <= 2 * reach; k++) if (totals[i + k] != null) { const w = Math.exp(-(k * k) / (2 * reach * reach)); sum += totals[i + k] * w; weight += w; }
    return sum / weight;
  });
  const peak = Math.max(...smooth);
  const turns = (sign: 1 | -1) => {
    const out: Array<{ i: number; clear: number }> = [];
    for (let i = 1; i < n - 1; i++) {
      const here = smooth[i] * sign;
      if (here < smooth[i - 1] * sign || here <= smooth[i + 1] * sign) continue;
      // How far it must fall each way before something stands as far out again.
      const side = (step: number) => { let worst = here; for (let j = i + step; j >= 0 && j < n; j += step) { if (smooth[j] * sign > here) return here - worst; worst = Math.min(worst, smooth[j] * sign); } return here - worst; };
      const clear = Math.min(side(1), side(-1));
      if (clear > peak * 0.12) out.push({ i, clear });
    }
    return out.sort((a, b) => b.clear - a.clear).slice(0, most).map(item => item.i).sort((a, b) => a - b);
  };
  return { high: turns(1), thin: turns(-1) };
}

export interface VwapPoint { at: number; vwap: number; /** One standard deviation of traded prices about it. */ sd: number }

/** The session's average traded price after each minute, and how far from it trade has spread. */
export function vwapBands(minutes: readonly TapeMinute[], band: number): VwapPoint[] {
  let units = 0;
  let value = 0;
  let squares = 0;
  // Measured from the first price: squares of whole prices would swallow the differences.
  const base = minutes[0]?.open ?? 0;
  const out: VwapPoint[] = [];
  for (const minute of minutes) {
    for (let i = 0; i < minute.cells.length; i += 2) {
      const volume = minute.cells[i] + minute.cells[i + 1];
      const price = (minute.row + i / 2 + 0.5) * band - base;
      units += volume;
      value += volume * price;
      squares += volume * price * price;
    }
    if (units > 0) out.push({ at: minute.at, vwap: base + value / units, sd: Math.sqrt(Math.max(0, squares / units - (value / units) ** 2)) });
  }
  return out;
}

// ── Market profile ──────────────────────────────────────────────────────────

export const BRACKET_MINUTES = 30;
/** The first hour's range. */
export const INITIAL_MINUTES = 60;

export interface Bracket { letter: string; at: number; open: number; high: number; low: number; close: number }
export interface MarketProfile {
  height: number;
  row: number;
  /** For each row, lowest first, the brackets (by number) that traded there. */
  rows: number[][];
  brackets: Bracket[];
  poc: number;
  vah: number;
  val: number;
  initial: { high: number; low: number };
  /** Stretches only one bracket passed through, away from the session's ends. */
  singles: Array<{ low: number; high: number }>;
  /** Two or more brackets turned at the very same row: the session's end there is unfinished. */
  poorHigh: boolean;
  poorLow: boolean;
}

/** Time at price: each half hour is a letter, printed once at every price it traded. */
export function marketProfile(minutes: readonly TapeMinute[], open: number, height: number): MarketProfile | null {
  if (!minutes.length) return null;
  const rowOf = (price: number) => Math.floor(price / height + 1e-6);
  const low = rowOf(Math.min(...minutes.map(minute => minute.low)));
  const high = rowOf(Math.max(...minutes.map(minute => minute.high)));
  const rows: number[][] = Array.from({ length: high - low + 1 }, () => []);
  const brackets: Bracket[] = [];
  const initial = { high: -Infinity, low: Infinity };
  for (const minute of minutes) {
    const n = Math.floor((minute.at - open) / (BRACKET_MINUTES * MINUTE_MS));
    const at = open + n * BRACKET_MINUTES * MINUTE_MS;
    let bracket = brackets.at(-1);
    if (bracket?.at !== at) brackets.push(bracket = { letter: String.fromCharCode(65 + Math.max(0, Math.min(25, n))), at, open: minute.open, high: minute.high, low: minute.low, close: minute.close });
    bracket.high = Math.max(bracket.high, minute.high);
    bracket.low = Math.min(bracket.low, minute.low);
    bracket.close = minute.close;
    if (minute.at < open + INITIAL_MINUTES * MINUTE_MS) { initial.high = Math.max(initial.high, minute.high); initial.low = Math.min(initial.low, minute.low); }
  }
  brackets.forEach((bracket, n) => { for (let row = rowOf(bracket.low); row <= rowOf(bracket.high); row++) rows[row - low].push(n); });
  const area = valueArea(rows.map(row => row.length));
  if (!area) return null;
  const singles: MarketProfile['singles'] = [];
  let from = -1;
  rows.forEach((row, i) => {
    if (row.length === 1) { if (from < 0) from = i; return; }
    if (from > 0 && i - from >= 2) singles.push({ low: (low + from) * height, high: (low + i) * height });
    from = -1;
  });
  return {
    height, row: low, rows, brackets, poc: (low + area.poc + 0.5) * height, vah: (low + area.high + 1) * height, val: (low + area.low) * height,
    initial: Number.isFinite(initial.low) ? initial : { high: minutes[0].high, low: minutes[0].low },
    singles, poorHigh: rows[rows.length - 1].length > 1, poorLow: rows[0].length > 1,
  };
}

/** A round row height that puts a range on about `rows` rows, a whole number of the tape's own. */
export function rowsFor(range: number, band: number, rows: number): number {
  const want = range / rows / band;
  return MERGES.find(merge => merge >= want) ?? Math.ceil(want / 100) * 100;
}
export const MERGES = [1, 2, 3, 4, 5, 10, 15, 20, 25, 50, 100] as const;
