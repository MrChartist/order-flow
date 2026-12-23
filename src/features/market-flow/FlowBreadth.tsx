import { useMemo, useState } from 'react';
import { marketSessionBounds } from '@/lib/marketSession';
import { breadthOf, BREADTH_FLOOR, type BreadthPoint } from './breadthModel';
import { clockOf, type MarketFlow } from './marketFlowModel';
import { useBox } from './useBox';

const H = 92;
const FOOT = 16;
const LEFT = 30;
const HOUR = 3_600_000;

/** The market's breadth through the day: stocks up above the line, stocks down below it. A click takes the page to that minute. */
export function FlowBreadth({ flow, onMoment }: { flow: MarketFlow; onMoment: (at: number) => void }) {
  const [host, box] = useBox<HTMLDivElement>();
  const [over, setOver] = useState<BreadthPoint | null>(null);
  // Finished minutes: the counts need no redraw on every tick.
  const key = `${flow.date}|${flow.futures.latestAt}|${flow.futures.read}|${flow.stocks.length}`;
  const points = useMemo(() => breadthOf(flow.stocks), [key]);
  if (points.length < 3) return null;
  const { open, close } = marketSessionBounds(Date.parse(`${flow.date}T12:00:00+05:30`));
  const last = points[points.length - 1];
  const shown = over ?? last;
  const width = Math.max(200, box.width);
  const most = Math.max(10, ...points.map(point => Math.max(point.up, point.down)));
  const mid = (H - FOOT) / 2;
  const x = (at: number) => LEFT + ((at - open) / (close - open)) * (width - LEFT - 4);
  const y = (count: number) => mid - (count / most) * (mid - 4);
  const area = (value: (point: BreadthPoint) => number) => `M${x(points[0].at).toFixed(1)},${mid}${points.map(point => `L${x(point.at).toFixed(1)},${y(value(point)).toFixed(1)}`).join('')}L${x(last.at).toFixed(1)},${mid}Z`;
  const at = (event: React.PointerEvent<SVGSVGElement> | React.MouseEvent<SVGSVGElement>) => {
    const time = open + ((event.clientX - event.currentTarget.getBoundingClientRect().left - LEFT) / (width - LEFT - 4)) * (close - open);
    return points[Math.max(0, Math.min(points.length - 1, Math.round((time - points[0].at) / 60_000)))];
  };
  const hours: number[] = [];
  for (let t = Math.ceil((open + 5.5 * HOUR) / HOUR) * HOUR - 5.5 * HOUR; t < close; t += HOUR) hours.push(t);
  return (
    <div className="mf-breadth">
      <p><b>Breadth</b> <span>{clockOf(shown.at)}</span> <span><i className="is-up" />{shown.up} up</span> <span><i className="is-down" />{shown.down} down</span> <small>Stocks more than {BREADTH_FLOOR}% from the previous close. Click to go to that minute.</small></p>
      <div ref={host}>
        <svg width={width} height={H} role="img" aria-label={`Breadth through the day: ${last.up} stocks up and ${last.down} down at ${clockOf(last.at)}`}
          onPointerMove={event => setOver(at(event))} onPointerLeave={() => setOver(null)} onClick={event => onMoment(at(event).at)}>
          <rect width={width} height={H} fill="transparent" />
          <path className="is-up" d={area(point => point.up)} />
          <path className="is-down" d={area(point => -point.down)} />
          <line x1={LEFT} x2={width - 4} y1={mid} y2={mid} />
          <text x={LEFT - 6} y={y(most) + 8} textAnchor="end">{most}</text>
          <text x={LEFT - 6} y={y(-most)} textAnchor="end">{most}</text>
          {hours.map(hour => <text key={hour} x={x(hour)} y={H - 3} textAnchor="middle">{clockOf(hour)}</text>)}
          {over && <><line className="is-cross" x1={x(over.at)} x2={x(over.at)} y1={2} y2={H - FOOT} /><circle className="is-up" cx={x(over.at)} cy={y(over.up)} r="4" /><circle className="is-down" cx={x(over.at)} cy={y(-over.down)} r="4" /></>}
        </svg>
      </div>
    </div>
  );
}
