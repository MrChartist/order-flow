/**
 * Mr. Chartist API Bridge: one local API in front of 41 Indian brokers
 * (https://github.com/MrChartist/Api-Bridge). Start the Bridge, sign in to a
 * broker there, then
 *
 *   MF_PROVIDER=bridge npm run dev
 *
 * Order Flow only reads market data from it, over HTTP; the Bridge is a
 * separate program under its own licence and none of its code is here. It
 * holds the broker login and keeps to the broker's rate limits, so option
 * chains are renewed in turn, as fast as that broker allows.
 */
import { marketSessionBounds } from '../../src/lib/marketSession.ts';

const MINUTE = 60_000;
const numberOr = (value, other) => (Number.isFinite(value) ? value : other);
/** Requests of one kind in flight at once: the Bridge shares one broker's allowance among all its tools. */
const AT_ONCE = 2;
/** Symbols in one quotes call. */
const QUOTES = 50;
/** A chain younger than this is not asked for again. */
const CHAIN_EVERY = 50_000;
/** Between two reads of a future's history the live quote carries the line on. */
const HISTORY_EVERY = 5 * MINUTE;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/** One side of a strike as the Bridge gives it → the contract's option leg. */
function legOf(leg) {
  if (!leg) return undefined;
  const oi = numberOr(leg.oi, 0);
  return {
    ltp: numberOr(leg.ltp, 0), prevClose: leg.close ?? null, oi, prevOi: Number.isFinite(leg.oiChange) ? Math.max(0, oi - leg.oiChange) : null,
    volume: numberOr(leg.volume, 0), prevVolume: null, avgPrice: numberOr(leg.ltp, 0), iv: leg.iv ?? null,
    bid: numberOr(leg.bid, 0), ask: numberOr(leg.ask, 0), bidQty: numberOr(leg.bidQty, 0), askQty: numberOr(leg.askQty, 0),
    dayHigh: null, dayLow: null, lastTradeAt: null, delta: leg.delta ?? null,
  };
}

export function chainOf(data, spotQuote) {
  return {
    expiry: data.expiry, at: Date.now(), spot: data.underlyingLtp, prevClose: spotQuote?.close ?? null, atm: data.atmStrike ?? null,
    strikes: (data.rows ?? []).map(row => ({ strike: row.strike, call: legOf(row.ce), put: legOf(row.pe) })),
  };
}

/** Bridge candles laid over the ones held; a broker without open interest in its history leaves `oi` to the live quote. */
export function joinCandles(held, candles, bounds, liveOi) {
  const byMinute = new Map(held.map(candle => [candle.at, candle]));
  for (const c of candles) {
    const at = c.time * 1000;
    if (at < bounds.open || at >= bounds.close || !(c.close > 0)) continue;
    byMinute.set(at, { at, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume ?? 0, oi: numberOr(c.oi, byMinute.get(at)?.oi ?? liveOi ?? 0) });
  }
  return [...byMinute.values()].sort((a, b) => a.at - b.at);
}

/** The running minute from a live quote, for the minutes history has not given yet. */
export function carryOn(candles, now, quote, bounds) {
  const at = Math.floor(now / MINUTE) * MINUTE;
  if (at < bounds.open || at >= bounds.close) return candles;
  const price = quote.ltp;
  const last = candles.at(-1);
  const same = last.at === at ? last : { at, open: price, high: price, low: price, volume: 0 };
  const minute = { ...same, high: Math.max(same.high ?? price, price), low: Math.min(same.low ?? price, price), close: price, oi: numberOr(quote.oi, last.oi) };
  return [...(last.at >= at ? candles.slice(0, -1) : candles), minute];
}

export function createBridgeProvider(universe, env = process.env, fetcher = globalThis.fetch) {
  void universe;
  const base = (env.MCB_URL || 'http://127.0.0.1:4300').replace(/\/+$/, '');
  const headers = { Accept: 'application/json', ...(env.MCB_API_KEY ? { Authorization: `Bearer ${env.MCB_API_KEY}` } : {}) };
  let demo = false;

  // A lane each, so a rate limit on chains or history never holds up the prices.
  const lanes = { quotes: [], optionchain: [], history: [] };
  const running = { quotes: 0, optionchain: 0, history: 0 };
  function next(lane) {
    while (running[lane] < AT_ONCE && lanes[lane].length) {
      running[lane]++;
      void lanes[lane].shift()().finally(() => { running[lane]--; next(lane); });
    }
  }
  const get = (path, query) => new Promise((resolve, reject) => {
    lanes[path].push(() => ask(path, query).then(resolve, reject));
    next(path);
  });

  // Quotes asked for in the same moment share calls.
  let asking = null;
  function quotesOf(symbols) {
    asking ??= { symbols: new Set(), answer: sleep(25).then(async () => {
      const all = [...asking.symbols];
      asking = null;
      const parts = [];
      for (let i = 0; i < all.length; i += QUOTES) parts.push(get('quotes', { symbols: all.slice(i, i + QUOTES).join(',') }));
      return new Map((await Promise.all(parts)).flat().map(quote => [quote.symbol, quote]));
    }) };
    for (const symbol of symbols) asking.symbols.add(symbol);
    return asking.answer;
  }

  async function ask(path, query) {
    const url = `${base}/v1/${path}?${new URLSearchParams(query)}`;
    for (let attempt = 1; ; attempt++) {
      let response;
      try { response = await fetcher(url, { headers, signal: AbortSignal.timeout(30_000) }); } catch (error) { throw new Error(`The API Bridge did not answer at ${base}: ${error.cause?.code ?? error.message}`); }
      const body = await response.json().catch(() => ({}));
      if (response.ok) { demo ||= Boolean(body.meta?.demo); return body.data; }
      if ((response.status === 429 || response.status === 503) && attempt < 6) { await sleep(Math.min(15_000, numberOr(body.retryAfterMs, 1000 * attempt))); continue; }
      throw new Error(`API Bridge ${path}: ${body.detail ?? body.title ?? response.status}`);
    }
  }

  const spotSymbol = u => `${u.exch}:${u.symbol}`;
  /** Underlying and expiry → the chain last read, and those being read now. */
  const chains = new Map();
  const asked = new Set();
  /** Contract → { session, candles, readAt, readTo }. */
  const held = new Map();

  /** Underlying → { futures: [{ symbol, expiry }], expiries }: the Bridge's own list, which costs the broker nothing. */
  let book = { day: '', names: new Map() };
  let reading = null;
  async function readBook(day) {
    const names = new Map();
    const of = name => { if (!names.has(name)) names.set(name, { futures: [], expiries: new Set() }); return names.get(name); };
    for (const kind of ['FUT', 'OPT']) {
      const response = await fetcher(`${base}/v1/instruments/export?kind=${kind}&format=jsonl`, { headers, signal: AbortSignal.timeout(60_000) });
      if (!response.ok) throw new Error(`API Bridge instruments: HTTP ${response.status}`);
      for (const line of (await response.text()).split('\n')) {
        if (!line) continue;
        const { symbol, exchange, underlying, expiry } = JSON.parse(line);
        if ((exchange !== 'NFO' && exchange !== 'BFO') || !(expiry >= day)) continue;
        if (kind === 'FUT') of(underlying).futures.push({ symbol, expiry }); else of(underlying).expiries.add(expiry);
      }
    }
    if (!names.size) throw new Error('The API Bridge lists no F&O contracts: connect a broker in its dashboard first.');
    book = { day, names };
  }
  async function listed(u) {
    const day = new Date(Date.now() + 330 * MINUTE).toISOString().slice(0, 10);
    if (book.day !== day) await (reading ??= readBook(day).finally(() => { reading = null; }));
    return book.names.get(u.symbol);
  }

  /** The previous session's closing open interest, from the daily candles; asked once a session. */
  const dailyOi = new Map();
  async function previousOi(symbol, session) {
    const known = dailyOi.get(symbol);
    if (known?.session === session) return known.oi;
    const from = new Date(Date.parse(session) - 10 * 86_400_000).toISOString().slice(0, 10);
    const { candles } = await get('history', { symbol, interval: '1d', from, to: session });
    const oi = candles.filter(candle => candle.date < session && candle.oi > 0).at(-1)?.oi ?? null;
    dailyOi.set(symbol, { session, oi });
    return oi;
  }

  return {
    id: 'bridge',
    get label() { return demo ? 'API Bridge demo' : 'API Bridge'; },

    async init() { await listed({ symbol: 'NIFTY' }); await get('quotes', { symbols: 'NSE:NIFTY' }); },

    /** None for a name the connected broker does not carry: it is left off the board. */
    async expiries(u) { return [...(await listed(u))?.expiries ?? []].sort(); },

    /**
     * Brokers allow few chain calls a minute, so a build never waits for them:
     * it takes the chain last read, with the price of this moment, and asks for
     * the next one behind the scenes, each name in its turn. Until its first
     * chain lands, a name stands on its spot price alone.
     */
    async optionChain(u, expiry) {
      const key = `${u.symbol}|${expiry}`;
      const known = chains.get(key);
      if (!asked.has(key) && Date.now() - (known?.at ?? 0) > CHAIN_EVERY) {
        asked.add(key);
        get('optionchain', { underlying: spotSymbol(u), expiry })
          .then(data => chains.set(key, chainOf(data, null)), () => { /* asked again at the next build */ })
          .finally(() => asked.delete(key));
      }
      const quote = (await quotesOf([spotSymbol(u)])).get(spotSymbol(u));
      return { expiry, at: Date.now(), atm: null, strikes: [], ...known, spot: quote?.ltp ?? known?.spot ?? 0, prevClose: quote?.close ?? null };
    },

    async futures(u, session) {
      const months = ((await listed(u))?.futures ?? []).filter(month => month.expiry >= session).sort((a, b) => a.expiry.localeCompare(b.expiry)).slice(0, 3);
      if (!months.length) return [];
      const bounds = marketSessionBounds(Date.parse(`${session}T12:00:00+05:30`));
      const quotes = await quotesOf(months.map(month => month.symbol));
      return Promise.all(months.map(async month => {
        const quote = quotes.get(month.symbol);
        const before = held.get(month.symbol);
        const candles = before?.session === session ? before.candles : [];
        // The whole session once, then only from the last minute read.
        const from = before?.session === session ? before.readTo : bounds.open;
        const now = Date.now();
        const to = Math.min(now, bounds.close);
        const due = to > from && (from === bounds.open || now - before.readAt > HISTORY_EVERY);
        let next = candles;
        if (due) next = joinCandles(next, (await get('history', { symbol: month.symbol, interval: '1m', from: Math.floor(from / 1000), to: Math.ceil(to / MINUTE) * 60 })).candles, bounds, quote?.oi);
        if (now < bounds.close && next.length && quote?.ltp > 0) next = carryOn(next, now, quote, bounds);
        held.set(month.symbol, { session, candles: next, readAt: due ? now : before?.readAt ?? 0, readTo: due ? Math.floor(to / MINUTE) * MINUTE : from });
        // A broker with no open interest in its history gets no day's build-up (a change of nothing), never a guessed one.
        return { date: month.expiry, prevClose: quote?.close ?? null, prevOi: await previousOi(month.symbol, session) ?? next.at(-1)?.oi ?? null, candles: next };
      }));
    },
  };
}
