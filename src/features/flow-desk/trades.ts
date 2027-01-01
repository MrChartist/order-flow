import { MINUTE_MS, type Print, type TapeMinute } from '../../lib/orderFlow.ts';

/**
 * What single trades tell that minutes cannot: who trades large and who trades
 * small, and when somebody takes every offer in a row.
 */

export interface SizePoint { at: number; /** Buys less sells since the open, units. */ small: number; large: number }
export interface SizeSplit {
  points: SizePoint[];
  /** A small trade is at most this many units, a large one at least that many. */
  small: number;
  large: number;
}

/**
 * Running delta of the small trades and of the large ones. The two groups are
 * cut so that each holds up to a third of the volume: their lines can then be
 * set side by side. What lies between them is left out.
 */
export function splitBySize(trades: readonly Print[]): SizeSplit | null {
  if (trades.length < 30) return null;
  const sizes = Float64Array.from(trades, print => print[2]).sort();
  let whole = 0;
  for (const size of sizes) whole += size;
  // All trades of one size belong together: a size joins a group only when the whole of it still fits in the third.
  const edge = (from: number, step: 1 | -1) => {
    let run = 0;
    let held = sizes[from];
    for (let i = from; i >= 0 && i < sizes.length; i += step) { run += sizes[i]; if (run > whole / 3) break; if (sizes[i + step] !== sizes[i]) held = sizes[i]; }
    return held;
  };
  const small = edge(0, 1);
  const large = edge(sizes.length - 1, -1);
  if (large <= small) return null;
  const points: SizePoint[] = [];
  const held = { small: 0, large: 0 };
  let last: SizePoint | undefined;
  for (const [at, , units, side] of trades) {
    const minute = Math.floor(at / MINUTE_MS) * MINUTE_MS + MINUTE_MS;
    if (units <= small) held.small += units * side; else if (units >= large) held.large += units * side;
    if (last?.at !== minute) points.push(last = { at: minute, small: 0, large: 0 });
    last.small = held.small;
    last.large = held.large;
  }
  return { points, small, large };
}

export interface Sweep { at: number; end: number; side: 1 | -1; from: number; to: number; units: number; prints: number; rows: number }
/** Trades further apart than this are not one order, nor is anything longer than that. */
const SWEEP_GAP = 600;
const SWEEP_LONG = 2_500;
const SWEEP_ROWS = 3;

/** One side trading through three or more price rows within moments, with nobody between: an order that took every price it met. The largest come back, in time order. */
export function findSweeps(trades: readonly Print[], band: number, most = 40): Sweep[] {
  const out: Sweep[] = [];
  let sum = 0;
  for (const print of trades) sum += print[2];
  const least = (sum / Math.max(1, trades.length)) * 4;
  let start = 0;
  const close = (end: number) => {
    const first = trades[start];
    const last = trades[end - 1];
    if (end - start < 2 || !first[3]) return;
    const rows = Math.round((Math.abs(last[1] - first[1]) / band) * 10) / 10;
    if (rows < SWEEP_ROWS || (last[1] - first[1]) * first[3] <= 0) return;
    let units = 0;
    for (let i = start; i < end; i++) units += trades[i][2];
    if (units >= least) out.push({ at: first[0], end: last[0], side: first[3] > 0 ? 1 : -1, from: first[1], to: last[1], units, prints: end - start, rows: Math.round(rows) });
  };
  for (let i = 1; i <= trades.length; i++) {
    const print = trades[i];
    const before = trades[i - 1];
    if (print && print[3] === before[3] && print[0] - before[0] <= SWEEP_GAP && print[0] - trades[start][0] <= SWEEP_LONG && (print[1] - before[1]) * print[3] >= 0) continue;
    close(i);
    start = i;
  }
  return out.length > most ? out.sort((a, b) => b.units - a.units).slice(0, most).sort((a, b) => a.at - b.at) : out;
}

// ── Kept apart from the minutes ─────────────────────────────────────────────

/** Units bought and sold at each row since a moment. */
export function tradedSince(trades: readonly Print[], from: number, band: number): Map<number, [number, number]> {
  const out = new Map<number, [number, number]>();
  for (let i = trades.length - 1; i >= 0 && trades[i][0] > from; i--) {
    const [, price, units, side] = trades[i];
    const row = Math.floor(price / band + 1e-6);
    const held = out.get(row) ?? [0, 0];
    if (side >= 0) held[0] += units; else held[1] += units;
    out.set(row, held);
  }
  return out;
}

/** The minutes from a moment on, for an average or a profile counted from there. */
export const since = (minutes: readonly TapeMinute[], from: number, to = Infinity) => minutes.filter(minute => minute.at + MINUTE_MS > from && minute.at < to);
