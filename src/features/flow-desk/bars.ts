import { MINUTE_MS, type TapeMinute } from '../../lib/orderFlow.ts';

/**
 * Minutes added up into bars, and what a footprint shows in them: the units
 * that met at each price, the price that traded most, and the imbalances,
 * where one side traded several times what the other did a row away.
 */
export interface FlowBar {
  at: number;
  /** The end of its span, whether or not it has come yet. */
  end: number;
  open: number;
  high: number;
  low: number;
  close: number;
  buy: number;
  sell: number;
  volume: number;
  delta: number;
  /** The furthest buys less sells went either way inside the bar. */
  top: number;
  bottom: number;
  prints: number;
  /** Buys less sells since the open: where the bar found it, its range, and where it left it. */
  cvdOpen: number;
  cvdHigh: number;
  cvdLow: number;
  cvd: number;
  /** Lowest row traded; the sides of it and each row above. */
  row: number;
  buys: number[];
  sells: number[];
  /** The row that traded most. */
  poc: number;
  /** Largest one-side figure in any row: what the shading measures against. */
  most: number;
  buyAhead: boolean[];
  sellAhead: boolean[];
  /** Both sides traded at the very high or low: the auction there is not finished. Null when it cannot be known. */
  openHigh: boolean | null;
  openLow: boolean | null;
  /** Open interest over the bar, units; null when the source has none for it. */
  oi: number | null;
  oiChange: number | null;
  /** Any part of it was estimated from candles. */
  est: boolean;
  /** The bar still has time to run. */
  forming: boolean;
}

export interface BarOptions {
  /** Minutes a bar. */
  span: number;
  /** The session's opening time: bars are counted from it. */
  open: number;
  /** Rows of the tape put together as one. */
  merge: number;
  /** A side is ahead at this many times the other. */
  ratio: number;
  /** Now, by the market's clock. */
  now: number;
  oiAt?: ReadonlyMap<number, number>;
  oiBefore?: number | null;
  /** The stretches given are bars already (chunks.ts): when each ends, and whether the last is done. */
  cut?: { ends: readonly number[]; closed: boolean };
}

export function buildBars(minutes: readonly TapeMinute[], { span, open, merge, ratio, now, oiAt, oiBefore = null, cut }: BarOptions): FlowBar[] {
  const width = span * MINUTE_MS;
  const bars: FlowBar[] = [];
  let bar: FlowBar | null = null;
  let cvd = 0;
  let oi = oiBefore;
  for (const [n, minute] of minutes.entries()) {
    const at = cut ? minute.at : open + Math.floor((minute.at - open) / width) * width;
    if (!bar || bar.at !== at) {
      bar = {
        at, end: cut ? cut.ends[n] : at + width, open: minute.open, high: minute.high, low: minute.low, close: minute.close, buy: 0, sell: 0, volume: 0, delta: 0, top: 0, bottom: 0, prints: 0,
        cvdOpen: cvd, cvdHigh: cvd, cvdLow: cvd, cvd, row: 0, buys: [], sells: [], poc: 0, most: 0, buyAhead: [], sellAhead: [], openHigh: null, openLow: null,
        oi: null, oiChange: null, est: false, forming: false,
      };
      bars.push(bar);
    }
    bar.high = Math.max(bar.high, minute.high);
    bar.low = Math.min(bar.low, minute.low);
    bar.close = minute.close;
    bar.top = Math.max(bar.top, bar.delta + minute.top);
    bar.bottom = Math.min(bar.bottom, bar.delta + minute.bottom);
    bar.cvdHigh = Math.max(bar.cvdHigh, cvd + minute.top);
    bar.cvdLow = Math.min(bar.cvdLow, cvd + minute.bottom);
    bar.buy += minute.buy;
    bar.sell += minute.sell;
    bar.delta = bar.buy - bar.sell;
    bar.prints += minute.prints;
    bar.est ||= minute.est;
    cvd += minute.buy - minute.sell;
    bar.cvd = cvd;
    for (let i = 0; i < minute.cells.length; i += 2) addRow(bar, Math.floor((minute.row + i / 2) / merge), minute.cells[i], minute.cells[i + 1]);
    const held = cut ? lastOi(oiAt, minute.at, cut.ends[n]) : oiAt?.get(minute.at);
    if (held != null && held > 0) {
      bar.oiChange = oi == null ? bar.oiChange : (bar.oiChange ?? 0) + held - oi;
      bar.oi = oi = held;
    }
  }
  const mean = meanCell(bars);
  for (const item of bars) {
    item.volume = item.buy + item.sell;
    item.forming = cut ? item === bars[bars.length - 1] && !cut.closed : item.end > now;
    let heaviest = -1;
    item.buys.forEach((buy, i) => {
      const sell = item.sells[i];
      item.most = Math.max(item.most, buy, sell);
      if (buy + sell > heaviest) { heaviest = buy + sell; item.poc = item.row + i; }
      // Diagonal: a buyer lifts the ask one row above the bid a seller hits.
      item.buyAhead.push(!item.est && i > 0 && buy >= mean * 0.6 && buy >= ratio * item.sells[i - 1]);
      item.sellAhead.push(!item.est && i < item.buys.length - 1 && sell >= mean * 0.6 && sell >= ratio * item.buys[i + 1]);
    });
  }
  if (cut) bars.forEach((item, i) => { if (!item.est && !item.forming) { const { ends } = minutes[i]; item.openHigh = ends[0] > 0 && ends[1] > 0; item.openLow = ends[2] > 0 && ends[3] > 0; } });
  else markEnds(bars, minutes, width, open);
  return bars;
}

/** Open interest comes once a minute: the last reading whose minute ended within the bar. */
function lastOi(oiAt: ReadonlyMap<number, number> | undefined, from: number, to: number): number | undefined {
  if (!oiAt) return undefined;
  for (let at = Math.floor(to / MINUTE_MS) * MINUTE_MS - MINUTE_MS; at + MINUTE_MS > from; at -= MINUTE_MS) { const held = oiAt.get(at); if (held != null) return held; }
  return undefined;
}

function addRow(bar: FlowBar, row: number, buy: number, sell: number) {
  const { buys, sells } = bar;
  if (!buys.length) bar.row = row;
  while (row < bar.row) { buys.unshift(0); sells.unshift(0); bar.row--; }
  const at = row - bar.row;
  while (at >= buys.length) { buys.push(0); sells.push(0); }
  buys[at] += buy;
  sells[at] += sell;
}

/** What one side of one row usually trades: an imbalance smaller than most of that says nothing. */
function meanCell(bars: readonly FlowBar[]): number {
  let sum = 0;
  let count = 0;
  for (const bar of bars) for (let i = 0; i < bar.buys.length; i++) { sum += bar.buys[i] + bar.sells[i]; count += 2; }
  return count ? sum / count : 0;
}

function markEnds(bars: readonly FlowBar[], minutes: readonly TapeMinute[], width: number, open: number) {
  const byStart = new Map(bars.map(bar => [bar.at, { bar, high: [0, 0], low: [0, 0] }]));
  for (const minute of minutes) {
    const held = byStart.get(open + Math.floor((minute.at - open) / width) * width);
    if (!held || held.bar.est) continue;
    if (minute.high === held.bar.high) { held.high[0] += minute.ends[0]; held.high[1] += minute.ends[1]; }
    if (minute.low === held.bar.low) { held.low[0] += minute.ends[2]; held.low[1] += minute.ends[3]; }
  }
  for (const { bar, high, low } of byStart.values()) {
    if (bar.est || bar.forming) continue;
    bar.openHigh = high[0] > 0 && high[1] > 0;
    bar.openLow = low[0] > 0 && low[1] > 0;
  }
}

/** Three or more imbalances of one side in neighbouring rows: prices that side may come back to defend. */
export interface StackedZone { at: number; side: 1 | -1; low: number; high: number; rows: number; /** When price later traded right through it; null while it stands. */ goneAt: number | null }

export const STACK_ROWS = 3;
export function stackedZones(bars: readonly FlowBar[], rowHeight: number, rows = STACK_ROWS): StackedZone[] {
  const zones: StackedZone[] = [];
  const standing: StackedZone[] = [];
  for (const bar of bars) {
    for (let i = standing.length - 1; i >= 0; i--) {
      const zone = standing[i];
      if (zone.side > 0 ? bar.low < zone.low : bar.high > zone.high) { zone.goneAt = bar.at; standing.splice(i, 1); }
    }
    if (bar.forming) continue;
    for (const [side, ahead] of [[1, bar.buyAhead], [-1, bar.sellAhead]] as const) {
      let run = 0;
      for (let i = 0; i <= ahead.length; i++) {
        if (ahead[i]) { run++; continue; }
        if (run >= rows) {
          const zone: StackedZone = { at: bar.at, side, low: (bar.row + i - run) * rowHeight, high: (bar.row + i) * rowHeight, rows: run, goneAt: null };
          zones.push(zone);
          standing.push(zone);
        }
        run = 0;
      }
    }
  }
  return zones;
}
