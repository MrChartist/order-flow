import { MINUTE_MS, type TapeMinute } from '@/lib/orderFlow';
import { buildBars, stackedZones, type FlowBar, type StackedZone } from './bars';
import { compact, deltaShare, pct, priceText } from './deskText';
import { bookEvents, deskEvents, newestFirst, type DeskEvent } from './events';
import { developingValue, untouchedPocs, type NakedPoc, type ValuePoint } from './levels';
import { bookBalance, findRefills, findWalls, type BalancePoint, type Refill, type Wall } from './liquidity';
import { rowsFor, volumeProfile, vwapBands, type VolumeProfile, type VwapPoint } from './profile';
import type { TapeView } from './tapeStore';
import { findSweeps } from './trades';

/** What the whole desk reads from a tape, whatever the chart shows: worked out once for all its parts. */
export interface DeskRead {
  price: number;
  first: number;
  buy: number;
  sell: number;
  profile: VolumeProfile | null;
  vwap: VwapPoint[];
  bars: FlowBar[];
  zones: StackedZone[];
  events: DeskEvent[];
  range: { high: number; low: number } | null;
  oiAt: ReadonlyMap<number, number>;
  estimated: boolean;
  slow: SlowRead;
}

/** The day's largest sweeps are told of: more of them would hide the chart. */
const SWEEPS_TOLD = 12;

/** What changes only as minutes close or the book's history grows: too much work for every trade. */
export interface SlowRead { walls: Wall[]; refills: Refill[]; balance: BalancePoint[]; developing: ValuePoint[]; naked: NakedPoc[] }
export const NO_SLOW: SlowRead = { walls: [], refills: [], balance: [], developing: [], naked: [] };
export function readBook(view: TapeView): Pick<SlowRead, 'walls' | 'balance'> {
  return { walls: findWalls(view.depth, view.band), balance: bookBalance(view.depth, view.band) };
}
export function readMinutes(view: TapeView, open: number): Pick<SlowRead, 'refills' | 'developing' | 'naked'> {
  const { minutes, band, depth, now } = view;
  const merge = sessionMerge(rangeOf(minutes), band);
  return { refills: findRefills(minutes, depth, band), developing: developingValue(minutes, band, merge), naked: untouchedPocs(minutes, open, band, merge, now) };
}

/**
 * The rows the session's value area is measured on. One answer for the whole
 * desk: the heaviest row, and so the POC, moves a little with the rows' height.
 */
export const sessionMerge = (range: { high: number; low: number } | null, band: number): number => (range ? rowsFor(range.high - range.low, band, 40) : 1);

/** Bars the events are read on: long enough to mean something, short enough to come in time. */
export const EVENT_SPAN = 5;

export function rangeOf(minutes: readonly TapeMinute[], from = -Infinity, to = Infinity): { high: number; low: number } | null {
  let high = -Infinity;
  let low = Infinity;
  for (const minute of minutes) {
    if (minute.at + MINUTE_MS <= from || minute.at >= to) continue;
    if (minute.high > high) high = minute.high;
    if (minute.low < low) low = minute.low;
  }
  return high >= low ? { high, low } : null;
}

export function readDesk(view: TapeView, open: number, ratio: number, oiAt: ReadonlyMap<number, number>, slow: SlowRead = NO_SLOW): DeskRead {
  const { minutes, band, lot, now } = view;
  const range = rangeOf(minutes);
  // Some fifty rows over the session's range: fine enough for a shape, coarse enough for every row to mean something.
  const merge = range ? rowsFor(range.high - range.low, band, 60) : 1;
  const bars = buildBars(minutes, { span: EVENT_SPAN, open, merge, ratio, now, oiAt });
  const zones = stackedZones(bars, band * merge);
  const lots = (units: number) => compact(units / lot);
  const text = (value: number) => priceText(value);
  return {
    price: minutes.at(-1)?.close ?? 0, first: minutes[0]?.open ?? 0, buy: minutes.reduce((sum, minute) => sum + minute.buy, 0), sell: minutes.reduce((sum, minute) => sum + minute.sell, 0),
    profile: volumeProfile(minutes, band, sessionMerge(range, band)), vwap: vwapBands(minutes, band), bars, zones, range, oiAt,
    events: newestFirst([...deskEvents(bars, zones, lots, text), ...bookEvents(view.trades ? findSweeps(view.trades, band, SWEEPS_TOLD) : [], slow.refills, slow.walls, lots, text)]), slow,
    estimated: minutes.some(minute => minute.est),
  };
}

/** The session in a sentence or two, from the same figures the strip shows. It describes; it does not advise. */
export function deskSentence(read: DeskRead, minutes: readonly TapeMinute[], now: number): string {
  const { buy, sell, price, profile, vwap } = read;
  if (!(buy + sell > 0)) return 'Nothing has traded yet.';
  const share = deltaShare(buy, sell);
  const who = Math.abs(share) < 1 ? 'Buyers and sellers are level over the day' : `${share > 0 ? 'Buyers' : 'Sellers'} are ahead by ${pct(Math.abs(share)).replace('+', '')} of the day’s volume`;
  const hour = minutes.filter(minute => minute.at >= now - 60 * MINUTE_MS);
  const late = deltaShare(hour.reduce((sum, minute) => sum + minute.buy, 0), hour.reduce((sum, minute) => sum + minute.sell, 0));
  const turn = Math.abs(late) < 1.5 ? 'level in the last hour' : `${late > 0 ? 'buyers' : 'sellers'} led the last hour`;
  const where = profile ? (price > profile.vah ? 'above the value area' : price < profile.val ? 'below the value area' : 'inside the value area') : '';
  const average = vwap.at(-1)?.vwap;
  const moved = price - read.first;
  const against = Math.abs(share) >= 2 && moved * share < 0 ? ` Price has ${moved > 0 ? 'risen' : 'fallen'} against them.` : '';
  return `${who}; ${turn}. Price is ${where}${average ? `${where ? ' and ' : ''}${price >= average ? 'above' : 'below'} the average traded price` : ''}.${against}`;
}
