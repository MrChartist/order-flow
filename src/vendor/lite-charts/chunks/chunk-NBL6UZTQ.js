/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */
import {
  candleLayout,
  deviceWidth
} from "./chunk-O4H3JBG2.js";
import {
  copyTime
} from "./chunk-MECEXR6V.js";

// src/render/decimate.ts
function createColumns(capacity = 256) {
  return {
    count: 0,
    x: new Float64Array(capacity),
    high: new Float64Array(capacity),
    low: new Float64Array(capacity),
    first: new Float64Array(capacity),
    last: new Float64Array(capacity),
    rows: new Int32Array(capacity)
  };
}
function ensure(c, n) {
  if (n <= c.x.length) return;
  let cap = c.x.length || 16;
  while (cap < n) cap *= 2;
  const grow = (a, make) => {
    const b = make(cap);
    b.set(a);
    return b;
  };
  c.x = grow(c.x, (n2) => new Float64Array(n2));
  c.high = grow(c.high, (n2) => new Float64Array(n2));
  c.low = grow(c.low, (n2) => new Float64Array(n2));
  c.first = grow(c.first, (n2) => new Float64Array(n2));
  c.last = grow(c.last, (n2) => new Float64Array(n2));
  c.rows = grow(c.rows, (n2) => new Int32Array(n2));
}
var shared = createColumns();
function decimateColumns(rows, from, to, x, acc, out = shared) {
  ensure(out, Math.max(0, to - from + 1));
  let n = 0;
  let cur = Number.NaN;
  const first = acc.first ?? acc.low;
  const last = acc.last ?? acc.high;
  for (let i = from; i <= to; i++) {
    const r = rows[i];
    if (!r) continue;
    const hi = acc.high(r);
    const lo = acc.low(r);
    if (!Number.isFinite(hi) || !Number.isFinite(lo)) continue;
    const col = Math.floor(x(i));
    if (col !== cur) {
      cur = col;
      out.x[n] = col;
      out.high[n] = hi;
      out.low[n] = lo;
      out.first[n] = first(r);
      out.last[n] = last(r);
      out.rows[n] = 1;
      n++;
    } else {
      const k = n - 1;
      if (hi > out.high[k]) out.high[k] = hi;
      if (lo < out.low[k]) out.low[k] = lo;
      out.last[k] = last(r);
      out.rows[k]++;
    }
  }
  out.count = n;
  return out;
}

// src/series/candlestick.ts
var ACCESS = {
  high: (r) => r.high,
  low: (r) => r.low,
  first: (r) => r.open,
  last: (r) => r.close
};
var folded = createColumns();
function foldTyped(s, lows, highs, closes, slots, x0, xs) {
  const out = folded;
  const span = s.to - s.from + 1;
  if (out.x.length < span) {
    const cap = span * 2;
    out.x = new Float64Array(cap);
    out.high = new Float64Array(cap);
    out.low = new Float64Array(cap);
    out.first = new Float64Array(cap);
    out.last = new Float64Array(cap);
    out.rows = new Int32Array(cap);
  }
  let n = 0;
  let edge = -Infinity;
  for (let i = s.from; i <= s.to; i++) {
    const h = highs[i];
    if (h !== h) continue;
    const sl = slots[i];
    if (sl < edge) {
      const k = n - 1;
      if (h > out.high[k]) out.high[k] = h;
      const l = lows[i];
      if (l < out.low[k]) out.low[k] = l;
      out.last[k] = closes[i];
      continue;
    }
    const col = Math.floor(x0 + xs * sl);
    edge = (col + 1 - x0) / xs;
    out.x[n] = col;
    out.high[n] = h;
    out.low[n] = lows[i];
    out.first[n] = s.rows[i].open;
    out.last[n] = closes[i];
    n++;
  }
  out.count = n;
  return out;
}
function num(row, key) {
  const v = row[key];
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new TypeError(`Chartist Lite: candlestick row needs a finite "${key}" (time ${JSON.stringify(row.time)})`);
  }
  return v;
}
function drawCandles(s) {
  const { ctx, rows, from, to, x, y, options: o, colors } = s;
  const up = o.upColor ?? colors.up;
  const down = o.downColor ?? colors.down;
  const layout = candleLayout(s.barSpacing, s.pixelRatio);
  if (layout.mode === "columns") {
    const cols = s.lows && s.highs && s.values && s.slots && s.xStep !== void 0 && s.xOrigin !== void 0 ? foldTyped(s, s.lows, s.highs, s.values, s.slots, s.xOrigin, s.xStep) : s.decimate ? s.decimate(ACCESS) : decimateColumns(rows, from, to, x, ACCESS);
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let k = 0; k < cols.count; k++) {
        if (cols.last[k] >= cols.first[k] !== (pass === 0)) continue;
        const top = Math.round(y(cols.high[k]));
        const bottom = Math.round(y(cols.low[k]));
        if (!Number.isFinite(top) || !Number.isFinite(bottom)) continue;
        ctx.rect(cols.x[k], top, 1, Math.max(1, bottom - top));
      }
      ctx.fillStyle = pass === 0 ? up : down;
      ctx.fill();
    }
    return;
  }
  const { body, wick } = layout;
  for (let pass = 0; pass < 4; pass++) {
    const isWick = pass < 2;
    if (isWick && !o.wickVisible) continue;
    const wantUp = pass % 2 === 0;
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const r = rows[i];
      if (!r || r.close >= r.open !== wantUp) continue;
      const left = Math.round(x(i) - body / 2);
      if (isWick) {
        const top = Math.round(y(r.high));
        const bottom = Math.round(y(r.low));
        if (!Number.isFinite(top) || !Number.isFinite(bottom)) continue;
        ctx.rect(left + (body - wick) / 2, top, wick, Math.max(1, bottom - top));
      } else {
        const yo = y(r.open);
        const yc = y(r.close);
        if (!Number.isFinite(yo) || !Number.isFinite(yc)) continue;
        const top = Math.round(Math.min(yo, yc));
        ctx.rect(left, top, body, Math.max(1, Math.round(Math.max(yo, yc)) - top));
      }
    }
    ctx.fillStyle = isWick ? wantUp ? o.wickUpColor ?? up : o.wickDownColor ?? down : wantUp ? up : down;
    ctx.fill();
  }
}
var CandlestickSeries = {
  type: "candlestick",
  defaults: { wickVisible: true },
  normalize(input) {
    if (input.open === void 0 && input.high === void 0 && input.low === void 0 && input.close === void 0) return null;
    const open = num(input, "open");
    const high = num(input, "high");
    const low = num(input, "low");
    const close = num(input, "close");
    return {
      time: copyTime(input.time),
      open,
      high: Math.max(open, high, low, close),
      low: Math.min(open, high, low, close),
      close
    };
  },
  value: (r) => r.close,
  low: (r) => r.low,
  high: (r) => r.high,
  lastValueColor: (r, o, c) => r.close >= r.open ? o.upColor ?? c.up : o.downColor ?? c.down,
  draw: drawCandles
};

// src/series/line.ts
function applyLineStyle(ctx, style, widthDev) {
  if (style === "dashed") ctx.setLineDash([widthDev * 3, widthDev * 2]);
  else if (style === "dotted") ctx.setLineDash([widthDev, widthDev * 1.5]);
  else ctx.setLineDash([]);
}
function drawLine(s) {
  const { ctx, rows, from, to, x, y, options: o } = s;
  const w = deviceWidth(o.lineWidth, s.pixelRatio);
  ctx.lineWidth = w;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = o.color ?? s.colors.line;
  applyLineStyle(ctx, o.lineStyle, w);
  ctx.beginPath();
  const step = o.lineType === "step";
  let pen = false;
  let prevY = 0;
  if (s.barSpacing >= 1 || step) {
    for (let i = from; i <= to; i++) {
      const r = rows[i];
      const yy = r ? y(r.value) : NaN;
      if (!Number.isFinite(yy)) {
        pen = false;
        continue;
      }
      const xx = x(i);
      if (!pen) {
        ctx.moveTo(xx, yy);
        pen = true;
      } else if (step) {
        ctx.lineTo(xx, prevY);
        ctx.lineTo(xx, yy);
      } else ctx.lineTo(xx, yy);
      prevY = yy;
    }
  } else {
    let col = Number.NaN;
    let open = false;
    let lo = 0;
    let hi = 0;
    let first = 0;
    let prevY2 = Number.NaN;
    const cw = Math.max(1, Math.floor(s.pixelRatio));
    const flush = () => {
      if (!open) return;
      open = false;
      const cx = col * cw + cw / 2;
      const yh = y(hi);
      const yl = y(lo);
      if (!Number.isFinite(yh) || !Number.isFinite(yl)) {
        pen = false;
        return;
      }
      if (Math.abs(yh - yl) < 1) {
        const ym = (yh + yl) / 2;
        if (!pen) {
          ctx.moveTo(cx, ym);
          pen = true;
        } else ctx.lineTo(cx, ym);
        prevY2 = ym;
        return;
      }
      const a = pen && Math.abs(prevY2 - yl) < Math.abs(prevY2 - yh) ? yl : yh;
      const b = a === yh ? yl : yh;
      if (!pen) {
        ctx.moveTo(cx, y(first));
        pen = true;
      }
      ctx.lineTo(cx, a);
      ctx.lineTo(cx, b);
      prevY2 = b;
    };
    const vals = s.values;
    const slots = s.slots;
    if (vals && slots && s.xStep !== void 0 && s.xOrigin !== void 0) {
      const x0 = s.xOrigin;
      const xs = s.xStep;
      let edge = -Infinity;
      const vb = s.valueBlocks;
      const B = vb ? vb.size : 0;
      for (let i = from; i <= to; i++) {
        if (vb && open && i % B === 0 && i + B - 1 <= to && slots[i + B - 1] < edge) {
          const k = i / B;
          const bmin = vb.min[k];
          if (bmin === bmin) {
            if (bmin < lo) lo = bmin;
            if (vb.max[k] > hi) hi = vb.max[k];
            i += B - 1;
            continue;
          }
        }
        const v = vals[i];
        if (v !== v || v === Infinity || v === -Infinity) {
          flush();
          pen = false;
          col = Number.NaN;
          edge = -Infinity;
          continue;
        }
        const sl = slots[i];
        if (sl < edge) {
          if (v < lo) lo = v;
          else if (v > hi) hi = v;
          continue;
        }
        flush();
        col = Math.floor((x0 + xs * sl) / cw);
        edge = ((col + 1) * cw - x0) / xs;
        lo = hi = first = v;
        open = true;
      }
    } else {
      for (let i = from; i <= to; i++) {
        const r = rows[i];
        const v = r ? r.value : Number.NaN;
        if (!Number.isFinite(v)) {
          flush();
          pen = false;
          col = Number.NaN;
          continue;
        }
        const c = Math.floor(x(i) / cw);
        if (c !== col) {
          flush();
          col = c;
          lo = hi = first = v;
          open = true;
        } else {
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
      }
    }
    flush();
  }
  ctx.stroke();
  ctx.setLineDash([]);
}
var LineSeries = {
  type: "line",
  defaults: { lineWidth: 2, lineStyle: "solid", lineType: "simple", crosshairMarkerVisible: true },
  normalize(input) {
    if (input.value === void 0) return null;
    const v = input.value;
    if (typeof v !== "number" || !Number.isFinite(v)) {
      throw new TypeError(`Chartist Lite: line row needs a finite "value" (time ${JSON.stringify(input.time)})`);
    }
    return { time: copyTime(input.time), value: v };
  },
  value: (r) => r.value,
  low: (r) => r.value,
  high: (r) => r.value,
  lastValueColor: (_r, o, c) => o.color ?? c.line,
  draw: drawLine,
  crosshairMarker: (r, o, c) => o.crosshairMarkerVisible ? { price: r.value, color: o.color ?? c.line } : null
};

export {
  createColumns,
  decimateColumns,
  CandlestickSeries,
  applyLineStyle,
  LineSeries
};
