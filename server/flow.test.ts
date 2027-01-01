import { afterEach, describe, expect, it, vi } from 'vitest';
import { bandFor, estimateMinutes, fillMinutes, foldPrint, keepBig, packMinute, unpackMinute, type Print, type TapeMinute } from '../src/lib/orderFlow.ts';
// @ts-expect-error The server is plain JavaScript.
import { FlowDesk } from './flow/desk.mjs';
// @ts-expect-error The server is plain JavaScript.
import { TapeModel } from './flow/model.mjs';
// @ts-expect-error The server is plain JavaScript.
import { createDepthFeed, parseDepth, parsePackets } from './providers/dhanFeed.mjs';

const MIN = 60_000;
const OPEN = Date.parse('2026-12-23T09:15:00+05:30');
const SESSION = '2026-12-23';
const ACME = { symbol: 'ACME', name: 'Acme', kind: 'stock', exch: 'NSE', lot: 100 };
/** A session's closes: a slow wave, as a replay would hold it. */
const path = Array.from({ length: 375 }, (_, i) => ({ at: OPEN + i * MIN, close: Math.round((1000 + 8 * Math.sin(i / 40) + (i % 3) * 0.4) * 100) / 100 }));
const total = (minutes: TapeMinute[]) => minutes.reduce((sum, m) => sum + m.buy + m.sell, 0);
const cells = (minute: TapeMinute) => minute.cells.reduce((sum, units) => sum + units, 0);

describe('folding trades into minutes', () => {
  it('files each trade by price and side and keeps the running extremes', () => {
    const minutes: TapeMinute[] = [];
    const trades: Print[] = [[OPEN, 100.02, 30, 1], [OPEN + 1, 99.99, 50, -1], [OPEN + 2, 100.05, 40, 1], [OPEN + 3, 100.05, 10, -1], [OPEN + MIN, 100.01, 5, 0]];
    for (const trade of trades) foldPrint(minutes, trade, 0.02);
    expect(minutes).toHaveLength(2);
    expect(minutes[0]).toMatchObject({ open: 100.02, high: 100.05, low: 99.99, close: 100.05, buy: 70, sell: 60, top: 30, bottom: -20, prints: 4, row: 4999 });
    expect(minutes[0].cells).toEqual([0, 50, 0, 0, 30, 0, 40, 10]);
    expect(cells(minutes[0])).toBe(130);
    // Both sides traded at the high: that auction is unfinished. At the low only sellers did.
    expect(minutes[0].ends).toEqual([40, 10, 0, 50]);
    // Nothing says who was in a hurry: half each.
    expect(minutes[1]).toMatchObject({ buy: 2.5, sell: 2.5 });
  });

  it('leaves out a trade from a minute already closed, and a wild one', () => {
    const minutes: TapeMinute[] = [];
    foldPrint(minutes, [OPEN + MIN, 100, 10, 1], 0.01);
    expect(foldPrint(minutes, [OPEN, 100, 10, 1], 0.01)).toBeNull();
    expect(foldPrint(minutes, [OPEN + MIN + 5, 9000, 10, 1], 0.01)).toBeNull();
    expect(total(minutes)).toBe(10);
  });

  it('survives the wire', () => {
    const minutes: TapeMinute[] = [];
    foldPrint(minutes, [OPEN, 100.05, 30, 1], 0.01);
    expect(unpackMinute(JSON.parse(JSON.stringify(packMinute(minutes[0]))))).toEqual(minutes[0]);
  });

  it('keeps the largest trades in time order', () => {
    const big: Print[] = [];
    [5, 9, 1, 7, 3].forEach((units, i) => keepBig(big, [i, 1, units, 1], 3));
    expect(big.map(print => print[2])).toEqual([5, 9, 7]);
  });

  it('picks a row near one hundredth of a percent', () => {
    expect([58, 330, 1420, 24_600, 52_800].map(bandFor)).toEqual([0.01, 0.05, 0.2, 2, 5]);
  });
});

describe('candles without trades', () => {
  const candles = [{ at: OPEN, open: 100, high: 100.4, low: 99.8, close: 100, volume: 900 }, { at: OPEN + MIN, open: 100, high: 101, low: 100, close: 101, volume: 1000 }, { at: OPEN + 2 * MIN, open: 101, high: 101, low: 100.5, close: 100.5, volume: 800 }];
  it('splits the volume by how far price moved, keeps all of it and says it is an estimate', () => {
    const minutes = estimateMinutes(candles, 0.1);
    expect(minutes.every(minute => minute.est)).toBe(true);
    expect(minutes[0].buy).toBeCloseTo(450, 0);
    expect(minutes[1].buy).toBeGreaterThan(850);
    expect(minutes[2].buy).toBeLessThan(300);
    minutes.forEach((minute, i) => { expect(minute.buy + minute.sell).toBeCloseTo(candles[i].volume, 6); expect(cells(minute)).toBeCloseTo(candles[i].volume, 6); });
  });
  it('takes the sides a source did count, and gives nothing without volume', () => {
    expect(estimateMinutes([{ at: OPEN, close: 100, volume: 100, buy: 30, sell: 10 }], 0.1)[0].buy).toBe(75);
    expect(estimateMinutes([{ at: OPEN, close: 100 }], 0.1)).toEqual([]);
  });
  it('fills only the minutes that were not heard, or hardly', () => {
    const heard: TapeMinute[] = [];
    foldPrint(heard, [OPEN, 100, 20, 1], 0.1);
    foldPrint(heard, [OPEN + MIN, 101, 990, 1], 0.1);
    foldPrint(heard, [OPEN + 2 * MIN, 100.5, 20, -1], 0.1);
    // The first was caught halfway; the last is still under way.
    expect(fillMinutes(heard, estimateMinutes(candles, 0.1)).map(minute => minute.est)).toEqual([true, false, false]);
  });
});

describe('the modelled tape', () => {
  const model = () => new TapeModel({ underlying: ACME, session: SESSION, candles: path, prevOi: 800_000, band: 0.1 });
  it('is the same every time, lands on every close and trades whole lots in time order', () => {
    const [a, b] = [model(), model()];
    for (const i of [0, 7, 200, 374]) {
      const prints: Print[] = a.prints(i);
      expect(prints).toEqual(b.prints(i));
      expect(prints.at(-1)![1]).toBe(path[i].close);
      expect(prints.every(print => print[2] % 100 === 0 && print[0] >= path[i].at && print[0] < path[i].at + MIN)).toBe(true);
      expect(prints.map(print => print[0])).toEqual(prints.map(print => print[0]).sort((x, y) => x - y));
    }
  });
  it('never crosses its own book', () => {
    const book = model().book(OPEN + 90_000, 1000.07);
    expect(book.bids[0][0]).toBeLessThanOrEqual(1000.07);
    expect(book.asks[0][0]).toBeGreaterThan(1000.07);
    expect(book.bids.map((level: number[]) => level[0])).toEqual(book.bids.map((level: number[]) => level[0]).sort((x: number, y: number) => y - x));
  });
});

describe('the desk', () => {
  const replay = (clock: { at: number }) => new FlowDesk({ universe: [ACME, { ...ACME, symbol: 'NONE' }], now: () => clock.at, provider: { tapePath: async (u: typeof ACME) => (u.symbol === 'ACME' ? { prevOi: 800_000, candles: path } : null) } });

  it('follows a replay: nothing from ahead of the clock, and only what is new on each update', async () => {
    const clock = { at: OPEN + 10 * MIN + 20_000 };
    const desk = replay(clock);
    const first = await desk.snapshot(ACME, SESSION);
    expect(first).toMatchObject({ kind: 'modelled', band: 0.1, lot: 100 });
    expect(first.minutes).toHaveLength(11);
    expect(Math.max(...first.recent.map((print: Print) => print[0]))).toBeLessThanOrEqual(clock.at);
    expect(first.depth.length).toBeGreaterThan(38);
    clock.at += 30_000;
    const tape = await desk.ready(ACME, SESSION);
    const fresh: Print[] = tape.after(first.seq);
    expect(fresh.length).toBe(tape.seq - first.seq);
    expect(fresh.every(print => print[0] > clock.at - 30_000 && print[0] <= clock.at)).toBe(true);
  });

  it('starts over when the replay does', async () => {
    const clock = { at: OPEN + 300 * MIN };
    const desk = replay(clock);
    expect((await desk.snapshot(ACME, SESSION)).minutes).toHaveLength(300);
    clock.at = OPEN + 5 * MIN;
    expect((await desk.snapshot(ACME, SESSION)).minutes).toHaveLength(5);
  });

  it('adds every name up, now and as it stood', async () => {
    const clock = { at: OPEN + 120 * MIN + 1 };
    const desk = replay(clock);
    await desk.totals(SESSION);
    await desk.filling;
    const now = await desk.totals(SESSION);
    expect(now.pending).toBe(0);
    expect(now.totals.map((row: { s: string }) => row.s)).toEqual(['ACME']);
    const { day, hour, quarter, run } = now.totals[0];
    expect(day[0] + day[1]).toBeCloseTo(total(desk.minutesOf('ACME')), 0);
    expect(hour[0]).toBeLessThan(day[0]);
    expect(quarter[0]).toBeLessThan(hour[0]);
    expect(run.at(-1)).toBe(Math.round((day[0] - day[1]) / 100));
    const then = (await desk.totals(SESSION, OPEN + 30 * MIN)).totals[0];
    expect(then.day[0] + then.day[1]).toBeCloseTo(total(desk.minutesOf('ACME').slice(0, 30)), 0);
  });

  it('keeps a live source\'s trades, estimates the minutes before them, and comes back after a restart', async () => {
    type Sink = { session(date: string): void; print(...args: unknown[]): void; book(symbol: string, book: unknown): void; save(): unknown; load(held: unknown): void };
    const open = () => { let sink!: Sink; const desk = new FlowDesk({ universe: [ACME], now: () => OPEN + 3 * MIN, provider: { tape: (to: Sink) => { sink = to; } } }); sink.session(SESSION); return { desk, sink }; };
    const { desk, sink } = open();
    desk.take('ACME', [{ candles: [0, 1, 2].map(i => ({ at: OPEN + i * MIN, close: 1000 + i, volume: 500 })) }], SESSION);
    sink.print('ACME', OPEN + 2 * MIN, 1002, 300, 1);
    sink.book('ACME', { at: OPEN + 2 * MIN, bids: [[1001.9, 200, 2]], asks: [[1002.1, 100, 1]] });
    const first = await desk.snapshot(ACME, SESSION);
    expect(first.kind).toBe('trades');
    expect(first.minutes.map((minute: number[]) => minute[10])).toEqual([1, 1, 0]);
    expect(first.depth).toHaveLength(1);
    const again = open();
    again.sink.load(JSON.parse(JSON.stringify(sink.save())));
    expect((await again.desk.snapshot(ACME, SESSION)).minutes).toEqual([first.minutes[2]]);
  });

  it('says so when the source has neither trades nor volume', async () => {
    const desk = new FlowDesk({ universe: [ACME], now: () => OPEN, provider: {} });
    desk.take('ACME', [{ candles: [{ at: OPEN, close: 1000 }] }], SESSION);
    expect(await desk.snapshot(ACME, SESSION)).toMatchObject({ kind: 'none', minutes: [], book: null });
  });
});

describe('Dhan\'s book', () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  const deep = (code: number, id: number, levels: Array<[number, number, number]>) => {
    const b = Buffer.alloc(12 + levels.length * 16);
    b.writeUInt16LE(b.length, 0); b[2] = code; b[3] = 2; b.writeUInt32LE(id, 4);
    levels.forEach(([price, units, orders], i) => { b.writeDoubleLE(price, 12 + i * 16); b.writeUInt32LE(units, 20 + i * 16); b.writeUInt32LE(orders, 24 + i * 16); });
    return b;
  };

  it('reads five levels a side from a full packet, leaving empty ones out', () => {
    const b = Buffer.alloc(162);
    b[0] = 8; b.writeUInt16LE(162, 1); b[3] = 2; b.writeUInt32LE(7, 4);
    for (const [i, bid, ask] of [[0, 100, 100.05], [1, 99.95, 100.1]]) {
      const at = 62 + i * 20;
      b.writeUInt32LE(500 + i, at); b.writeUInt32LE(700 + i, at + 4); b.writeUInt16LE(3, at + 8); b.writeUInt16LE(4, at + 10); b.writeFloatLE(bid, at + 12); b.writeFloatLE(ask, at + 16);
    }
    expect(parsePackets(b)[0]).toMatchObject({ bids: [[100, 500, 3], [99.95, 501, 3]], asks: [[100.05, 700, 4], [100.1, 701, 4]] });
  });

  it('reads the twenty-level packets and skips a cut one', () => {
    const packets = parseDepth(Buffer.concat([deep(41, 7, [[100, 50, 2], [0, 0, 0]]), deep(51, 7, [[100.05, 60, 1]]), deep(41, 7, [[1, 1, 1]]).subarray(0, 20)]));
    expect(packets).toEqual([{ code: 41, segment: 2, id: 7, side: 'bids', levels: [[100, 50, 2]] }, { code: 51, segment: 2, id: 7, side: 'asks', levels: [[100.05, 60, 1]] }]);
  });

  it('connects when a name is opened, gives its book, and hangs up when nobody looks', () => {
    vi.useFakeTimers();
    const sockets: Array<{ sent: string[]; closed: boolean; readyState: number; onopen(): void; onmessage(e: { data: unknown }): void }> = [];
    vi.stubGlobal('WebSocket', class {
      sent: string[] = []; closed = false; readyState = 1;
      constructor() { sockets.push(this as never); }
      send(text: string) { this.sent.push(text); }
      close() { this.closed = true; }
    });
    const books: unknown[] = [];
    const feed = createDepthFeed({ credentials: () => ({ clientId: '1', token: 't' }), onBook: (...book: unknown[]) => books.push(book) });
    expect(sockets).toHaveLength(0);
    feed.follow('NSE_FNO', 7);
    sockets[0].onopen();
    expect(JSON.parse(sockets[0].sent[0])).toEqual({ RequestCode: 23, InstrumentCount: 1, InstrumentList: [{ ExchangeSegment: 'NSE_FNO', SecurityId: '7' }] });
    feed.follow('NSE_FNO', 7);
    feed.follow('NSE_FNO', 8);
    expect(sockets[0].sent).toHaveLength(2);
    const data = Buffer.concat([deep(41, 7, [[100, 50, 2]]), deep(51, 7, [[100.05, 60, 1]])]);
    sockets[0].onmessage({ data: data.buffer.slice(data.byteOffset, data.byteOffset + data.length) });
    expect(books).toEqual([[2, 7, { bids: [[100, 50, 2]], asks: [[100.05, 60, 1]] }]]);
    vi.advanceTimersByTime(6 * MIN);
    expect(sockets[0].closed).toBe(true);
    feed.stop();
  });
});
