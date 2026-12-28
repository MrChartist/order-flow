/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */
import {
  decimateColumns
} from "./chunk-NBL6UZTQ.js";
import {
  COLUMN_MODE_BELOW,
  deviceWidth,
  parseColor
} from "./chunk-O4H3JBG2.js";
import {
  copyTime
} from "./chunk-MECEXR6V.js";

// src/series/area.ts
function withAlpha(color, alpha) {
  const rgb = parseColor(color);
  return rgb ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})` : color;
}
var ptX = new Float64Array(512);
var ptY = new Float64Array(512);
function collectPoints(s, valueOf) {
  if (s.barSpacing !== void 0 && s.barSpacing < 1) return collectDecimated(s, valueOf);
  const need = s.to - s.from + 2;
  if (need > ptX.length) {
    let cap = ptX.length;
    while (cap < need) cap *= 2;
    ptX = new Float64Array(cap);
    ptY = new Float64Array(cap);
  }
  let n = 0;
  let col = NaN;
  for (let i = s.from; i <= s.to; i++) {
    const r = s.rows[i];
    const yy = r ? s.y(valueOf(r)) : NaN;
    if (!Number.isFinite(yy)) {
      if (n > 0 && !Number.isNaN(ptY[n - 1])) {
        ptX[n] = 0;
        ptY[n] = NaN;
        n++;
      }
      col = NaN;
      continue;
    }
    const xx = s.x(i);
    const c = Math.floor(xx);
    if (c === col) {
      ptY[n - 1] = yy;
      continue;
    }
    col = c;
    ptX[n] = xx;
    ptY[n] = yy;
    n++;
  }
  return { n, xs: ptX, ys: ptY };
}
function collectDecimated(s, valueOf) {
  const ok = (i) => {
    const r = s.rows[i];
    return !!r && Number.isFinite(s.y(valueOf(r)));
  };
  const access = { high: valueOf, low: valueOf };
  let n = 0;
  const push = (x, y) => {
    if (n + 1 >= ptX.length) {
      const nx = new Float64Array(ptX.length * 2);
      nx.set(ptX);
      ptX = nx;
      const ny = new Float64Array(ptY.length * 2);
      ny.set(ptY);
      ptY = ny;
    }
    ptX[n] = x;
    ptY[n] = y;
    n++;
  };
  let a = s.from;
  while (a <= s.to) {
    while (a <= s.to && !ok(a)) a++;
    if (a > s.to) break;
    let b = a;
    while (b + 1 <= s.to && ok(b + 1)) b++;
    if (n > 0) push(0, NaN);
    const cols = decimateColumns(s.rows, a, b, s.x, access);
    for (let k = 0; k < cols.count; k++) {
      const cx = cols.x[k] + 0.5;
      push(cx, s.y(cols.first[k]));
      if (cols.rows[k] > 1) {
        push(cx, s.y(cols.high[k]));
        push(cx, s.y(cols.low[k]));
        push(cx, s.y(cols.last[k]));
      }
    }
    a = b + 1;
  }
  return { n, xs: ptX, ys: ptY };
}
function drawArea(s) {
  const { ctx, options: o, colors, pane } = s;
  const { n, xs, ys } = collectPoints(s, (r) => r.value);
  if (n === 0) return;
  const line = o.lineColor ?? colors.line;
  const bottom = pane.y + pane.height;
  let top = bottom;
  for (let k = 0; k < n; k++) if (ys[k] < top) top = ys[k];
  const grad = ctx.createLinearGradient(0, top, 0, bottom);
  const top0 = o.topColor ?? withAlpha(line, 0.24);
  const bottom0 = o.bottomColor ?? withAlpha(line, 0);
  grad.addColorStop(0, top0);
  if (o.topColor === void 0 && o.bottomColor === void 0) grad.addColorStop(0.55, withAlpha(line, 0.08));
  grad.addColorStop(1, bottom0);
  ctx.beginPath();
  let start = -1;
  for (let k = 0; k <= n; k++) {
    const gap = k === n || Number.isNaN(ys[k]);
    if (gap) {
      if (start >= 0) {
        ctx.lineTo(xs[k - 1], bottom);
        ctx.lineTo(xs[start], bottom);
        ctx.closePath();
        start = -1;
      }
      continue;
    }
    if (start < 0) {
      start = k;
      ctx.moveTo(xs[k], ys[k]);
    } else ctx.lineTo(xs[k], ys[k]);
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = deviceWidth(o.lineWidth, s.pixelRatio);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = line;
  ctx.setLineDash([]);
  ctx.beginPath();
  let pen = false;
  for (let k = 0; k < n; k++) {
    if (Number.isNaN(ys[k])) {
      pen = false;
      continue;
    }
    if (!pen) {
      ctx.moveTo(xs[k], ys[k]);
      pen = true;
    } else ctx.lineTo(xs[k], ys[k]);
  }
  ctx.stroke();
}
var AreaSeries = {
  type: "area",
  defaults: { lineWidth: 2, crosshairMarkerVisible: true },
  normalize(input) {
    if (input.value === void 0) return null;
    const v = input.value;
    if (typeof v !== "number" || !Number.isFinite(v)) {
      throw new TypeError(`Chartist Lite: area row needs a finite "value" (time ${JSON.stringify(input.time)})`);
    }
    return { time: copyTime(input.time), value: v };
  },
  value: (r) => r.value,
  low: (r) => r.value,
  high: (r) => r.value,
  lastValueColor: (_r, o, c) => o.lineColor ?? c.line,
  draw: drawArea,
  crosshairMarker: (r, o, c) => o.crosshairMarkerVisible ? { price: r.value, color: o.lineColor ?? c.line } : null
};

// src/series/bar.ts
var THIN_BELOW_CSS = 8;
function barGeometry(spacingDev, ratio, thin) {
  const narrow = thin && spacingDev < THIN_BELOW_CSS * ratio;
  const stem = narrow ? 1 : deviceWidth(1.5, ratio);
  const half = Math.floor(spacingDev * 0.42);
  return { stem, tick: Math.max(1, half - Math.ceil(stem / 2)) };
}
var colX = new Float64Array(256);
var colHi = new Float64Array(256);
var colLo = new Float64Array(256);
var colUp = new Uint8Array(256);
function growColumns(n) {
  if (n <= colX.length) return;
  let cap = colX.length;
  while (cap < n) cap *= 2;
  colX = new Float64Array(cap);
  colHi = new Float64Array(cap);
  colLo = new Float64Array(cap);
  colUp = new Uint8Array(cap);
}
function num(row, key) {
  const v = row[key];
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new TypeError(`Chartist Lite: bar row needs a finite "${key}" (time ${JSON.stringify(row.time)})`);
  }
  return v;
}
function drawBars(s) {
  const { ctx, rows, from, to, x, y, options: o, colors } = s;
  const up = o.upColor ?? colors.up;
  const down = o.downColor ?? colors.down;
  if (s.barSpacing < COLUMN_MODE_BELOW) {
    growColumns(to - from + 2);
    let n = 0;
    let cur = NaN;
    let open = 0;
    let close = 0;
    for (let i = from; i <= to; i++) {
      const r = rows[i];
      if (!r) continue;
      const col = Math.floor(x(i));
      if (col !== cur) {
        if (n > 0) colUp[n - 1] = close >= open ? 1 : 0;
        cur = col;
        colX[n] = col;
        colHi[n] = r.high;
        colLo[n] = r.low;
        open = r.open;
        n++;
      } else {
        if (r.high > colHi[n - 1]) colHi[n - 1] = r.high;
        if (r.low < colLo[n - 1]) colLo[n - 1] = r.low;
      }
      close = r.close;
    }
    if (n > 0) colUp[n - 1] = close >= open ? 1 : 0;
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        if (colUp[k] !== (pass === 0 ? 1 : 0)) continue;
        const top = Math.round(y(colHi[k]));
        const bottom = Math.round(y(colLo[k]));
        if (!Number.isFinite(top) || !Number.isFinite(bottom)) continue;
        ctx.rect(colX[k], top, 1, Math.max(1, bottom - top));
      }
      ctx.fillStyle = pass === 0 ? up : down;
      ctx.fill();
    }
    return;
  }
  const { stem, tick } = barGeometry(s.barSpacing, s.pixelRatio, o.thinBars);
  for (let pass = 0; pass < 2; pass++) {
    const wantUp = pass === 0;
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const r = rows[i];
      if (!r || r.close >= r.open !== wantUp) continue;
      const hi = Math.round(y(r.high));
      const lo = Math.round(y(r.low));
      if (!Number.isFinite(hi) || !Number.isFinite(lo)) continue;
      const left = Math.round(x(i) - stem / 2);
      ctx.rect(left, hi, stem, Math.max(1, lo - hi));
      if (o.openVisible) {
        const yo = Math.round(y(r.open) - stem / 2);
        if (Number.isFinite(yo)) ctx.rect(left - tick, yo, tick, stem);
      }
      const yc = Math.round(y(r.close) - stem / 2);
      if (Number.isFinite(yc)) ctx.rect(left + stem, yc, tick, stem);
    }
    ctx.fillStyle = wantUp ? up : down;
    ctx.fill();
  }
}
var BarSeries = {
  type: "bar",
  defaults: { openVisible: true, thinBars: true },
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
  draw: drawBars
};

// src/series/baseline.ts
function crossingX(x0, y0, x1, y1, level) {
  const dy = y1 - y0;
  if (dy === 0) return x0;
  const t = (level - y0) / dy;
  return x0 + (x1 - x0) * (t < 0 ? 0 : t > 1 ? 1 : t);
}
function sideOf(y, level, prev) {
  return y < level ? 0 : y > level ? 1 : prev;
}
function traceSide(sink, xs, ys, n, level, side, fill) {
  let have = false;
  let open = false;
  let px = 0;
  let py = 0;
  let ps = 0;
  const begin = (bx, by) => {
    if (fill) {
      sink.moveTo(bx, level);
      sink.lineTo(bx, by);
    } else sink.moveTo(bx, by);
    open = true;
  };
  const end = (ex) => {
    if (!open) return;
    if (fill) {
      sink.lineTo(ex, level);
      sink.closePath();
    }
    open = false;
  };
  for (let k = 0; k < n; k++) {
    const y = ys[k];
    if (Number.isNaN(y)) {
      end(px);
      have = false;
      continue;
    }
    const x = xs[k];
    const s = sideOf(y, level, have ? ps : 0);
    if (!have) {
      if (s === side) begin(x, y);
    } else if (s === ps) {
      if (s === side) sink.lineTo(x, y);
    } else {
      const xc = crossingX(px, py, x, y, level);
      if (ps === side) {
        sink.lineTo(xc, level);
        end(xc);
      }
      if (s === side) {
        begin(xc, level);
        sink.lineTo(x, y);
      }
    }
    have = true;
    px = x;
    py = y;
    ps = s;
  }
  end(px);
}
function drawBaseline(s) {
  const { ctx, options: o, colors } = s;
  const level = s.y(o.baseValue);
  if (!Number.isFinite(level)) return;
  const { n, xs, ys } = collectPoints(s, (r) => r.value);
  if (n === 0) return;
  const colorOf = [o.upColor ?? colors.up, o.downColor ?? colors.down];
  for (let side = 0; side < 2; side++) {
    ctx.beginPath();
    traceSide(ctx, xs, ys, n, level, side, true);
    ctx.fillStyle = withAlpha(colorOf[side], o.fillOpacity);
    ctx.fill();
  }
  ctx.lineWidth = deviceWidth(o.lineWidth, s.pixelRatio);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.setLineDash([]);
  for (let side = 0; side < 2; side++) {
    ctx.beginPath();
    traceSide(ctx, xs, ys, n, level, side, false);
    ctx.strokeStyle = colorOf[side];
    ctx.stroke();
  }
}
var BaselineSeries = {
  type: "baseline",
  defaults: { baseValue: 0, lineWidth: 2, fillOpacity: 0.18, crosshairMarkerVisible: true },
  normalize(input) {
    if (input.value === void 0) return null;
    const v = input.value;
    if (typeof v !== "number" || !Number.isFinite(v)) {
      throw new TypeError(`Chartist Lite: baseline row needs a finite "value" (time ${JSON.stringify(input.time)})`);
    }
    return { time: copyTime(input.time), value: v };
  },
  value: (r) => r.value,
  low: (r) => r.value,
  high: (r) => r.value,
  lastValueColor: (r, o, c) => r.value >= o.baseValue ? o.upColor ?? c.up : o.downColor ?? c.down,
  draw: drawBaseline,
  crosshairMarker: (r, o, c) => o.crosshairMarkerVisible ? { price: r.value, color: r.value >= o.baseValue ? o.upColor ?? c.up : o.downColor ?? c.down } : null
};

export {
  withAlpha,
  collectPoints,
  AreaSeries,
  BarSeries,
  BaselineSeries
};
