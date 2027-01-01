import { clockOf } from '../market-flow/marketFlowModel';
import { csvOf } from '../market-flow/screenerModel';
import type { ScanEvent } from '@/lib/orderFlow';
import { buildBars } from './bars';
import { Chunker, type ChunkRule } from './chunks';
import type { DeskPrefs } from './deskPrefs';
import type { DeskRead } from './deskRead';
import { clockSeconds, deltaShare } from './deskText';
import type { GammaReading } from './gamma';
import type { MarketDot } from './MarketPane';
import { rowsFor, volumeProfile } from './profile';
import type { TapeView } from './tapeStore';

const lots = (units: number, lot: number) => Math.round((units / lot) * 10) / 10;
const money = (value: number) => Math.round(value * 100) / 100;

/** What the chart on screen shows, as a table to take away. Quantities are lots. */
export function deskCsv(view: TapeView, read: DeskRead, prefs: DeskPrefs, open: number, gamma: GammaReading | null, dots: readonly MarketDot[], rule: ChunkRule | null = null, scan: readonly ScanEvent[] = []): string {
  const { lot, band } = view;
  if (prefs.mode === 'market' && prefs.market === 'scan') return csvOf([['Time', 'Symbol', 'Kind', 'For', 'Price', 'What', 'Detail'], ...scan.map(event => [clockOf(event.at), event.s, event.kind, event.tone > 0 ? 'buyers' : 'sellers', money(event.price), event.title, event.detail])]);
  if (prefs.mode === 'market') return csvOf([['Symbol', 'Price change %', 'Delta % of volume', 'Delta lots', 'Traded Rs Cr', 'Sides from'], ...dots.map(dot => [dot.symbol, money(dot.move), money(dot.share), Math.round(dot.units), money(dot.value / 1e7), dot.total.kind])]);
  if (prefs.mode === 'strikes') return csvOf([['Strike', 'Put OI', 'Put OI added', 'Call OI', 'Call OI added', 'IV %', 'Net gamma Rs Cr per 1%'], ...(gamma?.rows ?? []).map(row => [row.strike, row.put, row.putAdded ?? '', row.call, row.callAdded ?? '', row.iv == null ? '' : money(row.iv), money(row.gamma)])]);
  const merge = prefs.merge || (read.range ? rowsFor(read.range.high - read.range.low, band, 60) : 1);
  if (prefs.mode === 'profile') {
    const profile = volumeProfile(view.minutes, band, merge);
    return csvOf([['Price from', 'Price to', 'Sold', 'Bought', 'Delta', 'In value area'], ...(profile ? profile.buys.map((buy, i) => { const from = (profile.row + i) * profile.height; return [money(from), money(from + profile.height), lots(profile.sells[i], lot), lots(buy, lot), lots(buy - profile.sells[i], lot), from >= profile.val && from < profile.vah ? 'yes' : '']; }).reverse() : [])]);
  }
  const cut = rule && prefs.mode !== 'depth' ? new Chunker(rule, band).cut(view.minutes, view.trades ?? []) : undefined;
  const build = (rows: number) => buildBars(cut ? cut.bars : view.minutes, { span: prefs.span, open, merge: rows, ratio: prefs.ratio, now: view.now, oiAt: read.oiAt, cut });
  const clock = cut ? clockSeconds : clockOf;
  const bars = build(merge);
  if (prefs.mode === 'footprint') {
    // On screen the rows fit the window; in a file they fit the bars, about a dozen to a usual one.
    const ranges = bars.map(bar => bar.high - bar.low).sort((a, b) => a - b);
    const rows = prefs.merge || rowsFor(ranges[ranges.length >> 1] ?? 0, band, 12);
    const fine = build(rows);
    const height = band * rows;
    return csvOf([['Time', 'Price from', 'Price to', 'Sold at bid', 'Bought at ask', 'Delta', 'Imbalance', 'Most traded row'], ...fine.flatMap(bar => bar.buys.map((buy, i) => [clock(bar.at), money((bar.row + i) * height), money((bar.row + i + 1) * height), lots(bar.sells[i], lot), lots(buy, lot), lots(buy - bar.sells[i], lot), bar.buyAhead[i] ? 'buy' : bar.sellAhead[i] ? 'sell' : '', bar.row + i === bar.poc ? 'yes' : '']).reverse())]);
  }
  return csvOf([['Time', 'Open', 'High', 'Low', 'Close', 'Bought', 'Sold', 'Volume', 'Delta', 'Delta %', 'Most delta', 'Least delta', 'Running delta', 'Trades', 'OI change'],
    ...bars.map(bar => [clock(bar.at), bar.open, bar.high, bar.low, bar.close, lots(bar.buy, lot), lots(bar.sell, lot), lots(bar.volume, lot), lots(bar.delta, lot), money(deltaShare(bar.buy, bar.sell)), lots(bar.top, lot), lots(bar.bottom, lot), lots(bar.cvd, lot), bar.prints || '', bar.oiChange == null ? '' : lots(bar.oiChange, lot)])]);
}
