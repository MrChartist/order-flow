/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */
import {
  atrValues,
  heikinAshi,
  pick
} from "./chunk-WLBCVSWB.js";
import {
  AreaSeries,
  BarSeries,
  BaselineSeries,
  collectPoints,
  withAlpha
} from "./chunk-4TU3Q3OS.js";
import {
  CandlestickSeries,
  LineSeries,
  applyLineStyle,
  createColumns,
  decimateColumns
} from "./chunk-NBL6UZTQ.js";
import {
  candleLayout,
  deviceWidth,
  formatDayMonth,
  formatMonth,
  hairline
} from "./chunk-O4H3JBG2.js";
import {
  copyTime
} from "./chunk-MECEXR6V.js";

// src/transforms/shared.ts
var MAX_ROWS = 1e5;
var isNum = (v) => typeof v === "number" && Number.isFinite(v);
function timeOk(t) {
  return typeof t === "number" && Number.isFinite(t) || typeof t === "string" || typeof t === "object" && t !== null;
}
function cloneTime(t) {
  return typeof t === "object" && t !== null ? { year: t.year, month: t.month, day: t.day } : t;
}
function priceOf(r, source) {
  if (!r || typeof r !== "object" || !timeOk(r.time)) return NaN;
  const p = pick(r, source);
  return Number.isFinite(p) ? p : NaN;
}
function volumeOf(r) {
  const v = r.volume;
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}
var sig2 = (v) => Number(v.toPrecision(2));
function autoBoxSize(rows) {
  let hi = -Infinity;
  let lo = Infinity;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r) continue;
    const p = priceOf(r, "close");
    if (!Number.isFinite(p)) continue;
    const h = isNum(r.high) ? r.high : p;
    const l = isNum(r.low) ? r.low : p;
    if (h > hi) hi = h;
    if (l < lo) lo = l;
  }
  if (hi === -Infinity) return 1;
  const range = hi - lo;
  if (!(range > 0)) return Math.max(0.01, hi * 5e-3 || 1);
  const rough = range / 60;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const n = rough / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}
function atrAtLastCompleted(rows, period) {
  const p = Math.max(1, Math.floor(period));
  const end = rows.length > 1 ? rows.length - 1 : rows.length;
  const h = [];
  const l = [];
  const c = [];
  for (let i = 0; i < end; i++) {
    const r = rows[i];
    const close = priceOf(r, "close");
    if (!Number.isFinite(close)) continue;
    h.push(isNum(r.high) ? Math.max(r.high, close) : close);
    l.push(isNum(r.low) ? Math.min(r.low, close) : close);
    c.push(close);
  }
  if (c.length <= p) return NaN;
  const a = atrValues(h, l, c, p);
  for (let i = a.length - 1; i >= 0; i--) {
    const v = a[i];
    if (Number.isFinite(v) && v > 0) return v;
    if (Number.isFinite(v)) break;
  }
  return NaN;
}
function referencePrice(rows, source) {
  let last = NaN;
  let prev = NaN;
  for (let i = rows.length - 1; i >= 0; i--) {
    const p = priceOf(rows[i], source);
    if (!Number.isFinite(p)) continue;
    if (Number.isNaN(last)) last = p;
    else {
      prev = p;
      break;
    }
  }
  return Number.isFinite(prev) ? prev : last;
}
function measureSize(rows, spec, source) {
  if (typeof spec === "number") return spec > 0 && Number.isFinite(spec) ? spec : NaN;
  if (!spec || typeof spec !== "object") return NaN;
  let v = NaN;
  if ("atr" in spec) {
    const m = isNum(spec.multiplier) && spec.multiplier > 0 ? spec.multiplier : 1;
    if (isNum(spec.atr) && spec.atr >= 1) v = atrAtLastCompleted(rows, spec.atr) * m;
  } else if ("percent" in spec && isNum(spec.percent) && spec.percent > 0) {
    v = referencePrice(rows, source) * spec.percent / 100;
  }
  if (!(Number.isFinite(v) && v > 0)) return NaN;
  const r = sig2(v);
  return r > 0 ? r : NaN;
}
function resolveSize(rows, spec, source, fallback) {
  const m = measureSize(rows, spec, source);
  if (m === m) return m;
  const f = fallback(rows);
  return Number.isFinite(f) && f > 0 ? f : 1;
}
function defaultBrick(rows, source) {
  return resolveSize(rows, { atr: 14 }, source, autoBoxSize);
}
var Core = class {
  constructor() {
    this.out = [];
    this.markLen = 0;
  }
  mark() {
    this.markLen = this.out.length;
    this.save();
  }
  rollback() {
    this.out.length = this.markLen;
    this.restore();
  }
};

// src/transforms/time-spread.ts
var DAY = 86400;
function timeNum(t) {
  if (typeof t === "number") return Number.isFinite(t) ? t : Number.NaN;
  if (typeof t === "string") {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 1e3 : Number.NaN;
  }
  if (t && typeof t === "object") {
    const { year, month, day } = t;
    return Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day) ? Date.UTC(year, month - 1, day) / 1e3 : Number.NaN;
  }
  return Number.NaN;
}
function fromSeconds(kind, sec) {
  if (kind === "sec") return sec;
  const d = new Date(sec * 1e3);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  if (kind === "obj") return { year, month, day };
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
function spreadTimes(rows, previous) {
  const out = [];
  let prev = previous === void 0 ? -Infinity : timeNum(previous);
  if (Number.isNaN(prev)) prev = -Infinity;
  let kind = previous === void 0 ? null : typeof previous === "number" ? "sec" : typeof previous === "string" ? "str" : "obj";
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const t = timeNum(r.time);
    if (Number.isNaN(t)) continue;
    if (kind === null) kind = typeof r.time === "number" ? "sec" : typeof r.time === "string" ? "str" : "obj";
    if (t > prev) {
      out.push(r);
      prev = t;
      continue;
    }
    const step = kind === "sec" ? 1 : DAY;
    prev += step;
    out.push({ ...r, time: fromSeconds(kind, prev) });
  }
  return out;
}

// src/transforms/incremental.ts
function makeIncremental(core, size, history) {
  let fed = 0;
  let lastT = Number.NaN;
  const feed = (row) => {
    const t = row && typeof row === "object" ? timeNum(row.time) : Number.NaN;
    let replace = false;
    if (Number.isFinite(t) && fed > 0 && Number.isFinite(lastT)) {
      if (t < lastT) return { from: core.out.length, rows: [], removed: 0 };
      replace = t === lastT;
    }
    const before = core.out.length;
    let index;
    if (replace) {
      core.rollback();
      index = fed - 1;
    } else {
      core.mark();
      index = fed;
      fed++;
    }
    if (Number.isFinite(t)) lastT = t;
    const from = core.out.length;
    core.step(row, index);
    return { from, rows: core.out.slice(from), removed: before - from };
  };
  for (let i = 0; i < history.length; i++) {
    const row = history[i];
    core.mark();
    core.step(row, i);
    fed++;
    const t = row && typeof row === "object" ? timeNum(row.time) : Number.NaN;
    if (Number.isFinite(t)) lastT = t;
  }
  return { size, get rows() {
    return core.out;
  }, update: feed };
}

// src/transforms/renko.ts
var RenkoCore = class extends Core {
  constructor(brick, source) {
    super();
    this.brick = brick;
    this.source = source;
    this.started = false;
    this.lo = 0;
    this.hi = 0;
    this.pend = 0;
    this.halt = false;
    this.s = { started: false, lo: 0, hi: 0, pend: 0, halt: false };
  }
  save() {
    const s = this.s;
    s.started = this.started;
    s.lo = this.lo;
    s.hi = this.hi;
    s.pend = this.pend;
    s.halt = this.halt;
  }
  restore() {
    const s = this.s;
    this.started = s.started;
    this.lo = s.lo;
    this.hi = s.hi;
    this.pend = s.pend;
    this.halt = s.halt;
  }
  step(row, index) {
    if (this.halt) return;
    const p = priceOf(row, this.source);
    if (p !== p) return;
    const b = this.brick;
    if (!this.started) {
      const anchor = Math.floor(p / b + 1e-9) * b;
      if (!Number.isFinite(anchor)) {
        this.halt = true;
        return;
      }
      this.lo = anchor;
      this.hi = anchor;
      if (anchor === 0 && p > 0) this.hi = b;
      this.started = true;
    }
    this.pend += volumeOf(row);
    let { lo, hi } = this;
    if (!(hi + b > hi) || !(lo - b < lo)) {
      this.halt = true;
      return;
    }
    while (p >= hi + b) {
      if (this.out.length >= MAX_ROWS || !(hi + b > hi)) {
        this.halt = true;
        break;
      }
      this.out.push({ time: cloneTime(row.time), open: hi, high: hi + b, low: hi, close: hi + b, volume: this.pend, sourceIndex: index });
      this.pend = 0;
      lo = hi;
      hi += b;
    }
    while (!this.halt && p <= lo - b) {
      if (this.out.length >= MAX_ROWS || !(lo - b < lo)) {
        this.halt = true;
        break;
      }
      this.out.push({ time: cloneTime(row.time), open: lo, high: lo, low: lo - b, close: lo - b, volume: this.pend, sourceIndex: index });
      this.pend = 0;
      hi = lo;
      lo -= b;
    }
    this.lo = lo;
    this.hi = hi;
  }
};
function renko(rows, options = {}) {
  const source = options.source ?? "close";
  const brick = options.brick === void 0 ? defaultBrick(rows, source) : resolveSize(rows, options.brick, source, (r) => defaultBrick(r, source));
  const core = new RenkoCore(brick, source);
  for (let i = 0; i < rows.length; i++) core.step(rows[i], i);
  return { rows: core.out, brick };
}
function createRenko(rows, options = {}) {
  const source = options.source ?? "close";
  const brick = options.brick === void 0 ? defaultBrick(rows, source) : resolveSize(rows, options.brick, source, (r) => defaultBrick(r, source));
  return makeIncremental(new RenkoCore(brick, source), brick, rows);
}

// src/transforms/line-break.ts
function clampLines(n) {
  if (typeof n !== "number" || !Number.isFinite(n)) return 3;
  return Math.min(100, Math.max(1, Math.floor(n)));
}
var BreakCore = class extends Core {
  constructor(lines, source) {
    super();
    this.lines = lines;
    this.source = source;
    this.have = false;
    this.prev = 0;
    this.pend = 0;
    this.s = { have: false, prev: 0, pend: 0 };
  }
  save() {
    const s = this.s;
    s.have = this.have;
    s.prev = this.prev;
    s.pend = this.pend;
  }
  restore() {
    const s = this.s;
    this.have = s.have;
    this.prev = s.prev;
    this.pend = s.pend;
  }
  add(row, index, open, close) {
    if (this.out.length >= MAX_ROWS) return;
    this.out.push({
      time: cloneTime(row.time),
      open,
      close,
      high: Math.max(open, close),
      low: Math.min(open, close),
      volume: this.pend,
      sourceIndex: index
    });
    this.pend = 0;
  }
  step(row, index) {
    const p = priceOf(row, this.source);
    if (p !== p) return;
    this.pend += volumeOf(row);
    if (!this.have) {
      this.prev = p;
      this.have = true;
      return;
    }
    const out = this.out;
    if (out.length === 0) {
      this.add(row, index, this.prev, p);
      return;
    }
    const last = out[out.length - 1];
    const from = Math.max(0, out.length - this.lines);
    if (last.close >= last.open) {
      if (p > last.close) {
        this.add(row, index, last.close, p);
        return;
      }
      let floor = Infinity;
      for (let k = from; k < out.length; k++) {
        const l = out[k].low;
        if (l < floor) floor = l;
      }
      if (p < floor) this.add(row, index, last.open, p);
    } else {
      if (p < last.close) {
        this.add(row, index, last.close, p);
        return;
      }
      let ceil = -Infinity;
      for (let k = from; k < out.length; k++) {
        const h = out[k].high;
        if (h > ceil) ceil = h;
      }
      if (p > ceil) this.add(row, index, last.open, p);
    }
  }
};
function lineBreak(rows, options = {}) {
  const lines = clampLines(options.lines);
  const core = new BreakCore(lines, options.source ?? "close");
  for (let i = 0; i < rows.length; i++) core.step(rows[i], i);
  return { rows: core.out, lines };
}
function createLineBreak(rows, options = {}) {
  const lines = clampLines(options.lines);
  return makeIncremental(new BreakCore(lines, options.source ?? "close"), lines, rows);
}

// src/transforms/range-bars.ts
var RangeCore = class extends Core {
  constructor(range, source) {
    super();
    this.range = range;
    this.source = source;
    this.started = false;
    this.open = 0;
    this.pend = 0;
    this.halt = false;
    this.s = { started: false, open: 0, pend: 0, halt: false };
  }
  save() {
    const s = this.s;
    s.started = this.started;
    s.open = this.open;
    s.pend = this.pend;
    s.halt = this.halt;
  }
  restore() {
    const s = this.s;
    this.started = s.started;
    this.open = s.open;
    this.pend = s.pend;
    this.halt = s.halt;
  }
  step(row, index) {
    if (this.halt) return;
    const p = priceOf(row, this.source);
    if (p !== p) return;
    const r = this.range;
    if (!this.started) {
      this.open = p;
      this.started = true;
    }
    this.pend += volumeOf(row);
    let open = this.open;
    while (p - open >= r) {
      const close = open + r;
      if (this.out.length >= MAX_ROWS || !(close > open)) {
        this.halt = true;
        break;
      }
      this.out.push({ time: cloneTime(row.time), open, high: close, low: open, close, volume: this.pend, sourceIndex: index });
      this.pend = 0;
      open = close;
    }
    while (!this.halt && open - p >= r) {
      const close = open - r;
      if (this.out.length >= MAX_ROWS || !(close < open)) {
        this.halt = true;
        break;
      }
      this.out.push({ time: cloneTime(row.time), open, high: open, low: close, close, volume: this.pend, sourceIndex: index });
      this.pend = 0;
      open = close;
    }
    this.open = open;
  }
};
function rangeBars(rows, options = {}) {
  const source = options.source ?? "close";
  const range = resolveSize(rows, options.range, source, autoBoxSize);
  const core = new RangeCore(range, source);
  for (let i = 0; i < rows.length; i++) core.step(rows[i], i);
  return { rows: core.out, range };
}
function createRangeBars(rows, options = {}) {
  const source = options.source ?? "close";
  const range = resolveSize(rows, options.range, source, autoBoxSize);
  return makeIncremental(new RangeCore(range, source), range, rows);
}

// src/transforms/kagi.ts
function kagi(rows, options = {}) {
  const source = options.source ?? "close";
  const spec = options.reversal;
  let mode = "percent";
  let reversal = 4;
  if (spec === void 0) {
  } else if (typeof spec === "object" && "percent" in spec) {
    if (isNum(spec.percent) && spec.percent > 0) reversal = spec.percent;
  } else {
    const size = measureSize(rows, spec, source);
    if (size === size) {
      mode = "price";
      reversal = size;
    }
  }
  const pct = reversal / 100;
  const out = [];
  let started = false;
  let dir = 0;
  let vertex = 0;
  let pend = 0;
  const start = (index, time, from, to, vol) => {
    if (out.length >= MAX_ROWS) return;
    out.push({
      time: cloneTime(time),
      open: from,
      high: Math.max(from, to),
      low: Math.min(from, to),
      close: to,
      volume: vol,
      sourceIndex: index,
      startYang: false,
      endYang: false,
      flipAt: null
    });
  };
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const price = priceOf(row, source);
    if (price !== price) continue;
    const vol = volumeOf(row);
    if (!started) {
      started = true;
      vertex = price;
      pend = vol;
      continue;
    }
    const rev = mode === "percent" ? vertex * pct : reversal;
    let act = 0;
    if (dir === 0) {
      if (price - vertex >= rev) {
        dir = 1;
        act = 2;
      } else if (vertex - price >= rev) {
        dir = -1;
        act = 2;
      }
    } else if (dir === 1) {
      if (price >= vertex) act = 1;
      else if (vertex - price >= rev) {
        dir = -1;
        act = 2;
      }
    } else if (price <= vertex) act = 1;
    else if (price - vertex >= rev) {
      dir = 1;
      act = 2;
    }
    if (act === 2) {
      start(i, row.time, vertex, price, pend + vol);
      pend = 0;
      vertex = price;
    } else {
      const last = out[out.length - 1];
      if (!last) {
        pend += vol;
        continue;
      }
      last.volume += vol;
      if (act === 1) {
        vertex = price;
        last.close = price;
        if (price > last.high) last.high = price;
        if (price < last.low) last.low = price;
        last.time = cloneTime(row.time);
        last.sourceIndex = i;
      }
    }
  }
  let yang = out.length > 0 && out[0].close >= out[0].open;
  let shoulder = NaN;
  let waist = NaN;
  for (let k = 0; k < out.length; k++) {
    const seg = out[k];
    seg.startYang = yang;
    if (seg.close >= seg.open) {
      if (!yang && shoulder === shoulder && seg.close > shoulder) {
        yang = true;
        seg.flipAt = shoulder;
      }
      shoulder = seg.close;
    } else {
      if (yang && waist === waist && seg.close < waist) {
        yang = false;
        seg.flipAt = waist;
      }
      waist = seg.close;
    }
    seg.endYang = yang;
  }
  return { rows: out, reversal, mode };
}

// src/transforms/point-figure.ts
function pointFigure(rows, options = {}) {
  const source = options.source ?? "close";
  const box = resolveSize(rows, options.box, source, autoBoxSize);
  const rv = typeof options.reversal === "number" && Number.isFinite(options.reversal) ? Math.min(20, Math.max(1, Math.floor(options.reversal))) : 3;
  const out = [];
  let started = false;
  let dir = 0;
  let colLow = 0;
  let colHigh = 0;
  let colTime = 0;
  let colIndex = 0;
  let colVol = 0;
  const push = (up) => {
    if (out.length >= MAX_ROWS) return;
    out.push({
      time: cloneTime(colTime),
      volume: colVol,
      sourceIndex: colIndex,
      up,
      open: up ? colLow * box : colHigh * box,
      close: up ? colHigh * box : colLow * box,
      high: colHigh * box,
      low: colLow * box
    });
  };
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const price = priceOf(row, source);
    if (price !== price) continue;
    const vol = volumeOf(row);
    const b = Math.round(price / box);
    if (!started) {
      started = true;
      colLow = colHigh = b;
      colTime = row.time;
      colIndex = i;
      colVol = vol;
      continue;
    }
    if (dir === 0) {
      colVol += vol;
      if (b > colHigh) {
        dir = 1;
        colHigh = b;
        colTime = row.time;
        colIndex = i;
      } else if (b < colLow) {
        dir = -1;
        colLow = b;
        colTime = row.time;
        colIndex = i;
      }
    } else if (dir === 1) {
      if (b > colHigh) {
        colVol += vol;
        colHigh = b;
        colTime = row.time;
        colIndex = i;
      } else if (colHigh - b >= rv) {
        push(true);
        colLow = b;
        colHigh = colHigh - 1;
        dir = -1;
        colTime = row.time;
        colIndex = i;
        colVol = vol;
      } else colVol += vol;
    } else if (b < colLow) {
      colVol += vol;
      colLow = b;
      colTime = row.time;
      colIndex = i;
    } else if (b - colLow >= rv) {
      push(false);
      colHigh = b;
      colLow = colLow + 1;
      dir = 1;
      colTime = row.time;
      colIndex = i;
      colVol = vol;
    } else colVol += vol;
  }
  if (started) push(dir !== -1);
  return { rows: out, box, reversal: rv };
}

// src/transforms/brick-axis.ts
var BRICK_MONTH_OPEN_DAYS = 7;
function brickTickText(level, text, date, opts = {}) {
  if (level === 4 && date.month !== 1) return `${formatMonth(date.month)} ${date.year}`;
  if (level === 3 && text === formatMonth(date.month) && date.day > BRICK_MONTH_OPEN_DAYS) return formatDayMonth(date.month, date.day, opts.dateOrder);
  return text;
}
var BRICK_AXIS = { tickText: brickTickText };
var made = /* @__PURE__ */ new Map();
function ordinalSeries(definition) {
  if (definition.ordinal) return definition;
  let d = made.get(definition);
  if (!d) {
    d = { ...definition, ordinal: BRICK_AXIS };
    made.set(definition, d);
  }
  return d;
}
function applyDelta(series2, delta, map) {
  if (delta.removed > 0) series2.pop(delta.removed);
  for (const r of delta.rows) series2.update(map ? map(r) : r, { append: true });
}

// src/series/hollow-candlestick.ts
var ACCESS = {
  high: (r) => r.high,
  low: (r) => r.low,
  first: (r) => r.open,
  last: (r) => r.close
};
var folded = createColumns();
function num(row, key) {
  const v = row[key];
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new TypeError(`Chartist Lite: hollow candlestick row needs a finite "${key}" (time ${JSON.stringify(row.time)})`);
  }
  return v;
}
function previousClose(rows, i) {
  for (let j = i - 1, n = 0; j >= 0 && n < 8; j--, n++) {
    const r = rows[j];
    if (r) return r.close;
  }
  return Number.NaN;
}
function isUpBar(r, prevClose) {
  return r.close >= (prevClose === prevClose ? prevClose : r.open);
}
function draw(s) {
  const { ctx, rows, from, to, x, y, options: o, colors } = s;
  const up = o.upColor ?? colors.up;
  const down = o.downColor ?? colors.down;
  const layout = candleLayout(s.barSpacing, s.pixelRatio);
  if (layout.mode === "columns") {
    const cols = s.decimate ? s.decimate(ACCESS) : decimateColumns(rows, from, to, x, ACCESS, folded);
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
  const edge = Math.max(1, Math.min(hairline(s.pixelRatio), Math.floor(body / 2)));
  for (let pass = 0; pass < 4; pass++) {
    const isWick = pass < 2;
    if (isWick && !o.wickVisible) continue;
    const wantUp = pass % 2 === 0;
    ctx.beginPath();
    let prev = previousClose(rows, from);
    for (let i = from; i <= to; i++) {
      const r = rows[i];
      if (!r) continue;
      const isUp3 = isUpBar(r, prev);
      prev = r.close;
      if (isUp3 !== wantUp) continue;
      const left = Math.round(x(i) - body / 2);
      if (isWick) {
        const top2 = Math.round(y(r.high));
        const bottom = Math.round(y(r.low));
        if (!Number.isFinite(top2) || !Number.isFinite(bottom)) continue;
        const wx = left + (body - wick) / 2;
        if (r.close > r.open) {
          const bt = Math.round(y(r.close));
          const bb = Math.round(y(r.open));
          if (Number.isFinite(bt) && Number.isFinite(bb)) {
            if (bt > top2) ctx.rect(wx, top2, wick, bt - top2);
            if (bottom > bb) ctx.rect(wx, bb, wick, bottom - bb);
            continue;
          }
        }
        ctx.rect(wx, top2, wick, Math.max(1, bottom - top2));
        continue;
      }
      const yo = y(r.open);
      const yc = y(r.close);
      if (!Number.isFinite(yo) || !Number.isFinite(yc)) continue;
      const top = Math.round(Math.min(yo, yc));
      const h = Math.max(1, Math.round(Math.max(yo, yc)) - top);
      ctx.rect(left, top, body, h);
      if (r.close > r.open && body > 2 * edge && h > 2 * edge) ctx.rect(left + edge, top + edge, body - 2 * edge, h - 2 * edge);
    }
    ctx.fillStyle = wantUp ? up : down;
    ctx.fill("evenodd");
  }
}
var HollowCandlestickSeries = {
  type: "hollowCandlestick",
  defaults: { wickVisible: true },
  normalize(input) {
    if (input.open === void 0 && input.high === void 0 && input.low === void 0 && input.close === void 0) return null;
    const open = num(input, "open");
    const high = num(input, "high");
    const low = num(input, "low");
    const close = num(input, "close");
    return { time: copyTime(input.time), open, high: Math.max(open, high, low, close), low: Math.min(open, high, low, close), close };
  },
  value: (r) => r.close,
  low: (r) => r.low,
  high: (r) => r.high,
  // The tag follows the colour logic of the bar, which needs the previous close the definition does not have: the
  // body direction is the best stand-in (it agrees with the colour on every bar that opens at the previous close).
  lastValueColor: (r, o, c) => r.close >= r.open ? o.upColor ?? c.up : o.downColor ?? c.down,
  draw
};

// src/series/step-line.ts
function snap(v, w) {
  return w % 2 === 1 ? Math.floor(v) + 0.5 : Math.round(v);
}
function drawStep(s) {
  const { ctx, options: o } = s;
  const { n, xs, ys } = collectPoints(s, (r) => r.value);
  if (n === 0) return;
  const w = deviceWidth(o.lineWidth, s.pixelRatio);
  ctx.lineWidth = w;
  ctx.lineJoin = "miter";
  ctx.lineCap = "butt";
  ctx.strokeStyle = o.color ?? s.colors.line;
  applyLineStyle(ctx, o.lineStyle, w);
  const steps = s.barSpacing >= 1;
  const at = o.stepAt;
  ctx.beginPath();
  let pen = false;
  let px2 = 0;
  let py = 0;
  for (let k = 0; k < n; k++) {
    const yy = ys[k];
    if (yy !== yy) {
      pen = false;
      continue;
    }
    if (!steps) {
      if (!pen) {
        ctx.moveTo(xs[k], yy);
        pen = true;
      } else ctx.lineTo(xs[k], yy);
      continue;
    }
    const cy = snap(yy, w);
    const cx = snap(xs[k], w);
    if (!pen) {
      ctx.moveTo(cx, cy);
      pen = true;
      px2 = cx;
      py = cy;
      continue;
    }
    if (at === "after") {
      ctx.lineTo(cx, py);
      ctx.lineTo(cx, cy);
    } else if (at === "before") {
      ctx.lineTo(px2, cy);
      ctx.lineTo(cx, cy);
    } else {
      const mx = snap((px2 + cx) / 2, w);
      ctx.lineTo(mx, py);
      ctx.lineTo(mx, cy);
      ctx.lineTo(cx, cy);
    }
    px2 = cx;
    py = cy;
  }
  ctx.stroke();
  ctx.setLineDash([]);
}
var StepLineSeries = {
  type: "stepLine",
  defaults: { lineWidth: 2, lineStyle: "solid", stepAt: "after", crosshairMarkerVisible: true },
  normalize(input) {
    if (input.value === void 0) return null;
    const v = input.value;
    if (typeof v !== "number" || !Number.isFinite(v)) {
      throw new TypeError(`Chartist Lite: step line row needs a finite "value" (time ${JSON.stringify(input.time)})`);
    }
    return { time: copyTime(input.time), value: v };
  },
  value: (r) => r.value,
  low: (r) => r.value,
  high: (r) => r.value,
  lastValueColor: (_r, o, c) => o.color ?? c.line,
  draw: drawStep,
  crosshairMarker: (r, o, c) => o.crosshairMarkerVisible ? { price: r.value, color: o.color ?? c.line } : null
};

// src/series/hlc-area.ts
var ACCESS2 = {
  high: (r) => r.high,
  low: (r) => r.low,
  first: (r) => r.close,
  last: (r) => r.close
};
var folded2 = createColumns();
var px = new Float64Array(512);
var ph = new Float64Array(512);
var pl = new Float64Array(512);
var pc = new Float64Array(512);
function grow(n) {
  if (n <= px.length) return;
  let cap = px.length;
  while (cap < n) cap *= 2;
  const copy = (a) => {
    const b = new Float64Array(cap);
    b.set(a);
    return b;
  };
  px = copy(px);
  ph = copy(ph);
  pl = copy(pl);
  pc = copy(pc);
}
function collect(s) {
  const { rows, from, to, x, y } = s;
  grow(to - from + 3);
  let n = 0;
  if (s.barSpacing < 1) {
    let a = from;
    const ok = (i) => {
      const r = rows[i];
      return !!r && Number.isFinite(y(r.high)) && Number.isFinite(y(r.low));
    };
    while (a <= to) {
      while (a <= to && !ok(a)) a++;
      if (a > to) break;
      let b = a;
      while (b + 1 <= to && ok(b + 1)) b++;
      if (n > 0) {
        grow(n + 2);
        ph[n] = NaN;
        n++;
      }
      const cols = decimateColumns(rows, a, b, x, ACCESS2, folded2);
      grow(n + cols.count + 2);
      for (let k = 0; k < cols.count; k++) {
        px[n] = cols.x[k] + 0.5;
        ph[n] = y(cols.high[k]);
        pl[n] = y(cols.low[k]);
        pc[n] = y(cols.last[k]);
        n++;
      }
      a = b + 1;
    }
    return n;
  }
  for (let i = from; i <= to; i++) {
    const r = rows[i];
    const yh = r ? y(r.high) : NaN;
    const yl = r ? y(r.low) : NaN;
    if (!Number.isFinite(yh) || !Number.isFinite(yl)) {
      if (n > 0 && ph[n - 1] === ph[n - 1]) {
        ph[n] = NaN;
        n++;
      }
      continue;
    }
    px[n] = x(i);
    ph[n] = yh;
    pl[n] = yl;
    pc[n] = y(r.close);
    n++;
  }
  return n;
}
function drawHlcArea(s) {
  const { ctx, options: o, colors } = s;
  const n = collect(s);
  if (n === 0) return;
  const line = o.lineColor ?? colors.line;
  ctx.beginPath();
  let start = -1;
  for (let k = 0; k <= n; k++) {
    if (k === n || ph[k] !== ph[k]) {
      if (start >= 0) {
        for (let j = k - 1; j >= start; j--) ctx.lineTo(px[j], pl[j]);
        ctx.closePath();
        start = -1;
      }
      continue;
    }
    if (start < 0) {
      start = k;
      ctx.moveTo(px[k], ph[k]);
    } else ctx.lineTo(px[k], ph[k]);
  }
  ctx.fillStyle = o.bandColor ?? withAlpha(line, 0.16);
  ctx.fill();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.setLineDash([]);
  ctx.lineWidth = hairline(s.pixelRatio);
  ctx.strokeStyle = withAlpha(line, 0.38);
  ctx.beginPath();
  for (let pass = 0; pass < 2; pass++) {
    const ys = pass === 0 ? ph : pl;
    let pen2 = false;
    for (let k = 0; k < n; k++) {
      if (ph[k] !== ph[k]) {
        pen2 = false;
        continue;
      }
      if (!pen2) {
        ctx.moveTo(px[k], ys[k]);
        pen2 = true;
      } else ctx.lineTo(px[k], ys[k]);
    }
  }
  ctx.stroke();
  ctx.lineWidth = deviceWidth(o.lineWidth, s.pixelRatio);
  ctx.strokeStyle = line;
  ctx.beginPath();
  let pen = false;
  for (let k = 0; k < n; k++) {
    if (ph[k] !== ph[k]) {
      pen = false;
      continue;
    }
    if (!pen) {
      ctx.moveTo(px[k], pc[k]);
      pen = true;
    } else ctx.lineTo(px[k], pc[k]);
  }
  ctx.stroke();
}
function num2(row, key) {
  const v = row[key];
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new TypeError(`Chartist Lite: HLC area row needs a finite "${key}" (time ${JSON.stringify(row.time)})`);
  }
  return v;
}
var HlcAreaSeries = {
  type: "hlcArea",
  defaults: { lineWidth: 2, crosshairMarkerVisible: true },
  normalize(input) {
    if (input.high === void 0 && input.low === void 0 && input.close === void 0) return null;
    const high = num2(input, "high");
    const low = num2(input, "low");
    const close = num2(input, "close");
    return { time: copyTime(input.time), high: Math.max(high, low, close), low: Math.min(high, low, close), close };
  },
  value: (r) => r.close,
  low: (r) => r.low,
  high: (r) => r.high,
  lastValueColor: (_r, o, c) => o.lineColor ?? c.line,
  draw: drawHlcArea,
  crosshairMarker: (r, o, c) => o.crosshairMarkerVisible ? { price: r.close, color: o.lineColor ?? c.line } : null
};

// src/series/column.ts
var fx = new Float64Array(256);
var fv = new Float64Array(256);
var fu = new Uint8Array(256);
function growFold(n) {
  if (n <= fx.length) return;
  let cap = fx.length;
  while (cap < n) cap *= 2;
  fx = new Float64Array(cap);
  fv = new Float64Array(cap);
  fu = new Uint8Array(cap);
}
function isUp(rows, i) {
  const r = rows[i];
  if (r.up !== void 0) return r.up;
  for (let j = i - 1, n = 0; j >= 0 && n < 8; j--, n++) {
    const p = rows[j];
    if (p) return r.value >= p.value;
  }
  return true;
}
function drawColumns(s) {
  const { ctx, rows, from, to, x, y, options: o, colors, pane } = s;
  const up = o.upColor ?? colors.up;
  const down = o.downColor ?? colors.down;
  const baseY = o.base === void 0 ? pane.y + pane.height : Math.round(y(o.base));
  if (!Number.isFinite(baseY)) return;
  const layout = candleLayout(s.barSpacing, s.pixelRatio);
  ctx.globalAlpha = o.opacity;
  if (layout.mode === "columns") {
    growFold(to - from + 2);
    const baseV = o.base;
    const far = (v) => baseV === void 0 ? v : Math.abs(v - baseV);
    let n = 0;
    let cur = Number.NaN;
    for (let i = from; i <= to; i++) {
      const r = rows[i];
      if (!r) continue;
      const col = Math.floor(x(i));
      if (col !== cur) {
        cur = col;
        fx[n] = col;
        fv[n] = r.value;
        fu[n] = isUp(rows, i) ? 1 : 0;
        n++;
      } else if (far(r.value) > far(fv[n - 1])) {
        fv[n - 1] = r.value;
        fu[n - 1] = isUp(rows, i) ? 1 : 0;
      }
    }
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        if (fu[k] === 1 !== (pass === 0)) continue;
        const yy = Math.round(y(fv[k]));
        if (!Number.isFinite(yy)) continue;
        ctx.rect(fx[k], Math.min(yy, baseY), 1, Math.max(1, Math.abs(yy - baseY)));
      }
      ctx.fillStyle = pass === 0 ? up : down;
      ctx.fill();
    }
    return;
  }
  const width = layout.body;
  for (let pass = 0; pass < 2; pass++) {
    const wantUp = pass === 0;
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const r = rows[i];
      if (!r || isUp(rows, i) !== wantUp) continue;
      const yy = Math.round(y(r.value));
      if (!Number.isFinite(yy)) continue;
      ctx.rect(Math.round(x(i) - width / 2), Math.min(yy, baseY), width, Math.max(1, Math.abs(yy - baseY)));
    }
    ctx.fillStyle = wantUp ? up : down;
    ctx.fill();
  }
}
var ColumnSeries = {
  type: "column",
  defaults: { opacity: 1 },
  normalize(input) {
    if (input.value === void 0) return null;
    const v = input.value;
    if (typeof v !== "number" || !Number.isFinite(v)) {
      throw new TypeError(`Chartist Lite: column row needs a finite "value" (time ${JSON.stringify(input.time)})`);
    }
    const row = { time: copyTime(input.time), value: v };
    const { up, open, close } = input;
    if (typeof up === "boolean") row.up = up;
    else if (typeof open === "number" && typeof close === "number" && Number.isFinite(open) && Number.isFinite(close)) row.up = close >= open;
    return row;
  },
  value: (r) => r.value,
  // Columns grow from `base` when there is one, so autoscale includes it (the chart passes the options).
  low: (r, o) => o?.base === void 0 ? r.value : Math.min(r.value, o.base),
  high: (r, o) => o?.base === void 0 ? r.value : Math.max(r.value, o.base),
  lastValueColor: (r, o, c) => r.up === false ? o.downColor ?? c.down : o.upColor ?? c.up,
  draw: drawColumns
};

// src/series/high-low.ts
var ACCESS3 = {
  high: (r) => r.high,
  low: (r) => r.low,
  first: (r) => (r.high + r.low) / 2,
  last: (r) => (r.high + r.low) / 2
};
var folded3 = createColumns();
function opt(row, key) {
  const v = row[key];
  return typeof v === "number" && Number.isFinite(v) ? v : void 0;
}
function isUp2(rows, i) {
  const r = rows[i];
  if (r.open !== void 0 && r.close !== void 0) return r.close >= r.open;
  for (let j = i - 1, n = 0; j >= 0 && n < 8; j--, n++) {
    const p = rows[j];
    if (p) return r.high + r.low >= p.high + p.low;
  }
  return true;
}
function drawHighLow(s) {
  const { ctx, rows, from, to, x, y, options: o, colors } = s;
  const up = o.upColor ?? colors.up;
  const down = o.downColor ?? colors.down;
  const layout = candleLayout(s.barSpacing, s.pixelRatio);
  if (layout.mode === "columns") {
    const cols = s.decimate ? s.decimate(ACCESS3) : decimateColumns(rows, from, to, x, ACCESS3, folded3);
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
  const width = layout.body;
  for (let pass = 0; pass < 2; pass++) {
    const wantUp = pass === 0;
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const r = rows[i];
      if (!r || isUp2(rows, i) !== wantUp) continue;
      const top = Math.round(y(r.high));
      const bottom = Math.round(y(r.low));
      if (!Number.isFinite(top) || !Number.isFinite(bottom)) continue;
      ctx.rect(Math.round(x(i) - width / 2), top, width, Math.max(1, bottom - top));
    }
    ctx.fillStyle = wantUp ? up : down;
    ctx.fill();
  }
}
var HighLowSeries = {
  type: "highLow",
  defaults: {},
  normalize(input) {
    if (input.high === void 0 && input.low === void 0) return null;
    const a = input.high;
    const b = input.low;
    if (typeof a !== "number" || !Number.isFinite(a)) throw new TypeError(`Chartist Lite: high-low row needs a finite "high" (time ${JSON.stringify(input.time)})`);
    if (typeof b !== "number" || !Number.isFinite(b)) throw new TypeError(`Chartist Lite: high-low row needs a finite "low" (time ${JSON.stringify(input.time)})`);
    const row = { time: copyTime(input.time), high: Math.max(a, b), low: Math.min(a, b) };
    const open = opt(input, "open");
    const close = opt(input, "close");
    if (open !== void 0 && close !== void 0) {
      row.open = open;
      row.close = close;
    }
    return row;
  },
  value: (r) => r.close ?? (r.high + r.low) / 2,
  low: (r) => r.low,
  high: (r) => r.high,
  lastValueColor: (r, o, c) => r.open !== void 0 && r.close !== void 0 && r.close < r.open ? o.downColor ?? c.down : o.upColor ?? c.up,
  draw: drawHighLow
};

// src/series/kagi.ts
var ACCESS4 = {
  high: (r) => r.high,
  low: (r) => r.low,
  first: () => 0,
  last: (r) => r.endYang ?? r.close >= r.open ? 1 : 0
};
var folded4 = createColumns();
function snap2(v, w) {
  return w % 2 === 1 ? Math.floor(v) + 0.5 : Math.round(v);
}
function drawKagi(s) {
  const { ctx, rows, from, to, x, y, options: o, colors } = s;
  const yang = o.yangColor ?? colors.up;
  const yin = o.yinColor ?? colors.down;
  if (s.barSpacing < 2) {
    const cols = s.decimate ? s.decimate(ACCESS4) : decimateColumns(rows, from, to, x, ACCESS4, folded4);
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let k = 0; k < cols.count; k++) {
        if (cols.last[k] === 1 !== (pass === 0)) continue;
        const top = Math.round(y(cols.high[k]));
        const bottom = Math.round(y(cols.low[k]));
        if (!Number.isFinite(top) || !Number.isFinite(bottom)) continue;
        ctx.rect(cols.x[k], top, 1, Math.max(1, bottom - top));
      }
      ctx.fillStyle = pass === 0 ? yang : yin;
      ctx.fill();
    }
    return;
  }
  let wYin = Math.min(deviceWidth(o.yinWidth, s.pixelRatio), Math.max(1, Math.floor(s.barSpacing * 0.5)));
  if (wYin < 1) wYin = 1;
  let wYang = Math.min(deviceWidth(o.yangWidth, s.pixelRatio), Math.max(wYin, Math.floor(s.barSpacing * 0.75)));
  wYang = Math.max(wYin, wYin + 2 * Math.round((wYang - wYin) / 2));
  ctx.lineJoin = "miter";
  ctx.miterLimit = 10;
  ctx.lineCap = "butt";
  ctx.setLineDash([]);
  for (let pass = 0; pass < 2; pass++) {
    const wantYang = pass === 0;
    ctx.beginPath();
    let pen = false;
    const piece = (isYang, x0, y0, x1, y1) => {
      if (isYang !== wantYang) {
        pen = false;
        return;
      }
      if (!pen) {
        ctx.moveTo(x0, y0);
        pen = true;
      }
      ctx.lineTo(x1, y1);
    };
    for (let i = from; i <= to; i++) {
      const r = rows[i];
      if (!r) {
        pen = false;
        continue;
      }
      const own = r.close >= r.open;
      const sy = r.startYang ?? own;
      const ey = r.endYang ?? own;
      const cx = snap2(x(i), wYin);
      const yo = snap2(y(r.open), wYin);
      const yc = snap2(y(r.close), wYin);
      if (!Number.isFinite(cx) || !Number.isFinite(yo) || !Number.isFinite(yc)) {
        pen = false;
        continue;
      }
      if (r.flipAt !== void 0 && r.flipAt !== null) {
        const yf = snap2(y(r.flipAt), wYin);
        if (Number.isFinite(yf)) {
          piece(sy, cx, yo, cx, yf);
          piece(ey, cx, yf, cx, yc);
        } else piece(ey, cx, yo, cx, yc);
      } else piece(ey, cx, yo, cx, yc);
      const next = i < to ? rows[i + 1] : null;
      if (next) piece(ey, cx, yc, snap2(x(i + 1), wYin), yc);
      else pen = false;
    }
    ctx.lineWidth = wantYang ? wYang : wYin;
    ctx.strokeStyle = wantYang ? yang : yin;
    ctx.stroke();
  }
}
function num3(row, key) {
  const v = row[key];
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new TypeError(`Chartist Lite: Kagi row needs a finite "${key}" (time ${JSON.stringify(row.time)})`);
  }
  return v;
}
var KagiSeries = {
  type: "kagi",
  defaults: { yangWidth: 3, yinWidth: 1.25 },
  normalize(input) {
    if (input.open === void 0 && input.close === void 0) return null;
    const open = num3(input, "open");
    const close = num3(input, "close");
    const row = { time: copyTime(input.time), open, close, high: Math.max(open, close), low: Math.min(open, close) };
    const h = input.high;
    const l = input.low;
    if (typeof h === "number" && Number.isFinite(h) && h > row.high) row.high = h;
    if (typeof l === "number" && Number.isFinite(l) && l < row.low) row.low = l;
    if (typeof input.startYang === "boolean") row.startYang = input.startYang;
    if (typeof input.endYang === "boolean") row.endYang = input.endYang;
    const f = input.flipAt;
    if (typeof f === "number" && Number.isFinite(f)) row.flipAt = f;
    return row;
  },
  value: (r) => r.close,
  low: (r) => r.low,
  high: (r) => r.high,
  lastValueColor: (r, o, c) => r.endYang ?? r.close >= r.open ? o.yangColor ?? c.up : o.yinColor ?? c.down,
  draw: drawKagi
};

// src/series/point-figure.ts
var ACCESS5 = {
  high: (r) => r.high,
  low: (r) => r.low,
  first: () => 0,
  last: (r) => r.up ? 1 : 0
};
var folded5 = createColumns();
var GLYPH_MIN = 5;
function pointFigureLayout(spacing, cellH) {
  if (!(spacing >= 3) || !(cellH > 0)) return { mode: "fold", gw: 0, gh: 0 };
  const gw = Math.min(spacing * 0.8, cellH * 1.25);
  const gh = Math.min(cellH * 0.8, spacing * 1.25);
  return Math.min(gw, gh) >= GLYPH_MIN ? { mode: "glyphs", gw, gh } : { mode: "bars", gw, gh };
}
function drawPointFigure(s) {
  const { ctx, rows, from, to, x, y, options: o, colors, pane } = s;
  const upC = o.upColor ?? colors.up;
  const downC = o.downColor ?? colors.down;
  const box = o.box > 0 && Number.isFinite(o.box) ? o.box : 1;
  let cellH = 0;
  for (let i = from; i <= to && cellH === 0; i++) {
    const r = rows[i];
    if (!r) continue;
    const h = Math.abs(y(r.low - box / 2) - y(r.low + box / 2));
    if (Number.isFinite(h)) cellH = h;
  }
  const L = pointFigureLayout(s.barSpacing, cellH);
  if (L.mode === "fold") {
    const cols = s.decimate ? s.decimate(ACCESS5) : decimateColumns(rows, from, to, x, ACCESS5, folded5);
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let k = 0; k < cols.count; k++) {
        if (cols.last[k] === 1 !== (pass === 0)) continue;
        const top = Math.round(y(cols.high[k] + box / 2));
        const bottom = Math.round(y(cols.low[k] - box / 2));
        if (!Number.isFinite(top) || !Number.isFinite(bottom)) continue;
        ctx.rect(cols.x[k], top, 1, Math.max(1, bottom - top));
      }
      ctx.fillStyle = pass === 0 ? upC : downC;
      ctx.fill();
    }
    return;
  }
  if (L.mode === "bars") {
    const bw = Math.max(1, Math.round(s.barSpacing * 0.6));
    const edge = hairline(s.pixelRatio);
    for (let pass = 0; pass < 2; pass++) {
      const wantUp = pass === 0;
      ctx.beginPath();
      for (let i = from; i <= to; i++) {
        const r = rows[i];
        if (!r || r.up !== wantUp) continue;
        const top = Math.round(y(r.high + box / 2));
        const bottom = Math.round(y(r.low - box / 2));
        if (!Number.isFinite(top) || !Number.isFinite(bottom)) continue;
        const left = Math.round(x(i) - bw / 2);
        const h = Math.max(1, bottom - top);
        ctx.rect(left, top, bw, h);
        if (!wantUp && bw > 2 * edge + 1 && h > 2 * edge + 1) ctx.rect(left + edge, top + edge, bw - 2 * edge, h - 2 * edge);
      }
      ctx.fillStyle = wantUp ? upC : downC;
      ctx.fill("evenodd");
    }
    return;
  }
  const rx = L.gw / 2;
  const ry = L.gh / 2;
  ctx.lineWidth = Math.max(1, Math.round(Math.min(L.gw, L.gh) * 0.12));
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
  ctx.setLineDash([]);
  const pad = L.gh + 2;
  const minY = pane.y - pad;
  const maxY = pane.y + pane.height + pad;
  for (let pass = 0; pass < 2; pass++) {
    const wantUp = pass === 0;
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const r = rows[i];
      if (!r || r.up !== wantUp) continue;
      const cx = x(i);
      const marks = Math.max(1, Math.round((r.high - r.low) / box) + 1);
      for (let k = 0; k < marks; k++) {
        const cy = y(r.low + k * box);
        if (!(cy > minY && cy < maxY)) continue;
        if (wantUp) {
          ctx.moveTo(cx - rx, cy - ry);
          ctx.lineTo(cx + rx, cy + ry);
          ctx.moveTo(cx + rx, cy - ry);
          ctx.lineTo(cx - rx, cy + ry);
        } else {
          ctx.moveTo(cx + rx, cy);
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        }
      }
    }
    ctx.strokeStyle = wantUp ? upC : downC;
    ctx.stroke();
  }
}
function num4(row, key) {
  const v = row[key];
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new TypeError(`Chartist Lite: point and figure row needs a finite "${key}" (time ${JSON.stringify(row.time)})`);
  }
  return v;
}
var PointFigureSeries = {
  type: "pointFigure",
  defaults: { box: 1 },
  normalize(input) {
    if (input.high === void 0 && input.low === void 0 && input.open === void 0 && input.close === void 0) return null;
    const high = num4(input, "high");
    const low = num4(input, "low");
    const hi = Math.max(high, low);
    const lo = Math.min(high, low);
    let up = true;
    let open = lo;
    let close = hi;
    if (typeof input.up === "boolean") up = input.up;
    else if (typeof input.open === "number" && typeof input.close === "number") up = input.close >= input.open;
    if (!up) {
      open = hi;
      close = lo;
    }
    return { time: copyTime(input.time), open, high: hi, low: lo, close, up };
  },
  value: (r) => r.close,
  // A column spans half a box beyond its end levels.
  low: (r, o) => r.low - (o && o.box > 0 ? o.box / 2 : 0),
  high: (r, o) => r.high + (o && o.box > 0 ? o.box / 2 : 0),
  lastValueColor: (r, o, c) => r.up ? o.upColor ?? c.up : o.downColor ?? c.down,
  draw: drawPointFigure
};

// src/transforms/chart-types.ts
var num5 = (key, label, def, min, max) => {
  const i = { key, label, type: "number", default: def };
  if (min !== void 0) i.min = min;
  if (max !== void 0) i.max = max;
  return i;
};
var series = (id, name, inputs = []) => ({ id, name, kind: "series", irregularTime: false, inputs });
var transform = (id, name, irregularTime, inputs = []) => ({ id, name, kind: "transform", irregularTime, inputs });
var CHART_TYPES = [
  series("candles", "Candles"),
  series("hollow", "Hollow candles"),
  series("bars", "Bars"),
  series("highLow", "High-low"),
  series("line", "Line"),
  series("stepLine", "Step line"),
  series("area", "Area"),
  series("hlcArea", "HLC area"),
  series("baseline", "Baseline", [num5("base", "Base price (0 = first close)", 0, 0)]),
  series("columns", "Columns"),
  transform("heikinAshi", "Heikin Ashi", false),
  transform("renko", "Renko", true, [num5("brick", "Brick size (0 = automatic)", 0, 0)]),
  transform("lineBreak", "Line break", true, [num5("lines", "Lines", 3, 1, 10)]),
  transform("kagi", "Kagi", true, [num5("reversal", "Reversal (%)", 4, 0.1, 50)]),
  transform("pointFigure", "Point & figure", true, [num5("box", "Box size (0 = automatic)", 0, 0), num5("reversal", "Reversal (boxes)", 3, 1, 9)]),
  transform("rangeBars", "Range bars", true, [num5("range", "Range (0 = automatic)", 0, 0)])
];
function chartType(id) {
  for (const t of CHART_TYPES) if (t.id === id) return t;
  return void 0;
}
function cleanRows(rows) {
  let out = null;
  let prev = -Infinity;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const t = r && typeof r === "object" && timeOk(r.time) ? timeNum(r.time) : NaN;
    if (t > prev) {
      if (out) out.push(r);
      prev = t;
      continue;
    }
    if (!out) out = rows.slice(0, i);
    if (t === prev && t === t) out[out.length - 1] = r;
  }
  return out ?? rows;
}
var ws = (r) => ({ time: r.time });
function mapRows(rows, f) {
  const out = new Array(rows.length);
  for (let i = 0; i < rows.length; i++) out[i] = f(rows[i]) ?? ws(rows[i]);
  return out;
}
var ohlc = (r) => isNum(r.open) && isNum(r.high) && isNum(r.low) && isNum(r.close) ? { time: r.time, open: r.open, high: r.high, low: r.low, close: r.close } : null;
function hlc(r) {
  return isNum(r.high) && isNum(r.low) && isNum(r.close) ? { time: r.time, high: r.high, low: r.low, close: r.close } : null;
}
function valueRow(r) {
  const v = priceOf(r, "close");
  return v === v ? { time: r.time, value: v } : null;
}
function percentOf(spec) {
  return typeof spec === "number" ? spec > 0 ? { percent: spec } : void 0 : spec;
}
function toBricks(rows, extra, calendar) {
  if (!calendar) return { data: rows, info: { ...extra, shifted: 0 } };
  const spread = spreadTimes(rows);
  let shifted = 0;
  for (let i = 0; i < spread.length; i++) if (spread[i] !== rows[i]) shifted++;
  return { data: spread, info: { ...extra, shifted } };
}
function applyChartType(id, rows, options = {}) {
  const type = chartType(id);
  if (!type) throw new TypeError(`Chartist Lite: unknown chart type "${String(id)}"; use one of CHART_TYPES' ids`);
  const clean = cleanRows(rows);
  const extra = options.series;
  const make = (definition, data, own = {}, info) => {
    const res = { definition, data, options: extra ? { ...own, ...extra } : own };
    if (info) res.info = info;
    return res;
  };
  const source = options.source ?? "close";
  const cal = !!options.calendarTime;
  const brick = (definition, rows2, extra2, own) => {
    const { data, info } = toBricks(rows2, extra2, cal);
    return make(cal ? definition : ordinalSeries(definition), data, own, info);
  };
  switch (id) {
    case "candles":
      return make(CandlestickSeries, mapRows(clean, ohlc));
    case "hollow":
      return make(HollowCandlestickSeries, mapRows(clean, ohlc));
    case "bars":
      return make(BarSeries, mapRows(clean, ohlc));
    case "highLow":
      return make(HighLowSeries, mapRows(clean, (r) => isNum(r.high) && isNum(r.low) ? isNum(r.open) && isNum(r.close) ? { time: r.time, high: r.high, low: r.low, open: r.open, close: r.close } : { time: r.time, high: r.high, low: r.low } : null));
    case "line":
      return make(LineSeries, mapRows(clean, valueRow));
    case "stepLine":
      return make(StepLineSeries, mapRows(clean, valueRow));
    case "area":
      return make(AreaSeries, mapRows(clean, valueRow));
    case "hlcArea":
      return make(HlcAreaSeries, mapRows(clean, hlc));
    case "baseline": {
      const data = mapRows(clean, valueRow);
      let base = options.base !== void 0 && isNum(options.base) && options.base > 0 ? options.base : NaN;
      if (base !== base) {
        for (const d of data) if (typeof d.value === "number") {
          base = d.value;
          break;
        }
      }
      return make(BaselineSeries, data, base === base ? { baseValue: base } : {});
    }
    case "columns":
      return make(ColumnSeries, mapRows(clean, (r) => {
        const v = priceOf(r, "close");
        if (v !== v) return null;
        return isNum(r.open) ? { time: r.time, value: v, up: v >= r.open } : { time: r.time, value: v };
      }));
    case "heikinAshi":
      return make(CandlestickSeries, heikinAshi(clean));
    case "renko": {
      const res = renko(clean, { brick: options.brick, source });
      return brick(CandlestickSeries, res.rows, { brick: res.brick });
    }
    case "lineBreak": {
      const res = lineBreak(clean, { lines: options.lines, source });
      return brick(CandlestickSeries, res.rows, { lines: res.lines });
    }
    case "rangeBars": {
      const res = rangeBars(clean, { range: options.range, source });
      return brick(CandlestickSeries, res.rows, { range: res.range });
    }
    case "kagi": {
      const res = kagi(clean, { reversal: percentOf(options.reversal), source });
      return brick(KagiSeries, res.rows, { reversal: res.reversal, reversalMode: res.mode });
    }
    case "pointFigure": {
      const rev = typeof options.reversal === "number" ? options.reversal : void 0;
      const res = pointFigure(clean, { box: options.box, reversal: rev, source });
      return brick(PointFigureSeries, res.rows, { box: res.box, reversal: res.reversal }, { box: res.box });
    }
  }
}

export {
  autoBoxSize,
  measureSize,
  resolveSize,
  spreadTimes,
  renko,
  createRenko,
  lineBreak,
  createLineBreak,
  rangeBars,
  createRangeBars,
  kagi,
  pointFigure,
  BRICK_MONTH_OPEN_DAYS,
  brickTickText,
  BRICK_AXIS,
  ordinalSeries,
  applyDelta,
  HollowCandlestickSeries,
  StepLineSeries,
  HlcAreaSeries,
  ColumnSeries,
  HighLowSeries,
  KagiSeries,
  pointFigureLayout,
  PointFigureSeries,
  CHART_TYPES,
  chartType,
  cleanRows,
  applyChartType
};
