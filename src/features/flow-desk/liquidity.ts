import { DEPTH_STEP_MS, MINUTE_MS, rowOf, type Book, type DepthColumn, type TapeMinute } from '../../lib/orderFlow.ts';

/**
 * What the order book did, read from its history: how the two sides weighed,
 * which large orders stood and how each ended, what was added and taken away,
 * and where more traded than was ever shown.
 */

export interface BalancePoint { at: number; /** Buyers' share of what waited near the price, per cent. */ share: number }
/** Rows either side of the price that count as near. */
const NEAR_ROWS = 10;

export function bookBalance(depth: readonly DepthColumn[], band: number): BalancePoint[] {
  const out: BalancePoint[] = [];
  for (const column of depth) {
    const middle = touchOf(column) / band;
    let bids = 0;
    let asks = 0;
    column.sizes.forEach((units, i) => {
      const from = column.row + i + 0.5 - middle;
      if (Math.abs(from) > NEAR_ROWS) return;
      if (from < 0) bids += units; else asks += units;
    });
    if (bids + asks > 0) out.push({ at: column.at, share: (bids / (bids + asks)) * 100 });
  }
  return out;
}
const touchOf = (column: DepthColumn) => (column.bid && column.ask ? (column.bid + column.ask) / 2 : column.bid || column.ask);

/** How a wall ended: traded through, taken away before price came, or out of the book's reach. Null while it stands. */
export type WallEnd = 'eaten' | 'pulled' | 'lost' | null;
export interface Wall { row: number; price: number; side: 1 | -1; from: number; to: number; /** The most that waited, units. */ units: number; end: WallEnd }

/** A wall holds this many times what a row usually does, for at least a minute. */
const WALL_TIMES = 3;
const WALL_COLUMNS = 4;

/** Large orders that stood in the book, in time order. `most` keeps the largest. */
export function findWalls(depth: readonly DepthColumn[], band: number, most = 60): Wall[] {
  const sample: number[] = [];
  depth.forEach((column, n) => { if (n % 5 === 0) for (const units of column.sizes) if (units > 0) sample.push(units); });
  sample.sort((a, b) => a - b);
  const usual = sample[sample.length >> 1] ?? 0;
  if (!usual) return [];
  const least = usual * WALL_TIMES;
  const open = new Map<number, Wall & { columns: number }>();
  const out: Wall[] = [];
  const finish = (wall: Wall & { columns: number }, end: WallEnd) => {
    open.delete(wall.row);
    if (wall.columns >= WALL_COLUMNS) { const { columns: _, ...kept } = wall; out.push({ ...kept, end }); }
  };
  for (const column of depth) {
    const here = touchOf(column);
    for (const wall of [...open.values()]) {
      const units = column.sizes[wall.row - column.row] ?? 0;
      const reached = wall.side > 0 ? here < wall.price + band : here > wall.price;
      const outside = wall.row < column.row || wall.row >= column.row + column.sizes.length;
      if (reached) finish(wall, 'eaten');
      else if (outside) finish(wall, 'lost');
      else if (units < least * 0.6) finish(wall, 'pulled');
      else { wall.units = Math.max(wall.units, units); wall.to = column.at + DEPTH_STEP_MS; wall.columns++; }
    }
    column.sizes.forEach((units, i) => {
      const row = column.row + i;
      if (units < least || open.has(row)) return;
      const side = (row + 0.5) * band < here ? 1 : -1;
      // Right at the price it is being traded, not waiting.
      if (Math.abs((row + 0.5) * band - here) < band) return;
      open.set(row, { row, price: row * band, side, from: column.at, to: column.at + DEPTH_STEP_MS, units, end: null, columns: 1 });
    });
  }
  for (const wall of [...open.values()]) finish(wall, null);
  return out.sort((a, b) => b.units - a.units).slice(0, most).sort((a, b) => a.from - b.from || a.row - b.row);
}

export interface Refill { at: number; price: number; side: 1 | -1; traded: number; shown: number }
/** At least this many times what the book showed must have traded there. */
const REFILL_TIMES = 3;

/**
 * Prices where far more traded than the book ever showed, and which held:
 * somebody kept filling an order larger than they let be seen. Read within one
 * minute at a time, on rows the book's history covers whole.
 */
export function findRefills(minutes: readonly TapeMinute[], depth: readonly DepthColumn[], band: number, most = 30): Refill[] {
  const out: Refill[] = [];
  let cells = 0;
  let sum = 0;
  for (const minute of minutes) for (const units of minute.cells) { if (units > 0) { cells++; sum += units; } }
  const usual = cells ? sum / cells : 0;
  let n = 0;
  for (let m = 0; m < minutes.length - 1; m++) {
    const minute = minutes[m];
    const next = minutes[m + 1];
    if (minute.est || next.est) continue;
    while (n < depth.length && depth[n].at < minute.at) n++;
    const columns: DepthColumn[] = [];
    for (let k = n; k < depth.length && depth[k].at < minute.at + MINUTE_MS; k++) columns.push(depth[k]);
    if (columns.length < 2) continue;
    let best: Refill | null = null;
    for (let i = 0; i < minute.cells.length; i += 2) {
      const row = minute.row + i / 2;
      // A row at the book's very edge is only partly seen.
      if (!columns.every(column => row > column.row && row < column.row + column.sizes.length - 1)) continue;
      const shown = Math.max(...columns.map(column => column.sizes[row - column.row]));
      for (const side of [1, -1] as const) {
        const traded = side > 0 ? minute.cells[i + 1] : minute.cells[i];
        if (!(shown > 0) || traded < shown * REFILL_TIMES || traded < usual * 4) continue;
        // Sellers hit a bid and price did not go below it, nor in the minute after.
        const held = side > 0 ? Math.min(minute.low, next.low) >= (row - 1) * band : Math.max(minute.high, next.high) <= (row + 2) * band;
        if (held && (!best || traded / shown > best.traded / best.shown)) best = { at: minute.at, price: side > 0 ? row * band : (row + 1) * band, side, traded, shown };
      }
    }
    if (best) out.push(best);
  }
  return out.length > most ? out.sort((a, b) => b.traded / b.shown - a.traded / a.shown).slice(0, most).sort((a, b) => a.at - b.at) : out;
}

/**
 * What was added to the book (above nought) or taken away at each row between
 * two readings of it, leaving out what left by being traded.
 */
export function bookChange(now: Book, then: Book, traded: ReadonlyMap<number, readonly [number, number]>, band: number): Map<number, { bid: number; ask: number }> {
  const byRow = (levels: Book['bids']) => { const rows = new Map<number, number>(); for (const [price, units] of levels) { const row = rowOf(price, band); rows.set(row, (rows.get(row) ?? 0) + units); } return rows; };
  const out = new Map<number, { bid: number; ask: number }>();
  for (const key of ['bids', 'asks'] as const) {
    const after = byRow(now[key]);
    const before = byRow(then[key]);
    const rows = [...before.keys()];
    if (!rows.length) continue;
    // Beyond what the earlier reading reached nothing can be said. On the near side it can: past the best price nobody was waiting.
    const low = key === 'bids' ? Math.min(...rows) : -Infinity;
    const high = key === 'asks' ? Math.max(...rows) : Infinity;
    for (const [row, units] of after) {
      if (row < low || row > high) continue;
      const [bought, sold] = traded.get(row) ?? [0, 0];
      const change = units - (before.get(row) ?? 0) + (key === 'bids' ? sold : bought);
      const held = out.get(row) ?? { bid: 0, ask: 0 };
      held[key === 'bids' ? 'bid' : 'ask'] = change;
      out.set(row, held);
    }
  }
  return out;
}
