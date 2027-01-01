import { describe, expect, it } from 'vitest';
import { foldPrint, MINUTE_MS, type Print, type TapeMinute } from '@/lib/orderFlow';
import type { ContractQuote, ContractSeries } from '../options-scanner/contractScanModel';
import { buildBars, stackedZones, type BarOptions } from './bars';
import { deskEvents } from './events';
import { blackScholes, gammaReading, impliedVol } from './gamma';
import { marketProfile, rowsFor, valueArea, volumeNodes, volumeProfile, vwapBands } from './profile';

const OPEN = Date.parse('2026-12-23T09:15:00+05:30');
const tape = (...prints: Print[]) => { const minutes: TapeMinute[] = []; for (const print of prints) foldPrint(minutes, print, 1); return minutes; };
const at = (minute: number, ms = 0) => OPEN + minute * MINUTE_MS + ms;
const options = (change: Partial<BarOptions> = {}): BarOptions => ({ span: 5, open: OPEN, merge: 1, ratio: 3, now: at(375), ...change });
const text = (value: number) => String(Math.round(value));

describe('bars', () => {
  it('adds minutes up, carries buys less sells on, and keeps the extremes inside the bar', () => {
    const bars = buildBars(tape([at(0), 100, 10, 1], [at(1), 101, 30, -1], [at(4), 102, 50, 1], [at(5), 101, 20, -1]), options());
    expect(bars).toHaveLength(2);
    expect(bars[0]).toMatchObject({ open: 100, high: 102, low: 100, close: 102, buy: 60, sell: 30, delta: 30, top: 30, bottom: -20, cvd: 30, row: 100, buys: [10, 0, 50], sells: [0, 30, 0], poc: 102 });
    expect(bars[1]).toMatchObject({ cvdOpen: 30, cvd: 10, delta: -20 });
  });

  it('merges rows, and a merged row holds what its parts did', () => {
    const [bar] = buildBars(tape([at(0), 100, 10, 1], [at(1), 101, 30, -1], [at(2), 102, 50, 1]), options({ merge: 2 }));
    expect(bar).toMatchObject({ row: 50, buys: [10, 50], sells: [30, 0] });
  });

  it('reads an imbalance on the diagonal, against the other side one row away', () => {
    const [bar] = buildBars(tape([at(0), 100, 10, -1], [at(0, 1), 101, 40, 1], [at(0, 2), 101, 50, -1], [at(0, 3), 102, 12, 1]), options());
    // 40 bought at 101 against 10 sold at 100; 50 sold at 101 against 12 bought at 102.
    expect(bar.buyAhead).toEqual([false, true, false]);
    expect(bar.sellAhead).toEqual([false, true, false]);
  });

  it('calls no imbalance, and no finished auction, on an estimate', () => {
    const minutes = tape([at(0), 100, 1, -1], [at(0, 1), 101, 90, 1]);
    minutes[0].est = true;
    const [bar] = buildBars(minutes, options());
    expect(bar).toMatchObject({ est: true, buyAhead: [false, false], openHigh: null });
  });

  it('knows whether the auction at the high and low is finished', () => {
    const [bar] = buildBars(tape([at(0), 101, 5, 1], [at(1), 102, 5, 1], [at(2), 102, 5, -1], [at(3), 100, 5, -1]), options());
    expect(bar).toMatchObject({ openHigh: true, openLow: false });
  });

  it('takes open interest from the future, and the change from where the bar before left it', () => {
    const oiAt = new Map([[at(0), 1000], [at(4), 1100], [at(5), 1050]]);
    const bars = buildBars(tape([at(0), 100, 1, 1], [at(4), 100, 1, 1], [at(5), 100, 1, 1]), options({ oiAt, oiBefore: 900 }));
    expect(bars.map(bar => bar.oiChange)).toEqual([200, -50]);
  });

  it('stacks three imbalances into a zone until price trades through it', () => {
    const up: Print[] = [0, 1, 2, 3].map(i => [at(0, i), 100 + i, i ? 40 : 2, 1]);
    const later: Print[] = [[at(5), 102, 2, -1], [at(10), 100, 2, -1]];
    const zones = stackedZones(buildBars(tape(...up, ...later), options()), 1);
    expect(zones).toEqual([{ at: OPEN, side: 1, low: 101, high: 104, rows: 3, goneAt: at(10) }]);
  });
});

describe('profiles', () => {
  it('grows the value area from the heaviest row, heavier neighbours first', () => {
    expect(valueArea([1, 2, 10, 6, 5, 1])).toEqual({ poc: 2, low: 2, high: 4 });
    expect(valueArea([0, 0])).toBeNull();
  });

  it('adds the volume of every minute up by price', () => {
    const profile = volumeProfile(tape([at(0), 100, 10, 1], [at(1), 101, 60, -1], [at(2), 101, 20, 1], [at(3), 102, 10, 1]), 1, 1)!;
    expect(profile).toMatchObject({ row: 100, buys: [10, 20, 10], sells: [0, 60, 0], total: 100, poc: 101.5, val: 101, vah: 102 });
  });

  it('finds where trade gathered and where price hurried through', () => {
    const hill = (centre: number) => (i: number) => 100 * Math.exp(-((i - centre) ** 2) / 20);
    const nodes = volumeNodes(Array.from({ length: 41 }, (_, i) => hill(10)(i) + hill(30)(i)));
    expect(nodes.high).toEqual([10, 30]);
    expect(nodes.thin).toEqual([20]);
  });

  it('weighs the average price by volume', () => {
    const bands = vwapBands(tape([at(0), 100, 30, 1], [at(1), 104, 10, 1]), 1);
    expect(bands.at(-1)!.vwap).toBeCloseTo(101.5, 6);
    expect(bands.at(-1)!.sd).toBeCloseTo(Math.sqrt(3), 6);
  });

  it('prints a letter a half hour, once a price, and finds single prints and poor ends', () => {
    const minutes = tape([at(0), 100, 1, 1], [at(1), 103, 1, 1], [at(31), 103, 1, 1], [at(32), 108, 1, 1], [at(61), 106, 1, 1], [at(62), 108, 1, 1]);
    const profile = marketProfile(minutes, OPEN, 1)!;
    expect(profile.brackets.map(bracket => bracket.letter)).toEqual(['A', 'B', 'C']);
    expect(profile.rows.map(row => row.length)).toEqual([1, 1, 1, 2, 1, 1, 2, 2, 2]);
    expect(profile.initial).toEqual({ high: 108, low: 100 });
    expect(profile.singles).toEqual([{ low: 104, high: 106 }]);
    expect(profile).toMatchObject({ poorHigh: true, poorLow: false });
  });

  it('picks a row height that is a whole number of the tape\'s own', () => {
    expect(rowsFor(200, 2, 40)).toBe(3);
    expect(rowsFor(10, 2, 40)).toBe(1);
  });
});

describe('events', () => {
  const bars = (rows: Array<[close: number, delta: number, volume?: number]>) => {
    const prints: Print[] = [];
    let price = 100;
    rows.forEach(([close, delta, volume = 100], i) => {
      prints.push([at(i * 5), price, (volume + delta) / 2, 1], [at(i * 5, 1), close, (volume - delta) / 2, -1]);
      price = close;
    });
    return buildBars(tape(...prints), options());
  };
  it('sees heavy buying that moves nothing', () => {
    const events = deskEvents(bars([[101, 10], [100, -10], [101, 10], [100, -10], [100, 180, 260], [101, 10]]), [], text, text);
    expect(events.filter(event => event.kind === 'absorbed')).toMatchObject([{ at: at(20), tone: -1, title: 'Buyers absorbed' }]);
  });
  it('sees a higher high with less buying behind it, and remembers both swings', () => {
    const events = deskEvents(bars([[104, 20], [108, 40], [112, 40], [106, -30], [104, -40], [108, 10], [116, 10], [110, -10], [106, -10]]), [], text, text);
    const found = events.find(event => event.kind === 'diverged')!;
    expect(found).toMatchObject({ tone: -1, price: 116, from: { price: 112 } });
    expect(found.cvd!).toBeLessThan(found.from!.cvd);
  });
  it('says nothing about a bar still forming', () => {
    const quiet: Array<[number, number, number?]> = [[101, 10], [100, -10], [101, 10], [100, -10], [100, 180, 260]];
    const running = bars(quiet);
    running[4].forming = true;
    expect(deskEvents(running, [], text, text)).toEqual([]);
  });
});

describe('gamma', () => {
  const quote = (strike: number, side: 'CE' | 'PE', oi: number, ltp: number): ContractQuote => ({ strike, side, ltp, oi, prevOi: oi - 100, volume: 10, prevClose: null, prevVolumeLots: null, avgPrice: ltp, iv: null, bid: 0, ask: 0, bidQty: 0, askQty: 0, dayHigh: null, dayLow: null, lastTradeAt: null, delta: null });
  const chain = (rows: Array<[strike: number, call: number, put: number]>): ContractSeries => {
    const now = Date.parse('2026-12-23T12:00:00+05:30');
    const years = (Date.parse('2026-12-29T15:30:00+05:30') - now) / (365 * 86_400_000);
    return {
      symbol: 'X', kind: 'index', expiry: '2026-12-29', lot: 1, lotSource: 'catalogue', at: now, spot: 1000, spotPrevClose: null, atm: 1000,
      quotes: rows.flatMap(([strike, call, put]) => [quote(strike, 'CE', call, blackScholes(1000, strike, years, 0.2, true).price), quote(strike, 'PE', put, blackScholes(1000, strike, years, 0.2, false).price)]),
    };
  };
  it('finds the volatility a premium was priced at', () => {
    const { price } = blackScholes(1000, 1020, 0.05, 0.18, true);
    expect(impliedVol(price, 1000, 1020, 0.05, true)!).toBeCloseTo(0.18, 4);
    expect(impliedVol(0, 1000, 1020, 0.05, true)).toBeNull();
  });
  it('signs calls up and puts down, and finds the walls and the flip between them', () => {
    const reading = gammaReading(chain([[960, 1e5, 8e6], [980, 1e5, 3e6], [1000, 1e6, 1e6], [1020, 3e6, 1e5], [1040, 9e6, 1e5]]))!;
    expect(reading.callWall).toBe(1040);
    expect(reading.putWall).toBe(960);
    expect(reading.rows[0].gamma).toBeLessThan(0);
    expect(reading.rows[4].gamma).toBeGreaterThan(0);
    expect(reading.flip).toBeGreaterThan(960);
    expect(reading.flip).toBeLessThan(1040);
    expect(reading.rows.every(row => Math.abs(row.iv! - 20) < 0.5)).toBe(true);
    expect(reading.rows[2].callAdded).toBe(100);
  });
  it('reads volatility against the price the premiums were set at, when spot has moved on', () => {
    // A replay: closing premiums, set at 1000, while spot stands at 985.
    const reading = gammaReading({ ...chain([[960, 1e5, 8e6], [980, 1e5, 3e6], [1000, 1e6, 1e6], [1020, 3e6, 1e5], [1040, 9e6, 1e5]]), spot: 985 })!;
    expect(reading.rows.every(row => Math.abs(row.iv! - 20) < 0.5)).toBe(true);
    expect(reading.spot).toBe(985);
  });
  it('has nothing to say of a chain nobody traded', () => {
    const series = chain([[1000, 10, 10]]);
    for (const item of series.quotes) item.volume = 0;
    expect(gammaReading(series)).toBeNull();
  });
});
