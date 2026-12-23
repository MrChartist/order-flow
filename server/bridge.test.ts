import { describe, expect, it } from 'vitest';
// @ts-expect-error The server is plain JavaScript.
import { carryOn, chainOf, createBridgeProvider, joinCandles } from './providers/bridge.mjs';

const OPEN = Date.parse('2026-12-23T09:15:00+05:30');
const BOUNDS = { open: OPEN, close: OPEN + 375 * 60_000 };
const bar = (minute: number, close: number, oi?: number) => ({ time: OPEN / 1000 + minute * 60, open: close, high: close, low: close, close, volume: 10, ...(oi == null ? {} : { oi }) });
const future = { symbol: 'NFO:TCS-2098-12-29-FUT', exchange: 'NFO', underlying: 'TCS', expiry: '2098-12-29' };

/** A Bridge that answers from a table of path → data. */
function bridge(answers: Record<string, unknown>, daily: unknown[]) {
  const asked: string[] = [];
  const fetcher = async (url: string) => {
    const { pathname, searchParams } = new URL(url);
    asked.push(`${pathname}?${searchParams.get('interval') ?? ''}`);
    if (pathname === '/v1/instruments/export') return new Response((answers[pathname] as Record<string, unknown[]>)[searchParams.get('kind')!].map(row => JSON.stringify(row)).join('\n'), { status: 200 });
    const data = searchParams.get('interval') === '1d' ? { candles: daily } : answers[pathname];
    return new Response(JSON.stringify({ data, meta: {} }), { status: 200 });
  };
  return { asked, provider: createBridgeProvider([], {}, fetcher) };
}
const answers = {
  '/v1/instruments/export': {
    FUT: [future, { ...future, symbol: 'NFO:TCSX-2098-12-29-FUT', underlying: 'TCSX' }],
    OPT: ['2099-01-26', '2098-12-29', '2020-01-28'].map(expiry => ({ ...future, symbol: `NFO:TCS-${expiry}-100-CE`, expiry })),
  },
  '/v1/quotes': [{ symbol: future.symbol, ltp: 101, close: 99, oi: 700 }],
  '/v1/history': { candles: [bar(0, 100), bar(1, 101)] },
};

describe('API Bridge provider', () => {
  it('reads previous open interest from the change, and leaves it unknown without one', () => {
    const chain = chainOf({ expiry: '2026-12-29', underlyingLtp: 100, rows: [{ strike: 100, ce: { ltp: 2, close: 1, oi: 50, oiChange: 20 }, pe: { ltp: 3, oi: 40, oiChange: null } }] }, { close: 98 });
    expect(chain.prevClose).toBe(98);
    expect(chain.strikes[0].call).toMatchObject({ oi: 50, prevOi: 30, prevClose: 1 });
    expect(chain.strikes[0].put.prevOi).toBeNull();
  });

  it('keeps session minutes only, and the open interest already seen for a minute', () => {
    const first = joinCandles([], [bar(-5, 90), bar(0, 100), bar(1, 101)], BOUNDS, 700);
    expect(first.map((c: { close: number }) => c.close)).toEqual([100, 101]);
    const next = joinCandles(first, [bar(1, 102), bar(2, 103)], BOUNDS, 900);
    expect(next.map((c: { oi: number }) => c.oi)).toEqual([700, 700, 900]);
  });

  it('carries the line on with the live quote until history has the minute', () => {
    const held = joinCandles([], [bar(0, 100)], BOUNDS, 700);
    const running = carryOn(carryOn(held, OPEN + 70_000, { ltp: 102, oi: 710 }, BOUNDS), OPEN + 90_000, { ltp: 101, oi: 720 }, BOUNDS);
    expect(running).toHaveLength(2);
    expect(running[1]).toMatchObject({ at: OPEN + 60_000, open: 102, high: 102, low: 101, close: 101, oi: 720 });
    expect(carryOn(held, BOUNDS.close + 1, { ltp: 90 }, BOUNDS)).toBe(held);
  });

  it('lists live expiries, and none for a name the broker does not carry', async () => {
    const { provider } = bridge(answers, []);
    expect(await provider.expiries({ symbol: 'TCS', exch: 'NSE' })).toEqual(['2098-12-29', '2099-01-26']);
    expect(await provider.expiries({ symbol: 'NOPE', exch: 'NSE' })).toEqual([]);
  });

  it('puts a name up on its spot price, then with its chain once that has been read', async () => {
    const { provider } = bridge({
      '/v1/quotes': [{ symbol: 'NSE:TCS', ltp: 101, close: 99 }],
      '/v1/optionchain': { expiry: '2098-12-29', underlyingLtp: 100, rows: [{ strike: 100, ce: { ltp: 2, oi: 50 } }] },
    }, []);
    const tcs = { symbol: 'TCS', exch: 'NSE' };
    expect(await provider.optionChain(tcs, '2098-12-29')).toMatchObject({ spot: 101, prevClose: 99 });
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(await provider.optionChain(tcs, '2098-12-29')).toMatchObject({ spot: 101, strikes: [{ strike: 100 }] });
  });

  it('takes the previous session from the daily candles, once', async () => {
    const { provider, asked } = bridge(answers, [{ ...bar(0, 98, 640), date: '2026-12-22' }, { ...bar(0, 99, 690), date: '2026-12-23' }]);
    const [month] = await provider.futures({ symbol: 'TCS', exch: 'NSE' }, '2026-12-23');
    expect(month).toMatchObject({ date: '2098-12-29', prevClose: 99, prevOi: 640 });
    await provider.futures({ symbol: 'TCS', exch: 'NSE' }, '2026-12-23');
    expect(asked.filter(path => path.endsWith('?1d'))).toHaveLength(1);
  });

  it('shows no change in open interest when the broker gives no history of it', async () => {
    const { provider } = bridge(answers, [{ ...bar(0, 98), date: '2026-12-22' }]);
    const months = await provider.futures({ symbol: 'TCS', exch: 'NSE' }, '2026-12-23');
    expect(months).toHaveLength(1);
    expect(months[0].prevOi).toBe(months[0].candles.at(-1).oi);
  });
});
