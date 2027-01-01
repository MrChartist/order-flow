/**
 * Every underlying's futures, kept ready in one place, so the page asks once
 * for the whole market and afterwards only for what changed.
 *
 * Each series carries the version it last changed at. `since(version)` packs
 * the ones newer than that; the first ask takes them all.
 */
import { combineMonths, packSeries } from '../src/lib/futuresSeries.ts';

export class FuturesBoard {
  constructor({ universe, provider, workers = 8, onRead = null }) {
    this.universe = universe;
    this.provider = provider;
    this.workers = workers;
    /** Told of each name's months as they are read. */
    this.onRead = onRead;
    this.session = '';
    this.version = 0;
    this.held = new Map(); // symbol → { version, mark, packed }
    this.failed = new Set();
    this.read = 0;
    this.sweeping = null;
  }

  /** Reads them all once. A second call while one runs joins it. */
  sweep(session, onProgress) {
    this.sweeping ??= this.run(session, onProgress).finally(() => { this.sweeping = null; });
    return this.sweeping;
  }

  async run(session, onProgress) {
    if (session !== this.session) { this.session = session; this.held.clear(); this.failed.clear(); this.read = 0; this.version++; }
    let cursor = 0;
    let last = Date.now();
    this.version++;
    const worker = async () => {
      while (cursor < this.universe.length) {
        const u = this.universe[cursor++];
        try {
          const months = await this.provider.futures(u, session);
          this.onRead?.(u.symbol, months, session);
          const series = combineMonths(u.symbol, months);
          const end = series?.candles.at(-1);
          const mark = series ? `${series.candles.length}|${end?.at}|${end?.close}|${end?.oi}|${series.months.length}` : 'none';
          if (this.held.get(u.symbol)?.mark !== mark) this.held.set(u.symbol, { version: this.version, mark, packed: series ? packSeries(series) : null });
          this.failed.delete(u.symbol);
        } catch {
          // A reading already held stays: an old line is better than none, and it is read again next sweep.
          if (!this.held.has(u.symbol)) this.failed.add(u.symbol);
        }
        if (onProgress && Date.now() - last > 1500) { last = Date.now(); this.version++; onProgress(); }
      }
    };
    await Promise.all(Array.from({ length: this.workers }, worker));
    this.read = this.universe.length;
    // The next change must be newer than anything handed out so far.
    this.version++;
  }

  since(version, at) {
    const series = [];
    const none = [];
    for (const [symbol, entry] of this.held) {
      if (entry.version < version) continue;
      if (entry.packed) series.push(entry.packed); else none.push(symbol);
    }
    return { schema: 1, session: this.session, at, version: this.version, series, none, failed: [...this.failed], pending: this.universe.length - this.held.size - this.failed.size };
  }
}
