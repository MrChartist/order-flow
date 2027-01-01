import { useCallback, useMemo, useState } from 'react';
import { useRemembered } from '@/lib/remembered';

/**
 * What the reader has drawn on a name's chart. Price lines are levels and are
 * remembered; an anchored average and a measured stretch belong to a moment of
 * one session, and go with it.
 */
export type DrawTool = 'measure' | 'anchor' | 'line';
export const ANCHORS_MOST = 4;
export const LINES_MOST = 12;

export interface Drawn { lines: readonly number[]; anchors: readonly number[]; stretch: { from: number; to: number } | null }

type Lines = Record<string, number[]>;
function parseLines(raw: unknown): Lines | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Lines = {};
  for (const [symbol, prices] of Object.entries(raw)) {
    if (!/^[A-Z0-9&._-]{1,40}$/.test(symbol) || !Array.isArray(prices)) continue;
    const kept = prices.filter((price): price is number => typeof price === 'number' && Number.isFinite(price) && price > 0).slice(0, LINES_MOST);
    if (kept.length) out[symbol] = kept;
  }
  return out;
}
const NO_LINES: Lines = {};
const NONE: readonly number[] = [];

export function useDrawn(symbol: string, session: string) {
  const [lines, setLines] = useRemembered<Lines>('orderFlow:deskLines:v1', parseLines, NO_LINES);
  const key = `${symbol}|${session}`;
  const [moment, setMoment] = useState<{ key: string; anchors: readonly number[]; stretch: Drawn['stretch'] }>({ key, anchors: NONE, stretch: null });
  const held = moment.key === key ? moment : null;
  const mine = lines[symbol] ?? NONE;
  const drawn = useMemo<Drawn>(() => ({ lines: mine, anchors: held?.anchors ?? NONE, stretch: held?.stretch ?? null }), [mine, held]);

  const change = useCallback((next: Partial<Pick<Drawn, 'anchors' | 'stretch'>>) => setMoment(now => ({ key, anchors: now.key === key ? now.anchors : NONE, stretch: now.key === key ? now.stretch : null, ...next })), [key]);
  const setMine = useCallback((edit: (held: readonly number[]) => readonly number[]) => setLines(all => { const { [symbol]: before, ...rest } = all; const next = edit(before ?? NONE).slice(-LINES_MOST); return next.length ? { ...rest, [symbol]: [...next] } : rest; }), [symbol, setLines]);
  const act = useMemo(() => ({
    line: (price: number) => setMine(before => (before.some(item => Math.abs(item - price) < 1e-6) ? before : [...before, price])),
    dropLine: (price: number) => setMine(before => before.filter(item => item !== price)),
    anchor: (at: number) => setMoment(now => { const before = now.key === key ? now.anchors : NONE; return { key, stretch: now.key === key ? now.stretch : null, anchors: before.includes(at) ? before.filter(item => item !== at) : [...before, at].slice(-ANCHORS_MOST) }; }),
    stretch: (stretch: Drawn['stretch']) => change({ stretch }),
    clear: () => { setMine(() => NONE); change({ anchors: NONE, stretch: null }); },
  }), [setMine, change, key]);
  return { drawn, act };
}
export type DrawActs = ReturnType<typeof useDrawn>['act'];
