import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '@/components/chrome/PageBar.css';
import { ThemeToggle } from '@/components/chrome/ThemeToggle';
import { applyTheme } from '@/lib/applyTheme';
import { CapsuleSegmented } from '@/components/common/CapsuleSegmented';
import { useFitScrollerHeight } from '@/hooks/useFitScrollerHeight';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { MagnifyingGlassIcon } from '@/assets/svg/icons';
import { marketSessionBounds } from '@/lib/marketSession';
import { useRemembered, useRememberedChoice } from '@/lib/remembered';
import type { Underlying } from '@/lib/underlyings';
import { FlowActionsContext } from './flowActions';
import { FlowBoard, type FlowLayout } from './FlowBoard';
import { FlowDetail } from './FlowDetail';
import { FlowOptions } from './FlowOptions';
import { FlowRadar, useAlerts } from './FlowRadar';
import { FlowScreener } from './FlowScreener';
import { FlowSearch } from './FlowSearch';
import { FlowStatus } from './FlowStatus';
import { FlowTimeline } from './FlowTimeline';
import { useDeskSymbol } from '../flow-desk/deskPrefs';
import { DEFAULT_FLOW_SETTINGS, type FlowSettings, type FlowWindow } from './marketFlowModel';
import { inUniverse, loadUniverse, saveUniverse, type FlowUniverse } from './nifty50';
import { useMarketFlow } from './useMarketFlow';
import { useWatchlist } from './watchlist';

/*
 * The workspace stylesheet chain, in the order the other pages import it:
 * the shared tokens (`oi-design` publishes --dash-* and the numeric ramp),
 * this page's own sheet, then the page finish last so it never needs
 * !important.
 */
import '@/styles/oi-design-tokens.css';
import './market-flow.css';
import './flow-tools.css';
// With the page's own, not the desk's script: the build slims one sheet, not one per chunk.
import '../flow-desk/flow-desk.css';
import '../underlying/pages-finish.css';

/**
 * Order Flow. Every F&O underlying, read from its future: the day's flow as
 * one chart on the left (bulls rising above the zero rule, bears falling
 * below it), the Bullish half over the Bearish half on the right, each a grid
 * of small tiles ranked by the move and one or two large cards. Hovering a
 * tile lights its line and opens its detail; hovering a line lights its tile.
 *
 * Around the board: one name's order flow (Flow desk: footprint, depth map,
 * profiles, book and tape), the same names as a table (Screener), the market's options
 * (Options), breadth and the session's moments (Radar), a time machine under all three, a search on Ctrl/⌘ K, and
 * one name in full (FlowDetail) from any of them.
 *
 * The page keeps no figures of its own. The market file and the futures are
 * the Options Scanner's reads (useMarketFlow), the build-up words are the
 * scanner's, the levels are the chain's open interest. How the reader looks
 * (view, window, universe) is remembered in this browser; the moment looked
 * at never is.
 */

/** Fetched when it is first opened: the board does not wait for it. */
const FlowDesk = lazy(() => import('../flow-desk/FlowDesk').then(module => ({ default: module.FlowDesk })));

const CHART = { named: DEFAULT_FLOW_SETTINGS.named, lines: DEFAULT_FLOW_SETTINGS.lines };
type View = 'board' | 'desk' | 'screener' | 'options' | 'radar';
const VIEWS = ['board', 'desk', 'screener', 'options', 'radar'] as const;
const WINDOWS: Array<{ value: FlowWindow; label: string; title: string }> = [
  { value: 'day', label: 'Day', title: 'Since the previous close' },
  { value: '1h', label: '1h', title: 'Over the last hour' },
  { value: '15m', label: '15m', title: 'Over the last 15 minutes' },
];
const WINDOW_VALUES = ['day', '1h', '15m'] as const;
const asBoolean = (raw: unknown) => (typeof raw === 'boolean' ? raw : undefined);

interface MarketFlowPageProps {
  universe: Underlying[];
}

const UNIVERSES: Array<{ value: FlowUniverse; label: string; title: string }> = [
  { value: 'nifty50', label: 'Nifty 50', title: 'The NIFTY 50 constituents' },
  { value: 'fno', label: 'All F&O', title: 'Every F&O underlying: stocks and indices' },
];

/** Sources that replay or simulate: only there may sample cards stand in while futures load. */
const SAMPLED = new Set(['demo', 'recorded', 'archive']);
/** The wordmark: Order Flow in the website's heading face, the Mr. Chartist dot, and who made it. */
const BRAND = (
  <a className="mf-brand" href="https://mrchartist.com/open-source/order-flow" target="_blank" rel="noreferrer" aria-label="Order Flow by Mr. Chartist">
    <span className="mf-brand__dot" aria-hidden="true" />
    <span className="mf-brand__name">Order <em>Flow</em></span>
    <span className="mf-brand__by">by Mr. Chartist</span>
  </a>
);

export function MarketFlowPage({ universe }: MarketFlowPageProps) {
  const [scope, setScope] = useState<FlowUniverse>(loadUniverse);
  const pageRef = useRef<HTMLDivElement>(null);
  const wider = useMediaQuery('(min-width: 1280px)');
  const wide = useMediaQuery('(min-width: 1100px)');
  const phone = useMediaQuery('(max-width: 768px)');
  const layout: FlowLayout = wider ? 'diagram' : wide ? 'desktop' : phone ? 'phone' : 'tablet';
  // A desktop board is the window's height; the other layouts scroll the page.
  const fits = layout === 'desktop' || layout === 'diagram';
  useFitScrollerHeight(pageRef, fits);
  useEffect(() => { saveUniverse(scope); }, [scope]);

  const shown = useMemo(() => universe.filter(item => inUniverse(item.symbol, scope)), [universe, scope]);
  const [view, setView] = useRememberedChoice<View>('orderFlow:view:v1', VIEWS, 'board');
  const [win, setWin] = useRememberedChoice<FlowWindow>('orderFlow:window:v1', WINDOW_VALUES, 'day');
  const settings = useMemo<FlowSettings>(() => ({ ...DEFAULT_FLOW_SETTINGS, window: win }), [win]);
  const [cut, setCut] = useState<number | null>(null);
  const read = useMarketFlow(shown, settings, cut);
  const { flow, market, signals, session, liveEdge } = read;
  // A new session starts live, whatever moment of the last one was shown.
  useEffect(() => { setCut(null); }, [session]);
  const open = useMemo(() => (session ? marketSessionBounds(Date.parse(`${session}T12:00:00+05:30`)).open : null), [session]);

  const watchlist = useWatchlist();
  const [detail, setDetail] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [deskSymbol, setDeskSymbol] = useDeskSymbol();
  const openDetail = useCallback((symbol: string) => { setSearching(false); setDetail(symbol); }, []);
  const openDesk = useCallback((symbol: string) => { setSearching(false); setDetail(null); setDeskSymbol(symbol); setView('desk'); }, [setDeskSymbol, setView]);
  const actions = useMemo(() => ({ openDetail, openDesk }), [openDetail, openDesk]);
  const [alerts, setAlerts] = useRemembered<boolean>('orderFlow:alerts:v1', asBoolean, false);
  const askAlerts = async (on: boolean) => {
    if (on && typeof Notification !== 'undefined' && Notification.permission === 'default') await Notification.requestPermission().catch(() => 'denied');
    setAlerts(on && typeof Notification !== 'undefined' && Notification.permission === 'granted');
  };
  useAlerts(signals, alerts && cut == null, openDetail);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // The chart's own fields are inside its shadow root: the path has the real target.
      const target = event.composedPath()[0];
      const typing = target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable]');
      if ((event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !typing)) { event.preventDefault(); setSearching(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // The figure on the Radar tab: what is new, not the day's pile.
  const recent = useMemo(() => { const from = (cut ?? liveEdge ?? 0) - 15 * 60_000; return signals.filter(signal => signal.at > from).length; }, [signals, cut, liveEdge]);
  const views = (
    <CapsuleSegmented<View> options={[{ value: 'board', label: 'Board' }, { value: 'desk', label: 'Flow desk', title: 'Footprint, depth, profiles and the tape of one name' }, { value: 'screener', label: 'Screener' }, { value: 'options', label: 'Options', title: 'Unusual option activity across the market' }, { value: 'radar', label: 'Radar', count: recent || undefined, title: 'Moments in the last 15 minutes' }]}
      value={view} onChange={setView} ariaLabel="View" groupId="flow-view" size="page" className="ui-flow-views" />
  );
  const windows = <CapsuleSegmented options={WINDOWS} value={win} onChange={setWin} ariaLabel="Window" groupId="flow-window" size="page" className="ui-flow-window" />;
  const pageActions = (
    <>
      {fits && views}
      <button type="button" className="mf-btn mf-find" onClick={() => setSearching(true)} disabled={!flow} aria-label="Find a stock or index" title="Find a stock or index (Ctrl K or /)"><MagnifyingGlassIcon size={15} aria-hidden="true" /></button>
      {fits && windows}
      <CapsuleSegmented options={UNIVERSES} value={scope} onChange={setScope} ariaLabel="Underlyings" groupId="flow-universe" size="page" className="ui-flow-universe" />
      <ThemeToggle onChange={theme => applyTheme(theme)} size="md" className="ui-flow-theme" />
    </>
  );
  const status = (
    <FlowStatus flow={flow} at={cut ?? market?.at ?? null} loading={read.loading} error={read.error} provider={read.provider} futuresRead={read.futuresRead} futuresTotal={read.futuresTotal}
      health={read.health} tickAt={read.tickAt} past={cut != null} onRescan={read.rescan} />
  );

  return (
    <FlowActionsContext.Provider value={actions}>
      <div className="ui-flow oi-design" data-window={win} data-universe={scope} data-layout={layout} data-view={view} data-fit={fits ? 'true' : undefined} ref={pageRef}>
        <h1 className="is-visually-hidden">Order Flow</h1>
        <section className="ui-pagebar oi-design ui-flow-pagebar" aria-label="Workspace controls">{BRAND}<div className="ui-pagebar__actions">{pageActions}</div></section>
        {!fits && <div className="mf-tools">{views}{windows}</div>}
        {view === 'board' || !flow ? <FlowBoard key={scope} flow={flow} settings={CHART} layout={layout} status={status} samples={SAMPLED.has(read.provider?.id ?? '')} /> : view === 'desk' ? (
          <div className="mf-board mf-sheet is-desk">
            <Suspense fallback={<p className="mf-panel__none" role="status">Opening the desk…</p>}>
              <FlowDesk flow={flow} market={market} cut={cut} symbol={deskSymbol} onSymbol={setDeskSymbol} onFind={() => setSearching(true)} layout={fits ? 'desktop' : phone ? 'phone' : 'tablet'} />
            </Suspense>
          </div>
        ) : (
          <div className="mf-board mf-sheet">
            <div className="mf-sheet__status">{status}</div>
            {view === 'screener' ? <FlowScreener flow={flow} onOpen={openDetail} /> : view === 'options' ? market && <FlowOptions flow={flow} market={market} past={cut != null} onOpen={openDetail} />
              : <FlowRadar flow={flow} onMoment={setCut} signals={signals} onOpen={openDetail} alerts={alerts} onAlerts={on => void askAlerts(on)} />}
          </div>
        )}
        {open != null && liveEdge != null && <FlowTimeline open={open} edge={liveEdge} cut={cut} onCut={setCut} />}
        {flow && detail && <FlowDetail flow={flow} symbol={detail} signals={signals} onOpen={openDetail} onClose={() => setDetail(null)} />}
        {flow && searching && <FlowSearch stocks={flow.stocks} watchlist={watchlist} onPick={view === 'desk' ? openDesk : openDetail} onClose={() => setSearching(false)} />}
      </div>
    </FlowActionsContext.Provider>
  );
}
