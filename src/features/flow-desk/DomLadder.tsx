import { useMemo, useRef } from 'react';
import { MINUTE_MS, rowOf } from '@/lib/orderFlow';
import { useBox } from '../market-flow/useBox';
import { compact, lotsOf, priceText, signed } from './deskText';
import { bookChange } from './liquidity';
import type { PracticeOrder } from './practice';
import { CHANGE_MS, type TapeView } from './tapeStore';
import { tradedSince } from './trades';

const ROW = 19;
/** What traded lately at each price: long enough to fill the ladder, short enough to be "just now". */
const RECENT_MINUTES = 5;

interface Rung { key: number; price: number; label: string; bid: number; ask: number; sold: number; bought: number; /** Units added (above nought) or pulled lately, each side; null when it cannot be known. */ bidChange: number | null; askChange: number | null; here: boolean }

/** Practice orders on the ladder: where they stand, and what a press on a side does. */
export interface LadderOrders { orders: readonly PracticeOrder[]; average: number | null; put: (side: 1 | -1, type: 'limit' | 'stop', price: number) => void }

/** A ladder of prices: what waits to buy and sell at each, and what has just traded there. */
export function DomLadder({ view, version, price, show, onShow, practice }: { view: TapeView; version: number; price: number; show: 'traded' | 'change'; onShow: (show: 'traded' | 'change') => void; practice: LadderOrders | null }) {
  const [boxRef, box] = useBox<HTMLDivElement>();
  const most = Math.max(5, Math.floor((box.height || ROW * 16) / ROW) - 1);
  const centre = useRef<{ row: number; key: string }>({ row: 0, key: '' });
  const { rungs, top, traded, moved, bidShare, spread, byRow } = useMemo(() => {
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
    // Rows when the book fills them, its own prices when it does not; the reading to compare with must be as fine.
    const grain = whole ? band : 0.01;
    const change = book && view.earlier && view.trades && (whole || !view.earlierByRow) ? bookChange(book, view.earlier, tradedSince(view.trades, view.earlier.at, grain), grain) : null;
    const changeAt = (at: number, side: 'bid' | 'ask', waits: number) => { const held = change?.get(rowOf(at, grain)); return held && (waits > 0 || held[side]) ? held[side] : null; };
    if (whole || !book) {
      const key = `${symbol}|${session}|${band}`;
      if (centre.current.key !== key || Math.abs(here - centre.current.row) > most * 0.22) centre.current = { row: here, key };
      const first = centre.current.row + Math.floor(most / 2);
      list = Array.from({ length: most }, (_, i) => {
        const row = first - i;
        const [buy = 0, sell = 0] = sold.get(row) ?? [];
        const [bid = 0, ask = 0] = waiting.get(row) ?? [];
        return { key: row, price: row * band, label: priceText(row * band, band), bid, ask, sold: sell, bought: buy, bidChange: changeAt(row * band, 'bid', bid), askChange: changeAt(row * band, 'ask', ask), here: row === here };
      });
    } else {
      const levels = [...book.asks.map(([at, units]) => [at, 0, units] as const).reverse(), ...book.bids.map(([at, units]) => [at, units, 0] as const)];
      list = levels.map(([at, bid, ask]) => ({ key: at, price: at, label: priceText(at), bid, ask, sold: 0, bought: 0, bidChange: changeAt(at, 'bid', bid), askChange: changeAt(at, 'ask', ask), here: false }));
    }
    return {
      rungs: list, byRow: whole || !book, top: Math.max(1, ...list.map(rung => Math.max(rung.bid, rung.ask))), traded: Math.max(1, ...list.map(rung => Math.max(rung.sold, rung.bought))),
      moved: Math.max(1, ...list.map(rung => Math.max(Math.abs(rung.bidChange ?? 0), Math.abs(rung.askChange ?? 0)))),
      bidShare: bids + asks > 0 ? (bids / (bids + asks)) * 100 : null, spread: book?.bids[0] && book.asks[0] ? book.asks[0][0] - book.bids[0][0] : null,
    };
    // `version` stands for the book and minutes, which change in place
  }, [version, view, price, most]);
  const changing = show === 'change';
  const outer = byRow || changing;
  const seconds = CHANGE_MS / 1000;
  const onRung = (rung: Rung, at: number) => (byRow ? rowOf(at, view.band) === rung.key : Math.abs(at - rung.price) < 1e-6);
  const own = (rung: Rung, side: 1 | -1) => practice?.orders.filter(order => order.side === side && onRung(rung, order.price)).reduce((sum, order) => sum + order.lots, 0) ?? 0;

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
            {outer && (changing ? <span role="columnheader" title={`Lots added to the bids, or pulled from them, in the last ${seconds} seconds; what traded is left out`}>±</span> : <span role="columnheader" title={`Sold at the bid in the last ${RECENT_MINUTES} minutes`}>Sold</span>)}<span role="columnheader" title="Waiting to buy">Bids</span><span role="columnheader">Price</span><span role="columnheader" title="Waiting to sell">Asks</span>{outer && (changing ? <span role="columnheader" title={`Lots added to the asks, or pulled from them, in the last ${seconds} seconds; what traded is left out`}>±</span> : <span role="columnheader" title={`Bought at the ask in the last ${RECENT_MINUTES} minutes`}>Bought</span>)}
          </div>
          <div className={`mf-dom__body${outer ? '' : ' is-few'}`}>
            {rungs.map(rung => (
              <div key={rung.key} className={`mf-dom__row${rung.here ? ' is-here' : ''}${rung.bid >= top * 0.72 || rung.ask >= top * 0.72 ? ' is-wall' : ''}${practice?.average != null && onRung(rung, practice.average) ? ' is-entry' : ''}`} role="row">
                {outer && (changing ? <Change units={rung.bidChange} of={moved} lot={view.lot} side="bid" /> : <Cell units={rung.sold} of={traded} lot={view.lot} kind="sold" />)}
                <Cell units={rung.bid} of={top} lot={view.lot} kind="bid" own={own(rung, 1)} press={practice ? { label: `Buy at ${rung.label}`, act: stop => practice.put(1, stop ? 'stop' : 'limit', rung.price) } : undefined} />
                <span role="cell" className="mf-dom__price">{rung.label}</span>
                <Cell units={rung.ask} of={top} lot={view.lot} kind="ask" own={own(rung, -1)} press={practice ? { label: `Sell at ${rung.label}`, act: stop => practice.put(-1, stop ? 'stop' : 'limit', rung.price) } : undefined} />
                {outer && (changing ? <Change units={rung.askChange} of={moved} lot={view.lot} side="ask" /> : <Cell units={rung.bought} of={traded} lot={view.lot} kind="bought" />)}
              </div>
            ))}
          </div>
        </div>
      ) : <p className="mf-panel__none">{view.kind === 'estimated' || view.kind === 'none' ? 'This source sends no order book.' : 'The book has not come yet.'}</p>}
      {spread != null && view.book && <footer className="mf-dom__foot"><span>Spread <b>{spread.toFixed(2)}</b></span><span className="mf-dom__pick" role="group" aria-label="The outer columns"><button type="button" aria-pressed={!changing} onClick={() => onShow('traded')} title={byRow ? `What traded in the last ${RECENT_MINUTES} minutes` : 'The best prices only'}>{byRow ? `Traded ${RECENT_MINUTES}m` : `Best ${view.book.bids.length}`}</button><button type="button" aria-pressed={changing} onClick={() => onShow('change')} title={`What was added to the book and pulled from it in the last ${seconds} seconds`}>Added, pulled {seconds}s</button></span></footer>}
    </section>
  );
}

function Cell({ units, of, lot, kind, own = 0, press }: { units: number; of: number; lot: number; kind: 'bid' | 'ask' | 'sold' | 'bought'; /** Lots of a practice order waiting here. */ own?: number; press?: { label: string; act: (stop: boolean) => void } }) {
  const inner = (
    <>
      {units > 0 && <i style={{ '--share': `${Math.min(100, (units / of) * 100).toFixed(1)}%` } as React.CSSProperties} aria-hidden="true" />}
      {own > 0 && <b className="mf-dom__own" title={`Your practice order: ${own}`}>{own}</b>}
      {units > 0 ? units >= lot / 2 ? lotsOf(units, lot) : compact(1) : ''}
    </>
  );
  return <span role="cell" className={`mf-dom__cell is-${kind}`}>{press ? <button type="button" aria-label={press.label} title={`${press.label} (practice; Shift for a stop)`} onClick={event => press.act(event.shiftKey)}>{inner}</button> : inner}</span>;
}

/** Lots that came or went: the sign says which, and a mark at the edge how many. */
function Change({ units, of, lot, side }: { units: number | null; of: number; lot: number; side: 'bid' | 'ask' }) {
  const lots = units == null ? 0 : units / lot;
  const shown = Math.abs(lots) >= 0.5;
  return (
    <span role="cell" className={`mf-dom__cell is-change is-by-${side}${shown ? lots > 0 ? ' is-added' : ' is-pulled' : ''}`}>
      {shown && <i style={{ '--share': `${Math.min(100, (Math.abs(units!) / of) * 100).toFixed(1)}%` } as React.CSSProperties} aria-hidden="true" />}{shown ? signed(lots) : ''}
    </span>
  );
}
