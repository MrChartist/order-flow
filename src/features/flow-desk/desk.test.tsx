import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { foldPrint, MINUTE_MS, packMinute, type Book, type FlowTotal, type Print, type TapeKind, type TapeMinute, type TapeSnapshot } from '@/lib/orderFlow';
import type { FlowStock, MarketFlow } from '../market-flow/marketFlowModel';
import { deskCsv } from './deskCsv';
import { deskInAddress, deskLink } from './deskLink';
import { DEFAULT_PREFS, type DeskPrefs } from './deskPrefs';
import { readDesk } from './deskRead';
import { FlowDesk } from './FlowDesk';
import { marketDots } from './MarketPane';
import { TapeStore, tapeAt } from './tapeStore';

const OPEN = Date.parse('2026-12-23T09:15:00+05:30');
const at = (minute: number, ms = 0) => OPEN + minute * MINUTE_MS + ms;
const LOT = 10;
const PRINTS: Print[] = [[at(0, 100), 100, 20, 1], [at(0, 200), 101, 50, -1], [at(1), 102, 300, 1], [at(6), 101, 40, -1], [at(7), 99, 90, -1]];
const BOOK: Book = { at: at(7, 500), bids: [[99, 70, 2], [98, 30, 1]], asks: [[100, 50, 2], [101, 50, 1]] };

function snapshot(prints: Print[] = PRINTS, change: Partial<TapeSnapshot> = {}): TapeSnapshot {
  const minutes: TapeMinute[] = [];
  for (const print of prints) foldPrint(minutes, print, 1);
  return { schema: 1, symbol: 'ACME', session: '2026-12-23', kind: 'modelled', at: at(8), seq: prints.length, band: 1, lot: LOT, minutes: minutes.map(packMinute), big: [[...PRINTS[2]]], recent: prints.map(print => [...print] as Print), depth: [[at(7), 99, 100, 98, [30, 70, 50, 50]]], book: BOOK, ...change };
}
const store = (first = snapshot()) => { const tape = new TapeStore('ACME'); tape.load(first); return tape; };
const traded = (tape: { minutes: TapeMinute[] }) => tape.minutes.reduce((sum, minute) => [sum[0] + minute.buy, sum[1] + minute.sell], [0, 0]);

describe('the tape in the page', () => {
  it('adds the trades that come after the snapshot, and none of them twice', () => {
    const tape = store();
    expect(traded(tape)).toEqual([320, 180]);
    // The stream can start a little before the snapshot ended: trades 4 and 5 are in it already.
    tape.apply({ at: at(8, 100), from: 3, prints: [PRINTS[3], PRINTS[4], [at(8, 50), 100, 10, 1]] });
    expect(traded(tape)).toEqual([330, 180]);
    expect(tape.recent).toHaveLength(6);
    expect(tape.seq).toBe(6);
    tape.apply({ at: at(8, 200), from: 3, prints: [PRINTS[3], PRINTS[4], [at(8, 50), 100, 10, 1]] });
    expect(traded(tape)).toEqual([330, 180]);
  });

  it('puts heard minutes over estimated ones, and never the other way', () => {
    const tape = store();
    const estimate = { ...tape.minutes[0], est: true, buy: 1, sell: 1 };
    tape.apply({ at: at(8), from: 5, prints: [], minutes: [packMinute(estimate)] });
    expect(tape.minutes[0].buy).toBe(20);
    tape.minutes[0].est = true;
    tape.apply({ at: at(8), from: 5, prints: [], minutes: [packMinute({ ...estimate, est: false, buy: 77 })] });
    expect(tape.minutes[0].buy).toBe(77);
  });

  it('keeps one column of the book for each quarter minute', () => {
    const tape = store();
    tape.apply({ at: at(7, 9000), from: 5, prints: [], book: { ...BOOK, at: at(7, 9000), bids: [[99, 10, 1]] } });
    expect(tape.depth).toHaveLength(1);
    tape.apply({ at: at(7, 16_000), from: 5, prints: [], book: { ...BOOK, at: at(7, 16_000) } });
    expect(tape.depth.map(column => column.at)).toEqual([at(7), at(7, 15_000)]);
  });

  it('looks back without showing anything that came later', () => {
    const view = tapeAt(store(), at(2));
    expect(view.minutes.map(minute => minute.at)).toEqual([at(0), at(1)]);
    expect(view.recent.every(print => print[0] <= at(2))).toBe(true);
    expect(view.depth).toEqual([]);
    expect(view.book).toBeNull();
    expect(view.thinned).toBe(false);
  });

  it('stands where trading stopped once the session is over, and at the clock before that', () => {
    expect(tapeAt(store(snapshot(PRINTS, { at: at(600) })), null).now).toBe(at(8));
    expect(tapeAt(store(snapshot(PRINTS, { at: at(30) })), null).now).toBe(at(30));
  });

  it('says so when only the largest trades are left that far back', () => {
    const view = tapeAt(store(snapshot(PRINTS, { recent: PRINTS.slice(-1).map(print => [...print] as Print) })), at(2));
    expect(view.thinned).toBe(true);
    expect(view.recent).toEqual([PRINTS[2]]);
  });
});

describe('the address', () => {
  it('reads back the name its link carries, whatever is in it', () => {
    for (const symbol of ['RELIANCE', 'M&M', 'BAJAJ-AUTO']) expect(deskInAddress(deskLink(symbol))).toBe(symbol);
    expect(deskInAddress('?desk=')).toBeNull();
    expect(deskInAddress('?chart=TCS')).toBeNull();
  });
});

const reading = (priceChangePct: number) => ({ priceChangePct });
const stock = (symbol: string, move: number) => ({ symbol, name: `${symbol} Ltd`, kind: 'stock', lot: LOT, changePct: move, futDay: reading(move), futHour: reading(-move), futQuarter: null, candles: [], profile: [] }) as unknown as FlowStock;
const total = (s: string, buy: number, sell: number): FlowTotal => ({ s, kind: 'modelled', price: 100, day: [buy, sell], hour: [sell, buy], quarter: [0, 0], big: [0, 0], run: [0, 1, 2] });

describe('the market map', () => {
  const stocks = [stock('ACME', 2), stock('OTHER', -1), stock('QUIET', 1)];
  const totals = new Map([total('ACME', 300, 100), total('OTHER', 0, 0)].map(item => [item.s, item]));
  it('places a name by its move and its delta, and leaves out what has not traded', () => {
    expect(marketDots(stocks, totals, 'day')).toMatchObject([{ symbol: 'ACME', move: 2, share: 50, units: 20, value: 40_000 }]);
    expect(marketDots(stocks, totals, '1h')).toMatchObject([{ symbol: 'ACME', move: -2, share: -50 }]);
    expect(marketDots(stocks, totals, '15m')).toEqual([]);
  });
});

describe('what is saved', () => {
  const rows = (change: Partial<DeskPrefs>) => {
    const view = tapeAt(store(), null);
    return deskCsv(view, readDesk(view, OPEN, 3, new Map()), { ...DEFAULT_PREFS, ...change }, OPEN, null, marketDots([stock('ACME', 2)], new Map([['ACME', total('ACME', 300, 100)]]), 'day')).replace('\uFEFF', '').trim().split(/\r?\n/);
  };
  it('holds each bar of the candles, in lots', () => {
    const [head, ...bars] = rows({ mode: 'candles' });
    expect(head).toMatch(/^Time,Open,High,Low,Close,Bought,Sold,Volume,Delta/);
    expect(bars[0]).toMatch(/^09:15,100,102,100,102,32,5,37,27,/);
    expect(bars).toHaveLength(2);
  });
  it('holds each row of the footprint, and its sides add up to the bar', () => {
    const cells = rows({ mode: 'footprint' }).slice(1).map(row => row.split(',')).filter(row => row[0] === '09:15');
    expect(cells.map(row => [row[1], row[3], row[4]])).toEqual([['102', '0', '30'], ['101', '5', '0'], ['100', '0', '2']]);
  });
  it('holds every name of the market map', () => {
    expect(rows({ mode: 'market' })[1]).toBe('ACME,2,50,20,0,modelled');
  });
});

/** A stream the test feeds by hand. */
class FakeSource {
  static last: FakeSource | null = null;
  url: string;
  readyState = 1;
  onerror: (() => void) | null = null;
  closed = false;
  private heard = new Map<string, (event: MessageEvent<string>) => void>();
  constructor(url: string) { this.url = url; FakeSource.last = this; }
  addEventListener(name: string, listener: (event: MessageEvent<string>) => void) { this.heard.set(name, listener); }
  close() { this.closed = true; }
  send(name: string, data: unknown) { act(() => this.heard.get(name)?.({ data: JSON.stringify(data) } as MessageEvent<string>)); }
}

/** jsdom has no canvas: this one takes every call and remembers the words written. */
function fakeCanvas(words: string[]) {
  const gradient = { addColorStop: () => undefined };
  return new Proxy({} as Record<string, unknown>, {
    get: (held, key: string) => key in held ? held[key]
      : key === 'fillText' ? (text: string) => void words.push(text)
        : key === 'measureText' ? (text: string) => ({ width: text.length * 6 })
          : key === 'createLinearGradient' ? () => gradient
            : key === 'createImageData' ? (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) })
              : () => undefined,
    set: (held, key: string, value) => { held[key] = value; return true; },
  });
}

const flow = { date: '2026-12-23', window: 'day', stocks: [stock('ACME', 2), stock('OTHER', -1)] } as unknown as MarketFlow;
const words: string[] = [];
const desk = (change: Partial<Parameters<typeof FlowDesk>[0]> = {}) => <FlowDesk flow={flow} market={null} cut={null} symbol="ACME" onSymbol={() => undefined} onFind={() => undefined} layout="desktop" {...change} />;
const begin = (kind: TapeKind = 'modelled', change: Partial<TapeSnapshot> = {}) => FakeSource.last!.send('tape', snapshot(PRINTS, { kind, ...change }));

describe('the flow desk', () => {
  beforeEach(() => {
    localStorage.clear();
    words.length = 0;
    vi.stubGlobal('EventSource', FakeSource);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ schema: 1, session: '2026-12-23', at: at(8), pending: 0, totals: [total('ACME', 320, 180), total('OTHER', 10, 30)] }))));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => fakeCanvas(words)) as never);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 900, height: 600, top: 0, left: 0, right: 900, bottom: 600, x: 0, y: 0, toJSON: () => ({}) } as DOMRect);
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  const frame = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 40)); });

  it('follows one name: its totals, its book and its tape, and closes the stream when it leaves', async () => {
    const view = render(desk());
    expect(screen.getByText('Loading the tape…')).toBeInTheDocument();
    expect(FakeSource.last!.url).toBe('/api/flow/ACME/stream');
    begin();
    const head = view.container.querySelector<HTMLElement>('.mf-desk__stats')!;
    // 320 bought less 180 sold, in lots of ten.
    expect(head).toHaveTextContent('+14');
    expect(head).toHaveTextContent('+28.0%');
    expect(screen.getByRole('region', { name: 'Order book' })).toHaveTextContent('50%');
    expect(within(screen.getByRole('region', { name: 'Tape and events' })).getAllByRole('listitem')).toHaveLength(5);
    await frame();
    // The footprint's own figures reach the canvas.
    expect(words).toContain('30');
    const source = FakeSource.last!;
    view.unmount();
    await new Promise(resolve => setTimeout(resolve, 150));
    expect(source.closed).toBe(true);
  });

  it('never shows modelled or estimated trades without saying so', () => {
    const view = render(desk());
    begin('modelled');
    expect(screen.getByRole('button', { name: 'Modelled trades' })).toBeInTheDocument();
    expect(view.container.querySelector('.mf-fc__grade')).toHaveTextContent('Modelled trades and book');
    begin('estimated', { book: null, depth: [] });
    expect(screen.getByRole('button', { name: 'Estimated' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Depth map' }));
    expect(screen.getByText(/This source sends no order book, so there is no depth map/)).toBeInTheDocument();
    begin('trades');
    expect(screen.queryByText(/no depth map/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Live trades' })).toBeInTheDocument();
    expect(view.container.querySelector('.mf-fc__grade')).toBeNull();
  });

  it('opens every chart, and remembers the last', async () => {
    const view = render(desk());
    begin();
    for (const [name, mode] of [['Candles', 'candles'], ['Depth map', 'depth'], ['Profile', 'profile'], ['Strikes', 'strikes'], ['Market', 'market'], ['Footprint', 'footprint'], ['Profile', 'profile']] as const) {
      fireEvent.click(screen.getByRole('radio', { name }));
      await frame();
      expect(view.container.querySelector('.mf-desk')).toHaveAttribute('data-mode', mode);
    }
    expect(JSON.parse(localStorage.getItem('orderFlow:desk:v1')!)).toMatchObject({ mode: 'profile' });
  });

  it('puts nonsense in its memory back to the defaults', () => {
    localStorage.setItem('orderFlow:desk:v1', JSON.stringify({ mode: 'nope', span: 7, ratio: 99, merge: -4, panes: { candles: ['pace', 'nope'] }, layers: { vwap: 'yes' } }));
    const view = render(desk());
    begin();
    expect(view.container.querySelector('.mf-desk')).toHaveAttribute('data-mode', 'footprint');
    expect(screen.getByRole('radio', { name: '5m' })).toBeChecked();
  });

  it('opens a name from the market map, and from the list beside the chart', async () => {
    const onSymbol = vi.fn();
    render(desk({ onSymbol }));
    begin();
    await frame();
    fireEvent.click(within(screen.getByRole('navigation', { name: /names/i })).getByRole('button', { name: /OTHER/ }));
    expect(onSymbol).toHaveBeenLastCalledWith('OTHER');
  });

  it('says what is wrong when there is nothing to draw', () => {
    render(desk());
    begin('none', { minutes: [], recent: [], big: [], depth: [], book: null });
    expect(screen.getByText(/This source has no volume/)).toBeInTheDocument();
    cleanup();
    render(desk());
    act(() => FakeSource.last!.onerror?.());
    expect(screen.getByText('The tape could not be loaded. Trying again.')).toBeInTheDocument();
  });

  it('explains itself', () => {
    render(desk());
    begin();
    fireEvent.click(screen.getByRole('button', { name: 'How to read the flow desk' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Stacked imbalance');
  });
});
