import { beforeEach, describe, expect, it } from 'vitest';
import { applyTick, bookOf, cutSeries, packSeries, unpackSeries, type FuturesSeries, type LiveTick } from '@/lib/futuresSeries';
import type { ContractSeries } from '../options-scanner/contractScanModel';
import { barsOf } from './detailModel';
import { searchStocks } from './FlowSearch';
import { maxPainOf, optionInsight } from './insights';
import type { FlowCandle, FlowStock } from './marketFlowModel';
import { screen, toCsv, type ScreenFilter } from './screenerModel';
import { Radar, signalsOf } from './signals';

const MIN = 60_000;
const T = Date.parse('2026-12-23T09:15:00+05:30');
const walk = (n: number, at: (i: number) => Partial<FlowCandle>): FlowCandle[] => Array.from({ length: n }, (_, i) => ({ at: T + i * MIN, close: 100, oi: 1000, volume: 10, ...at(i) }));
const series = (candles: FlowCandle[]): FuturesSeries => ({ symbol: 'X', contractDate: '2026-12-29', months: ['2026-12-29', '2027-01-25'], prevClose: 100, prevOi: 1000, candles });
const tick = (change: Partial<Record<number, number>> = {}): LiveTick => { const row: LiveTick = ['X', T + 2 * MIN + 5000, 101, 1100, 50, 100, 30, 10, 60, 40, 100.5, 2]; for (const [i, value] of Object.entries(change)) (row as unknown as Array<number | undefined>)[Number(i)] = value; return row; };

describe('futures on the wire', () => {
  it('packs a session to steps and back without losing a paisa', () => {
    const whole = series(walk(6, i => ({ close: 1234.05 + i * 0.15, oi: 5_102_385_825 + i * 71_475, volume: i * 7 })));
    const back = unpackSeries(JSON.parse(JSON.stringify(packSeries(whole))));
    expect(back.candles.map(c => c.oi)).toEqual(whole.candles.map(c => c.oi));
    back.candles.forEach((candle, i) => expect(candle.close).toBeCloseTo(whole.candles[i].close, 6));
    expect(back.months).toEqual(whole.months);
  });

  it('folds a tick into the forming minute, appends a new one, and never mutates', () => {
    const held = series(walk(3, () => ({})));
    const same = applyTick(held, tick());
    expect(same.candles).toHaveLength(3);
    expect(same.candles[2]).toMatchObject({ close: 101, oi: 1100 });
    expect(held.candles[2].close).toBe(100);
    expect(applyTick(held, tick({ 1: T + 3 * MIN + 10 })).candles).toHaveLength(4);
    expect(applyTick(held, tick({ 1: T - MIN }))).toBe(held);
  });

  it('keeps the open interest it has when a tick adds up a different set of months', () => {
    expect(applyTick(series(walk(3, () => ({}))), tick({ 11: 1 })).candles[2]).toMatchObject({ close: 101, oi: 1000 });
  });

  it('cuts to the minutes finished by a moment', () => {
    const held = series(walk(10, () => ({})));
    expect(cutSeries(held, T + 4 * MIN).candles).toHaveLength(4);
    expect(cutSeries(held, T + 4 * MIN + 30_000).candles).toHaveLength(4);
    expect(cutSeries(held, T + 60 * MIN)).toBe(held);
  });

  it('reads the book as buyers\' shares, and nothing from nothing', () => {
    expect(bookOf(tick())).toEqual({ bidShare: 0.75, buyShare: 0.6, vwap: 100.5, volume: 50 });
    expect(bookOf(tick({ 6: 0, 7: 0, 8: 0, 9: 0 }))).toMatchObject({ bidShare: null, buyShare: null });
    expect(bookOf(undefined)).toBeNull();
  });
});

describe('what a chain says', () => {
  const quote = (strike: number, side: 'CE' | 'PE', oi: number, ltp = 0, prevOi: number | null = oi) => ({ strike, side, oi, ltp, prevOi, volume: ltp ? 1 : 0 });
  const chain = (quotes: unknown[]) => ({ symbol: 'X', spot: 100, expiry: '2026-12-29', at: Date.parse('2026-12-23T15:30:00+05:30'), quotes }) as unknown as ContractSeries;

  it('max pain is the strike a plain sum over every strike finds', () => {
    const quotes = [90, 95, 100, 105, 110].flatMap((strike, i) => [quote(strike, 'CE', [5, 40, 120, 300, 260][i]), quote(strike, 'PE', [310, 220, 150, 30, 8][i])]);
    const pay = (at: number) => quotes.reduce((sum, q) => sum + q.oi * Math.max(0, q.side === 'CE' ? at - q.strike : q.strike - at), 0);
    const best = [90, 95, 100, 105, 110].reduce((a, b) => (pay(b) < pay(a) ? b : a));
    expect(maxPainOf(chain(quotes))).toBe(best);
    expect(maxPainOf(chain([quote(100, 'CE', 5)]))).toBeNull();
  });

  it('reads the move priced in and the volatility it implies from the nearest pair', () => {
    const seen = optionInsight(chain([quote(100, 'CE', 10, 2), quote(100, 'PE', 30, 1.5, 10), quote(105, 'CE', 50, 1, 20), quote(105, 'PE', 5, 6)]));
    expect(seen.straddle).toBe(3.5);
    expect(seen.expectedMovePct).toBeCloseTo(3.5, 9);
    expect(seen.atmIv).toBeCloseTo(3.5 / (0.8 * Math.sqrt(6 / 365)), 6);
    expect(seen.callAdded).toEqual({ strike: 105, units: 30 });
    expect(seen.putAdded).toEqual({ strike: 100, units: 20 });
  });

  it('prices no move from a premium that has not traded today', () => {
    expect(optionInsight(chain([{ ...quote(100, 'CE', 1, 2), volume: 0 }, quote(100, 'PE', 1, 2)])).straddle).toBeNull();
  });
});

describe('the radar', () => {
  const read = (candles: FlowCandle[], levels: Partial<Pick<FlowStock, 'support' | 'resistance'>> = {}) => signalsOf({ symbol: 'X', candles, support: null, resistance: null, prevClose: 100, ...levels });
  const wobble = (i: number) => 100 + (i % 2 ? 0.02 : -0.02);

  it('says nothing on a quiet day', () => { expect(read(walk(200, i => ({ close: wobble(i) })))).toEqual([]); });

  it('names positions built with the move, once, at the minute it finished', () => {
    const found = read(walk(120, i => ({ close: i < 80 ? wobble(i) : 100 + Math.min(15, i - 79) * 0.05, oi: i < 80 ? 1000 : 1000 + Math.min(15, i - 79) * 4 }))).filter(signal => signal.kind === 'build');
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ tone: 'up', title: 'Longs building' });
    expect((found[0].at - T) % MIN).toBe(0);
  });

  it('sees a fast move but not a gap in the prints', () => {
    expect(read(walk(80, i => ({ close: i < 60 ? wobble(i) : 98.5 }))).map(signal => signal.kind)).toContain('burst');
    const gap = walk(120, i => ({ close: i < 60 ? wobble(i) : 98.5 })).filter((_, i) => i < 60 || i >= 90);
    expect(read(gap).map(signal => signal.kind)).not.toContain('burst');
  });

  it('marks a close through the heaviest strike', () => {
    const resistance = { strike: 100.3, oi: 1, oiChange: null, distancePct: 0 };
    expect(read(walk(80, i => ({ close: i < 60 ? wobble(i) : 100.4 })), { resistance }).find(signal => signal.kind === 'level')).toMatchObject({ tone: 'up', title: 'Above 100.3' });
  });

  it('leaves the forming minute out', () => {
    const candles = walk(61, i => ({ close: i < 60 ? wobble(i) : 98 }));
    const stock = { symbol: 'X', candles, support: null, resistance: null, futDay: null } as unknown as FlowStock;
    expect(new Radar().read([stock], T + 60 * MIN + 5000)).toEqual([]);
    expect(new Radar().read([stock], T + 61 * MIN).length).toBeGreaterThan(0);
  });
});

describe('the screener, the search and the chart', () => {
  const stock = (symbol: string, changePct: number | null, extra: Partial<FlowStock> = {}) => ({
    symbol, name: `${symbol} Limited`, sector: 's1', sectorLabel: 'Banks', changePct, spot: 100, fut: null, oiChangePct: null, buildUp: null, checks: [], options: { pcr: null }, support: null, resistance: null, ...extra,
  }) as unknown as FlowStock;
  const all: ScreenFilter = { text: '', bucket: 'all', sector: '', starred: false };
  const list = [stock('AAA', 1), stock('BBB', null), stock('CCC', -2, { sector: 's2' }), stock('DDD', 3)];
  const names = (rows: FlowStock[]) => rows.map(row => row.symbol);
  beforeEach(() => localStorage.clear());

  it('sorts either way with the unread last, and narrows', () => {
    expect(names(screen(list, all, { key: 'change', down: true }, new Set()))).toEqual(['DDD', 'AAA', 'CCC', 'BBB']);
    expect(names(screen(list, all, { key: 'change', down: false }, new Set()))).toEqual(['CCC', 'AAA', 'DDD', 'BBB']);
    expect(names(screen(list, { ...all, sector: 's2' }, { key: 'symbol', down: false }, new Set()))).toEqual(['CCC']);
    expect(names(screen(list, { ...all, starred: true }, { key: 'symbol', down: false }, new Set(['BBB'])))).toEqual(['BBB']);
  });

  it('writes a CSV a spreadsheet reads: quoted commas, blanks for the unknown', () => {
    const rows = toCsv([stock('AAA', 1.236, { name: 'A, B & Co' })]).split('\n');
    expect(rows).toHaveLength(2);
    expect(rows[1].startsWith('"A, B & Co",Banks,AAA,100,1.24,')).toBe(true);
    expect(rows[1].split(',').length - 1).toBe(rows[0].split(',').length);
  });

  it('finds the bank before the fund house, by symbol or by a word of the name', () => {
    const found = [stock('HDFCAMC', 5), stock('HDFCBANK', 0.1), stock('SBIN', 0, { name: 'State Bank of India' })];
    expect(names(searchStocks(found, 'hdfc', new Set()))).toEqual(['HDFCBANK', 'HDFCAMC']);
    expect(names(searchStocks(found, 'state', new Set()))).toEqual(['SBIN']);
    expect(names(searchStocks(found, '', new Set(['SBIN'])))[0]).toBe('SBIN');
  });

  it('joins minutes into bars from the open, with the running average price and delta', () => {
    const full = walk(7, i => ({ close: 100 + i })).map((candle, i) => ({ ...candle, volume: 10, open: candle.close - 1, high: candle.close, low: candle.close - 1, buy: i > 4 ? 6 : null, sell: i > 4 ? 4 : null }));
    const bars = barsOf(full, 5, T);
    expect(bars).toHaveLength(2);
    expect(bars[0]).toMatchObject({ at: T, open: 99, high: 104, low: 99, close: 104, volume: 50, delta: null });
    expect(bars[1]).toMatchObject({ at: T + 5 * MIN, close: 106, delta: 4 });
    expect(bars[1].vwap).toBeCloseTo(full.reduce((sum, c) => sum + (c.high + c.low + c.close) / 3, 0) / 7, 9);
  });
});
