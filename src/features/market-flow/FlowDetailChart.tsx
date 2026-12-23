import { useEffect, useRef } from 'react';
import { CandlestickSeries, createChart, createPriceLine, createSeriesMarkers, HistogramSeries, LineSeries, type ChartApi, type PriceLineHandle, type SeriesApi, type SeriesMarkersHandle } from '@/vendor/lite-charts';
import { levelText, type FlowStock } from './marketFlowModel';
import type { Bar } from './detailModel';
import type { FlowSignal } from './signals';

/*
 * The detail's chart, on Chartist Lite (src/vendor/lite-charts): candles with
 * the session's average price, volume behind them, open interest below, and
 * the running buy-minus-sell where trades were heard live. Loaded only when a
 * detail is opened.
 */

interface FlowDetailChartProps {
  stock: FlowStock;
  bars: readonly Bar[];
  span: number;
  theme: 'light' | 'dark';
  signals: readonly FlowSignal[];
}

interface Parts {
  chart: ChartApi;
  price: SeriesApi<typeof CandlestickSeries>;
  vwap: SeriesApi<typeof LineSeries>;
  volume: SeriesApi<typeof HistogramSeries>;
  oi: SeriesApi<typeof LineSeries>;
  delta: SeriesApi<typeof HistogramSeries> | null;
  markers: SeriesMarkersHandle;
  lines: PriceLineHandle[];
  fitted: string;
  up: string;
  down: string;
}

const seconds = (ms: number) => Math.floor(ms / 1000);
const MARK: Record<FlowSignal['kind'], string> = { high: 'High', low: 'Low', build: 'OI', burst: 'Fast', volume: 'Vol', turn: 'Turn', level: 'Level' };

export default function FlowDetailChart({ stock, bars, span, theme, signals }: FlowDetailChartProps) {
  const host = useRef<HTMLDivElement>(null);
  const parts = useRef<Parts | null>(null);
  const { lot } = stock;
  const hasDelta = bars.some(bar => bar.delta != null);

  useEffect(() => {
    const element = host.current;
    if (!element) return undefined;
    const ink = getComputedStyle(element);
    const token = (name: string) => ink.getPropertyValue(name).trim();
    // Canvas needs resolved colours: a probe turns any token into one.
    const probe = document.createElement('i');
    element.append(probe);
    const colour = (value: string) => { probe.style.color = value; return getComputedStyle(probe).color; };
    const up = colour(token('--flow-up') || '#0a8f5c');
    const down = colour(token('--flow-down') || '#d92d45');
    const muted = colour(token('--text-muted') || '#777');
    probe.remove();
    const chart = createChart(element, {
      theme, ariaLabel: `${stock.symbol} future today`, colors: { background: 'transparent', up, down },
      timeScale: { timeZone: 'Asia/Kolkata', rightOffset: 3 }, attribution: true,
    });
    const price = chart.addSeries(CandlestickSeries, { title: stock.symbol });
    const vwap = chart.addSeries(LineSeries, { title: 'VWAP', color: '#d48806', lineWidth: 1.5, lastValueVisible: false, priceLineVisible: false });
    const volume = chart.addSeries(HistogramSeries, { priceScaleId: 'volume', lastValueVisible: false, priceLineVisible: false });
    chart.priceScale('volume').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    const oi = chart.addSeries(LineSeries, { title: 'Open interest, lakh', color: '#5b7cfa', lineWidth: 1.5, priceLineVisible: false }, 1);
    const delta = hasDelta ? chart.addSeries(HistogramSeries, { title: 'Buys less sells, lots', color: muted, priceLineVisible: false, priceFormat: { precision: 0, minMove: 1 } }, 2) : null;
    chart.priceScale('right').applyOptions({ scaleMargins: { top: 0.12, bottom: 0.2 } });
    const shares = delta ? [6, 1.5, 1.3] : [6, 1.6];
    chart.panes().forEach((pane, i) => pane.setStretchFactor(shares[i]));
    parts.current = { chart, price, vwap, volume, oi, delta, markers: createSeriesMarkers(price), lines: [], fitted: '', up, down };
    return () => { parts.current = null; chart.remove(); };
  }, [stock.symbol, theme, hasDelta]);

  useEffect(() => {
    const held = parts.current;
    if (!held) return;
    const time = (bar: Bar) => seconds(bar.at);
    held.price.setData(bars.map(bar => ({ time: time(bar), open: bar.open, high: bar.high, low: bar.low, close: bar.close })));
    held.vwap.setData(bars.filter(bar => bar.vwap != null).map(bar => ({ time: time(bar), value: bar.vwap! })));
    held.volume.setData(bars.map(bar => ({ time: time(bar), value: bar.volume })));
    held.oi.setData(bars.map(bar => ({ time: time(bar), value: bar.oi / 1e5 })));
    held.delta?.setData(bars.filter(bar => bar.delta != null).map(bar => ({ time: time(bar), value: Math.round(bar.delta! / Math.max(1, lot)), color: bar.delta! >= 0 ? held.up : held.down })));
    // The whole session once; after that the reader's own zoom stands while bars arrive.
    const key = `${stock.symbol}|${span}|${hasDelta}|${theme}`;
    if (bars.length && held.fitted !== key) { held.fitted = key; held.chart.timeScale().fitContent(); }
  }, [bars, span, stock.symbol, lot, hasDelta, theme]);

  const { support, resistance } = stock;
  const base = stock.futDay?.priceFrom ?? null;
  useEffect(() => {
    const held = parts.current;
    if (!held) return undefined;
    // A level far outside the day's range would only be noise; the figures beside the chart have it.
    const list: Array<[string, number, string]> = [];
    if (support) list.push([`Put wall ${levelText(support.strike)}`, support.strike, '#0a8f5c']);
    if (resistance) list.push([`Call wall ${levelText(resistance.strike)}`, resistance.strike, '#d92d45']);
    if (base) list.push(['Prev close', base, '#808794']);
    held.lines = list.map(([title, price, color]) => createPriceLine(held.price, { price, title, color, lineWidth: 1, lineStyle: 'dashed', axisLabelVisible: true }));
    return () => { for (const line of held.lines) line.remove(); held.lines = []; };
  }, [support?.strike, resistance?.strike, base, stock.symbol, theme, hasDelta]);

  useEffect(() => {
    const held = parts.current;
    if (!held || !bars.length) return;
    const first = bars[0].at;
    const width = span * 60_000;
    // On a phone the words would lie over each other; the arrows stay, and Radar has the words.
    const narrow = (host.current?.clientWidth ?? 0) < 480;
    held.markers.setMarkers([...signals].reverse().map(signal => ({
      // A moment is stamped at its minute's end.
      time: seconds(first + Math.floor((signal.at - 60_000 - first) / width) * width),
      position: signal.tone === 'up' ? 'belowBar' as const : 'aboveBar' as const,
      shape: signal.tone === 'up' ? 'arrowUp' as const : 'arrowDown' as const, text: narrow ? '' : MARK[signal.kind],
    })));
  }, [signals, span, bars.length, stock.symbol, theme, hasDelta]);

  return <div className="mf-detail__chart" ref={host} />;
}
