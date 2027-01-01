import { DEPTH_STEP_MS, MINUTE_MS, rowOf, type Book, type DepthColumn, type Print } from '@/lib/orderFlow';
import { clockOf } from '../market-flow/marketFlowModel';
import type { FlowBar, StackedZone } from './bars';
import { clockSeconds, compact, deltaShare, pct, priceText, signed } from './deskText';
import type { CellStyle, PaneKey } from './deskPrefs';
import type { DeskEvent } from './events';
import type { Inks } from './inks';
import type { NakedPoc, ValuePoint } from './levels';
import type { BalancePoint, Wall } from './liquidity';
import type { VolumeProfile, VwapPoint } from './profile';
import { clamp, niceStep, spread, ticksOf, timeTicks, type Box, type Scale } from './scale';
import type { SizeSplit } from './trades';

/**
 * The chart's layers, each a function that paints one thing on a canvas. They
 * hold no state and read nothing but what they are given: FlowCanvas decides
 * what to draw and in what order.
 */
export interface Pen { ctx: CanvasRenderingContext2D; inks: Inks }

type Align = 'left' | 'center' | 'right';
export function write({ ctx, inks }: Pen, text: string, x: number, y: number, { size = 11, weight = 500, align = 'left' as Align, color = inks.muted, alpha = 1 } = {}) {
  ctx.font = `${weight} ${size}px ${inks.font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.fillText(text, x, y + 0.5);
  ctx.globalAlpha = 1;
}

/** A hairline that lands on whole pixels. */
export function rule({ ctx }: Pen, x1: number, y1: number, x2: number, y2: number, color: string, { width = 1, dash = [] as number[], alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  const half = width % 2 ? 0.5 : 0;
  const upright = x1 === x2;
  ctx.moveTo(upright ? Math.round(x1) + half : x1, upright ? y1 : Math.round(y1) + half);
  ctx.lineTo(upright ? Math.round(x2) + half : x2, upright ? y2 : Math.round(y2) + half);
  ctx.stroke();
  ctx.restore();
}

/** A box with only its far end rounded, as a bar grown from a baseline has. */
export function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ends: 'left' | 'right' | 'top' | 'bottom' | 'all' | 'none' = 'none') {
  const r = Math.min(2.5, Math.abs(w) / 2, Math.abs(h) / 2);
  if (ends === 'none' || r < 1) { ctx.fillRect(x, y, w, h); return; }
  const radii = { left: [r, 0, 0, r], right: [0, r, r, 0], top: [r, r, 0, 0], bottom: [0, 0, r, r], all: [r, r, r, r] }[ends];
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radii);
  ctx.fill();
}

export function inside(ctx: CanvasRenderingContext2D, box: Box, paint: () => void) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.left, box.top, box.width, box.height);
  ctx.clip();
  paint();
  ctx.restore();
}

// ── Axes ────────────────────────────────────────────────────────────────────

export function paintGrid(pen: Pen, scale: Scale, panes: readonly PaneBox[], axisTop: number, compactAxis: boolean) {
  const { plot } = scale;
  const { inks } = pen;
  const step = niceStep(scale.high - scale.low, plot.height, 44, 0.05);
  const right = plot.left + plot.width;
  for (const price of ticksOf(scale.low, scale.high, step)) rule(pen, plot.left, scale.y(price), right, scale.y(price), inks.grid);
  const bottom = panes.length ? panes[panes.length - 1].top + panes[panes.length - 1].height : plot.top + plot.height;
  let said = '';
  for (const at of timeTicks(scale, compactAxis ? 56 : 76)) {
    const x = scale.x(at);
    if (x < plot.left || x > right) continue;
    rule(pen, x, plot.top, x, bottom, inks.grid);
    // Where bars do not keep time, two in a row can start in the same minute.
    const text = scale.warp || at % MINUTE_MS === 0 ? clockOf(at) : clockSeconds(at);
    if (text !== said && x > plot.left + 16 && x < right - 14) write(pen, text, x, axisTop + 10, { align: 'center' });
    said = text;
  }
}

export function paintPriceAxis(pen: Pen, scale: Scale, axisLeft: number, taken: readonly number[]) {
  const step = niceStep(scale.high - scale.low, scale.plot.height, 44, 0.05);
  for (const price of ticksOf(scale.low, scale.high, step)) {
    const y = scale.y(price);
    if (y < scale.plot.top + 6 || y > scale.plot.top + scale.plot.height - 6 || taken.some(at => Math.abs(at - y) < 15)) continue;
    write(pen, priceText(price, step), axisLeft + 7, y);
  }
}

/** Tags pushed apart about one that stays where it is (`kept`; -1 when none does). */
function settle(wanted: readonly number[], kept: number, height: number, top: number, bottom: number): number[] {
  if (kept < 0) return spread(wanted.map(y => ({ y })), height, top, bottom);
  const out = [...wanted];
  const middle = wanted[kept];
  const over = wanted.map((y, i) => ({ y, i })).filter(item => item.i !== kept && item.y <= middle).sort((a, b) => b.y - a.y);
  const under = wanted.map((y, i) => ({ y, i })).filter(item => item.i !== kept && item.y > middle).sort((a, b) => a.y - b.y);
  let edge = middle;
  for (const item of over) out[item.i] = edge = Math.min(item.y, edge - height);
  edge = middle;
  for (const item of under) out[item.i] = edge = Math.max(item.y, edge + height);
  return out;
}

export interface Level { price: number; name: string; /** What its tag on the axis says: its own price when left out, no tag when empty. */ tag?: string; dash?: number[]; color?: string; strong?: boolean; /** Named and tagged only: its line is drawn elsewhere. */ bare?: boolean }
export interface LastPrice { price: number; up: boolean }

const within = (scale: Scale) => (level: { price: number }) => level.price < scale.high && level.price > scale.low;

/** The levels' lines, for under the bars. */
export function paintLevelLines(pen: Pen, scale: Scale, levels: readonly Level[], last: LastPrice | null) {
  const { inks } = pen;
  const { left, width } = scale.plot;
  for (const level of levels.filter(within(scale))) if (!level.bare) rule(pen, left, scale.y(level.price), left + width, scale.y(level.price), level.color ?? inks.text, { dash: level.dash, alpha: level.strong ? 0.9 : 0.55 });
  if (last && within(scale)(last)) rule(pen, left, scale.y(last.price), left + width, scale.y(last.price), last.up ? inks.buyInk : inks.sellInk, { dash: [2, 3], alpha: 0.9 });
}

/** Their names at the plot's left and their prices on the axis, over the bars. Returns where the axis tags went. */
export function paintLevelTags(pen: Pen, scale: Scale, levels: readonly Level[], axis: Box, last: LastPrice | null): number[] {
  const { plot } = scale;
  const { ctx, inks } = pen;
  const shown = levels.filter(within(scale));
  const top = plot.top + 44;
  const names = spread(shown.map(level => ({ y: Math.max(top, scale.y(level.price)) })), 15, top, plot.top + plot.height - 8);
  shown.forEach((level, i) => {
    ctx.font = `600 10px ${inks.font}`;
    const wide = ctx.measureText(level.name).width + 10;
    ctx.fillStyle = inks.surface;
    ctx.globalAlpha = 0.88;
    bar(ctx, plot.left + 3, names[i] - 7, wide, 14, 'all');
    ctx.globalAlpha = 1;
    write(pen, level.name, plot.left + 8, names[i], { size: 10, weight: 600, color: level.color ?? inks.text });
  });
  const pinned = last && within(scale)(last) ? last : null;
  const tags = [...(pinned ? [{ y: scale.y(pinned.price), text: priceText(pinned.price), fill: pinned.up ? inks.buyInk : inks.sellInk }] : []), ...shown.filter(level => level.tag !== '').map(level => ({ y: scale.y(level.price), text: level.tag ?? priceText(level.price), fill: '' }))];
  // The last price keeps its place on the axis; the others give way to it.
  const placed = settle(tags.map(tag => tag.y), pinned ? 0 : -1, 17, plot.top + 8, plot.top + plot.height - 8);
  tags.forEach((tag, i) => {
    const y = placed[i];
    if (tag.fill) {
      ctx.fillStyle = tag.fill;
      bar(ctx, axis.left + 2, y - 9, axis.width - 4, 18, 'all');
      write(pen, tag.text, axis.left + 7, y, { weight: 700, color: inks.surface });
    } else write(pen, tag.text, axis.left + 7, y, { weight: 600, color: inks.text });
  });
  return placed;
}

// ── Bars ────────────────────────────────────────────────────────────────────

/** How much of a footprint fits at this zoom. */
export type Detail = 'figures' | 'shape' | 'candle';
export const detailOf = (barPx: number, rowPx: number): Detail => (barPx < 22 ? 'candle' : barPx < 58 || rowPx < 10.5 ? 'shape' : 'figures');
const CANDLE_ROOM = 9;

export function paintCandle({ ctx, inks }: Pen, scale: Scale, item: FlowBar, x: number, width: number) {
  const up = item.close >= item.open;
  const top = scale.y(Math.max(item.open, item.close));
  const bottom = scale.y(Math.min(item.open, item.close));
  ctx.fillStyle = up ? inks.buy : inks.sell;
  const middle = Math.round(x + width / 2 - 0.5);
  ctx.fillRect(middle, scale.y(item.high), 1, Math.max(1, scale.y(item.low) - scale.y(item.high)));
  bar(ctx, Math.round(x), Math.round(top), Math.max(1, Math.round(width)), Math.max(1, Math.round(bottom - top)), width > 5 ? 'all' : 'none');
}

export interface FootprintLook { style: CellStyle; detail: Detail; rowHeight: number; lot: number; /** What the widest bar stands for. */ full: number; imbalances: boolean; deltas: boolean; /** Cells from this many units are marked; 0 marks none. */ heavy: number }

export function paintFootprint(pen: Pen, scale: Scale, item: FlowBar, x: number, barPx: number, look: FootprintLook) {
  const { ctx, inks } = pen;
  const { style, detail, rowHeight, lot, full, imbalances } = look;
  const gap = Math.max(3, barPx * 0.07);
  paintCandle(pen, scale, item, x + 2, 4);
  const left = Math.round(x + CANDLE_ROOM);
  const width = Math.round(x + barPx - gap) - left;
  const mid = left + Math.round(width / 2);
  const rowPx = (rowHeight / (scale.high - scale.low)) * scale.plot.height;
  const size = clamp(Math.min(rowPx * 0.72, width / 7.4), 8.5, 12);
  const pad = rowPx > 8 ? 1 : rowPx > 4 ? 0.5 : 0;
  const top = scale.plot.top - rowPx;
  const bottom = scale.plot.top + scale.plot.height + rowPx;
  // A solid ground first, so that no line behind the bar strikes through its figures.
  for (const [color, alpha] of [[inks.surface, 1], [inks.text, 0.04]] as const) {
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    bar(ctx, left, scale.y((item.row + item.buys.length) * rowHeight), width, item.buys.length * rowPx, 'all');
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < item.buys.length; i++) {
    const y = scale.y((item.row + i + 1) * rowHeight);
    if (y < top || y > bottom) continue;
    const buy = item.buys[i];
    const sell = item.sells[i];
    const poc = item.row + i === item.poc;
    const yTop = y + pad;
    const high = Math.max(1, rowPx - pad * 2);
    const centre = y + rowPx / 2;
    if (style === 'sides') {
      const half = width / 2 - 1;
      const buyAhead = imbalances && item.buyAhead[i];
      const sellAhead = imbalances && item.sellAhead[i];
      ctx.globalAlpha = sellAhead ? 0.62 : 0.24;
      ctx.fillStyle = inks.sell;
      const sellPx = Math.min(1, sell / full) * half;
      bar(ctx, mid - 1 - sellPx, yTop, sellPx, high, 'left');
      ctx.globalAlpha = buyAhead ? 0.62 : 0.24;
      ctx.fillStyle = inks.buy;
      bar(ctx, mid + 1, yTop, Math.min(1, buy / full) * half, high, 'right');
      ctx.globalAlpha = 1;
      if (detail === 'figures') {
        write(pen, compact(sell / lot), mid - 5, centre, { size, weight: sellAhead ? 750 : 500, align: 'right', color: inks.text, alpha: sellAhead || poc ? 1 : 0.72 });
        write(pen, compact(buy / lot), mid + 5, centre, { size, weight: buyAhead ? 750 : 500, align: 'left', color: inks.text, alpha: buyAhead || poc ? 1 : 0.72 });
      }
      // An imbalance is marked at its outer edge too: colour is not its only sign.
      if (sellAhead) { ctx.fillStyle = inks.sellInk; ctx.fillRect(left, yTop, 2, high); }
      if (buyAhead) { ctx.fillStyle = inks.buyInk; ctx.fillRect(left + width - 2, yTop, 2, high); }
    } else if (style === 'delta') {
      const delta = buy - sell;
      ctx.globalAlpha = 0.08 + Math.min(1, Math.abs(delta) / full) * 0.72;
      ctx.fillStyle = delta >= 0 ? inks.buy : inks.sell;
      bar(ctx, left, yTop, width, high, 'all');
      ctx.globalAlpha = 1;
      if (detail === 'figures') write(pen, signed(delta / lot), mid, centre, { size, weight: 600, align: 'center', color: inks.text });
    } else {
      const both = buy + sell;
      ctx.globalAlpha = poc ? 0.75 : 0.34;
      ctx.fillStyle = inks.volume;
      bar(ctx, left, yTop, Math.max(1, Math.min(1, both / (full * 1.6)) * width), high, 'right');
      ctx.globalAlpha = 1;
      if (detail === 'figures') write(pen, compact(both / lot), left + 5, centre, { size, weight: poc ? 700 : 500, color: inks.text, alpha: poc ? 1 : 0.8 });
    }
    if (poc && rowPx >= 5) { ctx.strokeStyle = inks.text; ctx.lineWidth = 1; ctx.globalAlpha = 0.85; ctx.strokeRect(left + 0.5, Math.round(yTop) + 0.5, width - 1, Math.max(2, Math.round(high) - 1)); ctx.globalAlpha = 1; }
    if (look.heavy && buy + sell >= look.heavy) { ctx.strokeStyle = inks.volume; ctx.lineWidth = 2; ctx.strokeRect(left + 1, Math.round(yTop) + 1, width - 2, Math.max(2, Math.round(high) - 2)); ctx.lineWidth = 1; }
  }
  // Both sides still traded at the very end: three dots, "to be continued".
  ctx.fillStyle = inks.text;
  const dots = (y: number) => { for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.arc(mid + k * 5, y, 1.2, 0, 7); ctx.fill(); } };
  if (item.openHigh) dots(scale.y((item.row + item.buys.length) * rowHeight) - 5);
  if (item.openLow) dots(scale.y(item.row * rowHeight) + 5);
  if (look.deltas && detail === 'figures') write(pen, signed(item.delta / lot), mid, scale.y(item.row * rowHeight) + 16, { size: 11, weight: 700, align: 'center', color: item.delta >= 0 ? inks.buyInk : inks.sellInk });
}

/** Below this zoom a footprint is candles; they then wear the side that led, not the way price went. */
export function paintBars(pen: Pen, scale: Scale, bars: readonly FlowBar[], barPx: number) {
  const width = clamp(barPx * 0.68, 1, 16);
  for (const item of bars) paintCandle(pen, scale, item, scale.x(item.at) + (barPx - width) / 2, width);
}

// ── Layers over the bars ────────────────────────────────────────────────────

export function paintValueArea({ ctx, inks }: Pen, scale: Scale, profile: VolumeProfile, through: number) {
  const top = clamp(scale.y(profile.vah), scale.plot.top, scale.plot.top + scale.plot.height);
  const bottom = clamp(scale.y(profile.val), scale.plot.top, scale.plot.top + scale.plot.height);
  ctx.globalAlpha = 0.045;
  ctx.fillStyle = inks.volume;
  ctx.fillRect(scale.plot.left, top, through - scale.plot.left, bottom - top);
  ctx.globalAlpha = 1;
}

export function paintZones({ ctx, inks }: Pen, scale: Scale, zones: readonly StackedZone[], until: number) {
  for (const zone of zones) {
    const from = scale.x(zone.at);
    const to = scale.x(zone.goneAt ?? until);
    if (to < scale.plot.left || from > scale.plot.left + scale.plot.width) continue;
    const top = scale.y(zone.high);
    const high = Math.max(2, scale.y(zone.low) - top);
    ctx.fillStyle = zone.side > 0 ? inks.buy : inks.sell;
    ctx.globalAlpha = zone.goneAt ? 0.06 : 0.15;
    ctx.fillRect(from, top, Math.max(2, to - from), high);
    ctx.globalAlpha = zone.goneAt ? 0.35 : 0.9;
    // The edge that price comes back to first.
    ctx.fillRect(from, zone.side > 0 ? top : top + high - 1, Math.max(2, to - from), 1);
    ctx.globalAlpha = 1;
  }
}

function line({ ctx }: Pen, points: ReadonlyArray<readonly [number, number]>, color: string, width: number, { dash = [] as number[], alpha = 1 } = {}) {
  if (points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.globalAlpha = alpha;
  ctx.setLineDash(dash);
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.restore();
}

export function paintVwap(pen: Pen, scale: Scale, points: readonly VwapPoint[], bands: boolean) {
  const shown = points.filter(point => { const x = scale.x(point.at + MINUTE_MS); return x > scale.plot.left - 60 && x < scale.plot.left + scale.plot.width + 60; });
  const path = (by: number) => shown.map(point => [scale.x(point.at + MINUTE_MS), scale.y(point.vwap + by * point.sd)] as const);
  if (bands) for (const by of [-2, -1, 1, 2]) line(pen, path(by), pen.inks.average, 1, { alpha: Math.abs(by) === 1 ? 0.6 : 0.35, dash: [4, 3] });
  line(pen, path(0), pen.inks.average, 2);
}

/** The fewest units a trade needs for a bubble, so that about `most` are on screen. */
export function bubbleFloor(big: readonly Print[], from: number, to: number, most: number): number {
  const sizes = big.filter(print => print[0] >= from && print[0] <= to).map(print => print[2]).sort((a, b) => b - a);
  return sizes.length > most ? sizes[most - 1] : 0;
}

export interface Bubble { x: number; y: number; r: number; print: Print }
export function bubblesOf(scale: Scale, big: readonly Print[], floor: number): Bubble[] {
  const end = scale.timeAt(scale.plot.left + scale.plot.width);
  const shown = big.filter(print => print[2] >= floor && print[0] >= scale.from && print[0] <= end && print[1] <= scale.high && print[1] >= scale.low);
  const most = shown.reduce((best, print) => Math.max(best, print[2]), 1);
  // Area, not width, carries the size.
  return shown.map(print => ({ x: scale.x(print[0]), y: scale.y(print[1]), r: Math.max(3, Math.sqrt(print[2] / most) * 15), print })).sort((a, b) => b.r - a.r);
}
export function paintBubbles({ ctx, inks }: Pen, bubbles: readonly Bubble[]) {
  for (const { x, y, r, print } of bubbles) {
    const buy = print[3] >= 0;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = buy ? inks.buy : inks.sell;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 3;
    ctx.strokeStyle = inks.surface;
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = buy ? inks.buyInk : inks.sellInk;
    // A seller's ring is broken: the two are told apart without colour.
    ctx.setLineDash(buy ? [] : [3, 2]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

export interface EventMark { x: number; y: number; event: DeskEvent }
/** Told of in the list only: zones and large orders are drawn in their own way. */
const UNMARKED = new Set<DeskEvent['kind']>(['stacked', 'flipped', 'pulled', 'eaten']);
/** Where each event's badge goes. `beside` finds the left edge of its bar, where a badge in the middle would hide the bar's figures. */
export function marksOf(scale: Scale, events: readonly DeskEvent[], middle: number, beside?: (at: number) => number | null): EventMark[] {
  const out: EventMark[] = [];
  for (const event of events) {
    if (UNMARKED.has(event.kind)) continue;
    const x = beside?.(event.at) ?? scale.x(event.at + (event.exact ? 0 : middle));
    let y = scale.y(event.price) + (event.tone > 0 ? 16 : -16);
    // Two at one spot stand one past the other.
    while (out.some(mark => Math.abs(mark.x - x) < 13 && Math.abs(mark.y - y) < 15)) y += event.tone > 0 ? 17 : -17;
    if (x >= scale.plot.left && x <= scale.plot.left + scale.plot.width && y > scale.plot.top && y < scale.plot.top + scale.plot.height) out.push({ x, y, event });
  }
  return out;
}
const MARK_LETTER: Partial<Record<DeskEvent['kind'], string>> = { absorbed: 'A', diverged: 'D', spent: 'X', swept: 'S', refilled: 'H' };
/** A letter for what happened, in a badge that points the way it leans. */
export function paintMarks(pen: Pen, scale: Scale, marks: readonly EventMark[], middle: number) {
  const { ctx, inks } = pen;
  for (const { event } of marks) if (event.from) line(pen, [[scale.x(event.from.at + middle), scale.y(event.from.price)], [scale.x(event.at + middle), scale.y(event.price)]], event.tone > 0 ? inks.buyInk : inks.sellInk, 1.5, { dash: [5, 3] });
  for (const { x, y, event } of marks) {
    const up = event.tone > 0;
    ctx.fillStyle = up ? inks.buyInk : inks.sellInk;
    ctx.strokeStyle = inks.surface;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 7, y - 7, 14, 14, 4);
    const tip = up ? -1 : 1;
    ctx.moveTo(x - 4, y + 7 * tip);
    ctx.lineTo(x, y + 11 * tip);
    ctx.lineTo(x + 4, y + 7 * tip);
    ctx.stroke();
    ctx.fill();
    write(pen, MARK_LETTER[event.kind] ?? '', x, y, { size: 9.5, weight: 750, align: 'center', color: inks.surface });
  }
}

// ── The book through time ───────────────────────────────────────────────────

export interface HeatImage { canvas: HTMLCanvasElement; from: number; columns: number; row: number; rows: number; /** Units at the top of the ramp. */ full: number }

/** Every column kept, one pixel a slot and a row: drawn stretched under the chart, whatever the zoom. */
export function heatImage(depth: readonly DepthColumn[], inks: Inks): HeatImage | null {
  if (!depth.length) return null;
  const from = depth[0].at;
  const columns = Math.round((depth[depth.length - 1].at - from) / DEPTH_STEP_MS) + 1;
  let low = Infinity;
  let high = -Infinity;
  const sizes: number[] = [];
  for (const [n, column] of depth.entries()) {
    low = Math.min(low, column.row);
    high = Math.max(high, column.row + column.sizes.length - 1);
    if (n % 7 === 0) for (const size of column.sizes) if (size > 0) sizes.push(size);
  }
  const rows = high - low + 1;
  if (columns > 4_000 || rows > 4_000) return null;
  sizes.sort((a, b) => a - b);
  const full = sizes[Math.floor(sizes.length * 0.97)] || 1;
  const canvas = document.createElement('canvas');
  canvas.width = columns;
  canvas.height = rows;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const image = ctx.createImageData(columns, rows);
  const { heat } = inks;
  for (const column of depth) {
    const x = Math.round((column.at - from) / DEPTH_STEP_MS);
    column.sizes.forEach((size, i) => {
      if (!(size > 0)) return;
      const [r, g, b] = heat[Math.round(Math.min(1, size / full) ** 1.15 * (heat.length - 1))];
      const at = ((rows - 1 - (column.row + i - low)) * columns + x) * 4;
      image.data[at] = r;
      image.data[at + 1] = g;
      image.data[at + 2] = b;
      image.data[at + 3] = 255;
    });
  }
  ctx.putImageData(image, 0, 0);
  return { canvas, from, columns, row: low, rows, full };
}

export function paintHeat({ ctx }: Pen, scale: Scale, heat: HeatImage, band: number) {
  ctx.imageSmoothingEnabled = false;
  const left = scale.x(heat.from);
  const right = scale.x(heat.from + heat.columns * DEPTH_STEP_MS);
  const top = scale.y((heat.row + heat.rows) * band);
  const bottom = scale.y(heat.row * band);
  ctx.drawImage(heat.canvas, left, top, right - left, bottom - top);
  ctx.imageSmoothingEnabled = true;
}

/** Best bid and ask through time: one line where they are closer than a pixel. */
export function paintTouch(pen: Pen, scale: Scale, depth: readonly DepthColumn[]) {
  const shown = depth.filter(column => { const x = scale.x(column.at); return x > scale.plot.left - 40 && x < scale.plot.left + scale.plot.width + 40; });
  const middle = shown.map(column => [scale.x(column.at + DEPTH_STEP_MS), scale.y((column.bid && column.ask ? (column.bid + column.ask) / 2 : column.bid || column.ask))] as const);
  line(pen, middle, pen.inks.surface, 4.5, { alpha: 0.8 });
  line(pen, middle, pen.inks.text, 2);
}

/** What waits in the book now, by price, beside the heat map. */
export function paintBookBars({ ctx, inks }: Pen, scale: Scale, book: Book, band: number, gutter: Box) {
  const rows = new Map<number, [number, number]>();
  for (const [levels, side] of [[book.bids, 0], [book.asks, 1]] as const) {
    for (const [price, units] of levels) { const row = rowOf(price, band); const held = rows.get(row) ?? [0, 0]; held[side] += units; rows.set(row, held); }
  }
  const most = Math.max(1, ...[...rows.values()].map(([bid, ask]) => bid + ask));
  const rowPx = (band / (scale.high - scale.low)) * scale.plot.height;
  for (const [row, [bid, ask]] of rows) {
    const y = scale.y((row + 1) * band);
    const width = ((bid + ask) / most) * (gutter.width - 6);
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = bid >= ask ? inks.buy : inks.sell;
    bar(ctx, gutter.left + gutter.width - width, y + (rowPx > 4 ? 0.5 : 0), width, Math.max(1, rowPx - (rowPx > 4 ? 1 : 0)), rowPx > 5 ? 'left' : 'none');
  }
  ctx.globalAlpha = 1;
}

export interface WallMark { x: number; y: number; width: number; height: number; wall: Wall; /** Where its size can be written without covering another's. */ label: { x: number; y: number; width: number; text: string } | null }
/** The largest orders that stood in the book, outlined on its map. What ended each: a cross when it was pulled, a dot when price traded through. */
export function paintWalls(pen: Pen, scale: Scale, walls: readonly Wall[], band: number, lot: number, most: number): WallMark[] {
  const { ctx, inks } = pen;
  const { plot } = scale;
  const right = plot.left + plot.width;
  const seen = walls.filter(wall => wall.price < scale.high && wall.price + band > scale.low && scale.x(wall.to) > plot.left && scale.x(wall.from) < right).sort((a, b) => b.units - a.units).slice(0, most);
  const taken: Array<[number, number]> = [];
  return seen.map(wall => {
    const top = scale.y(wall.price + band);
    const high = Math.max(4, scale.y(wall.price) - top);
    const from = Math.max(plot.left - 4, scale.x(wall.from));
    const to = scale.x(wall.to);
    const width = Math.max(4, to - from);
    ctx.strokeStyle = inks.surface;
    ctx.lineWidth = 3;
    ctx.strokeRect(from, top, width, high);
    ctx.strokeStyle = inks.text;
    ctx.lineWidth = 1;
    ctx.strokeRect(from, top, width, high);
    const middle = top + high / 2;
    if (wall.end === 'pulled' || wall.end === 'eaten') {
      ctx.beginPath();
      if (wall.end === 'eaten') ctx.arc(to, middle, 4, 0, 7);
      else { ctx.moveTo(to - 3.5, middle - 3.5); ctx.lineTo(to + 3.5, middle + 3.5); ctx.moveTo(to + 3.5, middle - 3.5); ctx.lineTo(to - 3.5, middle + 3.5); }
      ctx.strokeStyle = inks.surface;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = ctx.fillStyle = inks.text;
      ctx.lineWidth = 2;
      if (wall.end === 'eaten') ctx.fill(); else ctx.stroke();
    }
    const text = compact(wall.units / lot);
    ctx.font = `650 10px ${inks.font}`;
    const wide = ctx.measureText(text).width + 8;
    const x = clamp(from + 2, plot.left + 2, right - wide - 2);
    const y = top - 8;
    if (width > wide + 10 && y > plot.top + 40 && !taken.some(([tx, ty]) => Math.abs(tx - x) < wide + 6 && Math.abs(ty - y) < 14)) {
      taken.push([x, y]);
      return { x: from, y: top, width, height: high, wall, label: { x, y, width: wide, text } };
    }
    return { x: from, y: top, width, height: high, wall, label: null };
  });
}
/** Their sizes, over the trades: half a figure behind a bubble reads as another figure. */
export function nameWalls(pen: Pen, marks: readonly WallMark[]) {
  const { ctx, inks } = pen;
  for (const { label } of marks) {
    if (!label) continue;
    ctx.fillStyle = inks.surface;
    ctx.globalAlpha = 0.9;
    bar(ctx, label.x, label.y - 7, label.width, 14, 'all');
    ctx.globalAlpha = 1;
    write(pen, label.text, label.x + 4, label.y, { size: 10, weight: 650, color: inks.text });
  }
}

// ── Levels that form as the day goes, and what the reader drew ──────────────

/** The POC and value area as they stood at each moment: steps, as they move by whole rows. */
export function paintDeveloping(pen: Pen, scale: Scale, points: readonly ValuePoint[]) {
  const { ctx, inks } = pen;
  for (const [key, width, dash, alpha] of [['poc', 2, [], 0.8], ['vah', 1, [3, 3], 0.7], ['val', 1, [3, 3], 0.7]] as const) {
    ctx.save();
    ctx.strokeStyle = inks.text;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.setLineDash([...dash]);
    ctx.beginPath();
    points.forEach((point, i) => { const x = scale.x(point.at); const y = scale.y(point[key]); if (i) { ctx.lineTo(x, scale.y(points[i - 1][key])); ctx.lineTo(x, y); } else ctx.moveTo(x, y); });
    ctx.stroke();
    ctx.restore();
  }
}

/** Busy prices nobody has been back to, from the half hour that made them onwards. */
export function paintNaked(pen: Pen, scale: Scale, pocs: readonly NakedPoc[], through: number) {
  for (const poc of pocs) {
    if (poc.price > scale.high || poc.price < scale.low) continue;
    const from = Math.max(scale.plot.left, scale.x(poc.at));
    const y = scale.y(poc.price);
    rule(pen, from, y, through, y, pen.inks.volume, { width: 2, dash: [1, 4] });
    write(pen, `POC ${clockOf(poc.at - 30 * MINUTE_MS)}`, clamp(from + 4, scale.plot.left + 74, scale.plot.left + scale.plot.width - 62), y - 8, { size: 10, weight: 600, color: pen.inks.text });
  }
}

/** An average counted from where the reader put it. */
export function paintAnchored(pen: Pen, scale: Scale, points: readonly VwapPoint[], at: number) {
  const path = points.map(point => [scale.x(point.at + MINUTE_MS), scale.y(point.vwap)] as const);
  line(pen, path, pen.inks.average, 2, { dash: [7, 4] });
  const first = points[0];
  if (!first) return;
  const { ctx, inks } = pen;
  ctx.beginPath();
  ctx.arc(scale.x(at), scale.y(first.vwap), 4, 0, 7);
  ctx.fillStyle = inks.average;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = inks.surface;
  ctx.stroke();
}

/** A stretch the reader measured: its bounds, its range, and what traded at each price in it. */
export function paintStretch(pen: Pen, scale: Scale, held: { from: number; to: number; high: number; low: number }, profile: VolumeProfile | null) {
  const { ctx, inks } = pen;
  const left = scale.x(held.from);
  const right = scale.x(held.to);
  const width = Math.max(2, right - left);
  ctx.fillStyle = inks.text;
  ctx.globalAlpha = 0.05;
  ctx.fillRect(left, scale.plot.top, width, scale.plot.height);
  ctx.globalAlpha = 1;
  for (const x of [left, right]) rule(pen, x, scale.plot.top, x, scale.plot.top + scale.plot.height, inks.text, { dash: [4, 3], alpha: 0.7 });
  for (const price of [held.high, held.low]) rule(pen, left, scale.y(price), right, scale.y(price), inks.text, { alpha: 0.6 });
  if (!profile) return;
  const reach = clamp(width * 0.55, 30, 180);
  const rowPx = (profile.height / (scale.high - scale.low)) * scale.plot.height;
  for (let i = 0; i < profile.buys.length; i++) {
    const y = scale.y((profile.row + i + 1) * profile.height);
    const sell = (profile.sells[i] / profile.most) * reach;
    const buy = (profile.buys[i] / profile.most) * reach;
    const high = Math.max(1, rowPx - (rowPx > 4 ? 1 : 0));
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = inks.sell;
    ctx.fillRect(left, y, sell, high);
    ctx.fillStyle = inks.buy;
    ctx.fillRect(left + sell + 1, y, buy, high);
  }
  ctx.globalAlpha = 1;
  rule(pen, left, scale.y(profile.poc), right, scale.y(profile.poc), inks.text, { width: 2 });
}

// ── The profile beside the chart ────────────────────────────────────────────

/** `area` gives the POC and value area when they were measured on other rows than these. */
export function paintProfile({ ctx, inks }: Pen, scale: Scale, profile: VolumeProfile, gutter: Box, area: VolumeProfile = profile) {
  const rowPx = (profile.height / (scale.high - scale.low)) * scale.plot.height;
  const wide = gutter.width - 6;
  const edge = gutter.left + gutter.width;
  const gap = rowPx > 4 ? 1 : 0;
  for (let i = 0; i < profile.buys.length; i++) {
    const y = scale.y((profile.row + i + 1) * profile.height);
    if (y > scale.plot.top + scale.plot.height || y + rowPx < scale.plot.top) continue;
    const price = (profile.row + i + 0.5) * profile.height;
    const poc = Math.abs(price - area.poc) < Math.max(area.height, profile.height) / 2;
    const buy = (profile.buys[i] / profile.most) * wide;
    const sell = (profile.sells[i] / profile.most) * wide;
    ctx.globalAlpha = poc ? 1 : price < area.vah && price > area.val ? 0.62 : 0.28;
    const high = Math.max(1, rowPx - gap);
    ctx.fillStyle = inks.buy;
    ctx.fillRect(edge - buy, y, buy, high);
    ctx.fillStyle = inks.sell;
    bar(ctx, edge - buy - sell - (rowPx > 3 ? 1 : 0), y, sell, high, rowPx > 5 ? 'left' : 'none');
  }
  ctx.globalAlpha = 1;
}

/** Buys less sells at each price, about a line down the middle: buyers to the right, sellers to the left. */
export function paintDeltaProfile(pen: Pen, scale: Scale, profile: VolumeProfile, gutter: Box) {
  const { ctx, inks } = pen;
  const deltas = profile.buys.map((buy, i) => buy - profile.sells[i]);
  const most = Math.max(1, ...deltas.map(Math.abs));
  const half = gutter.width / 2 - 4;
  const middle = Math.round(gutter.left + gutter.width / 2);
  const rowPx = (profile.height / (scale.high - scale.low)) * scale.plot.height;
  deltas.forEach((delta, i) => {
    const y = scale.y((profile.row + i + 1) * profile.height);
    if (y > scale.plot.top + scale.plot.height || y + rowPx < scale.plot.top) return;
    const width = (Math.abs(delta) / most) * half;
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = delta >= 0 ? inks.buy : inks.sell;
    bar(ctx, delta >= 0 ? middle : middle - width, y, width, Math.max(1, rowPx - (rowPx > 4 ? 1 : 0)), rowPx > 5 ? (delta >= 0 ? 'right' : 'left') : 'none');
  });
  ctx.globalAlpha = 1;
  rule(pen, middle, scale.plot.top, middle, scale.plot.top + scale.plot.height, inks.hair);
}

// ── Panes under the chart ───────────────────────────────────────────────────

export interface PaneBox { key: PaneKey; top: number; height: number }
export const FIGURE_ROWS = ['Delta', 'Delta %', 'Most / least', 'Volume', 'OI change'] as const;

export interface PaneLook { lot: number; barPx: number; /** Left edge of the strip that names each pane. */ names: number; right: number; events: readonly DeskEvent[]; middle: number; split: SizeSplit | null; balance: readonly BalancePoint[] }

export function paintPane(pen: Pen, scale: Scale, pane: PaneBox, bars: readonly FlowBar[], look: PaneLook) {
  const { ctx, inks } = pen;
  const { lot, barPx, names } = look;
  const { plot } = scale;
  const right = plot.left + plot.width;
  const box: Box = { left: plot.left, top: pane.top, width: plot.width, height: pane.height };
  rule(pen, plot.left, pane.top, look.right, pane.top, inks.hair);
  if (pane.key === 'figures') { paintFigures(pen, scale, pane, bars, look); return; }
  const shown = bars.filter(item => scale.x(item.end) > plot.left && scale.x(item.at) < right);
  const last = bars.at(-1);
  const top = pane.top + 7;
  const room = pane.height - 12;
  const width = clamp(barPx * 0.68, 1, 22);
  const at = (item: FlowBar) => scale.x(item.at) + (barPx - width) / 2;
  const title = (name: string, value: string, color = inks.text, most = '') => {
    write(pen, name, names + 8, pane.top + 13, { size: 10.5, weight: 600 });
    write(pen, value, names + 8, pane.top + 28, { size: 12, weight: 700, color });
    if (most && pane.height > 52) write(pen, most, names + 8, pane.top + 43, { size: 10 });
  };

  if (pane.key === 'volume') {
    const most = Math.max(1, ...shown.map(item => item.volume));
    inside(ctx, box, () => {
      for (const item of shown) {
        const buy = (item.buy / most) * room;
        const sell = (item.sell / most) * room;
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = inks.buy;
        bar(ctx, at(item), top + room - buy, width, buy);
        ctx.fillStyle = inks.sell;
        bar(ctx, at(item), top + room - buy - sell - (width > 3 ? 1 : 0), width, sell, 'top');
      }
      ctx.globalAlpha = 1;
    });
    if (last) title('Volume', compact(last.volume / lot), inks.text, `to ${compact(most / lot)}`);
  } else if (pane.key === 'pace') {
    const pace = (item: FlowBar) => item.prints / Math.max(1, (item.end - item.at) / MINUTE_MS);
    const counted = shown.filter(item => item.prints > 0);
    const most = Math.max(1, ...counted.map(pace));
    const usual = bars.reduce((sum, item) => sum + item.prints, 0) / Math.max(1, bars.reduce((sum, item) => sum + (item.prints ? (item.end - item.at) / MINUTE_MS : 0), 0));
    inside(ctx, box, () => {
      ctx.fillStyle = inks.volume;
      for (const item of counted) { const high = (pace(item) / most) * room; ctx.globalAlpha = pace(item) > usual * 1.5 ? 1 : 0.5; bar(ctx, at(item), top + room - high, width, high, 'top'); }
      ctx.globalAlpha = 1;
      if (usual > 0) rule(pen, plot.left, top + room - (usual / most) * room, right, top + room - (usual / most) * room, inks.text, { dash: [3, 3], alpha: 0.6 });
    });
    const done = bars.filter(item => !item.forming && item.prints).at(-1);
    title('Trades a min', done ? compact(pace(done)) : '—', inks.text, usual > 0 ? `usual ${compact(usual)}` : '');
  } else if (pane.key === 'delta') {
    const most = Math.max(1, ...shown.map(item => Math.max(Math.abs(item.top), Math.abs(item.bottom), Math.abs(item.delta))));
    const zero = top + room / 2;
    const px = (value: number) => (value / most) * (room / 2);
    inside(ctx, box, () => {
      rule(pen, plot.left, zero, right, zero, inks.hair);
      for (const item of shown) {
        const x = at(item);
        ctx.fillStyle = item.delta >= 0 ? inks.buy : inks.sell;
        // How far it got inside the bar, behind where it ended.
        ctx.globalAlpha = 0.3;
        if (width > 3) ctx.fillRect(Math.round(x + width / 2 - 0.5), zero - px(item.top), 1, px(item.top) - px(item.bottom));
        ctx.globalAlpha = 0.9;
        const high = Math.max(1, Math.abs(px(item.delta)));
        bar(ctx, x, item.delta >= 0 ? zero - high : zero, width, high, item.delta >= 0 ? 'top' : 'bottom');
      }
      ctx.globalAlpha = 1;
    });
    if (last) title('Delta', signed(last.delta / lot), last.delta >= 0 ? inks.buyInk : inks.sellInk, `to ±${compact(most / lot)}`);
  } else if (pane.key === 'sizes') {
    const { split } = look;
    const seen = (split?.points ?? []).filter(point => scale.x(point.at) > plot.left - 30 && scale.x(point.at) < right + 30);
    if (!split || seen.length < 2) { title('By trade size', '—', inks.muted, 'needs every trade'); return; }
    const values = seen.flatMap(point => [point.small, point.large]);
    const high = Math.max(0, ...values);
    const low = Math.min(0, ...values);
    const y = (value: number) => top + ((high - value) / Math.max(1, high - low)) * room;
    inside(ctx, box, () => {
      rule(pen, plot.left, y(0), right, y(0), inks.hair);
      line(pen, seen.map(point => [scale.x(point.at), y(point.small)] as const), inks.volume, 2, { dash: [5, 3] });
      line(pen, seen.map(point => [scale.x(point.at), y(point.large)] as const), inks.text, 2);
    });
    const end = split.points[split.points.length - 1];
    rule(pen, names + 8, pane.top + 12, names + 22, pane.top + 12, inks.text, { width: 2 });
    write(pen, `Large, ${compact(split.large / lot)}+ lots`, names + 27, pane.top + 12, { size: 10.5, weight: 600 });
    write(pen, signed(end.large / lot), names + 8, pane.top + 26, { size: 12, weight: 700, color: inks.text });
    rule(pen, names + 8, pane.top + 43, names + 22, pane.top + 43, inks.volume, { width: 2, dash: [5, 3] });
    write(pen, `Small, to ${compact(split.small / lot)}`, names + 27, pane.top + 43, { size: 10.5, weight: 600 });
    write(pen, signed(end.small / lot), names + 8, pane.top + 57, { size: 12, weight: 700, color: inks.text });
  } else if (pane.key === 'book') {
    const seen = look.balance.filter(point => scale.x(point.at) > plot.left - 30 && scale.x(point.at) < right + 30);
    const end = look.balance.at(-1);
    if (!end || seen.length < 2) { title('Book balance', '—', inks.muted, 'no order book'); return; }
    // Evened out over a minute, or more when a minute is a pixel or two: the book flickers, its lean does not.
    const over = Math.max(4, Math.round((seen.length * 7) / plot.width));
    const smooth = seen.map((point, i) => { const near = seen.slice(Math.max(0, i - over + 1), i + 1); return [scale.x(point.at + DEPTH_STEP_MS), near.reduce((sum, item) => sum + item.share, 0) / near.length] as const; });
    const reach = Math.max(10, ...smooth.map(point => Math.abs(point[1] - 50))) * 1.05;
    const middle = top + room / 2;
    const y = (share: number) => middle - ((share - 50) / reach) * (room / 2);
    inside(ctx, box, () => {
      for (const [color, from, to] of [[inks.buy, pane.top, middle], [inks.sell, middle, pane.top + pane.height]] as const) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, from, plot.width, to - from);
        ctx.clip();
        ctx.beginPath();
        ctx.moveTo(smooth[0][0], middle);
        for (const [x, share] of smooth) ctx.lineTo(x, y(share));
        ctx.lineTo(smooth[smooth.length - 1][0], middle);
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
      }
      rule(pen, plot.left, middle, right, middle, inks.hair);
      line(pen, smooth.map(([x, share]) => [x, y(share)] as const), inks.text, 1.5);
    });
    title('Book balance', `${end.share.toFixed(0)}% buyers`, end.share >= 50 ? inks.buyInk : inks.sellInk, `level at 50%`);
  } else {
    // Fitted to what is on screen: counted from nought it would be a flat line late in a one-sided day.
    const high = shown.length ? Math.max(...shown.map(item => item.cvdHigh)) : 0;
    const low = shown.length ? Math.min(...shown.map(item => item.cvdLow)) : 0;
    const reach = Math.max(1, high - low);
    const y = (value: number) => top + ((high - value) / reach) * room;
    const x = (item: FlowBar) => scale.x(item.at) + barPx / 2;
    inside(ctx, box, () => {
      const points = bars.filter(item => scale.x(item.end) > plot.left - barPx * 2 && scale.x(item.at) < right + barPx * 2).map(item => [x(item), y(item.cvd)] as const);
      const zero = clamp(y(0), pane.top, pane.top + pane.height);
      for (const [color, from, to] of [[inks.buy, pane.top, zero], [inks.sell, zero, pane.top + pane.height]] as const) {
        if (to <= from || points.length < 2) continue;
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, from, plot.width, to - from);
        ctx.clip();
        ctx.beginPath();
        ctx.moveTo(points[0][0], zero);
        for (const [px, py] of points) ctx.lineTo(px, py);
        ctx.lineTo(points[points.length - 1][0], zero);
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
      }
      if (high >= 0 && low <= 0) rule(pen, plot.left, zero, right, zero, inks.hair);
      if (barPx > 7) { ctx.globalAlpha = 0.3; ctx.fillStyle = inks.text; for (const item of shown) ctx.fillRect(Math.round(x(item)), y(item.cvdHigh), 1, Math.max(1, y(item.cvdLow) - y(item.cvdHigh))); ctx.globalAlpha = 1; }
      line(pen, points, inks.text, 2);
      for (const event of look.events) {
        if (event.from && event.cvd != null) line(pen, [[scale.x(event.from.at + look.middle), y(event.from.cvd)], [scale.x(event.at + look.middle), y(event.cvd)]], event.tone > 0 ? inks.buyInk : inks.sellInk, 1.5, { dash: [5, 3] });
      }
    });
    if (last) title('Running delta', signed(last.cvd / lot), last.cvd >= 0 ? inks.buyInk : inks.sellInk, `${signed(low / lot)} to ${signed(high / lot)}`);
  }
}

/** The bar's figures in a grid under it, each row shaded by its own largest. */
function paintFigures(pen: Pen, scale: Scale, pane: PaneBox, bars: readonly FlowBar[], look: PaneLook) {
  const { ctx, inks } = pen;
  const { lot, barPx, names } = look;
  const { plot } = scale;
  const rowPx = (pane.height - 4) / FIGURE_ROWS.length;
  const shown = bars.filter(item => scale.x(item.end) > plot.left && scale.x(item.at) < plot.left + plot.width);
  const most = {
    delta: Math.max(1, ...shown.map(item => Math.abs(item.delta))), share: Math.max(1, ...shown.map(item => Math.abs(deltaShare(item.buy, item.sell)))),
    volume: Math.max(1, ...shown.map(item => item.volume)), oi: Math.max(1, ...shown.map(item => Math.abs(item.oiChange ?? 0))),
  };
  const text = barPx >= 34;
  const gap = barPx > 12 ? 2 : barPx > 5 ? 1 : 0;
  inside(ctx, { left: plot.left, top: pane.top + 1, width: plot.width, height: pane.height }, () => {
    for (const item of shown) {
      const x = scale.x(item.at) + gap / 2;
      const width = barPx - gap;
      const share = deltaShare(item.buy, item.sell);
      const cells: Array<{ text: string; value: number; of: number; color: string }> = [
        { text: signed(item.delta / lot), value: item.delta, of: most.delta, color: '' },
        { text: pct(share, 0), value: share, of: most.share, color: '' },
        { text: barPx < 62 ? '' : item.est ? '—' : `${signed(item.top / lot)} ${signed(item.bottom / lot)}`, value: 0, of: 1, color: '' },
        { text: compact(item.volume / lot), value: item.volume, of: most.volume, color: inks.volume },
        { text: item.oiChange == null ? '—' : signed(item.oiChange / lot), value: item.oiChange ?? 0, of: most.oi, color: inks.text },
      ];
      cells.forEach((cell, i) => {
        const y = pane.top + 2 + i * rowPx;
        ctx.globalAlpha = cell.value ? 0.06 + Math.min(1, Math.abs(cell.value) / cell.of) * (cell.color === inks.text ? 0.16 : 0.5) : 0.03;
        ctx.fillStyle = cell.color || (cell.value > 0 ? inks.buy : cell.value < 0 ? inks.sell : inks.text);
        bar(ctx, x, y, width, rowPx - 1, 'all');
        ctx.globalAlpha = 1;
        if (text && cell.text) write(pen, cell.text, x + width / 2, y + rowPx / 2 - 0.5, { size: barPx >= 48 ? 10.5 : 9.5, weight: 600, align: 'center', color: inks.text });
      });
    }
  });
  FIGURE_ROWS.forEach((name, i) => write(pen, name, names + 8, pane.top + 2 + (i + 0.5) * rowPx, { size: 10.5, weight: 600 }));
}

// ── Over everything, as the pointer moves ───────────────────────────────────

export function paintCross(pen: Pen, scale: Scale, at: { x: number; y: number | null; time: string; price: string | null }, bottom: number, axis: Box, axisTop: number) {
  const { ctx, inks } = pen;
  const { plot } = scale;
  rule(pen, at.x, plot.top, at.x, bottom, inks.text, { dash: [3, 3], alpha: 0.55 });
  ctx.font = `600 11px ${inks.font}`;
  const wide = ctx.measureText(at.time).width + 14;
  const left = clamp(at.x - wide / 2, plot.left, plot.left + plot.width - wide);
  ctx.fillStyle = inks.text;
  bar(ctx, left, axisTop + 1, wide, 18, 'all');
  write(pen, at.time, left + wide / 2, axisTop + 10, { weight: 600, align: 'center', color: inks.surface });
  if (at.y == null || at.price == null) return;
  rule(pen, plot.left, at.y, axis.left, at.y, inks.text, { dash: [3, 3], alpha: 0.55 });
  ctx.fillStyle = inks.text;
  bar(ctx, axis.left + 2, at.y - 9, axis.width - 4, 18, 'all');
  write(pen, at.price, axis.left + 7, at.y, { weight: 600, color: inks.surface });
}

export function paintNote(pen: Pen, text: string, x: number, y: number) {
  const { ctx, inks } = pen;
  ctx.font = `600 10.5px ${inks.font}`;
  ctx.fillStyle = inks.surface;
  ctx.globalAlpha = 0.86;
  bar(ctx, x - 4, y - 8, ctx.measureText(text).width + 8, 16, 'all');
  ctx.globalAlpha = 1;
  write(pen, text, x, y, { size: 10.5, weight: 600 });
}
