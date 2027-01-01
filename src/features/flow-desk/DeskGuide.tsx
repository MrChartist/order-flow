import type { ReactNode } from 'react';
import { XIcon } from '@/assets/svg/icons';
import { useDialog } from '@/components/common/useDialog';
import type { TapeKind } from '@/lib/orderFlow';

const TOOLS: ReadonlyArray<{ title: string; items: ReadonlyArray<readonly [string, string]> }> = [
  {
    title: 'Footprint',
    items: [
      ['Sold × bought', 'Each bar opened up: at every price, the lots sold at the bid (left) and bought at the ask (right). The cells can show delta or volume instead.'],
      ['POC', 'The price that traded most: a boxed row in each bar, a line for the session.'],
      ['Imbalance', 'One side traded at least three times what the other did a row away. Shaded deeper, with a mark on its outer edge.'],
      ['Stacked imbalance', 'Three or more in neighbouring rows. The zone is drawn on until price trades through it, when it fades.'],
      ['Unfinished auction', 'Three dots at a bar’s end: both sides were still trading at the very high or low.'],
      ['Figures for each bar', 'Delta, its share of volume, how far it ran each way inside the bar, volume, and open interest added.'],
    ],
  },
  {
    title: 'Delta and the tape',
    items: [
      ['Delta', 'Lots bought at the ask less lots sold at the bid.'],
      ['Running delta (CVD)', 'Delta added up since the open. Price and this line going different ways is a divergence, marked D.'],
      ['Absorption', 'Marked A. One side pushed hard and price did not go with it: someone was filling them.'],
      ['Exhaustion', 'Marked X. A new high or low on hardly any trade, and price turned back.'],
      ['Large trades', 'Bubbles, sized by lots. A solid ring bought, a broken ring sold.'],
      ['Tape and its speed', 'Trades as they come, newest first, with the last minute’s count against the usual.'],
    ],
  },
  {
    title: 'Order book',
    items: [
      ['Ladder', 'Lots waiting to buy and sell at each price, with what traded there in the last five minutes at the edges.'],
      ['Depth map', 'The book through time. The deeper the colour, the more was waiting at that price; the line is the price.'],
    ],
  },
  {
    title: 'Profiles and averages',
    items: [
      ['Volume profile', 'Volume at each price over the session, split by side.'],
      ['Value area', 'The prices round the POC that hold 70% of the volume: VAH is its top, VAL its bottom.'],
      ['Market profile', 'Time at price. Each half hour is a letter, printed once at each price it reached.'],
      ['First hour', 'Its range, drawn as a bracket (the initial balance).'],
      ['Single prints', 'Prices only one half hour passed through: shaded.'],
      ['Poor high, poor low', 'Two or more half hours stopped at the same row: the end looks unfinished.'],
      ['VWAP', 'The average traded price since the open, with bands one and two deviations away.'],
    ],
  },
  {
    title: 'Options and the market',
    items: [
      ['Strikes', 'Put and call open interest by strike, what was added today, net gamma and implied volatility.'],
      ['Gamma flip and walls', 'Above the flip, hedging tends to calm moves; below it, to feed them. The walls are the strikes with the most call and put gamma.'],
      ['Market', 'Every name by price change and delta. Hollow dots moved against their trades.'],
    ],
  },
];

const SOURCE: Record<TapeKind, ReactNode> = {
  trades: <>The trades and the book here are <b>real</b>, as the broker’s feed sent them. The feed sends a few updates a second, so several trades between two updates count as one.</>,
  estimated: <>This source gives one-minute candles, not trades. The sides are <b>estimated</b> from how far price moved in each minute, so imbalances, absorption and the tape are left out.</>,
  modelled: <>The prices are the session’s own. The trades and the order book here are <b>modelled</b> to fit them, as a replay and the demo have neither. Use them to learn the tools, not to judge a day.</>,
  none: <>This source has neither trades nor volume, so there is no order flow to show.</>,
};

/** What each tool shows and how to read it. */
export function DeskGuide({ kind, onClose }: { kind: TapeKind; onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(true, onClose, { initialFocus: 'container' });
  return (
    <div className="mf-veil" onPointerDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="mf-guide" ref={ref} role="dialog" aria-modal="true" aria-label="How to read the flow desk" tabIndex={-1}>
        <header><h2>How to read the flow desk</h2><button type="button" className="mf-popup__tool" aria-label="Close" onClick={onClose}><XIcon size={16} /></button></header>
        <div className="mf-guide__body">
          <p className="mf-guide__source">{SOURCE[kind]}</p>
          {TOOLS.map(group => (
            <section key={group.title}>
              <h3>{group.title}</h3>
              <dl>{group.items.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
            </section>
          ))}
          <p className="mf-guide__keys"><kbd>←</kbd><kbd>→</kbd> step through bars <kbd>+</kbd><kbd>−</kbd> zoom <kbd>0</kbd> reset · scroll to zoom, drag to move, drag the price axis to stretch it, double-click to reset</p>
        </div>
      </div>
    </div>
  );
}
