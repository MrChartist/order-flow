import { useMemo, useRef } from 'react';
import { cutSeries, type FuturesSeries, type LiveTick } from '@/lib/futuresSeries';
import { getLatestTradingSessionDate } from '@/lib/marketSession';
import { getThemeDirectory, type Underlying } from '@/lib/underlyings';
import type { ContractMarket } from '../options-scanner/contractScanModel';
import { flowFeed, useFlowFeed } from './feed';
import { buildMarketFlow, nearSeries, type FlowSettings, type MarketFlow } from './marketFlowModel';
import { Radar } from './signals';

const NO_TICKS: ReadonlyMap<string, LiveTick> = new Map();

/**
 * The market as it stood at `cut`: each spot moved back with its near future
 * (the chains hold no spot history). The option open interest stays the
 * latest: the page says so while it looks back.
 */
export function marketAt(market: ContractMarket, series: ReadonlyMap<string, FuturesSeries | null>, cut: number): ContractMarket {
  return {
    ...market, at: cut,
    series: market.series.map(chain => {
      const future = series.get(chain.symbol);
      const now = future?.candles.at(-1)?.close;
      const then = future ? cutSeries(future, cut).candles.at(-1)?.close ?? future.candles[0]?.close : null;
      return now && then ? { ...chain, spot: Math.round((chain.spot * then / now) * 100) / 100 } : chain;
    }),
  };
}

/**
 * The board, from what the server has said (feed.ts): the market file for
 * spot, previous close and option open interest; the futures for direction
 * and build-up; the ticks for the last second.
 *
 * `cut` looks back: the board as it stood at that moment of the session.
 */
export function useMarketFlow(universe: readonly Underlying[], settings: FlowSettings, cut: number | null = null) {
  const feed = useFlowFeed();
  const { market, series, failed, ticks, status } = feed;
  const sectorLabels = useMemo(() => {
    const labels = getThemeDirectory()?.sectors ?? {};
    return Object.fromEntries(Object.entries(labels).map(([id, entry]) => [id, entry.label])) as Record<string, string>;
    // The directory is read with the universe.
  }, [universe]);

  const { window: win, scope, floorPct } = settings;
  const past = useMemo(() => {
    if (cut == null || !market) return null;
    return { market: marketAt(market, series, cut), series: new Map([...series].map(([symbol, item]) => [symbol, item && cutSeries(item, cut)])) };
  }, [market, series, cut]);
  // While looking back, the live edge moving on changes nothing on the board: hold it still for the same minute.
  const shown = past ?? { market, series };
  const flow: MarketFlow | null = useMemo(
    () => (shown.market
      ? buildMarketFlow(shown.market, shown.series, universe, sectorLabels, { window: win, scope, floorPct, named: null, lines: 'all' }, { failed, ticks: cut == null ? ticks : NO_TICKS })
      : null),
    [shown.market, shown.series, universe, sectorLabels, win, scope, floorPct, failed, ticks, cut],
  );

  const counts = useMemo(() => {
    let read = 0;
    let total = 0;
    if (market) for (const item of universe) { if (!nearSeries(market, item.symbol)) continue; total++; if (series.has(item.symbol)) read++; }
    return { read, total };
  }, [market, universe, series]);

  const radar = useRef<Radar | null>(null);
  radar.current ??= new Radar();
  const minute = flow ? Math.floor((cut ?? flow.futures.latestAt ?? flow.asOf) / 60_000) : 0;
  const latest = useRef(flow);
  latest.current = flow;
  // Finished minutes only, so once a minute is often enough; `read` covers the futures landing at the start.
  const signals = useMemo(
    () => (latest.current ? radar.current!.read(latest.current.stocks, cut ?? minute * 60_000) : []),
    [minute, cut, counts.read, universe, market?.date],
  );

  return {
    flow,
    signals,
    market: shown.market,
    loading: !market,
    error: feed.error,
    provider: status?.provider ?? null,
    health: status?.feed ?? null,
    connected: feed.connected,
    tickAt: feed.tickAt,
    futuresRead: counts.read,
    futuresTotal: counts.total,
    session: status?.session ?? market?.date ?? getLatestTradingSessionDate(new Date()),
    /** The last minute read anywhere, whatever moment is shown: where the time slider ends. */
    liveEdge: useMemo(() => {
      let edge = 0;
      for (const item of series.values()) { const last = item?.candles.at(-1); if (last && last.at > edge) edge = last.at; }
      return edge ? edge + 60_000 : null;
    }, [series]),
    rescan: flowFeed.refresh,
  };
}
