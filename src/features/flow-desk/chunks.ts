import { addPrint, MINUTE_MS, newMinute, type Print, type TapeMinute } from '../../lib/orderFlow.ts';

/**
 * Bars that close on what traded rather than on the clock: after so many lots,
 * so many trades, so wide a range, so much delta; or after so many seconds.
 * Each is a stretch of the tape shaped like a minute, so everything that reads
 * minutes reads these too.
 *
 * They are cut from single trades. Where a minute's trades are not to be had
 * (it was estimated from a candle, or the server was not running), the whole
 * minute goes in as one piece: a bar there cannot close within it.
 */
export type ChunkRule = { by: 'seconds' | 'volume' | 'trades' | 'range' | 'delta'; /** Seconds, units, trades, rupees or units. */ size: number };

export interface Chunks { bars: TapeMinute[]; /** When each ends: the next one's start, or a moment after its last trade. */ ends: number[]; /** The last bar has met its rule. */ closed: boolean }

/** Minutes whose trades do not add up to them. */
export function wholeMinutes(minutes: readonly TapeMinute[], trades: readonly Print[]): TapeMinute[] {
  const heard = new Map<number, number>();
  for (const print of trades) { const at = Math.floor(print[0] / MINUTE_MS) * MINUTE_MS; heard.set(at, (heard.get(at) ?? 0) + print[2]); }
  return minutes.filter(minute => { const units = minute.buy + minute.sell; return units > 0 && (heard.get(minute.at) ?? 0) < units * 0.98; });
}

function mergeMinute(into: TapeMinute, from: TapeMinute) {
  const delta = into.buy - into.sell;
  into.top = Math.max(into.top, delta + from.top);
  into.bottom = Math.min(into.bottom, delta + from.bottom);
  if (!into.cells.length) { into.row = from.row; into.cells = [...from.cells]; into.open = from.open; into.high = from.high; into.low = from.low; into.ends = [...from.ends]; }
  else {
    while (from.row < into.row) { into.cells.unshift(0, 0); into.row--; }
    const shift = (from.row - into.row) * 2;
    while (into.cells.length < shift + from.cells.length) into.cells.push(0, 0);
    from.cells.forEach((units, i) => { into.cells[shift + i] += units; });
    for (const [far, key, k] of [[from.high > into.high, from.high === into.high, 0], [from.low < into.low, from.low === into.low, 2]] as const) {
      if (far) { into.ends[k] = from.ends[k]; into.ends[k + 1] = from.ends[k + 1]; } else if (key) { into.ends[k] += from.ends[k]; into.ends[k + 1] += from.ends[k + 1]; }
    }
    into.high = Math.max(into.high, from.high);
    into.low = Math.min(into.low, from.low);
  }
  into.close = from.close;
  into.buy += from.buy;
  into.sell += from.sell;
  into.prints += from.prints;
  into.est ||= from.est;
}

/** Cuts a tape into bars, and goes on from where it was when only new trades have come. */
export class Chunker {
  private rule: ChunkRule;
  private band: number;
  private first: Print | undefined;
  private last: Print | undefined;
  private done = 0;
  private wholes = '';
  private held: Chunks = { bars: [], ends: [], closed: true };

  constructor(rule: ChunkRule, band: number) { this.rule = rule; this.band = band; }

  cut(minutes: readonly TapeMinute[], trades: readonly Print[]): Chunks {
    const whole = wholeMinutes(minutes, trades);
    // The minute under way may be a trade behind its own count for a moment.
    if (trades.length && whole.at(-1) && whole.at(-1) === minutes.at(-1) && !whole.at(-1)!.est) whole.pop();
    const wholes = `${whole.length}|${whole.at(-1)?.at ?? 0}|${whole.at(-1)?.prints ?? 0}`;
    const grown = this.done > 0 && trades[0] === this.first && trades[this.done - 1] === this.last && wholes === this.wholes;
    if (!grown) {
      this.held = { bars: [], ends: [], closed: true };
      this.done = 0;
      const skip = new Set(whole.map(minute => minute.at));
      let next = 0;
      for (const print of trades) {
        while (next < whole.length && whole[next].at <= print[0]) this.addWhole(whole[next++]);
        if (!skip.has(Math.floor(print[0] / MINUTE_MS) * MINUTE_MS)) this.add(print);
      }
      while (next < whole.length) this.addWhole(whole[next++]);
    } else for (let i = this.done; i < trades.length; i++) this.add(trades[i]);
    this.done = trades.length;
    this.first = trades[0];
    this.last = trades.at(-1);
    this.wholes = wholes;
    return { ...this.held };
  }

  /** The bar a piece that starts at `at` belongs to, opening a new one when the last is full. */
  private barFor(at: number, price: number): TapeMinute {
    const { bars, ends, closed } = this.held;
    const last = bars.at(-1);
    const step = this.rule.size * 1000;
    const turned = this.rule.by === 'seconds' && last && Math.floor(at / step) !== Math.floor(last.at / step);
    if (last && !closed && !turned) return last;
    // Two trades can share a millisecond; two bars cannot.
    const start = Math.max(this.rule.by === 'seconds' ? Math.floor(at / step) * step : at, (last?.at ?? -1) + 1);
    if (last) ends[ends.length - 1] = this.rule.by === 'seconds' ? Math.min(start, last.at + step) : start;
    const bar = newMinute(start, price);
    bars.push(bar);
    ends.push(start + 1);
    this.held.closed = false;
    return bar;
  }

  private full(bar: TapeMinute): boolean {
    const { by, size } = this.rule;
    return by === 'volume' ? bar.buy + bar.sell >= size : by === 'trades' ? bar.prints >= size : by === 'range' ? bar.high - bar.low >= size - 1e-9 : by === 'delta' ? Math.abs(bar.buy - bar.sell) >= size : false;
  }

  private add(print: Print) {
    const bar = this.barFor(print[0], print[1]);
    addPrint(bar, print, this.band);
    this.held.ends[this.held.ends.length - 1] = Math.max(bar.at + 1, print[0] + 1);
    this.held.closed = this.full(bar);
  }

  private addWhole(minute: TapeMinute) {
    const bar = this.barFor(minute.at, minute.open);
    mergeMinute(bar, minute);
    this.held.ends[this.held.ends.length - 1] = Math.max(bar.at + 1, minute.at + MINUTE_MS);
    this.held.closed = this.full(bar);
  }
}

// ── Sizes that suit the name ────────────────────────────────────────────────

/** The nearest of 1, 2, 2.5, 5, 10… to a figure. */
export function roundish(value: number): number {
  if (!(value > 0)) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 2.5, 5, 10].map(step => step * power).reduce((best, step) => (Math.abs(Math.log(step / value)) < Math.abs(Math.log(best / value)) ? step : best));
}

const middle = (values: number[]) => { const sorted = values.filter(value => value > 0).sort((a, b) => a - b); return sorted[sorted.length >> 1] ?? 0; };
/**
 * Three sizes of bar for a name, from its own five-minute habits: about half
 * of what five minutes bring, the whole of it, and twice that.
 */
export function chunkSizes(by: Exclude<ChunkRule['by'], 'seconds'>, minutes: readonly TapeMinute[], band: number, lot: number): number[] {
  const fives: TapeMinute[] = [];
  for (const minute of minutes) {
    const at = Math.floor(minute.at / (5 * MINUTE_MS)) * 5 * MINUTE_MS;
    let five = fives.at(-1);
    if (five?.at !== at) fives.push(five = { ...newMinute(at, minute.open), high: minute.high, low: minute.low });
    five.high = Math.max(five.high, minute.high); five.low = Math.min(five.low, minute.low);
    five.buy += minute.buy; five.sell += minute.sell; five.prints += minute.prints;
  }
  const usual = middle(fives.map(five => (by === 'volume' ? (five.buy + five.sell) / lot : by === 'trades' ? five.prints : by === 'range' ? five.high - five.low : Math.abs(five.buy - five.sell) / lot)));
  const sizes = [0.5, 1, 2].map(times => {
    const size = roundish(usual * times);
    return by === 'range' ? Math.max(1, Math.round(size / band)) * band : Math.max(1, Math.round(size));
  });
  // A quiet name can round two of them to one.
  for (let i = 1; i < 3; i++) if (sizes[i] <= sizes[i - 1]) sizes[i] = by === 'range' ? sizes[i - 1] + band : sizes[i - 1] * 2;
  return by === 'volume' || by === 'delta' ? sizes.map(size => size * lot) : sizes;
}
