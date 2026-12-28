import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MarketFlow } from './marketFlowModel';

const flow = { date: '2026-10-09', window: 'day', stocks: [], bullish: [], bearish: [], rangebound: [] } as unknown as MarketFlow;
vi.mock('./useMarketFlow', () => ({ useMarketFlow: () => ({ flow, signals: [], session: '2026-10-09', liveEdge: null, error: null }) }));

import { chartInAddress, chartLink } from './chartLink';
import { FlowChartPage } from './FlowChartPage';

afterEach(cleanup);

describe('the chart as its own page', () => {
  it('reads back the name its link carries, whatever is in it', () => {
    for (const symbol of ['RELIANCE', 'M&M', 'BAJAJ-AUTO']) expect(chartInAddress(chartLink(symbol))).toBe(symbol);
    expect(chartInAddress('?chart=tcs')).toBe('TCS');
    expect(chartInAddress('')).toBeNull();
    expect(chartInAddress('?chart=')).toBeNull();
  });
  it('titles the tab, says when the name is unknown and links back to the board', () => {
    render(<FlowChartPage universe={[]} symbol="NOPE" />);
    expect(document.title).toBe('NOPE chart · Order Flow');
    expect(screen.getByText('NOPE is not on this board.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Board' })).toHaveAttribute('href', '/');
  });
});
