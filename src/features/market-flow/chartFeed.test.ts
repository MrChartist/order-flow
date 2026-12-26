import { describe, expect, it } from 'vitest';
import { INDICATORS } from '@/vendor/lite-charts/indicators';
import { flowDefaults, flowIndicators, rowsAfter, rowsOf, type ChartRow } from './chartFeed';
import { readWorkspace, saveWorkspace } from './chartWorkspace';
import type { Bar } from './detailModel';

const row = (time: number, close = 10): ChartRow => ({ time, open: 10, high: 12, low: 9, close, volume: 5 });

describe('the rows sent to the chart', () => {
  it('are the forming row and what follows it', () => {
    expect(rowsAfter([row(1), row(2)], [row(1), row(2, 11), row(3)])).toEqual([row(2, 11), row(3)]);
  });
  it('are the whole list when a finished row changed, time went back or nothing was sent', () => {
    expect(rowsAfter([row(1), row(2)], [row(1, 11), row(2)])).toBeNull();
    expect(rowsAfter([row(1), row(2)], [row(1)])).toBeNull();
    expect(rowsAfter([row(1), row(2)], [row(1), row(3)])).toBeNull();
    expect(rowsAfter([], [row(1)])).toBeNull();
  });
});

describe('the flow indicators', () => {
  const bar = (at: number, delta: number | null): Bar => ({ at, open: 1, high: 1, low: 1, close: 1, volume: 1, oi: 250_000, delta, vwap: 1.5 });
  const list = flowIndicators(() => ({ lot: 50, bars: new Map([[60, bar(60_000, -200)], [120, bar(120_000, null)]]) }));
  it('read Order Flow bars by time', () => {
    const rows = [{ time: 60 }, { time: 120 }, { time: 180 }];
    const values = (id: string) => list.find(item => item.id === id)!.compute(rows).value.map(point => point.value);
    expect(values('flow-vwap')).toEqual([1.5, 1.5, undefined]);
    expect(values('flow-open-interest')).toEqual([2.5, 2.5, undefined]);
    expect(values('flow-delta')).toEqual([-4, undefined, undefined]);
  });
  it('leave volume out when the source has none', () => {
    expect(rowsOf([bar(60_000, null)])[0].volume).toBe(1);
    expect(rowsOf([{ ...bar(60_000, null), volume: 0 }])[0]).not.toHaveProperty('volume');
  });
  it('open with indicators the chart knows, order blocks among them, under ids of their own', () => {
    const ids = [...list, ...INDICATORS].map(item => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    const opened = flowDefaults({ volume: true, sides: true }).map(item => item.id);
    expect(opened).toEqual(['flow-vwap', 'order-blocks', 'flow-open-interest', 'flow-delta']);
    for (const id of opened) expect(ids).toContain(id);
    expect(flowDefaults({ volume: false, sides: false }).map(item => item.id)).toEqual(['order-blocks', 'flow-open-interest']);
  });
});

describe('the saved chart', () => {
  const place = { symbol: 'TCS', date: '2026-11-06', interval: '3m', theme: 'dark' as const };
  const workspace = (drawings: string | null) => ({ format: 'chartist-lite-workspace' as const, version: 2, symbol: { symbol: 'TCS' }, interval: '5m', chartType: 'bars', theme: 'light' as const, timeZone: 'UTC', indicators: [], compare: [], settings: {} as never, drawings });
  it('keeps the look for every name and drawings for one name and session', () => {
    expect(readWorkspace(place)).toBeNull();
    const drawn = JSON.stringify({ drawings: [{ id: 1 }] });
    saveWorkspace(place, workspace(drawn));
    expect(readWorkspace(place)).toMatchObject({ chartType: 'bars', interval: '3m', theme: 'dark', drawings: drawn });
    expect(readWorkspace({ ...place, symbol: 'INFY' })).toMatchObject({ chartType: 'bars', symbol: { symbol: 'INFY' }, drawings: null });
    expect(readWorkspace({ ...place, date: '2026-11-09' })?.drawings).toBeNull();
    saveWorkspace(place, workspace(JSON.stringify({ drawings: [] })));
    expect(readWorkspace(place)?.drawings).toBeNull();
  });
});
