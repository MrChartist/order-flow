import type { IndicatorSpec } from '@/vendor/lite-charts/indicators';
import type { Bar } from './detailModel';

/*
 * The session's bars as Chartist Lite reads them, and what Order Flow knows
 * that a price chart does not: the session's average price from every minute,
 * open interest over all months, and buys less sells. Those join the chart's
 * own indicator list, so the reader can style, move or remove them like any other.
 */

export interface ChartRow { time: number; open: number; high: number; low: number; close: number; volume?: number }
export const chartTime = (ms: number) => Math.floor(ms / 1000);
/** The bars as rows; a source without volume (the NSE archive) gives none, rather than a row of zeros. */
export function rowsOf(bars: readonly Bar[]): ChartRow[] {
  const traded = bars.some(bar => bar.volume > 0);
  return bars.map(bar => ({ time: chartTime(bar.at), open: bar.open, high: bar.high, low: bar.low, close: bar.close, ...(traded ? { volume: bar.volume } : {}) }));
}

const same = (a: ChartRow, b: ChartRow) => a.time === b.time && a.open === b.open && a.high === b.high && a.low === b.low && a.close === b.close && a.volume === b.volume;

/**
 * The rows to send after `sent`: the last one again and any after it. Null when an earlier
 * row differs (a finished minute corrected, the time machine moved back): then the whole list is sent.
 */
export function rowsAfter(sent: readonly ChartRow[], next: readonly ChartRow[]): ChartRow[] | null {
  if (!sent.length || next.length < sent.length) return null;
  const settled = sent.length - 1;
  if (next[settled].time !== sent[settled].time) return null;
  for (let i = 0; i < settled; i++) if (!same(sent[i], next[i])) return null;
  return next.slice(settled);
}

export interface FlowReading { lot: number; bars: ReadonlyMap<number, Bar> }

/** What a chart opens with until the reader changes it: only what this source can fill. */
export function flowDefaults(has: { volume: boolean; sides: boolean }) {
  return [
    ...(has.volume ? [{ id: 'flow-vwap', styles: { value: { color: '#d48806' } } }] : []),
    { id: 'order-blocks' },
    { id: 'flow-open-interest', styles: { value: { color: '#5b7cfa' } } },
    ...(has.sides ? [{ id: 'flow-delta' }] : []),
  ];
}

/** Order Flow's own entries for the indicator list. `read` gives the bars on the chart now. */
export function flowIndicators(read: () => FlowReading): IndicatorSpec[] {
  const spec = (entry: Omit<IndicatorSpec, 'inputs' | 'compute'>, value: (bar: Bar, lot: number) => number | null): IndicatorSpec => ({
    ...entry, inputs: [],
    compute(rows) {
      const { bars, lot } = read();
      return { [entry.outputs[0].key]: rows.map(row => {
        const bar = bars.get(Number(row.time));
        const figure = bar ? value(bar, lot) : null;
        return figure == null ? { time: row.time } : { time: row.time, value: figure };
      }) };
    },
  });
  return [
    spec({ id: 'flow-vwap', name: 'Session VWAP (Order Flow)', shortName: 'VWAP', category: 'volume', overlay: true, outputs: [{ key: 'value', label: 'VWAP', kind: 'line', tone: 1 }] }, bar => bar.vwap),
    spec({ id: 'flow-open-interest', name: 'Open Interest, all months (Order Flow)', shortName: 'Open interest, lakh', category: 'volume', overlay: false, outputs: [{ key: 'value', label: 'Open interest', kind: 'line', tone: 0 }] }, bar => bar.oi / 1e5),
    spec({ id: 'flow-delta', name: 'Buys Less Sells, live only (Order Flow)', shortName: 'Buys less sells, lots', category: 'volume', overlay: false, outputs: [{ key: 'value', label: 'Buys less sells', kind: 'histogram', tone: 'line' }] }, (bar, lot) => (bar.delta == null ? null : Math.round(bar.delta / Math.max(1, lot)))),
  ];
}
