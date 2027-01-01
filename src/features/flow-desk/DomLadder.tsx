import { useMemo, useRef } from 'react';
import { MINUTE_MS, rowOf } from '@/lib/orderFlow';
import { useBox } from '../market-flow/useBox';
import { compact, lotsOf, priceText } from './deskText';
import type { TapeView } from './tapeStore';

const ROW = 19;
/** What traded lately at each price: long enough to fill the ladder, short enough to be "just now". */
const RECENT_MINUTES = 5;

interface Rung { key: number; price: number; label: string; bid: number; ask: number; sold: number; bought: number; here: boolean }

/** A ladder of prices: what waits to buy and sell at each, and what has just traded there. */
export function DomLadder({ view, version, price }: { view: TapeView; version: number; price: number }) {
  const [boxRef, box] = useBox<HTMLDivElement>();
  const most = Math.max(5, Math.floor((box.height || ROW * 16) / ROW) - 1);
  const centre = useRef<{ row: number; key: string }>({ row: 0, key: '' });
  const { rungs, top, traded, bidShare, spread, byRow } = useMemo(() => {
    const { book, band, minutes, now, symbol, session } = view;
    const sold = new Map<number, [number, number]>();
    for (let i = minutes.length - 1; i >= 0 && minutes[i].at > now - (RECENT_MINUTES + 1) * MINUTE_MS; i--) {
      for (let k = 0; k < minutes[i].cells.length; k += 2) { const row = minutes[i].row + k / 2; const held = sold.get(row) ?? [0, 0]; held[0] += minutes[i].cells[k]; held[1] += minutes[i].cells[k + 1]; sold.set(row, held); }
    }
    const waiting = new Map<number, [number, number]>();
    let bids = 0;
    let asks = 0;
    for (const [at, units] of book?.bids ?? []) { const held = waiting.get(rowOf(at, band)) ?? [0, 0]; held[0] += units; bids += units; waiting.set(rowOf(at, band), held); }
    for (const [at, units] of book?.asks ?? []) { const held = waiting.get(rowOf(at, band)) ?? [0, 0]; held[1] += units; asks += units; waiting.set(rowOf(at, band), held); }
    const here = rowOf(price, band);
    // A book of a few levels sits inside two or three rows: its own prices then say more than rows would.
    const whole = waiting.size >= 8;
    let list: Rung[];
    if (whole || !book) {
      const key = `${symbol}|${session}|${band}`;
      if (centre.current.key !== key || Math.abs(here - centre.current.row) > most * 0.22) centre.current = { row: here, key };
      const first = centre.current.row + Math.floor(most / 2);
      list = Array.from({ length: most }, (_, i) => {
        const row = first - i;
        const [buy = 0, sell = 0] = sold.get(row) ?? [];
        const [bid = 0, ask = 0] = waiting.get(row) ?? [];
        return { key: row, price: row * band, label: priceText(row * band, band), bid, ask, sold: sell, bought: buy, here: row === here };
      });
    } else {
      const levels = [...book.asks.map(([at, units]) => [at, 0, units] as const).reverse(), ...book.bids.map(([at, units]) => [at, units, 0] as const)];
      list = levels.map(([at, bid, ask]) => ({ key: at, price: at, label: priceText(at), bid, ask, sold: 0, bought: 0, here: false }));
    }
    return {
      rungs: list, byRow: whole || !book, top: Math.max(1, ...list.map(rung => Math.max(rung.bid, rung.ask))), traded: Math.max(1, ...list.map(rung => Math.max(rung.sold, rung.bought))),
      bidShare: bids + asks > 0 ? (bids / (bids + asks)) * 100 : null, spread: book?.bids[0] && book.asks[0] ? book.asks[0][0] - book.bids[0][0] : null,
    };
    // `version` stands for the book and minutes, which change in place
  }, [version, view, price, most]);

  return (
    <section className="mf-dom" aria-label="Order book">
      <header className="mf-dom__head">
        <h3>Order book</h3>
        {bidShare != null && (
          <span className="mf-dom__share" title="Buyers’ share of everything waiting in the book shown">
            <b className="is-up">{bidShare.toFixed(0)}%</b><i style={{ '--share': `${bidShare}%` } as React.CSSProperties} aria-hidden="true" /><b className="is-down">{(100 - bidShare).toFixed(0)}%</b>
          </span>
        )}
      </header>
      {view.book ? (
        <div className="mf-dom__rows" ref={boxRef} role="table" aria-label="Waiting and just traded, lots by price">
          <div className="mf-dom__row mf-dom__names" role="row">
            {byRow && <span role="columnheader" title={`Sold at the bid in the last ${RECENT_MINUTES} minutes`}>Sold</span>}<span role="columnheader" title="Waiting to buy">Bids</span><span role="columnheader">Price</span><span role="columnheader" title="Waiting to sell">Asks</span>{byRow && <span role="columnheader" title={`Bought at the ask in the last ${RECENT_MINUTES} minutes`}>Bought</span>}
          </div>
          <div className={`mf-dom__body${byRow ? '' : ' is-few'}`}>
            {rungs.map(rung => (
              <div key={rung.key} className={`mf-dom__row${rung.here ? ' is-here' : ''}${rung.bid >= top * 0.72 || rung.ask >= top * 0.72 ? ' is-wall' : ''}`} role="row">
                {byRow && <Cell units={rung.sold} of={traded} lot={view.lot} kind="sold" />}
                <Cell units={rung.bid} of={top} lot={view.lot} kind="bid" />
                <span role="cell" className="mf-dom__price">{rung.label}</span>
                <Cell units={rung.ask} of={top} lot={view.lot} kind="ask" />
                {byRow && <Cell units={rung.bought} of={traded} lot={view.lot} kind="bought" />}
              </div>
            ))}
          </div>
        </div>
      ) : <p className="mf-panel__none">{view.kind === 'estimated' || view.kind === 'none' ? 'This source sends no order book.' : 'The book has not come yet.'}</p>}
      {spread != null && view.book && <footer className="mf-dom__foot"><span>Spread <b>{spread.toFixed(2)}</b></span><span>{byRow ? `Traded: last ${RECENT_MINUTES} minutes` : `Best ${view.book.bids.length} each side`}</span></footer>}
    </section>
  );
}

function Cell({ units, of, lot, kind }: { units: number; of: number; lot: number; kind: 'bid' | 'ask' | 'sold' | 'bought' }) {
  return (
    <span role="cell" className={`mf-dom__cell is-${kind}`}>
      {units > 0 && <i style={{ '--share': `${Math.min(100, (units / of) * 100).toFixed(1)}%` } as React.CSSProperties} aria-hidden="true" />}
      {units > 0 ? units >= lot / 2 ? lotsOf(units, lot) : compact(1) : ''}
    </span>
  );
}
