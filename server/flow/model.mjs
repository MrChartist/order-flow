/**
 * Modelled trades and order book, for sources that replay or simulate a
 * session and so have neither (demo, recorded, archive). The page says
 * "Modelled" wherever it shows them.
 *
 * What is given: the future's closing price each minute (real in a recorded
 * session, rebuilt in an archive one, simulated in the demo). Everything
 * between two closes is made up here: the trades walk from one close to the
 * next on a Brownian bridge, more of them at the open and the close than at
 * midday; buyers are likelier to be in a hurry when price rises, but not
 * always, so there are minutes where heavy buying moves nothing; sizes are
 * mostly small with a rare block. The book thickens away from the price and
 * at round numbers. It never looks ahead: nothing waits at a price because
 * the session will turn there.
 *
 * All of it is deterministic. A session's minute has the same trades on every
 * machine and every restart.
 */
import { depthColumn, DEPTH_STEP_MS, MINUTE_MS, rowOf, tickFor } from '../../src/lib/orderFlow.ts';

const SESSION_MINUTES = 375;
/** Levels each side of the modelled book, one row apart. */
export const MODEL_LEVELS = 30;

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
/** mulberry32: quick, and good enough for a make-believe market. */
function randomFrom(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** One number out of several, well stirred. */
const stir = (...parts) => parts.reduce((h, part) => { h = Math.imul(h ^ (part | 0), 2654435761); return h ^ (h >>> 15); }, 0x9e3779b9);
const gaussOf = random => () => Math.sqrt(-2 * Math.log(Math.max(1e-12, random()))) * Math.cos(2 * Math.PI * random());
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/** How busy a minute of the day is: 1 on average, busiest at the open, again into the close. */
export const paceAt = minute => 0.62 + 1.9 * Math.exp(-minute / 22) + 0.95 * Math.exp(-(SESSION_MINUTES - minute) / 38);

export class TapeModel {
  /** `candles`: the near future's whole session, one a minute; `prevOi` its open interest in units. */
  constructor({ underlying, session, candles, prevOi, band }) {
    const { symbol, lot, kind } = underlying;
    this.lot = lot;
    this.band = band;
    this.candles = candles;
    this.tick = tickFor(candles[0]?.close ?? 1);
    this.key = `${session}|${symbol}`;
    this.seed = hash(this.key);
    const moves = candles.slice(1).map((candle, i) => Math.abs(candle.close - candles[i].close));
    this.step = Math.max(this.tick, moves.reduce((sum, move) => sum + move, 0) / Math.max(1, moves.length));
    // A day trades a good part of an index's open interest, and less of a stock's.
    this.trades = kind === 'index' ? 64 : 22;
    this.size = Math.max(1, ((prevOi || lot * 20_000) / lot) * (kind === 'index' ? 0.7 : 0.28) / (SESSION_MINUTES * this.trades));
    // How much one side leans on the market, drifting through the day on its own.
    const gauss = gaussOf(randomFrom(hash(`lean|${this.key}`)));
    let lean = gauss() * 0.3;
    this.lean = candles.map(() => (lean = 0.94 * lean + gauss() * 0.32));
  }

  /** The trades of candle `i`, in time order. */
  prints(i) {
    const candle = this.candles[i];
    const random = randomFrom(Math.imul(this.seed ^ (i + 1), 2654435761));
    const gauss = gaussOf(random);
    const from = this.candles[i - 1]?.close ?? candle.open ?? candle.close;
    const move = (candle.close - from) / this.step;
    const minute = (candle.at - this.candles[0].at) / MINUTE_MS;
    // Now and then one side pushes hard and price does not follow: what an absorption looks like.
    const absorbed = random() < 0.035;
    const lean = absorbed ? -Math.sign(move || gauss()) * 2.4 : this.lean[i];
    const busy = paceAt(minute) * (1 + 0.28 * Math.min(4, Math.abs(move))) * (absorbed ? 2.3 : 1);
    const count = Math.max(3, Math.round(this.trades * busy * Math.exp(gauss() * 0.25)));
    const push = Math.tanh(0.75 * clamp(move, -3, 3) + lean * 0.9);
    const walk = [0];
    for (let n = 1; n <= count; n++) walk.push(walk[n - 1] + gauss());
    const swing = (this.step * 1.15) / Math.sqrt(count);
    const out = [];
    let last = from;
    for (let n = 1; n <= count; n++) {
      const share = n / count;
      const raw = from + (candle.close - from) * share + (walk[n] - walk[count] * share) * swing;
      const price = n === count ? candle.close : Math.round(raw / this.tick) * this.tick;
      const buyers = clamp(0.5 + 0.27 * push + (price > last ? 0.16 : price < last ? -0.16 : 0), 0.04, 0.96);
      const block = random() < 0.006 ? 8 + random() * 22 : 1;
      const lots = Math.max(1, Math.round(this.size * Math.exp(gauss() * 0.95 - 0.45) * block));
      out.push([candle.at + Math.min(MINUTE_MS - 1, Math.round(((n - 1 + random() * 0.9) / count) * MINUTE_MS)), Math.round(price * 100) / 100, lots * this.lot, random() < buyers ? 1 : -1]);
      last = price;
    }
    this.sweep(out, i);
    return out;
  }

  /**
   * In one minute of some twenty-five somebody takes every offer in a row: the
   * minute's straightest run of trades then comes within a second, all from one
   * side. Its prices are those it had, so the minute's range stays as it was.
   */
  sweep(out, i) {
    const random = randomFrom(stir(this.seed, i, 7919));
    if (random() > 0.04) return;
    const long = 5 + Math.floor(random() * 4);
    let from = -1;
    let most = this.band * 3;
    for (let n = 0; n + long < out.length; n++) { const run = Math.abs(out[n + long - 1][1] - out[n][1]); if (run >= most) { most = run; from = n; } }
    if (from < 0) return;
    const [start, first] = out[from];
    const last = out[from + long - 1][1];
    for (let k = 0; k < long; k++) {
      const print = out[from + k];
      print[0] = Math.min(start + k * (40 + Math.floor(random() * 90)), out[from + long]?.[0] ?? Infinity);
      if (k) print[0] = Math.max(print[0], out[from + k - 1][0]);
      print[1] = Math.round(Math.round((first + (last - first) * (k / (long - 1))) / this.tick) * this.tick * 100) / 100;
      print[2] = Math.round(print[2] / this.lot * (1.6 + random() * 1.8)) * this.lot;
      print[3] = last > first ? 1 : -1;
    }
  }

  /** Lots waiting at a row, at a time: steady for minutes, with a little restlessness on top. */
  waiting(row, at) {
    const rest = 150_000 + (stir(this.seed, row) >>> 0) % 7 * 80_000;
    const settled = gaussOf(randomFrom(stir(this.seed, row, Math.floor(at / rest))))();
    const restless = randomFrom(stir(row, Math.floor(at / 2_000)))();
    const round = row % 50 === 0 ? 4.2 : row % 25 === 0 ? 2.6 : row % 10 === 0 ? 1.7 : 1;
    return this.size * 9 * round * Math.exp(settled * 0.62) * (0.88 + restless * 0.24);
  }

  /** The book around a price. The levels next to it are thin, as they are being eaten. */
  book(at, price) {
    const here = rowOf(price, this.band);
    const side = (from, by) => Array.from({ length: MODEL_LEVELS }, (_, k) => {
      const row = from + by * k;
      const lots = Math.max(1, Math.round(this.waiting(row, at) * Math.min(1, 0.35 + k * 0.16)));
      return [Math.round(row * this.band * 100) / 100, lots * this.lot, Math.max(1, Math.round(lots / 6))];
    }).filter(level => level[0] > 0);
    return { at, bids: side(here, -1), asks: side(here + 1, 1) };
  }
}

/** Runs a model into a tape as the clock moves. */
export class ModelRun {
  constructor(model, tape) {
    this.model = model;
    this.tape = tape;
    this.next = 0;
    this.queue = [];
    this.price = 0;
    /** The price at each depth slot, from which the book's past is drawn when someone asks for it. */
    this.slots = [];
    this.columns = [];
    this.settled = 0;
  }

  /** The book through the session so far, worked out only when someone looks, and only once a slot. */
  history() {
    const { slots, columns, model, tape } = this;
    // The last slot may still have moved on since it was drawn.
    columns.length = Math.min(columns.length, this.settled);
    while (columns.length < slots.length) {
      const [at, price] = slots[columns.length];
      columns.push(depthColumn(model.book(at + DEPTH_STEP_MS - 1, price), tape.band, at));
    }
    this.settled = Math.max(0, slots.length - 1);
    return columns;
  }

  /** Every trade so far, made again: the model gives the same ones each time. */
  * trades() {
    const ahead = this.queue.length;
    for (let i = 0; i < this.next; i++) {
      const prints = this.model.prints(i);
      yield* i === this.next - 1 && ahead ? prints.slice(0, -ahead) : prints;
    }
  }

  advance(now) {
    const { model, tape } = this;
    for (;;) {
      while (this.queue.length && this.queue[0][0] <= now) {
        const print = this.queue.shift();
        const slot = Math.floor(print[0] / DEPTH_STEP_MS) * DEPTH_STEP_MS;
        if (this.slots.at(-1)?.[0] === slot) this.slots.at(-1)[1] = print[1]; else this.slots.push([slot, print[1]]);
        this.price = print[1];
        tape.print(...print);
      }
      const candle = model.candles[this.next];
      if (this.queue.length || !candle || candle.at > now) break;
      this.queue = model.prints(this.next++);
    }
    if (this.price) tape.book = model.book(now, this.price);
  }
}
