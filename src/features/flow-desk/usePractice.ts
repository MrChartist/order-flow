import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { readRemembered, remember, useRemembered } from '@/lib/remembered';
import { deskLots } from './deskText';
import type { Level } from './paint';
import { buyOrSell, cancel, closeAll, hear, LOTS_MOST, newPractice, place, type Bracket, type Market, type PracticeBook } from './practice';
import type { TapeView } from './tapeStore';

/** How the next order is to be: remembered. */
export interface Ticket { lots: number; bracket: boolean; target: number; stop: number }
const TICKET: Ticket = { lots: 1, bracket: false, target: 0, stop: 0 };
function parseTicket(raw: unknown): Ticket | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const held = raw as Record<string, unknown>;
  const figure = (value: unknown, most: number) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= most ? value : 0);
  return { lots: Math.max(1, Math.round(figure(held.lots, LOTS_MOST))), bracket: held.bracket === true, target: figure(held.target, 1e6), stop: figure(held.stop, 1e6) };
}

const KEY = 'orderFlow:practice:v1';
/** What is kept of each name; `clock` and `wall` are the market's time and this computer's when it was. */
type Kept = Record<string, PracticeBook & { clock: number; wall: number }>;
const parseKept = (raw: unknown) => (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Kept : undefined);

/** A list whose every item has these figures: what a browser kept may be cut short or from another version. */
const sound = (list: unknown, figures: string[]) => Array.isArray(list) && list.every(item => item && figures.every(key => Number.isFinite(item[key])));
/** A position from this session, and, in a replay, from this same run of it: its clock has kept step with the wall's. */
function restore(symbol: string, session: string, at: number): PracticeBook {
  const held = readRemembered<Kept>(KEY, parseKept, {})[symbol];
  if (!held || held.session !== session || !sound(held.orders, ['id', 'side', 'lots', 'price', 'at', 'ahead']) || !sound(held.fills, ['side', 'lots', 'price', 'at', 'booked']) || ![held.lots, held.average, held.booked, held.at, held.clock, held.wall].every(Number.isFinite)) return newPractice(session, at);
  const drift = Math.abs(Date.now() - held.wall - (at - held.clock));
  if (at < held.clock - 5_000 || drift > 90_000) return newPractice(session, at);
  const { wall: _wall, clock: _clock, ...book } = held;
  return book;
}

export interface Practice {
  book: PracticeBook;
  ticket: Ticket;
  setTicket: (change: Partial<Ticket>) => void;
  /** Orders can be given: there are trades to fill them, and the chart stands at now. */
  ready: boolean;
  why: string;
  trade: (side: 1 | -1) => void;
  put: (side: 1 | -1, type: 'limit' | 'stop', price: number) => void;
  cancel: (id: number | 'all') => void;
  close: () => void;
  forget: () => void;
  levels: Level[];
}

/** A practice position in one name, filled from the tape on screen. It stays in this browser. */
export function usePractice(view: TapeView, version: number, price: number): Practice {
  const { symbol, session, lot, now, trades } = view;
  const [ticket, setTicket] = useRemembered<Ticket>('orderFlow:practiceTicket:v1', parseTicket, TICKET);
  const key = `${symbol}|${session}`;
  const [base, setBase] = useState<{ key: string; book: PracticeBook }>({ key: '', book: newPractice(session, now) });
  const ready = (view.kind === 'trades' || view.kind === 'modelled') && !view.past && trades != null && price > 0;

  // Read from disk once the tape is there to say what time it is; begun again when a replay starts over.
  useEffect(() => {
    if (!ready) return;
    if (base.key !== key) setBase({ key, book: restore(symbol, session, now) });
    else if (now < base.book.at - 5_000) setBase({ key, book: newPractice(session, now) });
  }, [ready, key, base, now, symbol, session]);

  // What the tape has done to it since is worked out, not stored: the same trades always give the same answer.
  const book = useMemo(() => (base.key === key && ready ? hear(base.book, trades!, lot) : base.key === key ? base.book : newPractice(session, now)), [base, key, ready, version, trades, lot]);
  const live = useRef(book);
  live.current = book;
  useEffect(() => { if (base.key === key && book !== base.book && (book.fills[0] !== base.book.fills[0] || book.at - base.book.at > 15_000)) setBase({ key, book }); }, [book, base, key]);
  useEffect(() => {
    if (base.key !== key) return;
    const all = readRemembered<Kept>(KEY, parseKept, {});
    const { [symbol]: _, ...rest } = all;
    // Other sessions are over: nothing of them is kept.
    const same = Object.fromEntries(Object.entries(rest).filter(([, held]) => held.session === session));
    const used = base.book.lots || base.book.orders.length || base.book.fills.length;
    remember(KEY, used ? { ...same, [symbol]: { ...base.book, clock: now, wall: Date.now() } } : same);
    // `now` belongs to the moment the book changed
  }, [base, key]);

  const market = useRef<Market>({ book: null, last: 0, at: 0, lot: 1 });
  market.current = { book: view.book, last: price, at: now, lot };
  const change = useCallback((next: (held: PracticeBook) => PracticeBook) => setBase({ key, book: next(live.current) }), [key]);
  const bracket = useMemo<Bracket | null>(() => (ticket.bracket ? { target: ticket.target, stop: ticket.stop } : null), [ticket]);

  const levels = useMemo<Level[]>(() => {
    const word = (side: number) => (side > 0 ? 'Buy' : 'Sell');
    return [
      ...(book.lots ? [{ price: book.average, name: `${book.lots > 0 ? 'Long' : 'Short'} ${deskLots(book.lots)}`, strong: true }] : []),
      ...book.orders.map(order => ({ price: order.price, name: order.exit ? `${order.exit === 'target' ? 'Target' : 'Stop'} ${order.lots}` : `${word(order.side)} ${order.lots}${order.type === 'stop' ? ' stop' : ''}`, dash: [6, 3] })),
    ];
  }, [book]);

  return {
    book, ticket, levels, ready,
    setTicket: useCallback((next: Partial<Ticket>) => setTicket(held => ({ ...held, ...next })), [setTicket]),
    why: view.past ? 'Go back to the latest minute to practise.' : view.kind === 'estimated' || view.kind === 'none' ? 'This source gives candles, not trades, so there is nothing to fill an order.' : trades == null ? 'Loading the session’s trades…' : '',
    trade: side => change(held => buyOrSell(held, side, ticket.lots, market.current, bracket)),
    put: (side, type, at) => change(held => place(held, { side, type, price: at, lots: ticket.lots }, market.current, bracket)),
    cancel: id => change(held => cancel(held, id)),
    close: () => change(held => closeAll(held, market.current)),
    forget: () => change(() => newPractice(session, market.current.at)),
  };
}
