import { useCallback, useEffect, useMemo, useState } from 'react';
import '@/components/chrome/PageBar.css';
import { ThemeToggle } from '@/components/chrome/ThemeToggle';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { applyTheme } from '@/lib/applyTheme';
import { marketSessionBounds } from '@/lib/marketSession';
import type { Underlying } from '@/lib/underlyings';
import { FlowSearch } from '../market-flow/FlowSearch';
import { FlowTimeline } from '../market-flow/FlowTimeline';
import { DEFAULT_FLOW_SETTINGS } from '../market-flow/marketFlowModel';
import { useMarketFlow } from '../market-flow/useMarketFlow';
import { useWatchlist } from '../market-flow/watchlist';
import { deskInAddress, deskLink } from './deskLink';
import { FlowDesk } from './FlowDesk';
import '@/styles/oi-design-tokens.css';
import '../market-flow/market-flow.css';
import '../market-flow/flow-tools.css';
import '../underlying/pages-finish.css';

/** The flow desk as a page of its own (`?desk=SYMBOL`), for a second screen: the address follows the name, so it can be bookmarked and Back works. */
export function FlowDeskPage({ universe, symbol: asked }: { universe: Underlying[]; symbol: string }) {
  const [symbol, setSymbol] = useState(asked);
  const [cut, setCut] = useState<number | null>(null);
  const [searching, setSearching] = useState(false);
  const wide = useMediaQuery('(min-width: 1100px)');
  const phone = useMediaQuery('(max-width: 768px)');
  const { flow, market, session, liveEdge, error } = useMarketFlow(universe, DEFAULT_FLOW_SETTINGS, cut);
  const watchlist = useWatchlist();
  useEffect(() => { setCut(null); }, [session]);
  const open = useMemo(() => (session ? marketSessionBounds(Date.parse(`${session}T12:00:00+05:30`)).open : null), [session]);

  const show = useCallback((next: string) => {
    setSearching(false);
    setSymbol(next);
    if (deskInAddress() !== next) window.history.pushState(null, '', deskLink(next));
  }, []);
  useEffect(() => {
    const onBack = () => { const next = deskInAddress(); if (next) setSymbol(next); };
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);
  useEffect(() => {
    const before = document.title;
    document.title = `${symbol} flow desk · Order Flow`;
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

  return (
    <main className="ui-flow oi-design mf-chartpage" data-fit={wide ? 'true' : undefined}>
      <h1 className="is-visually-hidden">{symbol} flow desk</h1>
      <div className="mf-board mf-sheet is-desk">
        {flow ? (
          <FlowDesk flow={flow} market={market} cut={cut} symbol={symbol} onSymbol={show} onFind={() => setSearching(true)} layout={wide ? 'desktop' : phone ? 'phone' : 'tablet'} own
            tools={<><ThemeToggle onChange={theme => applyTheme(theme)} size="md" className="ui-flow-theme" /><a className="mf-btn" href={window.location.pathname}>Board</a></>} />
        ) : <p className="mf-panel__none" role="status">{error ? 'The market could not be loaded. Trying again.' : 'Loading the market…'}</p>}
      </div>
      {open != null && liveEdge != null && <FlowTimeline open={open} edge={liveEdge} cut={cut} onCut={setCut} />}
      {flow && searching && <FlowSearch stocks={flow.stocks} watchlist={watchlist} onPick={show} onClose={() => setSearching(false)} />}
    </main>
  );
}
