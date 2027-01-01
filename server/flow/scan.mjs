/**
 * One name's order-flow moments for the market scan: the same rules the page
 * reads a single name by (src/features/flow-desk/events.ts), on five-minute
 * bars, plus the session's largest trades.
 */
import { buildBars, stackedZones } from '../../src/features/flow-desk/bars.ts';
import { deskEvents } from '../../src/features/flow-desk/events.ts';
import { rowsFor } from '../../src/features/flow-desk/profile.ts';
import { marketSessionBounds } from '../../src/lib/marketSession.ts';

const SPAN = 5;
/** Large trades told of for each name; the desk then keeps the largest of them all. */
const BLOCKS = 2;
const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const price = value => value.toFixed(2);

export function scanName(u, minutes, band, session, now, big) {
  if (minutes.length < SPAN) return [];
  const { open } = marketSessionBounds(Date.parse(`${session}T12:00:00+05:30`));
  let high = -Infinity;
  let low = Infinity;
  let volume = 0;
  let prints = 0;
  for (const minute of minutes) { high = Math.max(high, minute.high); low = Math.min(low, minute.low); volume += minute.buy + minute.sell; prints += minute.prints; }
  const merge = rowsFor(high - low, band, 60);
  const bars = buildBars(minutes, { span: SPAN, open, merge, ratio: 3, now });
  const lots = units => number.format(Math.round(units / u.lot));
  // A zone price has traded back through is no longer news.
  const zones = stackedZones(bars, band * merge).filter(zone => !zone.goneAt);
  const events = deskEvents(bars, zones, lots, price)
    .map(event => ({ s: u.symbol, kind: event.kind, at: event.at, price: event.price, tone: event.tone, title: event.title, detail: event.detail }));
  // A trade worth telling of: many times the name's usual one.
  const usual = prints ? volume / prints : Infinity;
  const blocks = big.filter(print => print[0] < now && print[3] && print[2] >= usual * 12).sort((a, b) => b[2] - a[2]).slice(0, BLOCKS);
  for (const [at, paid, units, side] of blocks) {
    events.push({ s: u.symbol, kind: 'block', at, price: paid, tone: side, worth: units * paid, title: side > 0 ? 'Large buy' : 'Large sell', detail: `${lots(units)} lots in one trade at ${price(paid)}, ₹${number.format((units * paid) / 1e7)} Cr` });
  }
  return events;
}
