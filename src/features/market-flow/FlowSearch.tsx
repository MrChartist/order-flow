import { useMemo, useState } from 'react';
import { SymbolMark } from '@/components/common/SymbolMark';
import { useDialog } from '@/components/common/useDialog';
import { MagnifyingGlassIcon } from '@/assets/svg/icons';
import { buildUpText, ChangeText } from './FlowParts';
import type { FlowStock } from './marketFlowModel';
import { inUniverse } from './nifty50';

interface FlowSearchProps {
  stocks: readonly FlowStock[];
  watchlist: ReadonlySet<string>;
  onPick: (symbol: string) => void;
  onClose: () => void;
}

/** Best first: the symbol itself, its start, a word of the name, anywhere. */
function score(stock: FlowStock, query: string): number {
  const symbol = stock.symbol.toLowerCase();
  const name = stock.name.toLowerCase();
  if (symbol === query) return 0;
  if (symbol.startsWith(query)) return 1;
  if (name.split(/[\s&.-]+/).some(word => word.startsWith(query))) return 2;
  if (symbol.includes(query) || name.includes(query)) return 3;
  if (stock.sectorLabel.toLowerCase().includes(query)) return 4;
  return 9;
}

export function searchStocks(stocks: readonly FlowStock[], text: string, watchlist: ReadonlySet<string>, limit = 9): FlowStock[] {
  const query = text.trim().toLowerCase();
  const moved = (stock: FlowStock) => Math.abs(stock.changePct ?? 0);
  if (!query) return [...stocks].sort((a, b) => Number(watchlist.has(b.symbol)) - Number(watchlist.has(a.symbol)) || moved(b) - moved(a)).slice(0, limit);
  return stocks.map(stock => ({ stock, rank: score(stock, query) })).filter(item => item.rank < 9)
    
    // Among equals the NIFTY 50 first: "hdfc" is the bank before its fund house.
    .sort((a, b) => a.rank - b.rank || Number(inUniverse(b.stock.symbol, 'nifty50')) - Number(inUniverse(a.stock.symbol, 'nifty50')) || a.stock.symbol.length - b.stock.symbol.length || moved(b.stock) - moved(a.stock)).slice(0, limit).map(item => item.stock);
}

/** Ctrl/⌘ K or /: any name on the board in a few keys. */
export function FlowSearch({ stocks, watchlist, onPick, onClose }: FlowSearchProps) {
  const ref = useDialog<HTMLDivElement>(true, onClose, { dismissOutside: true });
  const [text, setText] = useState('');
  const [at, setAt] = useState(0);
  const found = useMemo(() => searchStocks(stocks, text, watchlist), [stocks, text, watchlist]);
  const on = Math.min(at, Math.max(0, found.length - 1));
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); if (found.length) setAt((on + (event.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length); }
    if (event.key === 'Enter' && found[on]) { event.preventDefault(); onPick(found[on].symbol); }
  };
  return (
    <div className="mf-veil is-top">
      <div className="mf-search" ref={ref} role="dialog" aria-modal="true" aria-label="Find a stock or index" tabIndex={-1}>
        <label className="mf-search__field">
          <MagnifyingGlassIcon size={16} aria-hidden="true" />
          <input type="text" value={text} placeholder="Symbol, company or sector" aria-label="Symbol, company or sector" role="combobox" aria-expanded="true" aria-controls="mf-search-list"
            aria-activedescendant={found[on] ? `mf-search-${found[on].symbol}` : undefined} autoComplete="off" spellCheck={false}
            onChange={event => { setText(event.target.value); setAt(0); }} onKeyDown={onKeyDown} />
          <kbd>Esc</kbd>
        </label>
        <ul id="mf-search-list" role="listbox" aria-label="Matches">
          {found.map((stock, i) => (
            <li key={stock.symbol} id={`mf-search-${stock.symbol}`} role="option" aria-selected={i === on} className={i === on ? 'is-on' : ''}
              onPointerMove={() => setAt(i)} onClick={() => onPick(stock.symbol)}>
              <SymbolMark symbol={stock.symbol} kind={stock.kind} size={24} showTitle={false} className="mf-logo" />
              <span className="mf-search__id"><b>{stock.symbol}</b><small>{stock.name}</small></span>
              <small className="mf-search__bu">{buildUpText(stock)}</small>
              <ChangeText value={stock.changePct} />
            </li>
          ))}
        </ul>
        {found.length === 0 && <p className="mf-search__none">Nothing on the board matches “{text}”.</p>}
      </div>
    </div>
  );
}
