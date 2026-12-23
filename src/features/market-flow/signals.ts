import type { FlowCandle, FlowStock } from './marketFlowModel';

/**
 * The radar: moments in the session worth a look, read from each future's
 * finished minutes by fixed rules. They say what happened and when, never
 * what will: nothing here is a call to buy or sell.
 *
 *   high / low      the first new high or low of the day, after the first half hour
 *   build           open interest moved unusually fast over 15 minutes, with the price
 *   burst           a five-minute move several times the name's usual one
 *   volume          five minutes trading several times the session's pace
 *   turn            the day's change went from one side of nought to the other
 *   level           price went through the heaviest call or put strike
 */
export type SignalKind = 'high' | 'low' | 'build' | 'burst' | 'volume' | 'turn' | 'level';

export interface FlowSignal {
  id: string;
  symbol: string;
  at: number;
  kind: SignalKind;
  tone: 'up' | 'down';
  title: string;
  detail: string;
  /** How far past its own threshold, 1 = just: what the strongest-first order sorts on. */
  weight: number;
}

export const SIGNAL_LABEL: Record<SignalKind, string> = { high: 'New high', low: 'New low', build: 'Open interest', burst: 'Fast move', volume: 'Volume', turn: 'Turned', level: 'Level' };

const MINUTE = 60_000;
/** The same kind of moment in the same name is told once in this long. */
const QUIET_MS = 60 * MINUTE;
const OPENING_MINUTES = 30;

export const SIGNAL_RULES = { buildPct: 2, buildTimes: 5, buildMovePct: 0.3, burstPct: 0.9, burstTimes: 6, volumeTimes: 7, highPct: 0.2, turnPct: 0.5 } as const;

const signed = (value: number, digits = 2) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(digits)}%`;
const medianAbs = (values: number[]) => { if (!values.length) return 0; const sorted = values.map(Math.abs).sort((a, b) => a - b); return sorted[sorted.length >> 1]; };
const BUILD_TITLE = { upup: 'Longs building', downup: 'Shorts building', updown: 'Shorts covering', downdown: 'Longs unwinding' } as const;

type Input = Pick<FlowStock, 'symbol' | 'candles' | 'support' | 'resistance'> & { prevClose: number | null };

/** One name's moments, oldest first. `candles` must be finished minutes. */
export function signalsOf({ symbol, candles, support, resistance, prevClose }: Input): FlowSignal[] {
  const n = candles.length;
  if (n < 20) return [];
  const out: FlowSignal[] = [];
  const told = new Map<string, number>();
  const tell = (kind: SignalKind, tone: 'up' | 'down', at: number, title: string, detail: string, weight: number) => {
    const key = `${kind}|${tone}`;
    if (at - (told.get(key) ?? -Infinity) < QUIET_MS) return;
    told.set(key, at);
    out.push({ id: `${symbol}|${key}|${at}`, symbol, kind, tone, at, title, detail, weight });
  };
  const back = (i: number, minutes: number) => {
    // The candle `minutes` before, by the clock: a gap in the prints is not a fast move.
    const want = candles[i].at - minutes * MINUTE;
    for (let j = i - 1; j >= 0 && candles[j].at >= want; j--) if (candles[j].at === want) return j;
    return -1;
  };
  const five = candles.map((_, i) => { const j = back(i, 5); return j < 0 ? null : { j, pct: (candles[i].close / candles[j].close - 1) * 100 }; });
  const fifteen = candles.map((_, i) => { const j = back(i, 15); return j < 0 || !(candles[j].oi > 0) ? null : { j, oi: (candles[i].oi / candles[j].oi - 1) * 100, price: (candles[i].close / candles[j].close - 1) * 100 }; });
  const usualMove = medianAbs(five.flatMap(value => (value ? [value.pct] : [])));
  const usualOi = medianAbs(fifteen.flatMap(value => (value ? [value.oi] : [])));
  const burstNeeds = Math.max(SIGNAL_RULES.burstPct, usualMove * SIGNAL_RULES.burstTimes);
  const buildNeeds = Math.max(SIGNAL_RULES.buildPct, usualOi * SIGNAL_RULES.buildTimes);
  const start = candles[0].at;
  let high = candles[0].close;
  let low = candles[0].close;
  let volume = 0;
  let side = 0;
  const volumeOf = (candle: FlowCandle) => candle.volume ?? 0;

  for (let i = 1; i < n; i++) {
    const { at, close } = candles[i];
    const end = at + MINUTE;
    const settled = at - start >= OPENING_MINUTES * MINUTE;
    const price = close.toFixed(2);
    if (settled && close > high * (1 + SIGNAL_RULES.highPct / 100)) tell('high', 'up', end, 'New high of the day', `₹${price}, above ₹${high.toFixed(2)}`, 1 + (close / high - 1) * 100);
    if (settled && close < low * (1 - SIGNAL_RULES.highPct / 100)) tell('low', 'down', end, 'New low of the day', `₹${price}, below ₹${low.toFixed(2)}`, 1 + (1 - close / low) * 100);
    high = Math.max(high, close);
    low = Math.min(low, close);

    const move = five[i];
    if (move && Math.abs(move.pct) >= burstNeeds) tell('burst', move.pct > 0 ? 'up' : 'down', end, move.pct > 0 ? 'Fast rise' : 'Fast fall', `${signed(move.pct)} in 5 minutes, to ₹${price}`, Math.abs(move.pct) / burstNeeds);

    const build = fifteen[i];
    if (build && Math.abs(build.oi) >= buildNeeds && Math.abs(build.price) >= SIGNAL_RULES.buildMovePct) {
      const up = build.price > 0;
      const name = BUILD_TITLE[`${up ? 'up' : 'down'}${build.oi > 0 ? 'up' : 'down'}`];
      tell('build', up ? 'up' : 'down', end, name, `Open interest ${signed(build.oi, 1)} and price ${signed(build.price)} in 15 minutes`, Math.abs(build.oi) / buildNeeds);
    }

    volume += volumeOf(candles[i - 1]);
    if (settled && volume > 0 && move) {
      let recent = 0;
      for (let j = move.j + 1; j <= i; j++) recent += volumeOf(candles[j]);
      const pace = (volume / i) * 5;
      if (recent >= pace * SIGNAL_RULES.volumeTimes && Math.abs(move.pct) >= 0.1) tell('volume', move.pct > 0 ? 'up' : 'down', end, 'Volume burst', `${(recent / pace).toFixed(1)}× the usual pace, price ${signed(move.pct)}`, recent / pace / SIGNAL_RULES.volumeTimes);
    }

    if (prevClose) {
      const day = (close / prevClose - 1) * 100;
      const now = day >= SIGNAL_RULES.turnPct ? 1 : day <= -SIGNAL_RULES.turnPct ? -1 : side;
      if (side && now !== side && settled) tell('turn', now > 0 ? 'up' : 'down', end, now > 0 ? 'Turned positive' : 'Turned negative', `Now ${signed(day)} on the day`, 1);
      side = now;
    }
    const was = candles[i - 1].close;
    if (resistance && was <= resistance.strike && close > resistance.strike) tell('level', 'up', end, `Above ${resistance.strike}`, 'Through the strike with the most call open interest now', 1.2);
    if (support && was >= support.strike && close < support.strike) tell('level', 'down', end, `Below ${support.strike}`, 'Through the strike with the most put open interest now', 1.2);
  }
  return out;
}

/** Reads the market's radar, each name again only when one of its minutes has finished. */
export class Radar {
  private held = new Map<string, { mark: string; signals: FlowSignal[] }>();

  read(stocks: readonly FlowStock[], clock: number): FlowSignal[] {
    const all: FlowSignal[] = [];
    for (const stock of stocks) {
      const last = stock.candles.at(-1);
      if (!last) continue;
      const candles = last.at + MINUTE > clock ? stock.candles.slice(0, -1) : stock.candles;
      const first = candles[0];
      const mark = `${first?.at}|${candles.length}|${candles.at(-1)?.close}|${stock.support?.strike}|${stock.resistance?.strike}`;
      let entry = this.held.get(stock.symbol);
      if (!entry || entry.mark !== mark) {
        // The future's own previous close: the day's reading starts from it.
        entry = { mark, signals: signalsOf({ symbol: stock.symbol, candles, support: stock.support, resistance: stock.resistance, prevClose: stock.futDay?.priceFrom ?? null }) };
        this.held.set(stock.symbol, entry);
      }
      all.push(...entry.signals);
    }
    return all.sort((a, b) => b.at - a.at || b.weight - a.weight || a.symbol.localeCompare(b.symbol));
  }
}
