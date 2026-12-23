import { memo, useMemo, useState } from 'react';
import { DownloadSimpleIcon } from '@/assets/svg/icons';
import { CapsuleSegmented } from '@/components/common/CapsuleSegmented';
import { SymbolMark } from '@/components/common/SymbolMark';
import { fmtPrice } from '@/utils/formatters';
import { buildUpText, ChangeText, DotMeter, TickFlash } from './FlowParts';
import { levelText, type FlowBucket, type FlowStock, type MarketFlow } from './marketFlowModel';
import { COLUMNS, priceOf, screen, toCsv, vwapGap, type ScreenFilter, type ScreenSort } from './screenerModel';
import { StarButton } from './StarButton';
import { useWatchlist } from './watchlist';

const BUCKETS: ReadonlyArray<{ value: FlowBucket | 'all'; label: string }> = [
  { value: 'all', label: 'All' }, { value: 'LONG_BUILD', label: 'Long build-up' }, { value: 'SHORT_COVER', label: 'Short covering' },
  { value: 'SHORT_BUILD', label: 'Short build-up' }, { value: 'LONG_UNWIND', label: 'Long unwinding' },
];

function save(flow: MarketFlow, rows: readonly FlowStock[]) {
  // The mark tells a spreadsheet the file is UTF-8 (₹).
  const url = URL.createObjectURL(new Blob(['\uFEFF', toCsv(rows)], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `order-flow-${flow.date}-${flow.window}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Every name as a row: sort on any figure, narrow by build-up, sector or watchlist, take it away as CSV. */
export function FlowScreener({ flow, onOpen }: { flow: MarketFlow; onOpen: (symbol: string) => void }) {
  const watchlist = useWatchlist();
  const [filter, setFilter] = useState<ScreenFilter>({ text: '', bucket: 'all', sector: '', starred: false });
  const [sort, setSort] = useState<ScreenSort>({ key: 'change', down: true });
  const rows = useMemo(() => screen(flow.stocks, filter, sort, watchlist), [flow.stocks, filter, sort, watchlist]);
  const set = (change: Partial<ScreenFilter>) => setFilter(held => ({ ...held, ...change }));
  const options = useMemo(() => BUCKETS.map(item => ({ ...item, count: item.value === 'all' ? flow.stocks.length : flow.buckets[item.value].length })), [flow]);
  return (
    <section className="mf-panel" aria-label="Screener">
      <header className="mf-panel__bar">
        <CapsuleSegmented options={options} value={filter.bucket} onChange={bucket => set({ bucket })} ariaLabel="Build-up" groupId="flow-screen-bucket" size="page" />
        <input type="search" className="mf-field" value={filter.text} placeholder="Filter names" aria-label="Filter names" onChange={event => set({ text: event.target.value })} />
        <select className="mf-field" value={filter.sector} aria-label="Sector" onChange={event => set({ sector: event.target.value })}>
          <option value="">Every sector</option>
          {[...flow.sectors].sort((a, b) => a.label.localeCompare(b.label)).map(sector => <option key={sector.id} value={sector.id}>{sector.label}</option>)}
        </select>
        <button type="button" className={`mf-btn${filter.starred ? ' is-on' : ''}`} aria-pressed={filter.starred} onClick={() => set({ starred: !filter.starred })}>Watchlist {watchlist.size}</button>
        <span className="mf-panel__count" role="status">{rows.length} of {flow.stocks.length}</span>
        <button type="button" className="mf-btn" disabled={!rows.length} onClick={() => save(flow, rows)}><DownloadSimpleIcon size={14} aria-hidden="true" /> CSV</button>
      </header>
      <div className="mf-table__wrap" tabIndex={0} role="region" aria-label="Every underlying">
        <table className="mf-table">
          <thead>
            <tr>
              {COLUMNS.map(column => (
                <th key={column.key} scope="col" aria-sort={sort.key === column.key ? (sort.down ? 'descending' : 'ascending') : undefined}>
                  <button type="button" title={column.tip}
                    onClick={() => setSort(held => ({ key: column.key, down: held.key === column.key ? !held.down : column.key !== 'symbol' && column.key !== 'buildUp' }))}>
                    {column.label}<i aria-hidden="true">{sort.key === column.key ? (sort.down ? '↓' : '↑') : ''}</i>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{rows.map(stock => <Row key={stock.symbol} stock={stock} onOpen={onOpen} />)}</tbody>
        </table>
        {rows.length === 0 && <p className="mf-panel__none">{filter.starred && !watchlist.size ? 'Star a name to keep it here.' : 'No name fits these filters.'}</p>}
      </div>
    </section>
  );
}

const figure = (value: number | null | undefined, digits = 2, unit = '') => (value == null ? <span className="mf-table__no">—</span> : `${value.toFixed(digits)}${unit}`);

const Row = memo(function Row({ stock, onOpen }: { stock: FlowStock; onOpen: (symbol: string) => void }) {
  const buyers = stock.live?.buyShare;
  return (
    <tr className={`is-${stock.side ?? 'flat'}`} onClick={() => onOpen(stock.symbol)}>
      <th scope="row">
        <span className="mf-table__id">
          <StarButton symbol={stock.symbol} size={14} />
          <SymbolMark symbol={stock.symbol} kind={stock.kind} size={20} showTitle={false} className="mf-logo" />
          <button type="button" className="mf-table__open" title={stock.name} onClick={event => { event.stopPropagation(); onOpen(stock.symbol); }}>{stock.symbol}</button>
        </span>
      </th>
      <td>{fmtPrice(priceOf(stock))}</td>
      <td className="mf-table__change"><TickFlash value={stock.changePct} /><ChangeText value={stock.changePct} /></td>
      <td><ChangeText value={stock.oiChangePct} neutral /></td>
      <td className={`is-text mf-tone is-${stock.side ?? 'flat'}`}>{buildUpText(stock)}</td>
      <td><DotMeter checks={stock.checks} /></td>
      <td>{buyers == null ? figure(null) : <Share value={buyers} />}</td>
      <td><ChangeText value={vwapGap(stock)} /></td>
      <td>{figure(stock.options.pcr)}</td>
      <td>{stock.support ? levelText(stock.support.strike) : figure(null)}</td>
      <td>{stock.resistance ? levelText(stock.resistance.strike) : figure(null)}</td>
      <td>{stock.insight?.maxPain != null ? levelText(stock.insight.maxPain) : figure(null)}</td>
      <td>{stock.insight?.expectedMovePct != null ? `±${stock.insight.expectedMovePct.toFixed(1)}%` : figure(null)}</td>
      <td>{figure(stock.insight?.atmIv, 1, '%')}</td>
    </tr>
  );
});

/** Buyers against sellers as one split bar with the buyers' figure. */
export function Share({ value }: { value: number }) {
  return <span className="mf-share"><i style={{ '--buy': `${(value * 100).toFixed(1)}%` } as React.CSSProperties} aria-hidden="true" />{Math.round(value * 100)}%</span>;
}
