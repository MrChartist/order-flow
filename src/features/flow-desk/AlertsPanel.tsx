import { useState, type FormEvent } from 'react';
import { XIcon } from '@/assets/svg/icons';
import { ALERT_KINDS, ALERT_TEXT, largeFrom, type Alert } from './alerts';
import { clockSeconds, priceText } from './deskText';
import type { DrawActs } from './drawn';
import { onTick } from './practice';
import type { TapeView } from './tapeStore';
import type { DeskAlerts } from './useDeskAlerts';

/** What to be told of, the reader's price lines, and what has been told. */
export function AlertsPanel({ alerts, lines, act, view, price }: { alerts: DeskAlerts; lines: readonly number[]; act: DrawActs; view: TapeView; price: number }) {
  const { prefs, set, log } = alerts;
  const [text, setText] = useState('');
  const sided = view.kind === 'trades' || view.kind === 'modelled';
  const add = (event: FormEvent) => { event.preventDefault(); const value = Number(text); if (Number.isFinite(value) && value > 0) { act.line(onTick(value)); setText(''); } };
  return (
    <div className="mf-alerts" tabIndex={0} role="group" aria-label="Alerts">
      <form onSubmit={add}>
        <label htmlFor="mf-alert-line">Price lines</label>
        <input id="mf-alert-line" className="mf-field" inputMode="decimal" value={text} placeholder={price ? priceText(price) : ''} onChange={event => setText(event.target.value)} />
        <button type="submit" className="mf-btn" disabled={!(Number(text) > 0)}>Add</button>
      </form>
      {lines.length > 0 && <ul className="mf-alerts__lines">{[...lines].sort((a, b) => b - a).map(line => <li key={line}>{priceText(line)}<button type="button" onClick={() => act.dropLine(line)} aria-label={`Remove the line at ${priceText(line)}`}><XIcon size={11} aria-hidden="true" /></button></li>)}</ul>}
      <fieldset>
        <legend>Tell me of</legend>
        {ALERT_KINDS.filter(kind => sided || !['big', 'swept', 'absorbed', 'refilled', 'spent', 'stacked', 'walls'].includes(kind)).map(kind => (
          <label key={kind}><input type="checkbox" checked={prefs.kinds[kind]} onChange={event => set({ kinds: { ...prefs.kinds, [kind]: event.target.checked } })} />{ALERT_TEXT[kind]}
            {kind === 'big' && prefs.kinds.big && <span>from<input className="mf-field" type="number" min={0} step={1} aria-label="Lots that make a trade large; empty picks it" value={prefs.lots || ''} placeholder={String(largeFrom(view))} onChange={event => set({ lots: Math.max(0, Math.round(Number(event.target.value)) || 0) })} />lots</span>}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>And how</legend>
        <label><input type="checkbox" checked={prefs.sound} onChange={event => set({ sound: event.target.checked })} />With a sound</label>
        {typeof Notification !== 'undefined' && <label><input type="checkbox" checked={prefs.notify} onChange={event => set({ notify: event.target.checked })} />On the desktop too, while this page is open</label>}
      </fieldset>
      <section aria-label="Told so far">
        <h4>Told so far</h4>
        <ol>{log.map(alert => <Told key={alert.id} alert={alert} />)}{!log.length && <li className="mf-panel__none">Nothing yet. Only what happens from now on is told.</li>}</ol>
      </section>
    </div>
  );
}

const Told = ({ alert }: { alert: Alert }) => <li className={alert.tone > 0 ? 'is-up' : 'is-down'}><time>{clockSeconds(alert.at)}</time><span><b>{alert.symbol}: {alert.title}</b><small>{alert.detail}</small></span></li>;

/** The latest, over the chart, until read or for a few seconds. */
export function AlertToasts({ alerts, onPick }: { alerts: DeskAlerts; onPick: (alert: Alert) => void }) {
  return (
    <div className="mf-toasts" role="status" aria-live="polite">
      {alerts.toasts.map(alert => (
        <p key={alert.id} className={alert.tone > 0 ? 'is-up' : 'is-down'}>
          <button type="button" onClick={() => { onPick(alert); alerts.dismiss(alert.id); }}><b>{alert.symbol}: {alert.title}</b><small>{alert.detail}</small></button>
          <button type="button" className="mf-popup__tool" onClick={() => alerts.dismiss(alert.id)} aria-label="Dismiss"><XIcon size={13} aria-hidden="true" /></button>
        </p>
      ))}
    </div>
  );
}
