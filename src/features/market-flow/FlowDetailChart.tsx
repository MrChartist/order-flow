import { useEffect, useMemo, useRef } from 'react';
import { createPriceLine, createSeriesMarkers, type SeriesMarkersHandle } from '@/vendor/lite-charts';
import { INDICATORS } from '@/vendor/lite-charts/indicators';
import { createWidget, type Widget, type WorkspaceJSON } from '@/vendor/lite-charts/widget';
import { chartTime, flowDefaults, flowIndicators, rowsOf, rowsAfter, type ChartRow, type FlowReading } from './chartFeed';
import { readWorkspace, saveWorkspace } from './chartWorkspace';
import { barsOf } from './detailModel';
import type { FullCandle } from './feed';
import { levelText, type FlowStock } from './marketFlowModel';
import type { FlowSignal } from './signals';

/*
 * The detail's chart: the whole Chartist Lite workspace (src/vendor/lite-charts)
 * on Order Flow's own candles. Its toolbar has the minutes a candle, chart
 * types, every indicator (order blocks among them), drawing tools and price
 * alerts; the walls, the previous close and the day's moments are Order Flow's,
 * drawn over it. Loaded only when a detail is opened.
 */

interface FlowDetailChartProps {
  /** The minutes a candle on offer. */
  spans: readonly number[];
  stock: FlowStock;
  date: string;
  /** The session's opening time, which candles are counted from. */
  open: number;
  candles: readonly FullCandle[];
  span: number;
  onSpan: (span: number) => void;
  theme: 'light' | 'dark';
  signals: readonly FlowSignal[];
}

const MARK: Record<FlowSignal['kind'], string> = { high: 'High', low: 'Low', build: 'OI', burst: 'Fast', volume: 'Vol', turn: 'Turn', level: 'Level' };
const STORE = 'order-flow';

/** Any CSS colour as #rrggbb, which the chart can make see-through. */
function hexOf(element: HTMLElement, value: string, fallback: string): string {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!context || !value) return fallback;
  const probe = document.createElement('i');
  probe.style.color = value;
  element.append(probe);
  context.fillStyle = getComputedStyle(probe).color;
  probe.remove();
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map(part => part.toString(16).padStart(2, '0')).join('')}`;
}

export default function FlowDetailChart({ spans, stock, date, open, candles, span, onSpan, theme, signals }: FlowDetailChartProps) {
  const host = useRef<HTMLDivElement>(null);
  const widget = useRef<Widget | null>(null);
  const push = useRef<(() => void) | null>(null);
  const latest = useRef({ spans, candles, open, span, onSpan, lot: stock.lot });
  latest.current = { spans, candles, open, span, onSpan, lot: stock.lot };
  const { symbol } = stock;
  // Volume and trade sides come with the full series, a moment after the closing prices: the chart opens again with them.
  const volume = candles.some(candle => candle.volume);
  const sides = candles.some(candle => candle.buy || candle.sell);

  useEffect(() => {
    const element = host.current;
    if (!element) return undefined;
    const token = (name: string) => getComputedStyle(element).getPropertyValue(name).trim();
    const dark = theme === 'dark';
    const colors = {
      background: hexOf(element, token('--surface-raised'), dark ? '#141414' : '#ffffff'),
      up: hexOf(element, token('--flow-up'), '#0a8f5c'), down: hexOf(element, token('--flow-down'), '#d92d45'),
    };

    let minutes = latest.current.span;
    let reading: FlowReading = { lot: latest.current.lot, bars: new Map() };
    let sent: ChartRow[] = [];
    let send: ((row: ChartRow) => void) | null = null;
    /** The candles as they stand, at the chart's minutes; the flow indicators read the same bars. */
    const take = () => {
      const now = latest.current;
      const bars = barsOf(now.candles, minutes, now.open);
      reading = { lot: now.lot, bars: new Map(bars.map(bar => [chartTime(bar.at), bar])) };
      return rowsOf(bars);
    };

    const place = { symbol, date, interval: `${minutes}m`, theme };
    /** The workspace as it opened: until the reader changes it nothing is saved, so better defaults still reach them. */
    let opened: string | null = null;
    const textOf = (workspace: WorkspaceJSON) => JSON.stringify({ ...workspace, interval: '' });
    const save = (workspace: WorkspaceJSON) => {
      if (opened == null || textOf(workspace) === opened) return;
      opened = '';
      saveWorkspace(place, workspace);
    };
    const made = createWidget(element, {
      symbol: { symbol }, interval: `${minutes}m`, theme, timeZone: 'Asia/Kolkata',
      feed: {
        intervals: latest.current.spans.map(item => `${item}m`),
        async getBars({ interval }) {
          minutes = parseInt(interval, 10);
          send = null;
          if (minutes !== latest.current.span) latest.current.onSpan(minutes);
          sent = take();
          return sent;
        },
        subscribeBars(_request, onBar) {
          send = onBar;
          opened ??= textOf(made.save());
          // The whole session at first; after that the reader's own zoom stands while bars arrive.
          made.chart.timeScale().fitContent();
          push.current?.();
          return () => { send = null; };
        },
      },
      catalog: [...flowIndicators(() => reading), ...INDICATORS],
      indicators: flowDefaults({ volume, sides }),
      // One session of one name: the header has the name, and there is no longer range to pick or name to compare.
      toolbar: { symbol: false, status: false, compare: false, theme: false, ranges: false, goto: false },
      load: { drawings: () => import('@/vendor/lite-charts/drawings'), extras: () => import('@/vendor/lite-charts/extras') },
      persist: {
        key: STORE,
        storage: {
          getItem: () => { const held = readWorkspace(place); return held && JSON.stringify(held); },
          setItem: (_key, text) => save(JSON.parse(text)),
          removeItem: () => undefined,
        },
      },
      chartOptions: { colors },
    });
    widget.current = made;
    push.current = () => {
      if (!send) return;
      const next = take();
      const tail = rowsAfter(sent, next);
      const first = !sent.length;
      sent = next;
      if (tail) tail.forEach(send);
      else { made.setData(next, { keepView: true }); if (first) made.chart.timeScale().fitContent(); }
    };
    return () => {
      // The chart saves a moment after a change; one made just before closing is saved here.
      save(made.save());
      widget.current = null;
      push.current = null;
      made.destroy();
    };
  }, [symbol, date, theme, volume, sides]);

  useEffect(() => { push.current?.(); }, [candles, open, stock.lot]);

  const { support, resistance } = stock;
  const base = stock.futDay?.priceFrom ?? null;
  useEffect(() => {
    const chart = widget.current?.chart;
    if (!chart) return undefined;
    const list: Array<[string, number, string]> = [];
    if (support) list.push([`Put wall ${levelText(support.strike)}`, support.strike, '#0a8f5c']);
    if (resistance) list.push([`Call wall ${levelText(resistance.strike)}`, resistance.strike, '#d92d45']);
    if (base) list.push(['Prev close', base, '#808794']);
    const lines = list.map(([title, price, color]) => createPriceLine(chart, { price, title, color, lineWidth: 1, lineStyle: 'dashed', axisLabelVisible: true }));
    return () => { if (widget.current?.chart === chart) for (const line of lines) line.remove(); };
  }, [support?.strike, resistance?.strike, base, symbol, date, theme, volume, sides]);

  const first = candles[0] ? open + Math.floor((candles[0].at - open) / (span * 60_000)) * span * 60_000 : null;
  const marks = useMemo(() => {
    if (first == null) return [];
    const width = span * 60_000;
    return [...signals].reverse().map(signal => ({
      // A moment is stamped at its minute's end.
      time: chartTime(first + Math.floor((signal.at - 60_000 - first) / width) * width),
      position: signal.tone === 'up' ? 'belowBar' as const : 'aboveBar' as const,
      shape: signal.tone === 'up' ? 'arrowUp' as const : 'arrowDown' as const, text: MARK[signal.kind],
    }));
  }, [signals, span, first]);
  useEffect(() => {
    const made = widget.current;
    if (!made) return undefined;
    // On a phone the words would lie over each other; the arrows stay, and Radar has the words.
    const narrow = (host.current?.clientWidth ?? 0) < 480;
    const list = narrow ? marks.map(mark => ({ ...mark, text: '' })) : marks;
    let on = made.mainSeries();
    let held: SeriesMarkersHandle | null = on && createSeriesMarkers(on, list);
    // Another chart type may draw on a new series: the marks move to it.
    const stop = made.on('change', () => {
      const series = made.mainSeries();
      if (series === on) return;
      on = series;
      held = series && createSeriesMarkers(series, list);
    });
    return () => { stop(); if (widget.current === made && made.mainSeries() === on) held?.remove(); };
  }, [marks, symbol, date, theme, volume, sides]);

  return <div className="mf-detail__chart" ref={host} />;
}
