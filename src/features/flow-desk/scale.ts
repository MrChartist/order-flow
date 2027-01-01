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
}

export function makeScale(plot: Box, end: number, perPx: number, high: number, low: number): Scale {
  const from = end - plot.width * perPx;
  const reach = Math.max(1e-9, high - low);
  return {
    plot, from, perPx, high, low,
    x: at => plot.left + (at - from) / perPx,
    y: price => plot.top + ((high - price) / reach) * plot.height,
    timeAt: x => from + (x - plot.left) * perPx,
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

const TIME_STEPS = [1, 2, 5, 10, 15, 30, 60, 120];
const IST = 330 * 60_000;
/** Round clock times across the plot. */
export function timeTicks(scale: Scale, gap: number): number[] {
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
