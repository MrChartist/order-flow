import { useMemo, useState } from 'react';
import type { FlowTotal } from '@/lib/orderFlow';
import { CapsuleSegmented } from '@/components/common/CapsuleSegmented';
import { ChangeText } from '../market-flow/FlowParts';
import type { FlowStock } from '../market-flow/marketFlowModel';
import { useBox } from '../market-flow/useBox';
import { deltaShare, pct, signed } from './deskText';
import { clamp, niceStep, ticksOf } from './scale';

export type MarketWindow = 'day' | '1h' | '15m';
const WINDOWS: Array<{ value: MarketWindow; label: string }> = [{ value: 'day', label: 'Day' }, { value: '1h', label: '1h' }, { value: '15m', label: '15m' }];

export interface MarketDot { symbol: string; name: string; move: number; share: number; units: number; value: number; total: FlowTotal; index: boolean }

/** Each name's price change beside how far its buys outran its sells, over the same stretch. */
export function marketDots(stocks: readonly FlowStock[], totals: ReadonlyMap<string, FlowTotal>, window: MarketWindow): MarketDot[] {
  const out: MarketDot[] = [];
  for (const stock of stocks) {
    const total = totals.get(stock.symbol);
    const reading = window === 'day' ? stock.futDay : window === '1h' ? stock.futHour : stock.futQuarter;
    const move = reading?.priceChangePct;
    if (!total || move == null) continue;
    const [buy, sell] = window === 'day' ? total.day : window === '1h' ? total.hour : total.quarter;
    if (!(buy + sell > 0)) continue;
    out.push({ symbol: stock.symbol, name: stock.name, move, share: deltaShare(buy, sell), units: (buy - sell) / Math.max(1, stock.lot), value: (buy + sell) * total.price, total, index: stock.kind === 'index' });
  }
  return out;
}

const PAD = { left: 46, right: 14, top: 34, bottom: 34 };

/** Every name at once: who moved, and whether the trades agree. */
export function MarketPane({ stocks, totals, symbol, pending, modelled, onPick }: { stocks: readonly FlowStock[]; totals: ReadonlyMap<string, FlowTotal>; symbol: string; pending: number; modelled: boolean; onPick: (symbol: string) => void }) {
  const [hostRef, box] = useBox<HTMLDivElement>();
  const [window, setWindow] = useState<MarketWindow>('day');
  const [over, setOver] = useState<string | null>(null);
  const dots = useMemo(() => marketDots(stocks, totals, window), [stocks, totals, window]);
  const width = Math.max(300, box.width || 720);
  const height = Math.max(320, box.height || 480);
  const drawn = useMemo(() => {
    const reach = (values: number[], least: number) => { const sorted = values.map(Math.abs).sort((a, b) => a - b); return Math.max(least, (sorted[Math.floor(sorted.length * 0.985)] ?? 0) * 1.12); };
    const across = reach(dots.map(dot => dot.move), 0.5);
    const up = reach(dots.map(dot => dot.share), 4);
    const most = Math.max(1, ...dots.map(dot => dot.value));
    const x = (move: number) => PAD.left + ((clamp(move, -across, across) + across) / (2 * across)) * (width - PAD.left - PAD.right);
    const y = (share: number) => PAD.top + ((up - clamp(share, -up, up)) / (2 * up)) * (height - PAD.top - PAD.bottom);
    const big = width < 560 ? 15 : 24;
    const placed = dots.map(dot => ({ dot, x: x(dot.move), y: y(dot.share), r: clamp(Math.sqrt(dot.value / most) * big, 3.5, big) })).sort((a, b) => b.r - a.r);
    // Names where there is room: the largest and the furthest out first.
    const boxes: Array<[number, number, number, number]> = placed.map(item => [item.x - item.r * 0.7, item.y - item.r * 0.7, item.x + item.r * 0.7, item.y + item.r * 0.7]);
    // The corners keep their own words.
    const word = width < 560 ? 118 : 140;
    for (const left of [PAD.left, width - PAD.right - word]) for (const top of [PAD.top, height - PAD.bottom - 20]) boxes.push([left, top, left + word, top + 18]);
    const named = new Map<string, { x: number; y: number; anchor: 'start' | 'middle' | 'end' }>();
    const claim = [...placed].sort((a, b) => ((b.r / big) * 2 + Math.abs(b.dot.move) / across + Math.abs(b.dot.share) / up) - ((a.r / big) * 2 + Math.abs(a.dot.move) / across + Math.abs(a.dot.share) / up));
    for (const item of claim) {
      if (named.size >= (width < 560 ? 9 : 26)) break;
      const wide = item.dot.symbol.length * 6.6 + 4;
      for (const [anchor, x, y] of [['start', item.x + item.r + 4, item.y], ['end', item.x - item.r - 4, item.y], ['middle', item.x, item.y - item.r - 8], ['middle', item.x, item.y + item.r + 8]] as const) {
        const from = anchor === 'start' ? x : anchor === 'end' ? x - wide : x - wide / 2;
        const place: [number, number, number, number] = [from, y - 7, from + wide, y + 7];
        if (place[0] < PAD.left || place[2] > width - 4 || place[1] < PAD.top || place[3] > height - PAD.bottom || boxes.some(held => held[0] < place[2] && held[2] > place[0] && held[1] < place[3] && held[3] > place[1])) continue;
        boxes.push(place);
        named.set(item.dot.symbol, { x, y, anchor });
        break;
      }
    }
    return { x, y, across, up, placed, named, xTicks: ticksOf(-across, across, niceStep(across * 2, width, 80)), yTicks: ticksOf(-up, up, niceStep(up * 2, height, 54)) };
  }, [dots, width, height]);
  const held = over ? drawn.placed.find(item => item.dot.symbol === over) ?? null : null;
  const lists = useMemo(() => {
    const stocksOnly = dots.filter(dot => !dot.index);
    const against = stocksOnly.filter(dot => dot.move * dot.share < 0).sort((a, b) => Math.abs(b.move * b.share) - Math.abs(a.move * a.share));
    return [
      { title: 'Most bought', note: 'Delta, share of volume', rows: [...stocksOnly].sort((a, b) => b.share - a.share).slice(0, 7) },
      { title: 'Most sold', note: 'Delta, share of volume', rows: [...stocksOnly].sort((a, b) => a.share - b.share).slice(0, 7) },
      { title: 'Against the trades', note: 'Price went the other way', rows: against.slice(0, 7) },
    ];
  }, [dots]);
  const midX = drawn.x(0);
  const midY = drawn.y(0);
  return (
    <div className="mf-market">
      <section className="mf-market__plot" aria-label="Price change against buys less sells">
        <header>
          <h3>Who moved, and did the trades agree?</h3>
          {modelled && <b className="mf-fc__grade">Modelled trades</b>}
          {pending > 0 && <span role="status">{pending} names still being read</span>}
          <CapsuleSegmented options={WINDOWS} value={window} onChange={setWindow} ariaLabel="Stretch of the session" groupId="flow-market-window" size="page" />
        </header>
        <div className="mf-market__box" ref={hostRef}>
          <svg width={width} height={height} role="group" aria-label={`${dots.length} names by price change and delta`}>
            {drawn.xTicks.map(tick => <g key={tick}><line x1={drawn.x(tick)} x2={drawn.x(tick)} y1={PAD.top} y2={height - PAD.bottom} className={tick ? 'mf-market__grid' : 'mf-market__zero'} /><text x={drawn.x(tick)} y={height - 18} textAnchor="middle" className="mf-market__tick">{pct(tick, Math.abs(tick) < 1 && tick ? 1 : Number.isInteger(tick) ? 0 : 1)}</text></g>)}
            {drawn.yTicks.map(tick => <g key={tick}><line x1={PAD.left} x2={width - PAD.right} y1={drawn.y(tick)} y2={drawn.y(tick)} className={tick ? 'mf-market__grid' : 'mf-market__zero'} /><text x={PAD.left - 6} y={drawn.y(tick) + 4} textAnchor="end" className="mf-market__tick">{pct(tick, 0)}</text></g>)}
            <g className="mf-market__quarter">
              <text x={width - PAD.right - 4} y={PAD.top + 12} textAnchor="end">Up, bought</text><text x={PAD.left + 6} y={PAD.top + 12}>Down, yet bought</text>
              <text x={PAD.left + 6} y={height - PAD.bottom - 8}>Down, sold</text><text x={width - PAD.right - 4} y={height - PAD.bottom - 8} textAnchor="end">Up, yet sold</text>
            </g>
            <text x={(PAD.left + width - PAD.right) / 2} y={height - 3} textAnchor="middle" className="mf-market__tick">Price change</text>
            <text x={PAD.left - 38} y={PAD.top - 14} className="mf-market__tick">Delta, share of volume</text>
            {drawn.placed.map(({ dot, x, y, r }) => (
              <circle key={dot.symbol} cx={x} cy={y} r={r} tabIndex={-1} className={`mf-market__dot is-${dot.share >= 0 ? 'up' : 'down'}${dot.move * dot.share < 0 ? ' is-against' : ''}${dot.symbol === symbol ? ' is-on' : ''}${over && over !== dot.symbol ? ' is-dim' : ''}`}
                onPointerEnter={() => setOver(dot.symbol)} onPointerLeave={() => setOver(null)} onClick={() => onPick(dot.symbol)} />
            ))}
            {[...drawn.named].map(([name, at]) => <text key={name} x={at.x} y={at.y + 4} textAnchor={at.anchor} className={`mf-market__name${over && over !== name ? ' is-dim' : ''}`}>{name}</text>)}
            {held && <><line x1={held.x} x2={held.x} y1={held.y} y2={midY} className="mf-market__drop" /><line x1={held.x} x2={midX} y1={held.y} y2={held.y} className="mf-market__drop" /></>}
          </svg>
          {held && (
            <div className="mf-fc__tip" style={{ [held.x > width / 2 ? 'right' : 'left']: held.x > width / 2 ? width - held.x + held.r + 10 : held.x + held.r + 10, top: clamp(held.y - 50, 4, height - 140) }}>
              <strong>{held.dot.symbol}</strong>
              <dl><dt>Price</dt><dd>{pct(held.dot.move, 2)}</dd><dt>Delta</dt><dd className={held.dot.share >= 0 ? 'is-up' : 'is-down'}>{pct(held.dot.share)} of volume</dd><dt>Lots</dt><dd>{signed(held.dot.units)}</dd><dt>Traded</dt><dd>₹{(held.dot.value / 1e7).toFixed(0)} Cr</dd></dl>
              <Run run={held.dot.total.run} width={150} height={34} />
            </div>
          )}
        </div>
        <p className="mf-market__legend"><span><i className="is-up" />Buyers ahead</span><span><i className="is-down" />Sellers ahead</span><span><i className="is-against" />Hollow: price went the other way</span><span>Size: rupees traded</span></p>
      </section>
      <div className="mf-market__lists">
        {lists.map(list => (
          <section key={list.title} aria-label={list.title}>
            <h4>{list.title}<small>{list.note}</small></h4>
            <ol>
              {list.rows.map(dot => (
                <li key={dot.symbol} onPointerEnter={() => setOver(dot.symbol)} onPointerLeave={() => setOver(null)}>
                  <button type="button" onClick={() => onPick(dot.symbol)}>
                    <b>{dot.symbol}</b><Run run={dot.total.run} width={58} height={18} /><span className={dot.share >= 0 ? 'is-up' : 'is-down'}>{pct(dot.share)}</span><ChangeText value={dot.move} />
                  </button>
                </li>
              ))}
              {!list.rows.length && <li className="mf-panel__none">{pending ? 'Reading the tapes…' : 'None.'}</li>}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

/** Buys less sells since the open, as a line about nought. */
function Run({ run, width, height }: { run: readonly number[]; width: number; height: number }) {
  if (run.length < 2) return <svg width={width} height={height} aria-hidden="true" />;
  const high = Math.max(0, ...run);
  const low = Math.min(0, ...run);
  const y = (value: number) => 2 + ((high - value) / Math.max(1e-9, high - low)) * (height - 4);
  const x = (i: number) => 1 + (i / (run.length - 1)) * (width - 2);
  return (
    <svg width={width} height={height} className={`mf-run is-${run[run.length - 1] >= 0 ? 'up' : 'down'}`} aria-hidden="true">
      <line x1={0} x2={width} y1={y(0)} y2={y(0)} /><path d={run.map((value, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(value).toFixed(1)}`).join('')} />
    </svg>
  );
}
