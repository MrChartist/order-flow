import { memo, useMemo, useState } from 'react';
import { SymbolMark } from '@/components/common/SymbolMark';
import type { ScanEvent, ScanFile } from '@/lib/orderFlow';
import { clockOf, type FlowStock } from '../market-flow/marketFlowModel';
import { StarButton } from '../market-flow/StarButton';
import { EVENT_LABEL } from './events';
import { priceText } from './deskText';

const KINDS = ['absorbed', 'diverged', 'spent', 'stacked', 'flipped', 'block'] as const;
type Kind = typeof KINDS[number];
const LABEL: Record<Kind, string> = { absorbed: EVENT_LABEL.absorbed, diverged: EVENT_LABEL.diverged, spent: EVENT_LABEL.spent, stacked: EVENT_LABEL.stacked, flipped: EVENT_LABEL.flipped, block: 'Large trade' };
const SHOWN = 200;

/** Order-flow moments across every name, newest first: what to look at next. A press opens the name at that moment. */
export function ScanPane({ scan, stocks, starred, modelled, onOpen }: { scan: ScanFile | null; stocks: readonly FlowStock[]; starred: ReadonlySet<string>; modelled: boolean; onOpen: (symbol: string, at: number) => void }) {
  const [kind, setKind] = useState<Kind | 'all'>('all');
  const [side, setSide] = useState<0 | 1 | -1>(0);
  const [mine, setMine] = useState(false);
  const known = useMemo(() => new Map(stocks.map(stock => [stock.symbol, stock])), [stocks]);
  const base = useMemo(() => (scan?.events ?? []).filter(event => known.has(event.s) && (!mine || starred.has(event.s)) && (!side || event.tone === side)), [scan, known, mine, starred, side]);
  const rows = useMemo(() => (kind === 'all' ? base : base.filter(event => event.kind === kind)), [base, kind]);
  const count = (of: Kind) => base.reduce((sum, event) => sum + Number(event.kind === of), 0);
  // What gathers in one name within the hour says more than any one of them.
  const busiest = useMemo(() => {
    const from = (scan?.at ?? 0) - 60 * 60_000;
    const sums = new Map<string, { buy: number; sell: number }>();
    for (const event of base) { if (event.at < from) continue; const held = sums.get(event.s) ?? { buy: 0, sell: 0 }; if (event.tone > 0) held.buy++; else held.sell++; sums.set(event.s, held); }
    return [...sums].map(([symbol, held]) => ({ symbol, ...held, lean: held.buy - held.sell })).filter(item => item.buy + item.sell >= 2 && item.lean).sort((a, b) => Math.abs(b.lean) - Math.abs(a.lean) || b.buy + b.sell - a.buy - a.sell).slice(0, 10);
  }, [base, scan?.at]);
  return (
    <section className="mf-scan" aria-label="Order-flow scanner">
      <header>
        <h3>What just happened, in every name?</h3>
        {modelled && <b className="mf-fc__grade">Modelled trades</b>}
        {scan && scan.pending > 0 && <span role="status">{scan.pending} names still being read</span>}
        <span className="mf-scan__note">Five-minute bars, by fixed rules. Not advice.</span>
      </header>
      <div className="mf-scan__bar">
        <div className="mf-chips" role="group" aria-label="Kind">
          <button type="button" className={kind === 'all' ? 'is-on' : ''} aria-pressed={kind === 'all'} onClick={() => setKind('all')}>All {base.length}</button>
          {KINDS.map(item => <button key={item} type="button" className={kind === item ? 'is-on' : ''} aria-pressed={kind === item} onClick={() => setKind(item)}>{LABEL[item]} {count(item)}</button>)}
        </div>
        <div className="mf-chips" role="group" aria-label="Side">
          {([[0, 'Both sides'], [1, 'For buyers'], [-1, 'For sellers']] as const).map(([value, text]) => <button key={value} type="button" className={side === value ? 'is-on' : ''} aria-pressed={side === value} onClick={() => setSide(value)}>{text}</button>)}
          <button type="button" className={mine ? 'is-on' : ''} aria-pressed={mine} onClick={() => setMine(!mine)}>Starred {starred.size}</button>
        </div>
      </div>
      {busiest.length > 0 && <p className="mf-scan__busy"><span>Most in the last hour</span>{busiest.map(item => <button key={item.symbol} type="button" className={item.lean > 0 ? 'is-up' : 'is-down'} onClick={() => onOpen(item.symbol, scan!.at - 5 * 60_000)} title={`${item.buy} for buyers, ${item.sell} for sellers`}><b>{item.symbol}</b>{item.lean > 0 ? `${item.buy} for buyers` : `${item.sell} for sellers`}</button>)}</p>}
      <ol tabIndex={0} aria-label="Moments, newest first">
        {rows.slice(0, SHOWN).map(event => <Moment key={`${event.s}|${event.kind}|${event.at}|${event.price}`} event={event} stock={known.get(event.s)!} onOpen={onOpen} />)}
        {!rows.length && <li className="mf-panel__none">{!scan || scan.pending ? 'Reading every name’s tape…' : mine && !starred.size ? 'Star a name to follow it here.' : 'Nothing of this kind yet.'}</li>}
        {rows.length > SHOWN && <li className="mf-panel__none">The latest {SHOWN} of {rows.length}. Choose a kind to see further back.</li>}
      </ol>
    </section>
  );
}

const Moment = memo(function Moment({ event, stock, onOpen }: { event: ScanEvent; stock: FlowStock; onOpen: (symbol: string, at: number) => void }) {
  return (
    <li className={event.tone > 0 ? 'is-up' : 'is-down'}>
      <button type="button" onClick={() => onOpen(event.s, event.at)}>
        <time>{clockOf(event.at)}</time>
        <SymbolMark symbol={event.s} kind={stock.kind} size={20} showTitle={false} className="mf-logo" />
        <b>{event.s}</b>
        <span className="mf-scan__what"><strong>{event.title}</strong><small>{event.detail}</small></span>
        <em>{priceText(event.price)}</em>
      </button>
      <StarButton symbol={event.s} size={13} />
    </li>
  );
});
