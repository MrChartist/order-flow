/**
 * One name's tape for one session: its minutes by price, the largest and the
 * latest trades, the book and the book's history. Trades come in through
 * `print`, readings of the book through `quote`; who calls them (a broker's
 * feed, the model of a replay) is not its business.
 */
import { BIG_KEPT, DEPTH_STEP_MS, depthColumn, foldPrint, keepBig, packColumn, packMinute, RECENT_KEPT } from '../../src/lib/orderFlow.ts';

export class Tape {
  constructor({ symbol, band, kind }) {
    this.symbol = symbol;
    this.band = band;
    this.kind = kind;
    this.minutes = [];
    this.big = [];
    this.recent = [];
    this.depth = [];
    this.book = null;
    /** Counts every trade taken: a page knows by it which ones it has. */
    this.seq = 0;
  }

  print(at, price, units, side) {
    const print = [at, price, units, side];
    if (!foldPrint(this.minutes, print, this.band)) return;
    this.seq++;
    this.recent.push(print);
    if (this.recent.length > RECENT_KEPT * 1.5) this.recent.splice(0, this.recent.length - RECENT_KEPT);
    keepBig(this.big, print, BIG_KEPT);
  }

  quote(book) {
    this.book = book;
    const slot = Math.floor(book.at / DEPTH_STEP_MS) * DEPTH_STEP_MS;
    const column = depthColumn(book, this.band, slot);
    if (!column) return;
    // The last reading of a slot stands for it.
    if (this.depth.at(-1)?.at === slot) this.depth[this.depth.length - 1] = column;
    else if (!(this.depth.at(-1)?.at > slot)) this.depth.push(column);
  }

  /** The trades after `seq`, as far back as they are kept. */
  after(seq) {
    const count = Math.min(this.recent.length, this.seq - seq);
    return count > 0 ? this.recent.slice(-count) : [];
  }

  /** What is worth keeping on disk. */
  save() {
    return { symbol: this.symbol, band: this.band, minutes: this.minutes.map(packMinute), big: this.big, depth: this.depth.map(packColumn) };
  }
}
