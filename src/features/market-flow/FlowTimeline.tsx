import { useEffect, useRef, useState } from 'react';
import { PauseIcon, PlayIcon } from '@/assets/svg/icons';
import { clockOf } from './marketFlowModel';

interface FlowTimelineProps {
  /** Epoch ms: the session's open, and the last minute read. */
  open: number;
  edge: number;
  /** The moment shown; null is live. */
  cut: number | null;
  onCut: (cut: number | null) => void;
}

const MINUTE = 60_000;
/** The first readings need a few minutes behind them. */
const LEAD = 5 * MINUTE;
const STEP_MS = 420;
const STEP_MINUTES = 3;

/**
 * The time machine: drag back through the session and the whole page stands
 * as it stood then; play runs it forward. At the right end it is live again.
 */
export function FlowTimeline({ open, edge, cut, onCut }: FlowTimelineProps) {
  const [playing, setPlaying] = useState(false);
  const first = open + LEAD;
  const last = Math.floor(edge / MINUTE) * MINUTE;
  const state = useRef({ cut, last });
  state.current = { cut, last };

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      const now = state.current;
      const next = (now.cut ?? now.last) + STEP_MINUTES * MINUTE;
      if (next >= now.last) { setPlaying(false); onCut(null); } else onCut(next);
    }, STEP_MS);
    return () => window.clearInterval(timer);
  }, [playing, onCut]);

  if (last <= first) return null;
  const at = Math.min(last, Math.max(first, cut ?? last));
  const share = ((at - first) / (last - first)) * 100;
  const move = (value: number) => { setPlaying(false); onCut(value >= last ? null : value); };
  const play = () => {
    // From live there is nothing ahead: start over from the open.
    if (!playing && cut == null) onCut(first);
    setPlaying(!playing);
  };
  return (
    <div className={`mf-time${cut != null ? ' is-past' : ''}`} role="group" aria-label="Time machine">
      <button type="button" className="mf-time__play" onClick={play} aria-label={playing ? 'Pause' : cut == null ? 'Play the session from the open' : 'Play'} title={playing ? 'Pause' : 'Replay the session'}>
        {playing ? <PauseIcon size={13} weight="fill" aria-hidden="true" /> : <PlayIcon size={13} weight="fill" aria-hidden="true" />}
      </button>
      <span className="mf-time__end">{clockOf(first)}</span>
      <input type="range" className="mf-time__range" min={first} max={last} step={MINUTE} value={at} aria-label="Moment of the session" aria-valuetext={cut == null ? 'Latest' : clockOf(at)}
        style={{ '--at': `${share}%` } as React.CSSProperties} onChange={event => move(Number(event.target.value))} />
      <output className="mf-time__at">{clockOf(at)}</output>
      <button type="button" className="mf-time__live" disabled={cut == null} onClick={() => { setPlaying(false); onCut(null); }}>{cut == null ? 'Latest' : 'Back to latest'}</button>
      {cut != null && <span className="mf-time__note">Futures as they stood; option open interest is the latest</span>}
    </div>
  );
}
