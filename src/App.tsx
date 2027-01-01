import { lazy, Suspense, useEffect, useState } from 'react';
import { deskInAddress } from '@/features/flow-desk/deskLink';
import { chartInAddress } from '@/features/market-flow/chartLink';
import { FlowChartPage } from '@/features/market-flow/FlowChartPage';
import { MarketFlowPage } from '@/features/market-flow/MarketFlowPage';
import { loadUnderlyings, type Underlying } from '@/lib/underlyings';

const FlowDeskPage = lazy(() => import('@/features/flow-desk/FlowDeskPage').then(module => ({ default: module.FlowDeskPage })));

export default function App() {
  const [universe, setUniverse] = useState<Underlying[]>([]);
  useEffect(() => { loadUnderlyings().then(setUniverse); }, []);
  // One name's chart or flow desk as its own page (?chart=SYMBOL, ?desk=SYMBOL); anything else is the board.
  const [chart] = useState(() => chartInAddress());
  const [desk] = useState(() => deskInAddress());
  if (desk) return <Suspense fallback={null}><FlowDeskPage universe={universe} symbol={desk} /></Suspense>;
  if (chart) return <FlowChartPage universe={universe} symbol={chart} />;
  return <MarketFlowPage universe={universe} />;
}
