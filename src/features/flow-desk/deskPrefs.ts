import { useCallback, useMemo } from 'react';
import { useRemembered } from '@/lib/remembered';

/** How the reader has the desk set: remembered in this browser. */
export const MODES = ['footprint', 'candles', 'depth', 'profile', 'strikes', 'market'] as const;
export type DeskMode = typeof MODES[number];
export const SPANS = [1, 3, 5, 15, 30] as const;
export type Span = typeof SPANS[number];
/** What closes a bar: the clock, or what traded (chunks.ts). */
export const BAR_KINDS = ['time', 'seconds', 'volume', 'trades', 'range', 'delta'] as const;
export type BarKind = typeof BAR_KINDS[number];
export const MARKET_VIEWS = ['map', 'heat', 'scan'] as const;
export type MarketView = typeof MARKET_VIEWS[number];
export const CELLS = ['sides', 'delta', 'volume'] as const;
export type CellStyle = typeof CELLS[number];
export const PANES = ['volume', 'delta', 'cvd', 'sizes', 'book', 'pace', 'figures'] as const;
export type PaneKey = typeof PANES[number];
export const LAYERS = ['profile', 'vwap', 'bands', 'value', 'developing', 'naked', 'before', 'zones', 'imbalances', 'big', 'events', 'walls', 'options'] as const;
export type LayerKey = typeof LAYERS[number];
/** Charts drawn over time; the others have no bars. */
export const TIMED = new Set<DeskMode>(['footprint', 'candles', 'depth']);

export interface DeskPrefs {
  mode: DeskMode;
  span: Span;
  bars: BarKind;
  /** Which of a name's three bar sizes, when the clock does not close them: 0 small, 2 large. */
  size: 0 | 1 | 2;
  cells: CellStyle;
  /** Marks a footprint's busiest cells: the top so many in a hundred; 0 marks none. */
  heavy: 0 | 1 | 3;
  /** What the profile beside the chart shows. */
  beside: 'sides' | 'delta';
  /** The ladder's outer columns: what traded, or what was added and pulled. */
  ladder: 'traded' | 'change';
  market: MarketView;
  /** Rows of the tape put together; 0 fits them to the window. */
  merge: number;
  /** A side is ahead at this many times the other. */
  ratio: number;
  /** The profile beside the chart covers the whole session, or what is on screen. */
  scope: 'session' | 'view';
  /** The fewest lots a bubble, or a row of the tape, is drawn for; 0 picks it. */
  least: number;
  /** Blue and orange for the sides, in place of green and red. */
  alt: boolean;
  split: boolean;
  layers: Record<LayerKey, boolean>;
  panes: Record<'footprint' | 'candles' | 'depth', PaneKey[]>;
}

export const DEFAULT_PREFS: DeskPrefs = {
  mode: 'footprint', span: 5, bars: 'time', size: 1, cells: 'sides', heavy: 0, beside: 'sides', ladder: 'traded', market: 'map', merge: 0, ratio: 3, scope: 'session', least: 0, alt: false, split: false,
  layers: { profile: true, vwap: true, bands: false, value: true, developing: false, naked: false, before: true, zones: true, imbalances: true, big: true, events: true, walls: true, options: true },
  panes: { footprint: ['cvd', 'figures'], candles: ['volume', 'delta', 'cvd'], depth: ['delta', 'book'] },
};

export const RATIOS = [2, 3, 4, 5] as const;

function parsePrefs(raw: unknown): DeskPrefs | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const held = raw as Partial<Record<keyof DeskPrefs, unknown>>;
  const pick = <T,>(value: unknown, from: readonly T[], fallback: T) => ((from as readonly unknown[]).includes(value) ? value as T : fallback);
  const layers = { ...DEFAULT_PREFS.layers };
  for (const key of LAYERS) { const on = (held.layers as Record<string, unknown> | undefined)?.[key]; if (typeof on === 'boolean') layers[key] = on; }
  const panes = { ...DEFAULT_PREFS.panes };
  for (const mode of ['footprint', 'candles', 'depth'] as const) {
    const list = (held.panes as Record<string, unknown> | undefined)?.[mode];
    if (Array.isArray(list)) panes[mode] = PANES.filter(key => list.includes(key));
  }
  const count = (value: unknown, most: number) => (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= most ? value : 0);
  return {
    mode: pick(held.mode, MODES, DEFAULT_PREFS.mode), span: pick(held.span, SPANS, DEFAULT_PREFS.span), cells: pick(held.cells, CELLS, DEFAULT_PREFS.cells),
    bars: pick(held.bars, BAR_KINDS, 'time'), size: pick(held.size, [0, 1, 2] as const, 1), heavy: pick(held.heavy, [0, 1, 3] as const, 0), beside: pick(held.beside, ['sides', 'delta'] as const, 'sides'), ladder: pick(held.ladder, ['traded', 'change'] as const, 'traded'), market: pick(held.market, MARKET_VIEWS, 'map'),
    merge: count(held.merge, 100), ratio: pick(held.ratio, RATIOS, 3), scope: pick(held.scope, ['session', 'view'] as const, 'session'), least: count(held.least, 1e6),
    alt: held.alt === true, split: held.split === true, layers, panes,
  };
}

export function useDeskPrefs() {
  const [prefs, setPrefs] = useRemembered<DeskPrefs>('orderFlow:desk:v1', parsePrefs, DEFAULT_PREFS);
  const set = useCallback((change: Partial<DeskPrefs>) => setPrefs(held => ({ ...held, ...change })), [setPrefs]);
  return useMemo(() => ({ prefs, set }), [prefs, set]);
}
export type SetPrefs = (change: Partial<DeskPrefs>) => void;

const asSymbol = (raw: unknown) => (typeof raw === 'string' && /^[A-Z0-9&-]{1,24}$/.test(raw) ? raw : undefined);
/** The name the desk was last on. */
export const useDeskSymbol = () => useRemembered<string>('orderFlow:deskSymbol:v1', asSymbol, 'NIFTY');
