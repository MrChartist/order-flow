/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */
import {
  anyBad,
  atr,
  atrValues,
  column,
  emptyPoint,
  finiteOr,
  isNum,
  period,
  pick,
  points,
  runCore
} from "./chunk-WLBCVSWB.js";
import {
  civilKeyFromDays,
  isValidTimeZone,
  timeToSeconds,
  weekKeyOfDay,
  zoneDayNumber,
  zoneMinuteOfDay
} from "./chunk-MECEXR6V.js";

// src/indicators/sma.ts
var SmaCore = class {
  constructor(p) {
    this.p = p;
    this.n = 0;
    this.sum = 0;
    this.mSlot = 0;
    this.mOld = 0;
    this.mSum = 0;
    this.mN = 0;
    this.buf = new Float64Array(p);
  }
  mark() {
    this.mSlot = this.n % this.p;
    this.mOld = this.buf[this.mSlot];
    this.mSum = this.sum;
    this.mN = this.n;
  }
  rollback() {
    this.buf[this.mSlot] = this.mOld;
    this.sum = this.mSum;
    this.n = this.mN;
  }
  push(x) {
    const { p, buf } = this;
    const i = this.n++;
    const slot = i % p;
    if (i < p) {
      buf[slot] = x;
      this.sum += x;
      return i === p - 1 ? this.sum / p : NaN;
    }
    if ((i - (p - 1)) % p === 0) {
      buf[slot] = x;
      let s = 0;
      for (let k = 0; k < p; k++) s += buf[(slot + 1 + k) % p];
      this.sum = s;
    } else {
      this.sum += x - buf[slot];
      buf[slot] = x;
    }
    return this.sum / p;
  }
};
function sma(rows, period3, options = {}) {
  return runCore(rows, options.source, new SmaCore(period(period3, 20, rows.length + 1)));
}

// src/indicators/ema.ts
var EmaCore = class {
  constructor(p) {
    this.p = p;
    this.n = 0;
    this.sum = 0;
    this.ema = NaN;
    this.mN = 0;
    this.mSum = 0;
    this.mEma = NaN;
    this.k = 2 / (p + 1);
  }
  mark() {
    this.mN = this.n;
    this.mSum = this.sum;
    this.mEma = this.ema;
  }
  rollback() {
    this.n = this.mN;
    this.sum = this.mSum;
    this.ema = this.mEma;
  }
  push(x) {
    if (this.n < this.p) {
      this.sum += x;
      if (++this.n < this.p) return NaN;
      this.ema = this.sum / this.p;
      return this.ema;
    }
    this.ema = x * this.k + this.ema * (1 - this.k);
    return this.ema;
  }
};
function ema(rows, period3, options = {}) {
  return runCore(rows, options.source, new EmaCore(period(period3, 20, rows.length + 1)));
}

// src/indicators/wma.ts
function wma(rows, period3, options = {}) {
  const p = period(period3, 20, rows.length + 1);
  const { x, bad } = column(rows, (r) => pick(r, options.source));
  const out = new Array(x.length).fill(NaN);
  const denom = p * (p + 1) / 2;
  for (let i = p - 1; i < x.length; i++) {
    let sum = 0;
    for (let j = 0; j < p; j++) sum += x[i - p + 1 + j] * (j + 1);
    out[i] = sum / denom;
  }
  return points(rows, out, bad);
}

// src/indicators/time-util.ts
function safeSeconds(time) {
  try {
    return timeToSeconds(time);
  } catch {
    return NaN;
  }
}
function dayNumber(time, seconds, zone2) {
  return typeof time === "number" ? zoneDayNumber(zone2, seconds * 1e3) : Math.floor(seconds / 86400);
}
function bucketKey(bucket, day) {
  if (bucket === "day") return day;
  if (bucket === "week") return weekKeyOfDay(day);
  return Math.floor(civilKeyFromDays(day) / 100);
}
function safeZone(zone2) {
  return isValidTimeZone(zone2) ? zone2 : "UTC";
}

// src/indicators/vwap.ts
function vwap(rows, options = {}) {
  const source2 = options.source ?? "hlc3";
  const zone2 = safeZone(options.zone ?? "UTC");
  const daily = options.reset !== "none";
  const out = new Array(rows.length);
  let pv = 0, v = 0;
  let key = NaN;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const secs = r ? safeSeconds(r.time) : NaN;
    if (!isNum(secs)) {
      out[i] = emptyPoint(r ? r.time : void 0);
      continue;
    }
    if (daily) {
      const k = dayNumber(r.time, secs, zone2);
      if (k !== key) {
        pv = 0;
        v = 0;
        key = k;
      }
    }
    const price = pick(r, source2);
    const vol = r.volume;
    if (!isNum(price) || !isNum(vol)) {
      out[i] = emptyPoint(r.time);
      continue;
    }
    if (vol >= 0) {
      pv += price * vol;
      v += vol;
    }
    out[i] = v > 0 ? { time: r.time, value: pv / v } : emptyPoint(r.time);
  }
  return out;
}

// src/indicators/rolling.ts
function slidingExtremeIndex(values, span, mode) {
  const n = values.length;
  const out = new Array(n).fill(-1);
  const dq = new Array(n);
  let head = 0, tail = 0;
  for (let i = 0; i < n; i++) {
    const v = values[i];
    while (tail > head && (mode === "max" ? values[dq[tail - 1]] <= v : values[dq[tail - 1]] >= v)) tail--;
    dq[tail++] = i;
    if (dq[head] <= i - span) head++;
    if (i >= span - 1) out[i] = dq[head];
  }
  return out;
}
function rollingMeanStd(values, period3) {
  const n = values.length;
  const mean = new Array(n).fill(NaN);
  const std = new Array(n).fill(NaN);
  if (period3 < 1 || period3 > n) return { mean, std };
  let m = 0, m2 = 0, peak = 0;
  const exact = (end) => {
    let s = 0;
    for (let j = end - period3 + 1; j <= end; j++) s += values[j];
    m = s / period3;
    m2 = 0;
    for (let j = end - period3 + 1; j <= end; j++) m2 += (values[j] - m) ** 2;
    peak = m2;
  };
  const hiIdx = slidingExtremeIndex(values, period3, "max");
  const loIdx = slidingExtremeIndex(values, period3, "min");
  const flat = (i) => {
    const hi = values[hiIdx[i]], lo = values[loIdx[i]];
    return hi - lo <= 1e-12 * Math.max(1, Math.abs(hi), Math.abs(lo));
  };
  exact(period3 - 1);
  mean[period3 - 1] = m;
  std[period3 - 1] = flat(period3 - 1) ? 0 : Math.sqrt(m2 / period3);
  for (let i = period3; i < n; i++) {
    const xo = values[i - period3], xn = values[i];
    const oldMean = m;
    m = oldMean + (xn - xo) / period3;
    m2 += (xn - xo) * (xn - m + xo - oldMean);
    if (m2 > peak) peak = m2;
    if ((i - (period3 - 1)) % period3 === 0 || m2 < 0 || m2 < 1e-4 * peak) exact(i);
    mean[i] = m;
    std[i] = flat(i) ? 0 : Math.sqrt(m2 / period3);
  }
  return { mean, std };
}

// src/indicators/bollinger.ts
function bollinger(rows, options = {}) {
  const p = period(options.period, 20, rows.length + 1);
  const mult = finiteOr(options.mult, 2);
  const { x, bad } = column(rows, (r) => pick(r, options.source));
  const { mean, std } = rollingMeanStd(x, p);
  const upper2 = new Array(x.length), lower2 = new Array(x.length);
  for (let i = 0; i < x.length; i++) {
    upper2[i] = mean[i] + mult * std[i];
    lower2[i] = mean[i] - mult * std[i];
  }
  return { basis: points(rows, mean, bad), upper: points(rows, upper2, bad), lower: points(rows, lower2, bad) };
}

// src/indicators/donchian.ts
function donchian(rows, period3) {
  const p = period(period3, 20, rows.length + 1);
  const hi = column(rows, (r) => r.high);
  const lo = column(rows, (r) => r.low);
  const bad = anyBad([hi, lo], rows.length);
  const hiIdx = slidingExtremeIndex(hi.x, p, "max");
  const loIdx = slidingExtremeIndex(lo.x, p, "min");
  const n = rows.length;
  const upper2 = new Array(n).fill(NaN), lower2 = new Array(n).fill(NaN), middle2 = new Array(n).fill(NaN);
  for (let i = 0; i < n; i++) {
    if (hiIdx[i] < 0) continue;
    const h = hi.x[hiIdx[i]], l = lo.x[loIdx[i]];
    upper2[i] = h;
    lower2[i] = l;
    middle2[i] = (h + l) / 2;
  }
  return { upper: points(rows, upper2, bad), lower: points(rows, lower2, bad), middle: points(rows, middle2, bad) };
}

// src/indicators/supertrend.ts
function supertrend(rows, options = {}) {
  const len2 = rows.length;
  const p = period(options.period, 10, len2 + 1);
  const mult = finiteOr(options.multiplier, 3);
  const h = column(rows, (r) => r.high);
  const l = column(rows, (r) => r.low);
  const c = column(rows, (r) => r.close);
  const bad = anyBad([h, l, c], len2);
  const atrs = atrValues(h.x, l.x, c.x, p);
  const line2 = new Array(len2).fill(NaN);
  const up = new Array(len2).fill(NaN);
  const down = new Array(len2).fill(NaN);
  const direction = new Array(len2).fill(1);
  let prevUpper = 0, prevLower = 0, prevST = 0;
  for (let i = 0; i < len2; i++) {
    const a = atrs[i];
    if (Number.isNaN(a)) continue;
    const hl2 = (h.x[i] + l.x[i]) / 2;
    let upper2 = hl2 + mult * a;
    let lower2 = hl2 - mult * a;
    if (i > 0) {
      upper2 = upper2 < prevUpper || c.x[i - 1] > prevUpper ? upper2 : prevUpper;
      lower2 = lower2 > prevLower || c.x[i - 1] < prevLower ? lower2 : prevLower;
    }
    let bull;
    if (i === 0 || Number.isNaN(atrs[i - 1])) bull = false;
    else if (prevST === prevUpper) bull = c.x[i] > upper2;
    else bull = !(c.x[i] < lower2);
    const st = bull ? lower2 : upper2;
    line2[i] = st;
    (bull ? up : down)[i] = st;
    direction[i] = bull ? 1 : -1;
    prevUpper = upper2;
    prevLower = lower2;
    prevST = st;
  }
  return { line: points(rows, line2, bad), up: points(rows, up, bad), down: points(rows, down, bad), direction };
}

// src/indicators/rsi.ts
var RsiCore = class {
  constructor(p) {
    this.p = p;
    this.n = 0;
    this.prev = NaN;
    this.gain = 0;
    this.loss = 0;
    this.mN = 0;
    this.mPrev = NaN;
    this.mGain = 0;
    this.mLoss = 0;
  }
  mark() {
    this.mN = this.n;
    this.mPrev = this.prev;
    this.mGain = this.gain;
    this.mLoss = this.loss;
  }
  rollback() {
    this.n = this.mN;
    this.prev = this.mPrev;
    this.gain = this.mGain;
    this.loss = this.mLoss;
  }
  read() {
    const g = this.gain, l = this.loss;
    return g + l === 0 ? 50 : g / (g + l) * 100;
  }
  push(x) {
    const { p } = this;
    if (this.n === 0) {
      this.prev = x;
      this.n = 1;
      return NaN;
    }
    const d = x - this.prev;
    this.prev = x;
    if (this.n <= p) {
      if (d >= 0) this.gain += d;
      else this.loss -= d;
      if (++this.n < p + 1) return NaN;
      this.gain /= p;
      this.loss /= p;
      return this.read();
    }
    this.gain = (this.gain * (p - 1) + Math.max(0, d)) / p;
    this.loss = (this.loss * (p - 1) + Math.max(0, -d)) / p;
    return this.read();
  }
};
function rsi(rows, period3, options = {}) {
  return runCore(rows, options.source, new RsiCore(period(period3, 14, rows.length + 1)));
}

// src/indicators/macd.ts
var MacdCore = class {
  constructor(fast, slow, signal) {
    /** After a `push`: the macd line (also the return value), the signal and the histogram; NaN while warming up. */
    this.macd = NaN;
    this.signal = NaN;
    this.histogram = NaN;
    this.fast = new EmaCore(fast);
    this.slow = new EmaCore(slow);
    this.sig = new EmaCore(signal);
  }
  mark() {
    this.fast.mark();
    this.slow.mark();
    this.sig.mark();
  }
  rollback() {
    this.fast.rollback();
    this.slow.rollback();
    this.sig.rollback();
  }
  push(x) {
    const f = this.fast.push(x);
    const s = this.slow.push(x);
    const m = Number.isNaN(f) || Number.isNaN(s) ? NaN : f - s;
    const g = Number.isNaN(m) ? NaN : this.sig.push(m);
    this.macd = m;
    this.signal = g;
    this.histogram = Number.isNaN(m) || Number.isNaN(g) ? NaN : m - g;
    return m;
  }
};
function macd(rows, options = {}) {
  const max = rows.length + 1;
  const core = new MacdCore(period(options.fast, 12, max), period(options.slow, 26, max), period(options.signal, 9, max));
  const { x, bad } = column(rows, (r) => pick(r, options.source));
  const n = x.length;
  const m = new Array(n), s = new Array(n), h = new Array(n);
  for (let i = 0; i < n; i++) {
    core.push(x[i]);
    m[i] = core.macd;
    s[i] = core.signal;
    h[i] = core.histogram;
  }
  return { macd: points(rows, m, bad), signal: points(rows, s, bad), histogram: points(rows, h, bad) };
}

// src/indicators/stochastic.ts
function stochastic(rows, options = {}) {
  const len2 = rows.length;
  const kp = period(options.kPeriod, 14, len2 + 1);
  const dp = period(options.dPeriod, 3, len2 + 1);
  const h = column(rows, (r) => r.high);
  const l = column(rows, (r) => r.low);
  const c = column(rows, (r) => r.close);
  const bad = anyBad([h, l, c], len2);
  const hiIdx = slidingExtremeIndex(h.x, kp, "max");
  const loIdx = slidingExtremeIndex(l.x, kp, "min");
  const k = new Array(len2).fill(NaN);
  const d = new Array(len2).fill(NaN);
  for (let i = kp - 1; i < len2; i++) {
    const hh = h.x[hiIdx[i]], ll = l.x[loIdx[i]];
    k[i] = hh === ll ? 50 : (c.x[i] - ll) / (hh - ll) * 100;
    if (i >= kp - 1 + dp - 1) {
      let sum = 0;
      for (let j = i - dp + 1; j <= i; j++) sum += k[j];
      d[i] = sum / dp;
    }
  }
  return { k: points(rows, k, bad), d: points(rows, d, bad) };
}

// src/indicators/obv.ts
function obv(rows) {
  const { x, bad } = column(rows, (r) => r.close);
  const out = new Array(x.length);
  let acc = 0;
  for (let i = 0; i < x.length; i++) {
    const v = rows[i] ? rows[i].volume : void 0;
    const vol = isNum(v) && v >= 0 ? v : 0;
    if (i > 0) acc += x[i] > x[i - 1] ? vol : x[i] < x[i - 1] ? -vol : 0;
    out[i] = acc;
  }
  return points(rows, out, bad);
}

// src/indicators/cols.ts
function hlc(rows) {
  const h = column(rows, (r) => r.high);
  const l = column(rows, (r) => r.low);
  const c = column(rows, (r) => r.close);
  return { h: h.x, l: l.x, c: c.x, bad: anyBad([h, l, c], rows.length) };
}
function hl(rows) {
  const h = column(rows, (r) => r.high);
  const l = column(rows, (r) => r.low);
  return { h: h.x, l: l.x, bad: anyBad([h, l], rows.length) };
}
function closeCol(rows, source2) {
  return column(rows, (r) => pick(r, source2));
}
function volCol(rows) {
  return rows.map((r) => r && isNum(r.volume) && r.volume >= 0 ? r.volume : 0);
}
function rawCol(rows, read) {
  return rows.map((r) => {
    if (!r) return NaN;
    const v = read(r);
    return isNum(v) ? v : NaN;
  });
}
var rawPrice = (rows, source2) => rawCol(rows, (r) => pick(r, source2));

// src/indicators/series.ts
var nanArray = (n) => new Array(n).fill(NaN);
function len(v, fallback) {
  return Math.max(1, Math.floor(isNum(v) ? v : fallback));
}
function carry(values) {
  const out = new Array(values.length);
  let last = NaN, first = NaN;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (isNum(v)) {
      last = v;
      if (Number.isNaN(first)) first = v;
    }
    out[i] = last;
  }
  const fill = Number.isNaN(first) ? 0 : first;
  for (let i = 0; i < out.length && Number.isNaN(out[i]); i++) out[i] = fill;
  return out;
}
function smaCore(x, p) {
  const c = new SmaCore(p);
  const out = new Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = c.push(x[i]);
  return out;
}
function emaCore(x, p) {
  const c = new EmaCore(p);
  const out = new Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = c.push(x[i]);
  return out;
}
function rsiCore(x, p) {
  const c = new RsiCore(p);
  const out = new Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = c.push(x[i]);
  return out;
}
function onTail(values, f) {
  const n = values.length;
  let first = -1;
  for (let i = 0; i < n; i++) if (!Number.isNaN(values[i])) {
    first = i;
    break;
  }
  const out = nanArray(n);
  if (first < 0) return out;
  const tail = f(Array.prototype.slice.call(values, first));
  for (let i = 0; i < tail.length; i++) out[first + i] = tail[i];
  return out;
}
var emaOf = (values, p) => onTail(values, (t) => emaCore(t, p));
var smaOf = (values, p) => onTail(values, (t) => smaCore(t, p));
var wmaOf = (values, p) => onTail(values, (t) => wmaN(t, p));
function meanStrict(values, period3) {
  const n = values.length;
  const out = nanArray(n);
  if (period3 < 1) return out;
  let sum = 0, nulls = 0;
  for (let i = 0; i < n; i++) {
    const v = values[i];
    if (Number.isNaN(v)) nulls++;
    else sum += v;
    if (i >= period3) {
      const o = values[i - period3];
      if (Number.isNaN(o)) nulls--;
      else sum -= o;
    }
    if (i >= period3 - 1 && nulls === 0) {
      if ((i - (period3 - 1)) % period3 === 0) {
        sum = 0;
        for (let j = i - period3 + 1; j <= i; j++) sum += values[j];
      }
      out[i] = sum / period3;
    }
  }
  return out;
}
function smaN(x, length) {
  const out = nanArray(x.length);
  for (let i = length - 1; i < x.length; i++) {
    let sum = 0;
    for (let j = i - length + 1; j <= i; j++) sum += x[j];
    if (Number.isFinite(sum)) out[i] = sum / length;
  }
  return out;
}
function recursiveN(x, length, step) {
  const out = nanArray(x.length);
  let prev = NaN, run = 0, seedSum = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    if (!Number.isFinite(v)) {
      prev = NaN;
      run = 0;
      seedSum = 0;
      continue;
    }
    if (Number.isNaN(prev)) {
      run++;
      seedSum += v;
      if (run === length) {
        prev = seedSum / length;
        out[i] = prev;
      }
      continue;
    }
    prev = step(prev, v);
    out[i] = prev;
  }
  return out;
}
function emaN(x, length) {
  const k = 2 / (length + 1);
  return recursiveN(x, length, (prev, v) => v * k + prev * (1 - k));
}
var rmaN = (x, length) => recursiveN(x, length, (prev, v) => (prev * (length - 1) + v) / length);
function wmaN(x, length) {
  const out = nanArray(x.length);
  const denom = length * (length + 1) / 2;
  for (let i = length - 1; i < x.length; i++) {
    let sum = 0;
    for (let j = 0; j < length; j++) sum += x[i - length + 1 + j] * (j + 1);
    if (Number.isFinite(sum)) out[i] = sum / denom;
  }
  return out;
}
function stdevN(x, length) {
  const out = nanArray(x.length);
  for (let i = length - 1; i < x.length; i++) {
    let sum = 0;
    for (let j = i - length + 1; j <= i; j++) sum += x[j];
    if (!Number.isFinite(sum)) continue;
    const mean = sum / length;
    let sq = 0;
    for (let j = i - length + 1; j <= i; j++) sq += (x[j] - mean) ** 2;
    out[i] = Math.sqrt(sq / length);
  }
  return out;
}
function extreme(x, length, high) {
  const out = nanArray(x.length);
  for (let i = length - 1; i < x.length; i++) {
    let best = high ? -Infinity : Infinity;
    for (let j = i - length + 1; j <= i; j++) {
      if (!Number.isFinite(x[j])) {
        best = NaN;
        break;
      }
      if (high ? x[j] > best : x[j] < best) best = x[j];
    }
    out[i] = best;
  }
  return out;
}
var highestN = (x, length) => extreme(x, length, true);
var lowestN = (x, length) => extreme(x, length, false);
function swmaN(x) {
  const out = nanArray(x.length);
  for (let i = 3; i < x.length; i++) {
    const v = (x[i - 3] + 2 * x[i - 2] + 2 * x[i - 1] + x[i]) / 6;
    if (Number.isFinite(v)) out[i] = v;
  }
  return out;
}
function changeN(x, length) {
  const out = nanArray(x.length);
  for (let i = length; i < x.length; i++) {
    const v = x[i] - x[i - length];
    if (Number.isFinite(v)) out[i] = v;
  }
  return out;
}
var MA_TYPES = ["sma", "ema", "rma", "wma", "vwma", "hma"];
function hmaN(x, length) {
  const half = Math.max(1, Math.floor(length / 2));
  const root = Math.max(1, Math.round(Math.sqrt(length)));
  const a = wmaN(x, half), b = wmaN(x, length);
  return wmaN(a.map((v, i) => 2 * v - b[i]), root);
}
function vwmaN(src, vol, length) {
  const out = nanArray(src.length);
  for (let i = length - 1; i < src.length; i++) {
    let pv = 0, v = 0;
    for (let j = i - length + 1; j <= i; j++) {
      pv += src[j] * vol[j];
      v += vol[j];
    }
    if (Number.isFinite(pv) && Number.isFinite(v) && v !== 0) out[i] = pv / v;
  }
  return out;
}
function maN(type, x, length, vol) {
  switch (type) {
    case "ema":
      return emaN(x, length);
    case "rma":
      return rmaN(x, length);
    case "wma":
      return wmaN(x, length);
    case "hma":
      return hmaN(x, length);
    case "vwma":
      return vwmaN(x, vol, length);
    default:
      return smaN(x, length);
  }
}

// src/indicators/hma.ts
function hma(rows, period3, options = {}) {
  const p = period(period3, 14, rows.length + 1);
  const { x, bad } = closeCol(rows, options.source);
  const half = Math.max(1, Math.floor(p / 2));
  const diff = hmaDiff(x, half, p);
  return points(rows, wmaOf(diff, Math.max(1, Math.round(Math.sqrt(p)))), bad);
}
function hmaDiff(x, half, p) {
  const a = wmaN(x, half), b = wmaN(x, p);
  return a.map((v, i) => 2 * v - b[i]);
}

// src/indicators/dema.ts
function dema(rows, period3, options = {}) {
  const p = period(period3, 20, rows.length + 1);
  const { x, bad } = closeCol(rows, options.source);
  const e1 = emaCore(x, p), e2 = emaOf(e1, p);
  return points(rows, e1.map((v, i) => 2 * v - e2[i]), bad);
}

// src/indicators/tema.ts
function tema(rows, period3, options = {}) {
  const p = period(period3, 20, rows.length + 1);
  const { x, bad } = closeCol(rows, options.source);
  const e1 = emaCore(x, p), e2 = emaOf(e1, p), e3 = emaOf(e2, p);
  return points(rows, e1.map((v, i) => 3 * v - 3 * e2[i] + e3[i]), bad);
}

// src/indicators/rma.ts
function rma(rows, period3, options = {}) {
  return points(rows, rmaN(rawPrice(rows, options.source), len(period3, 7)), null);
}
var smma = rma;

// src/indicators/vwma.ts
function vwma(rows, period3, options = {}) {
  const vol = rawCol(rows, (r) => r.volume);
  return points(rows, vwmaN(rawPrice(rows, options.source), vol, len(period3, 20)), null);
}

// src/indicators/lsma.ts
function lsma(rows, period3, options = {}) {
  const src = rawPrice(rows, options.source);
  const n = len(period3, 25);
  const off = finiteOr(options.offset, 0);
  const out = nanArray(src.length);
  if (n <= src.length) {
    const mid = (n - 1) / 2;
    let sxx = 0;
    for (let j = 0; j < n; j++) sxx += (j - mid) ** 2;
    for (let i = n - 1; i < src.length; i++) {
      let sum = 0, sxy = 0;
      for (let j = 0; j < n; j++) {
        const y = src[i - n + 1 + j];
        sum += y;
        sxy += (j - mid) * y;
      }
      const slope = sxx === 0 ? 0 : sxy / sxx;
      const v = sum / n + slope * (n - 1 - off - mid);
      if (Number.isFinite(v)) out[i] = v;
    }
  }
  return points(rows, out, null);
}

// src/indicators/alma.ts
function alma(rows, options = {}) {
  const src = rawPrice(rows, options.source);
  const n = len(options.window, 9);
  const off = finiteOr(options.offset, 0.85);
  const sg = finiteOr(options.sigma, 6) > 0 ? finiteOr(options.sigma, 6) : 6;
  const out = nanArray(src.length);
  if (n <= src.length) {
    const m = Math.floor(off * (n - 1));
    const s = n / sg;
    const weights = [];
    let norm = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.exp(-((i - m) ** 2) / (2 * s * s));
      weights.push(w);
      norm += w;
    }
    for (let i = n - 1; i < src.length; i++) {
      let sum = 0;
      for (let j = 0; j < n; j++) sum += src[i - n + 1 + j] * weights[j];
      const v = sum / norm;
      if (Number.isFinite(v)) out[i] = v;
    }
  }
  return points(rows, out, null);
}

// src/indicators/kama.ts
function kama(rows, options = {}) {
  const src = rawPrice(rows, options.source);
  const n = len(options.er, 10);
  const fastAlpha = 2 / (len(options.fast, 2) + 1);
  const slowAlpha = 2 / (len(options.slow, 30) + 1);
  const out = nanArray(src.length);
  let prev = NaN;
  for (let i = n; i < src.length; i++) {
    let path = 0;
    for (let j = i - n + 1; j <= i; j++) path += Math.abs(src[j] - src[j - 1]);
    if (!Number.isFinite(path)) {
      prev = NaN;
      continue;
    }
    const ratio2 = path === 0 ? 0 : Math.abs(src[i] - src[i - n]) / path;
    const sc = (ratio2 * (fastAlpha - slowAlpha) + slowAlpha) ** 2;
    if (Number.isNaN(prev)) prev = src[i - 1];
    prev = prev + sc * (src[i] - prev);
    out[i] = prev;
  }
  return points(rows, out, null);
}

// src/indicators/mcginley.ts
function mcginley(rows, options = {}) {
  const n = len(options.period, 14);
  const factor = finiteOr(options.k, 0.6) > 0 ? finiteOr(options.k, 0.6) : 0.6;
  const out = recursiveN(rawPrice(rows, options.source), n, (prev, v) => {
    const divisor = factor * n * Math.pow(v / prev, 4);
    if (!Number.isFinite(divisor)) return v;
    return prev + (v - prev) / Math.max(1, divisor);
  });
  return points(rows, out, null);
}

// src/indicators/envelope.ts
function envelope(rows, options = {}) {
  const vol = rawCol(rows, (r) => r.volume);
  const mid = maN(options.type ?? "sma", rawPrice(rows, options.source), len(options.period, 20), vol);
  const f = finiteOr(options.percent, 10) / 100;
  return {
    upper: points(rows, mid.map((m) => m * (1 + f)), null),
    middle: points(rows, mid, null),
    lower: points(rows, mid.map((m) => m * (1 - f)), null)
  };
}

// src/indicators/keltner.ts
function keltner(rows, options = {}) {
  const n = rows.length;
  const p = period(options.period, 20, n + 1);
  const ap = period(options.atrPeriod, 10, n + 1);
  const mult = finiteOr(options.mult, 2);
  const { h, l, c, bad } = hlc(rows);
  const mid = emaCore(c, p), a = atrValues(h, l, c, ap);
  return {
    upper: points(rows, mid.map((m, i) => m + mult * a[i]), bad),
    middle: points(rows, mid.map((m, i) => Number.isNaN(a[i]) ? NaN : m), bad),
    lower: points(rows, mid.map((m, i) => m - mult * a[i]), bad)
  };
}

// src/indicators/ichimoku.ts
function middle(h, l, p) {
  const hi = slidingExtremeIndex(h, p, "max"), lo = slidingExtremeIndex(l, p, "min");
  return hi.map((k, i) => k < 0 ? NaN : (h[k] + l[lo[i]]) / 2);
}
function raw(h, l, o, n) {
  const tenkan = middle(h, l, period(o.tenkan, 9, n + 1));
  const kijunP = period(o.kijun, 26, n + 1);
  const kijun = middle(h, l, kijunP);
  return {
    tenkan,
    kijun,
    d: kijunP - 1,
    senkouA: tenkan.map((t, i) => (t + kijun[i]) / 2),
    senkouB: middle(h, l, period(o.senkouB, 52, n + 1))
  };
}
var fin = (v) => Number.isFinite(v) ? v : NaN;
function ichimoku(rows, options = {}) {
  const n = rows.length;
  const { h, l, c, bad } = hlc(rows);
  const r = raw(h, l, options, n);
  const isBad = (i) => i >= 0 && i < n && !!bad && bad[i];
  const tenkan = nanArray(n), kijun = nanArray(n), senkouA = nanArray(n), senkouB = nanArray(n), chikou = nanArray(n);
  for (let i = 0; i < n; i++) {
    const src = i - r.d;
    const cloud = src >= 0 && !isBad(src);
    if (!isBad(i)) {
      tenkan[i] = fin(r.tenkan[i]);
      kijun[i] = fin(r.kijun[i]);
    }
    if (cloud) {
      senkouA[i] = fin(r.senkouA[src]);
      senkouB[i] = fin(r.senkouB[src]);
    }
    if (i + r.d < n && !isBad(i + r.d)) chikou[i] = c[i + r.d];
  }
  return {
    tenkan: points(rows, tenkan, null),
    kijun: points(rows, kijun, null),
    senkouA: points(rows, senkouA, null),
    senkouB: points(rows, senkouB, null),
    chikou: points(rows, chikou, null)
  };
}
function ichimokuFuture(rows, options = {}) {
  const n = rows.length;
  const { h, l, bad } = hlc(rows);
  const r = raw(h, l, options, n);
  const out = [];
  for (let j = 0; j < r.d; j++) {
    const src = n - r.d + j;
    const ok = src >= 0 && src < n && !(bad && bad[src]);
    const slot = { barsAhead: j + 1 };
    if (ok && Number.isFinite(r.senkouA[src])) slot.senkouA = r.senkouA[src];
    if (ok && Number.isFinite(r.senkouB[src])) slot.senkouB = r.senkouB[src];
    out.push(slot);
  }
  return out;
}

// src/indicators/parabolic-sar.ts
function parabolicSar(rows, options = {}) {
  const n = rows.length;
  const step = finiteOr(options.step, 0.02), max = finiteOr(options.max, 0.2);
  const { h, l, bad } = hl(rows);
  const closes = rawCol(rows, (r) => r.close);
  const line2 = nanArray(n), up = nanArray(n), down = nanArray(n);
  const direction = new Array(n).fill(1);
  if (n >= 2) {
    const af0 = step;
    let isUp = Number.isFinite(closes[1]) && Number.isFinite(closes[0]) ? closes[1] > closes[0] : h[1] > h[0];
    let af = af0;
    let ep = isUp ? h[1] : l[1];
    let sar = isUp ? l[0] : h[0];
    for (let i = 1; i < n; i++) {
      sar = sar + af * (ep - sar);
      let reversed = false;
      if (isUp) {
        if (sar > l[i]) {
          reversed = true;
          isUp = false;
          sar = Math.max(h[i], ep);
          ep = l[i];
          af = af0;
        }
      } else if (sar < h[i]) {
        reversed = true;
        isUp = true;
        sar = Math.min(l[i], ep);
        ep = h[i];
        af = af0;
      }
      if (!reversed) {
        if (isUp) {
          if (h[i] > ep) {
            ep = h[i];
            af = Math.min(af + step, max);
          }
        } else if (l[i] < ep) {
          ep = l[i];
          af = Math.min(af + step, max);
        }
      }
      if (isUp) {
        sar = Math.min(sar, l[i - 1]);
        if (i > 1) sar = Math.min(sar, l[i - 2]);
      } else {
        sar = Math.max(sar, h[i - 1]);
        if (i > 1) sar = Math.max(sar, h[i - 2]);
      }
      line2[i] = sar;
      (isUp ? up : down)[i] = sar;
      direction[i] = isUp ? 1 : -1;
    }
  }
  return { line: points(rows, line2, bad), up: points(rows, up, bad), down: points(rows, down, bad), direction };
}

// src/indicators/lin-reg-channel.ts
function linRegChannel(rows, options = {}) {
  const n = len(options.period, 100);
  const mult = finiteOr(options.deviations, 2);
  const src = rawPrice(rows, options.source);
  const mid = nanArray(src.length), upper2 = nanArray(src.length), lower2 = nanArray(src.length);
  for (let i = n - 1; i < src.length; i++) {
    const start = i - n + 1;
    let sumY = 0, ok = true;
    for (let k = 0; k < n; k++) {
      const v = src[start + k];
      if (!Number.isFinite(v)) {
        ok = false;
        break;
      }
      sumY += v;
    }
    if (!ok) continue;
    const meanY = sumY / n, meanX = (n - 1) / 2;
    let sxx = 0, sxy = 0;
    for (let x = 0; x < n; x++) {
      const dx = x - meanX;
      sxx += dx * dx;
      sxy += dx * (src[start + x] - meanY);
    }
    const slope = sxx === 0 ? 0 : sxy / sxx;
    const intercept = meanY - slope * meanX;
    let sse = 0;
    for (let x = 0; x < n; x++) {
      const r = src[start + x] - (intercept + slope * x);
      sse += r * r;
    }
    const end = intercept + slope * (n - 1), sd = Math.sqrt(sse / n);
    mid[i] = end;
    upper2[i] = end + mult * sd;
    lower2[i] = end - mult * sd;
  }
  return { upper: points(rows, upper2, null), middle: points(rows, mid, null), lower: points(rows, lower2, null) };
}

// src/indicators/period.ts
var ANCHORS = ["day", "week", "month", "year"];
var secondsOf = (rows) => rows.map((r) => r ? safeSeconds(r.time) : NaN);
function daysOf(rows, zone2, secs = secondsOf(rows)) {
  return rows.map((r, i) => Number.isFinite(secs[i]) ? dayNumber(r.time, secs[i], zone2) : NaN);
}
function periodKey(anchor, day) {
  if (!Number.isFinite(day)) return NaN;
  switch (anchor) {
    case "day":
      return day;
    case "week":
      return weekKeyOfDay(day);
    case "month":
      return Math.floor(civilKeyFromDays(day) / 100);
    default:
      return Math.floor(civilKeyFromDays(day) / 1e4);
  }
}
function isIntraday(days) {
  let prev = NaN;
  for (const d of days) {
    if (!Number.isFinite(d)) continue;
    if (Number.isFinite(prev) && d === prev) return true;
    prev = d;
  }
  return false;
}
function autoAnchor(secs, days) {
  if (isIntraday(days)) return "day";
  const gaps = [];
  let next = NaN;
  for (let i = secs.length - 1; i >= 0 && gaps.length < 64; i--) {
    const t = secs[i];
    if (!Number.isFinite(t)) continue;
    if (Number.isFinite(next)) gaps.push((next - t) / 86400);
    next = t;
  }
  if (!gaps.length) return "week";
  gaps.sort((a, b) => a - b);
  const median = gaps[Math.floor((gaps.length - 1) / 2)];
  return median <= 3.5 ? "week" : median <= 12 ? "month" : "year";
}
function periodEnding(keys, hi, lo, cl, end) {
  const key = keys[end];
  let high = -Infinity, low = Infinity, close = null;
  for (let i = end; i >= 0 && Number.isFinite(keys[i]) && keys[i] === key; i--) {
    if (Number.isFinite(hi[i])) high = Math.max(high, hi[i]);
    if (Number.isFinite(lo[i])) low = Math.min(low, lo[i]);
    if (close === null && Number.isFinite(cl[i])) close = cl[i];
  }
  return close !== null && Number.isFinite(high) && Number.isFinite(low) ? { high, low, close } : null;
}
function stepped(keys, hi, lo, cl, map) {
  const values = new Array(keys.length).fill(null);
  let lastFinite = -1, lastKey = NaN, prevEnd = -1, memoEnd = -2;
  let memo = null;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (!Number.isFinite(key)) continue;
    if (key !== lastKey) prevEnd = lastFinite;
    lastFinite = i;
    lastKey = key;
    if (prevEnd < 0) continue;
    if (prevEnd !== memoEnd) {
      memoEnd = prevEnd;
      const h = periodEnding(keys, hi, lo, cl, prevEnd);
      memo = h ? map(h) : null;
    }
    values[i] = memo;
  }
  return values;
}

// src/indicators/levels.ts
function levelInput(rows, o) {
  const secs = secondsOf(rows);
  const days = daysOf(rows, safeZone(o.zone ?? "UTC"), secs);
  const anchor = o.period && ANCHORS.includes(o.period) ? o.period : autoAnchor(secs, days);
  return {
    keys: days.map((d) => periodKey(anchor, d)),
    hi: rawCol(rows, (r) => r.high),
    lo: rawCol(rows, (r) => r.low),
    cl: rawCol(rows, (r) => r.close)
  };
}

// src/indicators/pivot-points.ts
var PIVOT_KINDS = ["classic", "fibonacci", "woodie", "camarilla"];
var KEYS = ["pp", "r1", "r2", "r3", "r4", "s1", "s2", "s3", "s4"];
function levelsFor(kind, h) {
  const { high: H, low: L, close: C } = h;
  const range = H - L;
  switch (kind) {
    case "fibonacci": {
      const pp = (H + L + C) / 3;
      return { pp, r1: pp + 0.382 * range, r2: pp + 0.618 * range, r3: pp + range, s1: pp - 0.382 * range, s2: pp - 0.618 * range, s3: pp - range };
    }
    case "woodie": {
      const pp = (H + L + 2 * C) / 4;
      const r3 = H + 2 * (pp - L), s3 = L - 2 * (H - pp);
      return { pp, r1: 2 * pp - L, r2: pp + range, r3, r4: r3 + range, s1: 2 * pp - H, s2: pp - range, s3, s4: s3 - range };
    }
    case "camarilla": {
      const pp = (H + L + C) / 3;
      const k = range * 1.1;
      return { pp, r1: C + k / 12, r2: C + k / 6, r3: C + k / 4, r4: C + k / 2, s1: C - k / 12, s2: C - k / 6, s3: C - k / 4, s4: C - k / 2 };
    }
    default: {
      const pp = (H + L + C) / 3;
      return { pp, r1: 2 * pp - L, r2: pp + range, r3: 2 * pp + (H - 2 * L), s1: 2 * pp - H, s2: pp - range, s3: 2 * pp - (2 * H - L) };
    }
  }
}
function pivotPoints(rows, options = {}) {
  const n = rows.length;
  const kind = PIVOT_KINDS.includes(options.kind ?? "") ? options.kind : "classic";
  const { keys, hi, lo, cl } = levelInput(rows, options);
  const per = stepped(keys, hi, lo, cl, (h) => levelsFor(kind, h));
  const out = {};
  for (const k of KEYS) {
    const a = nanArray(n);
    for (let i = 0; i < n; i++) {
      const v = per[i];
      if (v && v[k] !== void 0) a[i] = v[k];
    }
    out[k] = points(rows, a, null);
  }
  return out;
}

// src/indicators/cpr.ts
function cpr(rows, options = {}) {
  const n = rows.length;
  const { keys, hi, lo, cl } = levelInput(rows, options);
  const per = stepped(keys, hi, lo, cl, (h) => {
    const pivot2 = (h.high + h.low + h.close) / 3;
    const b = (h.high + h.low) / 2;
    const t = 2 * pivot2 - b;
    return { top: Math.max(t, b), pivot: pivot2, bottom: Math.min(t, b) };
  });
  const top = nanArray(n), pivot = nanArray(n), bottom = nanArray(n);
  for (let i = 0; i < n; i++) {
    const v = per[i];
    if (v) {
      top[i] = v.top;
      pivot[i] = v.pivot;
      bottom[i] = v.bottom;
    }
  }
  return { top: points(rows, top, null), pivot: points(rows, pivot, null), bottom: points(rows, bottom, null) };
}

// src/indicators/previous-high-low.ts
function previousHighLow(rows, options = {}) {
  const n = rows.length;
  const { keys, hi, lo, cl } = levelInput(rows, options);
  const per = stepped(keys, hi, lo, cl, (h) => h);
  const high = nanArray(n), low = nanArray(n), close = nanArray(n);
  for (let i = 0; i < n; i++) {
    const v = per[i];
    if (v) {
      high[i] = v.high;
      low[i] = v.low;
      close[i] = v.close;
    }
  }
  return { high: points(rows, high, null), low: points(rows, low, null), close: points(rows, close, null) };
}

// src/indicators/weeks-high-low.ts
var DAY = 864e5;
function weeksHighLow(rows, options = {}) {
  const n = rows.length;
  const weeks = Number.isFinite(options.weeks) ? Math.min(260, Math.max(1, Math.round(options.weeks))) : 52;
  const span = weeks * 7 * DAY;
  const t = secondsOf(rows).map((s) => s * 1e3);
  const H = rawCol(rows, (r) => r.high), L = rawCol(rows, (r) => r.low);
  const high = nanArray(n), low = nanArray(n);
  const hi = [], lo = [];
  let firstDate = NaN, start = 0;
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(t[i])) continue;
    if (!Number.isFinite(firstDate)) firstDate = t[i];
    const from = t[i] - span + 1;
    while (start < i && !(Number.isFinite(t[start]) && t[start] >= from)) start++;
    if (Number.isFinite(H[i])) {
      while (hi.length && H[hi[hi.length - 1]] <= H[i]) hi.pop();
      hi.push(i);
    }
    if (Number.isFinite(L[i])) {
      while (lo.length && L[lo[lo.length - 1]] >= L[i]) lo.pop();
      lo.push(i);
    }
    while (hi.length && hi[0] < start) hi.shift();
    while (lo.length && lo[0] < start) lo.shift();
    if (t[i] - firstDate < span - DAY) continue;
    if (hi.length) high[i] = H[hi[0]];
    if (lo.length) low[i] = L[lo[0]];
  }
  return { high: points(rows, high, null), low: points(rows, low, null) };
}

// src/indicators/vwap-acc.ts
var BAND_KEYS = ["vwap", "upper1", "lower1", "upper2", "lower2", "upper3", "lower3"];
function multipliers(m) {
  const d = [1, 2, 3];
  const pickAt = (i) => m && isNum(m[i]) && m[i] >= 0 ? m[i] : d[i];
  return [pickAt(0), pickAt(1), pickAt(2)];
}
function accumulator() {
  let pv = 0, v = 0, p2v = 0;
  return {
    add(price, volume) {
      if (!isNum(price) || !isNum(volume) || volume < 0) return;
      pv += price * volume;
      p2v += price * price * volume;
      v += volume;
    },
    reset() {
      pv = 0;
      v = 0;
      p2v = 0;
    },
    /** Writes vwap and the bands into `out[k][i]`; leaves NaN until volume has accumulated. */
    read(out, i, m) {
      if (v <= 0) return;
      const vwap2 = pv / v;
      const dev = Math.sqrt(Math.max(p2v / v - vwap2 * vwap2, 0));
      out[0][i] = vwap2;
      out[1][i] = vwap2 + m[0] * dev;
      out[2][i] = vwap2 - m[0] * dev;
      out[3][i] = vwap2 + m[1] * dev;
      out[4][i] = vwap2 - m[1] * dev;
      out[5][i] = vwap2 + m[2] * dev;
      out[6][i] = vwap2 - m[2] * dev;
    }
  };
}
var newBands = (n) => BAND_KEYS.map(() => nanArray(n));
function bandsResult(rows, out) {
  const rowsOut = (k) => rows.map((r, i) => {
    const time = r ? r.time : void 0;
    return Number.isFinite(out[k][i]) ? { time, value: out[k][i] } : { time };
  });
  return { vwap: rowsOut(0), upper1: rowsOut(1), lower1: rowsOut(2), upper2: rowsOut(3), lower2: rowsOut(4), upper3: rowsOut(5), lower3: rowsOut(6) };
}
var priceOf = (r, source2) => pick(r, source2);

// src/indicators/anchored-vwap.ts
function anchoredVwap(rows, options = {}) {
  const n = rows.length;
  const out = newBands(n);
  const from = options.from === void 0 ? NaN : safeSeconds(options.from);
  const secs = secondsOf(rows);
  let start = -1;
  if (Number.isFinite(from)) {
    for (let i = 0; i < n; i++) if (secs[i] >= from) {
      start = i;
      break;
    }
  }
  if (start >= 0) {
    const source2 = options.source ?? "hlc3";
    const mults = multipliers(options.multipliers);
    const acc = accumulator();
    for (let i = start; i < n; i++) {
      const price = priceOf(rows[i], source2), vol = rows[i].volume;
      if (!isNum(price) || !isNum(vol)) continue;
      acc.add(price, vol);
      acc.read(out, i, mults);
    }
  }
  return bandsResult(rows, out);
}

// src/indicators/vwap-bands.ts
function vwapBands(rows, options = {}) {
  const n = rows.length;
  const anchor = options.anchor ?? "day";
  const source2 = options.source ?? "hlc3";
  const mults = multipliers(options.multipliers);
  const secs = secondsOf(rows);
  const days = daysOf(rows, safeZone(options.zone ?? "UTC"), secs);
  const out = newBands(n);
  const acc = accumulator();
  let key = NaN;
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(days[i])) continue;
    if (anchor !== "none") {
      const k = periodKey(anchor, days[i]);
      if (k !== key) {
        acc.reset();
        key = k;
      }
    }
    const price = priceOf(rows[i], source2), vol = rows[i].volume;
    if (!isNum(price) || !isNum(vol)) continue;
    acc.add(price, vol);
    acc.read(out, i, mults);
  }
  return bandsResult(rows, out);
}

// src/indicators/opening-range.ts
function openingRange(rows, options = {}) {
  const n = rows.length;
  const high = nanArray(n), low = nanArray(n);
  const span = Number.isFinite(options.minutes) ? Math.min(375, Math.max(1, Math.round(options.minutes))) : 15;
  const open = Number.isFinite(options.open) ? Math.round(options.open) : 555;
  const zone2 = safeZone(options.zone ?? "UTC");
  const secs = secondsOf(rows), days = daysOf(rows, zone2, secs);
  const H = rawCol(rows, (r) => r.high), L = rawCol(rows, (r) => r.low);
  if (isIntraday(days)) {
    const counts = /* @__PURE__ */ new Map();
    for (let i = 1; i < n; i++) {
      if (!Number.isFinite(secs[i - 1]) || !Number.isFinite(secs[i]) || !Number.isFinite(days[i - 1]) || days[i - 1] !== days[i]) continue;
      const g = Math.round((secs[i] - secs[i - 1]) / 60);
      if (g > 0) counts.set(g, (counts.get(g) ?? 0) + 1);
    }
    let bar = 1, best = -1;
    for (const [g, c] of counts) if (c > best || c === best && g < bar) {
      best = c;
      bar = g;
    }
    if (bar <= span) {
      const end = open + span;
      let key = NaN, hi = -Infinity, lo = Infinity, done = false, valid = false;
      for (let i = 0; i < n; i++) {
        if (!Number.isFinite(secs[i])) continue;
        const m = zoneMinuteOfDay(zone2, secs[i] * 1e3);
        if (days[i] !== key) {
          key = days[i];
          hi = -Infinity;
          lo = Infinity;
          done = false;
          valid = m === open;
        }
        if (!valid) continue;
        if (!done && m < end) {
          if (Number.isFinite(H[i])) hi = Math.max(hi, H[i]);
          if (Number.isFinite(L[i])) lo = Math.min(lo, L[i]);
          if (m + bar >= end) done = true;
        } else done = true;
        if (done && Number.isFinite(hi) && Number.isFinite(lo)) {
          high[i] = hi;
          low[i] = lo;
        }
      }
    }
  }
  return { high: points(rows, high, null), low: points(rows, low, null) };
}

// src/indicators/pivot-high-low.ts
var bars = (v, fallback) => Math.max(0, Math.floor(Number.isFinite(v) ? v : fallback));
function isPivot(values, i, left, right, high) {
  const centre = values[i];
  if (!Number.isFinite(centre)) return false;
  for (let j = i - left; j <= i + right; j++) {
    const v = values[j];
    if (!Number.isFinite(v)) return false;
    if (high ? v > centre : v < centre) return false;
  }
  return true;
}
function scanPivots(highs, lows, left, right) {
  const n = highs.length;
  const high = nanArray(n), low = nanArray(n);
  for (let i = left; i + right < n; i++) {
    if (isPivot(highs, i, left, right, true)) high[i] = highs[i];
    if (isPivot(lows, i, left, right, false)) low[i] = lows[i];
  }
  return { high, low };
}
function pivotHighLow(rows, options = {}) {
  const p = scanPivots(rawCol(rows, (r) => r.high), rawCol(rows, (r) => r.low), bars(options.left, 10), bars(options.right, 10));
  return { high: points(rows, p.high, null), low: points(rows, p.low, null) };
}

// src/indicators/zigzag.ts
var movePct = (from, to) => from === 0 ? Infinity : Math.abs(to - from) / Math.abs(from) * 100;
function tailExtreme(values, after, high) {
  let best = null;
  for (let i = after + 1; i < values.length; i++) {
    const v = values[i];
    if (!Number.isFinite(v)) continue;
    if (best === null || (high ? v > best.price : v < best.price)) best = { index: i, price: v };
  }
  return best;
}
function zigzag(rows, options = {}) {
  const n = rows.length;
  const deviation = Number.isFinite(options.deviation) && options.deviation >= 0 ? options.deviation : 5;
  const legs = Number.isFinite(options.legs) ? Math.max(1, Math.floor(options.legs)) : 10;
  const H = rawCol(rows, (r) => r.high), L = rawCol(rows, (r) => r.low);
  const piv = scanPivots(H, L, legs, legs);
  const pts = [];
  const consider = (index, price, kind) => {
    const last2 = pts[pts.length - 1];
    const point = { index, price, kind };
    if (!last2) {
      pts.push(point);
      return;
    }
    if (last2.index === index) return;
    if (last2.kind === kind) {
      if (kind === "high" ? price > last2.price : price < last2.price) pts[pts.length - 1] = point;
      return;
    }
    const rightSide = kind === "high" ? price > last2.price : price < last2.price;
    if (rightSide && movePct(last2.price, price) >= deviation) pts.push(point);
  };
  for (let i = 0; i < n; i++) {
    const hasHigh = !Number.isNaN(piv.high[i]), hasLow = !Number.isNaN(piv.low[i]);
    if (!hasHigh && !hasLow) continue;
    const lowFirst = pts[pts.length - 1]?.kind === "high";
    if (lowFirst && hasLow) consider(i, piv.low[i], "low");
    if (hasHigh) consider(i, piv.high[i], "high");
    if (!lowFirst && hasLow) consider(i, piv.low[i], "low");
  }
  const last = pts[pts.length - 1];
  if (last) {
    const same = tailExtreme(last.kind === "high" ? H : L, last.index, last.kind === "high");
    const displaces = same !== null && (last.kind === "high" ? same.price > last.price : same.price < last.price);
    if (displaces && same) {
      pts.pop();
      pts.push({ ...same, kind: last.kind });
    } else {
      const otherKind = last.kind === "high" ? "low" : "high";
      const opposite = tailExtreme(otherKind === "high" ? H : L, last.index, otherKind === "high");
      if (opposite && movePct(last.price, opposite.price) >= deviation) pts.push({ ...opposite, kind: otherKind });
    }
  }
  const out = nanArray(n);
  if (pts.length === 1 && pts[0].index >= 0 && pts[0].index < n) out[pts[0].index] = pts[0].price;
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k], b = pts[k + 1];
    const span = b.index - a.index;
    if (span <= 0 || a.index < 0 || b.index >= n) continue;
    for (let i = a.index; i <= b.index; i++) out[i] = a.price + (b.price - a.price) * (i - a.index) / span;
  }
  return points(rows, out, null);
}

// src/indicators/cci.ts
function cci(rows, period3) {
  const p = period(period3, 14, rows.length + 1);
  const { h, l, c, bad } = hlc(rows);
  const tp = c.map((v, i) => (h[i] + l[i] + v) / 3);
  const out = nanArray(tp.length);
  for (let i = p - 1; i < tp.length; i++) {
    let sum = 0, lo = tp[i], hi = tp[i];
    for (let j = i - p + 1; j <= i; j++) {
      sum += tp[j];
      if (tp[j] < lo) lo = tp[j];
      if (tp[j] > hi) hi = tp[j];
    }
    const mean = sum / p;
    let dev = 0;
    for (let j = i - p + 1; j <= i; j++) dev += Math.abs(tp[j] - mean);
    dev /= p;
    const flat = hi - lo <= 1e-12 * Math.max(1, Math.abs(hi), Math.abs(lo));
    out[i] = flat || dev === 0 ? 0 : (tp[i] - mean) / (0.015 * dev);
  }
  return points(rows, out, bad);
}

// src/indicators/williams-r.ts
function williamsR(rows, period3) {
  const p = period(period3, 14, rows.length + 1);
  const { h, l, c, bad } = hlc(rows);
  const hi = slidingExtremeIndex(h, p, "max"), lo = slidingExtremeIndex(l, p, "min");
  const out = nanArray(c.length);
  for (let i = 0; i < c.length; i++) {
    if (hi[i] < 0) continue;
    const hh = h[hi[i]], ll = l[lo[i]];
    out[i] = hh === ll ? -50 : (hh - c[i]) / (hh - ll) * -100;
  }
  return points(rows, out, bad);
}

// src/indicators/roc.ts
function rocValues(x, p) {
  const out = nanArray(x.length);
  for (let i = p; i < x.length; i++) {
    const prev = x[i - p];
    if (prev !== 0) out[i] = (x[i] - prev) / prev * 100;
  }
  return out;
}
function roc(rows, period3, options = {}) {
  const { x, bad } = closeCol(rows, options.source);
  return points(rows, rocValues(x, period(period3, 14, rows.length + 1)), bad);
}

// src/indicators/momentum.ts
function momentum(rows, period3, options = {}) {
  return points(rows, changeN(rawPrice(rows, options.source), len(period3, 10)), null);
}

// src/indicators/stoch-rsi.ts
function stochRsi(rows, options = {}) {
  const n = rows.length;
  const rp = period(options.rsiPeriod, 14, n + 1), sp = period(options.stochPeriod, 14, n + 1);
  const ks = period(options.kSmooth, 3, n + 1), ds = period(options.dSmooth, 3, n + 1);
  const { x, bad } = closeCol(rows, options.source);
  const rsi2 = rsiCore(x, rp);
  const raw2 = nanArray(n);
  for (let i = 0; i < n; i++) {
    if (i < rp + sp - 1 || Number.isNaN(rsi2[i])) continue;
    let lo = Infinity, hi = -Infinity;
    for (let j = i - sp + 1; j <= i; j++) {
      const v = rsi2[j];
      if (!Number.isNaN(v)) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
    raw2[i] = hi !== lo ? (rsi2[i] - lo) / (hi - lo) * 100 : 50;
  }
  const k = smaOf(raw2, ks);
  return { k: points(rows, k, bad), d: points(rows, smaOf(k, ds), bad) };
}

// src/indicators/tsi.ts
function tsi(rows, options = {}) {
  const n = rows.length;
  const lp = period(options.long, 25, n + 1), sp = period(options.short, 13, n + 1), gp = period(options.signal, 13, n + 1);
  const { x, bad } = closeCol(rows, options.source);
  const t = nanArray(n);
  let sig = nanArray(n);
  if (n >= 2) {
    const pc = nanArray(n), apc = nanArray(n);
    for (let i = 1; i < n; i++) {
      const d = x[i] - x[i - 1];
      pc[i] = d;
      apc[i] = Math.abs(d);
    }
    const ds = emaOf(emaOf(pc, lp), sp), as = emaOf(emaOf(apc, lp), sp);
    for (let i = 0; i < n; i++) if (!Number.isNaN(ds[i]) && !Number.isNaN(as[i]) && as[i] !== 0) t[i] = ds[i] / as[i] * 100;
    sig = emaOf(t, gp);
    for (let i = 0; i < n; i++) if (Number.isNaN(t[i])) sig[i] = NaN;
  }
  return { tsi: points(rows, t, bad), signal: points(rows, sig, bad) };
}

// src/indicators/trix.ts
function trix(rows, period3, options = {}) {
  const p = period(period3, 18, rows.length + 1);
  const { x, bad } = closeCol(rows, options.source);
  const logs = carry(x.map((c) => c > 0 ? Math.log(c) : NaN));
  const e3 = emaOf(emaOf(emaCore(logs, p), p), p);
  const out = nanArray(x.length);
  for (let i = 1; i < x.length; i++) if (!Number.isNaN(e3[i]) && !Number.isNaN(e3[i - 1]) && x[i] > 0) out[i] = 1e4 * (e3[i] - e3[i - 1]);
  return points(rows, out, bad);
}

// src/indicators/ppo.ts
function ppo(rows, options = {}) {
  const n = rows.length;
  const fp = period(options.fast, 12, n + 1), sp = period(options.slow, 26, n + 1), gp = period(options.signal, 9, n + 1);
  const { x, bad } = closeCol(rows, options.source);
  const f = emaCore(x, fp), s = emaCore(x, sp);
  const line2 = nanArray(n);
  for (let i = 0; i < n; i++) if (!Number.isNaN(f[i]) && !Number.isNaN(s[i]) && s[i] !== 0) line2[i] = (f[i] - s[i]) / s[i] * 100;
  const sig = emaOf(line2, gp);
  return { ppo: points(rows, line2, bad), signal: points(rows, sig, bad), histogram: points(rows, line2.map((v, i) => v - sig[i]), bad) };
}

// src/indicators/cmo.ts
function cmo(rows, period3, options = {}) {
  const p = period(period3, 14, rows.length + 1);
  const { x, bad } = closeCol(rows, options.source);
  const out = nanArray(x.length);
  if (x.length >= p + 1) {
    let up = 0, down = 0;
    for (let i = 1; i <= p; i++) {
      const d = x[i] - x[i - 1];
      if (d > 0) up += d;
      else down -= d;
    }
    const total = up + down;
    out[p] = total === 0 ? 0 : (up - down) / total * 100;
    for (let i = p + 1; i < x.length; i++) {
      const d = x[i] - x[i - 1], old = x[i - p] - x[i - p - 1];
      if (d > 0) up += d;
      else down -= d;
      if (old > 0) up -= old;
      else down += old;
      up = Math.max(0, up);
      down = Math.max(0, down);
      const t = up + down;
      out[i] = t === 0 ? 0 : (up - down) / t * 100;
    }
  }
  return points(rows, out, bad);
}

// src/indicators/dpo.ts
function dpo(rows, period3, options = {}) {
  const p = period(period3, 20, rows.length + 1);
  const { x, bad } = closeCol(rows, options.source);
  const sma2 = smaCore(x, p), shift = Math.floor(p / 2) + 1;
  const out = nanArray(x.length);
  for (let i = 0; i < x.length; i++) {
    const k = i - shift;
    if (k >= 0 && !Number.isNaN(sma2[k])) out[i] = x[i] - sma2[k];
  }
  return points(rows, out, bad);
}

// src/indicators/awesome-oscillator.ts
function awesomeOscillator(rows, options = {}) {
  const n = rows.length;
  const { h, l, bad } = hl(rows);
  const mp = h.map((v, i) => (v + l[i]) / 2);
  const f = smaCore(mp, period(options.fast, 5, n + 1)), s = smaCore(mp, period(options.slow, 34, n + 1));
  return points(rows, f.map((v, i) => v - s[i]), bad);
}

// src/indicators/kst.ts
function kst(rows, options = {}) {
  const { x, bad } = closeCol(rows, options.source);
  const rcma = (r, s) => smaOf(rocValues(x, r), s);
  const a = rcma(10, 10), b = rcma(15, 10), c = rcma(20, 10), d = rcma(30, 15);
  const line2 = nanArray(x.length);
  for (let i = 0; i < x.length; i++) if (!Number.isNaN(a[i]) && !Number.isNaN(b[i]) && !Number.isNaN(c[i]) && !Number.isNaN(d[i])) line2[i] = a[i] + 2 * b[i] + 3 * c[i] + 4 * d[i];
  const sig = smaOf(line2, 9);
  return { kst: points(rows, line2, bad), signal: points(rows, line2.map((v, i) => Number.isNaN(v) ? NaN : sig[i]), bad) };
}

// src/indicators/coppock.ts
function coppock(rows, options = {}) {
  const n = rows.length;
  const wp = period(options.wma, 10, n + 1);
  const { x, bad } = closeCol(rows, options.source);
  const r1 = rocValues(x, period(options.rocLong, 14, n + 1)), r2 = rocValues(x, period(options.rocShort, 11, n + 1));
  const sum = r1.map((v, i) => v + r2[i]);
  const out = nanArray(n);
  for (let i = wp - 1; i < n; i++) {
    let ws = 0, wd = 0, ok = true;
    for (let k = 0; k < wp; k++) {
      const v = sum[i - k];
      if (Number.isNaN(v)) {
        ok = false;
        break;
      }
      const w = wp - k;
      ws += v * w;
      wd += w;
    }
    if (ok && wd > 0) out[i] = ws / wd;
  }
  return points(rows, out, bad);
}

// src/indicators/connors-rsi.ts
function connorsRsi(rows, options = {}) {
  const n = rows.length;
  const rp = period(options.rsiPeriod, 3, n + 1), sp = period(options.streakPeriod, 2, n + 1), kp = period(options.rankPeriod, 100, n + 1);
  const { x, bad } = closeCol(rows, options.source);
  const rsi2 = rsiCore(x, rp);
  const streak = new Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    if (x[i] > x[i - 1]) streak[i] = streak[i - 1] > 0 ? streak[i - 1] + 1 : 1;
    else if (x[i] < x[i - 1]) streak[i] = streak[i - 1] < 0 ? streak[i - 1] - 1 : -1;
    else streak[i] = 0;
  }
  const streakRsi = rsiCore(streak, sp);
  const roc2 = new Array(n).fill(0);
  for (let i = 1; i < n; i++) roc2[i] = x[i - 1] !== 0 ? (x[i] - x[i - 1]) / x[i - 1] * 100 : 0;
  const out = nanArray(n);
  for (let i = kp + 1; i < n; i++) {
    if (Number.isNaN(rsi2[i]) || Number.isNaN(streakRsi[i])) continue;
    let cnt = 0;
    for (let k = i - kp; k < i; k++) if (roc2[k] <= roc2[i]) cnt++;
    out[i] = (rsi2[i] + streakRsi[i] + cnt / kp * 100) / 3;
  }
  return points(rows, out, bad);
}

// src/indicators/fisher.ts
function fisher(rows, period3) {
  const n = rows.length;
  const p = period(period3, 9, n + 1);
  const { h, l, bad } = hl(rows);
  const hl2 = h.map((v, i) => (v + l[i]) / 2);
  const hi = slidingExtremeIndex(hl2, p, "max"), lo = slidingExtremeIndex(hl2, p, "min");
  const f = nanArray(n), t = nanArray(n);
  let x = 0, fish = 0;
  for (let i = p - 1; i < n; i++) {
    const top = hl2[hi[i]], bottom = hl2[lo[i]];
    x = 0.66 * ((hl2[i] - bottom) / Math.max(top - bottom, 1e-3) - 0.5) + 0.67 * x;
    x = x > 0.99 ? 0.999 : x < -0.99 ? -0.999 : x;
    const prev = i === p - 1 ? NaN : fish;
    fish = 0.5 * Math.log((1 + x) / (1 - x)) + 0.5 * fish;
    f[i] = fish;
    t[i] = prev;
  }
  return { fisher: points(rows, f, bad), trigger: points(rows, t, bad) };
}

// src/indicators/ultimate-oscillator.ts
function ultimateOscillator(rows, options = {}) {
  const n = rows.length;
  const p1 = period(options.p1, 7, n + 1), p2 = period(options.p2, 14, n + 1), p3 = period(options.p3, 28, n + 1);
  const { h, l, c, bad } = hlc(rows);
  const bp = new Array(n).fill(0), tr = new Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    const pc = c[i - 1];
    bp[i] = c[i] - Math.min(l[i], pc);
    tr[i] = Math.max(h[i], pc) - Math.min(l[i], pc);
  }
  const win = (a, i, p) => {
    let s = 0;
    for (let k = i - p + 1; k <= i; k++) s += a[k];
    return s;
  };
  const out = nanArray(n);
  for (let i = p3; i < n; i++) {
    const t1 = win(tr, i, p1), t2 = win(tr, i, p2), t3 = win(tr, i, p3);
    if (t1 === 0 || t2 === 0 || t3 === 0) continue;
    out[i] = 100 * (4 * (win(bp, i, p1) / t1) + 2 * (win(bp, i, p2) / t2) + win(bp, i, p3) / t3) / 7;
  }
  return points(rows, out, bad);
}

// src/indicators/rvi.ts
function rvi(rows, period3) {
  const p = len(period3, 10);
  const body = rawCol(rows, (r) => r.close - r.open);
  const range = rawCol(rows, (r) => r.high - r.low);
  const num2 = smaN(swmaN(body), p), den = smaN(swmaN(range), p);
  const line2 = num2.map((v, i) => den[i] !== 0 ? v / den[i] : NaN);
  return { rvi: points(rows, line2, null), signal: points(rows, swmaN(line2), null) };
}

// src/indicators/smi.ts
function smi(rows, options = {}) {
  const h = rawCol(rows, (r) => r.high), l = rawCol(rows, (r) => r.low), c = rawCol(rows, (r) => r.close);
  const k = len(options.kPeriod, 10), d = len(options.dPeriod, 3);
  const hh = highestN(h, k), ll = lowestN(l, k);
  const rel = c.map((v, i) => v - (hh[i] + ll[i]) / 2);
  const diff = c.map((_, i) => hh[i] - ll[i]);
  const avgRel = emaN(emaN(rel, d), d), avgDiff = emaN(emaN(diff, d), d);
  const line2 = avgRel.map((v, i) => avgDiff[i] !== 0 ? 100 * v / (avgDiff[i] / 2) : NaN);
  return { smi: points(rows, line2, null), signal: points(rows, emaN(line2, len(options.emaPeriod, 3)), null) };
}

// src/indicators/elder-ray.ts
function elderRay(rows, period3) {
  const { h, l, c, bad } = hlc(rows);
  const e = emaCore(c, period(period3, 13, rows.length + 1));
  return { bull: points(rows, h.map((v, i) => v - e[i]), bad), bear: points(rows, l.map((v, i) => v - e[i]), bad) };
}

// src/indicators/aroon.ts
function aroon(rows, period3) {
  const p = period(period3, 25, rows.length + 1);
  const { h, l, bad } = hl(rows);
  const hi = slidingExtremeIndex(h, p + 1, "max"), lo = slidingExtremeIndex(l, p + 1, "min");
  const up = nanArray(h.length), down = nanArray(h.length);
  for (let i = 0; i < h.length; i++) {
    if (hi[i] < 0) continue;
    up[i] = (p - (i - hi[i])) / p * 100;
    down[i] = (p - (i - lo[i])) / p * 100;
  }
  return { up: points(rows, up, bad), down: points(rows, down, bad) };
}

// src/indicators/aroon-oscillator.ts
function aroonOscillator(rows, period3) {
  const p = len(period3, 14);
  const h = rawCol(rows, (r) => r.high), l = rawCol(rows, (r) => r.low);
  const out = nanArray(h.length);
  for (let i = p; i < h.length; i++) {
    let hi = i, lo = i, ok = true;
    for (let j = i - p; j <= i; j++) {
      if (!Number.isFinite(h[j]) || !Number.isFinite(l[j])) {
        ok = false;
        break;
      }
      if (h[j] >= h[hi]) hi = j;
      if (l[j] <= l[lo]) lo = j;
    }
    if (ok) out[i] = 100 * (i - lo - (i - hi)) / p;
  }
  return points(rows, out, null);
}

// src/indicators/vortex.ts
function vortex(rows, period3) {
  const n = rows.length;
  const p = period(period3, 14, n + 1);
  const { h, l, c, bad } = hlc(rows);
  const vp = new Array(n).fill(0), vm = new Array(n).fill(0), tr = new Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    vp[i] = Math.abs(h[i] - l[i - 1]);
    vm[i] = Math.abs(l[i] - h[i - 1]);
    tr[i] = Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1]));
  }
  const plus = nanArray(n), minus = nanArray(n);
  for (let i = p; i < n; i++) {
    let sp = 0, sm = 0, st = 0;
    for (let k = i - p + 1; k <= i; k++) {
      sp += vp[k];
      sm += vm[k];
      st += tr[k];
    }
    if (st > 0) {
      plus[i] = sp / st;
      minus[i] = sm / st;
    }
  }
  return { plus: points(rows, plus, bad), minus: points(rows, minus, bad) };
}

// src/indicators/adx.ts
function adx(rows, period3) {
  const n = rows.length;
  const p = period(period3, 14, n + 1);
  const { h, l, c, bad } = hlc(rows);
  const A = nanArray(n), P = nanArray(n), M = nanArray(n);
  if (n >= 2) {
    const tr = [0], pdm = [0], mdm = [0];
    for (let i = 1; i < n; i++) {
      const pc = c[i - 1];
      tr.push(Math.max(h[i] - l[i], Math.abs(h[i] - pc), Math.abs(l[i] - pc)));
      const up = h[i] - h[i - 1], down = l[i - 1] - l[i];
      pdm.push(up > down && up > 0 ? up : 0);
      mdm.push(down > up && down > 0 ? down : 0);
    }
    let sTR = 0, sP = 0, sM = 0;
    for (let i = 1; i <= p; i++) {
      sTR += tr[i];
      sP += pdm[i];
      sM += mdm[i];
    }
    const dx = [];
    for (let i = p; i < n; i++) {
      if (i > p) {
        sTR = sTR - sTR / p + tr[i];
        sP = sP - sP / p + pdm[i];
        sM = sM - sM / p + mdm[i];
      }
      const pDI = sTR === 0 ? 0 : sP / sTR * 100, mDI = sTR === 0 ? 0 : sM / sTR * 100;
      const sum = pDI + mDI;
      dx.push(sum === 0 ? 0 : Math.abs(pDI - mDI) / sum * 100);
      if (dx.length === p) {
        let s = 0;
        for (const v of dx) s += v;
        A[i] = s / p;
      } else if (dx.length > p) A[i] = Number.isNaN(A[i - 1]) ? dx[dx.length - 1] : (A[i - 1] * (p - 1) + dx[dx.length - 1]) / p;
      P[i] = pDI;
      M[i] = mDI;
    }
  }
  return { adx: points(rows, A, bad), plusDI: points(rows, P, bad), minusDI: points(rows, M, bad) };
}

// src/indicators/kdj.ts
function kdj(rows, options = {}) {
  const n = rows.length;
  const p = period(options.period, 14, n + 1), ks = period(options.kSmooth, 3, n + 1), ds = period(options.dSmooth, 3, n + 1);
  const { h, l, c, bad } = hlc(rows);
  const hi = slidingExtremeIndex(h, p, "max"), lo = slidingExtremeIndex(l, p, "min");
  const raw2 = nanArray(n);
  for (let i = 0; i < n; i++) {
    if (hi[i] < 0) continue;
    const hh = h[hi[i]], ll = l[lo[i]];
    raw2[i] = hh === ll ? 50 : (c[i] - ll) / (hh - ll) * 100;
  }
  const k = smaOf(raw2, ks), d = smaOf(k, ds);
  return { k: points(rows, k, bad), d: points(rows, d, bad), j: points(rows, k.map((v, i) => 3 * v - 2 * d[i]), bad) };
}

// src/indicators/elliott-wave-oscillator.ts
function elliottWaveOscillator(rows, options = {}) {
  const n = rows.length;
  const { x, bad } = closeCol(rows, options.source);
  const f = emaCore(x, period(options.fast, 5, n + 1)), s = emaCore(x, period(options.slow, 34, n + 1));
  return points(rows, f.map((v, i) => v - s[i]), bad);
}

// src/indicators/balance-of-power.ts
function balanceOfPower(rows, smooth) {
  const raw2 = nanArray(rows.length);
  const o = rawCol(rows, (r) => r.open), h = rawCol(rows, (r) => r.high), l = rawCol(rows, (r) => r.low), c = rawCol(rows, (r) => r.close);
  for (let i = 0; i < raw2.length; i++) {
    const range = h[i] - l[i];
    const v = range !== 0 ? (c[i] - o[i]) / range : NaN;
    if (Number.isFinite(v)) raw2[i] = v;
  }
  const s = len(smooth, 14);
  return points(rows, s <= 1 ? raw2 : smaN(raw2, s), null);
}

// src/indicators/squeeze.ts
function linregEnd(x, n) {
  const out = nanArray(x.length);
  const sx = n * (n - 1) / 2, sxx = (n - 1) * n * (2 * n - 1) / 6;
  const den = n * sxx - sx * sx;
  for (let i = n - 1; i < x.length; i++) {
    let sy = 0, sxy = 0;
    for (let j = 0; j < n; j++) {
      const y = x[i - n + 1 + j];
      sy += y;
      sxy += j * y;
    }
    if (!Number.isFinite(sy) || !Number.isFinite(sxy)) continue;
    const slope = den === 0 ? 0 : (n * sxy - sx * sy) / den;
    out[i] = (sy - slope * sx) / n + slope * (n - 1);
  }
  return out;
}
function squeeze(rows, options = {}) {
  const n = rows.length;
  const bbLen = len(options.bbPeriod, 20), kcLen = len(options.kcPeriod, 20);
  const bbMult = Math.max(0, finiteOr(options.bbMult ?? 2, 2)), kcMult = Math.max(0, finiteOr(options.kcMult ?? 1.5, 1.5));
  const c = rawCol(rows, (r) => r.close), h = rawCol(rows, (r) => r.high), l = rawCol(rows, (r) => r.low);
  const tr = c.map((_, i) => i === 0 ? h[i] - l[i] : Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1])));
  const bbMid = smaN(c, bbLen), bbDev = stdevN(c, bbLen);
  const kcMid = smaN(c, kcLen), kcRange = smaN(tr, kcLen);
  const hh = highestN(h, kcLen), ll = lowestN(l, kcLen);
  const mom = linregEnd(c.map((v, i) => v - ((hh[i] + ll[i]) / 2 + kcMid[i]) / 2), kcLen);
  const on = nanArray(n), off = nanArray(n);
  for (let i = 0; i < n; i++) {
    const ub = bbMid[i] + bbMult * bbDev[i], lb = bbMid[i] - bbMult * bbDev[i];
    const uk = kcMid[i] + kcMult * kcRange[i], lk = kcMid[i] - kcMult * kcRange[i];
    if (![ub, lb, uk, lk].every(Number.isFinite)) continue;
    if (lb > lk && ub < uk) on[i] = 0;
    if (lb < lk && ub > uk) off[i] = 0;
  }
  return { momentum: points(rows, mom, null), on: points(rows, on, null), off: points(rows, off, null) };
}

// src/indicators/bollinger-bandwidth.ts
function bollingerBandwidth(rows, options = {}) {
  const { x, bad } = closeCol(rows, options.source);
  const mult = finiteOr(options.mult, 2);
  const { mean, std } = rollingMeanStd(x, period(options.period, 20, rows.length + 1));
  const out = nanArray(x.length);
  for (let i = 0; i < x.length; i++) {
    const up = mean[i] + mult * std[i], lo = mean[i] - mult * std[i];
    if (mean[i] !== 0) out[i] = (up - lo) / mean[i] * 100;
  }
  return points(rows, out, bad);
}

// src/indicators/percent-b.ts
function percentB(rows, options = {}) {
  const src = rawPrice(rows, options.source);
  const p = len(options.period, 20), m = finiteOr(options.mult, 2);
  const basis = smaN(src, p), dev = stdevN(src, p);
  const out = nanArray(src.length);
  for (let i = 0; i < src.length; i++) {
    const width = 2 * m * dev[i];
    if (!(width > 1e-9 * Math.abs(basis[i]))) continue;
    const v = (src[i] - (basis[i] - m * dev[i])) / width;
    if (Number.isFinite(v)) out[i] = v;
  }
  return points(rows, out, null);
}

// src/indicators/standard-deviation.ts
function standardDeviation(rows, period3, options = {}) {
  const { x, bad } = closeCol(rows, options.source);
  return points(rows, rollingMeanStd(x, period(period3, 20, rows.length + 1)).std, bad);
}

// src/indicators/choppiness.ts
function choppiness(rows, period3) {
  const p = period(period3, 14, rows.length + 1);
  const { h, l, c, bad } = hlc(rows);
  const tr = atrValues(h, l, c, 1);
  const hi = slidingExtremeIndex(h, p, "max"), lo = slidingExtremeIndex(l, p, "min");
  const out = nanArray(c.length);
  for (let i = p - 1; i < c.length; i++) {
    let sum = 0;
    for (let j = i - p + 1; j <= i; j++) sum += Number.isNaN(tr[j]) ? h[j] - l[j] : tr[j];
    const range = h[hi[i]] - l[lo[i]];
    out[i] = range === 0 ? 50 : 100 * Math.log10(sum / range) / Math.log10(p);
  }
  return points(rows, out, bad);
}

// src/indicators/mass-index.ts
function massIndex(rows, options = {}) {
  const n = rows.length;
  const ep = period(options.emaPeriod, 9, n + 1), sp = period(options.sumPeriod, 25, n + 1);
  const { h, l, bad } = hl(rows);
  const e1 = emaCore(h.map((v, i) => v - l[i]), ep), e2 = emaOf(e1, ep);
  const ratio2 = e1.map((v, i) => !Number.isNaN(v) && !Number.isNaN(e2[i]) && e2[i] !== 0 ? v / e2[i] : NaN);
  const out = nanArray(n);
  for (let i = sp - 1; i < n; i++) {
    let s = 0, ok = true;
    for (let k = i - sp + 1; k <= i; k++) {
      if (Number.isNaN(ratio2[k])) {
        ok = false;
        break;
      }
      s += ratio2[k];
    }
    if (ok) out[i] = s;
  }
  return points(rows, out, bad);
}

// src/indicators/historical-volatility.ts
function historicalVolatility(rows, options = {}) {
  const src = rawPrice(rows, options.source);
  const ann = finiteOr(options.annualisation, 252) > 0 ? finiteOr(options.annualisation, 252) : 252;
  const ret = nanArray(src.length);
  for (let i = 1; i < src.length; i++) {
    const r = Math.log(src[i] / src[i - 1]);
    if (Number.isFinite(r)) ret[i] = r;
  }
  return points(rows, stdevN(ret, len(options.period, 10)).map((v) => 100 * v * Math.sqrt(ann)), null);
}

// src/indicators/ulcer-index.ts
function ulcerIndex(rows, period3, options = {}) {
  const src = rawPrice(rows, options.source);
  const p = len(period3, 14);
  const peak = highestN(src, p);
  const dd2 = nanArray(src.length);
  for (let i = 0; i < src.length; i++) {
    if (!(peak[i] > 0)) continue;
    const d = 100 * (src[i] - peak[i]) / peak[i];
    if (Number.isFinite(d)) dd2[i] = d * d;
  }
  return points(rows, smaN(dd2, p).map(Math.sqrt), null);
}

// src/indicators/adr.ts
function adr(rows, period3) {
  const h = rawCol(rows, (r) => r.high), l = rawCol(rows, (r) => r.low);
  return points(rows, smaN(h.map((v, i) => v - l[i]), len(period3, 14)), null);
}

// src/indicators/adr-percent.ts
function adrPercent(rows, period3) {
  const h = rawCol(rows, (r) => r.high), l = rawCol(rows, (r) => r.low);
  return points(rows, smaN(h.map((v, i) => l[i] > 0 ? v / l[i] : NaN), len(period3, 14)).map((v) => 100 * (v - 1)), null);
}

// src/indicators/mfi.ts
function mfi(rows, period3) {
  const p = period(period3, 14, rows.length + 1);
  const { h, l, c, bad } = hlc(rows);
  const v = volCol(rows);
  const tp = c.map((x, i) => (h[i] + l[i] + x) / 3);
  const out = nanArray(c.length);
  for (let i = p; i < c.length; i++) {
    let pos = 0, neg = 0;
    for (let j = i - p + 1; j <= i; j++) {
      const mf = tp[j] * v[j];
      if (tp[j] > tp[j - 1]) pos += mf;
      else if (tp[j] < tp[j - 1]) neg += mf;
    }
    const total = pos + neg;
    out[i] = total === 0 ? 50 : pos / total * 100;
  }
  return points(rows, out, bad);
}

// src/indicators/cmf.ts
function cmf(rows, period3) {
  const p = period(period3, 20, rows.length + 1);
  const { h, l, c, bad } = hlc(rows);
  const v = volCol(rows);
  const out = nanArray(c.length);
  for (let i = p - 1; i < c.length; i++) {
    let mfv = 0, vol = 0;
    for (let j = i - p + 1; j <= i; j++) {
      const hl2 = h[j] - l[j];
      const mfm = hl2 === 0 ? 0 : (c[j] - l[j] - (h[j] - c[j])) / hl2;
      mfv += mfm * v[j];
      vol += v[j];
    }
    out[i] = vol === 0 ? 0 : mfv / vol;
  }
  return points(rows, out, bad);
}

// src/indicators/ad-line.ts
function adLine(rows) {
  const { h, l, c, bad } = hlc(rows);
  const v = volCol(rows);
  let ad = 0;
  const out = c.map((x, i) => {
    const hl2 = h[i] - l[i];
    ad += (hl2 === 0 ? 0 : (x - l[i] - (h[i] - x)) / hl2) * v[i];
    return ad;
  });
  return points(rows, out, bad);
}

// src/indicators/chaikin-oscillator.ts
function chaikinOscillator(rows, options = {}) {
  const n = rows.length;
  const { h, l, c, bad } = hlc(rows);
  const v = volCol(rows);
  const adl = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    const rng = h[i] - l[i];
    const mfm = rng > 0 ? (c[i] - l[i] - (h[i] - c[i])) / rng : 0;
    adl[i] = (i > 0 ? adl[i - 1] : 0) + mfm * v[i];
  }
  const f = emaCore(adl, period(options.fast, 3, n + 1)), s = emaCore(adl, period(options.slow, 10, n + 1));
  return points(rows, f.map((x, i) => x - s[i]), bad);
}

// src/indicators/force-index.ts
function forceIndex(rows, period3) {
  const { x, bad } = closeCol(rows);
  const v = volCol(rows);
  const raw2 = nanArray(x.length);
  for (let i = 1; i < x.length; i++) raw2[i] = (x[i] - x[i - 1]) * v[i];
  return points(rows, emaOf(raw2, period(period3, 13, rows.length + 1)), bad);
}

// src/indicators/ease-of-movement.ts
function easeOfMovement(rows, period3) {
  const { h, l, bad } = hl(rows);
  const v = volCol(rows);
  const raw2 = nanArray(h.length);
  for (let i = 1; i < h.length; i++) {
    if (!(v[i] > 0)) continue;
    const dm = (h[i] + l[i]) / 2 - (h[i - 1] + l[i - 1]) / 2;
    raw2[i] = 1e4 * dm * (h[i] - l[i]) / v[i];
  }
  return points(rows, meanStrict(raw2, period(period3, 14, rows.length + 1)), bad);
}

// src/indicators/volume-roc.ts
function volumeRoc(rows, period3) {
  const p = period(period3, 14, rows.length + 1);
  const bad = rows.map((r) => !r || !isNum(r.volume));
  const v = rows.map((r, i) => !bad[i] && r.volume >= 0 ? r.volume : 0);
  const out = nanArray(v.length);
  for (let i = p; i < v.length; i++) {
    const prev = v[i - p];
    if (prev !== 0) out[i] = (v[i] - prev) / prev * 100;
  }
  return points(rows, out, bad.some(Boolean) ? bad : null);
}

// src/indicators/klinger.ts
function klinger(rows, options = {}) {
  const h = rawCol(rows, (r) => r.high), l = rawCol(rows, (r) => r.low), c = rawCol(rows, (r) => r.close), v = rawCol(rows, (r) => r.volume);
  const sv = nanArray(c.length);
  for (let i = 1; i < c.length; i++) {
    const change = (h[i] + l[i] + c[i]) / 3 - (h[i - 1] + l[i - 1] + c[i - 1]) / 3;
    if (Number.isFinite(change) && Number.isFinite(v[i])) sv[i] = change >= 0 ? v[i] : -v[i];
  }
  const f = emaN(sv, len(options.fast, 34)), s = emaN(sv, len(options.slow, 55));
  const kvo = f.map((x, i) => x - s[i]);
  return { kvo: points(rows, kvo, null), signal: points(rows, emaN(kvo, len(options.signal, 13)), null) };
}

// src/indicators/relative-volume.ts
function lastAtOrBefore(sorted, t) {
  let lo = 0, hi = sorted.length - 1, ans = -1;
  while (lo <= hi) {
    const mid = lo + hi >> 1;
    if (sorted[mid] <= t) {
      ans = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return ans;
}
var ratio = (value, baseline) => baseline > 0 ? value / baseline : NaN;
function relativeVolume(rows, options = {}) {
  const n = rows.length;
  const length = len(options.period, 10);
  const mode = options.mode === "regular" ? "regular" : "cumulative";
  const zone2 = safeZone(options.zone ?? "UTC");
  const secs = secondsOf(rows), days = daysOf(rows, zone2, secs);
  const vol = rawCol(rows, (r) => r.volume);
  const out = nanArray(n);
  if (n && !isIntraday(days)) {
    let sum = 0, bad = 0;
    for (let i = 0; i < n; i++) {
      const baseline = i >= length && bad === 0 ? sum / length : NaN;
      const value = vol[i];
      if (Number.isFinite(vol[i])) sum += vol[i];
      else bad++;
      if (i >= length) {
        if (Number.isFinite(vol[i - length])) sum -= vol[i - length];
        else bad--;
      }
      if (Number.isFinite(value)) out[i] = ratio(value, baseline);
    }
    return points(rows, out, null);
  }
  const sessions = [];
  let key = NaN, cur = null;
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(days[i])) continue;
    if (cur === null || days[i] !== key) {
      cur = { indices: [], minutes: [], volumes: [], cumulative: [] };
      sessions.push(cur);
      key = days[i];
    }
    const v = Number.isFinite(vol[i]) ? vol[i] : NaN;
    const prev = cur.cumulative.length ? cur.cumulative[cur.cumulative.length - 1] : 0;
    cur.indices.push(i);
    cur.minutes.push(typeof rows[i].time === "number" ? zoneMinuteOfDay(zone2, secs[i] * 1e3) : 0);
    cur.volumes.push(v);
    cur.cumulative.push(prev + (Number.isNaN(v) ? 0 : v));
  }
  const maxWalk = 4 * length;
  const at = (s, t) => {
    if (mode === "cumulative") {
      if (!s.minutes.length || s.minutes[0] > t || s.minutes[s.minutes.length - 1] < t) return NaN;
      const pos2 = lastAtOrBefore(s.minutes, t);
      return pos2 < 0 ? NaN : s.cumulative[pos2];
    }
    const pos = lastAtOrBefore(s.minutes, t);
    return pos < 0 || s.minutes[pos] !== t ? NaN : s.volumes[pos];
  };
  sessions.forEach((s, si) => {
    for (let k = 0; k < s.minutes.length; k++) {
      const t = s.minutes[k];
      const value = mode === "cumulative" ? s.cumulative[k] : s.volumes[k];
      let total = 0, used = 0;
      for (let back = 1; back <= maxWalk && si - back >= 0 && used < length; back++) {
        const v = at(sessions[si - back], t);
        if (Number.isNaN(v)) continue;
        total += v;
        used++;
      }
      if (!Number.isNaN(value) && used === length) out[s.indices[k]] = ratio(value, total / length);
    }
  });
  return points(rows, out, null);
}

// src/indicators/pvt.ts
function priceVolumeTrend(rows) {
  const c = rawCol(rows, (r) => r.close), v = rawCol(rows, (r) => r.volume);
  const out = nanArray(c.length);
  let acc = 0;
  for (let i = 1; i < c.length; i++) {
    const step = (c[i] - c[i - 1]) / c[i - 1] * v[i];
    if (Number.isFinite(step)) {
      acc += step;
      out[i] = acc;
    }
  }
  return points(rows, out, null);
}

// src/indicators/volume-index.ts
function volumeIndex(rows, start, tracksLower) {
  const c = rawCol(rows, (r) => r.close), v = rawCol(rows, (r) => r.volume);
  const out = nanArray(c.length);
  let idx = finiteOr(start, 1e3);
  if (c.length > 0) out[0] = Number.isFinite(c[0]) ? idx : NaN;
  for (let i = 1; i < c.length; i++) {
    if (!Number.isFinite(c[i]) || !Number.isFinite(v[i])) continue;
    const hasPrev = Number.isFinite(c[i - 1]) && c[i - 1] !== 0 && Number.isFinite(v[i - 1]);
    const moved = hasPrev && (tracksLower ? v[i] < v[i - 1] : v[i] > v[i - 1]);
    if (moved) idx += idx * (c[i] - c[i - 1]) / c[i - 1];
    out[i] = idx;
  }
  return points(rows, out, null);
}

// src/indicators/nvi.ts
function negativeVolumeIndex(rows, start) {
  return volumeIndex(rows, start, true);
}

// src/indicators/pvi.ts
function positiveVolumeIndex(rows, start) {
  return volumeIndex(rows, start, false);
}

// src/indicators/net-volume.ts
function netVolume(rows) {
  const c = rawCol(rows, (r) => r.close), v = rawCol(rows, (r) => r.volume);
  const out = nanArray(c.length);
  for (let i = 1; i < c.length; i++) {
    const d = c[i] - c[i - 1];
    if (!Number.isFinite(d) || !Number.isFinite(v[i])) continue;
    out[i] = d > 0 ? v[i] : d < 0 ? -v[i] : 0;
  }
  return points(rows, out, null);
}

// src/indicators/volume-ma.ts
function volumeMa(rows, period3) {
  const n = len(period3, 20);
  const vol = rows.map((r) => r && isNum(r.volume) ? r.volume : NaN);
  const ma = nanArray(vol.length);
  let sum = 0, bad = 0;
  for (let i = 0; i < vol.length; i++) {
    if (Number.isNaN(vol[i])) bad++;
    else sum += vol[i];
    if (i >= n) {
      if (Number.isNaN(vol[i - n])) bad--;
      else sum -= vol[i - n];
    }
    if (i >= n - 1 && bad === 0) ma[i] = sum / n;
  }
  return { volume: points(rows, vol, null), ma: points(rows, ma, null) };
}

// src/indicators/order-blocks.ts
var ATR_BARS = 14;
function orderBlocks(rows, options = {}) {
  const n = rows.length;
  const swing = period(options.swing, 5, 500);
  const count = period(options.count, 3, 500);
  const strength = Math.max(0, finiteOr(options.strength, 1));
  const open = rawCol(rows, (r) => r.open), high = rawCol(rows, (r) => r.high);
  const low = rawCol(rows, (r) => r.low), close = rawCol(rows, (r) => r.close);
  const pivots = scanPivots(high, low, swing, swing);
  const bull = nanArray(n), bear = nanArray(n);
  const blocks = [];
  const standing = { bull: [], bear: [] };
  let swingHigh = -1, swingLow = -1;
  let atr2 = NaN, seen = 0, prevClose = NaN;
  const good = (i) => Number.isFinite(open[i]) && Number.isFinite(high[i]) && Number.isFinite(low[i]) && Number.isFinite(close[i]);
  function find(up, from, at) {
    let far = -1;
    for (let i = from + 1; i <= at; i++) if (good(i) && (far < 0 || (up ? low[i] <= low[far] : high[i] >= high[far]))) far = i;
    if (far < 0) return;
    let origin = far;
    for (let i = far; i > from; i--) if (good(i) && (up ? close[i] < open[i] : close[i] > open[i])) {
      origin = i;
      break;
    }
    let top = options.body ? Math.max(open[origin], close[origin]) : high[origin];
    let bottom = options.body ? Math.min(open[origin], close[origin]) : low[origin];
    if (!options.body) {
      if (up) bottom = Math.min(bottom, low[far]);
      else top = Math.max(top, high[far]);
    }
    if (up ? close[at] <= top : close[at] >= bottom) return;
    if (!(top > bottom) || Math.abs(close[at] - (up ? bottom : top)) < strength * atr2) return;
    const side = up ? "bull" : "bear";
    if (standing[side].some((b) => b.index === origin)) return;
    const block = { side, top, bottom, index: origin, time: rows[origin].time, confirmed: at, state: "fresh", end: null };
    blocks.push(block);
    standing[side].push(block);
  }
  for (let i = 0; i < n; i++) {
    const known = i - swing;
    if (known >= 0) {
      if (Number.isFinite(pivots.high[known])) swingHigh = known;
      if (Number.isFinite(pivots.low[known])) swingLow = known;
    }
    if (!good(i)) continue;
    const range = Number.isFinite(prevClose) ? Math.max(high[i], prevClose) - Math.min(low[i], prevClose) : high[i] - low[i];
    seen++;
    atr2 = seen === 1 ? range : atr2 + (range - atr2) / Math.min(seen, ATR_BARS);
    prevClose = close[i];
    for (const side of ["bull", "bear"]) {
      const up = side === "bull";
      standing[side] = standing[side].filter((b) => {
        const beyond = up ? (options.wickBreak ? low[i] : close[i]) < b.bottom : (options.wickBreak ? high[i] : close[i]) > b.top;
        if (beyond) {
          b.state = "broken";
          b.end = i;
          return false;
        }
        if (up ? low[i] <= b.top : high[i] >= b.bottom) b.state = "tested";
        return true;
      });
    }
    if (swingHigh >= 0 && close[i] > high[swingHigh]) {
      find(true, swingHigh, i);
      swingHigh = -1;
    }
    if (swingLow >= 0 && close[i] < low[swingLow]) {
      find(false, swingLow, i);
      swingLow = -1;
    }
    for (const b of standing.bull.slice(-count)) if (!(bull[i] >= b.top)) bull[i] = b.top;
    for (const b of standing.bear.slice(-count)) if (!(bear[i] <= b.bottom)) bear[i] = b.bottom;
  }
  return { bull: points(rows, bull, null), bear: points(rows, bear, null), blocks };
}
function visibleOrderBlocks(blocks, count = 3, broken = false) {
  const kept = /* @__PURE__ */ new Set();
  for (const side of ["bull", "bear"]) {
    const mine = blocks.filter((b) => b.side === side);
    for (const b of mine.filter((x) => x.end === null).slice(-count)) kept.add(b);
    if (broken) for (const b of mine.filter((x) => x.end !== null).slice(-count)) kept.add(b);
  }
  return blocks.filter((b) => kept.has(b));
}

// src/indicators/catalog-kit.ts
var SOURCES = ["close", "open", "high", "low", "hl2", "hlc3", "ohlc4"];
var ZONES = ["UTC", "America/New_York", "America/Chicago", "Europe/London", "Europe/Berlin", "Asia/Kolkata", "Asia/Singapore", "Asia/Hong_Kong", "Asia/Tokyo", "Australia/Sydney"];
var num = (x) => typeof x === "number" ? x : typeof x === "string" && x.trim() !== "" ? Number(x) : NaN;
function resolveInput(input, raw2) {
  switch (input.type) {
    case "bool":
      return typeof raw2 === "boolean" ? raw2 : raw2 === "true" ? true : raw2 === "false" ? false : input.default;
    case "select":
    case "source":
      return typeof raw2 === "string" && (input.options ?? []).includes(raw2) ? raw2 : input.default;
    default: {
      let v = num(raw2);
      if (!Number.isFinite(v)) v = input.default;
      if (input.type === "int") v = Math.floor(v);
      if (input.min !== void 0 && v < input.min) v = input.min;
      if (input.max !== void 0 && v > input.max) v = input.max;
      return v;
    }
  }
}
function resolveParams(spec, params) {
  const out = {};
  for (const input of spec.inputs) out[input.key] = resolveInput(input, params ? params[input.key] : void 0);
  return out;
}
var fmt = (n) => String(Math.round(n * 1e6) / 1e6);
function legendLabel(spec, params) {
  const v = resolveParams(spec, params);
  const parts = [spec.shortName];
  for (const input of spec.inputs) {
    const x = v[input.key];
    if (input.type === "int" || input.type === "float") parts.push(fmt(x));
    else if (input.type === "select") parts.push(String(x));
    else if (input.type === "source" && x !== input.default) parts.push(String(x));
  }
  return parts.join(" ");
}
var blank = (rows) => rows.map((r) => ({ time: r ? r.time : void 0 }));
function define(d) {
  const { run, boxes, ...rest } = d;
  const spec = {
    ...rest,
    compute(rows, params) {
      const list = Array.isArray(rows) ? rows : [];
      let got = {};
      try {
        got = run(list, resolveParams(spec, params)) ?? {};
      } catch {
        got = {};
      }
      const out = {};
      for (const o of spec.outputs) {
        const a = got[o.key];
        out[o.key] = Array.isArray(a) && a.length === list.length ? a : blank(list);
      }
      return out;
    }
  };
  if (boxes) {
    spec.zones = (rows, params) => {
      try {
        return boxes(Array.isArray(rows) ? rows : [], resolveParams(spec, params));
      } catch {
        return [];
      }
    };
  }
  return spec;
}
var int = (key, label, def, min = 1, max = 500, step = 1) => ({ key, label, type: "int", default: def, min, max, step });
var flt = (key, label, def, min, max, step = 0.1) => ({ key, label, type: "float", default: def, min, max, step });
var period2 = (def, label = "Period", key = "period", max = 500) => int(key, label, def, 1, max);
var source = (def = "close") => ({ key: "source", label: "Source", type: "source", default: def, options: SOURCES });
var select = (key, label, def, options) => ({ key, label, type: "select", default: def, options });
var bool = (key, label, def) => ({ key, label, type: "bool", default: def });
var line = (key, label, tone = "line") => ({ key, label, kind: "line", tone });
var hist = (key, label, tone = "line") => ({ key, label, kind: "histogram", tone });
var upper = (key, label) => ({ key, label, kind: "band-upper", tone: "muted" });
var lower = (key, label) => ({ key, label, kind: "band-lower", tone: "muted" });
var dots = (key, label, tone = "line") => ({ key, label, kind: "markers", tone });
var zone = (key, label, tone) => ({ key, label, kind: "zone", tone });

// src/indicators/catalog-trend.ts
var average = (id, name, shortName, def, f) => define({
  id,
  name,
  shortName,
  category: "trend",
  overlay: true,
  inputs: [period2(def), source()],
  outputs: [line("value", shortName)],
  run: (rows, v) => ({ value: f(rows, v.period, { source: v.source }) })
});
var TREND = [
  average("sma", "Simple Moving Average", "SMA", 20, sma),
  average("ema", "Exponential Moving Average", "EMA", 20, ema),
  average("wma", "Weighted Moving Average", "WMA", 20, wma),
  average("hma", "Hull Moving Average", "HMA", 14, hma),
  average("dema", "Double Exponential Moving Average", "DEMA", 20, dema),
  average("tema", "Triple Exponential Moving Average", "TEMA", 20, tema),
  average("rma", "Wilder Moving Average (SMMA)", "RMA", 7, rma),
  average("vwma", "Volume Weighted Moving Average", "VWMA", 20, vwma),
  define({
    id: "lsma",
    name: "Least Squares Moving Average",
    shortName: "LSMA",
    category: "trend",
    overlay: true,
    inputs: [period2(25), int("offset", "Offset", 0, -100, 100), source()],
    outputs: [line("value", "LSMA")],
    run: (rows, v) => ({ value: lsma(rows, v.period, { offset: v.offset, source: v.source }) })
  }),
  define({
    id: "alma",
    name: "Arnaud Legoux Moving Average",
    shortName: "ALMA",
    category: "trend",
    overlay: true,
    inputs: [int("window", "Window", 9), flt("offset", "Offset", 0.85, 0, 1, 0.05), flt("sigma", "Sigma", 6, 0.5, 50, 0.5), source()],
    outputs: [line("value", "ALMA")],
    run: (rows, v) => ({ value: alma(rows, { window: v.window, offset: v.offset, sigma: v.sigma, source: v.source }) })
  }),
  define({
    id: "kama",
    name: "Kaufman Adaptive Moving Average",
    shortName: "KAMA",
    category: "trend",
    overlay: true,
    inputs: [int("er", "Efficiency period", 10), int("fast", "Fast", 2, 1, 100), int("slow", "Slow", 30, 2, 200), source()],
    outputs: [line("value", "KAMA")],
    run: (rows, v) => ({ value: kama(rows, { er: v.er, fast: v.fast, slow: v.slow, source: v.source }) })
  }),
  define({
    id: "mcginley",
    name: "McGinley Dynamic",
    shortName: "MD",
    category: "trend",
    overlay: true,
    inputs: [period2(14), flt("k", "Factor", 0.6, 0.05, 5, 0.05), source()],
    outputs: [line("value", "McGinley")],
    run: (rows, v) => ({ value: mcginley(rows, { period: v.period, k: v.k, source: v.source }) })
  }),
  define({
    id: "envelope",
    name: "Moving Average Envelope",
    shortName: "Env",
    category: "trend",
    overlay: true,
    inputs: [period2(20), flt("percent", "Percent", 10, 0.1, 50, 0.1), select("type", "Average", "sma", MA_TYPES), source()],
    outputs: [upper("upper", "Upper"), line("middle", "Middle", "muted"), lower("lower", "Lower")],
    run: (rows, v) => envelope(rows, { period: v.period, percent: v.percent, type: v.type, source: v.source })
  }),
  define({
    id: "linreg-channel",
    name: "Linear Regression Channel",
    shortName: "LRC",
    category: "trend",
    overlay: true,
    inputs: [int("period", "Period", 100, 2, 1e3), flt("deviations", "Deviations", 2, 0.1, 10, 0.1), source()],
    outputs: [upper("upper", "Upper"), line("middle", "Middle", "muted"), lower("lower", "Lower")],
    run: (rows, v) => linRegChannel(rows, { period: v.period, deviations: v.deviations, source: v.source })
  }),
  define({
    id: "ichimoku",
    name: "Ichimoku Cloud",
    shortName: "Ichimoku",
    category: "trend",
    overlay: true,
    inputs: [int("tenkan", "Conversion", 9), int("kijun", "Base", 26), int("senkouB", "Span B", 52)],
    outputs: [
      line("tenkan", "Conversion"),
      line("kijun", "Base", 1),
      line("chikou", "Lagging", "muted"),
      { key: "senkouA", label: "Span A", kind: "band-upper", tone: "up" },
      { key: "senkouB", label: "Span B", kind: "band-lower", tone: "down" }
    ],
    run: (rows, v) => ichimoku(rows, { tenkan: v.tenkan, kijun: v.kijun, senkouB: v.senkouB })
  }),
  define({
    id: "parabolic-sar",
    name: "Parabolic SAR",
    shortName: "SAR",
    category: "trend",
    overlay: true,
    inputs: [flt("step", "Step", 0.02, 1e-3, 0.5, 1e-3), flt("max", "Maximum", 0.2, 0.05, 1, 0.01)],
    outputs: [dots("up", "Long", "up"), dots("down", "Short", "down")],
    run: (rows, v) => {
      const s = parabolicSar(rows, { step: v.step, max: v.max });
      return { up: s.up, down: s.down };
    }
  }),
  define({
    id: "supertrend",
    name: "Supertrend",
    shortName: "Supertrend",
    category: "trend",
    overlay: true,
    inputs: [period2(10), flt("multiplier", "Multiplier", 3, 0.1, 20, 0.1)],
    outputs: [line("up", "Up trend", "up"), line("down", "Down trend", "down")],
    run: (rows, v) => {
      const s = supertrend(rows, { period: v.period, multiplier: v.multiplier });
      return { up: s.up, down: s.down };
    }
  }),
  define({
    id: "vwap",
    name: "Volume Weighted Average Price",
    shortName: "VWAP",
    category: "trend",
    overlay: true,
    inputs: [select("reset", "Restart", "day", ["day", "none"]), select("zone", "Day in zone", "UTC", ZONES), source("hlc3")],
    outputs: [line("value", "VWAP")],
    run: (rows, v) => ({ value: vwap(rows, { reset: v.reset, zone: v.zone, source: v.source }) })
  }),
  define({
    id: "vwap-bands",
    name: "VWAP with Bands",
    shortName: "VWAP Bands",
    category: "trend",
    overlay: true,
    inputs: [select("anchor", "Restart", "day", ["day", "week", "month", "year", "none"]), select("zone", "Day in zone", "UTC", ZONES), flt("width", "Band width", 1, 0.1, 5, 0.1), source("hlc3")],
    outputs: [line("vwap", "VWAP"), upper("upper1", "Upper 1"), lower("lower1", "Lower 1"), upper("upper2", "Upper 2"), lower("lower2", "Lower 2")],
    run: (rows, v) => vwapBands(rows, { anchor: v.anchor, zone: v.zone, source: v.source, multipliers: [v.width, 2 * v.width, 3 * v.width] })
  }),
  define({
    id: "anchored-vwap",
    name: "Anchored VWAP",
    shortName: "AVWAP",
    category: "trend",
    overlay: true,
    inputs: [int("anchorBars", "Anchor (bars back)", 100, 0, 1e5), flt("width", "Band width", 1, 0.1, 5, 0.1), source("hlc3")],
    outputs: [line("vwap", "AVWAP"), upper("upper1", "Upper 1"), lower("lower1", "Lower 1"), upper("upper2", "Upper 2"), lower("lower2", "Lower 2")],
    run: (rows, v) => anchoredVwap(rows, { from: rows.length ? rows[Math.max(0, rows.length - 1 - v.anchorBars)].time : void 0, source: v.source, multipliers: [v.width, 2 * v.width, 3 * v.width] })
  })
];

// src/indicators/catalog-momentum.ts
var MOMENTUM = [
  define({
    id: "rsi",
    name: "Relative Strength Index",
    shortName: "RSI",
    category: "momentum",
    overlay: false,
    inputs: [period2(14), source()],
    outputs: [line("value", "RSI")],
    guides: [30, 70],
    run: (rows, v) => ({ value: rsi(rows, v.period, { source: v.source }) })
  }),
  define({
    id: "macd",
    name: "MACD",
    shortName: "MACD",
    category: "momentum",
    overlay: false,
    inputs: [int("fast", "Fast", 12), int("slow", "Slow", 26), int("signal", "Signal", 9), source()],
    outputs: [hist("histogram", "Histogram"), line("macd", "MACD"), line("signal", "Signal", 1)],
    guides: [0],
    run: (rows, v) => macd(rows, { fast: v.fast, slow: v.slow, signal: v.signal, source: v.source })
  }),
  define({
    id: "stochastic",
    name: "Stochastic Oscillator",
    shortName: "Stoch",
    category: "momentum",
    overlay: false,
    inputs: [int("kPeriod", "%K period", 14), int("dPeriod", "%D period", 3)],
    outputs: [line("k", "%K"), line("d", "%D", 1)],
    guides: [20, 80],
    run: (rows, v) => stochastic(rows, { kPeriod: v.kPeriod, dPeriod: v.dPeriod })
  }),
  define({
    id: "stoch-rsi",
    name: "Stochastic RSI",
    shortName: "StochRSI",
    category: "momentum",
    overlay: false,
    inputs: [int("rsiPeriod", "RSI period", 14), int("stochPeriod", "Stochastic period", 14), int("kSmooth", "%K smoothing", 3), int("dSmooth", "%D smoothing", 3), source()],
    outputs: [line("k", "%K"), line("d", "%D", 1)],
    guides: [20, 80],
    run: (rows, v) => stochRsi(rows, { rsiPeriod: v.rsiPeriod, stochPeriod: v.stochPeriod, kSmooth: v.kSmooth, dSmooth: v.dSmooth, source: v.source })
  }),
  define({
    id: "kdj",
    name: "KDJ",
    shortName: "KDJ",
    category: "momentum",
    overlay: false,
    inputs: [int("period", "Period", 14), int("kSmooth", "K smoothing", 3), int("dSmooth", "D smoothing", 3)],
    outputs: [line("k", "K"), line("d", "D", 1), line("j", "J", 2)],
    guides: [20, 80],
    run: (rows, v) => kdj(rows, { period: v.period, kSmooth: v.kSmooth, dSmooth: v.dSmooth })
  }),
  define({
    id: "cci",
    name: "Commodity Channel Index",
    shortName: "CCI",
    category: "momentum",
    overlay: false,
    inputs: [period2(14)],
    outputs: [line("value", "CCI")],
    guides: [-100, 100],
    run: (rows, v) => ({ value: cci(rows, v.period) })
  }),
  define({
    id: "williams-r",
    name: "Williams %R",
    shortName: "%R",
    category: "momentum",
    overlay: false,
    inputs: [period2(14)],
    outputs: [line("value", "%R")],
    guides: [-80, -20],
    run: (rows, v) => ({ value: williamsR(rows, v.period) })
  }),
  define({
    id: "roc",
    name: "Rate of Change",
    shortName: "ROC",
    category: "momentum",
    overlay: false,
    inputs: [period2(14), source()],
    outputs: [line("value", "ROC")],
    guides: [0],
    run: (rows, v) => ({ value: roc(rows, v.period, { source: v.source }) })
  }),
  define({
    id: "momentum",
    name: "Momentum",
    shortName: "Mom",
    category: "momentum",
    overlay: false,
    inputs: [period2(10), source()],
    outputs: [line("value", "Momentum")],
    guides: [0],
    run: (rows, v) => ({ value: momentum(rows, v.period, { source: v.source }) })
  }),
  define({
    id: "cmo",
    name: "Chande Momentum Oscillator",
    shortName: "CMO",
    category: "momentum",
    overlay: false,
    inputs: [period2(14), source()],
    outputs: [line("value", "CMO")],
    guides: [-50, 50],
    run: (rows, v) => ({ value: cmo(rows, v.period, { source: v.source }) })
  }),
  define({
    id: "tsi",
    name: "True Strength Index",
    shortName: "TSI",
    category: "momentum",
    overlay: false,
    inputs: [int("long", "Long", 25), int("short", "Short", 13), int("signal", "Signal", 13), source()],
    outputs: [line("tsi", "TSI"), line("signal", "Signal", 1)],
    guides: [0],
    run: (rows, v) => tsi(rows, { long: v.long, short: v.short, signal: v.signal, source: v.source })
  }),
  define({
    id: "trix",
    name: "TRIX",
    shortName: "TRIX",
    category: "momentum",
    overlay: false,
    inputs: [period2(18), source()],
    outputs: [line("value", "TRIX")],
    guides: [0],
    run: (rows, v) => ({ value: trix(rows, v.period, { source: v.source }) })
  }),
  define({
    id: "ppo",
    name: "Percentage Price Oscillator",
    shortName: "PPO",
    category: "momentum",
    overlay: false,
    inputs: [int("fast", "Fast", 12), int("slow", "Slow", 26), int("signal", "Signal", 9), source()],
    outputs: [hist("histogram", "Histogram"), line("ppo", "PPO"), line("signal", "Signal", 1)],
    guides: [0],
    run: (rows, v) => ppo(rows, { fast: v.fast, slow: v.slow, signal: v.signal, source: v.source })
  }),
  define({
    id: "dpo",
    name: "Detrended Price Oscillator",
    shortName: "DPO",
    category: "momentum",
    overlay: false,
    inputs: [period2(20), source()],
    outputs: [line("value", "DPO")],
    guides: [0],
    run: (rows, v) => ({ value: dpo(rows, v.period, { source: v.source }) })
  }),
  define({
    id: "awesome-oscillator",
    name: "Awesome Oscillator",
    shortName: "AO",
    category: "momentum",
    overlay: false,
    inputs: [int("fast", "Fast", 5), int("slow", "Slow", 34)],
    outputs: [hist("value", "AO")],
    guides: [0],
    run: (rows, v) => ({ value: awesomeOscillator(rows, { fast: v.fast, slow: v.slow }) })
  }),
  define({
    id: "kst",
    name: "Know Sure Thing",
    shortName: "KST",
    category: "momentum",
    overlay: false,
    inputs: [source()],
    outputs: [line("kst", "KST"), line("signal", "Signal", 1)],
    guides: [0],
    run: (rows, v) => kst(rows, { source: v.source })
  }),
  define({
    id: "coppock",
    name: "Coppock Curve",
    shortName: "Coppock",
    category: "momentum",
    overlay: false,
    inputs: [int("rocLong", "Long ROC", 14), int("rocShort", "Short ROC", 11), int("wma", "WMA", 10), source()],
    outputs: [line("value", "Coppock")],
    guides: [0],
    run: (rows, v) => ({ value: coppock(rows, { rocLong: v.rocLong, rocShort: v.rocShort, wma: v.wma, source: v.source }) })
  }),
  define({
    id: "connors-rsi",
    name: "Connors RSI",
    shortName: "CRSI",
    category: "momentum",
    overlay: false,
    inputs: [int("rsiPeriod", "RSI period", 3), int("streakPeriod", "Streak period", 2), int("rankPeriod", "Rank period", 100), source()],
    outputs: [line("value", "CRSI")],
    guides: [10, 90],
    run: (rows, v) => ({ value: connorsRsi(rows, { rsiPeriod: v.rsiPeriod, streakPeriod: v.streakPeriod, rankPeriod: v.rankPeriod, source: v.source }) })
  }),
  define({
    id: "fisher",
    name: "Fisher Transform",
    shortName: "Fisher",
    category: "momentum",
    overlay: false,
    inputs: [period2(9)],
    outputs: [line("fisher", "Fisher"), line("trigger", "Trigger", 1)],
    guides: [0],
    run: (rows, v) => fisher(rows, v.period)
  }),
  define({
    id: "ultimate-oscillator",
    name: "Ultimate Oscillator",
    shortName: "UO",
    category: "momentum",
    overlay: false,
    inputs: [int("p1", "Short", 7), int("p2", "Middle", 14), int("p3", "Long", 28)],
    outputs: [line("value", "UO")],
    guides: [30, 70],
    run: (rows, v) => ({ value: ultimateOscillator(rows, { p1: v.p1, p2: v.p2, p3: v.p3 }) })
  }),
  define({
    id: "rvi",
    name: "Relative Vigor Index",
    shortName: "RVI",
    category: "momentum",
    overlay: false,
    inputs: [period2(10)],
    outputs: [line("rvi", "RVI"), line("signal", "Signal", 1)],
    guides: [0],
    run: (rows, v) => rvi(rows, v.period)
  }),
  define({
    id: "smi",
    name: "Stochastic Momentum Index",
    shortName: "SMI",
    category: "momentum",
    overlay: false,
    inputs: [int("kPeriod", "%K period", 10), int("dPeriod", "%D period", 3), int("emaPeriod", "Signal", 3)],
    outputs: [line("smi", "SMI"), line("signal", "Signal", 1)],
    guides: [-40, 40],
    run: (rows, v) => smi(rows, { kPeriod: v.kPeriod, dPeriod: v.dPeriod, emaPeriod: v.emaPeriod })
  }),
  define({
    id: "elder-ray",
    name: "Elder Ray",
    shortName: "Elder",
    category: "momentum",
    overlay: false,
    inputs: [period2(13)],
    outputs: [hist("bull", "Bull power", "up"), hist("bear", "Bear power", "down")],
    guides: [0],
    run: (rows, v) => elderRay(rows, v.period)
  }),
  define({
    id: "aroon",
    name: "Aroon",
    shortName: "Aroon",
    category: "momentum",
    overlay: false,
    inputs: [period2(25)],
    outputs: [line("up", "Up", "up"), line("down", "Down", "down")],
    guides: [30, 70],
    run: (rows, v) => aroon(rows, v.period)
  }),
  define({
    id: "aroon-oscillator",
    name: "Aroon Oscillator",
    shortName: "Aroon Osc",
    category: "momentum",
    overlay: false,
    inputs: [period2(14)],
    outputs: [line("value", "Aroon Osc")],
    guides: [0],
    run: (rows, v) => ({ value: aroonOscillator(rows, v.period) })
  }),
  define({
    id: "vortex",
    name: "Vortex Indicator",
    shortName: "VI",
    category: "momentum",
    overlay: false,
    inputs: [period2(14)],
    outputs: [line("plus", "VI+", "up"), line("minus", "VI-", "down")],
    guides: [1],
    run: (rows, v) => vortex(rows, v.period)
  }),
  define({
    id: "adx",
    name: "Average Directional Index",
    shortName: "ADX",
    category: "momentum",
    overlay: false,
    inputs: [period2(14)],
    outputs: [line("adx", "ADX"), line("plusDI", "+DI", "up"), line("minusDI", "-DI", "down")],
    guides: [25],
    run: (rows, v) => adx(rows, v.period)
  }),
  define({
    id: "elliott-wave-oscillator",
    name: "Elliott Wave Oscillator",
    shortName: "EWO",
    category: "momentum",
    overlay: false,
    inputs: [int("fast", "Fast", 5), int("slow", "Slow", 34), source()],
    outputs: [hist("value", "EWO")],
    guides: [0],
    run: (rows, v) => ({ value: elliottWaveOscillator(rows, { fast: v.fast, slow: v.slow, source: v.source }) })
  }),
  define({
    id: "balance-of-power",
    name: "Balance of Power",
    shortName: "BoP",
    category: "momentum",
    overlay: false,
    inputs: [int("smooth", "Smoothing", 14)],
    outputs: [line("value", "BoP")],
    guides: [0],
    run: (rows, v) => ({ value: balanceOfPower(rows, v.smooth) })
  }),
  define({
    id: "squeeze",
    name: "Squeeze Momentum",
    shortName: "Squeeze",
    category: "momentum",
    overlay: false,
    inputs: [int("bbPeriod", "Bollinger period", 20), flt("bbMult", "Bollinger deviations", 2, 0.1, 10), int("kcPeriod", "Keltner period", 20), flt("kcMult", "Keltner multiplier", 1.5, 0.1, 10)],
    outputs: [hist("momentum", "Momentum"), dots("on", "Squeeze on", "down"), dots("off", "Squeeze off", "up")],
    guides: [0],
    run: (rows, v) => squeeze(rows, { bbPeriod: v.bbPeriod, bbMult: v.bbMult, kcPeriod: v.kcPeriod, kcMult: v.kcMult })
  })
];

// src/indicators/catalog-volatility.ts
var VOLATILITY = [
  define({
    id: "bollinger",
    name: "Bollinger Bands",
    shortName: "BB",
    category: "volatility",
    overlay: true,
    inputs: [period2(20), flt("mult", "Deviations", 2, 0.1, 10, 0.1), source()],
    outputs: [upper("upper", "Upper"), line("basis", "Basis", "muted"), lower("lower", "Lower")],
    run: (rows, v) => bollinger(rows, { period: v.period, mult: v.mult, source: v.source })
  }),
  define({
    id: "keltner",
    name: "Keltner Channels",
    shortName: "KC",
    category: "volatility",
    overlay: true,
    inputs: [period2(20), flt("mult", "Multiplier", 2, 0.1, 20, 0.1), int("atrPeriod", "ATR period", 10)],
    outputs: [upper("upper", "Upper"), line("middle", "Middle", "muted"), lower("lower", "Lower")],
    run: (rows, v) => keltner(rows, { period: v.period, mult: v.mult, atrPeriod: v.atrPeriod })
  }),
  define({
    id: "donchian",
    name: "Donchian Channels",
    shortName: "DC",
    category: "volatility",
    overlay: true,
    inputs: [period2(20)],
    outputs: [upper("upper", "Upper"), line("middle", "Middle", "muted"), lower("lower", "Lower")],
    run: (rows, v) => donchian(rows, v.period)
  }),
  define({
    id: "atr",
    name: "Average True Range",
    shortName: "ATR",
    category: "volatility",
    overlay: false,
    inputs: [period2(14)],
    outputs: [line("value", "ATR")],
    run: (rows, v) => ({ value: atr(rows, v.period) })
  }),
  define({
    id: "bollinger-bandwidth",
    name: "Bollinger Band Width",
    shortName: "BBW",
    category: "volatility",
    overlay: false,
    inputs: [period2(20), flt("mult", "Deviations", 2, 0.1, 10, 0.1), source()],
    outputs: [line("value", "BBW")],
    run: (rows, v) => ({ value: bollingerBandwidth(rows, { period: v.period, mult: v.mult, source: v.source }) })
  }),
  define({
    id: "percent-b",
    name: "Bollinger %B",
    shortName: "%B",
    category: "volatility",
    overlay: false,
    inputs: [period2(20), flt("mult", "Deviations", 2, 0.1, 10, 0.1), source()],
    outputs: [line("value", "%B")],
    guides: [0, 1],
    run: (rows, v) => ({ value: percentB(rows, { period: v.period, mult: v.mult, source: v.source }) })
  }),
  define({
    id: "standard-deviation",
    name: "Standard Deviation",
    shortName: "StdDev",
    category: "volatility",
    overlay: false,
    inputs: [period2(20), source()],
    outputs: [line("value", "StdDev")],
    run: (rows, v) => ({ value: standardDeviation(rows, v.period, { source: v.source }) })
  }),
  define({
    id: "choppiness",
    name: "Choppiness Index",
    shortName: "CHOP",
    category: "volatility",
    overlay: false,
    inputs: [period2(14)],
    outputs: [line("value", "CHOP")],
    guides: [38.2, 61.8],
    run: (rows, v) => ({ value: choppiness(rows, v.period) })
  }),
  define({
    id: "mass-index",
    name: "Mass Index",
    shortName: "MI",
    category: "volatility",
    overlay: false,
    inputs: [int("emaPeriod", "EMA period", 9), int("sumPeriod", "Sum period", 25)],
    outputs: [line("value", "Mass Index")],
    guides: [26.5, 27],
    run: (rows, v) => ({ value: massIndex(rows, { emaPeriod: v.emaPeriod, sumPeriod: v.sumPeriod }) })
  }),
  define({
    id: "historical-volatility",
    name: "Historical Volatility",
    shortName: "HV",
    category: "volatility",
    overlay: false,
    inputs: [period2(10), int("annualisation", "Periods per year", 252, 1, 366), source()],
    outputs: [line("value", "HV")],
    run: (rows, v) => ({ value: historicalVolatility(rows, { period: v.period, annualisation: v.annualisation, source: v.source }) })
  }),
  define({
    id: "ulcer-index",
    name: "Ulcer Index",
    shortName: "UI",
    category: "volatility",
    overlay: false,
    inputs: [period2(14), source()],
    outputs: [line("value", "Ulcer")],
    run: (rows, v) => ({ value: ulcerIndex(rows, v.period, { source: v.source }) })
  }),
  define({
    id: "adr",
    name: "Average Daily Range",
    shortName: "ADR",
    category: "volatility",
    overlay: false,
    inputs: [period2(14)],
    outputs: [line("value", "ADR")],
    run: (rows, v) => ({ value: adr(rows, v.period) })
  }),
  define({
    id: "adr-percent",
    name: "Average Daily Range %",
    shortName: "ADR%",
    category: "volatility",
    overlay: false,
    inputs: [period2(14)],
    outputs: [line("value", "ADR %")],
    run: (rows, v) => ({ value: adrPercent(rows, v.period) })
  })
];

// src/indicators/catalog-volume.ts
var VOLUME = [
  define({
    id: "obv",
    name: "On Balance Volume",
    shortName: "OBV",
    category: "volume",
    overlay: false,
    inputs: [],
    outputs: [line("value", "OBV")],
    run: (rows) => ({ value: obv(rows) })
  }),
  define({
    id: "mfi",
    name: "Money Flow Index",
    shortName: "MFI",
    category: "volume",
    overlay: false,
    inputs: [period2(14)],
    outputs: [line("value", "MFI")],
    guides: [20, 80],
    run: (rows, v) => ({ value: mfi(rows, v.period) })
  }),
  define({
    id: "cmf",
    name: "Chaikin Money Flow",
    shortName: "CMF",
    category: "volume",
    overlay: false,
    inputs: [period2(20)],
    outputs: [line("value", "CMF")],
    guides: [0],
    run: (rows, v) => ({ value: cmf(rows, v.period) })
  }),
  define({
    id: "ad-line",
    name: "Accumulation / Distribution",
    shortName: "A/D",
    category: "volume",
    overlay: false,
    inputs: [],
    outputs: [line("value", "A/D")],
    run: (rows) => ({ value: adLine(rows) })
  }),
  define({
    id: "chaikin-oscillator",
    name: "Chaikin Oscillator",
    shortName: "ChaikinOsc",
    category: "volume",
    overlay: false,
    inputs: [int("fast", "Fast", 3), int("slow", "Slow", 10)],
    outputs: [line("value", "Chaikin Osc")],
    guides: [0],
    run: (rows, v) => ({ value: chaikinOscillator(rows, { fast: v.fast, slow: v.slow }) })
  }),
  define({
    id: "force-index",
    name: "Force Index",
    shortName: "FI",
    category: "volume",
    overlay: false,
    inputs: [period2(13)],
    outputs: [line("value", "Force Index")],
    guides: [0],
    run: (rows, v) => ({ value: forceIndex(rows, v.period) })
  }),
  define({
    id: "ease-of-movement",
    name: "Ease of Movement",
    shortName: "EOM",
    category: "volume",
    overlay: false,
    inputs: [period2(14)],
    outputs: [line("value", "EOM")],
    guides: [0],
    run: (rows, v) => ({ value: easeOfMovement(rows, v.period) })
  }),
  define({
    id: "volume-roc",
    name: "Volume Rate of Change",
    shortName: "VROC",
    category: "volume",
    overlay: false,
    inputs: [period2(14)],
    outputs: [line("value", "VROC")],
    guides: [0],
    run: (rows, v) => ({ value: volumeRoc(rows, v.period) })
  }),
  define({
    id: "klinger",
    name: "Klinger Volume Oscillator",
    shortName: "KVO",
    category: "volume",
    overlay: false,
    inputs: [int("fast", "Fast", 34), int("slow", "Slow", 55), int("signal", "Signal", 13)],
    outputs: [line("kvo", "KVO"), line("signal", "Signal", 1)],
    guides: [0],
    run: (rows, v) => klinger(rows, { fast: v.fast, slow: v.slow, signal: v.signal })
  }),
  define({
    id: "relative-volume",
    name: "Relative Volume",
    shortName: "RVOL",
    category: "volume",
    overlay: false,
    inputs: [period2(10), select("mode", "Mode", "cumulative", ["cumulative", "regular"]), select("zone", "Day in zone", "UTC", ZONES)],
    outputs: [line("value", "RVOL")],
    guides: [1],
    run: (rows, v) => ({ value: relativeVolume(rows, { period: v.period, mode: v.mode, zone: v.zone }) })
  }),
  define({
    id: "pvt",
    name: "Price Volume Trend",
    shortName: "PVT",
    category: "volume",
    overlay: false,
    inputs: [],
    outputs: [line("value", "PVT")],
    run: (rows) => ({ value: priceVolumeTrend(rows) })
  }),
  define({
    id: "nvi",
    name: "Negative Volume Index",
    shortName: "NVI",
    category: "volume",
    overlay: false,
    inputs: [flt("start", "Start value", 1e3, 1, 1e6, 1)],
    outputs: [line("value", "NVI")],
    run: (rows, v) => ({ value: negativeVolumeIndex(rows, v.start) })
  }),
  define({
    id: "pvi",
    name: "Positive Volume Index",
    shortName: "PVI",
    category: "volume",
    overlay: false,
    inputs: [flt("start", "Start value", 1e3, 1, 1e6, 1)],
    outputs: [line("value", "PVI")],
    run: (rows, v) => ({ value: positiveVolumeIndex(rows, v.start) })
  }),
  define({
    id: "net-volume",
    name: "Net Volume",
    shortName: "Net Vol",
    category: "volume",
    overlay: false,
    inputs: [],
    outputs: [hist("value", "Net volume")],
    guides: [0],
    run: (rows) => ({ value: netVolume(rows) })
  }),
  define({
    id: "volume-ma",
    name: "Volume with Moving Average",
    shortName: "Vol MA",
    category: "volume",
    overlay: false,
    inputs: [period2(20)],
    outputs: [hist("volume", "Volume", "muted"), line("ma", "Average")],
    run: (rows, v) => volumeMa(rows, v.period)
  })
];

// src/indicators/catalog-other.ts
var PERIODS = ["auto", "day", "week", "month", "year"];
var levelInputs = () => [select("period", "Previous period", "auto", PERIODS), select("zone", "Day in zone", "UTC", ZONES)];
var OTHER = [
  define({
    id: "pivot-points",
    name: "Pivot Points",
    shortName: "Pivots",
    category: "other",
    overlay: true,
    inputs: [select("kind", "Kind", "classic", PIVOT_KINDS), ...levelInputs()],
    outputs: [
      line("pp", "Pivot"),
      line("r1", "R1", "down"),
      line("r2", "R2", "down"),
      line("r3", "R3", "down"),
      line("r4", "R4", "down"),
      line("s1", "S1", "up"),
      line("s2", "S2", "up"),
      line("s3", "S3", "up"),
      line("s4", "S4", "up")
    ],
    run: (rows, v) => pivotPoints(rows, { kind: v.kind, period: v.period, zone: v.zone })
  }),
  define({
    id: "cpr",
    name: "Central Pivot Range",
    shortName: "CPR",
    category: "other",
    overlay: true,
    inputs: levelInputs(),
    outputs: [line("top", "Top", "up"), line("pivot", "Pivot"), line("bottom", "Bottom", "down")],
    run: (rows, v) => cpr(rows, { period: v.period, zone: v.zone })
  }),
  define({
    id: "previous-high-low",
    name: "Previous Period High / Low",
    shortName: "Prev HL",
    category: "other",
    overlay: true,
    inputs: levelInputs(),
    outputs: [line("high", "High", "up"), line("low", "Low", "down"), line("close", "Close", "muted")],
    run: (rows, v) => previousHighLow(rows, { period: v.period, zone: v.zone })
  }),
  define({
    id: "weeks-high-low",
    name: "52-Week High / Low",
    shortName: "52W",
    category: "other",
    overlay: true,
    inputs: [int("weeks", "Weeks", 52, 1, 260)],
    outputs: [line("high", "High", "up"), line("low", "Low", "down")],
    run: (rows, v) => weeksHighLow(rows, { weeks: v.weeks })
  }),
  define({
    id: "opening-range",
    name: "Opening Range",
    shortName: "ORB",
    category: "other",
    overlay: true,
    inputs: [int("minutes", "Range (minutes)", 15, 1, 375), int("open", "Session open (minutes after midnight)", 555, 0, 1439), select("zone", "Exchange zone", "Asia/Kolkata", ZONES)],
    outputs: [line("high", "Range high", "up"), line("low", "Range low", "down")],
    run: (rows, v) => openingRange(rows, { minutes: v.minutes, open: v.open, zone: v.zone })
  }),
  define({
    id: "pivot-high-low",
    name: "Swing Highs and Lows",
    shortName: "Swings",
    category: "other",
    overlay: true,
    inputs: [int("left", "Bars left", 10, 0, 200), int("right", "Bars right", 10, 0, 200)],
    outputs: [dots("high", "Swing high", "down"), dots("low", "Swing low", "up")],
    run: (rows, v) => pivotHighLow(rows, { left: v.left, right: v.right })
  }),
  define({
    id: "zigzag",
    name: "ZigZag",
    shortName: "ZigZag",
    category: "other",
    overlay: true,
    inputs: [flt("deviation", "Minimum move %", 5, 0.1, 50, 0.1), int("legs", "Bars each side", 10, 1, 500)],
    outputs: [line("value", "ZigZag")],
    run: (rows, v) => ({ value: zigzag(rows, { deviation: v.deviation, legs: v.legs }) })
  }),
  define({
    id: "order-blocks",
    name: "Order Blocks",
    shortName: "OB",
    category: "other",
    overlay: true,
    inputs: [
      int("swing", "Swing length", 5, 1, 50),
      flt("strength", "Minimum move (ATR)", 1, 0, 10, 0.25),
      int("count", "Blocks a side", 3, 1, 20),
      bool("body", "Zone from the candle body", false),
      bool("wickBreak", "A wick breaks a block", false),
      bool("broken", "Show broken blocks", false)
    ],
    outputs: [zone("bull", "Bullish block", "up"), zone("bear", "Bearish block", "down")],
    run: (rows, v) => orderBlocks(rows, v),
    boxes: (rows, v) => visibleOrderBlocks(orderBlocks(rows, v).blocks, v.count, v.broken).map((b) => ({
      output: b.side,
      from: b.index,
      to: b.end,
      top: b.top,
      bottom: b.bottom,
      faded: b.state === "broken",
      text: `${b.side === "bull" ? "Bull" : "Bear"} OB${b.state === "fresh" ? "" : ` \xB7 ${b.state}`}`
    }))
  })
];

// src/indicators/catalog.ts
var INDICATORS = [...TREND, ...MOMENTUM, ...VOLATILITY, ...VOLUME, ...OTHER];
var BY_ID = new Map(INDICATORS.map((s) => [s.id, s]));
function getIndicator(id) {
  return BY_ID.get(id);
}

export {
  SmaCore,
  sma,
  EmaCore,
  ema,
  wma,
  safeSeconds,
  dayNumber,
  bucketKey,
  safeZone,
  vwap,
  bollinger,
  donchian,
  supertrend,
  RsiCore,
  rsi,
  MacdCore,
  macd,
  stochastic,
  obv,
  hma,
  dema,
  tema,
  rma,
  smma,
  vwma,
  lsma,
  alma,
  kama,
  mcginley,
  envelope,
  keltner,
  ichimoku,
  ichimokuFuture,
  parabolicSar,
  linRegChannel,
  PIVOT_KINDS,
  pivotPoints,
  cpr,
  previousHighLow,
  weeksHighLow,
  anchoredVwap,
  vwapBands,
  openingRange,
  pivotHighLow,
  zigzag,
  cci,
  williamsR,
  roc,
  momentum,
  stochRsi,
  tsi,
  trix,
  ppo,
  cmo,
  dpo,
  awesomeOscillator,
  kst,
  coppock,
  connorsRsi,
  fisher,
  ultimateOscillator,
  rvi,
  smi,
  elderRay,
  aroon,
  aroonOscillator,
  vortex,
  adx,
  kdj,
  elliottWaveOscillator,
  balanceOfPower,
  squeeze,
  bollingerBandwidth,
  percentB,
  standardDeviation,
  choppiness,
  massIndex,
  historicalVolatility,
  ulcerIndex,
  adr,
  adrPercent,
  mfi,
  cmf,
  adLine,
  chaikinOscillator,
  forceIndex,
  easeOfMovement,
  volumeRoc,
  klinger,
  relativeVolume,
  priceVolumeTrend,
  negativeVolumeIndex,
  positiveVolumeIndex,
  netVolume,
  volumeMa,
  orderBlocks,
  visibleOrderBlocks,
  resolveParams,
  legendLabel,
  INDICATORS,
  getIndicator
};
