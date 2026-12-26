/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */
import {
  EmaCore,
  INDICATORS,
  MacdCore,
  PIVOT_KINDS,
  RsiCore,
  SmaCore,
  adLine,
  adr,
  adrPercent,
  adx,
  alma,
  anchoredVwap,
  aroon,
  aroonOscillator,
  awesomeOscillator,
  balanceOfPower,
  bollinger,
  bollingerBandwidth,
  bucketKey,
  cci,
  chaikinOscillator,
  choppiness,
  cmf,
  cmo,
  connorsRsi,
  coppock,
  cpr,
  dayNumber,
  dema,
  donchian,
  dpo,
  easeOfMovement,
  elderRay,
  elliottWaveOscillator,
  ema,
  envelope,
  fisher,
  forceIndex,
  getIndicator,
  historicalVolatility,
  hma,
  ichimoku,
  ichimokuFuture,
  kama,
  kdj,
  keltner,
  klinger,
  kst,
  legendLabel,
  linRegChannel,
  lsma,
  macd,
  massIndex,
  mcginley,
  mfi,
  momentum,
  negativeVolumeIndex,
  netVolume,
  obv,
  openingRange,
  orderBlocks,
  parabolicSar,
  percentB,
  pivotHighLow,
  pivotPoints,
  positiveVolumeIndex,
  ppo,
  previousHighLow,
  priceVolumeTrend,
  relativeVolume,
  resolveParams,
  rma,
  roc,
  rsi,
  rvi,
  safeSeconds,
  safeZone,
  sma,
  smi,
  smma,
  squeeze,
  standardDeviation,
  stochRsi,
  stochastic,
  supertrend,
  tema,
  trix,
  tsi,
  ulcerIndex,
  ultimateOscillator,
  visibleOrderBlocks,
  volumeMa,
  volumeRoc,
  vortex,
  vwap,
  vwapBands,
  vwma,
  weeksHighLow,
  williamsR,
  wma,
  zigzag
} from "./chunks/chunk-7YWHRWCL.js";
import {
  atr,
  emptyPoint,
  heikinAshi,
  isNum,
  period,
  pick
} from "./chunks/chunk-WLBCVSWB.js";
import "./chunks/chunk-MECEXR6V.js";
import "./chunks/chunk-MIX3ZO4P.js";

// src/indicators/aggregate.ts
function aggregate(rows, by, zone = "UTC") {
  zone = safeZone(zone);
  const keyed = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r || !isNum(r.open) || !isNum(r.high) || !isNum(r.low) || !isNum(r.close)) continue;
    const s = safeSeconds(r.time);
    if (isNum(s)) keyed.push({ r, s, i });
  }
  keyed.sort((a, b) => a.s - b.s || a.i - b.i);
  const every = typeof by === "object" ? Math.max(1, Math.floor(isNum(by.every) ? by.every : 1)) : 0;
  const out = [];
  let cur = null;
  let key = NaN;
  let count = 0;
  for (let i = 0; i < keyed.length; i++) {
    const { r, s } = keyed[i];
    const open = r.open, high = r.high, low = r.low, close = r.close;
    const vol = isNum(r.volume) ? r.volume : 0;
    let fresh;
    if (every) {
      fresh = !cur || count >= every;
      if (fresh) count = 0;
      count++;
    } else {
      const k = bucketKey(by, dayNumber(r.time, s, zone));
      fresh = !cur || k !== key;
      key = k;
    }
    if (fresh || !cur) {
      cur = { time: typeof r.time === "object" ? { ...r.time } : r.time, open, high, low, close, volume: vol };
      out.push(cur);
    } else {
      if (high > cur.high) cur.high = high;
      if (low < cur.low) cur.low = low;
      cur.close = close;
      cur.volume += vol;
    }
  }
  return out;
}

// src/indicators/create-indicator.ts
var MAX_PERIOD = 1e5;
function build(make, source, collect) {
  let e = make();
  let hasLast = false;
  let lastSecs = NaN;
  let lastFinite = NaN;
  let prevFinite = NaN;
  let pushed = false;
  const reset = () => {
    e = make();
    hasLast = false;
    lastSecs = NaN;
    lastFinite = NaN;
    prevFinite = NaN;
    pushed = false;
  };
  const next = (row) => {
    const secs = safeSeconds(row.time);
    if (!isNum(secs)) return e.none(row);
    let replace = false;
    if (hasLast) {
      if (secs < lastSecs) return e.none(row);
      replace = secs === lastSecs;
    }
    if (replace) {
      if (pushed) e.core.rollback();
      lastFinite = prevFinite;
    } else {
      prevFinite = lastFinite;
      lastSecs = secs;
      hasLast = true;
    }
    const x = pick(row, source);
    const good = isNum(x);
    if (good) lastFinite = x;
    if (Number.isNaN(lastFinite)) {
      pushed = false;
      return e.none(row);
    }
    e.core.mark();
    const v = e.core.push(lastFinite);
    pushed = true;
    return good ? e.out(row, v) : e.none(row);
  };
  return {
    next,
    reset,
    seed(rows) {
      reset();
      return collect(rows.map(next));
    }
  };
}
var single = (core) => ({
  core,
  out: (row, v) => isNum(v) ? { time: row.time, value: v } : emptyPoint(row.time),
  none: (row) => emptyPoint(row.time)
});
function createIndicator(kind, options = {}) {
  if (kind === "macd") {
    const f = period(options.fast, 12, MAX_PERIOD), s = period(options.slow, 26, MAX_PERIOD), g = period(options.signal, 9, MAX_PERIOD);
    return build(() => {
      const core = new MacdCore(f, s, g);
      const pt = (row, v) => isNum(v) ? { time: row.time, value: v } : emptyPoint(row.time);
      return {
        core,
        out: (row) => ({ macd: pt(row, core.macd), signal: pt(row, core.signal), histogram: pt(row, core.histogram) }),
        none: (row) => ({ macd: emptyPoint(row.time), signal: emptyPoint(row.time), histogram: emptyPoint(row.time) })
      };
    }, options.source, (outs) => ({ macd: outs.map((o) => o.macd), signal: outs.map((o) => o.signal), histogram: outs.map((o) => o.histogram) }));
  }
  const p = period(options.period, kind === "rsi" ? 14 : 20, MAX_PERIOD);
  const make = kind === "sma" ? () => new SmaCore(p) : kind === "ema" ? () => new EmaCore(p) : kind === "rsi" ? () => new RsiCore(p) : null;
  if (!make) throw new TypeError(`Chartist Lite: unknown indicator "${kind}"; use 'sma', 'ema', 'rsi' or 'macd'`);
  return build(() => single(make()), options.source, (outs) => outs);
}
export {
  INDICATORS,
  PIVOT_KINDS,
  adLine,
  adr,
  adrPercent,
  adx,
  aggregate,
  alma,
  anchoredVwap,
  aroon,
  aroonOscillator,
  atr,
  awesomeOscillator,
  balanceOfPower,
  bollinger,
  bollingerBandwidth,
  cci,
  chaikinOscillator,
  choppiness,
  cmf,
  cmo,
  connorsRsi,
  coppock,
  cpr,
  createIndicator,
  dema,
  donchian,
  dpo,
  easeOfMovement,
  elderRay,
  elliottWaveOscillator,
  ema,
  envelope,
  fisher,
  forceIndex,
  getIndicator,
  heikinAshi,
  historicalVolatility,
  hma,
  ichimoku,
  ichimokuFuture,
  kama,
  kdj,
  keltner,
  klinger,
  kst,
  legendLabel,
  linRegChannel,
  lsma,
  macd,
  massIndex,
  mcginley,
  mfi,
  momentum,
  negativeVolumeIndex,
  netVolume,
  obv,
  openingRange,
  orderBlocks,
  parabolicSar,
  percentB,
  pivotHighLow,
  pivotPoints,
  positiveVolumeIndex,
  ppo,
  previousHighLow,
  priceVolumeTrend,
  relativeVolume,
  resolveParams,
  rma,
  roc,
  rsi,
  rvi,
  sma,
  smi,
  smma,
  squeeze,
  standardDeviation,
  stochRsi,
  stochastic,
  supertrend,
  tema,
  trix,
  tsi,
  ulcerIndex,
  ultimateOscillator,
  visibleOrderBlocks,
  volumeMa,
  volumeRoc,
  vortex,
  vwap,
  vwapBands,
  vwma,
  weeksHighLow,
  williamsR,
  wma,
  zigzag
};
