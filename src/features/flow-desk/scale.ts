/** Where times and prices fall on the chart, and what its axes say. */
export interface Box { left: number; top: number; width: number; height: number }

export interface Scale {
  plot: Box;
  /** Time at the left edge, and milliseconds a pixel. */
  from: number;
  perPx: number;
  /** Prices at the top and bottom edges. */
  high: number;
  low: number;
  x: (at: number) => number;
  y: (price: number) => number;
  timeAt: (x: number) => number;
  priceAt: (y: number) => number;
  warp: Warp | null;
}

/**
 * Bars that close on volume or range last as long as they last, yet each is
 * drawn as wide as the next. Between the clock and the chart stands this: bar
 * n fills the nth slot, and a moment inside it falls in proportion.
 */
export interface Warp { starts: readonly number[]; slot: number; to: (at: number) => number; from: (place: number) => number }

export function makeWarp(starts: readonly number[], ends: readonly number[], open: number, slot: number): Warp {
  const n = starts.length;
  const find = (at: number) => { let low = 0; let high = n - 1; while (low < high) { const middle = (low + high + 1) >> 1; if (starts[middle] <= at) low = middle; else high = middle - 1; } return low; };
  return {
    starts, slot,
    to: at => {
      if (!n || at <= starts[0]) return open + Math.min(0, at - (starts[0] ?? open));
      const i = find(at);
      const share = (at - starts[i]) / Math.max(1, ends[i] - starts[i]);
      // Past the last trade nothing has happened yet: it all stands at the edge.
      return open + (i + Math.min(1, share)) * slot;
    },
    from: place => {
      const at = (place - open) / slot;
      if (!n || at < 0) return (starts[0] ?? open) + (place - open);
      const i = Math.min(n - 1, Math.floor(at));
      return starts[i] + Math.min(1, at - i) * Math.max(1, ends[i] - starts[i]) + Math.max(0, at - n) * slot;
    },
  };
}

/** `end` and `perPx` are in the chart's own time: the clock's, unless a warp stands between. */
export function makeScale(plot: Box, end: number, perPx: number, high: number, low: number, warp: Warp | null = null): Scale {
  const from = end - plot.width * perPx;
  const reach = Math.max(1e-9, high - low);
  return {
    plot, from: warp ? warp.from(from) : from, perPx, high, low, warp,
    x: at => plot.left + ((warp ? warp.to(at) : at) - from) / perPx,
    y: price => plot.top + ((high - price) / reach) * plot.height,
    timeAt: x => { const place = from + (x - plot.left) * perPx; return warp ? warp.from(place) : place; },
    priceAt: y => high - ((y - plot.top) / plot.height) * reach,
  };
}

const STEPS = [1, 2, 2.5, 5];
/** The smallest round step that leaves marks at least `gap` pixels apart. */
export function niceStep(range: number, pixels: number, gap: number, least = 0): number {
  const want = Math.max(least, (range * gap) / Math.max(1, pixels));
  for (let power = Math.floor(Math.log10(want)) - 1; ; power++) {
    for (const step of STEPS) { const value = step * 10 ** power; if (value >= want * 0.999 && (!least || Math.abs(value / least - Math.round(value / least)) < 1e-6)) return value; }
  }
}

export function ticksOf(low: number, high: number, step: number): number[] {
  const out: number[] = [];
  for (let n = Math.ceil(low / step - 1e-9); n * step <= high + step * 1e-9; n++) out.push(Math.round(n * step * 1e6) / 1e6);
  return out;
}

const TIME_STEPS = [0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120];
const IST = 330 * 60_000;
/** Round clock times across the plot. */
export function timeTicks(scale: Scale, gap: number): number[] {
  const { warp, plot } = scale;
  if (warp) {
    // Every so many bars, at the time each began.
    const width = warp.slot / scale.perPx;
    const every = [1, 2, 5, 10, 20, 50, 100, 200].find(count => count * width >= gap) ?? 500;
    return warp.starts.filter((at, i) => i % every === 0 && scale.x(at) >= plot.left && scale.x(at) <= plot.left + plot.width);
  }
  const step = (TIME_STEPS.find(minutes => (minutes * 60_000) / scale.perPx >= gap) ?? 120) * 60_000;
  const end = scale.timeAt(scale.plot.left + scale.plot.width);
  const out: number[] = [];
  for (let at = Math.ceil((scale.from + IST) / step) * step - IST; at <= end; at += step) out.push(at);
  return out;
}

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Labels on one axis pushed apart until none overlap, keeping their order; the first given has the strongest claim to its place. */
export function spread(wanted: ReadonlyArray<{ y: number }>, height: number, top: number, bottom: number): number[] {
  const order = wanted.map((item, i) => ({ i, y: item.y })).sort((a, b) => a.y - b.y || a.i - b.i);
  const out = new Array<number>(wanted.length);
  let last = top - height;
  order.forEach(item => { last = Math.max(item.y, last + height); out[item.i] = last; });
  // Pushed past the bottom: back up again.
  let next = bottom + height;
  for (let k = order.length - 1; k >= 0; k--) { const i = order[k].i; out[i] = Math.min(out[i], next - height); next = out[i]; }
  return out;
}
