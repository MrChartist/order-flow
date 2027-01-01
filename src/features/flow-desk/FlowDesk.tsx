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
import { DeskGuide } from './DeskGuide';
import { DeskLayers } from './DeskLayers';
import { deskLink } from './deskLink';
import { CELLS, SPANS, useDeskPrefs, type CellStyle, type DeskMode, type Span } from './deskPrefs';
import { DeskRail } from './DeskRail';
import { deskSentence, readDesk } from './deskRead';
import { deltaShare, lotsOf, pct, priceText, signedLots } from './deskText';
import { DomLadder } from './DomLadder';
import { FlowCanvas, isTimed } from './FlowCanvas';
import { gammaReading } from './gamma';
import { marketDots, MarketPane } from './MarketPane';
import type { Level } from './paint';
import { ProfilePane } from './ProfilePane';
import { StrikesPane } from './StrikesPane';
import { EventPanel, TapePanel } from './TapePanel';
import { tapeAt, useFlowTotals, useTape } from './tapeStore';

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
const LOWER = ['tape', 'events'] as const;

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
  const read = useMemo(() => readDesk(view, open, prefs.ratio, oiAt), [view, open, prefs.ratio, oiAt]);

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

  const [jump, setJump] = useState<{ at: number } | null>(null);
  const [guide, setGuide] = useState(false);
  const [lower, setLower] = useRememberedChoice<typeof LOWER[number]>('orderFlow:deskLower:v1', LOWER, 'tape');
  useEffect(() => { setJump(null); }, [symbol]);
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
  const save = () => saveCsv(`order-flow-${mode === 'market' ? mode : `${symbol}-${mode}`}-${session}${view.kind === 'modelled' ? '-modelled' : view.kind === 'estimated' ? '-estimated' : ''}.csv`, deskCsv(view, read, prefs, open, gamma, mode === 'market' ? marketDots(flow.stocks, totals, 'day') : []));
  const pick = (next: string) => { onSymbol(next); if (mode === 'market') set({ mode: 'footprint' }); };

  const empty = tape.state === 'loading' ? 'Loading the tape…' : tape.state === 'failed' ? 'The tape could not be loaded. Trying again.' : view.kind === 'none' ? 'This source has no volume, so there is no order flow to show for it.' : cut != null ? 'Nothing had traded by then.' : 'Nothing has traded yet.';
  const body = mode === 'strikes' ? (stock ? <StrikesPane series={series} stock={stock} /> : <p className="mf-panel__none">{symbol} is not on this board.</p>)
    : mode === 'market' ? <MarketPane stocks={flow.stocks} totals={totals} symbol={symbol} pending={totalsFile ? totalsFile.pending : flow.stocks.length} modelled={view.kind === 'modelled'} onPick={pick} />
      : !view.minutes.length ? <p className="mf-panel__none mf-desk__wait" role="status">{empty}</p>
        : mode === 'profile' ? <ProfilePane view={view} version={version} read={read} prefs={prefs} open={open} phone={phone} />
          : timed && <FlowCanvas view={view} version={version} read={read} prefs={prefs} mode={mode} open={open} options={options} jump={jump} phone={phone} label={`${symbol} ${MODES.find(item => item.value === mode)!.label.toLowerCase()}`} />;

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
        {timed && mode !== 'depth' && <CapsuleSegmented<string> options={SPANS.map(value => ({ value: String(value), label: `${value}m` }))} value={String(span)} onChange={next => set({ span: Number(next) as Span })} ariaLabel="Minutes a bar" groupId="flow-desk-span" size="page" />}
        {mode === 'footprint' && <CapsuleSegmented<CellStyle> options={CELLS.map(value => ({ value, label: CELL_TEXT[value] }))} value={cells} onChange={next => set({ cells: next })} ariaLabel="What a cell shows" groupId="flow-desk-cells" size="page" />}
        {mode === 'profile' && <CapsuleSegmented<string> options={[{ value: 'whole', label: 'Together' }, { value: 'split', label: 'By half hour' }]} value={prefs.split ? 'split' : 'whole'} onChange={next => set({ split: next === 'split' })} ariaLabel="Letters" groupId="flow-desk-letters" size="page" />}
        {(timed || mode === 'profile') && <DeskLayers prefs={prefs} set={set} band={view.band} />}
      </div>
      {rail && <DeskRail stocks={flow.stocks} totals={totals} symbol={symbol} onPick={onSymbol} watchlist={watchlist} />}
      <div className="mf-desk__main">{body}</div>
      {mode !== 'market' && (
        <aside className="mf-desk__side">
          <DomLadder view={view} version={version} price={read.price} />
          <section className="mf-desk__lower" aria-label="Tape and events">
            <CapsuleSegmented<typeof LOWER[number]> options={[{ value: 'tape', label: 'Tape' }, { value: 'events', label: 'Events', count: read.events.length || undefined }]} value={lower} onChange={setLower} ariaLabel="Tape or events" groupId="flow-desk-lower" size="page" fill />
            {lower === 'tape' ? <TapePanel view={view} version={version} least={prefs.least} onLeast={least => set({ least })} />
              : <EventPanel events={read.events} sentence={deskSentence(read, view.minutes, view.now)} estimated={read.estimated} onPick={event => { if (!timed || mode === 'depth') set({ mode: 'candles' }); setJump({ at: event.at }); }} />}
          </section>
        </aside>
      )}
      {guide && <DeskGuide kind={view.kind} onClose={() => setGuide(false)} />}
    </section>
  );
}
