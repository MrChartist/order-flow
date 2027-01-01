/**
 * Dhan's live market feed (WebSocket, binary, little endian): the packets and
 * a connection that keeps itself up. https://dhanhq.co/docs/v2/live-market-feed/
 */

export const SEGMENT = { IDX_I: 0, NSE_EQ: 1, NSE_FNO: 2, BSE_EQ: 4, BSE_FNO: 8 };
export const MODE = { ticker: 15, quote: 17, full: 21 };
const DISCONNECT = {
  805: 'too many feed connections on this account',
  806: 'the account has no data plan',
  807: 'the access token has expired',
  808: 'the client ID or token was refused',
  809: 'the access token is invalid',
};

const price = value => Math.round(value * 100) / 100;
const traded = level => level[0] > 0 && level[1] > 0;

/** Every packet in one message, as plain objects. Unknown or short packets are skipped. */
export function parsePackets(data) {
  const b = Buffer.from(data.buffer ?? data, data.byteOffset ?? 0, data.byteLength);
  const out = [];
  let at = 0;
  while (at + 8 <= b.length) {
    const code = b[at];
    const stated = b.readUInt16LE(at + 1);
    const size = stated >= 8 && at + stated <= b.length ? stated : b.length - at;
    const p = b.subarray(at, at + size);
    at += size;
    const head = { code, segment: p[3], id: p.readUInt32LE(4) };
    if (code === 2 && size >= 16) out.push({ ...head, ltp: price(p.readFloatLE(8)), tradeAt: p.readUInt32LE(12) * 1000 });
    else if ((code === 4 && size >= 50) || (code === 8 && size >= 162)) {
      const day = code === 4 ? 34 : 46;
      const packet = {
        ...head, ltp: price(p.readFloatLE(8)), tradeAt: p.readUInt32LE(14) * 1000, atp: price(p.readFloatLE(18)),
        volume: p.readUInt32LE(22), askQty: p.readUInt32LE(26), bidQty: p.readUInt32LE(30),
        open: price(p.readFloatLE(day)), high: price(p.readFloatLE(day + 8)), low: price(p.readFloatLE(day + 12)),
      };
      if (code === 8) {
        packet.oi = p.readUInt32LE(34);
        packet.bid = price(p.readFloatLE(62 + 12));
        packet.ask = price(p.readFloatLE(62 + 16));
        // Five levels a side, 20 bytes each: both quantities, both order counts, both prices.
        const levels = [0, 1, 2, 3, 4].map(i => 62 + i * 20);
        packet.bids = levels.map(l => [price(p.readFloatLE(l + 12)), p.readUInt32LE(l), p.readUInt16LE(l + 8)]).filter(traded);
        packet.asks = levels.map(l => [price(p.readFloatLE(l + 16)), p.readUInt32LE(l + 4), p.readUInt16LE(l + 10)]).filter(traded);
      }
      out.push(packet);
    } else if (code === 5 && size >= 12) out.push({ ...head, oi: p.readUInt32LE(8) });
    else if (code === 50 && size >= 10) { const reason = p.readUInt16LE(8); out.push({ ...head, reason, message: DISCONNECT[reason] ?? `reason ${reason}` }); }
  }
  return out;
}

/**
 * Which side a burst of volume traded on: at or above the ask that stood is a
 * buyer lifting, at or below the bid a seller hitting; between them the last
 * price change decides (the tick rule). 0 when nothing says.
 */
export function aggressor(ltp, before) {
  if (!before) return 0;
  if (before.ask > 0 && ltp >= before.ask) return 1;
  if (before.bid > 0 && ltp <= before.bid) return -1;
  if (ltp !== before.ltp) return ltp > before.ltp ? 1 : -1;
  return before.side ?? 0;
}

/**
 * How long to wait before the next attempt, ms. A connection that dropped is
 * tried again soon; one refused at the door waits a minute and longer each
 * time, because Dhan blocks a client that keeps knocking (HTTP 429, "too many
 * requests from this IP") and every further knock extends it.
 */
export function reconnectWait({ attempt, opened }) {
  return opened ? Math.min(60_000, 2500 * 2 ** Math.min(5, attempt - 1)) : Math.min(15 * 60_000, 60_000 * 2 ** Math.min(4, attempt - 1));
}

/**
 * Keeps one connection up and subscribed. `credentials()` is asked before
 * every attempt, so a token renewed on disk is picked up without a restart.
 */
export function createDhanFeed({ credentials, groups, onPacket, onState, url = 'wss://api-feed.dhan.co/' }) {
  let socket = null;
  let stopped = false;
  let attempt = 0;
  let lastMessage = 0;
  let watchdog = null;

  const connect = () => {
    if (stopped) return;
    const { clientId, token } = credentials();
    let refused = null;
    const query = new URLSearchParams({ version: '2', token, clientId, authType: '2' });
    socket = new WebSocket(`${url}?${query}`);
    socket.binaryType = 'arraybuffer';
    const mine = socket;
    let opened = false;
    socket.onopen = () => {
      opened = true;
      lastMessage = Date.now();
      for (const { mode, instruments } of groups()) {
        for (let i = 0; i < instruments.length; i += 100) {
          const list = instruments.slice(i, i + 100);
          mine.send(JSON.stringify({ RequestCode: mode, InstrumentCount: list.length, InstrumentList: list.map(([segment, id]) => ({ ExchangeSegment: segment, SecurityId: String(id) })) }));
        }
      }
    };
    socket.onmessage = event => {
      if (typeof event.data === 'string') return;
      lastMessage = Date.now();
      for (const packet of parsePackets(event.data)) {
        if (packet.code === 50) refused = packet.message;
        else { if (attempt || refused == null) { attempt = 0; onState('live'); } onPacket(packet); }
      }
    };
    // The error itself says nothing useful (and may quote the address, which holds the token): the close carries on from here.
    socket.onerror = () => {};
    socket.onclose = () => {
      if (stopped || mine !== socket) return;
      attempt++;
      const wait = reconnectWait({ attempt, opened }) * (0.9 + Math.random() / 5);
      onState('reconnecting', refused ?? (opened ? null : 'the connection was refused'), Math.round(wait / 1000));
      setTimeout(connect, wait).unref?.();
    };
  };
  connect();
  // A connection that went quiet without closing (a sleeping laptop, a dropped route) is replaced.
  watchdog = setInterval(() => { if (socket?.readyState === 1 && Date.now() - lastMessage > 45_000) socket.close(); }, 15_000);
  watchdog.unref?.();
  return { stop() { stopped = true; clearInterval(watchdog); socket?.close(); } };
}

// ── Twenty levels of the book ───────────────────────────────────────────────

/**
 * The packets of Dhan's 20-level depth feed (NSE only): one for the bids (41),
 * one for the asks (51), each level 16 bytes: price as a double, quantity,
 * orders. The layout is that of Dhan's own Python client (dhanhq 2.3,
 * fulldepth.py); it has not been run against a live account yet.
 */
export function parseDepth(data) {
  const b = Buffer.from(data.buffer ?? data, data.byteOffset ?? 0, data.byteLength);
  const out = [];
  let at = 0;
  while (at + 12 <= b.length) {
    const size = b.readUInt16LE(at);
    if (size < 12 || at + size > b.length) break;
    const code = b[at + 2];
    const head = { code, segment: b[at + 3], id: b.readUInt32LE(at + 4) };
    if (code === 41 || code === 51) {
      const levels = [];
      for (let l = at + 12; l + 16 <= at + size; l += 16) levels.push([price(b.readDoubleLE(l)), b.readUInt32LE(l + 8), b.readUInt32LE(l + 12)]);
      out.push({ ...head, side: code === 41 ? 'bids' : 'asks', levels: levels.filter(traded) });
    }
    at += size;
  }
  return out;
}

const DEPTH_URL = 'wss://depth-api-feed.dhan.co/twentydepth';
/** Names followed at once, and how long the connection is kept after the last one was asked for. */
const DEPTH_MOST = 10;
const DEPTH_IDLE_MS = 5 * 60_000;

/**
 * Twenty levels for the names someone has open. The connection is made when
 * the first is asked for and dropped when nobody has asked for a while, as it
 * counts against the account's few.
 */
export function createDepthFeed({ credentials, onBook, onState = () => {}, url = DEPTH_URL }) {
  const wanted = new Map(); // `segment:id` → [segment, id]
  const books = new Map();
  let socket = null;
  let askedAt = 0;
  let waitUntil = 0;
  let failures = 0;
  const ask = list => socket.send(JSON.stringify({ RequestCode: 23, InstrumentCount: list.length, InstrumentList: list.map(([segment, id]) => ({ ExchangeSegment: segment, SecurityId: String(id) })) }));

  function connect() {
    if (socket || !wanted.size || Date.now() < waitUntil) return;
    const { clientId, token } = credentials();
    const mine = new WebSocket(`${url}?${new URLSearchParams({ token, clientId, authType: '2' })}`);
    mine.binaryType = 'arraybuffer';
    socket = mine;
    mine.onopen = () => { if (mine === socket) ask([...wanted.values()]); };
    mine.onmessage = event => {
      if (typeof event.data === 'string') return;
      failures = 0;
      for (const { segment, id, side, levels } of parseDepth(event.data)) {
        const key = `${segment}:${id}`;
        const book = books.get(key) ?? { bids: [], asks: [] };
        book[side] = levels;
        books.set(key, book);
        if (book.bids.length && book.asks.length) onBook(segment, id, book);
      }
    };
    // The error may quote the address, which holds the token.
    mine.onerror = () => {};
    mine.onclose = () => {
      if (mine !== socket) return;
      socket = null;
      waitUntil = Date.now() + Math.min(15 * 60_000, 30_000 * 2 ** failures++);
      onState('closed');
    };
  }

  const timer = setInterval(() => {
    if (Date.now() - askedAt > DEPTH_IDLE_MS) { wanted.clear(); books.clear(); const open = socket; socket = null; open?.close(); } else connect();
  }, 15_000);
  timer.unref?.();
  return {
    follow(segment, id) {
      const key = `${segment}:${id}`;
      askedAt = Date.now();
      const isNew = !wanted.has(key);
      wanted.delete(key);
      wanted.set(key, [segment, id]);
      while (wanted.size > DEPTH_MOST) wanted.delete(wanted.keys().next().value);
      if (!socket) connect();
      else if (isNew && socket.readyState === 1) ask([[segment, id]]);
    },
    stop() { clearInterval(timer); const open = socket; socket = null; open?.close(); },
  };
}
