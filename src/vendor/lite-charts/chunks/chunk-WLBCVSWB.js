/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */

// src/indicators/shared.ts
var isNum = (v) => typeof v === "number" && Number.isFinite(v);
var n = (v) => typeof v === "number" ? v : NaN;
function pick(r, source = "close") {
  if (r.close === void 0 && r.value !== void 0) return n(r.value);
  switch (source) {
    case "open":
      return n(r.open);
    case "high":
      return n(r.high);
    case "low":
      return n(r.low);
    case "hl2":
      return (n(r.high) + n(r.low)) / 2;
    case "hlc3":
      return (n(r.high) + n(r.low) + n(r.close)) / 3;
    case "ohlc4":
      return (n(r.open) + n(r.high) + n(r.low) + n(r.close)) / 4;
    default:
      return n(r.close);
  }
}
function period(p, fallback, max) {
  const v = p === void 0 ? fallback : p;
  if (!isNum(v)) return 1;
  return Math.min(Math.max(1, Math.floor(v)), Math.max(1, max));
}
function finiteOr(v, fallback) {
  return isNum(v) ? v : fallback;
}
function column(rows, read) {
  const len = rows.length;
  const x = new Array(len);
  let bad = null;
  let last = NaN;
  let first = NaN;
  for (let i = 0; i < len; i++) {
    const r = rows[i];
    const v = r ? read(r) : NaN;
    if (isNum(v)) {
      last = v;
      if (Number.isNaN(first)) first = v;
    } else {
      if (!bad) bad = new Array(len).fill(false);
      bad[i] = true;
    }
    x[i] = last;
  }
  const fill = Number.isNaN(first) ? 0 : first;
  for (let i = 0; i < len && Number.isNaN(x[i]); i++) x[i] = fill;
  return { x, bad };
}
function anyBad(cols, len) {
  let out = null;
  for (const c of cols) {
    if (!c.bad) continue;
    if (!out) out = new Array(len).fill(false);
    for (let i = 0; i < len; i++) if (c.bad[i]) out[i] = true;
  }
  return out;
}
function points(rows, values, bad) {
  const out = new Array(rows.length);
  for (let i = 0; i < rows.length; i++) {
    const v = values[i];
    const time = rows[i] ? rows[i].time : void 0;
    out[i] = bad && bad[i] || !isNum(v) ? { time } : { time, value: v };
  }
  return out;
}
function emptyPoint(time) {
  return { time };
}
function runCore(rows, source, core) {
  const c = column(rows, (r) => pick(r, source));
  const vals = new Array(rows.length);
  for (let i = 0; i < rows.length; i++) vals[i] = core.push(c.x[i]);
  return points(rows, vals, c.bad);
}

// src/indicators/atr.ts
function atrValues(highs, lows, closes, period2) {
  const len = closes.length;
  const out = new Array(len).fill(NaN);
  if (len < period2) return out;
  let atr2 = 0;
  for (let i = 0; i < len; i++) {
    const tr = i === 0 ? highs[0] - lows[0] : Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1]));
    if (i < period2) {
      atr2 += tr;
      if (i === period2 - 1) {
        atr2 /= period2;
        out[i] = atr2;
      }
    } else {
      atr2 = (atr2 * (period2 - 1) + tr) / period2;
      out[i] = atr2;
    }
  }
  return out;
}
function atr(rows, period2) {
  const p = period(period2, 14, rows.length + 1);
  const h = column(rows, (r) => r.high);
  const l = column(rows, (r) => r.low);
  const c = column(rows, (r) => r.close);
  return points(rows, atrValues(h.x, l.x, c.x, p), anyBad([h, l, c], rows.length));
}

// src/indicators/heikin-ashi.ts
function heikinAshi(rows) {
  const out = new Array(rows.length);
  let pOpen = NaN, pClose = NaN;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const { open, high, low, close } = r;
    if (!isNum(open) || !isNum(high) || !isNum(low) || !isNum(close)) {
      out[i] = emptyPoint(r.time);
      continue;
    }
    const c = (open + high + low + close) / 4;
    const o = Number.isNaN(pOpen) ? (open + close) / 2 : (pOpen + pClose) / 2;
    out[i] = { time: r.time, open: o, high: Math.max(high, o, c), low: Math.min(low, o, c), close: c };
    pOpen = o;
    pClose = c;
  }
  return out;
}

export {
  isNum,
  pick,
  period,
  finiteOr,
  column,
  anyBad,
  points,
  emptyPoint,
  runCore,
  atrValues,
  atr,
  heikinAshi
};
