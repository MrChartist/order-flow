import { DownloadSimpleIcon, XIcon } from '@/assets/svg/icons';
import { csvOf, saveCsv } from '../market-flow/screenerModel';
import { clockSeconds, deskLots, priceText, rupeesText } from './deskText';
import { LOTS_MOST, openResult } from './practice';
import type { Practice } from './usePractice';

const tone = (value: number) => (value > 0.5 ? 'is-up' : value < -0.5 ? 'is-down' : '');

/** The ticket, the position, what waits and what was filled. Nothing here leaves the browser. */
export function PracticePanel({ practice, price, lot, symbol, session }: { practice: Practice; price: number; lot: number; symbol: string; session: string }) {
  const { book, ticket, setTicket, ready, why } = practice;
  const open = openResult(book, price, lot);
  const number = (text: string) => { const value = Number(text); return Number.isFinite(value) && value >= 0 ? value : 0; };
  const save = () => saveCsv(`practice-${symbol}-${session}.csv`, csvOf([['Time', 'Side', 'Lots', 'Price', 'How', 'Booked Rs'], ...[...book.fills].reverse().map(fill => [clockSeconds(fill.at), fill.side > 0 ? 'Buy' : 'Sell', fill.lots, fill.price, fill.why, Math.round(fill.booked)])]));
  return (
    <div className="mf-practice">
      <p className="mf-practice__what"><b>Practice only.</b> Orders fill from this tape, in this browser. Nothing is sent to a broker.</p>
      {!ready && why && <p className="mf-practice__why" role="status">{why}</p>}
      <dl className="mf-practice__sums">
        <div><dt>Position</dt><dd>{book.lots ? `${book.lots > 0 ? 'Long' : 'Short'} ${deskLots(book.lots)}` : 'None'}{book.lots !== 0 && <small>at {priceText(book.average)}</small>}</dd></div>
        <div><dt>Open</dt><dd className={tone(open)}>{book.lots ? rupeesText(open) : '—'}</dd></div>
        <div title="Before brokerage, taxes and charges"><dt>Booked</dt><dd className={tone(book.booked)}>{rupeesText(book.booked)}</dd></div>
      </dl>
      <fieldset className="mf-practice__ticket" disabled={!ready}>
        <legend className="is-visually-hidden">Practice ticket</legend>
        <label>Lots<input className="mf-field" type="number" inputMode="numeric" min={1} max={LOTS_MOST} step={1} value={ticket.lots} onChange={event => setTicket({ lots: Math.min(LOTS_MOST, Math.max(1, Math.round(number(event.target.value)))) })} /></label>
        <button type="button" className="mf-btn is-buy" onClick={() => practice.trade(1)}>Buy</button>
        <button type="button" className="mf-btn is-sell" onClick={() => practice.trade(-1)}>Sell</button>
        <button type="button" className="mf-btn" onClick={practice.close} disabled={!book.lots && !book.orders.length} title="Close the position and cancel every order">Close all</button>
        <div className="mf-practice__bracket">
          <label><input type="checkbox" checked={ticket.bracket} onChange={event => setTicket({ bracket: event.target.checked, ...(event.target.checked && !ticket.target && !ticket.stop ? { target: suggest(price, 2), stop: suggest(price, 1) } : {}) })} aria-label="Target and stop" />{ticket.bracket ? 'On a fill' : 'Add a target and a stop'}</label>
        {ticket.bracket && (
          <>
            <label title="Points from the fill; 0 leaves it out">Target<input className="mf-field" type="number" inputMode="decimal" min={0} step="any" value={ticket.target} onChange={event => setTicket({ target: number(event.target.value) })} /></label>
            <label title="Points from the fill; 0 leaves it out">Stop<input className="mf-field" type="number" inputMode="decimal" min={0} step="any" value={ticket.stop} onChange={event => setTicket({ stop: number(event.target.value) })} /></label>
          </>
        )}
        </div>
      </fieldset>
      <div className="mf-practice__lists" tabIndex={0} role="group" aria-label="Orders and fills">
        {ready && (
          <section>
            <h4>Waiting{book.orders.length > 0 && <button type="button" onClick={() => practice.cancel('all')}>Cancel all</button>}</h4>
            {!book.orders.length && <p className="mf-practice__hint">Press <b>Bids</b> in the order book to buy at a price, <b>Asks</b> to sell.<span> Hold Shift for a stop order.</span></p>}
            <ul>{book.orders.map(order => (
              <li key={order.id} className={order.side > 0 ? 'is-up' : 'is-down'}>
                <i>{order.side > 0 ? 'Buy' : 'Sell'}</i><b>{deskLots(order.lots)}</b><span>{priceText(order.price)}</span>
                <small title={order.ahead > 0 ? 'Lots that were at this price before it' : undefined}>{order.exit ? (order.exit === 'target' ? 'Target' : 'Stop') : order.type === 'stop' ? 'Stop' : order.ahead > 0 ? `${Math.ceil(order.ahead / lot)} ahead` : 'Limit'}</small>
                <button type="button" onClick={() => practice.cancel(order.id)} aria-label={`Cancel ${order.side > 0 ? 'buy' : 'sell'} at ${priceText(order.price)}`}><XIcon size={12} aria-hidden="true" /></button>
              </li>
            ))}</ul>
          </section>
        )}
        <section>
          <h4>Filled{book.fills.length > 0 && <><button type="button" onClick={save}><DownloadSimpleIcon size={12} aria-hidden="true" />CSV</button><button type="button" onClick={practice.forget} title="Forget this name’s position, orders and fills">Start over</button></>}</h4>
          <ul>{book.fills.slice(0, 60).map((fill, i) => (
            <li key={`${fill.at}|${i}`} className={fill.side > 0 ? 'is-up' : 'is-down'}>
              <i>{fill.side > 0 ? 'Buy' : 'Sell'}</i><b>{deskLots(fill.lots)}</b><span>{priceText(fill.price)}</span><small>{fill.booked ? rupeesText(fill.booked) : fill.why}</small><time>{clockSeconds(fill.at)}</time>
            </li>
          ))}{!book.fills.length && <li className="mf-panel__none">No fills yet.</li>}</ul>
        </section>
      </div>
    </div>
  );
}

/** Points that are a sensible first target or stop: so many thousandths of the price, made round. */
function suggest(price: number, thousandths: number) {
  const want = (price * thousandths) / 1000;
  const power = 10 ** Math.floor(Math.log10(Math.max(0.05, want)));
  return Math.round(Math.max(1, Math.round(want / power)) * power * 100) / 100;
}
