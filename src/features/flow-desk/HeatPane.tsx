import { memo, useMemo, useState } from 'react';
import type { FlowTotal } from '@/lib/orderFlow';
import { CapsuleSegmented } from '@/components/common/CapsuleSegmented';
import { clockOf, type FlowStock } from '../market-flow/marketFlowModel';
import { useBox } from '../market-flow/useBox';
import { deltaShare, pct, signed } from './deskText';

const QUARTER = 15 * 60_000;
/** The lean at which a cell is at its deepest: a quarter of an hour seldom goes further. */
const FULL = 45;
/** Whole points of a share; nought has no sign. */
const whole = (share: number) => { const points = Math.round(share); return points > 0 ? `+${points}` : points < 0 ? `−${-points}` : '0'; };
type Order = 'delta' | 'late' | 'sector';
const ORDERS: Array<{ value: Order; label: string; title: string }> = [
  { value: 'delta', label: 'Most bought', title: 'By the day’s delta, as a share of volume' }, { value: 'late', label: 'Lately', title: 'By the last three quarters of an hour' }, { value: 'sector', label: 'By sector', title: 'Sectors together, the most bought first' },
];

interface Row { symbol: string; name: string; shares: Array<number | null>; lots: number[]; day: number; late: number; sector: string; head?: boolean }

/** Each quarter of an hour as a share of its own volume, from the two running sums. */
export function quartersOf(run: readonly number[], vol: readonly number[]): { shares: Array<number | null>; lots: number[] } {
  const lots = run.map((value, i) => value - (run[i - 1] ?? 0));
  return { lots, shares: lots.map((value, i) => { const traded = vol[i] - (vol[i - 1] ?? 0); return traded > 0 ? (value / traded) * 100 : null; }) };
}

export function heatRows(stocks: readonly FlowStock[], totals: ReadonlyMap<string, FlowTotal>, order: Order): Row[] {
  const rows: Row[] = [];
  const sums = new Map<string, { run: number[]; vol: number[] }>();
  for (const stock of stocks) {
    const total = totals.get(stock.symbol);
    if (!total?.vol?.length) continue;
    const { shares, lots } = quartersOf(total.run, total.vol);
    const end = total.run.length - 1;
    const from = end - 3;
    const late = total.vol[end] - (total.vol[from] ?? 0);
    rows.push({ symbol: stock.symbol, name: stock.name, shares, lots, day: deltaShare(...total.day), late: late > 0 ? ((total.run[end] - (total.run[from] ?? 0)) / late) * 100 : 0, sector: stock.kind === 'index' ? 'Indices' : stock.sectorLabel || 'Other' });
    // Sectors add up in rupees: lots of different names do not.
    const held = sums.get(rows.at(-1)!.sector) ?? { run: [], vol: [] };
    const worth = total.price * stock.lot;
    total.run.forEach((value, i) => { held.run[i] = (held.run[i] ?? 0) + value * worth; held.vol[i] = (held.vol[i] ?? 0) + total.vol![i] * worth; });
    sums.set(rows.at(-1)!.sector, held);
  }
  if (order === 'delta') return rows.sort((a, b) => b.day - a.day);
  if (order === 'late') return rows.sort((a, b) => b.late - a.late);
  const heads = [...sums].map(([sector, { run, vol }]): Row => ({ symbol: sector, name: sector, head: true, sector, lots: [], shares: quartersOf(run, vol).shares, day: vol.at(-1) ? (run.at(-1)! / vol.at(-1)!) * 100 : 0, late: 0 })).sort((a, b) => b.day - a.day);
  return heads.flatMap(head => [head, ...rows.filter(row => row.sector === head.sector).sort((a, b) => b.day - a.day)]);
}

/** Who led each name, quarter of an hour by quarter of an hour: a turn in the whole market, or in one sector, shows as a change of colour. */
export function HeatPane({ stocks, totals, symbol, open, modelled, pending, onPick }: { stocks: readonly FlowStock[]; totals: ReadonlyMap<string, FlowTotal>; symbol: string; open: number; modelled: boolean; pending: number; onPick: (symbol: string) => void }) {
  const [order, setOrder] = useState<Order>('delta');
  const [hostRef, box] = useBox<HTMLDivElement>();
  const rows = useMemo(() => heatRows(stocks, totals, order), [stocks, totals, order]);
  const slots = Math.max(1, ...rows.map(row => row.shares.length));
  const names = (box.width || 800) < 560 ? 92 : 128;
  const figures = ((box.width || 800) - names - 62) / slots >= 27;
  return (
    <section className="mf-heat" aria-label="Delta by quarter of an hour" style={{ '--slots': slots, '--names': `${names}px` } as React.CSSProperties}>
      <header>
        <h3>Who led, quarter hour by quarter hour?</h3>
        {modelled && <b className="mf-fc__grade">Modelled trades</b>}
        {pending > 0 && <span role="status">{pending} names still being read</span>}
        <span className="mf-heat__key" aria-hidden="true">Sold<i />Bought</span>
        <CapsuleSegmented options={ORDERS} value={order} onChange={setOrder} ariaLabel="Order of names" groupId="flow-heat-order" size="page" />
      </header>
      <div className="mf-heat__scroll" ref={hostRef} tabIndex={0} role="group" aria-label="Names, one a row">
        <div className="mf-heat__row mf-heat__head" aria-hidden="true"><span>Delta, % of volume</span>{Array.from({ length: slots }, (_, i) => <small key={i}>{i % (figures ? 2 : 4) === 0 ? clockOf(open + i * QUARTER) : ''}</small>)}<b>Day</b></div>
        {rows.map(row => <HeatRow key={`${row.head ? 'sector|' : ''}${row.symbol}`} row={row} sign={row.shares.map(share => (share == null ? '' : share.toFixed(0))).join()} slots={slots} figures={figures} open={open} on={row.symbol === symbol} onPick={onPick} />)}
        {!rows.length && <p className="mf-panel__none">{pending ? 'Reading the tapes…' : 'Nothing has traded yet.'}</p>}
      </div>
    </section>
  );
}

/** Drawn again only when a figure in it has changed (`sign`). */
const HeatRow = memo(function HeatRow({ row, slots, figures, open, on, onPick }: { row: Row; sign: string; slots: number; figures: boolean; open: number; on: boolean; onPick: (symbol: string) => void }) {
  const cells = Array.from({ length: slots }, (_, i) => {
    const share = row.shares[i];
    if (share == null) return <i key={i} />;
    const deep = Math.min(1, Math.abs(share) / FULL);
    return <i key={i} className={`is-${share >= 0 ? 'up' : 'down'}`} style={{ '--deep': deep.toFixed(2) } as React.CSSProperties} title={`${row.name}, ${clockOf(open + i * QUARTER)}: ${pct(share)} of volume${row.lots.length ? `, ${signed(row.lots[i])} lots` : ''}`}>{figures ? whole(share) : ''}</i>;
  });
  const day = <b className={row.day >= 0 ? 'is-up' : 'is-down'}>{pct(row.day)}</b>;
  if (row.head) return <div className="mf-heat__row is-sector"><span>{row.name}</span>{cells}{day}</div>;
  return <button type="button" className={`mf-heat__row${on ? ' is-on' : ''}`} onClick={() => onPick(row.symbol)} aria-label={`${row.name}: day ${pct(row.day)} of volume`}><span>{row.symbol}</span>{cells}{day}</button>;
}, (a, b) => a.sign === b.sign && a.slots === b.slots && a.figures === b.figures && a.on === b.on && a.onPick === b.onPick && a.row.day === b.row.day && a.open === b.open);
