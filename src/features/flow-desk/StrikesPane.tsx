import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ContractSeries } from '../options-scanner/contractScanModel';
import { compactUnits, levelText, type FlowStock } from '../market-flow/marketFlowModel';
import { useBox } from '../market-flow/useBox';
import { gammaReading, type StrikeRow } from './gamma';

const ROW = 24;
const AROUND = 16;
const HEAD = 30;

/** The option chain as a price ladder: where positions stand, what was added, and how hedging leans at each strike. */
export function StrikesPane({ series, stock }: { series: ContractSeries | null; stock: FlowStock }) {
  const [hostRef, box] = useBox<HTMLDivElement>();
  const scroller = useRef<HTMLDivElement | null>(null);
  const attach = useCallback((node: HTMLDivElement | null) => { scroller.current = node; hostRef(node); }, [hostRef]);
  const [over, setOver] = useState<number | null>(null);
  const reading = useMemo(() => (series ? gammaReading(series) : null), [series]);
  const rows = useMemo(() => {
    if (!reading) return [];
    const near = reading.rows.reduce((best, row, i) => (Math.abs(row.strike - reading.spot) < Math.abs(reading.rows[best].strike - reading.spot) ? i : best), 0);
    return reading.rows.slice(Math.max(0, near - AROUND), near + AROUND + 1).reverse();
  }, [reading]);
  // Opens on the strikes at spot, which stand in the middle of the list.
  const ready = rows.length > 0 && box.height > 0;
  useLayoutEffect(() => { const node = scroller.current; if (node && ready) node.scrollTop = (node.scrollHeight - node.clientHeight) / 2; }, [stock.symbol, ready]);
  if (!reading || !rows.length) return <p className="mf-panel__none">No option chain for {stock.symbol}.</p>;

  const width = Math.max(320, box.width || 800);
  const small = width < 620;
  const height = rows.length * ROW + 12;
  const parts = small ? { put: 0.38, strike: 0.2, call: 0.42, gamma: 0, iv: 0 } : { put: 0.25, strike: 0.1, call: 0.25, gamma: 0.24, iv: 0.16 };
  const pad = 12;
  let left = pad;
  const inner = width - pad * 2;
  const at = Object.fromEntries(Object.entries(parts).map(([key, share]) => { const from = left; left += inner * share; return [key, { from, to: left, mid: (from + left) / 2, width: inner * share }]; })) as Record<keyof typeof parts, { from: number; to: number; mid: number; width: number }>;
  const most = Math.max(1, ...rows.map(row => Math.max(row.call, row.put)));
  const gammaMost = Math.max(1e-9, ...rows.map(row => Math.abs(row.gamma)));
  const ivs = rows.filter(row => row.iv != null).map(row => row.iv!);
  const ivLow = Math.min(...ivs);
  const ivHigh = Math.max(...ivs, ivLow + 1);
  const yOf = (i: number) => i * ROW + ROW / 2;
  const place = (price: number) => {
    for (let i = 0; i < rows.length - 1; i++) if (price <= rows[i].strike && price >= rows[i + 1].strike) return yOf(i) + ((rows[i].strike - price) / (rows[i].strike - rows[i + 1].strike)) * ROW;
    return null;
  };
  const spotY = place(reading.spot);
  const flipY = reading.flip ? place(reading.flip) : null;
  const ivX = (iv: number) => at.iv.from + 14 + ((iv - ivLow) / (ivHigh - ivLow)) * (at.iv.width - 28);
  const shown = over == null ? null : rows[over];
  const reach = (units: number, part: { width: number }) => (units / most) * (part.width - 52);

  return (
    <div className="mf-strikes">
      <dl className="mf-facts">
        <Fact name="Net gamma" tip="What dealers who hedge would have to trade in the future for a 1% move, taking them to hold the calls and to have sold the puts. Above nought they trade against the move, which calms it; below nought they trade with it, which feeds it.">{reading.net >= 0 ? '+' : '−'}₹{Math.abs(reading.net).toFixed(0)} Cr per 1%</Fact>
        <Fact name="Gamma flip" tip="The price at which the net changes sign">{reading.flip ? levelText(Math.round(reading.flip)) : 'none near'}</Fact>
        <Fact name="Call wall" tip="The strike with the most positive call gamma">{reading.callWall ? levelText(reading.callWall) : '—'}</Fact>
        <Fact name="Put wall" tip="The strike with the most put gamma">{reading.putWall ? levelText(reading.putWall) : '—'}</Fact>
        <Fact name="PCR" tip="Put open interest over call open interest">{stock.options.pcr?.toFixed(2) ?? '—'}</Fact>
        <Fact name="Max pain" tip="The strike at which option buyers as a whole would be paid least at expiry">{stock.insight?.maxPain ? levelText(stock.insight.maxPain) : '—'}</Fact>
        <Fact name="Move priced in" tip="The at-the-money call and put together, as a share of spot, by expiry">{stock.insight?.expectedMovePct ? `±${stock.insight.expectedMovePct.toFixed(1)}%` : '—'}</Fact>
        <Fact name="IV at the money">{stock.insight?.atmIv ? `${stock.insight.atmIv.toFixed(1)}%` : '—'}</Fact>
      </dl>
      <div className="mf-strikes__scroll" ref={attach} tabIndex={0} role="region" aria-label="Open interest and gamma by strike">
        <svg width={width} height={HEAD} className="mf-strikes__head" aria-hidden="true">
          <text x={at.put.to - 8} y={19} textAnchor="end">Puts open</text><text x={at.strike.mid} y={19} textAnchor="middle">Strike</text><text x={at.call.from + 8} y={19}>Calls open</text>
          {!small && <><text x={at.gamma.mid} y={19} textAnchor="middle">Net gamma, ₹ Cr per 1%</text><text x={at.iv.mid} y={19} textAnchor="middle">{ivs.length ? `IV, ${ivLow.toFixed(0)}% to ${ivHigh.toFixed(0)}%` : 'IV'}</text></>}
        </svg>
        <svg width={width} height={height} role="img" aria-label={`Option open interest by strike around ${levelText(reading.spot)}`} onPointerLeave={() => setOver(null)}
          onPointerMove={event => { const y = event.clientY - event.currentTarget.getBoundingClientRect().top; const i = Math.floor(y / ROW); setOver(i >= 0 && i < rows.length ? i : null); }}>
          {shown && <rect x={0} y={over! * ROW} width={width} height={ROW} className="mf-strikes__over" />}
          {!small && <line x1={at.gamma.mid} x2={at.gamma.mid} y1={0} y2={height - 12} className="mf-strikes__hair" />}
          {rows.map((row, i) => (
            <g key={row.strike} transform={`translate(0 ${i * ROW})`}>
              <Side row={row} kind="put" edge={at.put.to - 4} reach={units => reach(units, at.put)} />
              <text x={at.strike.mid} y={16} textAnchor="middle" className={`mf-strikes__strike${row.strike === reading.callWall || row.strike === reading.putWall ? ' is-wall' : ''}`}>{levelText(row.strike)}</text>
              <Side row={row} kind="call" edge={at.call.from + 4} reach={units => reach(units, at.call)} />
              {!small && <rect x={row.gamma >= 0 ? at.gamma.mid + 1 : at.gamma.mid - (Math.abs(row.gamma) / gammaMost) * (at.gamma.width / 2 - 16)} y={5} width={Math.max(0.5, (Math.abs(row.gamma) / gammaMost) * (at.gamma.width / 2 - 16))} height={ROW - 10} rx={2} className={`mf-strikes__gamma is-${row.gamma >= 0 ? 'calm' : 'wild'}`} />}
            </g>
          ))}
          {!small && ivs.length > 1 && <path className="mf-strikes__smile" d={rows.map((row, i) => (row.iv == null ? '' : `${ivX(row.iv)} ${yOf(i)}`)).filter(Boolean).map((point, i) => `${i ? 'L' : 'M'}${point}`).join('')} />}
          {!small && rows.map((row, i) => row.iv != null && <circle key={row.strike} cx={ivX(row.iv)} cy={yOf(i)} r={over === i ? 4.5 : 3} className="mf-strikes__iv" />)}
          {flipY != null && !small && <g className="mf-strikes__flip"><line x1={at.gamma.from} x2={at.gamma.to} y1={flipY} y2={flipY} /><text x={at.gamma.from + 4} y={flipY - 5}>Flip {levelText(Math.round(reading.flip!))}</text></g>}
          {spotY != null && <g className="mf-strikes__spot"><line x1={pad} x2={width - pad} y1={spotY} y2={spotY} /><rect x={2} y={spotY - 9} width={88} height={18} rx={9} /><text x={46} y={spotY + 4} textAnchor="middle">Spot {reading.spot.toFixed(reading.spot >= 10_000 ? 0 : 2)}</text></g>}
        </svg>
      </div>
      <p className="mf-strikes__note" role="status">
        {shown ? <StrikeText row={shown} /> : <><i className="is-put" aria-hidden="true" />Puts <i className="is-call" aria-hidden="true" />Calls · solid end: added today · dashed end: closed today · gamma takes dealers as long calls, short puts</>}
      </p>
    </div>
  );
}

const Fact = ({ name, tip, children }: { name: string; tip?: string; children: React.ReactNode }) => <div title={tip}><dt>{name}</dt><dd>{children}</dd></div>;

function Side({ row, kind, edge, reach }: { row: StrikeRow; kind: 'put' | 'call'; edge: number; reach: (units: number) => number }) {
  const units = kind === 'put' ? row.put : row.call;
  const added = kind === 'put' ? row.putAdded : row.callAdded;
  const whole = reach(units);
  const fresh = added && added > 0 ? Math.min(whole, reach(added)) : 0;
  const gone = added && added < 0 ? reach(-added) : 0;
  const x = (from: number, width: number) => (kind === 'put' ? edge - from - width : edge + from);
  const label = edge + (kind === 'put' ? -1 : 1) * (whole + gone + 6);
  return (
    <g className={`mf-strikes__side is-${kind}`}>
      <rect x={x(0, whole - fresh)} y={4} width={Math.max(0, whole - fresh)} height={ROW - 8} className="is-held" />
      {fresh > 0 && <rect x={x(whole - fresh, fresh)} y={4} width={fresh} height={ROW - 8} rx={2} className="is-new" />}
      {gone > 0 && <rect x={x(whole, gone)} y={4.5} width={gone} height={ROW - 9} rx={2} className="is-gone" />}
      <text x={label} y={16} textAnchor={kind === 'put' ? 'end' : 'start'}>{compactUnits(units)}</text>
    </g>
  );
}

function StrikeText({ row }: { row: StrikeRow }) {
  const change = (units: number | null) => (units == null ? '' : ` (${units >= 0 ? '+' : '−'}${compactUnits(Math.abs(units))} today)`);
  return <><b>{levelText(row.strike)}</b> Puts {compactUnits(row.put)}{change(row.putAdded)} · Calls {compactUnits(row.call)}{change(row.callAdded)} · Net gamma {row.gamma >= 0 ? '+' : '−'}₹{Math.abs(row.gamma).toFixed(1)} Cr{row.iv != null && ` · IV ${row.iv.toFixed(1)}%`}</>;
}
