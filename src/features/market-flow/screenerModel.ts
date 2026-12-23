import type { FlowBucket, FlowStock } from './marketFlowModel';
import { buildUpText } from './FlowParts';

export type ScreenKey = 'symbol' | 'price' | 'change' | 'oi' | 'buildUp' | 'conviction' | 'pressure' | 'vwap' | 'pcr' | 'support' | 'resistance' | 'maxPain' | 'move' | 'iv';
export interface ScreenColumn {
  key: ScreenKey;
  label: string;
  tip: string;
  /** The figure the column sorts and exports on; null sorts last either way. */
  value: (stock: FlowStock) => number | string | null;
}

export const priceOf = (stock: FlowStock) => stock.fut?.price ?? stock.spot;
export const heldChecks = (stock: FlowStock) => stock.checks.filter(check => check.pass).length;
/** How far the future trades from its session's average price, %. */
export const vwapGap = (stock: FlowStock) => (stock.live?.vwap ? (priceOf(stock) / stock.live.vwap - 1) * 100 : null);

export const COLUMNS: readonly ScreenColumn[] = [
  { key: 'symbol', label: 'Symbol', tip: 'The underlying', value: stock => stock.symbol },
  { key: 'price', label: 'Future ₹', tip: 'The near-month future (the spot until it is read)', value: priceOf },
  { key: 'change', label: 'Change', tip: 'The future over the chosen window', value: stock => stock.changePct },
  { key: 'oi', label: 'OI change', tip: 'Open interest over the chosen window, every listed month', value: stock => stock.oiChangePct },
  { key: 'buildUp', label: 'Build-up', tip: 'How open interest moved with the price', value: stock => (stock.buildUp ? buildUpText(stock) : null) },
  { key: 'conviction', label: 'Checks', tip: 'How many of the reading\'s checks hold', value: stock => (stock.checks.length ? heldChecks(stock) : null) },
  { key: 'pressure', label: 'Buyers', tip: 'Buyers\' share of the quantity traded since the server began listening, estimated from each trade\'s place against the bid and ask', value: stock => (stock.live?.buyShare != null ? stock.live.buyShare * 100 : null) },
  { key: 'vwap', label: 'From VWAP', tip: 'The future against its average traded price today', value: vwapGap },
  { key: 'pcr', label: 'PCR', tip: 'Put open interest over call open interest, nearest expiry', value: stock => stock.options.pcr },
  { key: 'support', label: 'Support', tip: 'The strike at or below spot with the most put open interest', value: stock => stock.support?.strike ?? null },
  { key: 'resistance', label: 'Resistance', tip: 'The strike at or above spot with the most call open interest', value: stock => stock.resistance?.strike ?? null },
  { key: 'maxPain', label: 'Max pain', tip: 'The strike where option buyers as a whole would be paid least at expiry', value: stock => stock.insight?.maxPain ?? null },
  { key: 'move', label: 'Priced in', tip: 'The at-the-money call and put together, as % of spot: the move the options price in by expiry', value: stock => stock.insight?.expectedMovePct ?? null },
  { key: 'iv', label: 'ATM IV', tip: 'Implied volatility a year, estimated from the at-the-money call and put', value: stock => stock.insight?.atmIv ?? null },
];

export interface ScreenFilter { text: string; bucket: FlowBucket | 'all'; sector: string; starred: boolean }
export interface ScreenSort { key: ScreenKey; down: boolean }

export function screen(stocks: readonly FlowStock[], filter: ScreenFilter, sort: ScreenSort, watchlist: ReadonlySet<string>): FlowStock[] {
  const text = filter.text.trim().toLowerCase();
  const column = COLUMNS.find(item => item.key === sort.key) ?? COLUMNS[0];
  return stocks
    .filter(stock => (!filter.starred || watchlist.has(stock.symbol)) && (filter.bucket === 'all' || stock.buildUp === filter.bucket) && (!filter.sector || stock.sector === filter.sector)
      && (!text || stock.symbol.toLowerCase().includes(text) || stock.name.toLowerCase().includes(text)))
    .map(stock => ({ stock, value: column.value(stock) }))
    .sort((a, b) => {
      if (a.value == null || b.value == null) return Number(a.value == null) - Number(b.value == null) || a.stock.symbol.localeCompare(b.stock.symbol);
      const order = typeof a.value === 'string' ? a.value.localeCompare(String(b.value)) : a.value - Number(b.value);
      return (sort.down ? -order : order) || a.stock.symbol.localeCompare(b.stock.symbol);
    })
    .map(item => item.stock);
}

type Cell = number | string | null;
/** Rows as CSV, plain figures. */
export function csvOf(rows: ReadonlyArray<readonly Cell[]>): string {
  const cell = (value: Cell) => (value == null ? '' : typeof value === 'number' ? String(Math.round(value * 100) / 100) : /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
  return rows.map(row => row.map(cell).join(',')).join('\n');
}
export const toCsv = (stocks: readonly FlowStock[]): string =>
  csvOf([['Name', 'Sector', ...COLUMNS.map(column => column.label)], ...stocks.map(stock => [stock.name, stock.sectorLabel, ...COLUMNS.map(column => column.value(stock))])]);

export function saveCsv(name: string, text: string) {
  // The mark tells a spreadsheet the file is UTF-8 (₹).
  const url = URL.createObjectURL(new Blob(['\uFEFF', text], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
