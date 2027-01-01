import { useCallback, useEffect, useRef, useState } from 'react';
import { useRemembered } from '@/lib/remembered';
import { deskAlerts, type Alert, type AlertKind, ALERT_KINDS } from './alerts';
import type { DeskRead } from './deskRead';
import { useScan, type TapeView } from './tapeStore';

export interface AlertPrefs { kinds: Record<AlertKind, boolean>; sound: boolean; notify: boolean; /** The fewest lots of a large trade worth telling; 0 picks it. */ lots: number }
const DEFAULT: AlertPrefs = { kinds: { line: true, swept: false, absorbed: false, refilled: false, stacked: false, diverged: false, spent: false, flipped: false, walls: false, big: false, starred: false }, sound: false, notify: false, lots: 0 };
function parse(raw: unknown): AlertPrefs | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const held = raw as Record<string, unknown>;
  const kinds = { ...DEFAULT.kinds };
  for (const key of ALERT_KINDS) { const on = (held.kinds as Record<string, unknown> | undefined)?.[key]; if (typeof on === 'boolean') kinds[key] = on; }
  return { kinds, sound: held.sound === true, notify: held.notify === true, lots: typeof held.lots === 'number' && Number.isInteger(held.lots) && held.lots >= 0 ? held.lots : 0 };
}

const KEPT = 60;
const TOASTS = 3;
const TOAST_MS = 9_000;

let audio: AudioContext | null = null;
/** Two short notes: rising for buyers, falling for sellers. */
function chime(tone: number) {
  try {
    audio ??= new AudioContext();
    void audio.resume();
    const start = audio.currentTime;
    for (const [n, pitch] of (tone >= 0 ? [660, 880] : [660, 494]).entries()) {
      const note = audio.createOscillator();
      const loud = audio.createGain();
      note.frequency.value = pitch;
      loud.gain.setValueAtTime(0.0001, start + n * 0.13);
      loud.gain.exponentialRampToValueAtTime(0.12, start + n * 0.13 + 0.02);
      loud.gain.exponentialRampToValueAtTime(0.0001, start + n * 0.13 + 0.22);
      note.connect(loud).connect(audio.destination);
      note.start(start + n * 0.13);
      note.stop(start + n * 0.13 + 0.24);
    }
  } catch { /* no sound here: the note on screen stands */ }
}

/** Tells of what the reader asked to hear of, as it happens: on the chart, and by sound or a desktop notification when wanted. Never of what was there when the name was opened. */
export function useDeskAlerts(view: TapeView, version: number, read: DeskRead, lines: readonly number[], starred: ReadonlySet<string>) {
  const [prefs, setPrefs] = useRemembered<AlertPrefs>('orderFlow:deskAlerts:v1', parse, DEFAULT);
  const [log, setLog] = useState<Alert[]>([]);
  const [toasts, setToasts] = useState<Alert[]>([]);
  const scan = useScan(null, prefs.kinds.starred && starred.size > 0);
  const watch = useRef(deskAlerts());
  useEffect(() => {
    const fresh = watch.current.hear({ view, events: read.events, price: read.price, lines, kinds: prefs.kinds, lots: prefs.lots, scan, starred });
    if (!fresh.length) return;
    setLog(held => [...fresh, ...held].slice(0, KEPT));
    setToasts(held => [...fresh, ...held].slice(0, TOASTS));
    if (prefs.sound) chime(fresh[0].tone);
    if (prefs.notify && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      for (const alert of fresh.slice(0, TOASTS)) try { new Notification(`${alert.symbol}: ${alert.title}`, { body: alert.detail, tag: alert.id }); } catch { /* some browsers allow these from a worker only */ }
    }
    // `version` stands for the tape
  }, [version, view, read, lines, prefs, scan, starred]);
  useEffect(() => {
    if (!toasts.length) return undefined;
    const timer = window.setTimeout(() => setToasts(held => held.slice(0, -1)), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toasts]);
  const set = useCallback((change: Partial<AlertPrefs>) => {
    setPrefs(held => ({ ...held, ...change }));
    if (change.sound) chime(1);
    if (change.notify && typeof Notification !== 'undefined' && Notification.permission !== 'granted') void Notification.requestPermission().then(answer => { if (answer !== 'granted') setPrefs(held => ({ ...held, notify: false })); }).catch(() => setPrefs(held => ({ ...held, notify: false })));
  }, [setPrefs]);
  return { prefs, set, log, toasts, dismiss: useCallback((id: string) => setToasts(held => held.filter(alert => alert.id !== id)), []) };
}
export type DeskAlerts = ReturnType<typeof useDeskAlerts>;
