import { tickFor, type Book, type Print } from '../../lib/orderFlow.ts';

/**
 * Practice orders: a position kept in this browser and filled against the
 * tape on screen. Nothing here reaches a broker, and the server has no route
 * that could take an order.
 *
 * How they fill, as near to an exchange as a tape allows:
 *   market   at once, through the book on the other side, worse the deeper it has to go
 *   limit    joins the queue behind what waits at its price; it fills as trades there use that up, or when price trades through
 *   stop     becomes a market order when price trades at it or beyond
 * A target and a stop can come with each entry; when the position closes, they go.
 */
export interface PracticeOrder { id: number; side: 1 | -1; type: 'limit' | 'stop'; price: number; lots: number; at: number; /** Units still waiting ahead of it. */ ahead: number; exit?: 'target' | 'stop'; /** The target and stop its fill will bring. */ bracket?: Bracket | null }
export type FillWhy = 'Market' | 'Limit' | 'Stop' | 'Target' | 'Closed';
export interface PracticeFill { at: number; side: 1 | -1; price: number; lots: number; why: FillWhy; /** Rupees this fill booked. */ booked: number }
export interface PracticeBook {
  session: string;
  /** Lots held: above nought long, below nought short. */
  lots: number;
  average: number;
  booked: number;
  orders: PracticeOrder[];
  fills: PracticeFill[];
  next: number;
  /** The tape has been read up to here. */
  at: number;
}
/** Points from an entry to its target and stop; nought leaves it out. */
export interface Bracket { target: number; stop: number }

export const LOTS_MOST = 500;
const ORDERS_MOST = 40;
const FILLS_KEPT = 300;
export const newPractice = (session: string, at: number): PracticeBook => ({ session, lots: 0, average: 0, booked: 0, orders: [], fills: [], next: 1, at });

const round = (price: number, step: number) => Math.round(Math.round(price / step) * step * 100) / 100;
export const onTick = (price: number) => round(price, tickFor(price));

/** What an order of this size would pay now: through the levels shown, and the last of them for the rest. */
export function marketPrice(book: Book | null, side: 1 | -1, units: number, last: number): number {
  const levels = side > 0 ? book?.asks : book?.bids;
  if (!levels?.length) return last;
  let left = units;
  let paid = 0;
  for (const [price, waiting] of levels) { const take = Math.min(left, waiting); paid += take * price; left -= take; if (left <= 0) break; }
  if (left > 0) paid += left * levels[levels.length - 1][0];
  return Math.round((paid / units) * 100) / 100;
}

function fill(held: PracticeBook, side: 1 | -1, lots: number, price: number, at: number, why: FillWhy, lot: number, bracket: Bracket | null): PracticeBook {
  const closing = held.lots * side < 0 ? Math.min(Math.abs(held.lots), lots) : 0;
  const booked = closing * lot * (price - held.average) * Math.sign(held.lots);
  const after = held.lots + side * lots;
  const opening = lots - closing;
  // Adding moves the average; closing leaves it; turning round starts it again.
  const average = !after ? 0 : held.lots * side > 0 ? (held.average * Math.abs(held.lots) + price * lots) / Math.abs(after) : opening > 0 ? price : held.average;
  let orders = held.orders;
  let { next } = held;
  if (!after || after * held.lots < 0) orders = orders.filter(order => !order.exit);
  // What is left to close is all that the exits still have to do.
  else if (closing) orders = orders.map(order => (order.exit ? { ...order, lots: Math.min(order.lots, Math.abs(after)) } : order));
  if (opening > 0 && bracket && (bracket.target > 0 || bracket.stop > 0)) {
    // One target and one stop for the whole position, measured from its average.
    orders = orders.filter(order => !order.exit);
    const away = after > 0 ? 1 : -1;
    if (bracket.target > 0) orders = [...orders, { id: next++, side: -away as 1 | -1, type: 'limit', price: onTick(average + away * bracket.target), lots: Math.abs(after), at, ahead: 0, exit: 'target' }];
    if (bracket.stop > 0) orders = [...orders, { id: next++, side: -away as 1 | -1, type: 'stop', price: onTick(average - away * bracket.stop), lots: Math.abs(after), at, ahead: 0, exit: 'stop' }];
  }
  return { ...held, lots: after, average, booked: held.booked + booked, orders, next, fills: [{ at, side, price, lots, why, booked }, ...held.fills].slice(0, FILLS_KEPT) };
}

export interface Market { book: Book | null; last: number; at: number; lot: number }

const sane = (lots: number) => Math.min(LOTS_MOST, Math.max(1, Math.round(lots) || 1));
export function buyOrSell(held: PracticeBook, side: 1 | -1, lots: number, market: Market, bracket: Bracket | null, why: FillWhy = 'Market'): PracticeBook {
  const size = sane(lots);
  return fill(held, side, size, marketPrice(market.book, side, size * market.lot, market.last), market.at, why, market.lot, bracket);
}

/** An order that waits. One that could trade at once does: a limit through the spread, a stop already passed. */
export function place(held: PracticeBook, order: { side: 1 | -1; type: 'limit' | 'stop'; price: number; lots: number }, market: Market, bracket: Bracket | null): PracticeBook {
  const { side, type } = order;
  const price = onTick(order.price);
  const lots = sane(order.lots);
  if (!(price > 0) || held.orders.length >= ORDERS_MOST) return held;
  const { book, last, at } = market;
  const other = side > 0 ? book?.asks[0]?.[0] : book?.bids[0]?.[0];
  if (type === 'limit' && (other != null ? (price - other) * side >= 0 : (price - last) * side > 0)) return buyOrSell(held, side, lots, market, bracket);
  if (type === 'stop' && (last - price) * side >= 0) return buyOrSell(held, side, lots, market, bracket, 'Stop');
  const own = side > 0 ? book?.bids : book?.asks;
  const ahead = type === 'limit' ? own?.find(level => Math.abs(level[0] - price) < 1e-6)?.[1] ?? 0 : 0;
  return { ...held, orders: [...held.orders, { id: held.next, side, type, price, lots, at, ahead, bracket }], next: held.next + 1 };
}

export const cancel = (held: PracticeBook, id: number | 'all'): PracticeBook => ({ ...held, orders: id === 'all' ? [] : held.orders.filter(order => order.id !== id) });
export const closeAll = (held: PracticeBook, market: Market): PracticeBook => {
  const open = held.lots ? buyOrSell(held, held.lots > 0 ? -1 : 1, Math.abs(held.lots), market, null, 'Closed') : held;
  return { ...open, orders: [] };
};

/** Reads the trades since it last looked, in order, and fills what they reach. The same book comes back when nothing happened. */
export function hear(held: PracticeBook, trades: readonly Print[], lot: number): PracticeBook {
  if (!held.orders.length) return held;
  let next = held;
  let from = trades.length;
  while (from > 0 && trades[from - 1][0] > held.at) from--;
  if (from === trades.length) return held;
  for (let i = from; i < trades.length && next.orders.length; i++) {
    const [at, price, units, side] = trades[i];
    for (const order of next.orders) {
      // One may have gone with the fill of another.
      const live = next.orders.find(item => item.id === order.id);
      if (!live || live.at >= at) continue;
      if (live.type === 'stop') {
        if ((price - live.price) * live.side < 0) continue;
        next = fill({ ...next, orders: next.orders.filter(item => item.id !== live.id) }, live.side, live.lots, price, at, 'Stop', lot, live.bracket ?? null);
        continue;
      }
      const through = (live.price - price) * live.side > 1e-9;
      const touched = Math.abs(live.price - price) < 1e-9 && side !== live.side;
      if (!through && !touched) continue;
      const ahead = through ? 0 : live.ahead - units;
      if (ahead > 0) { next = { ...next, orders: next.orders.map(item => (item.id === live.id ? { ...item, ahead } : item)) }; continue; }
      // What is left of the trade once the queue has been served.
      const lots = through ? live.lots : Math.min(live.lots, Math.max(1, Math.floor(-ahead / lot)));
      const rest = live.lots - lots;
      next = fill({ ...next, orders: rest > 0 ? next.orders.map(item => (item.id === live.id ? { ...item, lots: rest, ahead: 0 } : item)) : next.orders.filter(item => item.id !== live.id) }, live.side, lots, live.price, at, live.exit ? 'Target' : 'Limit', lot, live.bracket ?? null);
    }
  }
  return { ...next, at: trades[trades.length - 1][0] };
}

/** What the open position would make if closed at a price, rupees. */
export const openResult = (held: PracticeBook, price: number, lot: number) => (held.lots ? held.lots * lot * (price - held.average) : 0);
