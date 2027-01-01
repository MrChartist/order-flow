import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '@/lib/useTheme';
import { useBox } from '../market-flow/useBox';
import type { DeskPrefs } from './deskPrefs';
import { sessionMerge, type DeskRead } from './deskRead';
import { compact, deltaShare, lotsOf, pct, priceText, signedLots } from './deskText';
import { axisFor, fit } from './FlowCanvas';
import { readInks } from './inks';
import { bar, inside, paintLevelTags, paintPriceAxis, rule, write, type Level, type Pen } from './paint';
import { BRACKET_MINUTES, marketProfile, volumeProfile } from './profile';
import { clamp, makeScale, type Box } from './scale';
import type { TapeView } from './tapeStore';

const HEAD = 24;
const FOOT = 20;

/** The session by price: time spent at each (market profile letters), volume traded, and which side led there. */
export function ProfilePane({ view, version, read, prefs, open, phone }: { view: TapeView; version: number; read: DeskRead; prefs: DeskPrefs; open: number; phone: boolean }) {
  const [hostRef, box] = useBox<HTMLDivElement>();
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const attach = useCallback((node: HTMLDivElement | null) => { hostRef(node); setHost(node); }, [hostRef]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const theme = useTheme();
  // The stylesheet answers differently per theme and palette
  const inks = useMemo(() => (host ? readInks(host) : null), [host, theme, prefs.alt]);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);

  const made = useMemo(() => {
    if (!read.range || !view.minutes.length) return null;
    const merge = prefs.merge || sessionMerge(read.range, view.band);
    const time = marketProfile(view.minutes, open, view.band * merge);
    const volume = volumeProfile(view.minutes, view.band, merge);
    return time && volume ? { time, volume, merge } : null;
    // `version` stands for the minutes, which change in place
  }, [version, view, read.range, prefs.merge, open]);

  const width = box.width;
  const height = box.height;
  const axisWidth = axisFor(read.price);
  const inner = width - axisWidth;
  const areas = useMemo(() => {
    const top = HEAD;
    const high = Math.max(60, height - HEAD - FOOT);
    const shares = phone ? [0.56, 0.44, 0] : [0.46, 0.34, 0.2];
    let left = 0;
    const [letters, volume, delta] = shares.map(share => { const area: Box = { left, top, width: Math.round(inner * share), height: high }; left += area.width; return area; });
    return { letters, volume, delta, axis: { left: inner, top, width: axisWidth, height: high } as Box };
  }, [inner, height, axisWidth, phone]);
  const scale = useMemo(() => {
    if (!made) return null;
    const { time } = made;
    return makeScale({ left: 0, top: HEAD, width: inner, height: areas.letters.height }, 1, 1, (time.row + time.rows.length + 0.8) * time.height, (time.row - 0.8) * time.height);
  }, [made, inner, areas.letters.height]);

  useLayoutEffect(() => {
    if (!canvas.current || !inks || !width) return;
    const ctx = fit(canvas.current, width, height);
    if (!ctx || !made || !scale) return;
    const pen: Pen = { ctx, inks };
    const { time, volume } = made;
    // The levels are the session's, as the head of the desk and the chart have them, whatever rows are drawn here.
    const area = read.profile ?? volume;
    const rowPx = (time.height / (scale.high - scale.low)) * scale.plot.height;
    const yOf = (row: number) => scale.y((row + 1) * time.height);
    const rowHigh = Math.max(1, rowPx - 1);

    // The value area, and the row under the pointer, across every section.
    ctx.fillStyle = inks.volume;
    ctx.globalAlpha = 0.06;
    ctx.fillRect(0, scale.y(area.vah), inner, scale.y(area.val) - scale.y(area.vah));
    ctx.globalAlpha = 1;
    if (at && at.x < inner && at.y > HEAD) { const row = Math.floor(scale.priceAt(at.y) / time.height); ctx.globalAlpha = 0.07; ctx.fillStyle = inks.text; ctx.fillRect(0, yOf(row), inner, rowPx); ctx.globalAlpha = 1; }
    const levels: Level[] = [
      { price: area.poc, name: 'POC', strong: true }, { price: area.vah, name: 'VAH', dash: [2, 3] }, { price: area.val, name: 'VAL', dash: [2, 3] },
      ...(read.vwap.length ? [{ price: read.vwap.at(-1)!.vwap, name: 'VWAP', color: inks.average }] : []),
    ];
    for (const level of levels) rule(pen, 0, scale.y(level.price), inner, scale.y(level.price), level.color ?? inks.text, { dash: level.dash, alpha: 0.6 });

    // ── Letters ──
    const { letters } = areas;
    const room = letters.width - 66;
    const longest = Math.max(...time.rows.map(row => row.length));
    const split = prefs.split;
    const step = clamp(room / (split ? time.brackets.length : longest), 3, split ? 40 : 24);
    const start = letters.left + 52;
    const font = clamp(Math.min(rowPx * 0.74, step * 0.9), 7, 11.5);
    const tint = (n: number) => 0.14 + (n / Math.max(1, time.brackets.length - 1)) * 0.5;
    inside(ctx, { ...letters, top: 0, height }, () => {
      // Stretches one half hour passed through alone.
      for (const single of time.singles) { ctx.globalAlpha = 0.14; ctx.fillStyle = inks.average; ctx.fillRect(start - 4, scale.y(single.high), letters.width, scale.y(single.low) - scale.y(single.high)); ctx.globalAlpha = 1; }
      time.rows.forEach((row, i) => {
        const y = yOf(time.row + i);
        row.forEach((n, k) => {
          const x = start + (split ? n : k) * step;
          ctx.globalAlpha = tint(n);
          ctx.fillStyle = inks.volume;
          bar(ctx, x, y + 0.5, Math.max(1, step - 1), rowHigh, step > 6 ? 'all' : 'none');
          ctx.globalAlpha = 1;
          if (step >= 7 && rowPx >= 8) write(pen, time.brackets[n].letter, x + (step - 1) / 2, y + rowPx / 2, { size: font, weight: 650, align: 'center', color: inks.text });
        });
      });
      // The first hour's range, as a bracket at the left.
      const from = scale.y(time.initial.high);
      const to = scale.y(time.initial.low);
      rule(pen, start - 9, from, start - 9, to, inks.text, { width: 2 });
      rule(pen, start - 9, from, start - 4, from, inks.text, { width: 2 });
      rule(pen, start - 9, to, start - 4, to, inks.text, { width: 2 });
      if (split && step > 12) time.brackets.forEach((bracket, n) => write(pen, bracket.letter, start + n * step + step / 2, height - 9, { size: 10, align: 'center' }));
      else write(pen, `First hour  ${priceText(time.initial.low)}–${priceText(time.initial.high)}`, start - 9, height - 9, { size: 10.5 });
      const marker = (price: number, color: string) => { const y = scale.y(price); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(start - 2, y); ctx.lineTo(start - 9, y - 4.5); ctx.lineTo(start - 9, y + 4.5); ctx.fill(); };
      marker(read.first, inks.muted);
      marker(read.price, read.price >= read.first ? inks.buyInk : inks.sellInk);
      if (time.poorHigh) write(pen, 'Poor high', start + time.rows[time.rows.length - 1].length * step + 6, yOf(time.row + time.rows.length - 1) + rowPx / 2, { size: 10, weight: 650, color: inks.sellInk });
      if (time.poorLow) write(pen, 'Poor low', start + time.rows[0].length * step + 6, yOf(time.row) + rowPx / 2, { size: 10, weight: 650, color: inks.buyInk });
    });

    // ── Volume, and who led at each price ──
    const { volume: middle, delta: side } = areas;
    const wide = middle.width - 24;
    const most = Math.max(1, ...volume.buys.map((buy, i) => Math.abs(buy - volume.sells[i])));
    const centre = side.left + side.width / 2;
    rule(pen, middle.left, HEAD, middle.left, height - FOOT, inks.hair);
    if (side.width) { rule(pen, side.left, HEAD, side.left, height - FOOT, inks.hair); rule(pen, centre, HEAD, centre, height - FOOT, inks.hair); }
    volume.buys.forEach((buy, i) => {
      const sell = volume.sells[i];
      const y = yOf(volume.row + i) + 0.5;
      const price = (volume.row + i + 0.5) * volume.height;
      ctx.globalAlpha = Math.abs(price - area.poc) < Math.max(area.height, volume.height) / 2 ? 1 : price < area.vah && price > area.val ? 0.66 : 0.32;
      const buyPx = (buy / volume.most) * wide;
      const sellPx = (sell / volume.most) * wide;
      ctx.fillStyle = inks.buy;
      ctx.fillRect(middle.left + 1, y, buyPx, rowHigh);
      ctx.fillStyle = inks.sell;
      bar(ctx, middle.left + 2 + buyPx, y, sellPx, rowHigh, 'right');
      if (side.width) {
        const delta = ((buy - sell) / most) * (side.width / 2 - 12);
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = delta >= 0 ? inks.buy : inks.sell;
        bar(ctx, delta >= 0 ? centre + 1 : centre + delta, y, Math.max(1, Math.abs(delta)), rowHigh, delta >= 0 ? 'right' : 'left');
      }
      ctx.globalAlpha = 1;
    });
    for (const [prices, name] of [[volume.high, 'Heavy'], [volume.thin, 'Thin']] as const) for (const price of prices) {
      const row = Math.floor(price / volume.height) - volume.row;
      const x = middle.left + 2 + ((volume.buys[row] + volume.sells[row]) / volume.most) * wide + 6;
      if (x + 32 < middle.left + middle.width) write(pen, name, x, scale.y(price), { size: 10, weight: 600 });
    }
    write(pen, phone ? 'Time at price' : `Time at price, a letter each ${BRACKET_MINUTES} minutes`, letters.left + 14, 12, { weight: 600 });
    write(pen, phone ? 'Volume' : 'Volume: bought, then sold', middle.left + 8, 12, { weight: 600 });
    if (side.width) { write(pen, 'Delta by price', centre, 12, { weight: 600, align: 'center' }); write(pen, `±${compact(most / view.lot)} lots`, centre, height - 9, { size: 10.5, align: 'center' }); }
    write(pen, `${lotsOf(volume.most, view.lot)} lots at the most traded`, middle.left + 8, height - 9, { size: 10.5 });
    const taken = paintLevelTags(pen, scale, levels, areas.axis, read.price ? { price: read.price, up: read.price >= read.first } : null);
    paintPriceAxis(pen, scale, areas.axis.left, taken);
  });

  const row = made && scale && at && at.x < inner && at.y > HEAD ? Math.floor(scale.priceAt(at.y) / made.time.height) : null;
  const i = made && row != null ? row - made.time.row : -1;
  const letters = made?.time.rows[i];
  const k = made && row != null ? row - made.volume.row : -1;
  return (
    <div className="mf-fc is-profile" ref={attach} role="img" aria-label={made ? `Market profile: most volume at ${priceText((read.profile ?? made.volume).poc)}, value area ${priceText((read.profile ?? made.volume).val)} to ${priceText((read.profile ?? made.volume).vah)}, first hour ${priceText(made.time.initial.low)} to ${priceText(made.time.initial.high)}` : 'Market profile'}
      onPointerMove={event => { const rect = event.currentTarget.getBoundingClientRect(); setAt({ x: event.clientX - rect.left, y: event.clientY - rect.top }); }} onPointerLeave={() => setAt(null)}>
      <canvas ref={canvas} aria-hidden="true" />
      {(view.kind === 'modelled' || read.estimated) && <div className="mf-fc__legend is-right" style={{ right: width - areas.letters.width + 4, top: phone ? HEAD : 2 }}><b className="mf-fc__grade">{view.kind === 'modelled' ? 'Modelled trades' : 'Estimated from candles'}</b></div>}
      {letters && at && made && (
        <div className="mf-fc__tip" style={{ [at.x > inner / 2 ? 'right' : 'left']: at.x > inner / 2 ? width - at.x + 18 : at.x + 18, top: clamp(at.y - 40, 6, Math.max(6, height - 170)) }}>
          <strong>{priceText(row! * made.time.height)} to {priceText((row! + 1) * made.time.height)}</strong>
          <dl>
            <dt>Half hours here</dt><dd>{letters.length ? letters.map(n => made.time.brackets[n].letter).join(' ') : 'none'}</dd>
            <dt>Bought / sold</dt><dd>{lotsOf(made.volume.buys[k] ?? 0, view.lot)} / {lotsOf(made.volume.sells[k] ?? 0, view.lot)}</dd>
            <dt>Delta</dt><dd className={(made.volume.buys[k] ?? 0) >= (made.volume.sells[k] ?? 0) ? 'is-up' : 'is-down'}>{signedLots((made.volume.buys[k] ?? 0) - (made.volume.sells[k] ?? 0), view.lot)}</dd>
            <dt>Of the day’s volume</dt><dd>{(((made.volume.buys[k] ?? 0) + (made.volume.sells[k] ?? 0)) / made.volume.total * 100).toFixed(1)}%</dd>
          </dl>
        </div>
      )}
      {!made && <p className="mf-fc__empty">No trades to show yet.</p>}
      <span className="is-visually-hidden">{made ? `Delta over the session ${pct(deltaShare(read.buy, read.sell))} of volume` : ''}</span>
    </div>
  );
}
