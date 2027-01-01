import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Underlying } from '@/lib/underlyings';
import type { MarketFlow } from './marketFlowModel';

const media = vi.hoisted(() => ({ wide: false, phone: false }));
vi.mock('@/hooks/useMediaQuery', () => ({
  useMediaQuery: (query: string) => (query.includes('min-width: 1100px') ? media.wide : query.includes('max-width: 768px') ? media.phone : false),
}));
const hook = vi.hoisted(() => ({ flow: null as MarketFlow | null, universe: [] as string[], window: '', cut: null as number | null, edge: null as number | null }));
vi.mock('./useMarketFlow', () => ({
  useMarketFlow: (universe: Array<{ symbol: string }>, settings: { window: string }, cut: number | null) => (hook.universe = universe.map(item => item.symbol), hook.window = settings.window, hook.cut = cut, { flow: hook.flow, market: hook.flow ? { at: Date.parse('2026-10-09T10:15:00+05:30'), series: [] } : null, loading: !hook.flow, error: null, provider: null, health: null, connected: false, tickAt: null, signals: [], futuresRead: 0, futuresTotal: 0, session: '2026-10-09', liveEdge: hook.edge, rescan: () => undefined }),
}));

import { MarketFlowPage } from './MarketFlowPage';

const empty: MarketFlow = {
  asOf: 0, date: '2026-10-09', window: 'day', floorPct: 0.5, stocks: [], sectors: [], bullish: [], bearish: [], rangebound: [], unread: [],
  buckets: { LONG_BUILD: [], SHORT_BUILD: [], SHORT_COVER: [], LONG_UNWIND: [] }, featured: { bullish: [], bearish: [] },
  futures: { read: 0, unavailable: 0, failed: 0, pending: 0, total: 0, latestAt: null }, provisional: false,
};
const nifty = { symbol: 'NIFTY', name: 'Nifty 50', apiKey: 'NSE:NIFTY50', lot: 65, kind: 'index', exch: 'NSE' } as Underlying;
const reliance = { symbol: 'RELIANCE', name: 'Reliance', apiKey: 'NSE:RELIANCE', lot: 500, kind: 'stock', exch: 'NSE' } as Underlying;
const suzlon = { symbol: 'SUZLON', name: 'Suzlon', apiKey: 'NSE:SUZLON', lot: 8000, kind: 'stock', exch: 'NSE' } as Underlying;
const page = (universe: Underlying[] = []) => render(<MarketFlowPage universe={universe} />);

beforeEach(() => { localStorage.clear(); media.wide = false; media.phone = false; hook.flow = empty; hook.edge = null; });
afterEach(cleanup);

describe('MarketFlowPage', () => {
  it('lays out by the media queries: one surface on a desktop, stacked on a tablet, panels on a phone', () => {
    media.wide = true;
    const view = page();
    expect(view.container.querySelector('.ui-flow')).toHaveAttribute('data-layout', 'desktop');
    expect(view.container.querySelector('.mf-board[data-layout="desktop"]')).not.toBeNull();
    expect(screen.getByRole('region', { name: /^Bullish/ })).toBeInTheDocument();
    cleanup();
    media.wide = false;
    const tablet = page();
    expect(tablet.container.querySelector('.ui-flow')).toHaveAttribute('data-layout', 'tablet');
    expect(screen.getByRole('region', { name: /^Bearish/ })).toBeInTheDocument();
    cleanup();
    media.phone = true;
    const phone = page();
    expect(phone.container.querySelector('.ui-flow')).toHaveAttribute('data-layout', 'phone');
    expect(screen.queryByRole('region', { name: /^Bullish/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /^Bullish/ }));
    expect(screen.getByRole('region', { name: /^Bullish/ })).toBeInTheDocument();
  });

  it('offers the universe switch, Nifty 50 or All F&O, and remembers it', () => {
    page([nifty, reliance, suzlon]);
    expect(screen.queryByRole('button', { name: 'Customise Order Flow' })).not.toBeInTheDocument();
    expect(hook.universe).toEqual(['NIFTY', 'RELIANCE', 'SUZLON']);
    fireEvent.click(screen.getByRole('radio', { name: 'Nifty 50' }));
    // NIFTY stays: it is the chart's reference line.
    expect(hook.universe).toEqual(['NIFTY', 'RELIANCE']);
    expect(localStorage.getItem('orderFlow:universe:v1')).toBe('nifty50');
  });

  it('draws the empty board as a skeleton with the progress in words while nothing is read', () => {
    hook.flow = null;
    media.wide = true;
    const { container } = page();
    expect(screen.getByRole('status')).toHaveTextContent('Loading the market…');
    expect(container.querySelectorAll('.mf-half.is-skeleton')).toHaveLength(2);
  });

  it('opens on the day and remembers another window and view', () => {
    page([nifty]);
    expect(hook.window).toBe('day');
    fireEvent.click(screen.getByRole('radio', { name: '1h' }));
    expect(hook.window).toBe('1h');
    fireEvent.click(screen.getByRole('radio', { name: 'Screener' }));
    expect(screen.getByRole('region', { name: 'Screener' })).toBeInTheDocument();
    cleanup();
    page([nifty]);
    expect(hook.window).toBe('1h');
    expect(screen.getByRole('region', { name: 'Screener' })).toBeInTheDocument();
  });

  it('opens the flow desk, on the name last looked at', async () => {
    localStorage.setItem('orderFlow:deskSymbol:v1', '"RELIANCE"');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 })));
    page([nifty, reliance]);
    fireEvent.click(screen.getByRole('radio', { name: 'Flow desk' }));
    const desk = await screen.findByRole('region', { name: 'Flow desk' }, { timeout: 10_000 });
    expect(desk).toHaveTextContent('RELIANCE');
    expect(JSON.parse(localStorage.getItem('orderFlow:view:v1')!)).toBe('desk');
    vi.unstubAllGlobals();
  });

  it('looks back with the time machine and returns to the latest, never remembering the moment', () => {
    hook.edge = Date.parse('2026-10-09T11:00:00+05:30');
    page([nifty]);
    const slider = screen.getByRole('slider', { name: 'Moment of the session' });
    const then = Date.parse('2026-10-09T10:00:00+05:30');
    fireEvent.change(slider, { target: { value: String(then) } });
    expect(hook.cut).toBe(then);
    expect(slider).toHaveAttribute('aria-valuetext', '10:00');
    cleanup();
    page([nifty]);
    expect(hook.cut).toBeNull();
    fireEvent.change(screen.getByRole('slider'), { target: { value: String(then) } });
    fireEvent.click(screen.getByRole('button', { name: 'Back to latest' }));
    expect(hook.cut).toBeNull();
  });

  it('opens the search on Ctrl K and /, and Escape closes it', () => {
    page([nifty]);
    fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true });
    expect(screen.getByRole('dialog', { name: 'Find a stock or index' })).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: '/' });
    expect(screen.getByRole('dialog', { name: 'Find a stock or index' })).toBeInTheDocument();
  });
});
