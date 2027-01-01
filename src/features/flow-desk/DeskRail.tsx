import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { SymbolMark } from '@/components/common/SymbolMark';
import type { FlowTotal } from '@/lib/orderFlow';
import { ChangeText } from '../market-flow/FlowParts';
import type { FlowStock } from '../market-flow/marketFlowModel';
import { deltaShare, pct } from './deskText';

const SORTS = [{ value: 'flow', label: 'Delta' }, { value: 'move', label: 'Move' }, { value: 'name', label: 'A–Z' }] as const;
type Sort = typeof SORTS[number]['value'];

/** Every name with who led it today: pick one to open it on the desk. */
export function DeskRail({ stocks, totals, symbol, onPick, watchlist }: { stocks: readonly FlowStock[]; totals: ReadonlyMap<string, FlowTotal>; symbol: string; onPick: (symbol: string) => void; watchlist: ReadonlySet<string> }) {
  const [text, setText] = useState('');
  const [sort, setSort] = useState<Sort>('flow');
  const rows = useMemo(() => {
    const query = text.trim().toLowerCase();
    const share = (stock: FlowStock) => { const held = totals.get(stock.symbol); return held ? deltaShare(...held.day) : 0; };
    const key = { flow: (a: FlowStock, b: FlowStock) => share(b) - share(a), move: (a: FlowStock, b: FlowStock) => (b.changePct ?? -99) - (a.changePct ?? -99), name: (a: FlowStock, b: FlowStock) => a.symbol.localeCompare(b.symbol) }[sort];
    return stocks.filter(stock => !query || stock.symbol.toLowerCase().includes(query) || stock.name.toLowerCase().includes(query))
      .map(stock => ({ stock, share: totals.has(stock.symbol) ? share(stock) : null }))
      // Indices and starred names first, then the order asked for.
      .sort((a, b) => Number(b.stock.kind === 'index') - Number(a.stock.kind === 'index') || Number(watchlist.has(b.stock.symbol)) - Number(watchlist.has(a.stock.symbol)) || key(a.stock, b.stock));
  }, [stocks, totals, text, sort, watchlist]);
  // The name on the desk stays in sight when it was picked elsewhere.
  const list = useRef<HTMLUListElement>(null);
  // The order settles as the board and the totals come in, and not after: later changes of rank leave the reader's place alone.
  const known = totals.size + rows.length;
  useEffect(() => { list.current?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest' }); }, [symbol, sort, known]);
  return (
    <nav className="mf-rail2" aria-label="Names">
      <input type="search" className="mf-field" value={text} placeholder="Filter names" aria-label="Filter names" onChange={event => setText(event.target.value)} />
      <div className="mf-chips" role="group" aria-label="Order of names">{SORTS.map(item => <button key={item.value} type="button" className={sort === item.value ? 'is-on' : ''} aria-pressed={sort === item.value} onClick={() => setSort(item.value)}>{item.label}</button>)}</div>
      <ul ref={list}>{rows.map(({ stock, share }) => <Name key={stock.symbol} stock={stock} share={share} on={stock.symbol === symbol} onPick={onPick} />)}</ul>
    </nav>
  );
}

/** The share at which a bar is full: a day rarely leans further. */
const FULL = 12;
const Name = memo(function Name({ stock, share, on, onPick }: { stock: FlowStock; share: number | null; on: boolean; onPick: (symbol: string) => void }) {
  return (
    <li>
      <button type="button" className={on ? 'is-on' : ''} aria-current={on ? 'true' : undefined} onClick={() => onPick(stock.symbol)} title={`${stock.name}: buys less sells ${share == null ? 'not read yet' : `${pct(share)} of the volume`}`}>
        <SymbolMark symbol={stock.symbol} kind={stock.kind} size={18} showTitle={false} className="mf-logo" />
        <b>{stock.symbol}</b><ChangeText value={stock.changePct} />
        <span className={`mf-rail2__lean is-${(share ?? 0) >= 0 ? 'up' : 'down'}`} style={{ '--share': `${Math.min(50, (Math.abs(share ?? 0) / FULL) * 50).toFixed(1)}%` } as React.CSSProperties} aria-hidden="true"><i /></span>
        <small>{share == null ? '—' : pct(share)}</small>
      </button>
    </li>
  );
});
