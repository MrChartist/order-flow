import { useEffect, useState } from 'react';
import { chartInAddress } from '@/features/market-flow/chartLink';
import { FlowChartPage } from '@/features/market-flow/FlowChartPage';
import { MarketFlowPage } from '@/features/market-flow/MarketFlowPage';
import { loadUnderlyings, type Underlying } from '@/lib/underlyings';

export default function App() {
  const [universe, setUniverse] = useState<Underlying[]>([]);
  useEffect(() => { loadUnderlyings().then(setUniverse); }, []);
  // One name's chart as its own page (?chart=SYMBOL); anything else is the board.
  const [chart] = useState(() => chartInAddress());
  if (chart) return <FlowChartPage universe={universe} symbol={chart} />;
  return <MarketFlowPage universe={universe} />;
}
