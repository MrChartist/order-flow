import { describe, expect, it } from 'vitest';
import type { ContractMarket } from '../options-scanner/contractScanModel';
import { breadthOf } from './breadthModel';
import type { FlowStock } from './marketFlowModel';
import { optionRows, pickOptions, presetSort, readingOf, type OptionFilter } from './optionsModel';

const NOW = Date.parse('2026-12-23T12:00:00+05:30');
const quote = (strike: number, side: 'CE' | 'PE', more: object) => ({ strike, side, ltp: 10, prevClose: 8, oi: 2000, prevOi: 1000, volume: 100, avgPrice: 9, ...more });
const market = {
  at: NOW, date: '2026-12-23', minutes: [],
  series: [
    { symbol: 'AAA', kind: 'stock', expiry: '2026-12-29', lot: 100, at: NOW, spot: 100, quotes: [quote(110, 'CE', { volume: 2_000_000 }), quote(90, 'PE', { volume: 0 }), quote(100, 'PE', { oi: 400 })] },
    { symbol: 'IDX', kind: 'index', expiry: '2026-12-29', lot: 50, at: NOW, spot: 100, quotes: [quote(100, 'CE', { prevOi: null })] },
  ],
} as unknown as ContractMarket;
const rows = optionRows(market, new Set(['AAA', 'IDX']), NOW);
const all: OptionFilter = { preset: 'traded', scope: 'all', side: 'both', text: '', only: null };
const pick = (change: Partial<OptionFilter>) => pickOptions(rows, { ...all, ...change }, presetSort(change.preset ?? 'traded')).map(row => row.id);

describe('option activity', () => {
  it('measures each traded contract, in lots and crore, and leaves untraded ones out', () => {
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({ id: 'AAA|110|CE', addedLots: 10, addedPct: 100, turnover: 2000, traded: 1.8, reading: { text: 'Calls bought', lean: 'bullish' } });
    expect(rows[0].addedValue).toBeCloseTo(0.001);
    expect(rows[0].distancePct).toBeCloseTo(10);
    expect(rows[2]).toMatchObject({ addedLots: null, turnover: null, reading: null });
  });

  it('reads who was behind a change from price and open interest', () => {
    expect(readingOf('CE', -1, 5)).toEqual({ text: 'Calls written', lean: 'bearish' });
    expect(readingOf('PE', -1, 5)).toEqual({ text: 'Puts written', lean: 'bullish' });
    expect(readingOf('PE', 1, 5)).toEqual({ text: 'Puts bought', lean: 'bearish' });
    expect(readingOf('CE', 1, -5)).toEqual({ text: 'Call writers covering', lean: 'bullish' });
    expect(readingOf('PE', -1, -5)).toEqual({ text: 'Put buyers leaving', lean: 'bullish' });
    expect(readingOf('CE', 0, 5)).toBeNull();
  });

  it('picks the unusual, the opened and the closed, and narrows by kind, side and name', () => {
    expect(pick({ preset: 'unusual' })).toEqual(['AAA|110|CE']);
    expect(pick({ preset: 'closed' })).toEqual(['AAA|100|PE']);
    expect(pick({ scope: 'index' })).toEqual(['IDX|100|CE']);
    expect(pick({ side: 'PE' })).toEqual(['AAA|100|PE']);
    expect(pick({ text: 'id' })).toEqual(['IDX|100|CE']);
    expect(pick({ only: new Set() })).toEqual([]);
  });
});

describe('breadth', () => {
  it('counts stocks past the floor each minute, holding a quiet name at its last price', () => {
    const name = (kind: string, closes: Array<[number, number]>) => ({ kind, futDay: { priceFrom: 100 }, candles: closes.map(([i, close]) => ({ at: NOW + i * 60_000, close, oi: 1 })) }) as unknown as FlowStock;
    const seen = breadthOf([name('stock', [[0, 101], [2, 99]]), name('stock', [[0, 100.2], [1, 102]]), name('index', [[0, 110]])]);
    expect(seen.map(point => [point.up, point.down])).toEqual([[1, 0], [2, 0], [1, 1]]);
    expect(breadthOf([])).toEqual([]);
  });
});
