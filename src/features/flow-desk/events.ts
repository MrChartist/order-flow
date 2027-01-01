import type { FlowBar, StackedZone } from './bars';

/**
 * Moments in the order flow, read from finished bars by fixed rules. They say
 * what happened, never what will.
 *
 *   absorbed    one side pushed hard and price did not go with it
 *   diverged    price made a further swing, buys less sells did not
 *   stacked     imbalances in three or more neighbouring rows
 *   spent       a new extreme of the day on hardly any trade, and price turned back from it
 *   flipped     buys less sells since the open changed sides
 */
export type DeskEventKind = 'absorbed' | 'diverged' | 'stacked' | 'spent' | 'flipped';
export interface DeskEvent {
  id: string;
  kind: DeskEventKind;
  /** The bar it happened in, and the price to mark. */
  at: number;
  price: number;
  /** Which way it leans: 1 for buyers, -1 for sellers. */
  tone: 1 | -1;
  title: string;
  detail: string;
  /** A divergence's two swings, for the line between them. */
  from?: { at: number; price: number; cvd: number };
  cvd?: number;
}

export const EVENT_LABEL: Record<DeskEventKind, string> = { absorbed: 'Absorption', diverged: 'Divergence', stacked: 'Stacked', spent: 'Exhaustion', flipped: 'Delta flip' };

const median = (values: number[]) => { if (!values.length) return 0; const sorted = [...values].sort((a, b) => a - b); return sorted[sorted.length >> 1]; };
/** Bars either side that a swing must stand clear of. */
const SWING = 2;
const OPENING_BARS = 3;

/** `lots` turns units into text; bars of five minutes read best, whatever the chart shows. */
export function deskEvents(bars: readonly FlowBar[], zones: readonly StackedZone[], lots: (units: number) => string, price: (value: number) => string): DeskEvent[] {
  const done = bars.filter(bar => !bar.forming);
  const out: DeskEvent[] = [];
  const usualDelta = median(done.map(bar => Math.abs(bar.delta)));
  const usualVolume = median(done.map(bar => bar.volume));
  const usualRange = median(done.map(bar => bar.high - bar.low));

  let high = -Infinity;
  let low = Infinity;
  let flippedAt = -Infinity;
  done.forEach((bar, i) => {
    const range = bar.high - bar.low;
    const move = bar.close - bar.open;
    const side = bar.delta > 0 ? 1 : -1;
    if (!bar.est && Math.abs(bar.delta) >= usualDelta * 2 && bar.volume >= usualVolume * 1.25 && move * side <= usualRange * 0.1) {
      out.push({
        id: `absorbed|${bar.at}`, kind: 'absorbed', at: bar.at, price: side > 0 ? bar.high : bar.low, tone: side > 0 ? -1 : 1,
        title: side > 0 ? 'Buyers absorbed' : 'Sellers absorbed',
        detail: `${lots(Math.abs(bar.delta))} more lots ${side > 0 ? 'bought' : 'sold'} than ${side > 0 ? 'sold' : 'bought'}, and price ${move === 0 ? 'did not move' : `${move > 0 ? 'rose' : 'fell'} ${price(Math.abs(move))}`}`,
      });
    }
    if (i >= OPENING_BARS && range > 0 && !bar.est && bar.buys.length >= 5) {
      const each = bar.volume / bar.buys.length;
      const rows = bar.buys.map((buy, k) => buy + bar.sells[k]);
      const thin = (a: number, b: number) => a + b <= each * 0.5;
      if (bar.high > high && bar.close < bar.low + range * 0.5 && thin(rows[rows.length - 1], rows[rows.length - 2])) out.push({ id: `spent|${bar.at}|h`, kind: 'spent', at: bar.at, price: bar.high, tone: -1, title: 'Buyers ran out', detail: `A new high of ${price(bar.high)} on hardly any trade, and price turned back` });
      if (bar.low < low && bar.close > bar.low + range * 0.5 && thin(rows[0], rows[1])) out.push({ id: `spent|${bar.at}|l`, kind: 'spent', at: bar.at, price: bar.low, tone: 1, title: 'Sellers ran out', detail: `A new low of ${price(bar.low)} on hardly any trade, and price turned back` });
    }
    high = Math.max(high, bar.high);
    low = Math.min(low, bar.low);
    const before = done[i - 1];
    if (before && i >= 6 && Math.sign(before.cvd) !== Math.sign(bar.cvd) && bar.cvd !== 0 && Math.abs(bar.cvd - before.cvd) > 0) {
      // A figure that hovers about nought is told of once in half an hour.
      if (bar.at - flippedAt >= 30 * 60_000) { flippedAt = bar.at; out.push({ id: `flipped|${bar.at}`, kind: 'flipped', at: bar.at, price: bar.close, tone: bar.cvd > 0 ? 1 : -1, title: bar.cvd > 0 ? 'Buyers ahead on the day' : 'Sellers ahead on the day', detail: 'Buys less sells since the open changed sides' }); }
    }
  });

  for (const tone of [-1, 1] as const) {
    // Falling momentum at highs (-1), rising at lows (1).
    const edge = (bar: FlowBar) => (tone < 0 ? bar.high : -bar.low);
    const flow = (bar: FlowBar) => (tone < 0 ? bar.cvdHigh : -bar.cvdLow);
    let last: FlowBar | null = null;
    for (let i = SWING; i < done.length - SWING; i++) {
      const bar = done[i];
      let swing = true;
      for (let k = 1; k <= SWING && swing; k++) swing = edge(bar) > edge(done[i - k]) && edge(bar) >= edge(done[i + k]);
      if (!swing) continue;
      if (last && edge(bar) > edge(last) + usualRange * 0.15 && flow(bar) < flow(last) - usualDelta * 0.75 && bar.at - last.at <= 90 * 60_000) {
        out.push({
          id: `diverged|${bar.at}|${tone}`, kind: 'diverged', at: bar.at, price: tone < 0 ? bar.high : bar.low, tone, cvd: tone < 0 ? bar.cvdHigh : bar.cvdLow,
          from: { at: last.at, price: tone < 0 ? last.high : last.low, cvd: tone < 0 ? last.cvdHigh : last.cvdLow },
          title: tone < 0 ? 'Higher high, less buying' : 'Lower low, less selling',
          detail: `Price went ${tone < 0 ? 'above' : 'below'} its last swing; buys less sells stopped ${lots(Math.abs(flow(last) - flow(bar)))} lots short of it`,
        });
      }
      last = bar;
    }
  }

  for (const zone of zones) {
    out.push({
      id: `stacked|${zone.at}|${zone.side}|${zone.low}`, kind: 'stacked', at: zone.at, price: zone.side > 0 ? zone.low : zone.high, tone: zone.side,
      title: zone.side > 0 ? 'Buyers stacked' : 'Sellers stacked',
      detail: `${zone.rows} rows in a row from ${price(zone.low)} to ${price(zone.high)}${zone.goneAt ? '; traded through since' : ''}`,
    });
  }
  return out.sort((a, b) => b.at - a.at || a.id.localeCompare(b.id));
}
