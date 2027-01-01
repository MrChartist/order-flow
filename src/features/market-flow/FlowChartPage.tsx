import { useCallback, useEffect, useMemo, useState } from 'react';
import '@/components/chrome/PageBar.css';
import { ThemeToggle } from '@/components/chrome/ThemeToggle';
import { MagnifyingGlassIcon } from '@/assets/svg/icons';
import { applyTheme } from '@/lib/applyTheme';
import { marketSessionBounds } from '@/lib/marketSession';
import { readRemembered, oneOf } from '@/lib/remembered';
import type { Underlying } from '@/lib/underlyings';
import { deskLink } from '../flow-desk/deskLink';
import { chartInAddress, chartLink } from './chartLink';
import { FlowDetailBody } from './FlowDetail';
import { FlowSearch } from './FlowSearch';
import { FlowTimeline } from './FlowTimeline';
import { DEFAULT_FLOW_SETTINGS, type FlowSettings, type FlowWindow } from './marketFlowModel';
import { useMarketFlow } from './useMarketFlow';
import { useWatchlist } from './watchlist';
import '@/styles/oi-design-tokens.css';
import './market-flow.css';
import './flow-tools.css';
import '../underlying/pages-finish.css';

/**
 * One name's chart as a page of its own (`?chart=SYMBOL`), for a second tab or
 * screen: what the detail shows over the board, the size of the window. Every
 * F&O name can be opened, whatever the board is set to, and the address follows
 * the name, so it can be bookmarked and Back works. No alerts here: the board
 * gives them, and two tabs would say everything twice.
 */
export function FlowChartPage({ universe, symbol: asked }: { universe: Underlying[]; symbol: string }) {
  const [symbol, setSymbol] = useState(asked);
  const [cut, setCut] = useState<number | null>(null);
  const [searching, setSearching] = useState(false);
  const settings = useMemo<FlowSettings>(() => ({ ...DEFAULT_FLOW_SETTINGS, window: readRemembered<FlowWindow>('orderFlow:window:v1', oneOf(['day', '1h', '15m'] as const), 'day') }), []);
  const { flow, signals, session, liveEdge, error } = useMarketFlow(universe, settings, cut);
  const watchlist = useWatchlist();
  useEffect(() => { setCut(null); }, [session]);
  const open = useMemo(() => (session ? marketSessionBounds(Date.parse(`${session}T12:00:00+05:30`)).open : null), [session]);

  const show = useCallback((next: string) => {
    setSearching(false);
    setSymbol(next);
    if (chartInAddress() !== next) window.history.pushState(null, '', chartLink(next));
  }, []);
  useEffect(() => {
    const onBack = () => { const next = chartInAddress(); if (next) setSymbol(next); };
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);
  useEffect(() => {
    const before = document.title;
    document.title = `${symbol} chart · Order Flow`;
    return () => { document.title = before; };
  }, [symbol]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.composedPath()[0];
      const typing = target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable]');
      if ((event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !typing)) { event.preventDefault(); setSearching(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const tools = (
    <>
      <button type="button" className="mf-popup__tool" onClick={() => setSearching(true)} disabled={!flow} aria-label="Find a stock or index" title="Find a stock or index (Ctrl K or /)"><MagnifyingGlassIcon size={16} aria-hidden="true" /></button>
      <ThemeToggle onChange={theme => applyTheme(theme)} size="md" className="ui-flow-theme" />
      <a className="mf-btn" href={deskLink(symbol)}>Flow desk</a>
      <a className="mf-btn" href={window.location.pathname}>Board</a>
    </>
  );
  return (
    <main className="ui-flow oi-design mf-chartpage" data-fit="true">
      <h1 className="is-visually-hidden">{symbol} chart</h1>
      <div className="mf-detail">
        {flow ? <FlowDetailBody flow={flow} symbol={symbol} signals={signals} onOpen={show} tools={tools} />
          : <p className="mf-panel__none" role="status">{error ? 'The market could not be loaded. Trying again.' : 'Loading the market…'}</p>}
      </div>
      {open != null && liveEdge != null && <FlowTimeline open={open} edge={liveEdge} cut={cut} onCut={setCut} />}
      {flow && searching && <FlowSearch stocks={flow.stocks} watchlist={watchlist} onPick={show} onClose={() => setSearching(false)} />}
    </main>
  );
}
