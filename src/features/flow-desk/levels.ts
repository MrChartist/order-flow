import { MINUTE_MS, type TapeMinute } from '../../lib/orderFlow.ts';
import { BRACKET_MINUTES, valueArea } from './profile.ts';

/** Levels that form as the session goes: how its value moved, and the busy prices nobody has been back to. */

export interface ValuePoint { at: number; poc: number; vah: number; val: number }
/** The POC and the value area as they stood every few minutes. */
export function developingValue(minutes: readonly TapeMinute[], band: number, merge: number, every = 3): ValuePoint[] {
  if (!minutes.length) return [];
  let low = Infinity;
  let high = -Infinity;
  for (const minute of minutes) {
    if (!minute.cells.length) continue;
    low = Math.min(low, Math.floor(minute.row / merge));
    high = Math.max(high, Math.floor((minute.row + minute.cells.length / 2 - 1) / merge));
  }
  if (high < low) return [];
  const rows = new Array<number>(high - low + 1).fill(0);
  const height = band * merge;
  const out: ValuePoint[] = [];
  minutes.forEach((minute, n) => {
    for (let i = 0; i < minute.cells.length; i += 2) rows[Math.floor((minute.row + i / 2) / merge) - low] += minute.cells[i] + minute.cells[i + 1];
    if ((n + 1) % every && n < minutes.length - 1) return;
    const area = valueArea(rows);
    if (area) out.push({ at: minute.at + MINUTE_MS, poc: (low + area.poc + 0.5) * height, vah: (low + area.high + 1) * height, val: (low + area.low) * height });
  });
  return out;
}

export interface NakedPoc { at: number; price: number }
/** The busiest price of each finished half hour that has not traded since. */
export function untouchedPocs(minutes: readonly TapeMinute[], open: number, band: number, merge: number, now: number): NakedPoc[] {
  const width = BRACKET_MINUTES * MINUTE_MS;
  const parts = new Map<number, Map<number, number>>();
  for (const minute of minutes) {
    const at = open + Math.floor((minute.at - open) / width) * width;
    if (at + width > now) continue;
    const rows = parts.get(at) ?? new Map<number, number>();
    for (let i = 0; i < minute.cells.length; i += 2) { const row = Math.floor((minute.row + i / 2) / merge); rows.set(row, (rows.get(row) ?? 0) + minute.cells[i] + minute.cells[i + 1]); }
    parts.set(at, rows);
  }
  const out: NakedPoc[] = [];
  for (const [at, rows] of parts) {
    let best = -1;
    let most = 0;
    for (const [row, units] of rows) if (units > most) { most = units; best = row; }
    if (best < 0) continue;
    const price = (best + 0.5) * band * merge;
    if (!minutes.some(minute => minute.at >= at + width && minute.low <= price && minute.high >= price)) out.push({ at: at + width, price });
  }
  return out;
}

export interface Stretch { from: number; to: number; buy: number; sell: number; prints: number; high: number; low: number; open: number; close: number; minutes: TapeMinute[] }
/** Everything between two moments, added up; null when nothing traded there. */
export function measure(minutes: readonly TapeMinute[], a: number, b: number): Stretch | null {
  const from = Math.min(a, b);
  const to = Math.max(a, b);
  const held = minutes.filter(minute => minute.at + MINUTE_MS > from && minute.at < to);
  if (!held.length) return null;
  return {
    from: held[0].at, to: held[held.length - 1].at + MINUTE_MS, minutes: held, open: held[0].open, close: held[held.length - 1].close, high: Math.max(...held.map(minute => minute.high)), low: Math.min(...held.map(minute => minute.low)),
    buy: held.reduce((sum, minute) => sum + minute.buy, 0), sell: held.reduce((sum, minute) => sum + minute.sell, 0), prints: held.reduce((sum, minute) => sum + minute.prints, 0),
  };
}
