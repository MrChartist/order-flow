// @vitest-environment node
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
// @ts-expect-error plain JavaScript, typed by its tests
import { createUpstoxProvider } from './providers/upstox.mjs';

const SUNDAY = Date.parse('2026-12-20T12:00:00+05:30');
const expiry = Date.parse('2026-12-29T00:00:00+05:30');
const rows = ['FUT', 'CE', 'PE'].map(instrument_type => ({ segment: 'NSE_FO', underlying_symbol: 'AAA', underlying_key: 'NSE_EQ|A', instrument_key: 'NSE_FO|1', instrument_type, expiry }));
let calls: Array<{ at: number; path: string }>;

beforeEach(() => {
  vi.useFakeTimers({ now: SUNDAY });
  vi.stubEnv('UPSTOX_ACCESS_TOKEN', 'test');
  calls = [];
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.includes('/instruments/')) return new Response(gzipSync(JSON.stringify(rows)));
    const path = decodeURIComponent(url.replace('https://api.upstox.com', ''));
    calls.push({ at: Date.now(), path });
    const data = path.includes('/option/') ? [{ strike_price: 100, underlying_spot_price: 104, call_options: { market_data: { ltp: 5, oi: 10, prev_oi: 4 } } }]
      : path.includes('/days/') ? { candles: [['2026-12-18T00:00:00+05:30', 1, 1, 1, 104, 9, 70], ['2026-12-17T00:00:00+05:30', 1, 1, 1, 100, 9, 60]].filter(c => String(c[0]).slice(0, 10) <= path.split('/')[6]) }
        : { candles: [['2026-12-18T09:15:00+05:30', 101, 103, 99, 102, 50, 80]] };
    return new Response(JSON.stringify({ status: 'success', data }));
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const ready = async () => { const provider = createUpstoxProvider([{ symbol: 'AAA' }]); await provider.init(); return provider; };

it('measures a closed market from the session before the one on show, read once', async () => {
  const provider = await ready();
  const chain = await provider.optionChain({ symbol: 'AAA' }, '2026-12-29');
  expect(chain).toMatchObject({ spot: 104, prevClose: 100 });
  await provider.optionChain({ symbol: 'AAA' }, '2026-12-29');
  expect(calls.filter(call => call.path.includes('/days/'))).toHaveLength(1);
});

it('gives whole candles and the previous close and open interest of a future', async () => {
  const [month] = await (await ready()).futures({ symbol: 'AAA' }, '2026-12-18');
  expect(month).toMatchObject({ prevClose: 100, prevOi: 60 });
  expect(month.candles).toEqual([{ at: Date.parse('2026-12-18T09:15:00+05:30'), open: 101, high: 103, low: 99, close: 102, volume: 50, oi: 80 }]);
});

it('stays under the second, minute and half-hour limits of an API', async () => {
  const provider = await ready();
  const all = Promise.all(Array.from({ length: 1000 }, () => provider.optionChain({ symbol: 'AAA' }, '2026-12-29')));
  await vi.advanceTimersByTimeAsync(40 * 60_000);
  await all;
  const sent = calls.filter(call => call.path.includes('/option/')).map(call => call.at);
  expect(sent).toHaveLength(1000);
  const most = (window: number) => Math.max(...sent.map((at, i) => sent.slice(i).findIndex(later => later - at >= window)).map((n, i) => (n < 0 ? sent.length - i : n)));
  expect(most(1000)).toBeLessThanOrEqual(25);
  expect(most(60_000)).toBeLessThanOrEqual(250);
  expect(most(30 * 60_000)).toBeLessThanOrEqual(1000);
  expect(sent.at(-1)! - sent[0]).toBeGreaterThan(29 * 60_000);
});
