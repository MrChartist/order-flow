import { describe, expect, it } from 'vitest';
import { foldPrint, MINUTE_MS, packTrades, unpackTrades, type Book, type DepthColumn, type Print, type TapeMinute } from '@/lib/orderFlow';
import { deskAlerts, largeFrom, ALERT_KINDS, type AlertKind } from './alerts';
import { Chunker, chunkSizes, roundish, wholeMinutes, type ChunkRule } from './chunks';
import { bookEvents } from './events';
import { quartersOf } from './HeatPane';
import { developingValue, measure, untouchedPocs } from './levels';
import { bookBalance, bookChange, findRefills, findWalls } from './liquidity';
import { buyOrSell, cancel, closeAll, hear, marketPrice, newPractice, openResult, place, type Market } from './practice';
import type { TapeView } from './tapeStore';
import { findSweeps, splitBySize, tradedSince } from './trades';

const OPEN = Date.parse('2026-12-23T09:15:00+05:30');
const at = (minute: number, ms = 0) => OPEN + minute * MINUTE_MS + ms;
const fold = (prints: readonly Print[], band = 1) => { const minutes: TapeMinute[] = []; for (const print of prints) foldPrint(minutes, print, band); return minutes; };
const units = (bars: readonly TapeMinute[]) => bars.reduce((sum, bar) => sum + bar.buy + bar.sell, 0);
/** A long tape that wanders, the same every time. */
const WANDER: Print[] = Array.from({ length: 900 }, (_, i) => [at(Math.floor(i / 15), (i % 15) * 3900), 100 + Math.round(6 * Math.sin(i / 50)), 10 + ((i * 37) % 50), (i * 7) % 3 ? 1 : -1]);

describe('trades over the wire', () => {
  it('come back as they went, sides and all', () => {
    const prints: Print[] = [[at(0, 5), 100.05, 30, 1], [at(0, 5), 99.9, 5, -1], [at(3), 100, 12, 0]];
    expect(unpackTrades(JSON.parse(JSON.stringify(packTrades(prints))))).toEqual(prints);
    expect(unpackTrades(packTrades([]))).toEqual([]);
  });
});

describe('bars that close on what traded', () => {
  const cut = (rule: ChunkRule, prints = WANDER, minutes = fold(prints)) => new Chunker(rule, 1).cut(minutes, prints);
  it('closes a bar by volume, trades, range and delta, and loses nothing', () => {
    const rules: Array<[ChunkRule, (bar: TapeMinute) => number]> = [
      [{ by: 'volume', size: 500 }, bar => bar.buy + bar.sell], [{ by: 'trades', size: 40 }, bar => bar.prints], [{ by: 'range', size: 3 }, bar => bar.high - bar.low], [{ by: 'delta', size: 200 }, bar => Math.abs(bar.buy - bar.sell)],
    ];
    for (const [rule, reach] of rules) {
      const { bars, ends } = cut(rule);
      expect(bars.length, rule.by).toBeGreaterThan(3);
      for (const bar of bars.slice(0, -1)) expect(reach(bar), rule.by).toBeGreaterThanOrEqual(rule.size);
      expect(units(bars)).toBe(units(fold(WANDER)));
      bars.forEach((bar, i) => { expect(ends[i]).toBeGreaterThan(bar.at); if (i) expect(bar.at).toBe(ends[i - 1]); });
    }
  });

  it('cuts by seconds on the clock', () => {
    const { bars } = cut({ by: 'seconds', size: 30 }, WANDER.slice(0, 30));
    expect(bars.map(bar => bar.at)).toEqual([at(0), at(0, 30_000), at(1), at(1, 30_000)]);
  });

  it('goes on from where it was to the same bars as a fresh cut', () => {
    const rule: ChunkRule = { by: 'volume', size: 700 };
    const chunker = new Chunker(rule, 1);
    for (const count of [100, 101, 350, 900]) expect(chunker.cut(fold(WANDER.slice(0, count)), WANDER.slice(0, count))).toEqual(cut(rule, WANDER.slice(0, count)));
  });

  it('puts a minute it has no trades for in whole, in its place, once', () => {
    const minutes = fold(WANDER);
    const known = WANDER.filter(print => print[0] >= at(20, 9_000));
    expect(wholeMinutes(minutes, known).map(minute => minute.at)).toEqual(Array.from({ length: 21 }, (_, i) => at(i)));
    const { bars } = cut({ by: 'volume', size: 1200 }, known, minutes);
    expect(units(bars)).toBe(units(minutes));
    expect(bars.map(bar => bar.at)).toEqual([...bars.map(bar => bar.at)].sort((a, b) => a - b));
  });

  it('offers three sizes that suit the name, each larger than the last', () => {
    const minutes = fold(WANDER);
    for (const by of ['volume', 'trades', 'range', 'delta'] as const) { const [a, b, c] = chunkSizes(by, minutes, 1, 10); expect(a).toBeGreaterThan(0); expect(b).toBeGreaterThan(a); expect(c).toBeGreaterThan(b); }
    expect([0.3, 7, 8, 34, 1800].map(roundish)).toEqual([0.25, 5, 10, 25, 2000]);
  });
});

describe('who traded', () => {
  it('sets the small trades beside the large ones', () => {
    const prints: Print[] = [...Array.from({ length: 60 }, (_, i): Print => [at(i), 100, 10, 1]), ...Array.from({ length: 6 }, (_, i): Print => [at(60 + i), 100, 200, -1]), ...Array.from({ length: 12 }, (_, i): Print => [at(70 + i), 100, 50, 1])];
    const split = splitBySize(prints)!;
    expect(split.small).toBe(10);
    expect(split.large).toBe(200);
    expect(split.points.at(-1)).toEqual({ at: at(82), small: 600, large: -1200 });
    expect(splitBySize(prints.slice(0, 20))).toBeNull();
  });

  it('finds an order that took every price it met, and not a slow climb or a contested one', () => {
    const quiet: Print[] = Array.from({ length: 40 }, (_, i) => [at(0, i * 1000), 100, 10, i % 2 ? 1 : -1]);
    const burst = (minute: number, gap: number, sides: number[]): Print[] => sides.map((side, k) => [at(minute, k * gap), 100 + k, 60, side]);
    expect(findSweeps([...quiet, ...burst(2, 100, [1, 1, 1, 1])], 1)).toEqual([{ at: at(2), end: at(2, 300), side: 1, from: 100, to: 103, units: 240, prints: 4, rows: 3 }]);
    expect(findSweeps([...quiet, ...burst(2, 5000, [1, 1, 1, 1])], 1)).toEqual([]);
    expect(findSweeps([...quiet, ...burst(2, 100, [1, 1, -1, 1])], 1)).toEqual([]);
  });

  it('adds up what traded at each row since a moment', () => {
    expect([...tradedSince([[at(0), 100, 5, 1], [at(1), 100, 7, -1], [at(1, 1), 101, 2, 1]], at(0, 500), 1)]).toEqual([[101, [2, 0]], [100, [0, 7]]]);
  });
});

const column = (n: number, sizes: number[], middle = 105, row = 100): DepthColumn => ({ at: at(0, n * 15_000), bid: middle - 0.5, ask: middle + 0.5, row, sizes });
describe('the order book', () => {
  const plain = (change: Record<number, number> = {}) => Array.from({ length: 10 }, (_, i) => change[i] ?? 10);
  it('weighs the two sides near the price', () => {
    expect(bookBalance([column(0, plain({ 0: 40 }))], 1)[0].share).toBeCloseTo((80 / 130) * 100, 6);
  });

  it('follows a large order to its end: pulled, eaten, or standing', () => {
    const wall = { 1: 90 };
    const stood = Array.from({ length: 6 }, (_, n) => column(n, plain(wall)));
    expect(findWalls(stood, 1)).toMatchObject([{ row: 101, side: 1, units: 90, end: null }]);
    expect(findWalls([...stood, column(6, plain())], 1)).toMatchObject([{ end: 'pulled', from: at(0), to: at(0, 90_000) }]);
    expect(findWalls([...stood, column(6, plain(wall), 101.5)], 1)).toMatchObject([{ end: 'eaten' }]);
    expect(findWalls([...stood, column(6, plain(), 125, 120)], 1)).toMatchObject([{ end: 'lost' }]);
    // Three columns are too few to call it one.
    expect(findWalls([...stood.slice(0, 3), column(3, plain())], 1)).toEqual([]);
  });

  it('notices more trading at a price than was ever shown there, when the price held', () => {
    const quiet = Array.from({ length: 8 }, (_, i): Print => [at(0, 40_000 + i), 102 + i, 5, 1]);
    const prints = (after: number): Print[] => [...Array.from({ length: 20 }, (_, i): Print => [at(0, i), 102, 10, -1]), ...quiet, [at(1), after, 5, 1]];
    const depth = Array.from({ length: 8 }, (_, n) => column(n, plain({ 2: 30 })));
    expect(findRefills(fold(prints(104)), depth, 1)).toEqual([{ at: at(0), price: 102, side: 1, traded: 200, shown: 30 }]);
    expect(findRefills(fold(prints(99)), depth, 1)).toEqual([]);
  });

  it('tells what was added and pulled from what was traded away', () => {
    const book = (bids: Array<[number, number]>, asks: Array<[number, number]>): Book => ({ at: 0, bids: bids.map(([price, size]) => [price, size, 1]), asks: asks.map(([price, size]) => [price, size, 1]) });
    const change = bookChange(book([[100, 50], [99, 20], [98, 9]], [[101, 40]]), book([[100, 80], [99, 70]], [[101, 10], [102, 5]]), new Map([[100, [0, 30]]]), 1);
    expect(change.get(100)).toEqual({ bid: 0, ask: 0 });
    expect(change.get(99)).toEqual({ bid: -50, ask: 0 });
    expect(change.get(101)).toEqual({ bid: 0, ask: 30 });
    expect(change.has(98)).toBe(false);
  });
});

describe('levels', () => {
  const minutes = fold([[at(0), 100, 50, 1], [at(10), 102, 10, 1], [at(31), 104, 90, 1], [at(40), 103, 5, 1], [at(61), 101, 5, 1]]);
  it('keeps how the POC moved', () => {
    const points = developingValue(minutes, 1, 1, 1);
    expect(points.map(point => Math.floor(point.poc))).toEqual([100, 100, 104, 104, 104]);
  });
  it('keeps only the busy prices nobody has been back to, of half hours that are over', () => {
    expect(untouchedPocs(minutes, OPEN, 1, 1, at(62))).toEqual([{ at: at(30), price: 100.5 }, { at: at(60), price: 104.5 }]);
    const back = [...minutes, ...fold([[at(62), 100, 1, 1], [at(62, 1), 101, 1, 1]])];
    expect(untouchedPocs(back, OPEN, 1, 1, at(63)).map(poc => poc.price)).toEqual([104.5]);
  });
  it('adds up a stretch whichever way it was drawn', () => {
    expect(measure(minutes, at(41), at(10, 5))).toMatchObject({ from: at(10), to: at(41), buy: 105, sell: 0, high: 104, low: 102, prints: 3 });
    expect(measure(minutes, at(20), at(25))).toBeNull();
  });
});

describe('practice orders', () => {
  const book: Book = { at: 0, bids: [[100, 20, 1], [99.95, 50, 1]], asks: [[100.05, 20, 1], [100.1, 50, 1]] };
  const market = (change: Partial<Market> = {}): Market => ({ book, last: 100, at: at(1), lot: 10, ...change });
  const start = () => newPractice('2026-12-23', at(1));

  it('pays more the deeper a market order has to go', () => {
    expect(marketPrice(book, 1, 20, 100)).toBe(100.05);
    expect(marketPrice(book, 1, 40, 100)).toBe(100.08);
    expect(marketPrice(null, 1, 40, 100)).toBe(100);
  });

  it('averages in, books what it closes, and turns round', () => {
    let held = buyOrSell(start(), 1, 2, market(), null);
    held = buyOrSell(held, 1, 2, market({ book: null, last: 101.05 }), null);
    expect(held).toMatchObject({ lots: 4, average: 100.55 });
    expect(openResult(held, 102.55, 10)).toBeCloseTo(80, 6);
    held = buyOrSell(held, -1, 6, market({ book: null, last: 101.55 }), null);
    expect(held.lots).toBe(-2);
    expect(held.booked).toBeCloseTo(40, 6);
    expect(held.average).toBe(101.55);
  });

  it('waits its turn in the queue, then fills as trades reach it', () => {
    let held = place(start(), { side: 1, type: 'limit', price: 100, lots: 3 }, market(), null);
    expect(held.orders[0].ahead).toBe(20);
    held = hear(held, [[at(2), 100, 15, -1]], 10);
    expect(held).toMatchObject({ lots: 0, orders: [{ ahead: 5 }] });
    // A buyer lifting the offer at the same price does not reach a bid.
    held = hear(held, [[at(2), 100, 15, -1], [at(3), 100, 500, 1]], 10);
    expect(held.lots).toBe(0);
    held = hear(held, [[at(4), 100, 15, -1]], 10);
    expect(held).toMatchObject({ lots: 1, orders: [{ lots: 2 }] });
    held = hear(held, [[at(5), 99.95, 1, -1]], 10);
    expect(held).toMatchObject({ lots: 3, average: 100, orders: [] });
    expect(held.fills.map(fill => [fill.why, fill.lots])).toEqual([['Limit', 2], ['Limit', 1]]);
  });

  it('never fills on a trade from before the order', () => {
    const held = place(start(), { side: 1, type: 'limit', price: 99, lots: 1 }, market({ at: at(5) }), null);
    expect(hear(held, [[at(4), 90, 100, -1]], 10).lots).toBe(0);
  });

  it('brings a target and a stop with an entry, and takes the other away when one is hit', () => {
    const entry = buyOrSell(start(), 1, 2, market(), { target: 1, stop: 0.5 });
    expect(entry.orders).toMatchObject([{ exit: 'target', type: 'limit', side: -1, price: 101.05, lots: 2 }, { exit: 'stop', type: 'stop', side: -1, price: 99.55 }]);
    const won = hear(entry, [[at(2), 101.1, 50, 1]], 10);
    expect(won).toMatchObject({ lots: 0, orders: [] });
    expect(won.booked).toBeCloseTo(20, 6);
    const lost = hear(entry, [[at(2), 99.5, 50, -1], [at(3), 101.1, 50, 1]], 10);
    expect(lost).toMatchObject({ lots: 0, orders: [], fills: [{ why: 'Stop', price: 99.5 }, {}] });
    expect(lost.booked).toBeCloseTo(-11, 6);
  });

  it('trades at once when a limit crosses or a stop is already passed, and can be cancelled or closed', () => {
    expect(place(start(), { side: 1, type: 'limit', price: 100.2, lots: 1 }, market(), null)).toMatchObject({ lots: 1, average: 100.05, orders: [] });
    expect(place(start(), { side: -1, type: 'stop', price: 100.5, lots: 1 }, market(), null)).toMatchObject({ lots: -1, orders: [] });
    let held = place(start(), { side: -1, type: 'limit', price: 101, lots: 1 }, market(), null);
    expect(cancel(held, held.orders[0].id).orders).toEqual([]);
    held = buyOrSell(held, 1, 2, market(), null);
    expect(closeAll(held, market())).toMatchObject({ lots: 0, orders: [], fills: [{ why: 'Closed', price: 100 }, {}] });
  });
});

describe('what is told as it happens', () => {
  const all = Object.fromEntries(ALERT_KINDS.map(kind => [kind, true])) as Record<AlertKind, boolean>;
  const view = (now: number, recent: Print[], change: Partial<TapeView> = {}) => ({ symbol: 'ACME', session: '2026-12-23', now, recent, big: [], lot: 10, past: false, trades: [], minutes: [{}], ...change }) as unknown as TapeView;
  const rest = { events: [], lines: [], kinds: all, lots: 5, scan: null, starred: new Set<string>() };
  const big = (ms: number, units = 80): Print => [at(1, ms), 100, units, 1];

  it('says nothing of what was there already, then each thing once', () => {
    const watch = deskAlerts();
    expect(watch.hear({ ...rest, view: view(at(1), [big(-50)]), price: 100 })).toEqual([]);
    const second = view(at(1, 500), [big(-50), big(600), big(600), [at(1, 400), 100, 20, 1]]);
    // A trade can be stamped later than the last tick, and two can be alike: still one alert.
    expect(watch.hear({ ...rest, view: second, price: 100 }).map(alert => alert.title)).toEqual(['8 lots bought in one trade']);
    expect(watch.hear({ ...rest, view: second, price: 100 })).toEqual([]);
  });

  it('tells of a line once for each crossing, and of a new moment only when asked', () => {
    const watch = deskAlerts();
    const hear = (price: number, n: number, change = {}) => watch.hear({ ...rest, lines: [101], view: view(at(1, n), []), price, ...change });
    hear(100, 1);
    expect(hear(100.5, 2)).toEqual([]);
    expect(hear(102, 3)[0]).toMatchObject({ kind: 'line', title: 'Price rose to 101.00', tone: 1 });
    expect(hear(103, 4)).toEqual([]);
    expect(hear(100, 5)[0]).toMatchObject({ title: 'Price fell to 101.00', tone: -1 });
    const moment = { id: 'absorbed|1|1', kind: 'absorbed', at: at(0), price: 100, tone: 1, title: 'Sellers absorbed', detail: '' };
    expect(hear(100, 6, { events: [moment], kinds: { ...all, absorbed: false } })).toEqual([]);
    expect(hear(100, 7, { events: [moment, { ...moment, id: 'absorbed|2|1' }] })).toHaveLength(1);
  });

  it('starts over with a name, a replay or the past, and follows the starred names', () => {
    const watch = deskAlerts();
    const scan = (...names: string[]) => ({ schema: 1 as const, session: '2026-12-23', at: at(5), pending: 0, events: names.map(s => ({ s, kind: 'absorbed', at: at(0), price: 1, tone: 1 as const, title: 'Sellers absorbed', detail: '' })) });
    const starred = new Set(['STAR']);
    watch.hear({ ...rest, view: view(at(1), []), price: 100, scan: scan('OLD'), starred });
    expect(watch.hear({ ...rest, view: view(at(1, 9), []), price: 100, scan: scan('OLD', 'STAR', 'DULL'), starred }).map(alert => alert.symbol)).toEqual(['STAR']);
    expect(watch.hear({ ...rest, view: view(at(1, 20), [big(15)], { symbol: 'OTHER' }), price: 50 })).toEqual([]);
    expect(watch.hear({ ...rest, view: view(at(0), [], { symbol: 'OTHER' }), price: 50, lines: [75] })).toEqual([]);
    expect(watch.hear({ ...rest, view: view(at(3), [big(15)], { symbol: 'OTHER', past: true }), price: 90, lines: [75] })).toEqual([]);
  });

  it('calls large what the day shows to be large', () => {
    expect(largeFrom({ big: Array.from({ length: 20 }, (_, i) => [0, 1, (i + 1) * 100, 1] as Print), lot: 10 })).toBe(60);
    expect(largeFrom({ big: [], lot: 10 })).toBe(2);
  });
});

describe('moments of the book', () => {
  it('says who swept, who was hidden, and how a large order ended', () => {
    const events = bookEvents(
      [{ at: at(1), end: at(1, 400), side: 1, from: 100, to: 104, units: 90, prints: 5, rows: 5 }], [{ at: at(2), price: 99, side: 1, traded: 300, shown: 40 }],
      [{ row: 1, price: 110, side: -1, from: at(1), to: at(9), units: 900, end: 'eaten' }, { row: 2, price: 90, side: 1, from: at(1), to: at(4), units: 500, end: 'pulled' }, { row: 3, price: 80, side: 1, from: at(1), to: at(4), units: 9000, end: null }],
      units => String(units / 10), price => price.toFixed(0),
    );
    expect(events.map(event => [event.kind, event.tone])).toEqual([['swept', 1], ['refilled', 1], ['eaten', 1], ['pulled', -1]]);
    expect(events[0].detail).toBe('9 lots from 100 to 104 in 0.4 s');
    expect(events[2].detail).toContain('90 lots stood at 110 for 8 minutes');
  });
});

describe('the heat map', () => {
  it('takes each quarter of an hour from the running sums', () => {
    expect(quartersOf([10, 5, 5], [20, 30, 30])).toEqual({ lots: [10, -5, 0], shares: [50, -50, null] });
  });
});
