import { memo, useMemo } from 'react';
import { MINUTE_MS, type Print } from '@/lib/orderFlow';
import { clockOf } from '../market-flow/marketFlowModel';
import { clockSeconds, compact, lotsOf, priceText } from './deskText';
import { EVENT_LABEL, type DeskEvent } from './events';
import type { TapeView } from './tapeStore';

const ROWS = 90;

/** Trades as they came, newest first: how many, how big and which side was in a hurry. */
export function TapePanel({ view, version, least, onLeast }: { view: TapeView; version: number; least: number; onLeast: (lots: number) => void }) {
  const { rows, top, steps, pace, usual, buyShare } = useMemo(() => {
    const { recent, minutes, lot, now } = view;
    const sizes = recent.map(print => print[2] / lot).sort((a, b) => a - b);
    const round = (value: number) => { const power = 10 ** Math.floor(Math.log10(Math.max(1, value))); return Math.max(1, Math.round(value / power) * power); };
    const at = (q: number) => round(sizes[Math.floor(sizes.length * q)] ?? 1);
    const shown: Print[] = [];
    for (let i = recent.length - 1; i >= 0 && shown.length < ROWS; i--) if (recent[i][2] / lot >= least) shown.push(recent[i]);
    const counted = minutes.filter(minute => minute.prints > 0);
    // Looking far back, the minute's own count stands in for the trades no longer kept.
    const whole = minutes.at(-1);
    const last = view.thinned ? [] : recent.filter(print => print[0] > now - MINUTE_MS);
    const bought = view.thinned ? whole?.buy ?? 0 : last.reduce((sum, print) => sum + (print[3] >= 0 ? print[2] : 0), 0);
    const all = view.thinned ? (whole?.buy ?? 0) + (whole?.sell ?? 0) : last.reduce((sum, print) => sum + print[2], 0);
    return {
      rows: shown, top: Math.max(1, ...shown.map(print => print[2])), steps: [...new Set([at(0.7), at(0.9), at(0.98)])].filter(step => step > 1), pace: view.thinned ? whole?.prints ?? 0 : last.length,
      usual: counted.length ? counted.reduce((sum, minute) => sum + minute.prints, 0) / counted.length : 0, buyShare: all > 0 ? (bought / all) * 100 : null,
    };
    // `version` stands for the trades, which are added in place
  }, [version, view, least]);

  if (view.kind === 'estimated' || view.kind === 'none') return <p className="mf-panel__none">This source gives candles, not single trades, so there is no tape to show.</p>;
  const times = usual > 0 ? pace / usual : 0;
  return (
    <div className="mf-tape">
      <div className="mf-tape__pace" title="Trades in the last minute against the session’s usual minute">
        <span><b>{pace}</b> trades in the last minute</span>
        <span className="mf-tape__meter" style={{ '--share': `${Math.min(100, (times / 3) * 100)}%` } as React.CSSProperties} aria-hidden="true"><i /></span>
        <b>{times ? `${times.toFixed(1)}× usual` : '—'}</b>
        {buyShare != null && <small>{buyShare.toFixed(0)}% of it bought at the ask</small>}
      </div>
      <div className="mf-chips" role="group" aria-label="Smallest trade shown, lots">
        <button type="button" className={least === 0 ? 'is-on' : ''} aria-pressed={least === 0} onClick={() => onLeast(0)}>All</button>
        {[...new Set([...steps, ...(least ? [least] : [])])].sort((a, b) => a - b).map(step => <button key={step} type="button" className={least === step ? 'is-on' : ''} aria-pressed={least === step} onClick={() => onLeast(step)}>{compact(step)}+ lots</button>)}
      </div>
      {view.thinned && <p className="mf-tape__note">Only the session’s largest trades are kept this far back.</p>}
      <ol className="mf-tape__rows" tabIndex={0} aria-label="Trades, newest first">
        {rows.map((print, i) => <Trade key={`${print[0]}|${print[1]}|${print[2]}|${i}`} print={print} share={print[2] / top} lot={view.lot} />)}
        {!rows.length && <li className="mf-panel__none">No trade this size yet.</li>}
      </ol>
    </div>
  );
}

const Trade = memo(function Trade({ print: [at, price, units, side], share, lot }: { print: Print; share: number; lot: number }) {
  return (
    <li className={side >= 0 ? 'is-up' : 'is-down'} style={{ '--share': `${(Math.sqrt(share) * 100).toFixed(0)}%` } as React.CSSProperties}>
      <time>{clockSeconds(at)}</time><span>{priceText(price)}</span><b>{lotsOf(units, lot)}</b><i>{side >= 0 ? 'Buy' : 'Sell'}</i>
    </li>
  );
});

/** The session's moments, newest first; a press brings the chart to one. */
export function EventPanel({ events, sentence, estimated, onPick }: { events: readonly DeskEvent[]; sentence: string; estimated: boolean; onPick: (event: DeskEvent) => void }) {
  return (
    <div className="mf-events">
      <p className="mf-events__read">{sentence}</p>
      <ol tabIndex={0} aria-label="Order flow events, newest first">
        {events.slice(0, 60).map(event => (
          <li key={event.id}>
            <button type="button" onClick={() => onPick(event)} className={event.tone > 0 ? 'is-up' : 'is-down'}>
              <time>{clockOf(event.at)}</time>
              <span><b>{event.title}</b><small><i>{EVENT_LABEL[event.kind]}</i>{event.detail}</small></span>
            </button>
          </li>
        ))}
        {!events.length && <li className="mf-panel__none">{estimated ? 'These need real trades. This source gives candles only.' : 'Nothing out of the ordinary yet.'}</li>}
      </ol>
    </div>
  );
}
