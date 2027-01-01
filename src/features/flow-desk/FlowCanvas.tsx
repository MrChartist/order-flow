import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowsOutLineHorizontalIcon, MinusIcon, PlusIcon, SkipForwardIcon } from '@/assets/svg/icons';
import { DEPTH_STEP_MS, MINUTE_MS } from '@/lib/orderFlow';
import { useTheme } from '@/lib/useTheme';
import { clockOf } from '../market-flow/marketFlowModel';
import { useBox } from '../market-flow/useBox';
import { buildBars, stackedZones, type FlowBar } from './bars';
import { TIMED, type DeskPrefs, type PaneKey } from './deskPrefs';
import { EVENT_SPAN, rangeOf, type DeskRead } from './deskRead';
import { clockSeconds, compact, deltaShare, lotsOf, pct, priceText, signedLots, spanText } from './deskText';
import { readInks } from './inks';
import {
  bubbleFloor, bubblesOf, detailOf, FIGURE_ROWS, heatImage, inside, marksOf, paintBars, paintBookBars, paintBubbles, paintCross, paintFootprint, paintGrid, paintHeat, paintLevelLines, paintLevelTags, paintMarks,
  paintNote, paintPane, paintPriceAxis, paintProfile, paintTouch, paintValueArea, paintVwap, paintZones, type Bubble, type EventMark, type Level, type PaneBox, type Pen,
} from './paint';
import { rowsFor, volumeProfile } from './profile';
import { clamp, makeScale, type Box, type Scale } from './scale';
import type { TapeView } from './tapeStore';

type TimedMode = 'footprint' | 'candles' | 'depth';
/** Where the reader has moved the chart to; null is wherever it puts itself. */
interface Look { end: number | null; perPx: number | null; price: { high: number; low: number } | null }
const HOME: Look = { end: null, perPx: null, price: null };

interface FlowCanvasProps {
  view: TapeView;
  version: number;
  read: DeskRead;
  prefs: DeskPrefs;
  mode: TimedMode;
  /** The session's opening and closing times. */
  open: number;
  options: readonly Level[];
  /** A moment to bring into view; a new object asks again. */
  jump: { at: number } | null;
  phone: boolean;
  label: string;
}

const AXIS_HEIGHT = 21;
const PANE_HEIGHT: Record<PaneKey, number> = { volume: 62, delta: 66, cvd: 74, pace: 56, figures: FIGURE_ROWS.length * 16 + 5 };
/** Room a figure needs: the rows are put together until each has it. */
const ROW_PX = 15;

function areasOf(width: number, height: number, gutter: boolean, panes: readonly PaneKey[], phone: boolean, axisWidth: number) {
  const strip = Math.max(gutter ? axisWidth + clamp(Math.round(width * 0.13), 52, 128) : axisWidth, panes.length ? 96 : 0);
  const plotWidth = Math.max(40, width - strip);
  const wanted = panes.map(key => PANE_HEIGHT[key]);
  const room = (height - AXIS_HEIGHT) * 0.48;
  const fixed = panes.includes('figures') ? PANE_HEIGHT.figures : 0;
  const loose = wanted.reduce((sum, value) => sum + value, 0) - fixed;
  const squeeze = loose > 0 ? clamp((room - fixed) / loose, 0.6, 1) : 1;
  const boxes: PaneBox[] = [];
  let used = 0;
  panes.forEach((key, i) => {
    const high = Math.round(key === 'figures' ? wanted[i] : wanted[i] * squeeze);
    if (used + high > Math.max(room, 70)) return;
    boxes.push({ key, top: used, height: high });
    used += high;
  });
  const plotHeight = Math.max(60, height - AXIS_HEIGHT - used);
  for (const box of boxes) box.top += plotHeight;
  const plot: Box = { left: 0, top: 0, width: plotWidth, height: plotHeight };
  const axis: Box = { left: width - axisWidth, top: 0, width: axisWidth, height: plotHeight };
  const side: Box = { left: plotWidth, top: 0, width: strip - axisWidth, height: plotHeight };
  return { plot, axis, side, panes: boxes, axisTop: height - AXIS_HEIGHT, bottom: height - AXIS_HEIGHT, names: plotWidth };
}

/** Room for a price with its paise, in the axis's bold tags. */
export const axisFor = (price: number) => 16 + priceText(price).length * 6.9;
/** Kept free at the top for the legend. */
const LEGEND_PX = 32;

/** How much time a pixel holds before the reader zooms. */
function homeZoom(mode: TimedMode, span: number, width: number, open: number, now: number, phone: boolean): number {
  if (mode === 'footprint') return (span * MINUTE_MS) / (phone ? 74 : clamp(width / Math.round(width / 88), 78, 110));
  if (mode === 'depth') return ((phone ? 40 : 100) * MINUTE_MS) / width;
  // The day so far, unless that would squeeze the bars to threads.
  const day = Math.max(60 * MINUTE_MS, now - open) / Math.max(60, width - 42);
  return clamp(day, (span * MINUTE_MS) / 18, (span * MINUTE_MS) / 3.5);
}

interface Hover { x: number; y: number; bar: FlowBar | null; keyed: boolean }

/** The chart over time: footprints, candles or the book's heat map, with the profile beside it and the panes under it. */
export function FlowCanvas({ view, version, read, prefs, mode, open, options, jump, phone, label }: FlowCanvasProps) {
  const [hostRef, box] = useBox<HTMLDivElement>();
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const base = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const attach = useCallback((node: HTMLDivElement | null) => { hostRef(node); setHost(node); }, [hostRef]);
  const theme = useTheme();
  const [fonts, setFonts] = useState(0);
  useEffect(() => { void document.fonts?.ready.then(() => setFonts(1)); }, []);
  // The stylesheet answers differently per theme and palette
  const inks = useMemo(() => (host ? readInks(host) : null), [host, theme, prefs.alt, fonts]);

  const { span, layers } = prefs;
  const width = span * MINUTE_MS;
  const [look, setLook] = useState<Look>(HOME);
  const shape = `${mode}|${span}|${view.symbol}|${view.session}`;
  const shapeRef = useRef(shape);
  if (shapeRef.current !== shape) { shapeRef.current = shape; if (look !== HOME) setLook(HOME); }

  const panes = prefs.panes[mode];
  const gutter = mode === 'depth' ? Boolean(view.book) : layers.profile;
  const axisWidth = axisFor(read.price);
  const areas = useMemo(() => areasOf(box.width || 800, box.height || 480, gutter, panes, phone, axisWidth), [box, gutter, panes, phone, axisWidth]);
  const { plot } = areas;

  // ── Where it stands ─────────────────────────────────────────────────────
  const last = view.minutes.at(-1);
  const edge = last ? Math.max(mode === 'depth' ? view.now : 0, open + (Math.floor((last.at - open) / width) + 1) * width) : open + width;
  const perPx = look.perPx ?? homeZoom(mode, span, plot.width, open, edge, phone);
  const breathing = (mode === 'footprint' ? 10 : 34) * perPx;
  // Early in the day the bars start at the left and grow to the right.
  const home = Math.max(edge + breathing, open + plot.width * perPx - 2 * perPx);
  const end = look.end ?? home;
  const from = end - plot.width * perPx;
  const barPx = width / perPx;

  // Only a new request moves the chart.
  useEffect(() => { if (jump) setLook(held => ({ ...held, price: null, end: clamp(jump.at + width / 2 + (plot.width * perPx) / 2, open + plot.width * perPx * 0.5, home) })); }, [jump]);

  const scale = useMemo<Scale>(() => {
    if (look.price) return makeScale(plot, end, perPx, look.price.high, look.price.low);
    const seen = rangeOf(view.minutes, from, end) ?? read.range ?? { high: 1, low: 0 };
    const least = view.band * 12;
    const pad = Math.max((seen.high - seen.low) * (mode === 'footprint' ? 0.05 : 0.07), (least - (seen.high - seen.low)) / 2, view.band * (mode === 'depth' ? 14 : 2));
    const top = (seen.high - seen.low + pad * 2) * (LEGEND_PX / plot.height);
    return makeScale(plot, end, perPx, seen.high + pad + top, seen.low - pad);
    // `version` stands for the minutes, which change in place
  }, [plot, end, perPx, look.price, version, view, mode, read.range]);

  // Rows put together so that each has room for its figures; the last answer stands while it still fits.
  const heldMerge = useRef(1);
  const reach = scale.high - scale.low;
  const merge = (() => {
    if (prefs.merge) return prefs.merge;
    const px = (rows: number) => (rows * view.band / reach) * plot.height;
    const now = px(heldMerge.current);
    const cells = detailOf(barPx, 20) === 'figures';
    if (now >= (cells ? 12.5 : 5) && now <= (cells ? 30 : 14)) return heldMerge.current;
    return (heldMerge.current = rowsFor(reach, view.band, plot.height / (cells ? ROW_PX : 7)));
  })();
  const rowHeight = merge * view.band;
  const bars = useMemo(
    () => buildBars(view.minutes, { span, open, merge, ratio: prefs.ratio, now: view.now, oiAt: read.oiAt }),
    // `version` stands for the minutes
    [version, view, span, open, merge, prefs.ratio, read.oiAt],
  );
  const rowPx = (rowHeight / reach) * plot.height;
  const detail = mode === 'footprint' ? detailOf(barPx, rowPx) : 'candle';
  const zones = useMemo(() => (detail === 'candle' ? read.zones : stackedZones(bars, rowHeight)), [detail, read.zones, bars, rowHeight]);
  const fine = rowsFor(reach, view.band, plot.height / 5);
  const beside = useMemo(() => {
    if (!layers.profile || mode === 'depth') return null;
    const minutes = prefs.scope === 'view' ? view.minutes.filter(minute => minute.at + MINUTE_MS > from && minute.at < end) : view.minutes;
    return volumeProfile(minutes, view.band, fine);
    // `version` stands for the minutes
  }, [version, view, layers.profile, mode, prefs.scope, prefs.scope === 'view' ? from : 0, prefs.scope === 'view' ? end : 0, fine]);
  const heat = useMemo(() => (mode === 'depth' && inks ? heatImage(view.depth, inks) : null), [version, view, mode, inks]);

  const levels = useMemo<Level[]>(() => {
    const area = prefs.scope === 'view' && beside ? beside : read.profile;
    const average = read.vwap.at(-1)?.vwap;
    return [
      ...(layers.value && area && mode !== 'depth' ? [{ price: area.poc, name: 'POC', strong: true }, { price: area.vah, name: 'VAH', dash: [2, 3] }, { price: area.val, name: 'VAL', dash: [2, 3] }] : []),
      ...(layers.vwap && average && mode !== 'depth' ? [{ price: average, name: 'VWAP', color: inks?.average, bare: true }] : []),
      ...(layers.options ? options : []),
    ];
  }, [beside, prefs.scope, read.profile, read.vwap, layers.value, layers.vwap, layers.options, options, mode, inks]);

  // ── Paint ───────────────────────────────────────────────────────────────
  const painted = useRef<{ bubbles: Bubble[]; marks: EventMark[] }>({ bubbles: [], marks: [] });
  useLayoutEffect(() => {
    const canvas = base.current;
    if (!canvas || !inks || !box.width) return;
    const ctx = fit(canvas, box.width, box.height);
    if (!ctx) return;
    const pen: Pen = { ctx, inks };
    const { axis, side, axisTop, names } = areas;
    paintGrid(pen, scale, areas.panes, axisTop, phone);
    const through = plot.left + plot.width;
    const middle = (EVENT_SPAN * MINUTE_MS) / 2;
    let bubbles: Bubble[] = [];
    let marks: EventMark[] = [];
    const area = prefs.scope === 'view' && beside ? beside : read.profile;
    const now = read.price ? { price: read.price, up: read.price >= read.first } : null;
    inside(ctx, plot, () => {
      if (mode === 'depth') {
        if (heat) paintHeat(pen, scale, heat, view.band);
        paintLevelLines(pen, scale, levels, now);
        paintTouch(pen, scale, view.depth);
      } else {
        if (layers.value && area) paintValueArea(pen, scale, area, through);
        if (layers.zones) paintZones(pen, scale, zones, edge);
        paintLevelLines(pen, scale, levels, now);
        // Under a footprint the average must not strike through its figures; over candles it must be seen.
        if (layers.vwap && detail !== 'candle') paintVwap(pen, scale, read.vwap, layers.bands);
        if (detail === 'candle') paintBars(pen, scale, bars, barPx);
        else {
          const shown = bars.filter(item => scale.x(item.end) > 0 && scale.x(item.at) < through);
          const sizes = shown.flatMap(item => (prefs.cells === 'delta' ? item.buys.map((buy, i) => Math.abs(buy - item.sells[i])) : [...item.buys, ...item.sells])).filter(size => size > 0).sort((a, b) => a - b);
          const full = sizes[Math.floor(sizes.length * 0.985)] || 1;
          for (const item of shown) paintFootprint(pen, scale, item, scale.x(item.at), barPx, { style: prefs.cells, detail, rowHeight, lot: view.lot, full, imbalances: layers.imbalances, deltas: !areas.panes.some(pane => pane.key === 'figures') });
        }
        if (layers.vwap && detail === 'candle') paintVwap(pen, scale, read.vwap, layers.bands);
      }
      if (layers.big && detail !== 'figures') {
        bubbles = bubblesOf(scale, view.big, prefs.least ? prefs.least * view.lot : bubbleFloor(view.big, from, end, phone ? 14 : mode === 'depth' ? 40 : 26));
        paintBubbles(pen, bubbles);
      }
    });
    inside(ctx, { left: 0, top: 0, width: box.width, height: plot.height }, () => {
      if (layers.events && mode !== 'depth') { marks = marksOf(scale, read.events, middle); paintMarks(pen, scale, marks, middle); }
      if (mode === 'depth' && view.book) paintBookBars(pen, scale, view.book, view.band, side);
      else if (beside) paintProfile(pen, scale, beside, side, area ?? beside);
      if (side.width > 40) paintNote(pen, mode === 'depth' ? 'Waiting now' : prefs.scope === 'view' ? 'On screen' : 'Session', side.left + 6, 11);
    });
    paintPriceAxis(pen, scale, axis.left, paintLevelTags(pen, scale, levels, axis, now));
    for (const pane of areas.panes) paintPane(pen, scale, pane, bars, { lot: view.lot, barPx, names, right: box.width, events: layers.events ? read.events : [], middle });
    painted.current = { bubbles, marks };
  });

  // ── Pointer and keys ────────────────────────────────────────────────────
  const [hover, setHover] = useState<Hover | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ look: Look; x: number; y: number; moved: boolean; axis: boolean; spread: number; at: number } | null>(null);
  const live = useRef({ end, perPx, home, scale, plot, axis: areas.axis, open });
  live.current = { end, perPx, home, scale, plot, axis: areas.axis, open };

  const keep = useCallback((next: { end: number; perPx: number; price?: Look['price'] }, follow: boolean) => {
    const { home: now, plot: at, open: start } = live.current;
    const zoom = clamp(next.perPx, (MINUTE_MS * 2) / at.width, (420 * MINUTE_MS) / at.width);
    const most = now + at.width * zoom * 0.45;
    const stop = clamp(next.end, start + at.width * zoom * 0.25, most);
    setLook(held => ({ end: follow ? null : stop, perPx: zoom, price: next.price === undefined ? held.price : next.price }));
  }, []);
  const zoom = useCallback((by: number, x?: number) => {
    const { end: stop, perPx: held, home: now, plot: at } = live.current;
    const pinned = stop === now && (x == null || x > at.width * 0.8);
    const anchor = x == null ? stop : stop - (at.width - x) * held;
    const next = held * by;
    keep({ perPx: next, end: x == null ? stop : anchor + (at.width - x) * next }, pinned);
  }, [keep]);

  useEffect(() => {
    if (!host) return undefined;
    const onWheel = (event: WheelEvent) => {
      const rect = host.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const { plot: at, axis, perPx: held, end: stop, scale: now } = live.current;
      event.preventDefault();
      setHover(null);
      if (x > axis.left && y < at.height) { const by = Math.exp(event.deltaY * 0.0015); const middle = (now.high + now.low) / 2; const half = ((now.high - now.low) / 2) * by; setLook(look => ({ ...look, price: { high: middle + half, low: middle - half } })); return; }
      const across = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
      if (Math.abs(across) > Math.abs(event.deltaY) || event.shiftKey) keep({ perPx: held, end: stop + across * held }, false);
      else zoom(Math.exp(clamp(event.deltaY, -120, 120) * (event.ctrlKey ? 0.01 : 0.0022)), clamp(x, 0, at.width));
    };
    host.addEventListener('wheel', onWheel, { passive: false });
    return () => host.removeEventListener('wheel', onWheel);
  }, [host, keep, zoom]);

  const local = (event: ReactPointerEvent) => { const rect = event.currentTarget.getBoundingClientRect(); return { x: event.clientX - rect.left, y: event.clientY - rect.top }; };
  const barAt = (x: number) => { const at = scale.timeAt(x); return bars.find(item => at >= item.at && at < item.end) ?? null; };
  const onDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
    const at = local(event);
    pointers.current.set(event.pointerId, at);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const both = [...pointers.current.values()];
    drag.current = { look: { end, perPx, price: { high: scale.high, low: scale.low } }, x: at.x, y: at.y, moved: false, axis: at.x > areas.axis.left && at.y < plot.height, spread: both.length === 2 ? Math.max(20, Math.abs(both[0].x - both[1].x)) : 0, at: both.length === 2 ? (both[0].x + both[1].x) / 2 : at.x };
  };
  const onMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const at = local(event);
    const held = drag.current;
    if (!held || !pointers.current.has(event.pointerId)) { if (event.pointerType === 'mouse') setHover(at.x >= 0 && at.x < plot.width && at.y < areas.bottom ? { ...at, bar: barAt(at.x), keyed: false } : null); return; }
    pointers.current.set(event.pointerId, at);
    const both = [...pointers.current.values()];
    const start = held.look;
    if (both.length === 2 && held.spread) {
      const next = start.perPx! * (held.spread / Math.max(20, Math.abs(both[0].x - both[1].x)));
      const anchor = start.end! - (plot.width - held.at) * start.perPx!;
      held.moved = true;
      keep({ perPx: next, end: anchor + (plot.width - held.at) * next }, false);
      return;
    }
    const dx = at.x - held.x;
    const dy = at.y - held.y;
    if (!held.moved && Math.hypot(dx, dy) < 4) return;
    held.moved = true;
    setHover(null);
    const range = start.price!.high - start.price!.low;
    if (held.axis) {
      const by = Math.exp(dy * 0.006);
      const middle = (start.price!.high + start.price!.low) / 2;
      setLook(now => ({ ...now, price: { high: middle + (range / 2) * by, low: middle - (range / 2) * by } }));
      return;
    }
    // Sideways until the hand clearly means up or down too: a small slip must not stop the prices fitting themselves.
    const tilt = look.price || Math.abs(dy) > 24 ? (dy / plot.height) * range : 0;
    keep({ perPx: start.perPx!, end: start.end! - dx * start.perPx!, price: tilt ? { high: start.price!.high + tilt, low: start.price!.low + tilt } : null }, false);
  };
  const onUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const held = drag.current;
    pointers.current.delete(event.pointerId);
    if (pointers.current.size) return;
    drag.current = null;
    if (held && !held.moved && event.pointerType !== 'mouse') { const at = local(event); const item = barAt(at.x); setHover(now => (item && now?.bar?.at !== item.at && at.x < plot.width ? { ...at, bar: item, keyed: false } : null)); }
  };
  const reset = () => { setLook(HOME); setHover(null); };
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.metaKey || event.ctrlKey || event.altKey) return;
    const at = hover?.bar ? bars.findIndex(item => item.at === hover.bar!.at) : bars.length;
    const step = (next: number) => {
      const item = bars[clamp(next, 0, bars.length - 1)];
      if (!item) return;
      const x = scale.x(item.at) + barPx / 2;
      if (x < 20 || x > plot.width - 10) keep({ perPx, end: item.at + width / 2 + (plot.width * perPx) / 2 }, false);
      setHover({ x: clamp(x, 0, plot.width), y: scale.y(item.close), bar: item, keyed: true });
    };
    const keys: Record<string, () => void> = {
      ArrowLeft: () => step(at - 1), ArrowRight: () => step(at + 1), Home: () => step(0), End: () => { reset(); step(bars.length - 1); },
      '+': () => zoom(1 / 1.25), '=': () => zoom(1 / 1.25), '-': () => zoom(1.25), 0: reset, Escape: () => setHover(null),
    };
    const act = keys[event.key];
    if (!act) return;
    event.preventDefault();
    if (event.key === 'Escape') { if (!hover) return; event.stopPropagation(); }
    act();
  };

  // The bar under the pointer goes on changing while it is the live one.
  const held = hover?.bar ? bars.find(item => item.at === hover.bar!.at) ?? null : null;
  const overRow = hover && !hover.keyed && hover.y < plot.height && held ? Math.floor(scale.priceAt(hover.y) / rowHeight) - held.row : -1;
  useLayoutEffect(() => {
    const canvas = over.current;
    if (!canvas || !inks || !box.width) return;
    const ctx = fit(canvas, box.width, box.height);
    if (!ctx || !hover) return;
    const onPlot = hover.y < plot.height;
    const x = held && mode !== 'depth' ? scale.x(held.at) + barPx / 2 : hover.x;
    paintCross({ ctx, inks }, scale, { x, y: onPlot ? hover.y : null, time: mode === 'depth' ? clockOf(scale.timeAt(hover.x)) : held ? spanText(held.at, span) : clockOf(scale.timeAt(hover.x)), price: onPlot ? priceText(scale.priceAt(hover.y)) : null }, areas.bottom, areas.axis, areas.axisTop);
  });

  const near = hover && !hover.keyed ? nearest(painted.current, hover) : null;
  const waiting = mode === 'depth' && hover && hover.y < plot.height ? waitingAt(view, scale, hover) : null;
  const grade = view.kind === 'modelled' ? 'Modelled trades and book' : read.estimated ? 'Estimated from candles' : null;
  const away = look.end != null || look.price != null || look.perPx != null;
  return (
    <div className="mf-fc" ref={attach} tabIndex={0} role="group" aria-label={`${label}. Left and right arrows step through the bars, plus and minus zoom, 0 resets.`}
      data-mode={mode} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={() => { if (!drag.current) setHover(held => (held?.keyed ? held : null)); }}
      onDoubleClick={event => { if (!(event.target as HTMLElement).closest('button')) reset(); }} onKeyDown={onKey}>
      <canvas ref={base} aria-hidden="true" />
      <canvas ref={over} aria-hidden="true" />
      <div className="mf-fc__legend" style={{ maxWidth: Math.max(120, plot.width - (phone ? 90 : 190)) }}>
        {grade && <b className="mf-fc__grade">{phone ? grade.split(' ')[0] : grade}</b>}
        {mode === 'depth' ? heat && <span className="mf-fc__ramp">0<i aria-hidden="true" />{lotsOf(heat.full, view.lot)}+ lots waiting</span>
          : mode === 'footprint' && prefs.cells === 'volume' ? <span><i className="is-volume" aria-hidden="true" />Traded, lots</span>
            : <><span><i className="is-sell" aria-hidden="true" />{phone ? 'Sold' : 'Sold at the bid'}</span><span><i className="is-buy" aria-hidden="true" />{phone ? 'Bought' : 'Bought at the ask'}</span></>}
        {mode === 'footprint' && detail !== 'figures' && <span className="mf-fc__hint">Zoom in for the figures</span>}
      </div>
      <div className="mf-fc__tools" style={{ right: box.width - plot.width + 6 }}>
        <button type="button" onClick={() => zoom(1.25)} aria-label="Zoom out" title="Zoom out"><MinusIcon size={13} aria-hidden="true" /></button>
        <button type="button" onClick={() => zoom(1 / 1.25)} aria-label="Zoom in" title="Zoom in"><PlusIcon size={13} aria-hidden="true" /></button>
        <button type="button" onClick={reset} disabled={!away} aria-label="Reset the chart" title="Reset the chart (double-click)"><ArrowsOutLineHorizontalIcon size={13} aria-hidden="true" /></button>
        {look.end != null && look.end < edge && <button type="button" className="mf-fc__latest" onClick={() => setLook(now => ({ ...now, end: null }))}><SkipForwardIcon size={12} weight="fill" aria-hidden="true" />Latest</button>}
      </div>
      {hover && (held || waiting) && (
        <div className="mf-fc__tip" style={tipPlace(hover, plot, box)}>
          {waiting ? (
            <>
              <strong>{clockSeconds(waiting.at)}</strong>
              <dl>
                <dt>Price row</dt><dd>{priceText(waiting.price)}</dd>
                <dt>Waiting to {waiting.bid ? 'buy' : 'sell'}</dt><dd>{waiting.units == null ? 'Out of the book’s reach' : `${lotsOf(waiting.units, view.lot)} lots`}</dd>
              </dl>
            </>
          ) : held && <BarTip bar={held} row={overRow} rowHeight={rowHeight} lot={view.lot} span={span} />}
          {near && <p className={`mf-fc__near is-${near.tone > 0 ? 'up' : 'down'}`}><b>{near.title}</b>{near.detail}</p>}
        </div>
      )}
      <p className="is-visually-hidden" aria-live="polite">{hover?.keyed && held ? `${spanText(held.at, span)}: closed ${priceText(held.close)}, delta ${signedLots(held.delta, view.lot)} lots, volume ${lotsOf(held.volume, view.lot)} lots` : ''}</p>
      {mode === 'depth' && !view.depth.length && <p className="mf-fc__empty">{view.kind === 'trades' ? 'No order book has come in yet.' : view.past ? 'No order book was kept by then.' : 'This source sends no order book, so there is no depth map. The other charts work from its candles.'}</p>}
    </div>
  );

  function nearest({ bubbles, marks }: { bubbles: Bubble[]; marks: EventMark[] }, at: Hover) {
    const mark = marks.find(item => Math.hypot(item.x - at.x, item.y - at.y) < 13);
    if (mark) return { tone: mark.event.tone, title: mark.event.title, detail: mark.event.detail };
    const bubble = [...bubbles].reverse().find(item => Math.hypot(item.x - at.x, item.y - at.y) < item.r + 2);
    if (!bubble) return null;
    const [when, price, units, side] = bubble.print;
    return { tone: side, title: `${lotsOf(units, view.lot)} lots ${side >= 0 ? 'bought' : 'sold'} in one trade`, detail: `at ${priceText(price)}, ${clockSeconds(when)}` };
  }
}

function BarTip({ bar, row, rowHeight, lot, span }: { bar: FlowBar; row: number; rowHeight: number; lot: number; span: number }) {
  const has = row >= 0 && row < bar.buys.length;
  return (
    <>
      <strong>{spanText(bar.at, span)}{bar.forming ? ' · forming' : ''}</strong>
      {has && (
        <p className="mf-fc__row">
          <span>{priceText((bar.row + row) * rowHeight)} to {priceText((bar.row + row + 1) * rowHeight)}</span>
          <b className="is-down">{lotsOf(bar.sells[row], lot)}</b><i>×</i><b className="is-up">{lotsOf(bar.buys[row], lot)}</b>
        </p>
      )}
      <dl>
        <dt>Open / close</dt><dd>{priceText(bar.open)} / {priceText(bar.close)}</dd>
        <dt>High / low</dt><dd>{priceText(bar.high)} / {priceText(bar.low)}</dd>
        <dt>Bought / sold</dt><dd>{lotsOf(bar.buy, lot)} / {lotsOf(bar.sell, lot)}</dd>
        <dt>Delta</dt><dd className={bar.delta >= 0 ? 'is-up' : 'is-down'}>{signedLots(bar.delta, lot)} ({pct(deltaShare(bar.buy, bar.sell))})</dd>
        {!bar.est && <><dt>Delta’s range</dt><dd>{signedLots(bar.bottom, lot)} to {signedLots(bar.top, lot)}</dd></>}
        <dt>Running delta</dt><dd>{signedLots(bar.cvd, lot)}</dd>
        <dt>Most traded</dt><dd>{priceText((bar.poc + 0.5) * rowHeight)}</dd>
        {bar.oiChange != null && <><dt>OI change</dt><dd>{signedLots(bar.oiChange, lot)}</dd></>}
        {bar.prints > 0 && <><dt>Trades</dt><dd>{compact(bar.prints)}</dd></>}
      </dl>
      {(bar.openHigh || bar.openLow) && <p className="mf-fc__row"><span>Unfinished at the {bar.openHigh && bar.openLow ? 'high and low' : bar.openHigh ? 'high' : 'low'}</span></p>}
      {bar.est && <p className="mf-fc__row"><span>Sides estimated from the candles</span></p>}
    </>
  );
}

/** What the book held at the pointer's time and price. */
function waitingAt(view: TapeView, scale: Scale, hover: Hover) {
  const at = scale.timeAt(hover.x);
  const column = view.depth.find(item => at >= item.at && at < item.at + DEPTH_STEP_MS);
  if (!column) return null;
  const row = Math.floor(scale.priceAt(hover.y) / view.band);
  return { at: column.at, price: row * view.band, units: column.sizes[row - column.row] ?? null, bid: (row + 0.5) * view.band < (column.bid + column.ask) / 2 };
}

function tipPlace(hover: Hover, plot: Box, box: { width: number; height: number }) {
  const right = hover.x > plot.width / 2;
  return { [right ? 'right' : 'left']: right ? box.width - hover.x + 18 : hover.x + 18, top: clamp(hover.y - 60, 6, Math.max(6, box.height - 268)) };
}

/** Sizes a canvas to its box at the screen's own density and hands back a clean pen. */
export function fit(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const density = Math.min(3, window.devicePixelRatio || 1);
  const w = Math.round(width * density);
  const h = Math.round(height * density);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; canvas.style.width = `${width}px`; canvas.style.height = `${height}px`; }
  ctx.setTransform(density, 0, 0, density, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return ctx;
}

export const isTimed = (mode: DeskPrefs['mode']): mode is TimedMode => TIMED.has(mode);
