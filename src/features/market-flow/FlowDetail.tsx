import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CapsuleSegmented } from '@/components/common/CapsuleSegmented';
import { SymbolMark } from '@/components/common/SymbolMark';
import { useDialog } from '@/components/common/useDialog';
import { expiryDisplay } from '@/components/common/expiryDisplay';
import { CaretLeftIcon, CaretRightIcon, CheckIcon, MinusIcon, XIcon } from '@/assets/svg/icons';
import { marketSessionBounds } from '@/lib/marketSession';
import { useRememberedChoice } from '@/lib/remembered';
import { fmtPrice } from '@/utils/formatters';
import { barsOf } from './detailModel';
import { useFullSeries } from './feed';
import { buildUpText, ChangeText, DotMeter, signedText } from './FlowParts';
import { clockOf, compactUnits, levelText, type FlowStock, type MarketFlow } from './marketFlowModel';
import { priceOf, vwapGap } from './screenerModel';
import { Share } from './FlowScreener';
import type { FlowSignal } from './signals';
import { StarButton } from './StarButton';

const Chart = lazy(() => import('./FlowDetailChart'));
const SPANS = [1, 3, 5, 15] as const;
const SPAN_OPTIONS = SPANS.map(span => ({ value: String(span), label: `${span}m` }));

function useTheme(): 'light' | 'dark' {
  const read = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const [theme, setTheme] = useState<'light' | 'dark'>(read);
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(read()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);
  return theme;
}

interface FlowDetailProps {
  flow: MarketFlow;
  symbol: string;
  signals: readonly FlowSignal[];
  onOpen: (symbol: string) => void;
  onClose: () => void;
}

/** One name in full: its future through the session, the order book's lean, what its options say and the day's moments. */
export function FlowDetail({ flow, symbol, signals, onOpen, onClose }: FlowDetailProps) {
  const ref = useDialog<HTMLDivElement>(true, onClose, { initialFocus: 'container' });
  const theme = useTheme();
  const [span, setSpan] = useRememberedChoice<number>('orderFlow:chartMinutes:v1', SPANS, 3);
  const stock = useMemo(() => flow.stocks.find(item => item.symbol === symbol) ?? null, [flow.stocks, symbol]);
  const list = stock?.side === 'bullish' ? flow.bullish : stock?.side === 'bearish' ? flow.bearish : flow.rangebound;
  const at = list.findIndex(item => item.symbol === symbol);
  const step = (by: number) => { const next = list[at + by]; if (next) onOpen(next.symbol); };
  const mine = useMemo(() => signals.filter(signal => signal.symbol === symbol), [signals, symbol]);
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.target instanceof HTMLElement && event.target.closest('input, select, [role="radiogroup"], .mf-detail__chart')) return;
    if (event.key === 'ArrowLeft') step(-1);
    if (event.key === 'ArrowRight') step(1);
  };
  return (
    <div className="mf-veil" onPointerDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="mf-detail" ref={ref} role="dialog" aria-modal="true" aria-label={`${symbol} in full`} tabIndex={-1} onKeyDown={onKeyDown}>
        {!stock ? <p className="mf-panel__none">{symbol} is not on this board. <button type="button" className="mf-btn" onClick={onClose}>Close</button></p> : (
          <>
            <header className="mf-detail__head">
              <SymbolMark symbol={stock.symbol} kind={stock.kind} size={34} showTitle={false} className="mf-logo" />
              <span className="mf-detail__id"><h2>{stock.symbol}</h2><span>{stock.name}{stock.kind === 'stock' ? ` · ${stock.sectorLabel}` : ' · Index'} · lot {stock.lot}</span></span>
              <StarButton symbol={stock.symbol} size={18} />
              <span className="mf-detail__price"><b>₹{fmtPrice(priceOf(stock))}</b><ChangeText value={stock.changePct} /><small>{signedText(stock.fut?.priceChange)}</small></span>
              <CapsuleSegmented options={SPAN_OPTIONS} value={String(span)} onChange={value => setSpan(Number(value))} ariaLabel="Minutes a candle" groupId="flow-detail-span" size="page" />
              <span className="mf-detail__tools">
                <button type="button" className="mf-popup__tool" aria-label="Previous name" disabled={at <= 0} onClick={() => step(-1)}><CaretLeftIcon size={16} /></button>
                <span className="mf-popup__count">{at + 1}/{list.length}</span>
                <button type="button" className="mf-popup__tool" aria-label="Next name" disabled={at < 0 || at >= list.length - 1} onClick={() => step(1)}><CaretRightIcon size={16} /></button>
                <button type="button" className="mf-popup__tool" aria-label="Close" onClick={onClose}><XIcon size={16} /></button>
              </span>
            </header>
            <ChartArea key={stock.symbol} stock={stock} date={flow.date} span={span} theme={theme} signals={mine} />
            <aside className="mf-detail__side"><Reading stock={stock} flow={flow} signals={mine} /></aside>
          </>
        )}
      </div>
    </div>
  );
}

function ChartArea({ stock, date, span, theme, signals }: { stock: FlowStock; date: string; span: number; theme: 'light' | 'dark'; signals: readonly FlowSignal[] }) {
  const full = useFullSeries(stock.symbol, date, stock.candles);
  const bars = useMemo(() => barsOf(full, span, marketSessionBounds(Date.parse(`${date}T12:00:00+05:30`)).open), [full, span, date]);
  if (bars.length < 2) return <div className="mf-detail__main"><p className="mf-panel__none">{stock.futures === 'unavailable' ? 'No future is listed for this name.' : stock.futures === 'failed' ? 'The future could not be loaded.' : 'The future is still loading.'}</p></div>;
  return (
    <div className="mf-detail__main">
      <Suspense fallback={<div className="mf-skel" aria-hidden="true" />}><Chart stock={stock} bars={bars} span={span} theme={theme} signals={signals} /></Suspense>
    </div>
  );
}

const Fact = ({ name, tip, children }: { name: string; tip?: string; children: ReactNode }) => <div title={tip}><dt>{name}</dt><dd>{children}</dd></div>;
const none = <small>—</small>;

function Reading({ stock, flow, signals }: { stock: FlowStock; flow: MarketFlow; signals: readonly FlowSignal[] }) {
  const { insight, live } = stock;
  const heaviest = Math.max(1, ...stock.profile.flatMap(row => [row.put, row.call]));
  const spotRow = stock.profile.filter(row => row.strike <= stock.spot).length - 1;
  return (
    <>
      <section>
        <h3>Reading <small>{flow.window === 'day' ? 'since the previous close' : flow.window === '1h' ? 'the last hour' : 'the last 15 minutes'}</small></h3>
        <dl className="mf-facts">
          <Fact name="Build-up"><span className={`mf-tone is-${stock.side ?? 'flat'}`}>{buildUpText(stock)}</span></Fact>
          <Fact name="Open interest"><ChangeText value={stock.oiChangePct} neutral /> <small>{stock.fut ? compactUnits(stock.fut.oi) : ''}</small></Fact>
          <Fact name="Checks">{stock.checks.length ? <DotMeter checks={stock.checks} count /> : none}</Fact>
          <Fact name="Zone" tip="The 15 minutes in which open interest was added fastest with the move">{stock.zone ? <>{fmtPrice(stock.zone.low)}–{fmtPrice(stock.zone.high)}</> : none}</Fact>
        </dl>
      </section>
      {live && (
        <section>
          <h3>Pressure <small>near-month future</small></h3>
          <dl className="mf-facts">
            <Fact name="Waiting to buy" tip="Buyers' share of all the quantity waiting in the order book">{live.bidShare != null ? <Share value={live.bidShare} /> : none}</Fact>
            <Fact name="Buyers trading" tip="Buyers' share of the quantity traded since the server began listening, estimated from each trade's place against the bid and ask">{live.buyShare != null ? <Share value={live.buyShare} /> : none}</Fact>
            <Fact name="From VWAP" tip="The price against the session's average traded price"><ChangeText value={vwapGap(stock)} /></Fact>
            <Fact name="Volume">{compactUnits(live.volume)}</Fact>
          </dl>
        </section>
      )}
      <section>
        <h3>Options <small>{expiryDisplay(stock.expiry).label} expiry</small></h3>
        <dl className="mf-facts">
          <Fact name="Max pain" tip="The strike where option buyers as a whole would be paid least at expiry">{insight?.maxPain != null ? levelText(insight.maxPain) : none}</Fact>
          <Fact name="PCR" tip="Put open interest over call open interest">{stock.options.pcr != null ? stock.options.pcr.toFixed(2) : none}</Fact>
          <Fact name="Priced in" tip="The at-the-money call and put together: the move either way the options price in by expiry">{insight?.expectedMovePct != null ? <>±{insight.expectedMovePct.toFixed(1)}% <small>₹{fmtPrice(insight.straddle)}</small></> : none}</Fact>
          <Fact name="ATM IV" tip="Implied volatility a year, estimated from the at-the-money call and put">{insight?.atmIv != null ? `${insight.atmIv.toFixed(1)}%` : none}</Fact>
          <Fact name="Puts added at" tip="The strike with the most put open interest added since the previous close">{insight?.putAdded ? <>{levelText(insight.putAdded.strike)} <small>+{compactUnits(insight.putAdded.units)}</small></> : none}</Fact>
          <Fact name="Calls added at" tip="The strike with the most call open interest added since the previous close">{insight?.callAdded ? <>{levelText(insight.callAdded.strike)} <small>+{compactUnits(insight.callAdded.units)}</small></> : none}</Fact>
        </dl>
        {stock.profile.length > 0 && (
          <table className="mf-ladder" aria-label="Option open interest by strike">
            <thead><tr><th scope="col">Puts</th><th scope="col">Strike</th><th scope="col">Calls</th></tr></thead>
            <tbody>
              {stock.profile.map((row, i) => ({ row, i })).reverse().map(({ row, i }) => (
                <tr key={row.strike} className={i === spotRow ? 'is-spot' : ''}>
                  <td className="is-put"><i style={{ width: `${(row.put / heaviest) * 100}%` }} title={compactUnits(row.put)} /></td>
                  <th scope="row">{levelText(row.strike)}</th>
                  <td className="is-call"><i style={{ width: `${(row.call / heaviest) * 100}%` }} title={compactUnits(row.call)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {signals.length > 0 && (
        <section>
          <h3>Moments <small>{signals.length} today</small></h3>
          <ol className="mf-moments">{signals.slice(0, 12).map(signal => <li key={signal.id}><time>{clockOf(signal.at)}</time><span><b className={`mf-tone is-${signal.tone}`}>{signal.title}</b><small>{signal.detail}</small></span></li>)}</ol>
        </section>
      )}
      {stock.checks.length > 0 && (
        <section>
          <h3>Why it ranks here</h3>
          <ul className="mf-why">{stock.checks.map(check => <li key={check.id} className={check.pass == null ? 'is-unknown' : check.pass ? 'is-held' : 'is-open'}>{check.pass == null ? <MinusIcon size={12} /> : check.pass ? <CheckIcon size={12} /> : <XIcon size={12} />}<span><b>{check.label}</b><small>{check.note}</small></span></li>)}</ul>
        </section>
      )}
    </>
  );
}
