import type { WorkspaceJSON } from '@/vendor/lite-charts/widget';
import { readRemembered, remember } from '@/lib/remembered';

/*
 * How the reader left the chart, kept in this browser. Chartist Lite saves one
 * workspace; here it is kept in two parts. The way of looking (indicators,
 * chart type, settings, alerts by symbol) goes with the reader from name to
 * name. Drawings belong to one name on one session, so they stay with it. The
 * name, the minutes a candle and the theme are the page's, never the saved ones.
 */

const LOOK = 'orderFlow:chart:v1';
const DRAWINGS = 'orderFlow:drawings:v1';
/** Names and sessions whose drawings are kept, newest last. */
const KEPT = 60;

type Look = Omit<WorkspaceJSON, 'drawings'>;
type Drawn = Array<[string, string]>;
const asLook = (raw: unknown) => (raw && typeof raw === 'object' && 'format' in raw ? raw as Look : undefined);
const asDrawn = (raw: unknown) => (Array.isArray(raw) ? raw.filter((row): row is [string, string] => Array.isArray(row) && typeof row[0] === 'string' && typeof row[1] === 'string') : undefined);

/** Whether a drawings text holds any drawing at all. */
function hasDrawings(text: string | null): text is string {
  if (!text) return false;
  try {
    const parsed = JSON.parse(text) as { drawings?: unknown[] } | unknown[];
    return (Array.isArray(parsed) ? parsed : parsed.drawings ?? []).length > 0;
  } catch { return false; }
}

export interface ChartPlace { symbol: string; date: string; interval: string; theme: 'light' | 'dark' }

/** The workspace to open `place` with, or null when the reader has never changed anything. */
export function readWorkspace({ symbol, date, interval, theme }: ChartPlace): WorkspaceJSON | null {
  const look = readRemembered<Look | null>(LOOK, asLook, null);
  if (!look) return null;
  const drawings = readRemembered<Drawn>(DRAWINGS, asDrawn, []).find(([key]) => key === `${symbol}|${date}`)?.[1] ?? null;
  return { ...look, symbol: { symbol }, interval, theme, timeZone: 'Asia/Kolkata', compare: [], drawings };
}

export function saveWorkspace({ symbol, date }: Pick<ChartPlace, 'symbol' | 'date'>, workspace: WorkspaceJSON): void {
  const { drawings, ...look } = workspace;
  remember(LOOK, look);
  const key = `${symbol}|${date}`;
  const held = readRemembered<Drawn>(DRAWINGS, asDrawn, []);
  const others = held.filter(row => row[0] !== key);
  if (hasDrawings(drawings)) remember(DRAWINGS, [...others, [key, drawings]].slice(-KEPT));
  else if (others.length !== held.length) remember(DRAWINGS, others);
}
