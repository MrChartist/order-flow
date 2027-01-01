import type { ScanFile } from '@/lib/orderFlow';
import { clockSeconds, compact, priceText } from './deskText';
import type { DeskEvent, DeskEventKind } from './events';
import type { TapeView } from './tapeStore';

/** What can be told of as it happens, and the watch that notices it. */
export const ALERT_KINDS = ['line', 'big', 'swept', 'absorbed', 'refilled', 'stacked', 'diverged', 'spent', 'flipped', 'walls', 'starred'] as const;
export type AlertKind = typeof ALERT_KINDS[number];
export const ALERT_TEXT: Record<AlertKind, string> = {
  line: 'Price crosses a line of yours', big: 'A large trade', swept: 'A sweep', absorbed: 'Absorption', refilled: 'Hidden size', stacked: 'Stacked imbalances', diverged: 'Divergence', spent: 'Exhaustion',
  flipped: 'Delta changes sides on the day', walls: 'A large order pulled or filled', starred: 'Anything in a starred name',
};
export interface Alert { id: string; symbol: string; at: number; kind: AlertKind; title: string; detail: string; tone: 1 | -1 }

const KIND_OF: Record<DeskEventKind, AlertKind> = { absorbed: 'absorbed', diverged: 'diverged', stacked: 'stacked', spent: 'spent', flipped: 'flipped', swept: 'swept', refilled: 'refilled', pulled: 'walls', eaten: 'walls' };
/** At most this many at one look: a burst of them says no more than its first. */
const MOST_AT_ONCE = 4;

interface Heard { view: TapeView; events: readonly DeskEvent[]; price: number; lines: readonly number[]; kinds: Record<AlertKind, boolean>; lots: number; scan: ScanFile | null; starred: ReadonlySet<string> }

/** Lots that make a trade a large one when the reader names no figure: that of the day's fifteenth largest. */
export const largeFrom = (view: Pick<TapeView, 'big' | 'lot'>) => { const sizes = view.big.map(print => print[2]).sort((a, b) => b - a); return Math.max(2, Math.round((sizes[14] ?? sizes.at(-1) ?? 0) / view.lot)); };

/** One watch for each desk. What is there when a name is opened, or when the trades first come in, is taken as known. */
export function deskAlerts() {
  let key = '';
  let at = 0;
  let price = 0;
  let known = new Set<string>();
  let scanned: Set<string> | null = null;
  let scanSession = '';
  return {
    hear({ view, events, price: now, lines, kinds, lots, scan, starred }: Heard): Alert[] {
      const { symbol } = view;
      const out: Alert[] = [];
      if (scan && !scan.pending) {
        const ids = scan.events.map(event => `${event.s}|${event.kind}|${event.at}|${event.price}`);
        if (scanned && scanSession === scan.session && kinds.starred) {
          scan.events.forEach((event, i) => { if (!scanned!.has(ids[i]) && starred.has(event.s) && event.s !== symbol) out.push({ id: ids[i], symbol: event.s, at: event.at, kind: 'starred', title: event.title, detail: event.detail, tone: event.tone }); });
        }
        if (!scanned || scanSession !== scan.session) scanned = new Set();
        for (const id of ids) scanned.add(id);
        scanSession = scan.session;
      }
      if (view.past || !view.minutes.length) { key = ''; return out.slice(0, MOST_AT_ONCE); }
      // Loading every trade brings the whole day's sweeps at once; so does a replay that starts over.
      const mine = `${symbol}|${view.session}|${view.trades ? 'all' : ''}`;
      if (mine !== key || Math.max(view.now, view.recent.at(-1)?.[0] ?? 0) < at - 5_000) {
        key = mine;
        known = new Set(events.map(event => event.id));
        at = view.now;
        price = now;
        return out.slice(0, MOST_AT_ONCE);
      }
      for (const event of events) {
        if (known.has(event.id)) continue;
        known.add(event.id);
        const kind = KIND_OF[event.kind];
        // One read again with new company (a swing seen later, a median moved) is no news by now.
        if (kinds[kind] && view.now - event.at < 20 * 60_000) out.push({ id: `${symbol}|${event.id}`, symbol, at: view.now, kind, title: event.title, detail: event.detail, tone: event.tone });
      }
      if (kinds.line && price > 0 && now !== price) for (const line of lines) {
        if ((price - line) * (now - line) < 0 || (now === line && price !== line)) out.push({ id: `${symbol}|line|${line}|${view.now}`, symbol, at: view.now, kind: 'line', title: `Price ${now > price ? 'rose' : 'fell'} to ${priceText(line)}`, detail: `Now ${priceText(now)}`, tone: now > price ? 1 : -1 });
      }
      if (kinds.big) {
        const least = (lots || largeFrom(view)) * view.lot;
        for (let i = view.recent.length - 1; i >= 0 && view.recent[i][0] > at; i--) {
          const [when, paid, units, side] = view.recent[i];
          const id = `${symbol}|big|${when}|${paid}|${units}`;
          if (units < least || known.has(id)) continue;
          known.add(id);
          out.push({ id, symbol, at: when, kind: 'big', title: `${compact(units / view.lot)} lots ${side >= 0 ? 'bought' : 'sold'} in one trade`, detail: `at ${priceText(paid)}, ${clockSeconds(when)}`, tone: side >= 0 ? 1 : -1 });
        }
      }
      // A trade can carry a later time than the last tick did.
      at = Math.max(view.now, view.recent.at(-1)?.[0] ?? 0);
      // A line the price rests on is not crossed by leaving it the way it came.
      price = now || price;
      return out.slice(0, MOST_AT_ONCE);
    },
  };
}
