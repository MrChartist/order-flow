import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { BellIcon } from '@/assets/svg/icons';
import { CapsuleSegmented } from '@/components/common/CapsuleSegmented';
import { SymbolMark } from '@/components/common/SymbolMark';
import { SIGNAL_LABEL, type FlowSignal, type SignalKind } from './signals';
import { FlowBreadth } from './FlowBreadth';
import { clockOf, type MarketFlow } from './marketFlowModel';
import { StarButton } from './StarButton';
import { useWatchlist } from './watchlist';

const KINDS: readonly SignalKind[] = ['build', 'burst', 'volume', 'high', 'low', 'level', 'turn'];
const LIMIT = 200;

/** The session's moments, newest first. */
export function FlowRadar({ flow, onMoment, signals, onOpen, alerts, onAlerts }: { flow: MarketFlow; onMoment: (at: number) => void; signals: readonly FlowSignal[]; onOpen: (symbol: string) => void; alerts: boolean; onAlerts: (on: boolean) => void }) {
  const watchlist = useWatchlist();
  const [kind, setKind] = useState<SignalKind | 'all'>('all');
  const [starred, setStarred] = useState(false);
  const within = useMemo(() => (starred ? signals.filter(signal => watchlist.has(signal.symbol)) : signals), [signals, starred, watchlist]);
  const rows = useMemo(() => (kind === 'all' ? within : within.filter(signal => signal.kind === kind)), [within, kind]);
  const options = useMemo(() => [{ value: 'all' as const, label: 'All', count: within.length }, ...KINDS.map(value => ({ value, label: SIGNAL_LABEL[value], count: within.filter(signal => signal.kind === value).length }))], [within]);
  return (
    <section className="mf-panel" aria-label="Radar">
      <header className="mf-panel__bar">
        <CapsuleSegmented options={options} value={kind} onChange={setKind} ariaLabel="Kind of moment" groupId="flow-radar-kind" size="page" />
        <button type="button" className={`mf-btn${starred ? ' is-on' : ''}`} aria-pressed={starred} onClick={() => setStarred(!starred)}>Watchlist {watchlist.size}</button>
        <button type="button" className={`mf-btn${alerts ? ' is-on' : ''}`} aria-pressed={alerts} title="A desktop notification when a starred name has a new moment, while this page is open" onClick={() => onAlerts(!alerts)}>
          <BellIcon size={14} weight={alerts ? 'fill' : 'regular'} aria-hidden="true" /> Alerts
        </button>
        <span className="mf-panel__count">What happened, by fixed rules. Not advice.</span>
      </header>
      <FlowBreadth flow={flow} onMoment={onMoment} />
      <ol className="mf-radar">{rows.slice(0, LIMIT).map(signal => <Moment key={signal.id} signal={signal} onOpen={onOpen} />)}</ol>
      {rows.length === 0 && <p className="mf-panel__none">{starred && !watchlist.size ? 'Star a name to follow it here.' : 'Nothing yet this session.'}</p>}
      {rows.length > LIMIT && <p className="mf-panel__none">The latest {LIMIT} of {rows.length}. Narrow by kind to see the rest.</p>}
    </section>
  );
}

const Moment = memo(function Moment({ signal, onOpen }: { signal: FlowSignal; onOpen: (symbol: string) => void }) {
  return (
    <li className={`mf-moment is-${signal.tone}`}>
      <time dateTime={new Date(signal.at).toISOString()}>{clockOf(signal.at)}</time>
      <SymbolMark symbol={signal.symbol} kind="stock" size={24} showTitle={false} className="mf-logo" />
      <button type="button" className="mf-moment__main" onClick={() => onOpen(signal.symbol)}>
        <span><b>{signal.symbol}</b> <span className={`mf-tone is-${signal.tone}`}>{signal.title}</span></span>
        <small>{signal.detail}</small>
      </button>
      <StarButton symbol={signal.symbol} size={14} />
    </li>
  );
});

/** Tells the desktop of a starred name's new moments, while alerts are on. Only what happens from now: never the session so far. */
export function useAlerts(signals: readonly FlowSignal[], on: boolean, onOpen: (symbol: string) => void) {
  const watchlist = useWatchlist();
  const since = useRef(Infinity);
  const told = useRef(new Set<string>());
  useEffect(() => { since.current = on ? Date.now() - 60_000 : Infinity; }, [on]);
  useEffect(() => {
    if (!on || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    for (const signal of signals) {
      if (signal.at <= since.current) break;
      if (!watchlist.has(signal.symbol) || told.current.has(signal.id)) continue;
      told.current.add(signal.id);
      try {
        const note = new Notification(`${signal.symbol}: ${signal.title}`, { body: signal.detail, tag: signal.id });
        note.onclick = () => { window.focus(); onOpen(signal.symbol); note.close(); };
      } catch { /* a phone browser allows them only from a service worker */ }
    }
  }, [signals, on, watchlist, onOpen]);
}
