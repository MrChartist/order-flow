/**
 * Order Flow's server: the page's only data source, and its host.
 *
 *   GET /api/status                  which provider, its clock, what the last build did
 *   GET /api/market                  the market file: every underlying's nearest-expiry chain
 *   GET /api/market/<date>/<HHMM>    an earlier minute of today (the 15m / 1h windows)
 *   GET /api/futures?since=<version>  every underlying's futures in one answer; later, only what changed
 *   GET /api/futures/<SYMBOL>?session=YYYY-MM-DD   its futures months and 1-minute candles
 *   GET /api/stream                  server-sent events: live ticks, and word of each new market or futures file
 *   GET /api/flow?until=<ms>         every underlying's buys and sells, in totals
 *   GET /api/flow/<SYMBOL>           its tape: volume by price each minute, the book and its history, the largest trades
 *   GET /api/flow/<SYMBOL>/stream    the same, then each trade and the book as they change
 *   GET /api/flow/<SYMBOL>/trades    every trade of the session one by one, packed
 *   GET /api/flow/<SYMBOL>/before    where the session before this one traded
 *   GET /api/flow/scan?until=<ms>    order-flow moments across every name, newest first
 *   GET /*                           the built page from dist/ (npm run build)
 *
 * Where the numbers come from is a provider (server/providers): the built-in
 * demo market by default, or a broker adapter chosen with MF_PROVIDER. The
 * collector asks the provider for each underlying's expiries once a session
 * and its nearest live chain each minute, eight at a time, and writes the
 * market file. Futures are read on demand and kept briefly. Session rules
 * (holidays, the close, settled expiries) come from the page's own
 * src/lib/marketSession.ts, so the server and the page never disagree.
 *
 *   PORT=8787  HOST=127.0.0.1  MF_PROVIDER=demo  MF_DATA_DIR=server/data
 *
 * Security. It listens on this machine only (HOST=127.0.0.1) unless told
 * otherwise. MF_BASIC_AUTH=user:password puts every route behind a password.
 * Only GET and HEAD; only the routes below; the futures route reads only the
 * current session; no cross-origin reads unless MF_CORS_ORIGIN names one;
 * strict security headers on every answer; provider errors are logged here,
 * never sent to the browser.
 */
// First: it fills process.env from .env before anything below reads it.
import './env.mjs';
import crypto from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzip } from 'node:zlib';
import { FlowDesk } from './flow/desk.mjs';
import { FuturesBoard } from './futuresBoard.mjs';
import { encodeSeries, marketFile } from './marketFile.mjs';
import { createProvider } from './providers/index.mjs';
import { encodingFor, Payload, Stream } from './wire.mjs';
import { packMinute } from '../src/lib/orderFlow.ts';
import { filterLiveExpiries, getLatestTradingSessionDate, isMarketSessionTime, marketParts } from '../src/lib/marketSession.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 8787;
const HOST = process.env.HOST || '127.0.0.1';
const AUTH = process.env.MF_BASIC_AUTH || '';
const CORS_ORIGIN = process.env.MF_CORS_ORIGIN || '';
if (AUTH && !/^[^:]+:.{8,}$/.test(AUTH)) throw new Error('MF_BASIC_AUTH must be user:password, with a password of at least 8 characters.');
const DATA_DIR = path.resolve(ROOT, process.env.MF_DATA_DIR || 'server/data');
const DIST = path.join(ROOT, 'dist');
const WORKERS = 8;
/** A futures read is kept this long: the page asks again every two minutes. */
const FUTURES_KEEP_MS = 60_000;
/** How often live readings go out to the open pages. */
const TICK_MS = 500;
/** How often a name's trades and book go out to the pages that have it open. */
const TAPE_MS = 400;

const log = (...args) => console.log(new Date().toISOString(), ...args);

const universe = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/underlyings.json'), 'utf8')).underlyings
  .filter(u => u && typeof u.symbol === 'string' && u.lot > 0);
const bySymbol = new Map(universe.map(u => [u.symbol, u]));
// `--recorded` (npm run dev:recorded / start:recorded) and `--archive` (npm run dev:archive) are shortcuts for MF_PROVIDER.
const flagged = ['recorded', 'archive'].find(id => process.argv.includes(`--${id}`));
const provider = createProvider(universe, flagged);
const now = () => (provider.now ? provider.now() : Date.now());
const SCAN_DIR = path.join(DATA_DIR, provider.id);

// ── Collector ─────────────────────────────────────────────────────────────

/** Expiries are read once a session: they change only when a contract lists or expires. */
const ladderCache = { session: '', bySymbol: new Map() };
const state = { ready: false, building: false, payload: null, latest: null, lastBuild: null, lastError: null };

const hhmmOf = at => { const p = marketParts(at); return `${String(Math.floor(p.minuteOfDay / 60)).padStart(2, '0')}${String(p.minuteOfDay % 60).padStart(2, '0')}`; };

/** Today's stored minutes, ascending, as [HHMM, epoch ms]: an index beside them, not a read of every file. */
function readMinutes(date) {
  try { return JSON.parse(fs.readFileSync(path.join(SCAN_DIR, date, 'index.json'), 'utf8')); } catch { return []; }
}
function storeMinute(date, at, json) {
  const dir = path.join(SCAN_DIR, date);
  fs.mkdirSync(dir, { recursive: true });
  const hhmm = hhmmOf(at);
  // Compressed, and off the main thread: a session of them runs to gigabytes as plain text.
  gzip(json, { level: 5 }, (error, body) => { if (!error) fs.writeFile(path.join(dir, `${hhmm}.json.gz`), body, () => {}); });
  const minutes = readMinutes(date).filter(entry => entry[0] !== hhmm);
  minutes.push([hhmm, at]);
  minutes.sort((a, b) => a[1] - b[1]);
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(minutes));
  return minutes;
}

async function build({ quick = false } = {}) {
  if (state.building) return;
  state.building = true;
  const started = Date.now();
  // A provider that reads the market in batches does it here; the first file goes out before that, from what it already holds.
  if (!quick) {
    try { await provider.beforeBuild?.(); } catch (error) { log('batched read failed:', error?.message || error); }
  }
  const clock = now();
  const session = getLatestTradingSessionDate(new Date(clock));
  if (ladderCache.session !== session) { ladderCache.session = session; ladderCache.bySymbol.clear(); }
  const series = [];
  const ladders = {};
  const failed = [];
  let firstError = null;
  let cursor = 0;
  const worker = async () => {
    while (cursor < universe.length) {
      const u = universe[cursor++];
      try {
        let ladder = ladderCache.bySymbol.get(u.symbol);
        if (!ladder) {
          ladder = await provider.expiries(u);
          if (ladder.length) ladderCache.bySymbol.set(u.symbol, ladder);
        }
        const live = filterLiveExpiries(ladder, clock);
        ladders[u.symbol] = live;
        if (!live[0]) continue;
        const chain = await provider.optionChain(u, live[0]);
        const encoded = encodeSeries(u, { ...chain, expiry: chain.expiry || live[0] }, now());
        if (encoded) series.push(encoded); else failed.push(u.symbol);
      } catch (error) {
        failed.push(u.symbol);
        firstError ??= String(error?.message || error);
      }
    }
  };
  try {
    await Promise.all(Array.from({ length: WORKERS }, worker));
    if (!series.length) throw new Error(firstError ? `No underlying answered: ${firstError}` : 'No underlying answered.');
    const at = now();
    const sorted = series.sort((a, b) => a.s.localeCompare(b.s));
    // Only a reading taken in session is a minute the windows can measure from.
    const minutes = isMarketSessionTime(at)
      ? storeMinute(session, at, JSON.stringify(marketFile({ at, date: session, series: sorted, minutes: [], ladders })))
      : readMinutes(session);
    const file = marketFile({ at, date: session, series: sorted, minutes, ladders });
    state.latest = file;
    state.payload = new Payload(JSON.stringify(file));
    fs.mkdirSync(SCAN_DIR, { recursive: true });
    fs.writeFileSync(path.join(SCAN_DIR, 'latest.json'), state.payload.text);
    pruneOldDays(session);
    state.lastBuild = { at, ms: Date.now() - started, series: series.length, failed: failed.length, failedSymbols: failed.slice(0, 20), firstError };
    state.lastError = null;
    log(`market file: ${series.length} series, ${failed.length} failed, ${Date.now() - started} ms${firstError ? ` (first error: ${firstError})` : ''}`);
  } catch (error) {
    // The detail (which may quote the provider's own error) stays in this log; the page gets a plain line.
    log('market file failed:', String(error?.message || error));
    state.lastError = { at: Date.now(), message: 'The data provider did not answer. The server log has the detail.' };
  } finally {
    state.building = false;
  }
  stream.send('market', { at: state.latest?.t ?? null });
}

/** Earlier sessions' minutes are never read again: keep today only. */
function pruneOldDays(today) {
  if (!fs.existsSync(SCAN_DIR)) return;
  for (const entry of fs.readdirSync(SCAN_DIR)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(entry) && entry < today) fs.rmSync(path.join(SCAN_DIR, entry), { recursive: true, force: true });
  }
}

/** Live (in session, or a provider that is always live): every minute, a few seconds past the boundary. Otherwise hourly. */
function schedule() {
  const live = provider.alwaysLive || isMarketSessionTime(Date.now());
  const wait = live ? 60_000 - (Date.now() % 60_000) + 3_000 : 60 * 60_000;
  setTimeout(async () => { await build(); void sweepFutures(); schedule(); }, wait);
}

// ── Futures, on demand ──────────────────────────────────────────────────────

const futuresCache = new Map();
async function futuresFor(symbol, session) {
  const key = `${symbol}|${session}`;
  const held = futuresCache.get(key);
  const live = provider.alwaysLive || isMarketSessionTime(Date.now());
  if (held && (!live || Date.now() - held.at < FUTURES_KEEP_MS)) return held.value;
  const value = provider.futures(bySymbol.get(symbol), session).then(months => ({ symbol, session, months }));
  futuresCache.set(key, { at: Date.now(), value });
  value.catch(() => futuresCache.delete(key));
  if (futuresCache.size > 4000) futuresCache.delete(futuresCache.keys().next().value);
  return value;
}

// ── Every future at once, and the stream ────────────────────────────────────

const stream = new Stream();
const desk = new FlowDesk({ universe, provider, now });
const board = new FuturesBoard({ universe, provider, workers: WORKERS, onRead: (symbol, months, session) => desk.take(symbol, months, session) });
const boardPayloads = new Map();
const currentSession = () => getLatestTradingSessionDate(new Date(now()));
let boardAskedAt = 0;
let sweptAt = 0;

/**
 * Reads every future again. A provider that answers from its own live feed
 * costs nothing; one that calls out is only swept while someone is looking,
 * and at most every minute (two for a broker outside a replay).
 */
async function sweepFutures(force = false) {
  const looking = stream.size > 0 || Date.now() - boardAskedAt < 3 * 60_000;
  const every = provider.live || provider.alwaysLive ? 50_000 : 110_000;
  if (!state.ready || (!force && (!looking || Date.now() - sweptAt < every))) return;
  sweptAt = Date.now();
  await board.sweep(currentSession(), () => stream.send('futures', { version: board.version }));
  boardPayloads.clear();
  stream.send('futures', { version: board.version });
}

const statusOf = () => ({
  provider: { id: provider.id, label: provider.label, alwaysLive: Boolean(provider.alwaysLive), streams: Boolean(provider.live) },
  ready: state.ready, clock: now(), session: currentSession(),
  market: state.latest ? { at: state.latest.t, date: state.latest.date, series: state.latest.series.length } : null,
  lastBuild: state.lastBuild && { at: state.lastBuild.at, series: state.lastBuild.series, failed: state.lastBuild.failed },
  lastError: state.lastError && { at: state.lastError.at, message: state.lastError.message }, universe: universe.length,
  feed: provider.health?.() ?? null,
});

/** Live readings go out as they move, only the names that did; word of the connection when it changes. */
function startTicks() {
  const sent = new Map();
  let said = '';
  let backfilled = 0;
  setInterval(() => {
    const feed = provider.health?.() ?? null;
    const word = JSON.stringify(feed);
    if (word !== said) {
      said = word;
      stream.send('feed', feed);
      // Earlier minutes are landing: put them on the board every few seconds, and once more when they are all in.
      const reading = feed?.backfill?.read ?? 0;
      if ((!reading && backfilled) || Date.now() - sweptAt > 6_000) void sweepFutures(true);
      backfilled = reading;
    }
    if (!stream.size) { sent.clear(); return; }
    const moved = [];
    for (const row of provider.live()) {
      const mark = `${row[2]}|${row[3]}|${row[5]}|${row[4]}`;
      if (sent.get(row[0]) === mark) continue;
      sent.set(row[0], mark);
      moved.push(row);
    }
    if (moved.length) stream.send('ticks', moved);
  }, TICK_MS).unref();
}

// ── The tape of one name, to the pages that have it open ────────────────────

const tapes = new Stream({ most: 60 });
/** symbol → { seq, minute, session, clients } of what its pages have been sent. */
const watched = new Map();

/** A page opens a name: it gets the whole tape, then shares what follows with the others on it. */
async function openTape(req, res, u) {
  const first = await desk.snapshot(u, currentSession());
  // Gone while the tape was being made: its `close` has passed, so nothing would ever take it off the list.
  if (res.destroyed) return true;
  const client = tapes.open(req, res, SECURITY_HEADERS);
  if (!client) return false;
  provider.focus?.(u);
  const held = watched.get(u.symbol) ?? { u, seq: first.seq, last: first.at, session: first.session, clients: new Set() };
  watched.set(u.symbol, held);
  held.clients.add(client);
  res.on('close', () => { held.clients.delete(client); if (!held.clients.size && watched.get(u.symbol) === held) watched.delete(u.symbol); });
  tapes.send('tape', first, client);
  return true;
}

async function sendTape(held) {
  const { u } = held;
  const session = currentSession();
  const at = now();
  provider.focus?.(u);
  const tape = await desk.ready(u, session);
  // A new session, or a replay that started over: the page starts over too.
  if (session !== held.session || at < held.last - 5_000 || (tape && tape.seq < held.seq)) {
    const first = await desk.snapshot(u, session);
    Object.assign(held, { seq: first.seq, last: at, session });
    for (const client of held.clients) tapes.send('tape', first, client);
    return;
  }
  const minute = Math.floor(at / 60_000);
  const turned = minute !== Math.floor(held.last / 60_000);
  const update = { at, from: held.seq, prints: tape?.after(held.seq) ?? [], book: tape?.book ?? null };
  held.last = at;
  held.seq = tape?.seq ?? held.seq;
  // Estimated minutes come with the candles, not as trades.
  if (turned && desk.style !== 'modelled') update.minutes = desk.minutesOf(u.symbol).filter(item => item.est).slice(-5).map(packMinute);
  for (const client of held.clients) tapes.send('trades', update, client);
}

let sendingTapes = false;
setInterval(() => {
  if (sendingTapes || !watched.size || !state.ready) return;
  sendingTapes = true;
  Promise.allSettled([...watched.values()].map(sendTape)).finally(() => { sendingTapes = false; });
}, TAPE_MS).unref();

// ── HTTP ──────────────────────────────────────────────────────────────────

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

/** On every answer. The page loads nothing from elsewhere, so the policy allows only this origin. */
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': CORS_ORIGIN ? 'cross-origin' : 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  ...(CORS_ORIGIN ? { 'Access-Control-Allow-Origin': CORS_ORIGIN, Vary: 'Origin' } : {}),
};

function send(res, status, body, type = 'application/json', extra = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, 'Content-Type': type, 'Cache-Control': 'no-store', ...extra });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

/** A kept answer: compressed once for everyone, and not sent again to a page that already has it. */
async function sendPayload(req, res, payload) {
  const headers = { ...SECURITY_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache', ETag: payload.etag, Vary: CORS_ORIGIN ? 'Origin, Accept-Encoding' : 'Accept-Encoding' };
  if (req.headers['if-none-match'] === payload.etag) { res.writeHead(304, headers); return res.end(); }
  const encoding = encodingFor(req);
  const body = await payload.body(encoding);
  res.writeHead(200, { ...headers, ...(encoding ? { 'Content-Encoding': encoding } : {}), 'Content-Length': body.length });
  res.end(req.method === 'HEAD' ? undefined : body);
}

function serveFile(req, res, file, cache = 'no-cache') {
  // `npm run build` leaves a .br and a .gz beside each text file.
  const encoding = encodingFor(req);
  const packed = encoding && `${file}.${encoding === 'br' ? 'br' : 'gz'}`;
  const ready = packed && fs.existsSync(packed);
  res.writeHead(200, {
    ...SECURITY_HEADERS, 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': cache,
    ...(ready ? { 'Content-Encoding': encoding, Vary: 'Accept-Encoding' } : {}),
  });
  if (req.method === 'HEAD') return res.end();
  const body = fs.createReadStream(ready ? packed : file);
  body.on('error', () => res.destroy());
  body.pipe(res);
}

/** Basic auth, compared in constant time; on when MF_BASIC_AUTH is set. */
const authDigest = AUTH ? crypto.createHash('sha256').update(AUTH).digest() : null;
function authorised(req) {
  if (!authDigest) return true;
  const header = req.headers.authorization ?? '';
  if (!header.startsWith('Basic ')) return false;
  const given = crypto.createHash('sha256').update(Buffer.from(header.slice(6), 'base64').toString('utf8')).digest();
  return crypto.timingSafeEqual(given, authDigest);
}

/** A path under `base`, or null when it would leave it. */
function inside(base, rel) {
  const full = path.normalize(path.join(base, rel));
  return full.startsWith(base + path.sep) || full === base ? full : null;
}

const server = http.createServer((req, res) => {
  // A bad request never takes the server down: anything thrown is answered, and logged here.
  handle(req, res).catch(error => {
    log('request failed:', req.method, String(req.url).slice(0, 200), error?.message || error);
    if (!res.headersSent) send(res, 500, { error: 'Something went wrong.' });
    else res.destroy();
  });
});
// Slow or idle clients are cut off rather than held open.
server.headersTimeout = 15_000;
server.requestTimeout = 30_000;
server.keepAliveTimeout = 5_000;

async function handle(req, res) {
  if (!authorised(req)) return send(res, 401, { error: 'Sign in.' }, 'application/json', { 'WWW-Authenticate': 'Basic realm="Order Flow", charset="UTF-8"' });
  if (req.method === 'OPTIONS' && CORS_ORIGIN) return send(res, 204, '', 'text/plain', { 'Access-Control-Allow-Methods': 'GET, HEAD', 'Access-Control-Max-Age': '600' });
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Use GET.' }, 'application/json', { Allow: 'GET, HEAD' });
  let url;
  let p;
  try {
    url = new URL(req.url, 'http://localhost');
    p = decodeURIComponent(url.pathname);
  } catch {
    return send(res, 400, { error: 'Bad request.' });
  }
  if (p.includes('\0')) return send(res, 400, { error: 'Bad request.' });

  if (p === '/api/status') {
    return send(res, 200, statusOf());
  }

  if (p === '/api/market') {
    if (!state.payload) return send(res, 503, { error: state.lastError?.message ?? 'The first market file is still being built.' }, 'application/json', { 'Retry-After': '5' });
    return sendPayload(req, res, state.payload);
  }
  if (p === '/api/stream') {
    if (req.method === 'HEAD') return send(res, 200, '', 'text/event-stream');
    const client = stream.open(req, res, SECURITY_HEADERS);
    if (!client) return send(res, 503, { error: 'Too many pages are open.' });
    stream.send('hello', statusOf(), client);
    const rows = provider.live?.() ?? [];
    if (rows.length) stream.send('ticks', rows, client);
    void sweepFutures();
    return undefined;
  }
  if (p === '/api/futures') {
    if (!state.ready) return send(res, 503, { error: state.lastError?.message ?? 'The data provider is still starting.' }, 'application/json', { 'Retry-After': '2' });
    boardAskedAt = Date.now();
    const asked = Number(url.searchParams.get('since'));
    const since = Number.isSafeInteger(asked) && asked > 0 && asked <= board.version ? asked : 0;
    if (!board.version || board.session !== currentSession()) {
      const first = sweepFutures(true);
      // A feed in memory answers at once; one that calls out fills in as it goes.
      await Promise.race([first, new Promise(resolve => setTimeout(resolve, 1200))]);
    }
    const key = `${board.version}|${since}|${board.held.size}`;
    let payload = boardPayloads.get(key);
    if (!payload) {
      if (boardPayloads.size > 8) boardPayloads.clear();
      payload = new Payload(JSON.stringify(board.since(since, now())));
      boardPayloads.set(key, payload);
    }
    return sendPayload(req, res, payload);
  }
  const minute = p.match(/^\/api\/market\/(\d{4}-\d{2}-\d{2})\/(\d{4})$/);
  if (minute) {
    const file = path.join(SCAN_DIR, minute[1], `${minute[2]}.json.gz`);
    if (!fs.existsSync(file)) return send(res, 404, { error: 'No such minute.' });
    const packed = fs.readFileSync(file);
    return encodingFor(req) && /\bgzip\b/.test(String(req.headers['accept-encoding']))
      ? send(res, 200, packed, 'application/json', { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding', 'Cache-Control': 'public, max-age=86400' })
      : send(res, 200, gunzipSync(packed), 'application/json', { 'Cache-Control': 'public, max-age=86400' });
  }

  const futures = p.match(/^\/api\/futures\/([A-Za-z0-9&._-]{1,40})$/);
  if (futures) {
    const symbol = futures[1].toUpperCase();
    // Only the current session: the page never asks for another, and no visitor can spend the provider's quota on history.
    const current = getLatestTradingSessionDate(new Date(now()));
    const session = url.searchParams.get('session') ?? current;
    if (!bySymbol.has(symbol)) return send(res, 404, { error: 'Unknown underlying.' });
    if (session !== current) return send(res, 400, { error: `Only the current session (${current}) is served.` });
    try {
      return send(res, 200, await futuresFor(symbol, session));
    } catch (error) {
      log(`futures ${symbol} failed:`, error?.message || error);
      return send(res, 502, { error: 'The data provider did not answer for this underlying.' });
    }
  }

  if (p === '/api/flow' || p === '/api/flow/scan') {
    if (!state.ready) return send(res, 503, { error: state.lastError?.message ?? 'The data provider is still starting.' }, 'application/json', { 'Retry-After': '2' });
    // A source read over the network is swept for the board; asking here counts as looking.
    boardAskedAt = Date.now();
    if (desk.style !== 'modelled') void sweepFutures();
    const asked = Number(url.searchParams.get('until'));
    const until = Number.isSafeInteger(asked) && asked > 0 ? asked : Infinity;
    return sendPayload(req, res, new Payload(JSON.stringify(await (p === '/api/flow' ? desk.totals(currentSession(), until) : desk.scan(currentSession(), until)))));
  }
  const flow = p.match(/^\/api\/flow\/([A-Za-z0-9&._-]{1,40})(?:\/(stream|trades|before))?$/);
  if (flow) {
    const u = bySymbol.get(flow[1].toUpperCase());
    if (!u) return send(res, 404, { error: 'Unknown underlying.' });
    if (!state.ready) return send(res, 503, { error: state.lastError?.message ?? 'The data provider is still starting.' }, 'application/json', { 'Retry-After': '2' });
    boardAskedAt = Date.now();
    if (flow[2] === 'trades') return sendPayload(req, res, new Payload(JSON.stringify(await desk.trades(u, currentSession()))));
    if (flow[2] === 'before') {
      const before = await desk.before(u, currentSession());
      return before ? sendPayload(req, res, new Payload(JSON.stringify(before))) : send(res, 503, { error: 'The session before could not be read.' }, 'application/json', { 'Retry-After': '60' });
    }
    if (flow[2] === 'stream' && req.method === 'GET') return (await openTape(req, res, u)) ? undefined : send(res, 503, { error: 'Too many pages are open.' });
    return sendPayload(req, res, new Payload(JSON.stringify(await desk.snapshot(u, currentSession()))));
  }

  if (p === '/underlyings.json') return serveFile(req, res, path.join(ROOT, 'public/underlyings.json'), 'public, max-age=3600');

  // The built page; any other path is the page itself (its router is in memory).
  if (fs.existsSync(DIST)) {
    const file = inside(DIST, p === '/' ? 'index.html' : p.slice(1));
    if (file && fs.existsSync(file) && fs.statSync(file).isFile()) return serveFile(req, res, file, p.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
    return serveFile(req, res, path.join(DIST, 'index.html'));
  }
  send(res, 404, { error: 'Not found. Run `npm run build` to serve the page from here, or `npm run dev`.' });
}

// Start from the file on disk so a restart serves at once.
try {
  const text = fs.readFileSync(path.join(SCAN_DIR, 'latest.json'), 'utf8');
  state.latest = JSON.parse(text);
  state.payload = new Payload(text);
} catch { /* first run */ }

const LOOPBACK = ['127.0.0.1', '::1', 'localhost'];
server.listen(PORT, HOST, async () => {
  log(`Order Flow on http://${HOST.includes(':') ? `[${HOST}]` : HOST}:${PORT} · provider: ${provider.label} (${provider.id}) · ${universe.length} underlyings${AUTH ? ' · password on' : ''}`);
  if (!LOOPBACK.includes(HOST) && !AUTH) log('WARNING: listening beyond this machine with no password. Set MF_BASIC_AUTH=user:password, or put the server behind a proxy that signs people in.');
  try {
    await provider.init?.();
    state.ready = true;
  } catch (error) {
    state.lastError = { at: Date.now(), message: `Provider failed to start: ${error?.message || error}` };
    log(state.lastError.message);
    return;
  }
  if (provider.live) startTicks();
  if (provider.beforeBuild) await build({ quick: true });
  void sweepFutures(true);
  await build();
  schedule();
});
