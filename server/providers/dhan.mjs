/**
 * Dhan (https://dhanhq.co/docs/v2/), run live against a real account.
 *
 *   MF_PROVIDER=dhan
 *   DHAN_CLIENT_ID=<your client id>
 *   DHAN_ACCESS_TOKEN=<today's access token>   (web.dhan.co → Access DhanHQ APIs; it lasts 24 hours)
 *
 * It only reads market data: no order, position or fund endpoint is called.
 *
 * Where each figure comes from, chosen so the whole market moves without
 * spending the account's limits:
 *
 *   - Futures and spot prices, open interest, volume, the order book's totals:
 *     the live WebSocket feed, every near, next and far future on one
 *     connection. While it is down, one batched quote call every few seconds.
 *   - Option open interest: batched quotes (1000 contracts a call, a call a
 *     second). Strikes near spot and heavy strikes every minute, the rest in
 *     rotation.
 *   - The previous close and previous open interest of every contract: the
 *     exchanges' own F&O bhavcopy for the session before, one download. Its
 *     contract ids are Dhan's security ids.
 *   - The tape (server/flow): each near future's traded volume as it changes,
 *     with its price and side, and five levels of its book, from the same feed.
 *     Twenty levels for the names someone has open with DHAN_DEPTH=20 (NSE).
 *   - Earlier minutes of the session: 1-minute charts, read in the background
 *     at start (near months first) and kept on disk for a restart.
 *
 * A token renewed in .env is picked up without a restart.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzip, gzipSync } from 'node:zlib';
import { previousSession } from '../../scripts/fetch-nse-archive.mjs';
import { getLatestTradingSessionDate, isMarketSessionTime, marketSessionBounds } from '../../src/lib/marketSession.ts';
import { aggressor, createDepthFeed, createDhanFeed, MODE, SEGMENT } from './dhanFeed.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const API = 'https://api.dhan.co/v2';
const MASTER = 'https://images.dhan.co/api-data/api-scrip-master-detailed.csv';
const MINUTE = 60_000;
/** Contracts in one quote call: Dhan's own ceiling. */
const BATCH = 1000;
/** Strikes either side of spot refreshed every minute; beyond them, any strike holding this share of its chain's heaviest open interest. */
const HOT_STRIKES = 12;
const HEAVY_SHARE = 0.3;
/** Calls a build spends on the remaining strikes, oldest reading first. */
const COLD_CALLS = 4;
/** Index names that differ in Dhan's instrument list. */
const INDEX_ALIAS = { SENSEX50: 'SNSX50' };

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const round2 = value => Math.round(value * 100) / 100;
const positive = value => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null);

/**
 * Calls spaced at least `gapMs` apart, in order. A refusal for rate stops the
 * line for a moment and widens the gap; answers slowly bring it back.
 */
export function createPacer(gapMs) {
  let next = 0;
  let gap = gapMs;
  return {
    get gap() { return gap; },
    async turn() {
      const now = Date.now();
      const at = Math.max(now, next);
      next = at + gap;
      if (at > now) await sleep(at - now);
    },
    answered() { gap = Math.max(gapMs, gap * 0.97); },
    backOff(ms) { gap = Math.min(gapMs * 4, gap * 1.3); next = Math.max(next, Date.now() + ms); },
  };
}

/** The rows of Dhan's instrument list that belong to `universe`, as maps by symbol. `lines` is its CSV lines. */
export function readInstruments(lines, universe, today) {
  const wanted = new Map(universe.map(u => [`${u.exch}:${u.symbol}`, u.symbol]));
  const out = { futures: {}, options: {}, spots: {}, lots: {} };
  const indexNames = new Map(universe.filter(u => u.kind === 'index').map(u => [`${u.exch}:${INDEX_ALIAS[u.symbol] ?? u.symbol}`, u.symbol]));
  let col = null;
  for (const line of lines) {
    const f = line.split(',');
    if (!col) { col = Object.fromEntries(f.map((name, i) => [name, i])); continue; }
    const type = f[col.INSTRUMENT];
    if (type === 'INDEX') {
      const symbol = indexNames.get(`${f[col.EXCH_ID]}:${f[col.UNDERLYING_SYMBOL]}`);
      if (symbol) out.spots[symbol] = ['IDX_I', Number(f[col.SECURITY_ID])];
      continue;
    }
    if (type !== 'FUTIDX' && type !== 'FUTSTK' && type !== 'OPTIDX' && type !== 'OPTSTK') continue;
    const symbol = wanted.get(`${f[col.EXCH_ID]}:${f[col.UNDERLYING_SYMBOL]}`);
    const expiry = f[col.SM_EXPIRY_DATE];
    if (!symbol || !(expiry >= today)) continue;
    const id = Number(f[col.SECURITY_ID]);
    const segment = `${f[col.EXCH_ID]}_FNO`;
    if (type === 'FUTIDX' || type === 'FUTSTK') {
      (out.futures[symbol] ??= []).push({ id, segment, type, expiry, lot: Number(f[col.LOT_SIZE]) });
      if (type === 'FUTSTK') out.spots[symbol] = ['NSE_EQ', Number(f[col.UNDERLYING_SECURITY_ID])];
    } else {
      const strike = Number(f[col.STRIKE_PRICE]);
      const side = f[col.OPTION_TYPE];
      if (strike > 0 && (side === 'CE' || side === 'PE')) ((out.options[symbol] ??= {})[expiry] ??= []).push([id, strike, side === 'CE' ? 0 : 1]);
    }
  }
  for (const [symbol, months] of Object.entries(out.futures)) {
    months.sort((a, b) => a.expiry.localeCompare(b.expiry));
    months.length = Math.min(3, months.length);
    out.lots[symbol] = months[0].lot;
  }
  return out;
}

/** A 1-minute chart answer (parallel arrays, epoch seconds) → candles inside the session, ascending. */
export function candlesFromChart(body, open, close) {
  const { timestamp = [], close: closes = [], open: opens = [], high = [], low = [], volume = [], open_interest: oi = [] } = body ?? {};
  const out = [];
  for (let i = 0; i < timestamp.length; i++) {
    const at = Math.floor((timestamp[i] * 1000) / MINUTE) * MINUTE;
    if (at < open || at >= close || !(closes[i] > 0) || (out.length && at <= out[out.length - 1].at)) continue;
    out.push({ at, open: round2(opens[i]), high: round2(high[i]), low: round2(low[i]), close: round2(closes[i]), volume: volume[i] ?? 0, oi: oi[i] ?? 0 });
  }
  // A minute with no open interest printed keeps the last one: nought would read as every position closed.
  let held = out.find(candle => candle.oi > 0)?.oi ?? 0;
  for (const candle of out) { if (candle.oi > 0) held = candle.oi; else candle.oi = held; }
  return out;
}

const WRAP = 2 ** 32;
/**
 * Dhan counts open interest in 32 bits, and IDEA's passes 4.29 billion
 * shares: the count starts again from nought. `near` is the last figure known
 * to be right (the exchange's own previous close, or the reading before), and
 * the whole turns that bring the count nearest to it are put back.
 */
export const unwrapOi = (oi, near) => (oi > 0 && near > WRAP / 2 ? oi + Math.max(0, Math.round((near - oi) / WRAP)) * WRAP : oi);

/**
 * A split or bonus restates every contract overnight: BOSCHLTD's 1:20 turned
 * the 53,500 strike into 2,675 under the same contract number. The previous
 * session's file is from before, so it is restated by the same factor: old
 * strike over new. 1 when nothing changed.
 */
export function restatedBy(rows, strikes) {
  const seen = [];
  for (const row of rows) { const now = strikes.get(Number(row.id)); if (row.strike > 0 && now > 0) seen.push(row.strike / now); }
  if (!seen.length) return 1;
  seen.sort((a, b) => a - b);
  const factor = seen[seen.length >> 1];
  return Math.abs(factor - 1) < 0.005 ? 1 : factor;
}

/** History laid under what the feed has gathered: history wins for finished minutes, the live minute and the tick counts are kept. */
export function mergeCandles(live, history, liveMinute) {
  const byMinute = new Map(live.map(candle => [candle.at, candle]));
  for (const candle of history) {
    if (candle.at >= liveMinute && byMinute.has(candle.at)) continue;
    const held = byMinute.get(candle.at);
    byMinute.set(candle.at, held?.buy != null ? { ...candle, buy: held.buy, sell: held.sell } : candle);
  }
  return [...byMinute.values()].sort((a, b) => a.at - b.at);
}

export function createDhanProvider(universe) {
  const dataDir = path.join(path.resolve(ROOT, process.env.MF_DATA_DIR || 'server/data'), 'dhan');
  const log = (...args) => console.log(new Date().toISOString(), 'dhan:', ...args);
  const started = { id: process.env.DHAN_CLIENT_ID, token: process.env.DHAN_ACCESS_TOKEN };
  /** The credentials as they stand now: .env again first (the token changes daily), else the environment. */
  const credentials = () => {
    let file = {};
    try { file = parseEnv(fs.readFileSync(path.join(ROOT, '.env'), 'utf8')); } catch { /* no .env */ }
    return { clientId: file.DHAN_CLIENT_ID || started.id || '', token: file.DHAN_ACCESS_TOKEN || started.token || '' };
  };

  let refusals = 0;
  const quoteLine = createPacer(1100);
  const chartLine = createPacer(240);
  const health = { state: 'starting', message: null, backfill: null };
  const refusal = 'Dhan refused the access token. Tokens last 24 hours: put today\'s in .env (DHAN_ACCESS_TOKEN); it is picked up without a restart.';

  async function call(pathname, body, line) {
    for (let attempt = 1; ; attempt++) {
      await line.turn();
      const { clientId, token } = credentials();
      let response;
      try {
        response = await fetch(`${API}/${pathname}`, {
          method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(20_000),
          headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'access-token': token, 'client-id': clientId },
        });
        if (response.ok) { line.answered(); return await response.json(); }
      } catch (error) {
        if (attempt >= 3) throw new Error(`${pathname}: ${error?.name === 'TimeoutError' ? 'timed out' : error?.message || error}`, { cause: error });
        await sleep(500 * attempt);
        continue;
      }
      const text = (await response.text().catch(() => '')).slice(0, 200);
      if (response.status === 401 || response.status === 403) { health.state = 'refused'; health.message = refusal; throw new Error(`${pathname}: ${refusal}`); }
      if (response.status === 429) { refusals++; line.backOff(1500 * attempt); }
      if (attempt >= 4 || (response.status < 500 && response.status !== 429)) throw new Error(`${pathname}: HTTP ${response.status} ${text}`);
    }
  }

  // ── What is held ──────────────────────────────────────────────────────────

  let book = null; // instruments: { futures, options, spots, lots }
  let session = '';
  let bounds = { open: 0, close: 0 };
  /** Contract id → { prevClose, prevOi } from the session before. */
  let before = new Map();
  let prevSpot = new Map();
  /** `segment:id` → the latest reading. */
  const quotes = new Map();
  /** Future id → { candles, read, buy, sell, side, symbol, month }. */
  const minutes = new Map();
  const futureById = new Map();
  /** Near future's `segment:id` → its symbol: the contracts whose trades and book go to the tape. */
  const nearById = new Map();
  /** Where trades and books go (server/flow/desk.mjs). */
  let sink = null;
  let depthFeed = null;
  /** When anything was last heard, and the end of the last silence: volume that piled up over one is not a trade. */
  let heardAt = 0;
  let silentUntil = 0;
  /** `segment:id` → when its twenty levels last came: the feed's own five wait while they do. */
  const deepAt = new Map();
  /** Option `segment:id` → epoch ms last refreshed. */
  const readAt = new Map();
  let feed = null;
  let feedLive = false;
  let feedStarted = 0;

  const keyOf = (segment, id) => `${segment}:${id}`;
  const SEGMENT_NAME = Object.fromEntries(Object.entries(SEGMENT).map(([name, n]) => [n, name]));
  const monthsOf = symbol => book?.futures[symbol] ?? [];
  const quoteOf = future => quotes.get(keyOf(future.segment, future.id));
  const spotOf = symbol => {
    const at = book?.spots[symbol];
    const quote = at && quotes.get(keyOf(at[0], at[1]));
    // An index the feed does not carry stands on its near future.
    return positive(quote?.ltp) ?? positive(monthsOf(symbol)[0] && quoteOf(monthsOf(symbol)[0])?.ltp);
  };

  // ── Instruments and the session before ────────────────────────────────────

  async function loadInstruments(today) {
    const file = path.join(dataDir, `instruments-${today}.json.gz`);
    try { book = JSON.parse(gunzipSync(fs.readFileSync(file)).toString('utf8')); if (book.count === universe.length) return; } catch { /* not cached yet */ }
    log('downloading the instrument list…');
    const response = await fetch(MASTER, { signal: AbortSignal.timeout(120_000) });
    if (!response.ok) throw new Error(`Dhan's instrument list: HTTP ${response.status}`);
    const lines = (await response.text()).split(/\r?\n/);
    book = { count: universe.length, ...readInstruments(lines, universe, today) };
    fs.mkdirSync(dataDir, { recursive: true });
    for (const old of fs.readdirSync(dataDir)) if (/^instruments-/.test(old)) fs.rmSync(path.join(dataDir, old));
    fs.writeFileSync(file, gzipSync(JSON.stringify(book)));
  }

  async function loadBefore(date) {
    before = new Map();
    prevSpot = new Map();
    try {
      const { date: from, rows } = await previousSession(date);
      const strikes = new Map(Object.values(book.options).flatMap(byExpiry => Object.values(byExpiry).flat().map(([id, strike]) => [id, strike])));
      for (const [exch, list] of Object.entries(rows)) {
        const bySymbol = new Map();
        for (const row of list) { const held = bySymbol.get(row.symbol); if (held) held.push(row); else bySymbol.set(row.symbol, [row]); }
        for (const [symbol, contracts] of bySymbol) {
          const factor = restatedBy(contracts, strikes);
          if (factor !== 1) log(`${symbol}: contracts restated by ${Number(factor.toFixed(4))} (a split or bonus); the previous session is restated to match`);
          for (const row of contracts) {
            const close = positive(row.close);
            before.set(keyOf(`${exch}_FNO`, row.id), { prevClose: close && round2(close / factor), prevOi: Math.round(row.oi * factor) });
            if (row.spot > 0) prevSpot.set(`${exch}:${symbol}`, round2(row.spot / factor));
          }
        }
      }
      log(`previous session ${from ?? 'not found'}: ${before.size} contracts`);
    } catch (error) {
      log('the previous session\'s bhavcopy could not be read; previous closes come from the quotes:', error?.message || error);
    }
  }

  // ── Readings ──────────────────────────────────────────────────────────────

  /** One new reading of a future: into its forming minute, with the volume that came with it split by who was in a hurry. */
  function roll(future, held, next, now) {
    const store = minutes.get(future.id);
    if (!store || !(next.ltp > 0) || now < bounds.open || now >= bounds.close || !isMarketSessionTime(now)) return;
    const at = Math.floor(now / MINUTE) * MINUTE;
    const traded = held?.volume > 0 && next.volume > held.volume ? next.volume - held.volume : 0;
    const side = traded ? aggressor(next.ltp, held) : held?.side ?? 0;
    next.side = side;
    let candle = store.candles.at(-1);
    if (candle && candle.at > at) return;
    if (!candle || candle.at < at) {
      candle = { at, open: next.ltp, high: next.ltp, low: next.ltp, close: next.ltp, volume: 0, oi: next.oi || candle?.oi || 0, buy: 0, sell: 0 };
      store.candles.push(candle);
    }
    candle.close = next.ltp;
    candle.high = Math.max(candle.high, next.ltp);
    candle.low = Math.min(candle.low, next.ltp);
    candle.volume += traded;
    if (next.oi > 0) candle.oi = next.oi;
    const symbol = traded && sink && held.at >= silentUntil ? nearById.get(keyOf(future.segment, future.id)) : null;
    if (symbol) sink.print(symbol, now, next.ltp, traded, side);
    if (traded && side) {
      candle.buy ??= 0; candle.sell ??= 0;
      if (side > 0) { candle.buy += traded; store.buy += traded; } else { candle.sell += traded; store.sell += traded; }
    }
  }

  function take(segment, id, { bids, asks, ...reading }, now = Date.now()) {
    const key = keyOf(segment, id);
    if (now - heardAt > 20_000) silentUntil = now;
    heardAt = now;
    if (bids && now >= bounds.open && now < bounds.close && (bids.length || asks.length) && sink && nearById.has(key) && now - (deepAt.get(key) ?? 0) > 5_000) sink.book(nearById.get(key), { at: now, bids, asks });
    const held = quotes.get(key);
    const next = { ...held, ...reading, at: now };
    if (reading.oi > 0) next.oi = unwrapOi(reading.oi, held?.oi || before.get(key)?.prevOi || 0);
    quotes.set(key, next);
    const future = futureById.get(key);
    if (future) roll(future, held, next, now);
  }

  const levelsOf = side => (side ?? []).map(level => [level.price, level.quantity, level.orders ?? 0]).filter(level => level[0] > 0 && level[1] > 0);
  const fromQuote = q => ({
    ...(q.depth ? { bids: levelsOf(q.depth.buy), asks: levelsOf(q.depth.sell) } : {}),
    ltp: q.last_price, oi: q.oi, volume: q.volume, atp: q.average_price, bidQty: q.buy_quantity, askQty: q.sell_quantity,
    bid: q.depth?.buy?.[0]?.price ?? 0, ask: q.depth?.sell?.[0]?.price ?? 0,
    topBid: q.depth?.buy?.[0]?.quantity ?? 0, topAsk: q.depth?.sell?.[0]?.quantity ?? 0,
    open: q.ohlc?.open, high: q.ohlc?.high, low: q.ohlc?.low, prevClose: q.ohlc?.close,
  });

  /** One batched quote call. `list` is [[segment, id], …], at most BATCH long. */
  async function readQuotes(list) {
    const body = {};
    for (const [segment, id] of list) (body[segment] ??= []).push(id);
    const answer = await call('marketfeed/quote', body, quoteLine);
    const now = Date.now();
    for (const [segment, rows] of Object.entries(answer.data ?? {})) {
      for (const [id, quote] of Object.entries(rows ?? {})) if (quote?.last_price != null) take(segment, Number(id), fromQuote(quote), now);
    }
    for (const [segment, id] of list) readAt.set(keyOf(segment, id), now);
    if (health.state === 'refused') { health.state = feedLive ? 'live' : 'polling'; health.message = null; }
  }

  const futuresAndSpots = () => [
    ...Object.values(book.futures).flat().map(f => [f.segment, f.id]),
    ...Object.entries(book.spots).filter(([symbol]) => book.futures[symbol]).map(([, at]) => at),
  ];
  async function readMarket() {
    const list = futuresAndSpots();
    for (let i = 0; i < list.length; i += BATCH) await readQuotes(list.slice(i, i + BATCH));
  }

  const nearestExpiry = symbol => {
    const now = Date.now();
    const list = Object.keys(book.options[symbol] ?? {}).sort();
    return list.find(e => e > session || (e === session && now < bounds.close)) ?? null;
  };

  /** The option contracts to read this minute: near the money and heavy strikes, then the stalest of the rest. */
  function optionPlan(first) {
    const hot = [];
    const cold = [];
    for (const symbol of Object.keys(book.futures)) {
      const expiry = nearestExpiry(symbol);
      const spot = spotOf(symbol);
      if (!expiry || !spot) continue;
      const segment = monthsOf(symbol)[0].segment;
      const legs = book.options[symbol][expiry];
      const strikes = [...new Set(legs.map(leg => leg[1]))].sort((a, b) => Math.abs(a - spot) - Math.abs(b - spot));
      const near = new Set(strikes.slice(0, HOT_STRIKES * 2 + 1));
      const oiOf = id => quotes.get(keyOf(segment, id))?.oi ?? before.get(keyOf(segment, id))?.prevOi ?? 0;
      const heavy = Math.max(...legs.map(leg => oiOf(leg[0]))) * HEAVY_SHARE;
      for (const [id, strike] of legs) (near.has(strike) || (heavy > 0 && oiOf(id) >= heavy) ? hot : cold).push([segment, id]);
    }
    const age = ([segment, id]) => readAt.get(keyOf(segment, id)) ?? 0;
    cold.sort((a, b) => age(a) - age(b));
    return first ? hot : [...hot, ...cold.slice(0, COLD_CALLS * BATCH)];
  }

  // ── History ───────────────────────────────────────────────────────────────

  /** A contract's candles with its open interest unwrapped, each minute from the one before. */
  function settleOi(id, candles) {
    let near = before.get(keyOf('NSE_FNO', id))?.prevOi ?? before.get(keyOf('BSE_FNO', id))?.prevOi ?? 0;
    for (const candle of candles) near = candle.oi = unwrapOi(candle.oi, near);
    return candles;
  }

  const cacheFile = () => path.join(dataDir, `candles-${session}.json.gz`);
  function saveCandles() {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      const body = JSON.stringify([...minutes].filter(([, m]) => m.read).map(([id, m]) => [id, m.candles]));
      fs.writeFileSync(`${cacheFile()}.tmp`, gzipSync(body, { level: 1 }));
      fs.renameSync(`${cacheFile()}.tmp`, cacheFile());
    } catch (error) { log('could not keep the candles:', error?.message || error); }
  }
  function loadCandles() {
    try {
      for (const [id, candles] of JSON.parse(gunzipSync(fs.readFileSync(cacheFile())).toString('utf8'))) {
        const store = minutes.get(id);
        if (!store) continue;
        store.candles = settleOi(id, candles);
        store.read = true;
        for (const candle of candles) { store.buy += candle.buy ?? 0; store.sell += candle.sell ?? 0; }
      }
    } catch { /* nothing kept for this session */ }
    try { for (const old of fs.readdirSync(dataDir)) if (/^candles-/.test(old) && !old.includes(session)) fs.rmSync(path.join(dataDir, old)); } catch { /* first run */ }
  }

  /** The tape is kept too: Dhan has no history of who traded, so a restart would lose the day's. */
  const tapeFile = () => path.join(dataDir, `tape-${session}.json.gz`);
  let savingTape = false;
  function saveTape() {
    if (!sink || savingTape) return;
    savingTape = true;
    const file = tapeFile();
    gzip(JSON.stringify(sink.save()), { level: 1 }, (error, body) => {
      const done = failure => { savingTape = false; if (failure) log('could not keep the tape:', failure.message); };
      if (error) return done(error);
      fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFile(`${file}.tmp`, body, failure => { if (failure) done(failure); else fs.rename(`${file}.tmp`, file, done); });
    });
  }
  function loadTape() {
    if (!sink) return;
    try { sink.load(JSON.parse(gunzipSync(fs.readFileSync(tapeFile())).toString('utf8'))); } catch { /* nothing kept for this session */ }
    // The latest earlier one stays: its levels are drawn on today's chart.
    try { for (const old of fs.readdirSync(dataDir).filter(name => /^tape-\d{4}-\d{2}-\d{2}\.json\.gz$/.test(name) && name < path.basename(tapeFile())).sort().slice(0, -1)) fs.rmSync(path.join(dataDir, old)); } catch { /* first run */ }
  }

  let backfilling = false;
  /** Every future's minutes so far, near months first, biggest movers first within a month. */
  async function backfill() {
    if (backfilling) return;
    backfilling = true;
    const mine = session;
    const moved = future => Math.abs((quoteOf(future)?.ltp ?? 0) / (before.get(keyOf(future.segment, future.id))?.prevClose || Infinity) - 1);
    const list = [0, 1, 2].flatMap(i => Object.entries(book.futures)
      .filter(([, months]) => months[i]).map(([symbol, months]) => ({ symbol, future: months[i] }))
      .sort((a, b) => Number(b.symbol === 'NIFTY') - Number(a.symbol === 'NIFTY') || moved(b.future) - moved(a.future)));
    let cursor = 0;
    let done = 0;
    let failed = 0;
    const worker = async () => {
      while (cursor < list.length && mine === session && health.state !== 'refused') {
        const { future } = list[cursor++];
        try {
          const body = await call('charts/intraday', {
            securityId: String(future.id), exchangeSegment: future.segment, instrument: future.type, interval: '1', oi: true,
            fromDate: `${mine} 09:15:00`, toDate: `${mine} 15:40:00`,
          }, chartLine);
          if (mine !== session) return;
          const store = minutes.get(future.id);
          store.candles = mergeCandles(store.candles, settleOi(future.id, candlesFromChart(body, bounds.open, bounds.close)), Math.floor(Date.now() / MINUTE) * MINUTE);
          store.read = true;
        } catch (error) {
          // A contract with no trade today has no chart: its open interest still counts.
          if (/no data|DH-905|HTTP 400/i.test(String(error?.message))) minutes.get(future.id).read = true;
          else if (failed++ === 0) log('history:', error?.message || error);
        }
        health.backfill = { read: ++done, total: list.length };
      }
    };
    await Promise.all(Array.from({ length: 4 }, worker));
    health.backfill = null;
    backfilling = false;
    if (mine !== session) return;
    log(`history: ${done - failed} of ${list.length} futures${refusals ? `, ${refusals} calls slowed by Dhan's rate limit` : ''}`);
    saveCandles();
  }

  // ── Live ──────────────────────────────────────────────────────────────────

  function startFeed() {
    feed?.stop();
    // DHAN_FEED=off: another program holds the account's feed connections, so the batched quotes carry the board.
    if (process.env.DHAN_FEED === 'off') { health.state = 'polling'; return; }
    const near = [];
    const rest = [];
    for (const [symbol, months] of Object.entries(book.futures)) {
      months.forEach((f, i) => (i === 0 ? near : rest).push([f.segment, f.id]));
      if (book.spots[symbol]) rest.push(book.spots[symbol]);
    }
    feedStarted = Date.now();
    feed = createDhanFeed({
      credentials,
      groups: () => [{ mode: MODE.full, instruments: near }, { mode: MODE.quote, instruments: rest }],
      onPacket: packet => {
        const segment = SEGMENT_NAME[packet.segment];
        if (!segment) return;
        const { code, segment: _s, id, ...reading } = packet;
        void code; void _s;
        // The one-off snapshot of an untraded contract says nought for its price.
        if (reading.ltp === 0) delete reading.ltp;
        take(segment, id, reading);
      },
      onState: (state, reason, retryIn) => {
        const was = feedLive;
        feedLive = state === 'live';
        if (feedLive) {
          if (health.state !== 'live') { log('live feed up'); health.state = 'live'; health.message = null; }
          // Minutes missed while it was down are read again from the charts.
          if (!was && Date.now() - feedStarted > 2 * MINUTE) void backfill();
        } else if (health.state !== 'refused') {
          if (was || reason) log(`live feed down: ${reason ?? 'connection lost'}; next try in ${retryIn}s`);
          health.state = 'polling';
          health.message = reason ? `Live feed: ${reason}.` : null;
        }
      },
    });
  }

  async function openSession(date) {
    session = date;
    bounds = marketSessionBounds(Date.parse(`${date}T12:00:00+05:30`));
    await loadInstruments(date);
    futureById.clear(); nearById.clear(); minutes.clear(); quotes.clear(); readAt.clear();
    sink?.session(date);
    for (const [symbol, months] of Object.entries(book.futures)) {
      if (months[0]) nearById.set(keyOf(months[0].segment, months[0].id), symbol);
      for (const future of months) {
        futureById.set(keyOf(future.segment, future.id), future);
        minutes.set(future.id, { candles: [], read: false, buy: 0, sell: 0 });
      }
    }
    // Lots change by contract: the page's lot counts use the live one.
    for (const u of universe) if (book.lots[u.symbol] > 0) u.lot = book.lots[u.symbol];
    await loadBefore(date);
    loadCandles();
    loadTape();
    await readMarket();
    startFeed();
    void backfill();
    const absent = universe.filter(u => !book.futures[u.symbol]).map(u => u.symbol);
    if (absent.length) log(`not in F&O today: ${absent.join(', ')}`);
  }

  let firstBuild = true;
  let earlierTapes = null;
  const provider = {
    id: 'dhan',
    label: 'Dhan',
    /** What the status line says about the connection. */
    health: () => ({ ...health }),

    async init() {
      const { clientId, token } = credentials();
      if (!clientId || !token) throw new Error('Set DHAN_CLIENT_ID and DHAN_ACCESS_TOKEN in .env.');
      await openSession(getLatestTradingSessionDate(new Date()));
      // With the feed down, one batched call for the whole market every two seconds keeps the board moving.
      let polling = false;
      setInterval(() => {
        if (feedLive || polling || health.state === 'refused' || !isMarketSessionTime(Date.now())) return;
        polling = true;
        readMarket().catch(error => log(error?.message || error)).finally(() => { polling = false; });
      }, 2_000).unref();
      // A refused token is tried again now and then, so a new one in .env is noticed.
      setInterval(() => { if (health.state === 'refused') readMarket().then(() => backfill()).catch(() => {}); }, 30_000).unref();
      setInterval(() => { if (isMarketSessionTime(Date.now())) { saveCandles(); saveTape(); } }, 2 * MINUTE).unref();
    },

    /** Trades and books go to `to` as they come. */
    tape(to) { sink = to; },

    /** A name's tape of an earlier session, when it was kept here. */
    async tapeBefore(u, date) {
      if (earlierTapes?.date !== date) {
        earlierTapes = { date, bySymbol: new Map() };
        try { for (const held of JSON.parse(gunzipSync(fs.readFileSync(path.join(dataDir, `tape-${date}.json.gz`))).toString('utf8')).tapes) earlierTapes.bySymbol.set(held.symbol, { band: held.band, minutes: held.minutes }); } catch { /* not kept */ }
      }
      return earlierTapes.bySymbol.get(u.symbol) ?? null;
    },

    /** Someone has a name open: its book in twenty levels, when asked for in .env. */
    focus(u) {
      const near = monthsOf(u.symbol)[0];
      if (process.env.DHAN_DEPTH !== '20' || near?.segment !== 'NSE_FNO') return;
      depthFeed ??= createDepthFeed({
        credentials,
        onBook: (segment, id, { bids, asks }) => {
          const key = keyOf(SEGMENT_NAME[segment], id);
          const symbol = nearById.get(key);
          const now = Date.now();
          if (!symbol || !sink || now < bounds.open || now >= bounds.close) return;
          deepAt.set(key, now);
          sink.book(symbol, { at: now, bids, asks });
        },
        onState: () => log('twenty-level depth: connection closed; five levels from the live feed meanwhile'),
      });
      depthFeed.follow(near.segment, near.id);
    },

    /** Once before each market file: a new session is opened, and the options are read in batches. */
    async beforeBuild() {
      const date = getLatestTradingSessionDate(new Date());
      if (date !== session) { firstBuild = true; await openSession(date); }
      const plan = optionPlan(firstBuild);
      firstBuild = false;
      let failed = null;
      for (let i = 0; i < plan.length; i += BATCH) {
        try { await readQuotes(plan.slice(i, i + BATCH)); } catch (error) { failed = error; if (health.state === 'refused') break; }
      }
      if (failed) log('option quotes:', failed?.message || failed);
    },

    async expiries(u) {
      return Object.keys(book.options[u.symbol] ?? {}).sort();
    },

    async optionChain(u, expiry) {
      const legs = book.options[u.symbol]?.[expiry];
      const near = monthsOf(u.symbol)[0];
      const spot = spotOf(u.symbol);
      if (!legs || !near || !spot) throw new Error(`${u.symbol}: no reading yet.`);
      const rows = new Map();
      for (const [id, strike, side] of legs) {
        const key = keyOf(near.segment, id);
        const q = quotes.get(key);
        const prev = before.get(key);
        // Not read yet this session, and nothing held before: leave it out rather than say nought.
        if (!q && !(prev?.prevOi > 0)) continue;
        const row = rows.get(strike) ?? { strike };
        row[side === 0 ? 'call' : 'put'] = {
          // Untraded today: the last session's close, which a split has restated; the quote still holds the old price.
          ltp: (q?.volume > 0 ? q.ltp : prev?.prevClose ?? q?.ltp) ?? 0, prevClose: prev?.prevClose ?? positive(q?.prevClose),
          oi: q?.oi ?? prev?.prevOi ?? 0, prevOi: before.size ? prev?.prevOi ?? 0 : null,
          volume: q?.volume ?? 0, prevVolume: null, avgPrice: q?.atp ?? 0, iv: null,
          bid: q?.bid ?? 0, ask: q?.ask ?? 0, bidQty: q?.topBid ?? 0, askQty: q?.topAsk ?? 0,
          dayHigh: positive(q?.high), dayLow: positive(q?.low), lastTradeAt: null, delta: null,
        };
        rows.set(strike, row);
      }
      const at = book.spots[u.symbol];
      return {
        expiry, at: Date.now(), spot,
        prevClose: prevSpot.get(`${u.exch}:${u.symbol}`) ?? positive(at && quotes.get(keyOf(at[0], at[1]))?.prevClose),
        atm: null, strikes: [...rows.values()],
      };
    },

    /** From what is held: no call is made. Months whose history is not read yet are left out, so open interest never steps when they land. */
    async futures(u, date) {
      if (date !== session) return [];
      const months = monthsOf(u.symbol);
      return months.filter((future, i) => i === 0 || (minutes.get(future.id).read && minutes.get(months[0].id).read)).map(future => {
        const key = keyOf(future.segment, future.id);
        const prev = before.get(key);
        const store = minutes.get(future.id);
        let { candles } = store;
        // After the close, or before the first tick: the last quote stands in until the history is read.
        const q = quotes.get(key);
        if (!candles.length && q?.ltp > 0 && q.oi > 0) {
          const now = Date.now();
          candles = [{ at: Math.floor(Math.min(Math.max(now, bounds.open), bounds.close - MINUTE) / MINUTE) * MINUTE, close: q.ltp, oi: q.oi }];
        }
        return { date: future.expiry, prevClose: prev?.prevClose ?? positive(q?.prevClose), prevOi: prev ? prev.prevOi : before.size ? 0 : null, candles };
      });
    },

    /** Every underlying's latest reading, for the server's stream (LiveTick in src/lib/futuresSeries.ts). */
    live() {
      const now = Date.now();
      if (!book || now < bounds.open || now >= bounds.close) return [];
      const out = [];
      for (const [symbol, months] of Object.entries(book.futures)) {
        const q = quoteOf(months[0]);
        if (!(q?.ltp > 0)) continue;
        const nearRead = minutes.get(months[0].id).read;
        let oi = 0;
        let counted = 0;
        months.forEach((future, i) => {
          if (i > 0 && !(nearRead && minutes.get(future.id).read)) return;
          counted++;
          const held = quoteOf(future)?.oi;
          oi += held > 0 ? held : before.get(keyOf(future.segment, future.id))?.prevOi ?? 0;
        });
        const store = minutes.get(months[0].id);
        out.push([symbol, q.at, q.ltp, oi, q.volume ?? 0, spotOf(symbol) ?? 0, q.bidQty ?? 0, q.askQty ?? 0, store.buy, store.sell, q.atp ?? 0, counted]);
      }
      return out;
    },
  };
  return provider;
}
