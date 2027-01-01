import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowSquareOutIcon, CaretUpDownIcon, DownloadSimpleIcon, QuestionIcon } from '@/assets/svg/icons';
import { CapsuleSegmented } from '@/components/common/CapsuleSegmented';
import { SymbolMark } from '@/components/common/SymbolMark';
import { marketSessionBounds } from '@/lib/marketSession';
import { useRememberedChoice } from '@/lib/remembered';
import type { TapeKind } from '@/lib/orderFlow';
import { ChangeText } from '../market-flow/FlowParts';
import { levelText, type MarketFlow } from '../market-flow/marketFlowModel';
import { saveCsv } from '../market-flow/screenerModel';
import { StarButton } from '../market-flow/StarButton';
import { useWatchlist } from '../market-flow/watchlist';
import type { ContractMarket } from '../options-scanner/contractScanModel';
import { deskCsv } from './deskCsv';
import type { Alert } from './alerts';
import { AlertsPanel, AlertToasts } from './AlertsPanel';
import { chunkSizes, type ChunkRule } from './chunks';
import { DeskGuide } from './DeskGuide';
import { DeskLayers } from './DeskLayers';
import { deskLink } from './deskLink';
import { BAR_KINDS, CELLS, SPANS, useDeskPrefs, type BarKind, type CellStyle, type DeskMode, type MarketView, type Span } from './deskPrefs';
import { DeskRail } from './DeskRail';
import { deskSentence, readBook, readDesk, readMinutes } from './deskRead';
import { compact, deltaShare, lotsOf, pct, priceText, signedLots } from './deskText';
import { DomLadder } from './DomLadder';
import { useDrawn } from './drawn';
import { FlowCanvas, isTimed } from './FlowCanvas';
import { gammaReading } from './gamma';
import { HeatPane } from './HeatPane';
import { marketDots, MarketMap } from './MarketPane';
import type { Level } from './paint';
import { PracticePanel } from './PracticePanel';
import { ProfilePane } from './ProfilePane';
import { ScanPane } from './ScanPane';
import { StrikesPane } from './StrikesPane';
import { EventPanel, TapePanel } from './TapePanel';
import { tapeAt, useBefore, useFlowTotals, useScan, useTape } from './tapeStore';
import { useDeskAlerts } from './useDeskAlerts';
import { usePractice } from './usePractice';

const MODES: Array<{ value: DeskMode; label: string; title: string }> = [
  { value: 'footprint', label: 'Footprint', title: 'What was bought and sold at every price inside each bar' },
  { value: 'candles', label: 'Candles', title: 'Price with large trades, zones and events over delta and volume' },
  { value: 'depth', label: 'Depth map', title: 'The order book through time' },
  { value: 'profile', label: 'Profile', title: 'Time and volume at each price' },
  { value: 'strikes', label: 'Strikes', title: 'Option positions, gamma and volatility by strike' },
  { value: 'market', label: 'Market', title: 'Every name: price change against who traded' },
];
const CELL_TEXT: Record<CellStyle, string> = { sides: 'Sold × bought', delta: 'Delta', volume: 'Volume' };
const GRADE: Record<TapeKind, { text: string; tip: string } | null> = {
  trades: { text: 'Live trades', tip: 'Every traded quantity as the broker’s feed sent it' },
  estimated: { text: 'Estimated', tip: 'This source gives one-minute candles, not trades: the sides are worked out from how far price moved' },
  modelled: { text: 'Modelled trades', tip: 'Prices are the session’s own; the trades and the order book are modelled to fit them' },
  none: null,
};
const LOWER = ['tape', 'events', 'alerts', 'practice'] as const;
const SECONDS = [10, 15, 30];
const MARKET_VIEWS: Array<{ value: MarketView; label: string; title: string }> = [
  { value: 'map', label: 'Map', title: 'Every name: price change against delta' }, { value: 'heat', label: 'Heat map', title: 'Who led each name, quarter hour by quarter hour' }, { value: 'scan', label: 'Scanner', title: 'Order-flow moments across every name' },
];

export interface FlowDeskProps {
  flow: MarketFlow;
  market: ContractMarket | null;
  /** The moment looked back to; null is live. */
  cut: number | null;
  symbol: string;
  onSymbol: (symbol: string) => void;
  onFind: () => void;
  layout: 'desktop' | 'tablet' | 'phone';
  /** Already a page of its own: no link to open one. */
  own?: boolean;
  /** More tools for the header's right end. */
  tools?: ReactNode;
}

/** One name's order flow in full: its chart six ways, its book, its tape and its moments, with every other name beside it. */
export function FlowDesk({ flow, market, cut, symbol, onSymbol, onFind, layout, own = false, tools }: FlowDeskProps) {
  const { prefs, set } = useDeskPrefs();
  const { mode, span, cells } = prefs;
  const { tape, version } = useTape(symbol);
  // `version` stands for the tape, which changes in place
  const view = useMemo(() => tapeAt(tape, cut), [tape, version, cut]);
  const stock = useMemo(() => flow.stocks.find(item => item.symbol === symbol) ?? null, [flow.stocks, symbol]);
  const watchlist = useWatchlist();
  const rail = layout === 'desktop';
  const totalsFile = useFlowTotals(cut, rail || mode === 'market');
  const totals = useMemo(() => new Map((totalsFile?.totals ?? []).map(total => [total.s, total])), [totalsFile]);

  const session = view.session || flow.date;
  const { open } = useMemo(() => marketSessionBounds(Date.parse(`${session}T12:00:00+05:30`)), [session]);
  const oiAt = useMemo(() => new Map((stock?.candles ?? []).map(candle => [candle.at, candle.oi])), [stock?.candles]);
  // The book's history and the closed minutes are read again only when there is more of them.
  const ofBook = useMemo(() => readBook(view), [tape, cut, session, view.depth.length]);
  const ofMinutes = useMemo(() => readMinutes(view, open), [tape, cut, session, open, view.minutes.length]);
  const read = useMemo(() => readDesk(view, open, prefs.ratio, oiAt, { ...ofBook, ...ofMinutes }), [view, open, prefs.ratio, oiAt, ofBook, ofMinutes]);
  const before = useBefore(symbol, view.session);

  const series = useMemo(() => market?.series.filter(item => item.symbol === symbol).sort((a, b) => a.expiry.localeCompare(b.expiry))[0] ?? null, [market, symbol]);
  const gamma = useMemo(() => (series ? gammaReading(series) : null), [series]);
  // Strikes are levels of the index or stock; the chart is its future. Each is moved by what now lies between the two.
  const basis = gamma && read.price && Math.abs(read.price / gamma.spot - 1) < 0.05 ? read.price - gamma.spot : 0;
  const options = useMemo<Level[]>(() => {
    if (!gamma) return [];
    const at = (strike: number | null, name: string, dash: number[]): Level[] => (strike ? [{ price: strike + basis, name: `${name}, spot ${levelText(Math.round(strike * 100) / 100)}`, tag: '', dash }] : []);
    const walls = gamma.callWall === gamma.putWall ? at(gamma.callWall, 'Call and put wall', [8, 4]) : [...at(gamma.callWall, 'Call wall', [8, 4]), ...at(gamma.putWall, 'Put wall', [8, 4])];
    return [...walls, ...at(gamma.flip ? Math.round(gamma.flip) : null, 'Gamma flip', [2, 4])];
  }, [gamma, basis]);

  const earlier = useMemo<Level[]>(() => {
    if (!prefs.layers.before || !before) return [];
    return ([['high', 'Prev. high'], ['low', 'Prev. low'], ['close', 'Prev. close'], ['poc', 'Prev. POC']] as const).flatMap(([key, name]) => (before[key] ? [{ price: before[key]!, name, dash: [1, 3] }] : []));
  }, [before, prefs.layers.before]);
  const { drawn, act } = useDrawn(symbol, session);
  const practice = usePractice(view, version, read.price);
  const mine = useMemo<Level[]>(() => [...earlier, ...drawn.lines.map(price => ({ price, name: 'Your line', dash: [10, 3] })), ...practice.levels], [earlier, drawn.lines, practice.levels]);
  const alerts = useDeskAlerts(view, version, read, drawn.lines, watchlist);
  const scan = useScan(cut, mode === 'market' && prefs.market === 'scan');

  // A source without single trades can close bars by what its minutes hold, not by seconds or by count.
  const sided = view.kind === 'trades' || view.kind === 'modelled';
  const barKinds: readonly BarKind[] = sided ? BAR_KINDS : BAR_KINDS.filter(kind => kind !== 'seconds' && kind !== 'trades');
  const bars = barKinds.includes(prefs.bars) ? prefs.bars : 'time';
  // A name's three sizes are settled once it has traded a while, and then stay: bars must not be cut afresh as the day fills up.
  const settled = useRef<{ key: string; sizes: number[] }>({ key: '', sizes: [] });
  const ripe = Math.min(60, tape.minutes.length - (tape.minutes.length % 15));
  const sizes = useMemo(() => {
    if (bars === 'time') return [];
    if (bars === 'seconds') return SECONDS;
    const key = `${symbol}|${session}|${bars}|${view.band}|${ripe}`;
    if (settled.current.key !== key) settled.current = { key, sizes: chunkSizes(bars, tape.minutes, view.band, view.lot) };
    return settled.current.sizes;
  }, [bars, symbol, session, view.band, view.lot, ripe, tape]);
  const rule = useMemo<ChunkRule | null>(() => (bars === 'time' || !sizes.length ? null : { by: bars, size: sizes[prefs.size] }), [bars, sizes, prefs.size]);
  const sizeText = (size: number) => (bars === 'seconds' ? `${size}s` : bars === 'range' ? `${Number(size.toFixed(2))} ${size === 1 ? 'point' : 'points'}` : bars === 'trades' ? `${compact(size)} trades` : `${compact(size / view.lot)} lots`);

  const [jump, setJump] = useState<{ at: number } | null>(null);
  const nextJump = useRef<{ at: number } | null>(null);
  const [guide, setGuide] = useState(false);
  const [lower, setLower] = useRememberedChoice<typeof LOWER[number]>('orderFlow:deskLower:v1', LOWER, 'tape');
  // Opened at a moment (from the scanner), the chart goes there; opened otherwise, it starts at the latest.
  useEffect(() => { setJump(nextJump.current); nextJump.current = null; }, [symbol]);
  // On a phone the row of charts is wider than the screen: the one shown stays in sight.
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = bar.current?.querySelector<HTMLElement>('.mf-desk__modes .is-active');
    const track = on?.parentElement;
    if (on && track && track.scrollWidth > track.clientWidth) track.scrollLeft = on.offsetLeft - (track.clientWidth - on.offsetWidth) / 2;
  }, [mode, layout]);

  const grade = tape.state === 'live' || view.minutes.length ? GRADE[view.kind] : null;
  const share = deltaShare(read.buy, read.sell);
  const average = read.vwap.at(-1)?.vwap;
  const timed = isTimed(mode);
  const phone = layout === 'phone';
  const save = () => saveCsv(`order-flow-${mode === 'market' ? mode : `${symbol}-${mode}`}-${session}${view.kind === 'modelled' ? '-modelled' : view.kind === 'estimated' ? '-estimated' : ''}.csv`, deskCsv(view, read, prefs, open, gamma, mode === 'market' ? marketDots(flow.stocks, totals, 'day') : [], rule, scan?.events));
  const pick = (next: string) => { onSymbol(next); if (mode === 'market') set({ mode: 'footprint' }); };
  const openAt = (next: string, at: number) => {
    if (next === symbol) setJump({ at }); else { nextJump.current = { at }; onSymbol(next); }
    if (!timed || mode === 'depth') set({ mode: 'candles' });
  };
  const onAlert = (alert: Alert) => openAt(alert.symbol, alert.at);

  const empty = tape.state === 'loading' ? 'Loading the tape…' : tape.state === 'failed' ? 'The tape could not be loaded. Trying again.' : view.kind === 'none' ? 'This source has no volume, so there is no order flow to show for it.' : cut != null ? 'Nothing had traded by then.' : 'Nothing has traded yet.';
  const body = mode === 'strikes' ? (stock ? <StrikesPane series={series} stock={stock} /> : <p className="mf-panel__none">{symbol} is not on this board.</p>)
    : mode === 'market' ? (prefs.market === 'scan' ? <ScanPane scan={scan} stocks={flow.stocks} starred={watchlist} modelled={view.kind === 'modelled'} onOpen={openAt} />
      : prefs.market === 'heat' ? <HeatPane stocks={flow.stocks} totals={totals} symbol={symbol} open={open} modelled={view.kind === 'modelled'} pending={totalsFile ? totalsFile.pending : flow.stocks.length} onPick={pick} />
        : <MarketMap stocks={flow.stocks} totals={totals} symbol={symbol} pending={totalsFile ? totalsFile.pending : flow.stocks.length} modelled={view.kind === 'modelled'} onPick={pick} />)
      : !view.minutes.length ? <p className="mf-panel__none mf-desk__wait" role="status">{empty}</p>
        : mode === 'profile' ? <ProfilePane view={view} version={version} read={read} prefs={prefs} open={open} phone={phone} />
          : timed && <FlowCanvas view={view} version={version} read={read} prefs={prefs} mode={mode} open={open} options={options} rule={rule} mine={mine} drawn={drawn} act={act} jump={jump} phone={phone} label={`${symbol} ${MODES.find(item => item.value === mode)!.label.toLowerCase()}`} />;

  return (
    <section className="mf-desk" data-layout={layout} data-mode={mode} data-sides={prefs.alt ? 'alt' : undefined} aria-label="Flow desk">
      <header className="mf-desk__head">
        <button type="button" className="mf-desk__name" onClick={onFind} title="Change the name (Ctrl K or /)">
          <SymbolMark symbol={symbol} kind={stock?.kind ?? 'stock'} size={28} showTitle={false} className="mf-logo" />
          <span><b>{symbol}</b><small>{stock?.name ?? 'Not on this board'}</small></span><CaretUpDownIcon size={14} aria-hidden="true" />
        </button>
        {stock && <StarButton symbol={symbol} size={16} />}
        <span className="mf-desk__price"><b>{read.price ? priceText(read.price) : '—'}</b><ChangeText value={stock?.futDay?.priceChangePct ?? stock?.changePct ?? null} /></span>
        <dl className="mf-desk__stats">
          <div title="Lots bought at the ask less lots sold at the bid, since the open"><dt>Delta</dt><dd className={share >= 0 ? 'is-up' : 'is-down'}>{signedLots(read.buy - read.sell, view.lot)} <small>{pct(share)}</small></dd></div>
          <div title="Lots traded since the open"><dt>Volume</dt><dd>{lotsOf(read.buy + read.sell, view.lot)}</dd></div>
          <div title="The price that traded most"><dt>POC</dt><dd>{read.profile ? priceText(read.profile.poc) : '—'}</dd></div>
          <div title="The prices round the POC that hold 70% of the volume"><dt>Value area</dt><dd>{read.profile ? `${priceText(read.profile.val)}–${priceText(read.profile.vah)}` : '—'}</dd></div>
          <div title="The average traded price since the open"><dt>VWAP</dt><dd>{average ? priceText(average) : '—'}</dd></div>
        </dl>
        <span className="mf-desk__tools">
          {grade && <button type="button" className={`mf-grade is-${view.kind}`} title={grade.tip} onClick={() => setGuide(true)}>{grade.text}</button>}
          {tape.state === 'lost' && <span className="mf-grade is-lost" role="status">Reconnecting…</span>}
          <button type="button" className="mf-popup__tool" aria-label="How to read the flow desk" title="How to read the flow desk" onClick={() => setGuide(true)}><QuestionIcon size={17} aria-hidden="true" /></button>
          <button type="button" className="mf-popup__tool" aria-label="Save what is shown as CSV" title="Save what is shown as CSV" disabled={!view.minutes.length} onClick={save}><DownloadSimpleIcon size={17} aria-hidden="true" /></button>
          {!own && <a className="mf-popup__tool" href={deskLink(symbol)} target="_blank" rel="noreferrer" aria-label="Open the desk in its own tab" title="Open the desk in its own tab"><ArrowSquareOutIcon size={17} aria-hidden="true" /></a>}
          {tools}
        </span>
      </header>
      <div className="mf-desk__bar" ref={bar}>
        <CapsuleSegmented<DeskMode> options={MODES} value={mode} onChange={next => set({ mode: next })} ariaLabel="Chart" groupId="flow-desk-mode" size="page" className="mf-desk__modes" />
        {mode === 'market' && <CapsuleSegmented<MarketView> options={MARKET_VIEWS} value={prefs.market} onChange={next => set({ market: next })} ariaLabel="View of the market" groupId="flow-desk-market" size="page" />}
        {timed && mode !== 'depth' && <select className="mf-field" aria-label="What closes a bar" value={bars} onChange={event => set({ bars: event.target.value as BarKind })}>{barKinds.map(kind => <option key={kind} value={kind}>{`${phone ? 'By' : 'Bars by'} ${kind}`}</option>)}</select>}
        {timed && mode !== 'depth' && bars !== 'time' && <CapsuleSegmented<string> options={sizes.map((size, i) => ({ value: String(i), label: sizeText(size) }))} value={String(prefs.size)} onChange={next => set({ size: Number(next) as 0 | 1 | 2 })} ariaLabel="Size of a bar" groupId="flow-desk-size" size="page" className="mf-desk__size" />}
        {timed && mode !== 'depth' && bars === 'time' && <CapsuleSegmented<string> options={SPANS.map(value => ({ value: String(value), label: `${value}m` }))} value={String(span)} onChange={next => set({ span: Number(next) as Span })} ariaLabel="Minutes a bar" groupId="flow-desk-span" size="page" />}
        {mode === 'footprint' && <CapsuleSegmented<CellStyle> options={CELLS.map(value => ({ value, label: CELL_TEXT[value] }))} value={cells} onChange={next => set({ cells: next })} ariaLabel="What a cell shows" groupId="flow-desk-cells" size="page" />}
        {mode === 'profile' && <CapsuleSegmented<string> options={[{ value: 'whole', label: 'Together' }, { value: 'split', label: 'By half hour' }]} value={prefs.split ? 'split' : 'whole'} onChange={next => set({ split: next === 'split' })} ariaLabel="Letters" groupId="flow-desk-letters" size="page" />}
        {(timed || mode === 'profile') && <DeskLayers prefs={prefs} set={set} band={view.band} />}
      </div>
      {rail && <DeskRail stocks={flow.stocks} totals={totals} symbol={symbol} onPick={onSymbol} watchlist={watchlist} />}
      <div className="mf-desk__main">{body}<AlertToasts alerts={alerts} onPick={onAlert} /></div>
      {mode !== 'market' && (
        <aside className="mf-desk__side">
          <DomLadder view={view} version={version} price={read.price} show={prefs.ladder} onShow={ladder => set({ ladder })} practice={lower === 'practice' && practice.ready ? { orders: practice.book.orders, average: practice.book.lots ? practice.book.average : null, put: practice.put } : null} />
          <section className={`mf-desk__lower is-${lower}`} aria-label="Tape, events, alerts and practice">
            <CapsuleSegmented<typeof LOWER[number]> options={[{ value: 'tape', label: 'Tape' }, { value: 'events', label: 'Events', count: read.events.length || undefined }, { value: 'alerts', label: 'Alerts' }, { value: 'practice', label: 'Practice' }]} value={lower} onChange={setLower} ariaLabel="Tape, events, alerts or practice" groupId="flow-desk-lower" size="page" fill />
            {lower === 'tape' ? <TapePanel view={view} version={version} least={prefs.least} onLeast={least => set({ least })} />
              : lower === 'alerts' ? <AlertsPanel alerts={alerts} lines={drawn.lines} act={act} view={view} price={read.price} />
              : lower === 'practice' ? <PracticePanel practice={practice} price={read.price} lot={view.lot} symbol={symbol} session={session} />
              : <EventPanel events={read.events} sentence={deskSentence(read, view.minutes, view.now)} estimated={read.estimated} onPick={event => { if (!timed || mode === 'depth') set({ mode: 'candles' }); setJump({ at: event.at }); }} />}
          </section>
        </aside>
      )}
      {guide && <DeskGuide kind={view.kind} onClose={() => setGuide(false)} />}
    </section>
  );
}
