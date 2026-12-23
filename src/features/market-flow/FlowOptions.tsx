import { memo, useMemo, useState } from 'react';
import { DownloadSimpleIcon } from '@/assets/svg/icons';
import { CapsuleSegmented } from '@/components/common/CapsuleSegmented';
import { SymbolMark } from '@/components/common/SymbolMark';
import { fmtPrice } from '@/utils/formatters';
import type { ContractMarket } from '../options-scanner/contractScanModel';
import { ChangeText } from './FlowParts';
import { levelText, type MarketFlow } from './marketFlowModel';
import { OPTION_VALUE, optionRows, pickOptions, presetSort, UNUSUAL_CRORE, UNUSUAL_TURNOVER, type OptionFilter, type OptionKey, type OptionPreset, type OptionRow } from './optionsModel';
import { csvOf, saveCsv } from './screenerModel';
import { StarButton } from './StarButton';
import { useWatchlist } from './watchlist';

const LIMIT = 200;
const PRESETS: ReadonlyArray<{ value: OptionPreset; label: string; title: string }> = [
  { value: 'unusual', label: 'Unusual', title: `Traded at least ${UNUSUAL_TURNOVER} times yesterday's open interest, and ₹${UNUSUAL_CRORE} crore or more` },
  { value: 'opened', label: 'Opened', title: 'Most money in new positions' },
  { value: 'closed', label: 'Closed', title: 'Most money in closed positions' },
  { value: 'traded', label: 'Most traded', title: 'Most premium traded' },
];
const SCOPES = [{ value: 'stock', label: 'Stocks' }, { value: 'index', label: 'Indices' }, { value: 'all', label: 'All' }] as const;
const SIDES = [{ value: 'both', label: 'Both' }, { value: 'CE', label: 'Calls' }, { value: 'PE', label: 'Puts' }] as const;
const COLUMNS: ReadonlyArray<{ key: OptionKey; label: string; tip: string }> = [
  { key: 'contract', label: 'Contract', tip: 'Nearest expiry of each name' },
  { key: 'price', label: 'Price ₹', tip: 'Last traded price' },
  { key: 'change', label: 'Change', tip: 'Price since the previous close' },
  { key: 'added', label: 'OI added, lots', tip: 'Open interest since the previous close' },
  { key: 'reading', label: 'Likely', tip: 'Read from price and open interest together: an inference, not a record of who traded' },
  { key: 'addedPct', label: 'OI change', tip: 'Open interest since the previous close, %' },
  { key: 'value', label: 'Added ₹ Cr', tip: 'Added open interest at the last price' },
  { key: 'traded', label: 'Traded ₹ Cr', tip: 'Premium traded today' },
  { key: 'turnover', label: 'Times OI', tip: 'Quantity traded today over yesterday\'s open interest' },
  { key: 'oi', label: 'OI, lots', tip: 'Open interest now' },
  { key: 'distance', label: 'From spot', tip: 'Strike against the spot price' },
];
const whole = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const crore = (value: number) => (Math.abs(value) >= 100 ? whole.format(value) : value.toFixed(1));
const signed = (value: number, text: string) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${text}`;

/** The whole market's options on one list: what is trading far above its usual, and where money is opening and closing. */
export function FlowOptions({ flow, market, past, onOpen }: { flow: MarketFlow; market: ContractMarket; past: boolean; onOpen: (symbol: string) => void }) {
  const watchlist = useWatchlist();
  // Stocks first: a weekly index option trades many times its open interest every day, so there it is not unusual.
  const [filter, setFilter] = useState<Omit<OptionFilter, 'only'>>({ preset: 'unusual', scope: 'stock', side: 'both', text: '' });
  const [sort, setSort] = useState(presetSort('unusual'));
  const [starred, setStarred] = useState(false);
  // The names shown change place every second; the set of them does not.
  const names = flow.stocks.map(stock => stock.symbol).sort().join('|');
  const rows = useMemo(() => optionRows(market, new Set(names.split('|'))), [market, names]);
  const picked = useMemo(() => pickOptions(rows, { ...filter, only: starred ? watchlist : null }, sort), [rows, filter, starred, watchlist, sort]);
  const set = (change: Partial<typeof filter>) => setFilter(held => ({ ...held, ...change }));
  const totals = useMemo(() => {
    const sum = { CE: 0, PE: 0 };
    for (const row of rows) if (filter.scope === 'all' || row.kind === filter.scope) sum[row.side] += row.traded;
    return sum;
  }, [rows, filter.scope]);
  const save = () => saveCsv(`order-flow-options-${flow.date}-${filter.preset}.csv`,
    csvOf([['Symbol', 'Strike', 'Side', ...COLUMNS.slice(1).map(column => column.label)], ...picked.map(row => [row.symbol, row.strike, row.side, ...COLUMNS.slice(1).map(column => OPTION_VALUE[column.key](row))])]));
  return (
    <section className="mf-panel" aria-label="Options">
      <header className="mf-panel__bar">
        <CapsuleSegmented options={PRESETS} value={filter.preset} onChange={preset => { set({ preset }); setSort(presetSort(preset)); }} ariaLabel="Show" groupId="flow-opt-preset" size="page" />
        <CapsuleSegmented options={SCOPES} value={filter.scope} onChange={scope => set({ scope })} ariaLabel="Kind of name" groupId="flow-opt-scope" size="page" />
        <CapsuleSegmented options={SIDES} value={filter.side} onChange={side => set({ side })} ariaLabel="Side" groupId="flow-opt-side" size="page" />
        <input type="search" className="mf-field" value={filter.text} placeholder="Filter names" aria-label="Filter names" onChange={event => set({ text: event.target.value })} />
        <button type="button" className={`mf-btn${starred ? ' is-on' : ''}`} aria-pressed={starred} onClick={() => setStarred(!starred)}>Watchlist {watchlist.size}</button>
        <span className="mf-panel__count" role="status">Traded today: calls ₹{whole.format(totals.CE)} Cr, puts ₹{whole.format(totals.PE)} Cr</span>
        <button type="button" className="mf-btn" disabled={!picked.length} onClick={save}><DownloadSimpleIcon size={14} aria-hidden="true" /> CSV</button>
      </header>
      {past && <p className="mf-panel__hint">Options always show the latest reading; the time machine moves prices only.</p>}
      <div className="mf-table__wrap" tabIndex={0} role="region" aria-label="Option contracts">
        <table className="mf-table is-options">
          <thead>
            <tr>
              {COLUMNS.map(column => (
                <th key={column.key} scope="col" aria-sort={sort.key === column.key ? (sort.down ? 'descending' : 'ascending') : undefined}>
                  <button type="button" title={column.tip} onClick={() => setSort(held => ({ key: column.key, down: held.key === column.key ? !held.down : column.key !== 'contract' && column.key !== 'reading' }))}>
                    {column.label}<i aria-hidden="true">{sort.key === column.key ? (sort.down ? '↓' : '↑') : ''}</i>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{picked.slice(0, LIMIT).map(row => <Row key={row.id} row={row} onOpen={onOpen} />)}</tbody>
        </table>
        {picked.length === 0 && <p className="mf-panel__none">{starred && !watchlist.size ? 'Star a name to keep it here.' : 'No contract fits these filters.'}</p>}
        {picked.length > LIMIT && <p className="mf-panel__none">The first {LIMIT} of {whole.format(picked.length)}. Narrow the filters to see the rest; the CSV has them all.</p>}
      </div>
    </section>
  );
}

const none = <span className="mf-table__no">—</span>;

const Row = memo(function Row({ row, onOpen }: { row: OptionRow; onOpen: (symbol: string) => void }) {
  return (
    <tr onClick={() => onOpen(row.symbol)}>
      <th scope="row">
        <span className="mf-table__id">
          <StarButton symbol={row.symbol} size={14} />
          <SymbolMark symbol={row.symbol} kind={row.kind} size={20} showTitle={false} className="mf-logo" />
          <button type="button" className="mf-table__open" onClick={event => { event.stopPropagation(); onOpen(row.symbol); }}>{row.symbol} {levelText(row.strike)} {row.side}</button>
        </span>
      </th>
      <td>{fmtPrice(row.price)}</td>
      <td><ChangeText value={row.changePct} digits={1} /></td>
      <td>{row.addedLots == null ? none : signed(row.addedLots, whole.format(Math.abs(row.addedLots)))}</td>
      <td className={`is-text is-${row.reading?.lean ?? 'flat'}`}>{row.reading?.text ?? none}</td>
      <td><ChangeText value={row.addedPct} digits={0} neutral /></td>
      <td>{row.addedValue == null ? none : signed(row.addedValue, crore(Math.abs(row.addedValue)))}</td>
      <td>{crore(row.traded)}</td>
      <td>{row.turnover == null ? none : `${row.turnover.toFixed(1)}×`}</td>
      <td>{whole.format(row.oiLots)}</td>
      <td><ChangeText value={row.distancePct} digits={1} neutral /></td>
    </tr>
  );
}, (a, b) => a.onOpen === b.onOpen && a.row.id === b.row.id && a.row.price === b.row.price && a.row.oiLots === b.row.oiLots && a.row.traded === b.row.traded && a.row.distancePct === b.row.distancePct);
