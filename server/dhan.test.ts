import zlib from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error The server is plain JavaScript.
import { aggressor, createDhanFeed, parsePackets, reconnectWait } from './providers/dhanFeed.mjs';
// @ts-expect-error The server is plain JavaScript.
import { candlesFromChart, createPacer, mergeCandles, restatedBy, unwrapOi } from './providers/dhan.mjs';
// @ts-expect-error The server is plain JavaScript.
import { encodingFor, Payload } from './wire.mjs';

const MIN = 60_000;
const OPEN = Date.parse('2026-12-23T09:15:00+05:30');

/** A full packet (code 8) as Dhan sends it. */
function full(id: number, { ltp = 100.05, oi = 5000, bid = 100, ask = 100.1 } = {}) {
  const b = Buffer.alloc(162);
  b[0] = 8; b.writeUInt16LE(162, 1); b[3] = 2; b.writeUInt32LE(id, 4);
  b.writeFloatLE(ltp, 8); b.writeUInt32LE(1_798_012_500, 14); b.writeFloatLE(99.5, 18);
  b.writeUInt32LE(777, 22); b.writeUInt32LE(40, 26); b.writeUInt32LE(60, 30); b.writeUInt32LE(oi, 34);
  b.writeFloatLE(bid, 62 + 12); b.writeFloatLE(ask, 62 + 16);
  return b;
}

describe('the Dhan feed', () => {
  it('reads every packet in one message and skips a cut one', () => {
    const oi = Buffer.alloc(12);
    oi[0] = 5; oi.writeUInt16LE(12, 1); oi[3] = 2; oi.writeUInt32LE(9, 4); oi.writeUInt32LE(123_456, 8);
    const packets = parsePackets(Buffer.concat([full(58_875), oi, full(1).subarray(0, 40)]));
    expect(packets).toHaveLength(2);
    expect(packets[0]).toMatchObject({ code: 8, segment: 2, id: 58_875, ltp: 100.05, atp: 99.5, volume: 777, bidQty: 60, askQty: 40, oi: 5000, bid: 100, ask: 100.1, tradeAt: 1_798_012_500_000 });
    expect(packets[1]).toMatchObject({ id: 9, oi: 123_456 });
  });

  it('says why it was disconnected', () => {
    const b = Buffer.alloc(10);
    b[0] = 50; b.writeUInt16LE(10, 1); b.writeUInt16LE(807, 8);
    expect(parsePackets(b)[0]).toMatchObject({ reason: 807, message: 'the access token has expired' });
  });

  it('reads who was in a hurry from the book that stood, then from the last change', () => {
    const book = { bid: 100, ask: 100.1, ltp: 100.05, side: -1 };
    expect(aggressor(100.1, book)).toBe(1);
    expect(aggressor(100, book)).toBe(-1);
    expect(aggressor(100.06, book)).toBe(1);
    expect(aggressor(100.05, book)).toBe(-1);
    expect(aggressor(100, undefined)).toBe(0);
  });

  it('waits a minute or more after a refusal, seconds after a drop', () => {
    expect(reconnectWait({ attempt: 1, opened: true })).toBeLessThan(5000);
    expect(reconnectWait({ attempt: 1, opened: false })).toBeGreaterThanOrEqual(60_000);
    expect(reconnectWait({ attempt: 50, opened: false })).toBe(15 * 60_000);
  });
});

describe('the Dhan provider', () => {
  it('unwraps open interest past 32 bits, and leaves everything smaller alone', () => {
    // IDEA, 23 Dec 2026: 5.10 billion shares the evening before, 0.58 billion on the wire.
    expect(unwrapOi(580_556_879, 5_102_385_825)).toBe(4_875_524_175);
    expect(unwrapOi(4_875_524_175, 5_102_385_825)).toBe(4_875_524_175);
    expect(unwrapOi(2_154_025_375, 1_636_607_000)).toBe(2_154_025_375);
    expect(unwrapOi(500, 0)).toBe(500);
    // Falling back under the line is a fall, not a turn.
    expect(unwrapOi(4_290_000_000, 4_300_000_000)).toBe(4_290_000_000);
  });

  it('finds a split from the strikes of the same contracts', () => {
    // BOSCHLTD, 1:20 on 23 Dec 2026.
    const rows = [{ id: '92209', strike: 53_500 }, { id: '77922', strike: 44_000 }, { id: '58927', strike: 0 }];
    expect(restatedBy(rows, new Map([[92_209, 2675], [77_922, 2200]]))).toBe(20);
    expect(restatedBy(rows, new Map([[92_209, 53_500], [77_922, 44_000]]))).toBe(1);
    expect(restatedBy(rows, new Map())).toBe(1);
  });

  it('keeps chart candles inside the session and carries open interest over a silent minute', () => {
    const at = [-1, 0, 1, 2, 375].map(i => (OPEN + i * MIN) / 1000);
    const five = (value: number) => at.map(() => value);
    const candles = candlesFromChart({ timestamp: at, open: five(1), high: five(3), low: five(1), close: five(2), volume: five(10), open_interest: [9, 100, 0, 120, 9] }, OPEN, OPEN + 375 * MIN);
    expect(candles.map((c: { oi: number }) => c.oi)).toEqual([100, 100, 120]);
  });

  it('lays history under the live minute and keeps the trades already sorted', () => {
    const live = [{ at: OPEN, close: 1, buy: 5, sell: 3 }, { at: OPEN + MIN, close: 9, buy: 1, sell: 0 }];
    const merged = mergeCandles(live, [{ at: OPEN, close: 2, volume: 50 }, { at: OPEN + MIN, close: 3 }], OPEN + MIN);
    expect(merged[0]).toEqual({ at: OPEN, close: 2, volume: 50, buy: 5, sell: 3 });
    expect(merged[1].close).toBe(9);
  });
});

describe('the wire', () => {
  it('takes brotli, then gzip, then nothing', () => {
    const asked = (value?: string) => encodingFor({ headers: { 'accept-encoding': value } });
    expect([asked('gzip, br'), asked('gzip'), asked()]).toEqual(['br', 'gzip', null]);
  });

  it('compresses once and gives back what went in', async () => {
    const payload = new Payload(JSON.stringify({ a: 'x'.repeat(5000) }));
    expect(payload.body('br')).toBe(payload.body('br'));
    const [br, gz] = await Promise.all([payload.body('br'), payload.body('gzip')]);
    expect(zlib.brotliDecompressSync(br).toString()).toBe(payload.text);
    expect(zlib.gunzipSync(gz).toString()).toBe(payload.text);
    expect(new Payload(payload.text).etag).toBe(payload.etag);
  });
});


describe('a dropped feed', () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('says so, connects again, subscribes again and is live from the first packet', () => {
    vi.useFakeTimers();
    const sockets: Array<{ sent: string[]; readyState: number; onopen(): void; onmessage(e: { data: unknown }): void; onclose(): void }> = [];
    vi.stubGlobal('WebSocket', class {
      sent: string[] = [];
      readyState = 1;
      constructor() { sockets.push(this as never); }
      send(text: string) { this.sent.push(text); }
      close() { (this as unknown as { onclose(): void }).onclose(); }
    });
    const states: string[] = [];
    const feed = createDhanFeed({
      credentials: () => ({ clientId: '1', token: 't' }), groups: () => [{ mode: 21, instruments: [['NSE_FNO', 7]] }],
      onPacket: () => {}, onState: (state: string) => { if (states.at(-1) !== state) states.push(state); },
    });
    const packet = full(7);
    const data = packet.buffer.slice(packet.byteOffset, packet.byteOffset + packet.length);
    sockets[0].onopen(); sockets[0].onmessage({ data });
    sockets[0].onclose();
    expect(states).toEqual(['live', 'reconnecting']);
    vi.advanceTimersByTime(5_000);
    expect(sockets).toHaveLength(2);
    sockets[1].onopen(); sockets[1].onmessage({ data });
    expect(sockets[1].sent).toEqual(sockets[0].sent);
    expect(states).toEqual(['live', 'reconnecting', 'live']);
    feed.stop();
  });
});

describe('the pace of calls', () => {
  it('slows at a refusal, and is back to normal within a few minutes of answers', () => {
    const line = createPacer(1000);
    for (let i = 0; i < 9; i++) line.backOff(0);
    expect(line.gap).toBe(4000);
    for (let i = 0; i < 50; i++) line.answered();
    expect(line.gap).toBe(1000);
  });
});
