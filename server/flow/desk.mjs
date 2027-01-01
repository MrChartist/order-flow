/**
 * Every name's tape, whatever the provider can give:
 *
 *   it streams trades (`tape(sink)`, e.g. dhan)      they are kept as they come; minutes missed are estimated from its candles
 *   it replays a session (`tapePath`, e.g. archive)  trades and book are modelled between the minute closes
 *   it has candles with volume (http, upstox, bridge) each minute's sides are estimated
 *   none of these                                     there is no tape, and the page says so
 *
 * The page asks for one name in full (snapshot, then updates) or for all of
 * them in totals.
 */
import { bandFor, estimateMinutes, fillMinutes, MINUTE_MS, packColumn, packMinute, unpackColumn, unpackMinute } from '../../src/lib/orderFlow.ts';
import { ModelRun, TapeModel } from './model.mjs';
import { Tape } from './tape.mjs';

const SPARK_MINUTES = 15;
const pause = () => new Promise(resolve => setImmediate(resolve));
const noTape = symbol => new Tape({ symbol, band: 1, kind: 'none' });

export class FlowDesk {
  constructor({ universe, provider, now = Date.now }) {
    this.universe = universe;
    this.provider = provider;
    this.now = now;
    this.session = '';
    this.tapes = new Map();
    this.runs = new Map();
    /** The near future's candles as the board last read them (server/futuresBoard.mjs). */
    this.candles = new Map();
    /** What those candles say of the sides, worked out when first needed. */
    this.guesses = new Map();
    /** Names a replay has no future for: never pending. */
    this.without = new Set();
    this.lastNow = 0;
    this.totalsHeld = null;
    this.filling = null;
    this.style = provider.tape ? 'trades' : provider.tapePath ? 'modelled' : 'estimated';
    provider.tape?.({
      session: date => this.open(date),
      print: (symbol, at, price, units, side) => this.tapeOf(symbol, price).print(at, price, units, side),
      book: (symbol, book) => { const price = book.bids[0]?.[0] ?? book.asks[0]?.[0]; if (price > 0) this.tapeOf(symbol, price).quote(book); },
      save: () => this.save(),
      load: held => this.load(held),
    });
  }

  tapeOf(symbol, price) {
    let tape = this.tapes.get(symbol);
    if (!tape) this.tapes.set(symbol, tape = new Tape({ symbol, band: bandFor(price), kind: this.style }));
    return tape;
  }

  /** A new session, or the same one started over (a replay that went round): everything held is from before. */
  open(session) {
    this.session = session;
    this.tapes.clear();
    this.runs.clear();
    this.candles.clear();
    this.guesses.clear();
    this.without.clear();
    this.totalsHeld = null;
  }

  /** The board has read a name's futures. */
  take(symbol, months, session) {
    if (this.style === 'modelled' || !months[0]?.candles?.length) return;
    if (session !== this.session) this.open(session);
    this.candles.set(symbol, months[0].candles);
    this.guesses.delete(symbol);
  }
  guess(symbol, band) {
    let held = this.guesses.get(symbol);
    if (held?.band !== band) this.guesses.set(symbol, held = { band, minutes: estimateMinutes(this.candles.get(symbol) ?? [], band) });
    return held.minutes;
  }

  turn(session) {
    const now = this.now();
    // A replay's clock steps back when it starts over.
    if (session !== this.session || (this.style === 'modelled' && now < this.lastNow - 5_000)) this.open(session);
    this.lastNow = now;
    return now;
  }

  /** The name's tape brought up to now, or null when the source has none. */
  async ready(u, session) {
    const now = this.turn(session);
    if (this.style !== 'modelled') return this.tapes.get(u.symbol) ?? null;
    let run = this.runs.get(u.symbol);
    if (!run) {
      const path = await this.provider.tapePath(u, session);
      run = this.runs.get(u.symbol);
      if (!run && path?.candles?.length && session === this.session) {
        const tape = new Tape({ symbol: u.symbol, band: bandFor(path.candles[0].close), kind: 'modelled' });
        run = new ModelRun(new TapeModel({ underlying: u, session, band: tape.band, ...path }), tape);
        this.runs.set(u.symbol, run);
        this.tapes.set(u.symbol, tape);
      }
    }
    run?.advance(now);
    return run?.tape ?? null;
  }

  bandOf(symbol) { return bandFor(this.candles.get(symbol)?.[0]?.close ?? 1); }

  /** Every minute known of a name: trades, and estimates where there were none. */
  minutesOf(symbol) {
    const tape = this.tapes.get(symbol);
    if (this.style === 'modelled') return tape?.minutes ?? [];
    const guess = this.guess(symbol, tape?.band ?? this.bandOf(symbol));
    return tape ? fillMinutes(tape.minutes, guess) : guess;
  }

  async snapshot(u, session) {
    const tape = await this.ready(u, session);
    const minutes = this.minutesOf(u.symbol);
    const held = tape ?? noTape(u.symbol);
    const depth = this.runs.get(u.symbol)?.history() ?? held.depth;
    return {
      schema: 1, symbol: u.symbol, session, kind: tape ? tape.kind : minutes.length ? 'estimated' : 'none', at: this.now(), seq: held.seq,
      band: tape ? tape.band : this.bandOf(u.symbol), lot: u.lot,
      minutes: minutes.map(packMinute), big: held.big, recent: held.recent.slice(-600), depth: depth.filter(Boolean).map(packColumn), book: held.book,
    };
  }

  /**
   * Buys and sells of every name as they stood at `until` (now when left out).
   * A replay's tapes are built a few at a time, so the first ask may find some
   * still pending.
   */
  async totals(session, until = Infinity) {
    const now = this.turn(session);
    if (this.style === 'modelled') {
      const missing = this.universe.filter(u => !this.runs.has(u.symbol));
      if (missing.length) this.fill(missing, session);
      for (const run of this.runs.values()) run.advance(now);
      if (missing.length) await pause();
    }
    const end = Math.min(until, now);
    const key = `${session}|${Math.floor(end / 2000)}|${this.tapes.size}|${this.candles.size}`;
    if (this.totalsHeld?.key === key) return this.totalsHeld.file;
    const totals = [];
    for (const u of this.universe) {
      const minutes = this.minutesOf(u.symbol);
      if (minutes.length) totals.push(this.totalOf(u, minutes, end));
    }
    const pending = this.style === 'modelled' ? this.universe.length - this.runs.size - this.without.size : 0;
    const file = { schema: 1, session, at: end, pending, totals: totals.filter(Boolean) };
    this.totalsHeld = { key, file };
    return file;
  }

  fill(list, session) {
    this.filling ??= (async () => {
      for (const [i, u] of list.entries()) {
        if (session !== this.session) break;
        try { if (!await this.ready(u, session)) this.without.add(u.symbol); } catch { this.without.add(u.symbol); }
        if (i % 6 === 5) await pause();
      }
    })().finally(() => { this.filling = null; });
    return this.filling;
  }

  totalOf(u, minutes, end) {
    const day = [0, 0];
    const hour = [0, 0];
    const quarter = [0, 0];
    const run = [];
    const first = minutes[0].at;
    let last = null;
    for (const minute of minutes) {
      // A look back counts finished minutes; the live edge counts the one under way.
      if (minute.at + (end < this.lastNow ? MINUTE_MS : 0) > end) break;
      day[0] += minute.buy; day[1] += minute.sell;
      if (minute.at >= end - 60 * MINUTE_MS) { hour[0] += minute.buy; hour[1] += minute.sell; }
      if (minute.at >= end - 15 * MINUTE_MS) { quarter[0] += minute.buy; quarter[1] += minute.sell; }
      run[Math.floor((minute.at - first) / (SPARK_MINUTES * MINUTE_MS))] = Math.round((day[0] - day[1]) / u.lot);
      last = minute;
    }
    if (!last) return null;
    for (let i = 0; i < run.length; i++) run[i] ??= run[i - 1] ?? 0;
    const tape = this.tapes.get(u.symbol);
    const big = [0, 0];
    for (const print of tape?.big ?? []) if (print[0] <= end) big[print[3] > 0 ? 0 : 1] += print[2];
    const whole = pair => pair.map(Math.round);
    return { s: u.symbol, kind: tape?.kind ?? 'estimated', price: last.close, day: whole(day), hour: whole(hour), quarter: whole(quarter), big: whole(big), run };
  }

  // ── Kept on disk, for a live source whose trades cannot be asked for again ──

  save() { return { session: this.session, tapes: [...this.tapes.values()].filter(tape => tape.minutes.length).map(tape => tape.save()) }; }
  load({ session, tapes }) {
    if (session !== this.session) return;
    for (const held of tapes) {
      const tape = new Tape({ symbol: held.symbol, band: held.band, kind: this.style });
      tape.minutes = held.minutes.map(unpackMinute);
      tape.big = held.big;
      tape.depth = held.depth.map(unpackColumn);
      this.tapes.set(held.symbol, tape);
    }
  }
}
