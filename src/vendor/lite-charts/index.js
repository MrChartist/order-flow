/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts | built files joined into one, otherwise unchanged */

// ../mrchartist/lite_charts/dist/chunks/chunk-AJ5TFO3K.js
var MINUS_SIGN = "\u2212";
function withMinus(text) {
  if (text.charCodeAt(0) !== 45) return text;
  const body = text.slice(1);
  return /[1-9]/.test(body) ? MINUS_SIGN + body : body;
}
function formatPrice(value, precision) {
  if (!Number.isFinite(value)) return "";
  const p = Math.max(0, Math.min(10, Math.round(precision)));
  return withMinus(value.toFixed(p));
}
function formatPercent(value, precision) {
  if (!Number.isFinite(value)) return "";
  const body = Math.abs(value).toFixed(Math.max(0, Math.min(10, Math.round(precision))));
  const zero = !/[1-9]/.test(body);
  return `${zero ? "" : value < 0 ? MINUS_SIGN : "+"}${body}%`;
}
function precisionOfMinMove(minMove) {
  if (!(minMove > 0) || !Number.isFinite(minMove)) return 2;
  for (let d = 0; d <= 10; d++) {
    const scaled = minMove * Math.pow(10, d);
    if (Math.abs(scaled - Math.round(scaled)) < 1e-9) return d;
  }
  return 10;
}
var MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
var WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var pad2 = (n) => n < 10 ? `0${n}` : String(n);
function formatClock(hour, minute, hours12 = false) {
  if (!hours12) return `${pad2(hour)}:${pad2(minute)}`;
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h}:${pad2(minute)} ${hour < 12 ? "AM" : "PM"}`;
}
function formatDayMonth(month, day, order = "day-month") {
  const m = MONTH_NAMES[month - 1] ?? "";
  return order === "month-day" ? `${m} ${day}` : `${day} ${m}`;
}
var formatMonth = (month) => MONTH_NAMES[month - 1] ?? "";
function formatStamp(f, kind, opts = {}) {
  const month = MONTH_NAMES[f.month - 1] ?? "";
  if (kind === "yearly") return String(f.year);
  if (kind === "monthly") return `${month} ${f.year}`;
  const date = opts.dateOrder === "month-day" ? `${month} ${pad2(f.day)} ${f.year}` : `${pad2(f.day)} ${month} ${f.year}`;
  const stamp = `${WEEKDAY_NAMES[f.weekday]} ${date}`;
  return kind === "intraday" ? `${stamp} ${formatClock(Math.floor(f.minute / 60), f.minute % 60, opts.hours12)}` : stamp;
}
function resolvePriceFormat(given) {
  const p = typeof given?.precision === "number" && Number.isFinite(given.precision) && given.precision >= 0 ? Math.min(10, Math.round(given.precision)) : NaN;
  const m = typeof given?.minMove === "number" && Number.isFinite(given.minMove) && given.minMove > 0 ? given.minMove : NaN;
  if (!Number.isNaN(p) && !Number.isNaN(m)) return { precision: p, minMove: m };
  if (!Number.isNaN(m)) return { precision: precisionOfMinMove(m), minMove: m };
  if (!Number.isNaN(p)) return { precision: p, minMove: Math.pow(10, -p) };
  return { precision: 2, minMove: 0.01 };
}
var lightTheme = {
  background: "#FFFFFF",
  text: "#1D1D1F",
  mutedText: "#6E6E73",
  grid: "rgba(60, 60, 67, 0.07)",
  paneSeparator: "rgba(60, 60, 67, 0.16)",
  crosshair: "rgba(60, 60, 67, 0.45)",
  tagBackground: "#1D1D1F",
  tagText: "#FFFFFF",
  up: "#26A148",
  down: "#E0262F",
  upText: "#1E7E37",
  downText: "#C8161F",
  volume: "rgba(60, 60, 67, 0.16)",
  line: "#0066CC",
  focusRing: "#0066CC"
};
var darkTheme = {
  background: "#141414",
  text: "#F5F5F7",
  mutedText: "#98989D",
  grid: "rgba(235, 235, 245, 0.07)",
  paneSeparator: "rgba(235, 235, 245, 0.16)",
  crosshair: "rgba(235, 235, 245, 0.42)",
  tagBackground: "#F5F5F7",
  tagText: "#1D1D1F",
  up: "#2FBE57",
  down: "#F2473D",
  upText: "#30D158",
  downText: "#FF6961",
  volume: "rgba(235, 235, 245, 0.18)",
  line: "#0A84FF",
  focusRing: "#0A84FF"
};
function readableTextOn(fill) {
  const rgb = parseColor(fill);
  if (!rgb) return "#FFFFFF";
  const lum = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const l = 0.2126 * lum(rgb[0]) + 0.7152 * lum(rgb[1]) + 0.0722 * lum(rgb[2]);
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.05 ? "#FFFFFF" : "#000000";
}
function parseColor(c) {
  const s = c.trim();
  if (s[0] === "#") {
    const h = s.slice(1);
    if (h.length === 3 || h.length === 4) return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)];
    if (h.length === 6 || h.length === 8) return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    return null;
  }
  const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function deviceWidth(cssWidth, ratio) {
  return Math.max(1, Math.round(cssWidth * ratio));
}
function crispCoord(cssValue, width, ratio) {
  const d = cssValue * ratio;
  return width % 2 === 1 ? Math.floor(d) + 0.5 : Math.round(d);
}
function hairline(ratio) {
  return Number.isFinite(ratio) && ratio >= 2 ? Math.floor(ratio) : 1;
}
var COLUMN_MODE_BELOW = 3;
function candleLayout(spacingDev, ratio) {
  const s = Number.isFinite(spacingDev) && spacingDev > 0 ? spacingDev : 0;
  if (s < COLUMN_MODE_BELOW) return { mode: "columns", body: 1, wick: 1 };
  const gap = Math.max(1, Math.round(s * 0.3));
  let body = Math.max(1, Math.floor(s) - gap);
  const wick = Math.max(1, Math.min(hairline(ratio), Math.floor(body / 3)));
  if ((body - wick) % 2 !== 0) body -= 1;
  return { mode: "bars", body: Math.max(1, body), wick };
}

// ../mrchartist/lite_charts/dist/chunks/chunk-GX3DWRXR.js
var MINUTE_MS = 6e4;
var DAY_MS = 864e5;
var BLOCK_HOURS = 4096;
var SAMPLE_HOURS = 168;
var tables = /* @__PURE__ */ new Map();
function isValidTimeZone(tz) {
  if (tz === "UTC") return true;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
function localTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}
function tableFor(tz) {
  let t = tables.get(tz);
  if (!t) {
    const fixed = tz === "UTC" || tz === "Etc/UTC" || tz === "GMT" ? 0 : NaN;
    t = {
      tz,
      fixed,
      blocks: /* @__PURE__ */ new Map(),
      runFrom: 0,
      runTo: -1,
      runOffset: 0,
      fmt: Number.isNaN(fixed) ? new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        hourCycle: "h23",
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric"
      }) : null
    };
    tables.set(tz, t);
  }
  return t;
}
function intlOffsetAtMinute(t, minute) {
  const start = minute * MINUTE_MS;
  let year = 1970, month = 1, day = 1, h = 0, m = 0, s = 0;
  for (const part of t.fmt.formatToParts(start)) {
    const v = Number(part.value);
    switch (part.type) {
      case "year":
        year = v;
        break;
      case "month":
        month = v;
        break;
      case "day":
        day = v;
        break;
      case "hour":
        h = v;
        break;
      case "minute":
        m = v;
        break;
      case "second":
        s = v;
        break;
      default:
        break;
    }
  }
  return Date.UTC(year, month - 1, day, h, m, s) - start;
}
var intlOffsetAtHour = (t, hour) => intlOffsetAtMinute(t, hour * 60);
function buildBlock(t, block) {
  const first = block * BLOCK_HOURS;
  const last = first + BLOCK_HOURS - 1;
  const starts = [first * 60];
  const offsets = [intlOffsetAtHour(t, first)];
  let lo = first;
  let loOff = offsets[0];
  for (let probe = Math.min(last, first + SAMPLE_HOURS); ; probe = Math.min(last, probe + SAMPLE_HOURS)) {
    const probeOff = intlOffsetAtHour(t, probe);
    while (loOff !== probeOff) {
      let l = lo;
      let r = probe;
      while (r - l > 1) {
        const mid = Math.floor((l + r) / 2);
        if (intlOffsetAtHour(t, mid) === loOff) l = mid;
        else r = mid;
      }
      let ml = l * 60;
      let mr = r * 60;
      while (mr - ml > 1) {
        const mid = Math.floor((ml + mr) / 2);
        if (intlOffsetAtMinute(t, mid) === loOff) ml = mid;
        else mr = mid;
      }
      lo = r;
      loOff = intlOffsetAtHour(t, r);
      starts.push(mr);
      offsets.push(intlOffsetAtMinute(t, mr));
      if (offsets[offsets.length - 1] !== loOff) {
        starts.push(r * 60);
        offsets.push(loOff);
      }
    }
    lo = probe;
    loOff = probeOff;
    if (probe === last) break;
  }
  return { starts, offsets };
}
function zoneOffsetMs(tz, epochMs) {
  const t = tableFor(tz);
  if (!Number.isNaN(t.fixed)) return t.fixed;
  const minute = Math.floor(epochMs / MINUTE_MS);
  if (minute >= t.runFrom && minute < t.runTo) return t.runOffset;
  if (!Number.isFinite(minute)) return 0;
  const b = Math.floor(minute / 60 / BLOCK_HOURS);
  let block = t.blocks.get(b);
  if (!block) {
    try {
      block = buildBlock(t, b);
    } catch {
      return 0;
    }
    t.blocks.set(b, block);
  }
  const { starts, offsets } = block;
  let k = starts.length - 1;
  while (k > 0 && starts[k] > minute) k--;
  t.runFrom = starts[k];
  t.runTo = k + 1 < starts.length ? starts[k + 1] : (b + 1) * BLOCK_HOURS * 60;
  t.runOffset = offsets[k];
  return offsets[k];
}
function zoneDayNumber(tz, epochMs) {
  return Math.floor((epochMs + zoneOffsetMs(tz, epochMs)) / DAY_MS);
}
function zoneMinuteOfDay(tz, epochMs) {
  const shifted = epochMs + zoneOffsetMs(tz, epochMs);
  return Math.floor((shifted - Math.floor(shifted / DAY_MS) * DAY_MS) / MINUTE_MS);
}
function daysFromCivil(year, month, day) {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468;
}
function civilKeyFromDays(dayNum) {
  const z = dayNum + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  const year = yoe + era * 400 + (month <= 2 ? 1 : 0);
  return year * 1e4 + month * 100 + day;
}
function weekdayOfDay(dayNum) {
  return ((dayNum + 4) % 7 + 7) % 7;
}
function weekKeyOfDay(dayNum) {
  return dayNum - (weekdayOfDay(dayNum) + 6) % 7;
}
var DAY_S = 86400;
var DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
function isBusinessDayInput(time) {
  return typeof time !== "number";
}
function timeToSeconds(time) {
  if (typeof time === "number") {
    if (!Number.isFinite(time)) throw new TypeError(`Chartist Lite: time must be a finite number of seconds, got ${String(time)}`);
    return time;
  }
  if (typeof time === "string") {
    const m = DATE_RE.exec(time);
    if (!m) throw new TypeError(`Chartist Lite: a time string must be YYYY-MM-DD, got "${time}"`);
    return businessDayToSeconds({ year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) });
  }
  if (time && typeof time === "object") return businessDayToSeconds(time);
  throw new TypeError(`Chartist Lite: unsupported time value ${String(time)}`);
}
function businessDayToSeconds(d) {
  const { year, month, day } = d;
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new TypeError(`Chartist Lite: invalid business day ${JSON.stringify(d)}`);
  }
  const days = daysFromCivil(year, month, day);
  if (civilKeyFromDays(days) !== year * 1e4 + month * 100 + day) {
    throw new TypeError(`Chartist Lite: ${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")} is not a real date`);
  }
  return days * DAY_S;
}
function inferTimeKind(times, count, ordinal = false) {
  const gaps = [];
  for (let i = Math.max(1, count - 256); i < count; i++) {
    const g = times[i] - times[i - 1];
    if (g > 0) gaps.push(g);
  }
  if (!gaps.length) return "daily";
  gaps.sort((a, b) => a - b);
  const median = gaps[ordinal ? 0 : gaps.length >> 1];
  if (median < DAY_S * 0.9) return "intraday";
  if (median < DAY_S * 5) return "daily";
  if (median < DAY_S * 20) return "weekly";
  if (median < DAY_S * 200) return "monthly";
  return "yearly";
}
function copyTime(time) {
  return typeof time === "object" && time !== null ? { year: time.year, month: time.month, day: time.day } : time;
}

// ../mrchartist/lite_charts/dist/chunks/chunk-GLBCZE4Y.js
var NO_LABELS = [];
var STYLES = ["solid", "dashed", "dotted"];
function mergePriceLineOptions(base, patch) {
  const out = { ...base };
  if (patch.price !== void 0) {
    if (typeof patch.price !== "number" || !Number.isFinite(patch.price)) throw new TypeError('Chartist Lite: price line "price" must be a finite number');
    out.price = patch.price;
  }
  if (patch.lineWidth !== void 0) {
    if (typeof patch.lineWidth !== "number" || !(patch.lineWidth > 0) || !Number.isFinite(patch.lineWidth)) throw new TypeError('Chartist Lite: price line "lineWidth" must be a number above 0');
    out.lineWidth = patch.lineWidth;
  }
  if (patch.lineStyle !== void 0) {
    if (!STYLES.includes(patch.lineStyle)) throw new TypeError('Chartist Lite: price line "lineStyle" must be "solid", "dashed" or "dotted"');
    out.lineStyle = patch.lineStyle;
  }
  if (patch.color !== void 0) out.color = patch.color;
  if (patch.title !== void 0) out.title = String(patch.title);
  if (patch.axisLabelVisible !== void 0) out.axisLabelVisible = !!patch.axisLabelVisible;
  return out;
}
function dashPattern(style, w) {
  if (style === "dashed") return [w * 4 + 2, w * 3 + 2];
  if (style === "dotted") return [w, w + 2];
  return [];
}
function createPriceLine(series, options) {
  let opts = mergePriceLineOptions(
    { price: NaN, lineWidth: 1, lineStyle: "dashed", title: "", axisLabelVisible: true },
    options
  );
  if (!Number.isFinite(opts.price)) throw new TypeError('Chartist Lite: createPriceLine needs a finite "price"');
  let host = null;
  let attached = true;
  const primitive = {
    zOrder: "normal",
    attached(h) {
      host = h;
    },
    detached() {
      host = null;
    },
    draw(s) {
      const y = s.priceToY(opts.price);
      if (y === null) return;
      const { ctx, pane, pixelRatio: r } = s;
      const color = opts.color ?? s.colors.line;
      const w = deviceWidth(opts.lineWidth, r);
      const yc = crispCoord(y, w, r) / r;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = w / r;
      ctx.setLineDash(dashPattern(opts.lineStyle, w).map((d) => d / r));
      ctx.beginPath();
      ctx.moveTo(pane.x, yc);
      ctx.lineTo(pane.x + pane.width, yc);
      ctx.stroke();
      ctx.restore();
      if (opts.title) {
        const size = Math.max(12, s.fontSize);
        ctx.save();
        ctx.font = `500 ${size}px ${s.fontFamily}`;
        ctx.textBaseline = "middle";
        ctx.textAlign = "right";
        const tw = ctx.measureText(opts.title).width;
        const right = pane.x + pane.width - 6;
        const ty = yc - size / 2 - 4;
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = s.colors.background;
        ctx.fillRect(right - tw - 4, ty - size / 2 - 1, tw + 8, size + 2);
        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
        ctx.fillText(opts.title, right, ty);
        ctx.restore();
      }
    },
    priceAxisLabels(colors) {
      return opts.axisLabelVisible ? [{ price: opts.price, color: opts.color ?? colors.line }] : NO_LABELS;
    }
  };
  series.attachPrimitive(primitive);
  return {
    applyOptions(patch) {
      opts = mergePriceLineOptions(opts, patch);
      host?.requestUpdate();
    },
    options: () => ({ ...opts }),
    remove() {
      if (!attached) return;
      attached = false;
      series.detachPrimitive(primitive);
    }
  };
}
var DAY_MS2 = 864e5;
function parseSpan(s) {
  if (typeof s === "string") {
    const t = s.trim().toUpperCase();
    if (t === "YTD" || t === "ALL") return { unit: t, n: 1 };
    const m = /^(\d{1,4})\s*([DWMY])$/.exec(t);
    return m && +m[1] > 0 ? { unit: m[2], n: +m[1] } : null;
  }
  if (!s || typeof s !== "object") return null;
  for (const [k, unit] of [["days", "D"], ["weeks", "W"], ["months", "M"], ["years", "Y"]]) {
    const n = s[k];
    if (typeof n === "number" && n > 0 && Number.isFinite(n)) return { unit, n: Math.ceil(n) };
  }
  return null;
}
function localMidnight(tz, days) {
  const local = days * DAY_MS2;
  let t = local - zoneOffsetMs(tz, local - zoneOffsetMs(tz, local));
  if (zoneDayNumber(tz, t) < days) t += 36e5;
  return Math.round(t / 1e3);
}
function spanStartDay(span, day) {
  if (span.unit === "ALL") return null;
  if (span.unit === "D") return day - (span.n - 1);
  if (span.unit === "W") return day - 7 * span.n;
  const key = civilKeyFromDays(day);
  const y = Math.floor(key / 1e4), m = Math.floor(key / 100) % 100, d = key % 100;
  if (span.unit === "YTD") return daysFromCivil(y, 1, 1);
  const mi = y * 12 + (m - 1) - (span.unit === "M" ? span.n : 12 * span.n);
  const y2 = Math.floor(mi / 12), m2 = mi - y2 * 12 + 1;
  const len = daysFromCivil(m2 === 12 ? y2 + 1 : y2, m2 === 12 ? 1 : m2 + 1, 1) - daysFromCivil(y2, m2, 1);
  return daysFromCivil(y2, m2, Math.min(d, len));
}
function spanStart(span, lastSec, tz) {
  const start = spanStartDay(span, zoneDayNumber(tz, lastSec * 1e3));
  return start === null ? -Infinity : localMidnight(tz, start);
}
function spanFirstIndex(span, times, count, tz) {
  if (count <= 0 || span.unit === "ALL") return 0;
  if (span.unit === "D") {
    let seen = 0, prev = NaN, i = count - 1;
    for (; i >= 0; i--) {
      const dn = zoneDayNumber(tz, times[i] * 1e3);
      if (dn !== prev) {
        if (++seen > span.n) return i + 1;
        prev = dn;
      }
    }
    return 0;
  }
  const start = spanStart(span, times[count - 1], tz);
  let lo = 0, hi = count;
  while (lo < hi) {
    const mid = lo + hi >>> 1;
    if (times[mid] < start) lo = mid + 1;
    else hi = mid;
  }
  return Math.min(lo, count - 1);
}

// ../mrchartist/lite_charts/dist/chunks/chunk-L24W4VOC.js
var BASE_RESET = {
  margin: "0",
  padding: "0",
  border: "0",
  "border-radius": "0",
  "box-sizing": "border-box",
  "max-width": "none",
  "max-height": "none",
  "min-width": "0",
  "min-height": "0",
  float: "none",
  transform: "none",
  filter: "none",
  opacity: "1",
  background: "none",
  "box-shadow": "none",
  outline: "none",
  "text-decoration": "none",
  "text-transform": "none",
  "letter-spacing": "normal",
  "line-height": "normal",
  visibility: "visible"
};
function css(el, props) {
  for (const k of Object.keys(props)) el.style.setProperty(k, props[k], "important");
}
function cssReset(el, props = {}) {
  css(el, BASE_RESET);
  css(el, props);
}

// ../mrchartist/lite_charts/dist/chunks/chunk-CFFSPEQT.js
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
  const grow2 = (a, make) => {
    const b = make(cap);
    b.set(a);
    return b;
  };
  c.x = grow2(c.x, (n2) => new Float64Array(n2));
  c.high = grow2(c.high, (n2) => new Float64Array(n2));
  c.low = grow2(c.low, (n2) => new Float64Array(n2));
  c.first = grow2(c.first, (n2) => new Float64Array(n2));
  c.last = grow2(c.last, (n2) => new Float64Array(n2));
  c.rows = grow2(c.rows, (n2) => new Int32Array(n2));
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
        const ym2 = (yh + yl) / 2;
        if (!pen) {
          ctx.moveTo(cx, ym2);
          pen = true;
        } else ctx.lineTo(cx, ym2);
        prevY2 = ym2;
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

// ../mrchartist/lite_charts/dist/chunks/chunk-QXE65B5W.js
var SYSTEM_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
var MIN_FONT_SIZE = 12;
function defaultChartOptions() {
  return {
    width: 0,
    height: 0,
    autoSize: true,
    theme: "light",
    colors: {},
    fontFamily: SYSTEM_FONT,
    fontSize: 12,
    grid: { vertLines: false, horzLines: true },
    crosshair: { mode: "normal", labels: true },
    timeScale: { barSpacing: 8, minBarSpacing: 0.5, maxBarSpacing: 64, rightOffset: 2, visible: true, timeZone: "UTC" },
    rightPriceScale: { mode: "linear", autoScale: true, scaleMargins: { top: 0.1, bottom: 0.1 }, visible: true },
    leftPriceScale: { mode: "linear", autoScale: true, scaleMargins: { top: 0.1, bottom: 0.1 }, visible: true },
    localization: { hours12: false, dateOrder: "day-month", noDataText: "No data" },
    interaction: { wheelZoom: "auto", dragPan: true, pinchZoom: true, kinetic: true, keyboard: true, doubleClickReset: true },
    attribution: { visible: true, position: "axis-corner" },
    legend: { visible: true },
    ariaLabel: "Price chart",
    ariaDescription: "Left and right arrows pan, plus and minus zoom, Home and End jump to the first and last bar. Press Enter to inspect bars one at a time with the arrow keys; Escape stops."
  };
}
function isPlainObject(v) {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === null || Object.getPrototypeOf(proto) === null;
}
function mergeInto(target, patch) {
  if (!isPlainObject(patch)) return target;
  const t = target;
  for (const key of Object.keys(patch)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    const v = patch[key];
    if (v === void 0) continue;
    if (typeof v === "number" && !Number.isFinite(v)) continue;
    if (isPlainObject(v) && isPlainObject(t[key])) mergeInto(t[key], v);
    else t[key] = isPlainObject(v) ? mergeInto({}, v) : v;
  }
  return target;
}
function touchActionFor(o) {
  if (o.dragPan && o.pinchZoom) return "pan-y";
  if (o.dragPan) return "pan-y pinch-zoom";
  if (o.pinchZoom) return "pan-x pan-y";
  return "auto";
}
function allocCalendar(cap) {
  return {
    ok: new Uint8Array(cap),
    year: new Int32Array(cap),
    month: new Uint8Array(cap),
    day: new Uint8Array(cap),
    dayNum: new Int32Array(cap),
    minute: new Int16Array(cap)
  };
}
var TimeIndex = class {
  constructor() {
    this.times = new Float64Array(16);
    this.count = 0;
    this.cal = allocCalendar(16);
    this.kind = "daily";
    this.dayStarts = new Int32Array(16);
    this.dayStartCount = 0;
    this.monthStarts = new Int32Array(16);
    this.monthStartCount = 0;
    this.businessDays = false;
    this.ordinal = false;
    this.minGap = Infinity;
    this.zone = "UTC";
  }
  /** Set the display zone; returns true when it changed (the calendar is re-read). */
  setZone(tz) {
    if (tz === this.zone) return false;
    this.zone = tz;
    this.readCalendar(0, this.count);
    return true;
  }
  displayZone() {
    return this.businessDays ? "UTC" : this.zone;
  }
  /**
   * Replace the union with the merge of these sorted lists (each strictly ascending). Ordinal: the first list's times
   * as they are, one slot per row (non-decreasing, repeats kept).
   */
  rebuild(lists, businessDays, ordinal = false) {
    let total = 0;
    for (const l of lists) total += l.count;
    const all = new Float64Array(total);
    let k = 0;
    for (const l of lists) for (let i = 0; i < l.count; i++) all[k++] = l.times[i];
    let n = total;
    if (!ordinal) {
      all.sort();
      n = 0;
      for (let i = 0; i < total; i++) if (i === 0 || all[i] !== all[i - 1]) all[n++] = all[i];
    }
    this.ensure(n);
    this.times.set(all.subarray(0, n));
    this.count = n;
    this.businessDays = businessDays;
    this.ordinal = ordinal;
    this.minGap = Infinity;
    for (let i = 1; i < n; i++) this.gap(i);
    this.kind = inferTimeKind(this.times, n, ordinal);
    this.readCalendar(0, n);
  }
  gap(i) {
    const g = this.times[i] - this.times[i - 1];
    if (g > 0 && g < this.minGap) this.minGap = g;
  }
  /** Add a time after the last one (ordinal: at or after it). O(1) amortised. */
  append(t) {
    this.ensure(this.count + 1);
    this.times[this.count] = t;
    this.readCalendar(this.count, this.count + 1);
    this.count++;
    if (this.count > 1) this.gap(this.count - 1);
    if (this.count <= 3 || (this.count & 63) === 0) this.kind = inferTimeKind(this.times, this.count, this.ordinal);
    return this.count - 1;
  }
  /** Keep the first `n` slots (ordinal rows removed from the end). O(removed). */
  truncate(n) {
    if (n >= this.count) return;
    this.count = Math.max(0, n);
    while (this.dayStartCount && this.dayStarts[this.dayStartCount - 1] >= this.count) this.dayStartCount--;
    while (this.monthStartCount && this.monthStarts[this.monthStartCount - 1] >= this.count) this.monthStartCount--;
  }
  /** Index of exact time `t` (the first slot holding it), or -1. */
  indexOf(t) {
    const i = this.lowerBound(t);
    return i < this.count && this.times[i] === t ? i : -1;
  }
  /** First index whose time is >= t (`upper`: > t); count when none. */
  lowerBound(t, upper = false) {
    let lo = 0;
    let hi = this.count;
    while (lo < hi) {
      const mid = lo + hi >>> 1;
      if (this.times[mid] < t || upper && this.times[mid] === t) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  /** Width of the virtual-time span the bricks of one time share (ordinal), else `step`. */
  span(step) {
    return this.minGap < Infinity ? this.minGap : step();
  }
  /** Virtual time of slot k (its time in calendar mode). */
  vt(k, step) {
    const t = this.times[k];
    const j = this.ordinal ? k - this.lowerBound(t) : 0;
    return j ? t + this.span(step) * j / (j + 1) : t;
  }
  /**
   * Time (seconds) at a fractional logical index: interpolated between slots, extrapolated by `step` per slot past
   * either end (`step` is asked only then). Ordinal slots use their virtual times (file header). Null with no data or a non-finite index.
   */
  timeOf(l, step) {
    const n = this.count;
    if (!n || !Number.isFinite(l)) return null;
    if (l <= 0) return this.times[0] + l * step();
    if (l >= n - 1) return this.vt(n - 1, step) + (l - n + 1) * step();
    const k = Math.floor(l);
    const a = this.vt(k, step);
    return a + (l - k) * (this.vt(k + 1, step) - a);
  }
  /** Inverse of `timeOf`: an exact time gives the first slot holding it. Null with no data or a non-finite time. */
  logicalOf(t, step) {
    const n = this.count;
    if (!n || !Number.isFinite(t)) return null;
    const i = this.lowerBound(t, true) - 1;
    if (i < 0) return (t - this.times[0]) / step();
    const a = this.ordinal ? this.lowerBound(this.times[i]) : i;
    const x = t - this.times[i];
    if (!x) return a;
    const s = this.span(step);
    let k = x >= s || a === i ? i : Math.min(i, a + Math.floor(x / (s - x)));
    while (k > a && this.vt(k, step) > t) k--;
    const v = this.vt(k, step);
    return k >= n - 1 ? k + (t - v) / step() : k + (t - v) / (this.vt(k + 1, step) - v);
  }
  ensure(n) {
    if (n <= this.times.length) return;
    let cap = this.times.length;
    while (cap < n) cap *= 2;
    const times = new Float64Array(cap);
    times.set(this.times.subarray(0, this.count));
    this.times = times;
    const old = this.cal;
    const cal = allocCalendar(cap);
    cal.ok.set(old.ok.subarray(0, this.count));
    cal.year.set(old.year.subarray(0, this.count));
    cal.month.set(old.month.subarray(0, this.count));
    cal.day.set(old.day.subarray(0, this.count));
    cal.dayNum.set(old.dayNum.subarray(0, this.count));
    cal.minute.set(old.minute.subarray(0, this.count));
    this.cal = cal;
  }
  pushStart(day, slot) {
    if (day) {
      if (this.dayStartCount >= this.dayStarts.length) this.dayStarts = grow(this.dayStarts);
      this.dayStarts[this.dayStartCount++] = slot;
    } else {
      if (this.monthStartCount >= this.monthStarts.length) this.monthStarts = grow(this.monthStarts);
      this.monthStarts[this.monthStartCount++] = slot;
    }
  }
  readCalendar(from, to) {
    const tz = this.displayZone();
    const c = this.cal;
    if (from === 0) {
      this.dayStartCount = 0;
      this.monthStartCount = 0;
    }
    for (let i = from; i < to; i++) {
      const ms = this.times[i] * 1e3;
      if (!Number.isFinite(ms)) {
        c.ok[i] = 0;
        continue;
      }
      const dayNum = zoneDayNumber(tz, ms);
      const key = civilKeyFromDays(dayNum);
      c.ok[i] = 1;
      c.year[i] = Math.floor(key / 1e4);
      c.month[i] = Math.floor(key / 100) % 100;
      c.day[i] = key % 100;
      c.dayNum[i] = dayNum;
      c.minute[i] = zoneMinuteOfDay(tz, ms);
      if (i === 0 || !c.ok[i - 1] || c.dayNum[i] !== c.dayNum[i - 1]) this.pushStart(true, i);
      if (i === 0 || !c.ok[i - 1] || c.month[i] !== c.month[i - 1] || c.year[i] !== c.year[i - 1]) this.pushStart(false, i);
    }
  }
};
function grow(a) {
  const b = new Int32Array(a.length * 2);
  b.set(a);
  return b;
}
function lowerBoundInt(list, count, v) {
  let lo = 0;
  let hi = count;
  while (lo < hi) {
    const mid = lo + hi >>> 1;
    if (list[mid] < v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
function mapToUnion(index, times, count, out) {
  let j = 0;
  for (let i = 0; i < count; i++) {
    const t = times[i];
    while (j < index.count && index.times[j] < t) j++;
    out[i] = j < index.count && index.times[j] === t ? j : -1;
  }
}
function backingStoreSize(css2, dpr, reported) {
  const expected = Math.max(1, Math.round(css2 * dpr));
  if (reported !== null && reported > 0 && Math.abs(reported - css2 * dpr) <= 1) return reported;
  return expected;
}
var CanvasLayer = class {
  constructor(doc, onDeviceResize) {
    this.cssW = 0;
    this.cssH = 0;
    this.hpr = 1;
    this.vpr = 1;
    this.reportedW = null;
    this.reportedH = null;
    this.reportedForW = -1;
    this.reportedForH = -1;
    this.observer = null;
    this.canvas = doc.createElement("canvas");
    cssReset(this.canvas, { position: "absolute", left: "0", top: "0", display: "block", "pointer-events": "none" });
    const ctx = this.canvas.getContext("2d", { alpha: true });
    if (!ctx) throw new Error("Chartist Lite: 2D canvas is not available");
    this.ctx = ctx;
    const RO = doc.defaultView?.ResizeObserver;
    if (RO) {
      try {
        this.observer = new RO((entries) => {
          const e = entries[entries.length - 1];
          const dev = e.devicePixelContentBoxSize?.[0];
          if (!dev) return;
          this.reportedW = dev.inlineSize;
          this.reportedH = dev.blockSize;
          this.reportedForW = e.contentRect.width;
          this.reportedForH = e.contentRect.height;
          onDeviceResize();
        });
        this.observer.observe(this.canvas, { box: "device-pixel-content-box" });
      } catch {
        this.observer = null;
      }
    }
  }
  /** Size the canvas; returns true when the backing store changed (its content is then cleared). */
  resize(cssW, cssH, dpr) {
    const sameW = Math.abs(this.reportedForW - cssW) < 0.01;
    const sameH = Math.abs(this.reportedForH - cssH) < 0.01;
    const bw = backingStoreSize(cssW, dpr, sameW ? this.reportedW : null);
    const bh = backingStoreSize(cssH, dpr, sameH ? this.reportedH : null);
    const changed = bw !== this.canvas.width || bh !== this.canvas.height || cssW !== this.cssW || cssH !== this.cssH;
    if (cssW !== this.cssW || cssH !== this.cssH) {
      css(this.canvas, { width: `${cssW}px`, height: `${cssH}px` });
    }
    if (bw !== this.canvas.width) this.canvas.width = bw;
    if (bh !== this.canvas.height) this.canvas.height = bh;
    this.cssW = cssW;
    this.cssH = cssH;
    this.hpr = cssW > 0 ? bw / cssW : dpr;
    this.vpr = cssH > 0 ? bh / cssH : dpr;
    return changed;
  }
  destroy() {
    this.observer?.disconnect();
    this.observer = null;
    this.canvas.remove();
  }
};
var TextPainter = class {
  constructor(ctx) {
    this.family = "";
    this.size = 12;
    this.widths = /* @__PURE__ */ new Map();
    this.digitW = /* @__PURE__ */ new Map();
    this.ctx = ctx;
  }
  setFont(family, size) {
    if (family === this.family && size === this.size) return;
    this.family = family;
    this.size = size;
    this.widths.clear();
    this.digitW.clear();
  }
  fontSize() {
    return this.size;
  }
  font(weight) {
    return `${weight} ${this.size}px ${this.family}`;
  }
  /** Width in CSS px of `text` at `weight`, tabular figures. Cached. */
  measure(text, weight = 400) {
    const key = `${weight}|${text}`;
    const hit = this.widths.get(key);
    if (hit !== void 0) return hit;
    this.ctx.save();
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.font = this.font(weight);
    this.ctx.direction = "ltr";
    const dw = this.digitWidth(weight);
    let w = 0;
    let run = "";
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (c >= 48 && c <= 57) {
        if (run) {
          w += this.runWidth(run, weight);
          run = "";
        }
        w += dw;
      } else run += text[i];
    }
    if (run) w += this.runWidth(run, weight);
    this.ctx.restore();
    if (this.widths.size > 4e3) this.widths.clear();
    this.widths.set(key, w);
    return w;
  }
  /** Natural width of a run, with the font already set on the context. Cached. */
  runWidth(run, weight) {
    const key = `r${weight}|${run}`;
    let w = this.widths.get(key);
    if (w === void 0) {
      w = this.ctx.measureText(run).width;
      this.widths.set(key, w);
    }
    return w;
  }
  /**
   * Baseline offset that puts the middle of the figures (digit top to baseline) on `y`. 'middle' centres the em box,
   * which sits a pixel or so low or high depending on the font; the figures' own ink is what must look centred in a tag.
   */
  baselineShift(weight) {
    const key = -1e3 - weight;
    let v = this.digitW.get(key);
    if (v === void 0) {
      const m = this.ctx.measureText("0123456789");
      const asc = m.actualBoundingBoxAscent;
      const desc = m.actualBoundingBoxDescent;
      v = Number.isFinite(asc) && asc > 0 ? (asc - (Number.isFinite(desc) ? desc : 0)) / 2 : this.size * 0.36;
      this.digitW.set(key, v);
    }
    return v;
  }
  digitWidth(weight) {
    let w = this.digitW.get(weight);
    if (w === void 0) {
      w = 0;
      for (let d = 0; d <= 9; d++) w = Math.max(w, this.ctx.measureText(String(d)).width);
      this.digitW.set(weight, w);
    }
    return w;
  }
  /**
   * Draw `text` with tabular figures. The context must already carry the CSS-px transform. `x` is the left edge,
   * centre or right edge per `align`; `y` is where the middle of the figures lands (digits look centred in a tag at
   * every DPR).
   */
  draw(text, x, y, color, weight = 400, align = "left") {
    const ctx = this.ctx;
    const total = this.measure(text, weight);
    let cx = align === "left" ? x : align === "center" ? x - total / 2 : x - total;
    ctx.font = this.font(weight);
    ctx.fillStyle = color;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.direction = "ltr";
    const dw = this.digitWidth(weight);
    y += this.baselineShift(weight);
    let run = "";
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (c >= 48 && c <= 57) {
        if (run) {
          ctx.fillText(run, cx, y);
          cx += this.runWidth(run, weight);
          run = "";
        }
        const ch = text[i];
        ctx.fillText(ch, cx + (dw - this.runWidth(ch, weight)) / 2, y);
        cx += dw;
      } else run += text[i];
    }
    if (run) ctx.fillText(run, cx, y);
  }
};
var MAX_TICKS = 64;
var LOG_LADDERS = [[1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 5, 7], [1, 2, 5], [1]];
function niceStep(range, target) {
  if (!(range > 0) || !(target > 0)) return 1;
  const rough = range / target;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const n = rough / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}
function nextNiceStep(step) {
  if (!(step > 0) || !Number.isFinite(step)) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(step)));
  const n = step / pow;
  if (n < 1.5) return 2 * pow;
  if (n < 3.5) return 5 * pow;
  return 10 * pow;
}
function linearTicks(pMin, pMax, priceH, minGapPx, log, minStep, maxTicks) {
  const range = pMax - pMin;
  const target = Math.max(1, Math.min(maxTicks, Math.floor(priceH / Math.max(1, minGapPx))));
  let step = niceStep(range, target);
  const lnMax = Math.log(pMax);
  const lnSpan = log ? lnMax - Math.log(pMin) : 1;
  const gapAt = (s) => log ? (lnMax - Math.log(Math.max(pMin, pMax - s))) / lnSpan * priceH : s / range * priceH;
  for (let guard = 0; guard < 24 && (gapAt(step) < minGapPx || step < minStep * (1 - 1e-9)); guard++) step = nextNiceStep(step);
  const first = Math.ceil(pMin / step - 1e-9) * step;
  const count = Math.max(0, Math.min(MAX_TICKS, Math.floor((pMax - first) / step + 1e-9) + 1));
  const out = [];
  for (let i = 0; i < count; i++) out.push(first + i * step);
  return out;
}
function ladderPrices(pMin, pMax, mantissas, stride) {
  const out = [];
  const startPow = Math.floor(Math.log10(pMin));
  const endPow = Math.ceil(Math.log10(pMax));
  for (let pow = startPow; pow <= endPow; pow++) {
    if ((pow % stride + stride) % stride !== 0) continue;
    for (const m of mantissas) {
      const v = m * Math.pow(10, pow);
      if (v >= pMin * (1 - 1e-12) && v <= pMax * (1 + 1e-12)) out.push(v);
    }
  }
  return out;
}
function logTicks(pMin, pMax, priceH, minGapPx, minStep) {
  const maxCount = Math.max(3, Math.min(12, Math.floor(priceH / (Math.max(1, minGapPx) * 1.6))));
  const lnMin = Math.log(pMin);
  const lnSpan = Math.log(pMax) - lnMin;
  const yOf = (p) => (Math.log(p) - lnMin) / lnSpan * priceH;
  const subDecade = Math.log10(pMax / pMin) < 1;
  const minCount = subDecade ? 3 : 1;
  let ladder = null;
  search: for (let stride = 1; stride <= 12; stride++) {
    const ladders = stride === 1 ? LOG_LADDERS : [LOG_LADDERS[LOG_LADDERS.length - 1]];
    for (const mantissas of ladders) {
      const prices = ladderPrices(pMin, pMax, mantissas, stride);
      if (prices.length < minCount || prices.length > maxCount) continue;
      let gap = Infinity;
      for (let i = 1; i < prices.length; i++) gap = Math.min(gap, yOf(prices[i]) - yOf(prices[i - 1]));
      if (prices.length >= 2 && gap < minGapPx) continue;
      ladder = prices;
      break search;
    }
  }
  if (ladder && !subDecade) return ladder;
  const linear = linearTicks(pMin, pMax, priceH, minGapPx, true, minStep, maxCount);
  return ladder && ladder.length >= linear.length ? ladder : linear;
}
function priceTicks(input) {
  const { pMin, pMax, priceH, minGapPx } = input;
  if (!Number.isFinite(pMin) || !Number.isFinite(pMax) || !(pMax > pMin) || !(priceH > 0) || !Number.isFinite(minGapPx)) return [];
  const minStep = input.minStep && input.minStep > 0 ? input.minStep : 0;
  if (input.mode === "percent") {
    const anchor = input.anchor ?? NaN;
    if (!(anchor > 0) && !(anchor < 0)) return [];
    const k = Math.abs(anchor) / 100;
    const lo = Math.min((pMin - anchor) / k, (pMax - anchor) / k);
    const hi = Math.max((pMin - anchor) / k, (pMax - anchor) / k);
    const out = linearTicks(lo, hi, priceH, minGapPx, false, 0, 8).map((pct) => ({ price: anchor + k * pct, pct: Math.abs(pct) < 1e-9 ? 0 : pct }));
    return out.sort((a, b) => a.price - b.price);
  }
  const prices = input.mode === "log" && pMin > 0 ? logTicks(pMin, pMax, priceH, minGapPx, minStep) : linearTicks(pMin, pMax, priceH, minGapPx, false, minStep, 8);
  return prices.map((price) => ({ price }));
}
var PriceScaleModel = class {
  constructor(id, options) {
    this.height = 0;
    this.min = NaN;
    this.max = NaN;
    this.base = NaN;
    this.id = id;
    this.options = options;
  }
  isEmpty() {
    return !(this.max > this.min) || !(this.height > 0);
  }
  /** Price -> scale space. NaN when the price cannot be shown (log of a value <= 0, percent without a base). */
  toScale(price) {
    switch (this.options.mode) {
      case "log":
        return price > 0 ? Math.log(price) : NaN;
      // Divided by |base|, so a negative base still reads "up" as positive.
      case "percent":
        return this.base !== 0 && Number.isFinite(this.base) ? (price - this.base) / Math.abs(this.base) * 100 : NaN;
      default:
        return price;
    }
  }
  fromScale(v) {
    switch (this.options.mode) {
      case "log":
        return Math.exp(v);
      case "percent":
        return this.base + Math.abs(this.base) * v / 100;
      default:
        return v;
    }
  }
  innerTop() {
    return this.height * clamp01(this.options.scaleMargins.top);
  }
  innerHeight() {
    const m = this.options.scaleMargins;
    return Math.max(1, this.height * (1 - clamp01(m.top) - clamp01(m.bottom)));
  }
  /** y in CSS px from the top of the pane; NaN when the price cannot be shown. */
  priceToY(price) {
    const s = this.toScale(price);
    if (Number.isNaN(s) || this.isEmpty()) return NaN;
    return this.innerTop() + (this.max - s) / (this.max - this.min) * this.innerHeight();
  }
  yToPrice(y) {
    if (this.isEmpty()) return NaN;
    const s = this.max - (y - this.innerTop()) / this.innerHeight() * (this.max - this.min);
    return this.fromScale(s);
  }
  /** Fit [lo, hi] (prices). A flat range is opened symmetrically so a single value sits mid-pane. */
  fit(lo, hi) {
    let a = this.toScale(lo);
    let b = this.toScale(hi);
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      this.min = NaN;
      this.max = NaN;
      return;
    }
    if (a > b) {
      const t = a;
      a = b;
      b = t;
    }
    if (b - a < 1e-12 * Math.max(1, Math.abs(a))) {
      const pad = this.options.mode === "log" ? 0.01 : a !== 0 ? Math.abs(a) * 0.01 : 1;
      a -= pad;
      b += pad;
    }
    this.min = a;
    this.max = b;
  }
  /** Stretch the range about its centre (factor > 1 shows more). Used by the axis drag. */
  scaleBy(factor) {
    if (this.isEmpty() || !(factor > 0)) return;
    const mid = (this.min + this.max) / 2;
    const half = (this.max - this.min) / 2 * factor;
    this.min = mid - half;
    this.max = mid + half;
  }
  /** Move the range by `dy` CSS px (positive = content moves down). */
  shiftBy(dy) {
    if (this.isEmpty()) return;
    const d = dy / this.innerHeight() * (this.max - this.min);
    this.min += d;
    this.max += d;
  }
  /** The prices at the top and bottom edges of the pane (margins included), for the tick planner. */
  edgePrices() {
    return { lo: this.yToPrice(this.height), hi: this.yToPrice(0) };
  }
};
function clamp01(v) {
  return v < 0 ? 0 : v > 0.95 ? 0.95 : v;
}
var ym = (f, j) => f.year[j] * 12 + f.month[j];
var YEAR_RUNGS = [100, 50, 25, 10, 5, 2, 1].map((step) => ({ axis: "year", id: `y${step}`, key: (f, j) => Math.floor(f.year[j] / step) }));
var MONTH_RUNGS = [
  { axis: "month", id: "m6", key: (f, j) => f.year[j] * 2 + Math.floor((f.month[j] - 1) / 6) },
  { axis: "month", id: "m3", key: (f, j) => f.year[j] * 4 + Math.floor((f.month[j] - 1) / 3) },
  { axis: "month", id: "m2", key: (f, j) => f.year[j] * 6 + Math.floor((f.month[j] - 1) / 2) },
  { axis: "month", id: "m1", key: ym }
];
var DAY_RUNGS = [
  { axis: "day", id: "d15", key: (f, j) => ym(f, j) * 10 + (f.day[j] >= 15 ? 1 : 0) },
  { axis: "day", id: "d10", key: (f, j) => ym(f, j) * 10 + (f.day[j] >= 20 ? 2 : f.day[j] >= 10 ? 1 : 0) },
  { axis: "day", id: "week", key: (f, j) => weekKeyOfDay(f.dayNum[j]) },
  { axis: "day", id: "d5", key: (f, j) => ym(f, j) * 10 + Math.min(5, Math.floor(f.day[j] / 5)) },
  { axis: "day", id: "day", key: (f, j) => f.dayNum[j] }
];
var TIME_RUNGS = [360, 180, 120, 60, 30, 15, 10, 5, 2, 1].map((step) => ({
  axis: "time",
  id: `t${step}`,
  key: (f, j) => f.dayNum[j] * 1500 + Math.floor(f.minute[j] / step)
}));
function laddersFor(kind) {
  return {
    time: kind === "intraday" ? TIME_RUNGS : [],
    day: kind === "intraday" || kind === "daily" ? DAY_RUNGS : kind === "weekly" ? DAY_RUNGS.slice(0, 2) : [],
    month: kind === "yearly" ? [] : MONTH_RUNGS,
    year: YEAR_RUNGS
  };
}
var WEIGHT = { 1: 400, 2: 600, 3: 600, 4: 600 };
var MAX_CANDIDATES = 600;
var tickWeight = (level) => WEIGHT[level];
function isBoundary(f, rung, j) {
  if (!f.ok[j]) return false;
  if (j === 0) return true;
  return f.ok[j - 1] === 1 && rung.key(f, j) !== rung.key(f, j - 1);
}
function planTimeTicks(input) {
  const { cal: f, count, plotW, barSpacing, measure, kind } = input;
  if (!(barSpacing > 0) || !(plotW > 0) || !(count > 0)) return [];
  const from = Math.max(0, Math.min(count - 1, Math.floor(input.from)));
  const to = Math.max(from, Math.min(count - 1, Math.floor(input.to)));
  const gap = input.minGapPx ?? 12;
  const pad = input.cadencePadPx ?? 26;
  const edge = input.edgePadPx ?? 4;
  const txt = input.text ?? {};
  const span = (to - from + 1) * barSpacing;
  const ladders = laddersFor(kind);
  const sample = {
    time: formatClock(20, 45, txt.hours12),
    day: kind === "intraday" ? formatDayMonth(9, 29, txt.dateOrder) : "29",
    month: formatMonth(9),
    year: "2026"
  };
  const st = input.starts;
  const each = (list, count2, visit) => {
    if (!list) {
      for (let j = from; j <= to; j++) if (!visit(j)) return;
      return;
    }
    for (let k = lowerBoundInt(list, count2, from); k < count2 && list[k] <= to; k++) if (!visit(list[k])) return;
  };
  const chosen = [];
  let dayRung = null;
  let timeRung = false;
  for (const axis of ["time", "day", "month", "year"]) {
    const level = axis === "year" || axis === "month" ? 3 : axis === "day" && kind === "intraday" ? 2 : 1;
    const need = measure(sample[axis], WEIGHT[level]) + pad;
    const limit = span / need;
    const list = !st || axis === "time" ? null : axis === "day" ? st.day : st.month;
    const listCount = !st ? 0 : axis === "day" ? st.dayCount : st.monthCount;
    let pick = null;
    for (const rung of ladders[axis]) {
      let n = 0;
      each(list, listCount, (j) => {
        if (isBoundary(f, rung, j)) n++;
        return n <= limit;
      });
      if (n > 1 && n > limit) break;
      pick = rung;
    }
    if (pick && axis === "time") timeRung = true;
    if (!pick) continue;
    chosen.push(pick);
    if (axis === "day") dayRung = pick;
  }
  if (chosen.length === 0) return [];
  const cands = [];
  each(st && !timeRung ? st.day : null, st ? st.dayCount : 0, (j) => {
    if (cands.length >= MAX_CANDIDATES) return false;
    let flagged = false;
    for (const r of chosen) if (isBoundary(f, r, j)) {
      flagged = true;
      break;
    }
    if (!flagged) return true;
    const first = j === 0;
    const yc = first ? kind !== "intraday" : f.year[j] !== f.year[j - 1];
    const mc = yc || !first && f.month[j] !== f.month[j - 1];
    const dc = first || f.dayNum[j] !== f.dayNum[j - 1];
    let text;
    let level;
    if (yc) {
      text = String(f.year[j]);
      level = 4;
    } else if (mc) {
      text = kind === "intraday" && dayRung ? formatDayMonth(f.month[j], f.day[j], txt.dateOrder) : formatMonth(f.month[j]);
      level = 3;
    } else if (dc && kind === "intraday" && dayRung && isBoundary(f, dayRung, j)) {
      text = formatDayMonth(f.month[j], f.day[j], txt.dateOrder);
      level = 2;
    } else if (kind === "intraday") {
      text = formatClock(Math.floor(f.minute[j] / 60), f.minute[j] % 60, txt.hours12);
      level = 1;
    } else {
      text = String(f.day[j]);
      level = 1;
    }
    if (input.tickText) text = input.tickText(level, text, { year: f.year[j], month: f.month[j], day: f.day[j] }, txt);
    cands.push({ j, x: input.xOf(j), text, level, w: measure(text, WEIGHT[level]), owns: 0 });
    return true;
  });
  const nextAtLeast = [to + 1, to + 1, to + 1, to + 1, to + 1];
  for (let k = cands.length - 1; k >= 0; k--) {
    const c = cands[k];
    let end = to + 1;
    for (let l = c.level; l <= 4; l++) end = Math.min(end, nextAtLeast[l]);
    c.owns = end - c.j;
    for (let l = 1; l <= c.level; l++) nextAtLeast[l] = c.j;
  }
  cands.sort((a, b) => b.level - a.level || b.owns - a.owns || a.j - b.j);
  const placedL = [];
  const placedR = [];
  const kept = [];
  for (const c of cands) {
    if (!(c.x >= 0 && c.x <= plotW) || c.w > plotW - 2 * edge) continue;
    let shift = 0;
    const left = c.x - c.w / 2;
    const right = c.x + c.w / 2;
    if (left < edge) shift = edge - left;
    else if (right > plotW - edge) shift = plotW - edge - right;
    const l = left + shift;
    const r = right + shift;
    let clash = false;
    for (let k = 0; k < placedL.length; k++) if (l < placedR[k] + gap && r > placedL[k] - gap) {
      clash = true;
      break;
    }
    if (clash) continue;
    placedL.push(l);
    placedR.push(r);
    kept.push({ index: c.j, x: c.x, textX: c.x + shift, text: c.text, level: c.level, width: c.w });
  }
  kept.sort((a, b) => a.index - b.index);
  return kept;
}
var TimeScaleModel = class {
  constructor(options) {
    this.width = 0;
    this.count = 0;
    this.options = options;
    this.barSpacing = options.barSpacing;
    this.rightOffset = options.rightOffset;
  }
  last() {
    return this.count - 1;
  }
  rightIndex() {
    return this.last() + this.rightOffset;
  }
  indexToX(i) {
    return this.width - (this.rightIndex() - i + 0.5) * this.barSpacing;
  }
  xToIndex(x) {
    return this.rightIndex() - (this.width - x) / this.barSpacing + 0.5;
  }
  visibleLogicalRange() {
    if (!(this.width > 0) || this.count === 0) return null;
    const to = this.rightIndex();
    return { from: to - this.width / this.barSpacing + 1, to };
  }
  /** Inclusive bar indices that touch the plot, clipped to the data. Null when none. */
  visibleBars() {
    const r = this.visibleLogicalRange();
    if (!r) return null;
    const from = Math.max(0, Math.floor(r.from - 0.5));
    const to = Math.min(this.last(), Math.ceil(r.to + 0.5));
    return from <= to ? { from, to } : null;
  }
  setVisibleLogicalRange(r) {
    if (!(this.width > 0) || !(r.to > r.from - 1)) return;
    this.barSpacing = this.width / (r.to - r.from + 1);
    this.rightOffset = r.to - this.last();
    this.clamp();
  }
  /** Zoom by `factor` (> 1 = closer) keeping the bar under `anchorX` in place. */
  zoom(anchorX, factor) {
    if (!(factor > 0) || !(this.width > 0)) return;
    const i0 = this.xToIndex(anchorX);
    this.barSpacing = clamp(this.barSpacing * factor, this.minSpacing(), this.maxSpacing());
    this.rightOffset = i0 - 0.5 - this.last() + (this.width - anchorX) / this.barSpacing;
    this.clamp();
  }
  /** Move the content by `dx` CSS px (positive = drag to the right = show older bars). */
  pan(dx) {
    this.rightOffset -= dx / this.barSpacing;
    this.clamp();
  }
  /** Show every bar (and the default right offset), within the spacing limits. */
  fitContent() {
    if (this.count === 0) return;
    this.setVisibleLogicalRange({ from: 0, to: this.last() + this.options.rightOffset });
  }
  scrollToRealTime() {
    this.rightOffset = this.options.rightOffset;
    this.clamp();
  }
  reset() {
    this.barSpacing = this.options.barSpacing;
    this.rightOffset = this.options.rightOffset;
    this.clamp();
  }
  /** New bars were appended: keep a scrolled-back view still (a view at the live edge follows the new bar). */
  onAppend(added) {
    if (this.rightOffset < -0.5) this.rightOffset -= added;
  }
  /**
   * The narrowest spacing allowed: `minBarSpacing`, or less when that is what it takes to show the whole series in
   * the width (so `fitContent` and a full zoom-out always show every bar; the painters then draw a compressed form).
   */
  minSpacing() {
    const fit = this.width > 0 ? this.width / Math.max(1, this.count + Math.max(0, this.options.rightOffset)) : this.options.minBarSpacing;
    return Math.max(1e-6, Math.min(this.options.minBarSpacing, fit));
  }
  /**
   * The series got shorter (`setData` with fewer rows). When the view was scrolled back past what is left, it would
   * show a couple of bars: return to the live edge instead. Returns true when the view was reset.
   */
  onShrink(prevCount) {
    if (this.count >= prevCount || this.count === 0 || !(this.width > 0)) return false;
    const r = this.visibleLogicalRange();
    if (!r) return false;
    const shown = Math.min(this.last(), r.to) - Math.max(0, r.from) + 1;
    const fits = Math.min(this.count, this.width / this.barSpacing);
    if (shown >= fits * 0.5) return false;
    this.scrollToRealTime();
    return true;
  }
  maxSpacing() {
    return Math.max(this.minSpacing(), Math.min(this.options.maxBarSpacing, this.width > 0 ? this.width / 2 : Infinity));
  }
  /** Keep the spacing in range and at least a couple of bars on screen. */
  clamp() {
    this.barSpacing = clamp(this.barSpacing, this.minSpacing(), this.maxSpacing());
    if (this.count === 0 || !(this.width > 0)) return;
    const keep = Math.min(this.count, 2);
    const lo = keep - 1 - this.last();
    const hi = this.width / this.barSpacing - keep;
    this.rightOffset = clamp(this.rightOffset, lo, Math.max(lo, hi));
  }
};
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
var OFF = 2147483647;
var EXT_BLOCK = 128;
var VAL_BLOCK = 32;
var SeriesModel = class {
  constructor(def, options) {
    this.rows = [];
    this.times = new Float64Array(0);
    this.count = 0;
    this.pos = new Int32Array(0);
    this.vals = new Float64Array(0);
    this.lows = new Float64Array(0);
    this.highs = new Float64Array(0);
    this.businessDays = null;
    this.primitives = [];
    this.paneIndex = 0;
    this.extLo = new Float64Array(0);
    this.extHi = new Float64Array(0);
    this.extOk = new Uint8Array(0);
    this.vMin = new Float64Array(0);
    this.vMax = new Float64Array(0);
    this.vOk = new Uint8Array(0);
    this.version = 0;
    this.dataCache = null;
    this.def = def;
    this.options = options;
  }
  fillRow(i) {
    const r = this.rows[i];
    if (r) {
      this.vals[i] = this.def.value(r);
      this.lows[i] = this.def.low(r, this.options);
      this.highs[i] = this.def.high(r, this.options);
    } else {
      this.vals[i] = Number.NaN;
      this.lows[i] = Number.NaN;
      this.highs[i] = Number.NaN;
    }
  }
  /** Block minima / maxima of `vals` (NaN for a block holding a gap), all valid on return. */
  valueBlocks() {
    const B = VAL_BLOCK;
    const nb = Math.ceil(this.count / B);
    if (this.vOk.length < nb) {
      const a = new Float64Array(nb * 2);
      a.set(this.vMin);
      this.vMin = a;
      const b = new Float64Array(nb * 2);
      b.set(this.vMax);
      this.vMax = b;
      const c = new Uint8Array(nb * 2);
      c.set(this.vOk);
      this.vOk = c;
    }
    const v = this.vals;
    for (let k = 0; k < nb; k++) {
      if (this.vOk[k]) continue;
      let lo = Infinity, hi = -Infinity;
      const end = Math.min(this.count, (k + 1) * B);
      for (let i = k * B; i < end; i++) {
        const x = v[i];
        if (x !== x) {
          lo = Number.NaN;
          hi = Number.NaN;
          break;
        }
        if (x < lo) lo = x;
        if (x > hi) hi = x;
      }
      this.vMin[k] = lo;
      this.vMax[k] = hi;
      this.vOk[k] = 1;
    }
    return { size: B, min: this.vMin, max: this.vMax };
  }
  /** Forget cached extremes (options changed: a histogram's base, say). */
  invalidateExtents() {
    this.extOk.fill(0);
    for (let i = 0; i < this.count; i++) this.fillRow(i);
  }
  /** Lowest low and highest high of rows a..b into out[0], out[1] (+Infinity / -Infinity when none). */
  extents(a, b, out) {
    const B = EXT_BLOCK;
    const nb = Math.ceil(this.count / B);
    if (this.extOk.length < nb) {
      const lo2 = new Float64Array(nb * 2);
      lo2.set(this.extLo);
      this.extLo = lo2;
      const hi2 = new Float64Array(nb * 2);
      hi2.set(this.extHi);
      this.extHi = hi2;
      const ok = new Uint8Array(nb * 2);
      ok.set(this.extOk);
      this.extOk = ok;
    }
    const def = this.def;
    const o = this.options;
    const rows = this.rows;
    let lo = Infinity;
    let hi = -Infinity;
    let i = a;
    while (i <= b) {
      if (i % B === 0 && i + B - 1 <= b) {
        const k = i / B;
        if (!this.extOk[k]) {
          let l = Infinity, h = -Infinity;
          for (let j = i; j < i + B; j++) {
            const r = rows[j];
            if (r) {
              const x = def.low(r, o), y = def.high(r, o);
              if (x < l) l = x;
              if (y > h) h = y;
            }
          }
          this.extLo[k] = l;
          this.extHi[k] = h;
          this.extOk[k] = 1;
        }
        if (this.extLo[k] < lo) lo = this.extLo[k];
        if (this.extHi[k] > hi) hi = this.extHi[k];
        i += B;
      } else {
        const r = rows[i];
        if (r) {
          const x = def.low(r, o), y = def.high(r, o);
          if (x < lo) lo = x;
          if (y > hi) hi = y;
        }
        i++;
      }
    }
    out[0] = lo;
    out[1] = hi;
  }
  /** The non-whitespace rows, as one array cached until the next change (O(n) once per change, then O(1)). */
  data() {
    if (!this.dataCache) {
      const out = [];
      for (let i = 0; i < this.count; i++) {
        const r = this.rows[i];
        if (r) out.push(r);
      }
      this.dataCache = out;
    }
    return this.dataCache;
  }
  /**
   * Replace every row. Throws on unsorted or duplicate times, naming the row. `kind` is the kind of time the chart's
   * other series use (true = business days), checked BEFORE anything changes, so a rejected call leaves the series as
   * it was. `dup` (an ordinal chart): repeated times are allowed; `axis`: row i must have the time of slot i while the
   * axis has one (every series of an ordinal chart but the one that makes the axis).
   */
  setData(input, kind = null, dup = false, axis = null) {
    const n = input.length;
    const rows = new Array(n);
    const times = new Float64Array(Math.max(16, n));
    let business = null;
    for (let i = 0; i < n; i++) {
      const row = input[i];
      if (!row || typeof row !== "object") throw new TypeError(`Chartist Lite: row ${i} is not an object`);
      const t = timeToSeconds(row.time);
      const b = isBusinessDayInput(row.time);
      if (business === null) business = b;
      else if (business !== b) throw new TypeError(`Chartist Lite: row ${i} mixes business days and timestamps`);
      if (kind !== null && b !== kind) throw new TypeError(kindError(kind));
      if (i > 0 && !(t > times[i - 1]) && !(dup && t === times[i - 1])) {
        throw new TypeError(`Chartist Lite: rows must be in ascending time order without duplicates (row ${i})`);
      }
      if (axis && i < axis.count && t !== axis.times[i]) throw new TypeError(alignError(i));
      times[i] = t;
      rows[i] = this.def.normalize(row);
    }
    this.rows = rows;
    this.times = times;
    this.count = n;
    this.pos = new Int32Array(times.length);
    this.vals = new Float64Array(times.length);
    this.lows = new Float64Array(times.length);
    this.highs = new Float64Array(times.length);
    for (let i = 0; i < n; i++) this.fillRow(i);
    this.businessDays = n > 0 ? business : null;
    this.version++;
    this.dataCache = null;
    this.extOk.fill(0);
    this.vOk.fill(0);
  }
  /**
   * Replace the last row (same time) or add one after it. 'insert' means the time is new to the shared axis but
   * not after its last slot: the caller must rebuild the axis. Throws for a time before the last row. `append` with
   * `dup` (an ordinal chart) adds a row with the same time as the last one; `axis` as in `setData` (checked first).
   */
  update(row, kind = null, append = false, dup = false, axis = null) {
    const t = timeToSeconds(row.time);
    const b = isBusinessDayInput(row.time);
    if (this.businessDays !== null && this.businessDays !== b) throw new TypeError("Chartist Lite: update mixes business days and timestamps");
    if (kind !== null && b !== kind) throw new TypeError(kindError(kind));
    const n = this.count;
    const at = n > 0 && t === this.times[n - 1] && !append ? n - 1 : n;
    if (axis && at < axis.count && t !== axis.times[at]) throw new TypeError(alignError(at));
    const value = this.def.normalize(row);
    if (this.count > 0) {
      const last = this.times[this.count - 1];
      if (t === last && !append) {
        this.rows[this.count - 1] = value;
        this.fillRow(this.count - 1);
        this.version++;
        this.dataCache = null;
        if (this.extOk.length) this.extOk[Math.floor((this.count - 1) / EXT_BLOCK)] = 0;
        if (this.vOk.length) this.vOk[Math.floor((this.count - 1) / VAL_BLOCK)] = 0;
        return { kind: "replace", t };
      }
      if (t < last || t === last && !dup) throw new RangeError("Chartist Lite: update() accepts the last bar or a newer one, not an older bar");
    }
    if (this.count >= this.times.length) {
      const times = new Float64Array(Math.max(16, this.times.length * 2));
      times.set(this.times);
      this.times = times;
      const pos = new Int32Array(times.length);
      pos.set(this.pos);
      this.pos = pos;
      const grow2 = (a) => {
        const b2 = new Float64Array(times.length);
        b2.set(a);
        return b2;
      };
      this.vals = grow2(this.vals);
      this.lows = grow2(this.lows);
      this.highs = grow2(this.highs);
    }
    this.times[this.count] = t;
    this.rows.push(value);
    this.fillRow(this.count);
    this.count++;
    this.businessDays = b;
    this.version++;
    this.dataCache = null;
    const blk = Math.floor((this.count - 1) / EXT_BLOCK);
    if (blk < this.extOk.length) this.extOk[blk] = 0;
    const vb = Math.floor((this.count - 1) / VAL_BLOCK);
    if (vb < this.vOk.length) this.vOk[vb] = 0;
    return { kind: "append", t };
  }
  /** Remove the last `n` rows. */
  pop(n) {
    const keep = Math.max(0, this.count - Math.max(0, Math.floor(n) || 0));
    if (keep === this.count) return;
    this.rows.length = keep;
    this.count = keep;
    if (!keep) this.businessDays = null;
    this.version++;
    this.dataCache = null;
    this.extOk.fill(0, Math.floor(keep / EXT_BLOCK));
    this.vOk.fill(0, Math.floor(keep / VAL_BLOCK));
  }
  remap(index) {
    if (this.pos.length < this.times.length) this.pos = new Int32Array(this.times.length);
    if (!index.ordinal) {
      mapToUnion(index, this.times, this.count, this.pos);
      return;
    }
    let on = true;
    for (let i = 0; i < this.count; i++) this.pos[i] = (on = on && i < index.count && this.times[i] === index.times[i]) ? i : OFF;
  }
  /** Inclusive row range whose slots fall in [fromSlot, toSlot]; null when none. */
  rowRange(fromSlot, toSlot) {
    const a = this.lowerBound(fromSlot);
    const b = this.lowerBound(toSlot + 1) - 1;
    return a <= b ? { from: a, to: b } : null;
  }
  /** Row index at slot exactly, or -1. */
  rowAtSlot(slot) {
    const i = this.lowerBound(slot);
    return i < this.count && this.pos[i] === slot ? i : -1;
  }
  lowerBound(slot) {
    let lo = 0;
    let hi = this.count;
    while (lo < hi) {
      const mid = lo + hi >>> 1;
      if (this.pos[mid] < slot) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  /** The last non-whitespace row (`skip` = 1: the one before it), or null. */
  lastRow(skip = 0) {
    for (let i = this.count - 1; i >= 0; i--) {
      const r = this.rows[i];
      if (r && this.pos[i] !== OFF && skip-- === 0) return r;
    }
    return null;
  }
};
function alignError(i) {
  return `Chartist Lite: on a brick (ordinal) axis row ${i} must have the time of brick ${i}`;
}
function kindError(chartUsesBusinessDays) {
  return `Chartist Lite: this chart's series use ${chartUsesBusinessDays ? "business days (YYYY-MM-DD)" : "timestamps (UNIX seconds)"}; all series of one chart must use the same kind of time`;
}
function wheelAction(mode, e, focused, pageCanScroll) {
  if (mode === false) return "none";
  if (e.modifier) return "zoom";
  if (Math.abs(e.dx) > Math.abs(e.dy)) return e.dx !== 0 ? "pan" : "none";
  if (e.dy === 0) return "none";
  if (mode === true) return "zoom";
  if (mode === "modifier") return "none";
  return focused || !pageCanScroll ? "zoom" : "none";
}
var WHEEL_ZOOM_PER_PX = 25e-4;
var DRAG_THRESHOLD = 3;
var LONG_PRESS_MS = 350;
var KINETIC_MIN_SPEED = 0.25;
var KINETIC_FRICTION = 0.92;
var InputController = class {
  constructor(target) {
    this.pointers = /* @__PURE__ */ new Map();
    this.mode = "none";
    this.start = { x: 0, y: 0 };
    this.last = { x: 0, y: 0 };
    this.moved = false;
    this.pinchDist = 0;
    this.pinchMid = { x: 0, y: 0 };
    this.samples = [];
    this.kineticRaf = 0;
    this.owner = null;
    this.ownerPane = -1;
    this.off = [];
    this.pressTimer = 0;
    this.t = target;
    const el = target.root;
    const on = (type, fn, opts) => {
      el.addEventListener(type, fn, opts);
      this.off.push(() => el.removeEventListener(type, fn, opts));
    };
    const passive = { passive: true };
    on("pointerdown", (e) => this.down(e), passive);
    on("pointermove", (e) => this.move(e), passive);
    on("pointerup", (e) => this.up(e), passive);
    on("pointercancel", (e) => this.up(e, true), passive);
    on("pointerleave", (e) => {
      if (e.pointerType === "mouse" && this.mode === "none") target.setCrosshair(null);
    }, passive);
    on("wheel", (e) => this.wheel(e), { passive: false });
    on("dblclick", (e) => {
      if (target.interaction().doubleClickReset) {
        e.preventDefault();
        target.resetView();
      }
    });
    on("keydown", (e) => this.key(e));
    on("focus", () => target.focusChanged());
    on("blur", () => target.focusChanged());
  }
  destroy() {
    this.stopKinetic();
    this.clearPress();
    for (const f of this.off) f();
    this.off = [];
  }
  local(e) {
    const r = this.t.root.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  capture(id) {
    try {
      this.t.root.setPointerCapture(id);
    } catch {
    }
  }
  down(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (this.t.isLink(e.target)) return;
    this.stopKinetic();
    const p = this.local(e);
    if (this.pointers.size === 0) {
      const ev = this.t.pluginEvent(p, e);
      for (const h of this.t.pointerHandlers()) {
        if (h.pointerDown?.(ev)) {
          this.owner = h;
          this.ownerPane = ev.paneIndex;
          this.pointers.set(e.pointerId, p);
          this.mode = "none";
          this.capture(e.pointerId);
          return;
        }
      }
    } else if (this.owner) return;
    this.pointers.set(e.pointerId, p);
    const opts = this.t.interaction();
    if (this.pointers.size === 2 && opts.pinchZoom) {
      const [a, b] = [...this.pointers.values()];
      this.mode = "pinch";
      for (const id of this.pointers.keys()) this.capture(id);
      this.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      this.pinchMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      this.t.setCrosshair(null);
      return;
    }
    if (this.pointers.size > 1) return;
    this.start = p;
    this.last = p;
    this.moved = false;
    this.samples = [{ x: p.x, t: e.timeStamp }];
    const area = this.t.hit(p.x, p.y);
    this.t.gestureStart(p);
    this.mode = !opts.dragPan ? "none" : area === "price" ? "price" : area === "pane" || area === "time" ? "pan" : "none";
    if (e.pointerType !== "mouse" && this.t.pointerHandlers().some((h) => h.longPress)) {
      const id = e.pointerId;
      this.pressTimer = this.t.win.setTimeout(() => {
        this.pressTimer = 0;
        if (this.moved || this.pointers.size !== 1 || !this.pointers.has(id) || this.owner) return;
        const ev = this.t.pluginEvent(this.start, e);
        for (const h of this.t.pointerHandlers()) {
          if (h.longPress?.(ev)) {
            this.owner = h;
            this.ownerPane = ev.paneIndex;
            this.mode = "none";
            this.capture(id);
            return;
          }
        }
      }, LONG_PRESS_MS);
    }
    if (e.pointerType === "mouse") this.t.setRootCursor(this.mode === "pan" ? "grabbing" : this.mode === "price" ? "ns-resize" : "");
  }
  move(e) {
    const p = this.local(e);
    if (this.owner) {
      if (this.pointers.has(e.pointerId)) this.owner.pointerMove?.(this.t.pluginEvent(p, e, this.ownerPane));
      if (e.pointerType === "mouse") this.t.setCrosshair(p);
      return;
    }
    if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, p);
    if (this.mode === "pinch") {
      const pts = [...this.pointers.values()];
      if (pts.length < 2) return;
      const [a, b] = pts;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (this.pinchDist > 0 && dist > 0) this.t.zoom(mid.x, dist / this.pinchDist);
      this.t.pan(mid.x - this.pinchMid.x, 0);
      this.pinchDist = dist;
      this.pinchMid = mid;
      return;
    }
    if (this.mode === "pan" || this.mode === "price") {
      if (!this.moved && Math.hypot(p.x - this.start.x, p.y - this.start.y) < DRAG_THRESHOLD) return;
      this.clearPress();
      if (!this.moved) this.capture(e.pointerId);
      this.moved = true;
      const dx = p.x - this.last.x;
      const dy = p.y - this.last.y;
      if (this.mode === "pan") this.t.pan(dx, dy);
      else this.t.stretchPrice(dy);
      this.last = p;
      this.samples.push({ x: p.x, t: e.timeStamp });
      if (this.samples.length > 6) this.samples.shift();
      if (e.pointerType === "mouse") this.t.setCrosshair(p);
      return;
    }
    if (e.pointerType === "mouse") {
      const area = this.t.hit(p.x, p.y);
      this.t.setRootCursor(area === "price" ? "ns-resize" : area === "pane" ? "crosshair" : "");
      this.t.setCrosshair(area === "pane" ? p : null);
      const hs = this.t.pointerHandlers();
      if (hs.length) {
        const ev = this.t.pluginEvent(p, e);
        for (const h of hs) h.hover?.(ev);
      }
    }
  }
  clearPress() {
    if (this.pressTimer) {
      this.t.win.clearTimeout(this.pressTimer);
      this.pressTimer = 0;
    }
  }
  up(e, cancelled = false) {
    this.clearPress();
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.delete(e.pointerId);
    try {
      this.t.root.releasePointerCapture(e.pointerId);
    } catch {
    }
    if (this.owner) {
      const h = this.owner;
      this.owner = null;
      h.pointerUp?.(this.t.pluginEvent(this.local(e), e, this.ownerPane), cancelled);
      return;
    }
    if (this.mode === "pinch") {
      if (this.pointers.size < 2) this.mode = "none";
      return;
    }
    const p = this.local(e);
    const wasPan = this.mode === "pan" && this.moved;
    if (!cancelled && !this.moved && this.pointers.size === 0) {
      if (this.t.hit(p.x, p.y) === "pane") {
        if (e.pointerType !== "mouse") this.t.setCrosshair(p);
        this.t.click(p);
      }
    }
    this.mode = "none";
    if (e.pointerType === "mouse") this.t.setRootCursor(this.t.hit(p.x, p.y) === "pane" ? "crosshair" : "");
    if (wasPan && !cancelled) this.maybeKinetic(e.timeStamp);
  }
  maybeKinetic(now) {
    const opts = this.t.interaction();
    if (!opts.kinetic || this.t.reducedMotion() || this.samples.length < 2) return;
    const first = this.samples[0];
    const last = this.samples[this.samples.length - 1];
    if (now - last.t > 80) return;
    const dt = last.t - first.t;
    if (dt <= 0) return;
    let v = (last.x - first.x) / dt;
    if (Math.abs(v) < KINETIC_MIN_SPEED) return;
    let prev = -1;
    const step = (ts) => {
      if (prev >= 0) {
        const elapsed = Math.min(64, ts - prev);
        this.t.pan(v * elapsed, 0);
        v *= Math.pow(KINETIC_FRICTION, elapsed / 16);
      }
      prev = ts;
      if (Math.abs(v) > 0.02) this.kineticRaf = this.t.win.requestAnimationFrame(step);
      else this.kineticRaf = 0;
    };
    this.kineticRaf = this.t.win.requestAnimationFrame(step);
  }
  stopKinetic() {
    if (this.kineticRaf) this.t.win.cancelAnimationFrame(this.kineticRaf);
    this.kineticRaf = 0;
  }
  wheel(e) {
    const opts = this.t.interaction();
    const p = this.local(e);
    if (this.t.hit(p.x, p.y) === "none") return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? this.t.paneWidth() : 1;
    const dx = e.deltaX * unit;
    const dy = e.deltaY * unit;
    const modifier = e.ctrlKey || e.metaKey;
    const mode = opts.wheelZoom;
    const action = wheelAction(mode, { dx, dy, modifier }, this.t.hasFocus(), mode === "auto" && !modifier ? this.t.pageCanScroll(dx, dy) : true);
    if (action === "none") return;
    e.preventDefault();
    this.stopKinetic();
    if (action === "pan") {
      this.t.pan(-dx, 0);
      return;
    }
    const k = e.ctrlKey ? WHEEL_ZOOM_PER_PX * 4 : WHEEL_ZOOM_PER_PX;
    const clamped = Math.max(-200, Math.min(200, dy));
    this.t.zoom(Math.min(p.x, this.t.paneWidth()), Math.exp(-clamped * k));
  }
  key(e) {
    for (const h of this.t.pointerHandlers()) {
      if (h.keyDown?.(e)) {
        e.preventDefault();
        this.t.focusChanged();
        return;
      }
    }
    if (!this.t.interaction().keyboard || e.altKey || e.metaKey || e.ctrlKey) return;
    this.stopKinetic();
    let handled = true;
    const inspect = this.t.inspecting();
    switch (e.key) {
      case "ArrowLeft":
        if (inspect) this.t.inspectStep(e.shiftKey ? -10 : -1);
        else this.t.panBars(e.shiftKey ? -20 : -2);
        break;
      case "ArrowRight":
        if (inspect) this.t.inspectStep(e.shiftKey ? 10 : 1);
        else this.t.panBars(e.shiftKey ? 20 : 2);
        break;
      case "+":
      case "=":
      case "ArrowUp":
        this.t.zoomCentre(1.2);
        break;
      case "-":
      case "_":
      case "ArrowDown":
        this.t.zoomCentre(1 / 1.2);
        break;
      case "Home":
        if (inspect) this.t.inspectEdge("first");
        else this.t.home();
        break;
      case "End":
        if (inspect) this.t.inspectEdge("last");
        else this.t.end();
        break;
      case "Enter":
      case " ":
        this.t.toggleInspect();
        break;
      case "Escape":
        if (!inspect) {
          handled = false;
          break;
        }
        this.t.setCrosshair(null);
        break;
      default:
        handled = false;
    }
    if (handled) {
      e.preventDefault();
      this.t.focusChanged();
    }
  }
};
var num2 = (r, k) => r && typeof r[k] === "number" ? r[k] : Number.NaN;
function isOhlc(row) {
  return !!row && ["open", "high", "low", "close"].every((k) => typeof row[k] === "number");
}
function describeRow(row, prev, fmt, single) {
  if (!row) return { values: "", change: null };
  if (!isOhlc(row)) {
    const v = single(row);
    return { values: Number.isFinite(v) ? fmt(v) : "", change: null };
  }
  const o = num2(row, "open");
  const c = num2(row, "close");
  const values = `O ${fmt(o)}  H ${fmt(num2(row, "high"))}  L ${fmt(num2(row, "low"))}  C ${fmt(c)}`;
  const base = isOhlc(prev) ? num2(prev, "close") : o;
  const ch = c - base;
  if (!Number.isFinite(ch) || base === 0) return { values, change: null };
  const body = fmt(Math.abs(ch));
  const zero = !/[1-9]/.test(body);
  const dir = zero ? 0 : ch > 0 ? 1 : -1;
  const sign = dir > 0 ? "+" : dir < 0 ? MINUS_SIGN : "";
  const arrow = dir > 0 ? "\u25B2 " : dir < 0 ? "\u25BC " : "";
  return { values, change: { text: `${arrow}${sign}${body} (${formatPercent(ch / Math.abs(base) * 100, 2)})`, dir } };
}
var LegendBox = class {
  constructor(doc, parent) {
    this.key = "";
    this.doc = doc;
    this.host = doc.createElement("div");
    this.host.setAttribute("data-chartist-legend", "");
    cssReset(this.host, { position: "absolute", "z-index": "1", display: "none", "pointer-events": "auto", "user-select": "text", "-webkit-user-select": "text" });
    let root = null;
    try {
      root = this.host.attachShadow({ mode: "open" });
    } catch {
      root = null;
    }
    this.body = doc.createElement("div");
    cssReset(this.body, { display: "block", "border-radius": "6px", padding: "2px 6px", "white-space": "nowrap" });
    if (root) root.appendChild(this.body);
    else this.host.appendChild(this.body);
    parent.appendChild(this.host);
  }
  hide() {
    if (this.key === "") return;
    this.key = "";
    css(this.host, { display: "none" });
  }
  update(entries, box, st) {
    const key = JSON.stringify([entries, box, st]);
    if (key === this.key) return;
    this.key = key;
    if (entries.length === 0 || box.maxWidth < 40) {
      css(this.host, { display: "none" });
      return;
    }
    css(this.host, { display: "block", left: `${box.left}px`, top: `${box.top}px`, "max-width": `${box.maxWidth}px` });
    css(this.body, {
      font: `400 ${st.fontSize}px ${st.fontFamily}`,
      "line-height": `${Math.round(st.fontSize * 1.5)}px`,
      color: st.text,
      "font-variant-numeric": "tabular-nums",
      background: withOpacity(st.background, 0.92),
      direction: "ltr",
      "text-align": "left"
    });
    this.body.textContent = "";
    const [lead, ...rest] = entries;
    this.body.appendChild(this.line([lead], st));
    if (rest.length) this.body.appendChild(this.line(rest, st));
  }
  line(entries, st) {
    const d = this.doc;
    const line = d.createElement("div");
    cssReset(line, { display: "block", overflow: "hidden", "text-overflow": "ellipsis", "white-space": "nowrap" });
    entries.forEach((e, i) => {
      if (i > 0) line.appendChild(this.span("   ", st.muted));
      if (e.dot) {
        const dot = d.createElement("span");
        cssReset(dot, { display: "inline-block", width: "8px", height: "8px", "border-radius": "4px", background: e.dot, "margin-right": "6px", "vertical-align": "middle", "margin-top": "-2px" });
        line.appendChild(dot);
      }
      const title = this.span(e.title, st.text);
      css(title, { "font-weight": "600" });
      line.appendChild(title);
      if (e.values) line.appendChild(this.span(`  ${e.values}`, st.muted));
      if (e.change) line.appendChild(this.span(`  ${e.change.text}`, e.change.dir > 0 ? st.up : e.change.dir < 0 ? st.down : st.muted));
    });
    return line;
  }
  span(text, color) {
    const s = this.doc.createElement("span");
    cssReset(s, { display: "inline", color, "white-space": "pre", font: "inherit", "font-variant-numeric": "tabular-nums" });
    s.textContent = text;
    return s;
  }
  remove() {
    this.host.remove();
  }
};
function withOpacity(color, alpha) {
  const c = color.trim();
  let r, g, b;
  if (c[0] === "#" && (c.length === 7 || c.length === 9)) {
    r = parseInt(c.slice(1, 3), 16);
    g = parseInt(c.slice(3, 5), 16);
    b = parseInt(c.slice(5, 7), 16);
  } else if (c[0] === "#" && (c.length === 4 || c.length === 5)) {
    r = parseInt(c[1] + c[1], 16);
    g = parseInt(c[2] + c[2], 16);
    b = parseInt(c[3] + c[3], 16);
  } else {
    const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(c);
    if (!m) return color;
    r = Number(m[1]);
    g = Number(m[2]);
    b = Number(m[3]);
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
function layoutPanes(stretch, total, separator, minHeight) {
  const n = stretch.length;
  if (n === 0) return [];
  const avail = Math.max(0, Math.floor(total) - separator * (n - 1));
  const weights = stretch.map((s) => Number.isFinite(s) && s > 0 ? s : 1);
  const sum = weights.reduce((a, b) => a + b, 0);
  const heights = weights.map((w) => Math.floor(avail * w / sum));
  heights[0] += avail - heights.reduce((a, b) => a + b, 0);
  const floor = n * minHeight <= avail ? minHeight : Math.floor(avail / n);
  for (let i = 0; i < n; i++) {
    while (heights[i] < floor) {
      let tallest = -1;
      for (let k = 0; k < n; k++) if (k !== i && heights[k] > floor && (tallest < 0 || heights[k] > heights[tallest])) tallest = k;
      if (tallest < 0) break;
      const take = Math.min(floor - heights[i], heights[tallest] - floor);
      heights[i] += take;
      heights[tallest] -= take;
    }
  }
  const out = [];
  let top = 0;
  for (let i = 0; i < n; i++) {
    out.push({ top, height: heights[i] });
    top += heights[i] + separator;
  }
  return out;
}
function moveSeparator(heights, i, dy, minHeight) {
  const out = heights.slice();
  if (i < 0 || i + 1 >= out.length || !Number.isFinite(dy)) return out;
  const pair = out[i] + out[i + 1];
  const lo = Math.min(minHeight, pair / 2);
  const a = Math.max(lo, Math.min(pair - lo, out[i] + dy));
  out[i] = a;
  out[i + 1] = pair - a;
  return out;
}
function paneAt(boxes, y) {
  for (let i = 0; i < boxes.length; i++) if (y >= boxes[i].top && y < boxes[i].top + boxes[i].height) return i;
  return -1;
}
function stretchForHeight(stretch, i, px, avail) {
  let others = 0;
  for (let k = 0; k < stretch.length; k++) if (k !== i) others += stretch[k];
  if (others <= 0) return stretch[i] > 0 ? stretch[i] : 1;
  const h = Math.max(1, Math.min(avail - 1, px));
  return h * others / Math.max(1, avail - h);
}
var OVERLAY = 1;
var MAIN = 2;
var LAYOUT = 4;
var AXIS_PAD = 8;
var SEPARATOR = 1;
var MIN_PANE = 32;
var ATTRIBUTION_URL = "https://mrchartist.com";
var uid = 0;
var ext = new Float64Array(2);
function commonDefaults() {
  return {
    priceScaleId: "right",
    visible: true,
    lastValueVisible: true,
    priceLineVisible: true,
    priceFormat: { precision: 2, minMove: 0.01 },
    title: ""
  };
}
function clone(o) {
  return mergeInto({}, o);
}
function hideVisually(el) {
  cssReset(el, { position: "absolute", width: "1px", height: "1px", overflow: "hidden", "clip-path": "inset(50%)", "white-space": "nowrap", margin: "-1px" });
}
function withPriceFormat(options, given) {
  const pf = given?.priceFormat;
  if (!pf) return;
  options.priceFormat = resolvePriceFormat(pf);
}
var SeriesHandle = class {
  constructor(chart, model) {
    this.chart = chart;
    this.model = model;
    this.subs = /* @__PURE__ */ new Set();
  }
  seriesType() {
    return this.model.def.type;
  }
  setData(data) {
    this.chart.setSeriesData(this.model, data);
    this.emit("set");
  }
  update(row, o) {
    this.chart.updateSeries(this.model, row, !!o?.append);
    this.emit("update", row);
  }
  pop(n = 1) {
    this.chart.popSeries(this.model, n);
    this.emit("set");
  }
  emit(kind, row) {
    for (const f of this.subs) {
      try {
        f(kind, row);
      } catch {
      }
    }
  }
  subscribeDataChanged(f) {
    this.subs.add(f);
  }
  unsubscribeDataChanged(f) {
    this.subs.delete(f);
  }
  data() {
    return this.model.data();
  }
  applyOptions(options) {
    mergeInto(this.model.options, options);
    this.model.invalidateExtents();
    withPriceFormat(this.model.options, options);
    this.chart.scaleFor(this.model);
    this.chart.invalidate(LAYOUT | MAIN | OVERLAY);
  }
  options() {
    return this.model.options;
  }
  priceScale() {
    return this.chart.priceScale(this.model.options.priceScaleId, this.model.paneIndex);
  }
  priceToCoordinate(price) {
    const y = this.chart.scaleFor(this.model).priceToY(price);
    return Number.isFinite(y) ? y : null;
  }
  coordinateToPrice(y) {
    const p = this.chart.scaleFor(this.model).yToPrice(y);
    return Number.isFinite(p) ? p : null;
  }
  attachPrimitive(p) {
    this.chart.attachTo(this.model.primitives, p, this);
  }
  detachPrimitive(p) {
    this.chart.detachFrom(this.model.primitives, p);
  }
  paneIndex() {
    return this.model.paneIndex;
  }
  moveToPane(i) {
    this.chart.moveSeries(this.model, i);
  }
};
var Chart = class {
  constructor(container, options) {
    this.link = null;
    this.index = new TimeIndex();
    this.paneList = [];
    this.series = [];
    this.handles = /* @__PURE__ */ new Map();
    this.cssW = 0;
    this.cssH = 0;
    this.plotL = 0;
    this.plotW = 0;
    this.leftW = 0;
    this.rightW = 0;
    this.panesH = 0;
    this.timeH = 0;
    this.colors = { ...lightTheme };
    this.timeTicks = [];
    this.needsInitialView = true;
    this.lastRange = null;
    this.cross = null;
    this.inspect = false;
    this.drag = { pane: 0, side: "right" };
    this.dirty = 0;
    this.raf = 0;
    this.removed = false;
    this.crossSubs = /* @__PURE__ */ new Set();
    this.clickSubs = /* @__PURE__ */ new Set();
    this.rangeSubs = /* @__PURE__ */ new Set();
    this.rtSubs = /* @__PURE__ */ new Set();
    this.removeSubs = /* @__PURE__ */ new Set();
    this.lastRT = true;
    this.cleanups = [];
    this.pendingView = null;
    this.handlers = [];
    this.forcedCursor = null;
    this.rootCursor = "";
    this.linkAnchor = null;
    this.darkQuery = null;
    this.motionQuery = null;
    this.crossShownAt = -1;
    this.container = container;
    this.doc = container.ownerDocument;
    const win = this.doc.defaultView;
    if (!win) throw new Error("Chartist Lite: the container is not in a window");
    this.win = win;
    this.opts = defaultChartOptions();
    this.applyOptionPatch(options);
    this.paneScaleDefaults = { right: clone(this.opts.rightPriceScale), left: clone(this.opts.leftPriceScale) };
    this.ts = new TimeScaleModel(this.opts.timeScale);
    this.index.setZone(this.zone());
    const root = this.doc.createElement("div");
    cssReset(root, {
      position: "relative",
      overflow: "hidden",
      display: "block",
      "user-select": "none",
      "-webkit-user-select": "none",
      "-webkit-tap-highlight-color": "transparent",
      direction: "ltr",
      "text-align": "left"
    });
    root.setAttribute("dir", "ltr");
    root.tabIndex = 0;
    root.setAttribute("role", "application");
    root.setAttribute("aria-roledescription", "chart");
    this.root = root;
    this.main = new CanvasLayer(this.doc, () => this.invalidate(LAYOUT | MAIN | OVERLAY));
    this.top = new CanvasLayer(this.doc, () => this.invalidate(LAYOUT | MAIN | OVERLAY));
    root.appendChild(this.main.canvas);
    root.appendChild(this.top.canvas);
    this.mainText = new TextPainter(this.main.ctx);
    this.topText = new TextPainter(this.top.ctx);
    const id = `chartist-lite-${++uid}-${Math.random().toString(36).slice(2, 8)}`;
    const help = this.doc.createElement("div");
    help.id = `${id}-help`;
    hideVisually(help);
    root.appendChild(help);
    root.setAttribute("aria-describedby", help.id);
    this.live = this.doc.createElement("div");
    this.live.setAttribute("aria-live", "polite");
    this.live.setAttribute("aria-atomic", "true");
    hideVisually(this.live);
    root.appendChild(this.live);
    container.appendChild(root);
    this.paneList.push(this.newPane(0));
    this.darkQuery = win.matchMedia?.("(prefers-color-scheme: dark)") ?? null;
    this.motionQuery = win.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;
    if (this.darkQuery) {
      const onScheme = () => {
        if (this.opts.theme === "auto") this.invalidate(LAYOUT | MAIN | OVERLAY);
      };
      this.darkQuery.addEventListener?.("change", onScheme);
      this.cleanups.push(() => this.darkQuery?.removeEventListener?.("change", onScheme));
    }
    const RO = win.ResizeObserver;
    if (RO) {
      const ro = new RO(() => {
        if (this.opts.autoSize) this.invalidate(LAYOUT | MAIN | OVERLAY);
      });
      ro.observe(container);
      this.cleanups.push(() => ro.disconnect());
    }
    this.watchPixelRatio();
    this.input = new InputController(this);
    this.syncDom();
    this.invalidate(LAYOUT | MAIN | OVERLAY);
  }
  // ── options ──
  applyOptionPatch(patch) {
    if (patch && typeof patch === "object") {
      const p = { ...patch };
      if (typeof p.attribution === "boolean") p.attribution = { visible: p.attribution };
      if (typeof p.legend === "boolean") p.legend = { visible: p.legend };
      mergeInto(this.opts, p);
    }
    this.opts.fontSize = Math.max(MIN_FONT_SIZE, Number(this.opts.fontSize) || MIN_FONT_SIZE);
    const tz = this.opts.timeScale.timeZone;
    if (tz !== "local" && !isValidTimeZone(tz)) {
      throw new RangeError(`Chartist Lite: unknown time zone "${tz}"`);
    }
  }
  zone() {
    const tz = this.opts.timeScale.timeZone;
    return tz === "local" ? localTimeZone() : tz;
  }
  applyOptions(patch) {
    const ts = patch.timeScale;
    this.applyOptionPatch(patch);
    const p = patch;
    if (p.rightPriceScale) mergeInto(this.paneScaleDefaults.right, p.rightPriceScale);
    if (p.leftPriceScale) mergeInto(this.paneScaleDefaults.left, p.leftPriceScale);
    if (ts?.barSpacing !== void 0) this.ts.barSpacing = this.opts.timeScale.barSpacing;
    if (ts?.rightOffset !== void 0) this.ts.rightOffset = this.opts.timeScale.rightOffset;
    if (this.index.setZone(this.zone())) this.cross = null;
    this.syncDom();
    this.invalidate(LAYOUT | MAIN | OVERLAY);
  }
  options() {
    return this.opts;
  }
  resolveColors() {
    const dark = this.opts.theme === "dark" || this.opts.theme === "auto" && !!this.darkQuery?.matches;
    this.colors = { ...dark ? darkTheme : lightTheme, ...this.opts.colors };
  }
  syncDom() {
    const o = this.opts;
    this.root.setAttribute("aria-label", o.ariaLabel);
    const help = this.root.querySelector(`#${CSS_ESCAPE(this.root.getAttribute("aria-describedby") ?? "")}`);
    if (help) help.textContent = o.ariaDescription;
    css(this.root, {
      width: o.autoSize ? "100%" : `${o.width}px`,
      height: o.autoSize ? "100%" : `${o.height}px`,
      "touch-action": this.handlers.some((h) => h.blocksTouch?.()) ? "none" : touchActionFor(o.interaction)
    });
    if (o.attribution.visible && !this.link) this.makeLink();
    else if (!o.attribution.visible && this.link) {
      this.link.remove();
      this.link = null;
      this.linkAnchor = null;
    }
  }
  /**
   * The attribution link. It lives in a closed shadow root on a small host, so the page's `a {}` / `a::after {}`
   * rules cannot restyle it; every style is a CSSOM write (CSP-safe). Pointer input on it is left to the browser
   * (see `isLink`), so a click opens it.
   */
  makeLink() {
    const host = this.doc.createElement("span");
    cssReset(host, { position: "absolute", "z-index": "1", display: "block", width: "auto", height: "auto" });
    host.setAttribute("data-chartist-attribution", "");
    const a = this.doc.createElement("a");
    a.href = ATTRIBUTION_URL;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "Chartist";
    a.title = "Chart by Chartist Lite";
    cssReset(a, {
      display: "block",
      position: "static",
      padding: "2px 4px",
      "border-radius": "4px",
      "line-height": "16px",
      opacity: "0.75",
      cursor: "pointer",
      "white-space": "nowrap",
      "pointer-events": "auto"
    });
    let root = null;
    try {
      root = host.attachShadow({ mode: "closed" });
    } catch {
      root = null;
    }
    if (root) root.appendChild(a);
    else host.appendChild(a);
    this.root.appendChild(host);
    this.link = host;
    this.linkAnchor = a;
  }
  /** True for an event target that is the attribution link (or its host): input leaves it to the browser. */
  isLink(target) {
    if (!!this.link && (target === this.link || target === this.linkAnchor)) return true;
    return this.paneList.some((p) => p.legend !== null && target === p.legend.host);
  }
  placeLink() {
    const host = this.link;
    const a = this.linkAnchor;
    if (!host || !a) return;
    const p0 = this.paneList[0];
    css(a, { font: `400 ${MIN_FONT_SIZE}px ${this.opts.fontFamily}`, color: this.colors.mutedText });
    const pos = this.opts.attribution.position;
    const inset = 6;
    const box = { left: "auto", right: "auto", top: "auto", bottom: "auto" };
    if (pos === "axis-corner" && (this.rightW > 0 || this.leftW > 0) && this.timeH > 0) {
      if (this.rightW > 0) box.right = "2px";
      else box.left = "2px";
      box.top = `${this.panesH + Math.max(0, (this.timeH - 20) / 2)}px`;
    } else {
      if (pos.endsWith("right")) box.right = `${this.rightW + inset}px`;
      else box.left = `${this.plotL + inset}px`;
      if (pos.startsWith("top")) box.top = `${p0.top + inset}px`;
      else box.bottom = `${this.cssH - (p0.top + p0.height) + inset}px`;
    }
    css(host, box);
  }
  watchPixelRatio() {
    let mq = null;
    const listen = () => {
      mq = this.win.matchMedia?.(`(resolution: ${this.win.devicePixelRatio || 1}dppx)`) ?? null;
      mq?.addEventListener?.("change", onChange, { once: true });
    };
    const onChange = () => {
      if (this.removed) return;
      this.invalidate(LAYOUT | MAIN | OVERLAY);
      listen();
    };
    listen();
    this.cleanups.push(() => mq?.removeEventListener?.("change", onChange));
  }
  // ── scheduling ──
  invalidate(mask) {
    if (this.removed) return;
    this.dirty |= mask;
    if (!this.raf) this.raf = this.win.requestAnimationFrame(() => this.frame());
  }
  paint() {
    if (this.raf) {
      this.win.cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
    this.dirty |= LAYOUT | MAIN | OVERLAY;
    this.frame();
  }
  frame() {
    this.raf = 0;
    if (this.removed) return;
    const m = this.dirty;
    this.dirty = 0;
    if (m & LAYOUT) this.measure();
    if (m & (MAIN | LAYOUT)) this.paintMain();
    if (m) this.paintOverlay();
    if (m) this.syncLegends();
  }
  measure() {
    this.resolveColors();
    const w = this.opts.autoSize ? this.container.clientWidth : this.opts.width;
    const h = this.opts.autoSize ? this.container.clientHeight : this.opts.height;
    this.cssW = Math.max(0, Math.floor(w));
    this.cssH = Math.max(0, Math.floor(h));
    const dpr = this.win.devicePixelRatio || 1;
    this.main.resize(this.cssW, this.cssH, dpr);
    this.top.resize(this.cssW, this.cssH, dpr);
    this.mainText.setFont(this.opts.fontFamily, this.opts.fontSize);
    this.topText.setFont(this.opts.fontFamily, this.opts.fontSize);
  }
  // ── panes ──
  newPane(index) {
    const scales = /* @__PURE__ */ new Map();
    scales.set("right", new PriceScaleModel("right", index === 0 ? this.opts.rightPriceScale : clone(this.paneScaleDefaults.right)));
    scales.set("left", new PriceScaleModel("left", index === 0 ? this.opts.leftPriceScale : clone(this.paneScaleDefaults.left)));
    const pane = {
      scales,
      stretch: index === 0 ? 3 : 1,
      top: 0,
      height: 0,
      prims: [],
      ticks: { left: [], right: [] },
      tags: { left: [], right: [] },
      shown: { left: false, right: false },
      divider: null,
      legend: null
    };
    if (index > 0) pane.divider = this.makeDivider();
    return pane;
  }
  /** A keyboard-reachable separator above a pane: drag or arrow keys move it. */
  makeDivider() {
    const d = this.doc.createElement("div");
    d.tabIndex = 0;
    d.setAttribute("role", "separator");
    d.setAttribute("aria-orientation", "horizontal");
    d.setAttribute("aria-label", "Resize panes");
    cssReset(d, { position: "absolute", left: "0", height: this.win.matchMedia?.("(pointer:coarse)").matches ? "44px" : "11px", cursor: "row-resize", "z-index": "2", "touch-action": "none", "border-radius": "4px", display: "block" });
    const indexOf = () => this.paneList.findIndex((p) => p.divider === d);
    let start = null;
    const stop = (e) => e.stopPropagation();
    d.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      e.preventDefault();
      try {
        d.setPointerCapture(e.pointerId);
      } catch {
      }
      start = { y: e.clientY, heights: this.paneList.map((p) => p.height) };
    });
    d.addEventListener("pointermove", (e) => {
      e.stopPropagation();
      if (!start) return;
      this.applyHeights(moveSeparator(start.heights, indexOf() - 1, e.clientY - start.y, MIN_PANE));
    });
    const end = (e) => {
      e.stopPropagation();
      start = null;
    };
    d.addEventListener("pointerup", end);
    d.addEventListener("pointercancel", end);
    d.addEventListener("dblclick", stop);
    d.addEventListener("wheel", stop);
    d.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 40 : 8;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      if (!dy) return;
      e.preventDefault();
      e.stopPropagation();
      this.applyHeights(moveSeparator(this.paneList.map((p) => p.height), indexOf() - 1, dy, MIN_PANE));
    });
    const ring = () => {
      css(d, { "box-shadow": focusVisibleOn(d) ? `inset 0 0 0 2px ${this.colors.focusRing}` : "none" });
    };
    d.addEventListener("focus", ring);
    d.addEventListener("blur", ring);
    this.root.appendChild(d);
    return d;
  }
  /** Set pane heights in px: the stretch factors become the heights, so proportions survive a resize. */
  applyHeights(heights) {
    heights.forEach((h, i) => {
      if (this.paneList[i]) this.paneList[i].stretch = Math.max(1, h);
    });
    this.invalidate(LAYOUT | MAIN | OVERLAY);
  }
  paneOf(i) {
    return this.paneList[Math.max(0, Math.min(this.paneList.length - 1, i))];
  }
  /** Pane index for a requested index: an index past the last pane adds one pane. */
  claimPane(i) {
    const want = Number.isFinite(i) ? Math.max(0, Math.floor(i)) : 0;
    if (want < this.paneList.length) return want;
    this.paneList.push(this.newPane(this.paneList.length));
    return this.paneList.length - 1;
  }
  /** Remove every empty pane below the top one; later series move up. */
  prunePanes() {
    for (let i = this.paneList.length - 1; i >= 1; i--) {
      if (this.series.some((s) => s.paneIndex === i)) continue;
      const pane = this.paneList[i];
      for (const p of pane.prims) p.detached?.();
      pane.divider?.remove();
      pane.legend?.remove();
      this.paneList.splice(i, 1);
      for (const s of this.series) if (s.paneIndex > i) s.paneIndex--;
    }
    if (this.cross && this.cross.pane >= this.paneList.length) this.cross = null;
  }
  moveSeries(model, i) {
    const id = model.options.priceScaleId;
    const from = this.paneOf(model.paneIndex).scales.get(id);
    model.paneIndex = this.claimPane(i);
    const to = this.paneOf(model.paneIndex);
    if (from && id !== "right" && id !== "left" && !to.scales.has(id)) to.scales.set(id, new PriceScaleModel(id, clone(from.options)));
    this.prunePanes();
    this.scaleFor(model);
    this.invalidate(LAYOUT | MAIN | OVERLAY);
  }
  ensureScale(id, paneIndex = 0) {
    const pane = this.paneOf(paneIndex);
    let s = pane.scales.get(id);
    if (!s) {
      s = new PriceScaleModel(id, { mode: "linear", autoScale: true, scaleMargins: { top: 0.1, bottom: 0.1 }, visible: false });
      pane.scales.set(id, s);
    }
    return s;
  }
  scaleFor(m) {
    return this.ensureScale(m.options.priceScaleId, m.paneIndex);
  }
  // ── data ──
  addSeries(def, options, paneIndex = 0) {
    if (!def || typeof def.draw !== "function" || typeof def.normalize !== "function") {
      throw new TypeError("Chartist Lite: addSeries needs a series definition, e.g. CandlestickSeries");
    }
    const opts = mergeInto(mergeInto(commonDefaults(), clone(def.defaults)), options);
    withPriceFormat(opts, options);
    const model = new SeriesModel(def, opts);
    model.paneIndex = this.claimPane(paneIndex);
    this.series.push(model);
    this.scaleFor(model);
    if (def.ordinal && this.lead === model) this.rebuildIndex();
    const handle = new SeriesHandle(this, model);
    this.handles.set(model, handle);
    this.invalidate(LAYOUT | MAIN | OVERLAY);
    return handle;
  }
  removeSeries(api) {
    const model = api.model;
    const i = this.series.indexOf(model);
    if (i < 0) return;
    for (const p of model.primitives) p.detached?.();
    this.series.splice(i, 1);
    this.handles.delete(model);
    this.prunePanes();
    this.rebuildIndex();
    this.invalidate(LAYOUT | MAIN | OVERLAY);
  }
  /** The kind of time the OTHER series use (true = business days), or null when none has data. */
  kindOf(model) {
    for (const s of this.series) if (s !== model && s.businessDays !== null) return s.businessDays;
    return null;
  }
  /**
   * The series that makes an ordinal (brick) axis: the first one whose definition has `ordinal`; null for a calendar
   * axis. Every other series of an ordinal chart is placed row for row (row i at slot i) while its times match.
   */
  get lead() {
    for (const s of this.series) if (s.def.ordinal) return s;
    return null;
  }
  setSeriesData(model, data) {
    if (!Array.isArray(data)) throw new TypeError("Chartist Lite: setData needs an array of rows");
    const lead = this.lead;
    model.setData(data, this.kindOf(model), !!lead, lead && lead !== model ? this.index : null);
    this.rebuildIndex();
  }
  updateSeries(model, row, append = false) {
    const lead = this.lead;
    const idx = this.index;
    const { kind, t } = model.update(row, this.kindOf(model), append, !!lead, lead && lead !== model ? idx : null);
    const i = model.count - 1;
    if (lead && kind === "append") {
      if (model === lead) {
        if (!idx.count) {
          idx.businessDays = !!model.businessDays;
          idx.setZone(this.zone());
        }
        model.pos[i] = idx.append(t);
        for (const s of this.series) if (s !== lead && s.count > i && s.pos[i] === OFF && (!i || s.pos[i - 1] === i - 1) && s.times[i] === t) s.pos[i] = i;
        this.ts.count = idx.count;
        this.ts.onAppend(1);
        if (idx.count === 1) this.needsInitialView = true;
      } else model.pos[i] = i < idx.count && (!i || model.pos[i - 1] === i - 1) ? i : OFF;
    }
    if (kind === "replace" || lead) {
      this.invalidate(MAIN | OVERLAY);
      return;
    }
    if (idx.count === 0 || t > idx.times[idx.count - 1]) {
      if (idx.count === 0) {
        idx.businessDays = !!model.businessDays;
        idx.setZone(this.zone());
      }
      model.pos[model.count - 1] = idx.append(t);
      this.ts.count = idx.count;
      this.ts.onAppend(1);
      if (idx.count === 1) this.needsInitialView = true;
    } else {
      const slot = idx.indexOf(t);
      if (slot >= 0) model.pos[model.count - 1] = slot;
      else {
        this.rebuildIndex();
        return;
      }
    }
    this.invalidate(MAIN | OVERLAY);
  }
  /** Remove the last `n` rows of a series: O(n) on an ordinal axis, an axis rebuild on a calendar one. */
  popSeries(model, n) {
    const before = model.count;
    model.pop(n);
    const lead = this.lead;
    if (!lead) {
      this.rebuildIndex();
      return;
    }
    if (model === lead) {
      this.index.truncate(model.count);
      for (const s of this.series) for (let i = model.count; i < s.count; i++) s.pos[i] = OFF;
      this.ts.count = this.index.count;
      this.ts.onAppend(model.count - before);
      this.cross = null;
    }
    this.invalidate(MAIN | OVERLAY);
  }
  rebuildIndex() {
    const hadData = this.index.count > 0;
    const prevCount = this.index.count;
    const business = this.series.some((s) => s.businessDays === true);
    const lead = this.lead;
    this.index.setZone(this.zone());
    this.index.rebuild((lead ? [lead] : this.series).map((s) => ({ times: s.times, count: s.count })), business, !!lead);
    for (const s of this.series) s.remap(this.index);
    this.ts.count = this.index.count;
    if (!hadData && this.index.count > 0) this.needsInitialView = true;
    else this.ts.onShrink(prevCount);
    this.cross = null;
    this.invalidate(MAIN | OVERLAY);
  }
  /** The time of slot `i` as given in the data (the first series holding it), else seconds. */
  timeAt(slot) {
    if (slot < 0 || slot >= this.index.count) return void 0;
    for (const s of this.series) {
      const r = s.rowAtSlot(slot);
      if (r >= 0) {
        const row = s.rows[r];
        if (row) return row.time;
      }
    }
    return this.index.times[slot];
  }
  // ── primitives ──
  attachTo(list, p, series) {
    if (list.includes(p)) return;
    list.push(p);
    p.attached?.({ requestUpdate: () => this.invalidate(MAIN | OVERLAY), requestOverlay: () => this.invalidate(OVERLAY), series });
    this.invalidate(LAYOUT | MAIN | OVERLAY);
  }
  detachFrom(list, p) {
    const i = list.indexOf(p);
    if (i < 0) return;
    list.splice(i, 1);
    p.detached?.();
    this.invalidate(LAYOUT | MAIN | OVERLAY);
  }
  attachPrimitive(p) {
    this.attachTo(this.paneList[0].prims, p, null);
  }
  detachPrimitive(p) {
    this.detachFrom(this.paneList[0].prims, p);
  }
  // ── scales and layout ──
  seriesIn(pane) {
    return this.series.filter((s) => s.paneIndex === pane);
  }
  mainSeriesOf(scaleId, pane) {
    for (const s of this.series) if (s.paneIndex === pane && s.options.priceScaleId === scaleId && s.options.visible) return s;
    return null;
  }
  formatOf(scaleId, pane) {
    const s = this.mainSeriesOf(scaleId, pane);
    return resolvePriceFormat(s?.options.priceFormat);
  }
  precisionOf(scaleId, pane) {
    return this.formatOf(scaleId, pane).precision;
  }
  /** Axis / tag / crosshair text for a price on a scale. */
  priceText(scale, price, pane) {
    if (scale.options.mode === "percent") return formatPercent(scale.toScale(price), 2);
    const f = this.opts.localization.priceFormatter;
    return f ? f(price) : formatPrice(price, this.precisionOf(scale.id, pane));
  }
  autoscale() {
    const r = this.ts.visibleLogicalRange();
    const from = r ? Math.max(0, Math.ceil(r.from - 0.5)) : 0;
    const to = r ? Math.min(this.index.count - 1, Math.floor(r.to + 0.5)) : -1;
    this.paneList.forEach((pane, pi) => {
      for (const scale of pane.scales.values()) {
        scale.height = pane.height;
        if (!scale.options.autoScale && !scale.isEmpty()) continue;
        const log = scale.options.mode === "log";
        let lo = Infinity;
        let hi = -Infinity;
        let base = NaN;
        const take = (l, h) => {
          if (log && !(l > 0)) l = h > 0 ? h : NaN;
          if (l < lo) lo = l;
          if (h > hi) hi = h;
        };
        for (const s of this.series) {
          if (s.paneIndex !== pi || s.options.priceScaleId !== scale.id || !s.options.visible || s.count === 0 || to < from) continue;
          const rr = s.rowRange(from, to);
          if (rr) {
            const def = s.def;
            const rows = s.rows;
            if (log) {
              for (let i = rr.from; i <= rr.to; i++) {
                const row = rows[i];
                if (row) take(def.low(row, s.options), def.high(row, s.options));
              }
            } else {
              s.extents(rr.from, rr.to, ext);
              if (ext[1] >= ext[0]) take(ext[0], ext[1]);
            }
            for (let i = rr.from; i <= rr.to && Number.isNaN(base); i++) {
              const row = rows[i];
              if (row) {
                const v = def.value(row);
                if (v !== 0 && Number.isFinite(v)) base = v;
              }
            }
          }
          if (r) for (const p of s.primitives) {
            const a = p.autoscale?.(r);
            if (a) take(a.min, a.max);
          }
        }
        if (r) {
          for (const p of pane.prims) {
            if ((p.priceScaleId ?? "right") !== scale.id) continue;
            const a = p.autoscale?.(r);
            if (a) take(a.min, a.max);
          }
        }
        if (!(hi >= lo)) {
          scale.min = NaN;
          scale.max = NaN;
          continue;
        }
        if (!Number.isNaN(base)) scale.base = base;
        scale.fit(lo, hi);
      }
    });
  }
  /** Ticks for each pane's left and right axis, and the width each side needs. */
  planPriceAxes() {
    const fs = this.opts.fontSize;
    const need = { left: 0, right: 0 };
    this.paneList.forEach((pane, pi) => {
      for (const side of ["left", "right"]) {
        const scale = pane.scales.get(side);
        pane.ticks[side] = [];
        pane.shown[side] = scale.options.visible && !scale.isEmpty();
        if (!pane.shown[side]) continue;
        const { lo, hi } = scale.edgePrices();
        const pMin = Math.min(lo, hi);
        const pMax = Math.max(lo, hi);
        const minMove = this.formatOf(side, pi).minMove;
        pane.ticks[side] = priceTicks({
          pMin,
          pMax,
          priceH: pane.height,
          mode: scale.options.mode,
          minGapPx: fs * 2.6,
          anchor: scale.base,
          minStep: scale.options.mode === "linear" ? minMove : 0
        });
        let w = 0;
        for (const t of pane.ticks[side]) w = Math.max(w, this.mainText.measure(this.priceText(scale, t.price, pi)));
        for (const p of [pMin, pMax]) w = Math.max(w, this.mainText.measure(this.priceText(scale, p, pi)));
        need[side] = Math.max(need[side], Math.ceil(w + 2 * AXIS_PAD), fs * 4);
      }
    });
    return need;
  }
  layout() {
    const fs = this.opts.fontSize;
    this.timeH = this.opts.timeScale.visible ? Math.round(fs + 16) : 0;
    this.panesH = Math.max(0, this.cssH - this.timeH);
    const boxes = layoutPanes(this.paneList.map((p) => p.stretch), this.panesH, SEPARATOR, MIN_PANE);
    this.paneList.forEach((p, i) => {
      p.top = boxes[i].top;
      p.height = boxes[i].height;
    });
    let appliedView = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      this.plotL = this.leftW;
      this.plotW = Math.max(0, this.cssW - this.leftW - this.rightW);
      this.ts.width = this.plotW;
      this.ts.count = this.index.count;
      if (this.needsInitialView && this.index.count > 0 && this.plotW > 0) {
        this.ts.reset();
        this.needsInitialView = false;
      }
      if (this.pendingView && this.index.count > 0 && this.plotW > 0) {
        this.needsInitialView = false;
        this.applyView(this.pendingView);
        appliedView = true;
      }
      this.ts.clamp();
      this.autoscale();
      const need = this.planPriceAxes();
      let changed = false;
      for (const side of ["left", "right"]) {
        const cur = side === "left" ? this.leftW : this.rightW;
        if (need[side] > cur || need[side] < cur - 8 || need[side] === 0 && cur !== 0) {
          if (side === "left") this.leftW = need[side];
          else this.rightW = need[side];
          changed = true;
        }
      }
      if (!changed) break;
    }
    if (appliedView) this.pendingView = null;
    this.timeTicks = [];
    const vis = this.ts.visibleBars();
    if (this.opts.timeScale.visible && vis) {
      const idx = this.index;
      this.timeTicks = planTimeTicks({
        cal: idx.cal,
        count: idx.count,
        from: vis.from,
        to: vis.to,
        xOf: (i) => this.ts.indexToX(i),
        barSpacing: this.ts.barSpacing,
        plotW: this.plotW,
        kind: idx.kind,
        measure: (text, weight) => this.mainText.measure(text, weight),
        text: { hours12: this.opts.localization.hours12, dateOrder: this.opts.localization.dateOrder },
        starts: { day: idx.dayStarts, dayCount: idx.dayStartCount, month: idx.monthStarts, monthCount: idx.monthStartCount },
        tickText: this.lead?.def.ordinal?.tickText
      });
    }
    this.paneList.forEach((p, i) => {
      if (!p.divider) return;
      const above = this.paneList[i - 1];
      const st = p.divider.style;
      st.top = `${p.top - SEPARATOR / 2 - parseFloat(st.height) / 2}px`;
      st.width = `${this.cssW}px`;
      const pct = Math.round(above.height / Math.max(1, above.height + p.height) * 100);
      p.divider.setAttribute("aria-valuenow", String(pct));
    });
    this.placeLink();
  }
  // ── painting ──
  paintMain() {
    this.layout();
    const { ctx, hpr, vpr } = this.main;
    const bw = this.main.canvas.width;
    const bh = this.main.canvas.height;
    const c = this.colors;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = c.background;
    ctx.fillRect(0, 0, bw, bh);
    const xL = Math.round(this.plotL * hpr);
    const xR = Math.round((this.plotL + this.plotW) * hpr);
    const vis = this.ts.visibleBars();
    this.paneList.forEach((pane, pi) => {
      const yT = Math.round(pane.top * vpr);
      const yB = Math.round((pane.top + pane.height) * vpr);
      const gridSide = pane.shown.right ? "right" : "left";
      const gridScale = pane.scales.get(gridSide);
      ctx.fillStyle = c.grid;
      if (this.opts.grid.horzLines) for (const t of pane.ticks[gridSide]) {
        const y = Math.round((pane.top + gridScale.priceToY(t.price)) * vpr);
        if (y >= yT && y < yB) ctx.fillRect(xL, y, xR - xL, 1);
      }
      if (this.opts.grid.vertLines) for (const t of this.timeTicks) ctx.fillRect(Math.floor((this.plotL + t.x) * hpr), yT, 1, yB - yT);
      if (pi > 0) {
        ctx.fillStyle = c.paneSeparator;
        ctx.fillRect(0, Math.round((pane.top - SEPARATOR) * vpr), bw, Math.max(1, Math.round(SEPARATOR * vpr)));
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(xL, yT, xR - xL, yB - yT);
      ctx.clip();
      this.drawPrimitives(pi, "bottom");
      if (vis) {
        for (const s of this.series) if (s.paneIndex === pi) this.drawSeries(s, pane, pi, vis, { x: xL, y: yT, width: xR - xL, height: yB - yT });
      }
      this.drawPrimitives(pi, "normal");
      this.drawPriceLines(pane, pi, xL, xR);
      this.drawPrimitives(pi, "top");
      ctx.restore();
      ctx.setTransform(hpr, 0, 0, vpr, 0, 0);
      for (const side of ["left", "right"]) if (pane.shown[side] && (side === "left" ? this.leftW : this.rightW) > 0) this.drawPriceAxis(pane, pi, side);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    });
    if (this.timeH > 0) {
      ctx.setTransform(hpr, 0, 0, vpr, 0, 0);
      const y = this.panesH + this.timeH / 2;
      for (const t of this.timeTicks) this.mainText.draw(t.text, this.plotL + t.textX, y, t.level === 1 ? c.mutedText : c.text, tickWeight(t.level), "center");
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    const empty = this.opts.localization.noDataText;
    if (this.index.count === 0 && empty && this.plotW > 0) {
      const p0 = this.paneList[0];
      ctx.setTransform(hpr, 0, 0, vpr, 0, 0);
      this.mainText.draw(empty, this.plotL + this.plotW / 2, p0.top + p0.height / 2, c.mutedText, 400, "center");
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    const range = this.ts.visibleLogicalRange();
    if (this.rangeSubs.size > 0 && (range?.from !== this.lastRange?.from || range?.to !== this.lastRange?.to)) {
      for (const h of this.rangeSubs) h(range ? { ...range } : null);
    }
    this.lastRange = range;
    const rt = this.atRealTime();
    if (rt !== this.lastRT) {
      this.lastRT = rt;
      for (const h of this.rtSubs) h(rt);
    }
  }
  /** The newest bar is in view (not scrolled back into history). */
  atRealTime() {
    return this.index.count === 0 || this.ts.rightOffset >= -0.5;
  }
  drawSeries(s, pane, pi, vis, rect2) {
    if (!s.options.visible || s.count === 0) return;
    const rr = s.rowRange(vis.from, vis.to);
    if (!rr) return;
    const scale = this.scaleFor(s);
    if (scale.isEmpty()) return;
    const { hpr, vpr } = this.main;
    const ts = this.ts;
    const pos = s.pos;
    const left = this.plotL;
    const top = pane.top;
    const from = Math.max(0, rr.from - 1);
    const to = Math.min(s.count - 1, rr.to + 1);
    const x = (i) => (left + ts.indexToX(pos[i])) * hpr;
    const scope = {
      ctx: this.main.ctx,
      pixelRatio: hpr,
      rows: s.rows,
      from,
      to,
      x,
      y: (p) => (top + scale.priceToY(p)) * vpr,
      barSpacing: ts.barSpacing * hpr,
      options: s.options,
      colors: this.colors,
      pane: rect2,
      decimate: (access) => decimateColumns(s.rows, from, to, x, access),
      paneIndex: pi,
      values: s.vals,
      lows: s.lows,
      highs: s.highs,
      slots: pos,
      // x(i) = (left + width - (rightIndex - slot + 0.5) * spacing) * hpr = xOrigin + xStep * slot
      xOrigin: (left + ts.width - (ts.rightIndex() + 0.5) * ts.barSpacing) * hpr,
      xStep: ts.barSpacing * hpr,
      // Only worth building when rows are denser than device pixels.
      valueBlocks: ts.barSpacing * hpr < 1 ? s.valueBlocks() : void 0
    };
    this.main.ctx.save();
    s.def.draw(scope);
    this.main.ctx.restore();
  }
  drawPriceLines(pane, pi, xL, xR) {
    const { ctx, hpr, vpr } = this.main;
    for (const s of this.series) {
      if (s.paneIndex !== pi || !s.options.visible || !s.options.priceLineVisible) continue;
      const row = s.lastRow();
      if (!row) continue;
      const y = this.scaleFor(s).priceToY(s.def.value(row));
      if (!Number.isFinite(y)) continue;
      const yd = Math.floor((pane.top + y) * vpr) + 0.5;
      ctx.save();
      ctx.strokeStyle = s.def.lastValueColor(row, s.options, this.colors, s.lastRow(1));
      ctx.lineWidth = 1;
      ctx.setLineDash([Math.max(1, Math.round(2 * hpr)), Math.max(1, Math.round(3 * hpr))]);
      ctx.beginPath();
      ctx.moveTo(xL, yd);
      ctx.lineTo(xR, yd);
      ctx.stroke();
      ctx.restore();
    }
  }
  primitiveScope(p, ctx, owner, pi, text, hpr) {
    const pane = this.paneOf(pi);
    const scale = owner ? this.scaleFor(owner) : this.ensureScale(p.priceScaleId ?? "right", pi);
    const left = this.plotL;
    return {
      ctx,
      pixelRatio: hpr,
      pane: { x: left, y: pane.top, width: this.plotW, height: pane.height },
      colors: this.colors,
      fontFamily: this.opts.fontFamily,
      fontSize: this.opts.fontSize,
      visibleLogicalRange: this.ts.visibleLogicalRange(),
      timeToX: (time) => {
        const slot = this.index.indexOf(timeToSeconds(time));
        return slot >= 0 ? left + this.ts.indexToX(slot) : null;
      },
      logicalToX: (l) => left + this.ts.indexToX(l),
      priceToY: (price) => {
        const y = scale.priceToY(price);
        return Number.isFinite(y) ? pane.top + y : null;
      },
      text: (t, x, y, color, weight, align) => text.draw(t, x, y, color, weight, align),
      measureText: (t, weight) => text.measure(t, weight),
      formatPrice: (price) => this.priceText(scale, price, pi),
      seriesRowAt: owner ? (time) => {
        const slot = this.index.indexOf(timeToSeconds(time));
        const r = slot >= 0 ? owner.rowAtSlot(slot) : -1;
        return r >= 0 ? owner.rows[r] : null;
      } : void 0
    };
  }
  eachPrimitive(pi, fn) {
    const list = [];
    for (const p of this.paneOf(pi).prims) list.push([p, null]);
    for (const s of this.series) if (s.paneIndex === pi && s.options.visible) for (const p of s.primitives) list.push([p, s]);
    for (const [p, owner] of list) fn(p, owner);
  }
  drawPrimitives(pi, z) {
    const { ctx, hpr, vpr } = this.main;
    this.eachPrimitive(pi, (p, owner) => {
      if (!p.draw || (p.zOrder ?? "normal") !== z) return;
      ctx.save();
      ctx.setTransform(hpr, 0, 0, vpr, 0, 0);
      p.draw(this.primitiveScope(p, ctx, owner, pi, this.mainText, hpr));
      ctx.restore();
    });
  }
  tagHeight() {
    return this.opts.fontSize + 8;
  }
  /** Axis extent of a side in CSS px: [x0, x1) and where its text is right-aligned. */
  axisBox(side) {
    return side === "right" ? { x: this.plotL + this.plotW, w: this.rightW, textX: this.cssW - AXIS_PAD } : { x: 0, w: this.leftW, textX: this.leftW - AXIS_PAD };
  }
  /** `y` is chart-relative CSS px. */
  drawTag(text, ctx, side, y, label, fill, color) {
    const h = this.tagHeight();
    const box = this.axisBox(side);
    ctx.fillStyle = fill;
    ctx.beginPath();
    roundRect(ctx, box.x + 1, y - h / 2, box.w - 2, h, 4);
    ctx.fill();
    text.draw(label, box.textX, y, color, 500, "right");
  }
  drawPriceAxis(pane, pi, side) {
    const ctx = this.main.ctx;
    const fs = this.opts.fontSize;
    const h = this.tagHeight();
    const scale = pane.scales.get(side);
    const tags = [];
    for (const s of this.series) {
      if (s.paneIndex !== pi || !s.options.visible || !s.options.lastValueVisible || s.options.priceScaleId !== side) continue;
      const row = s.lastRow();
      if (!row) continue;
      const v = s.def.value(row);
      const y = scale.priceToY(v);
      if (!Number.isFinite(y)) continue;
      const fill = s.def.lastValueColor(row, s.options, this.colors, s.lastRow(1));
      tags.push({ y, text: this.priceText(scale, v, pi), fill, color: readableTextOn(fill), pinned: true });
    }
    this.eachPrimitive(pi, (p, owner) => {
      if (!p.priceAxisLabels) return;
      const sc = owner ? this.scaleFor(owner) : this.ensureScale(p.priceScaleId ?? "right", pi);
      if (sc !== scale) return;
      for (const l of p.priceAxisLabels(this.colors)) {
        const y = scale.priceToY(l.price);
        if (!Number.isFinite(y)) continue;
        if (!l.keepInView && (y < 0 || y > pane.height)) continue;
        tags.push({ y, text: l.text ?? this.priceText(scale, l.price, pi), fill: l.color, color: l.textColor ?? readableTextOn(l.color), pinned: !!l.keepInView });
      }
    });
    tags.sort((a, b) => a.y - b.y);
    for (let i = 1; i < tags.length; i++) if (tags[i].y - tags[i - 1].y < h) tags[i].y = tags[i - 1].y + h;
    for (const t of tags) t.y = Math.max(h / 2, Math.min(pane.height - h / 2, t.y));
    const box = this.axisBox(side);
    for (const t of pane.ticks[side]) {
      const y = scale.priceToY(t.price);
      if (!(y >= fs / 2 + 1 && y <= pane.height - fs / 2 - 1)) continue;
      if (tags.some((tag) => Math.abs(tag.y - y) < h * 0.9)) continue;
      this.mainText.draw(this.priceText(scale, t.price, pi), box.textX, pane.top + y, this.colors.mutedText, 400, "right");
    }
    for (const t of tags) this.drawTag(this.mainText, ctx, side, pane.top + t.y, t.text, t.fill, t.color);
    pane.tags[side] = tags;
  }
  paintOverlay() {
    const { ctx, hpr, vpr } = this.top;
    const c = this.colors;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.top.canvas.width, this.top.canvas.height);
    const xL = Math.round(this.plotL * hpr);
    const xR = Math.round((this.plotL + this.plotW) * hpr);
    const cross = this.cross;
    const showCross = cross !== null && this.opts.crosshair.mode !== "hidden" && this.index.count > 0;
    const now = this.win.performance?.now?.() ?? 0;
    if (!showCross) this.crossShownAt = -1;
    else if (this.crossShownAt < 0) this.crossShownAt = now;
    const fade = showCross && !this.reducedMotion() ? Math.min(1, Math.max(0, (now - this.crossShownAt) / 120)) : 1;
    if (fade < 1) this.invalidate(OVERLAY);
    ctx.globalAlpha = fade;
    if (showCross) {
      const x = this.plotL + this.ts.indexToX(cross.slot);
      const cp = this.paneOf(cross.pane);
      const y = cp.top + this.crossY(cross);
      ctx.save();
      ctx.strokeStyle = c.crosshair;
      ctx.lineWidth = 1;
      ctx.setLineDash([Math.max(2, Math.round(4 * hpr)), Math.max(2, Math.round(3 * hpr))]);
      ctx.beginPath();
      const xd = Math.floor(x * hpr) + 0.5;
      if (xd >= xL && xd <= xR) for (const p of this.paneList) {
        ctx.moveTo(xd, Math.round(p.top * vpr));
        ctx.lineTo(xd, Math.round((p.top + p.height) * vpr));
      }
      const yd = Math.floor(y * vpr) + 0.5;
      if (y >= cp.top && y <= cp.top + cp.height) {
        ctx.moveTo(xL, yd);
        ctx.lineTo(xR, yd);
      }
      ctx.stroke();
      ctx.restore();
      this.paneList.forEach((pane, pi) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(xL, Math.round(pane.top * vpr), xR - xL, Math.round(pane.height * vpr));
        ctx.clip();
        for (const s of this.series) {
          if (s.paneIndex !== pi || !s.options.visible || !s.def.crosshairMarker) continue;
          const r = s.rowAtSlot(cross.slot);
          const row = r >= 0 ? s.rows[r] : null;
          if (!row) continue;
          const m = s.def.crosshairMarker(row, s.options, c);
          if (!m) continue;
          const my = this.scaleFor(s).priceToY(m.price);
          if (!Number.isFinite(my)) continue;
          const cy = (pane.top + my) * vpr;
          ctx.beginPath();
          ctx.arc(x * hpr, cy, 4.5 * hpr, 0, Math.PI * 2);
          ctx.fillStyle = c.background;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x * hpr, cy, 3 * hpr, 0, Math.PI * 2);
          ctx.fillStyle = m.color;
          ctx.fill();
        }
        ctx.restore();
      });
    }
    this.paneList.forEach((pane, pi) => {
      this.eachPrimitive(pi, (p, owner) => {
        if (!p.drawOverlay) return;
        ctx.save();
        ctx.setTransform(hpr, 0, 0, vpr, 0, 0);
        ctx.beginPath();
        ctx.rect(this.plotL, pane.top, this.plotW, pane.height);
        ctx.clip();
        const scope = this.primitiveScope(p, ctx, owner, pi, this.topText, hpr);
        const ch = showCross && cross ? { x: this.plotL + this.ts.indexToX(cross.slot), y: this.paneOf(cross.pane).top + this.crossY(cross), logical: cross.slot } : null;
        p.drawOverlay({ ...scope, crosshair: ch });
        ctx.restore();
      });
    });
    ctx.setTransform(hpr, 0, 0, vpr, 0, 0);
    if (showCross && this.opts.crosshair.labels && cross) {
      const pane = this.paneOf(cross.pane);
      const y = this.crossY(cross);
      for (const side of ["left", "right"]) {
        const scale = pane.scales.get(side);
        if (!pane.shown[side] || (side === "left" ? this.leftW : this.rightW) <= 0 || !(y >= 0 && y <= pane.height)) continue;
        this.crossTag(pane, cross.pane, side, scale, y);
      }
      if (this.timeH > 0) {
        const label = this.stampText(cross.slot);
        const w = this.topText.measure(label, 500) + 2 * AXIS_PAD;
        const x = this.ts.indexToX(cross.slot);
        const left = this.plotL + Math.max(0, Math.min(this.plotW - w, x - w / 2));
        const h = this.tagHeight();
        let l = left;
        let r = left + w;
        for (const t of this.timeTicks) {
          const tl = this.plotL + t.textX - t.width / 2 - 2;
          const tr = this.plotL + t.textX + t.width / 2 + 2;
          if (tr > l && tl < r) {
            l = Math.min(l, tl);
            r = Math.max(r, tr);
          }
        }
        ctx.fillStyle = c.background;
        ctx.fillRect(Math.max(this.plotL, l), this.panesH, Math.min(this.plotL + this.plotW, r) - Math.max(this.plotL, l), this.timeH);
        ctx.fillStyle = c.tagBackground;
        ctx.beginPath();
        roundRect(ctx, left, this.panesH + (this.timeH - h) / 2, w, h, 4);
        ctx.fill();
        this.topText.draw(label, left + w / 2, this.panesH + this.timeH / 2, c.tagText, 500, "center");
      }
    }
    ctx.globalAlpha = 1;
    if (this.focusVisible()) {
      ctx.strokeStyle = c.focusRing;
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      ctx.strokeRect(1, 1, this.cssW - 2, this.cssH - 2);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  /** The crosshair's price tag on one axis; the axis under it is blanked to whole labels first. y is pane-relative. */
  crossTag(pane, pi, side, scale, y) {
    const ctx = this.top.ctx;
    const h = this.tagHeight();
    const ty = Math.max(h / 2, Math.min(pane.height - h / 2, y));
    let top = ty - h / 2;
    let bottom = ty + h / 2;
    const half = this.opts.fontSize / 2 + 2;
    for (const t of pane.ticks[side]) {
      const ly = scale.priceToY(t.price);
      if (ly + half > top && ly - half < bottom) {
        top = Math.min(top, ly - half);
        bottom = Math.max(bottom, ly + half);
      }
    }
    for (const t of pane.tags[side]) {
      if (t.y + h / 2 > top && t.y - h / 2 < bottom) {
        top = Math.min(top, t.y - h / 2);
        bottom = Math.max(bottom, t.y + h / 2);
      }
    }
    const box = this.axisBox(side);
    ctx.fillStyle = this.colors.background;
    const t0 = Math.max(0, top);
    ctx.fillRect(box.x, pane.top + t0, box.w, Math.min(pane.height, bottom) - t0);
    this.drawTag(this.topText, ctx, side, pane.top + ty, this.priceText(scale, scale.yToPrice(y), pi), this.colors.tagBackground, this.colors.tagText);
  }
  focusVisible() {
    return focusVisibleOn(this.root);
  }
  /** The chart or one of its parts has focus (works inside a shadow root, where the document sees only the host). */
  hasFocus() {
    try {
      return this.root.matches(":focus-within");
    } catch {
      return false;
    }
  }
  /** Could the page scroll by (dx, dy) from the chart's position? Walks the scrollable ancestors and the page. */
  pageCanScroll(dx, dy) {
    let el = this.root.parentElement ?? (this.root.getRootNode().host ?? null);
    const scroller = this.doc.scrollingElement;
    while (el) {
      const st = this.win.getComputedStyle(el);
      const isPage = el === scroller;
      const canY = isPage || /(auto|scroll|overlay)/.test(st.overflowY);
      const canX = isPage || /(auto|scroll|overlay)/.test(st.overflowX);
      if (dy !== 0 && canY && (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)) return true;
      if (dx !== 0 && canX && (dx > 0 ? el.scrollLeft + el.clientWidth < el.scrollWidth - 1 : el.scrollLeft > 0)) return true;
      el = el.parentElement ?? (el.getRootNode().host ?? null);
    }
    return false;
  }
  /** The first visible series of a pane, preferring the right scale. */
  leadSeries(pi) {
    return this.mainSeriesOf("right", pi) ?? this.mainSeriesOf("left", pi) ?? this.seriesIn(pi).find((s) => s.options.visible) ?? null;
  }
  crossY(cross) {
    if (this.opts.crosshair.mode !== "magnet" && !this.inspect) return cross.y;
    const s = this.leadSeries(cross.pane);
    if (!s) return cross.y;
    const r = s.rowAtSlot(cross.slot);
    const row = r >= 0 ? s.rows[r] : null;
    if (!row) return cross.y;
    const y = this.scaleFor(s).priceToY(s.def.value(row));
    return Number.isFinite(y) ? y : cross.y;
  }
  stampText(slot) {
    const f = this.opts.localization.timeFormatter;
    if (f) {
      const t = this.timeAt(slot);
      if (t !== void 0) return f(t);
    }
    const cal = this.index.cal;
    if (!cal.ok[slot]) return "";
    return formatStamp(
      { year: cal.year[slot], month: cal.month[slot], day: cal.day[slot], minute: cal.minute[slot], weekday: weekdayOfDay(cal.dayNum[slot]) },
      this.index.kind,
      { hours12: this.opts.localization.hours12, dateOrder: this.opts.localization.dateOrder }
    );
  }
  // ── legend ──
  /** Write each pane's legend (DOM); a pane's box is touched only when its text or place changed. */
  syncLegends() {
    const c = this.colors;
    const st = { fontFamily: this.opts.fontFamily, fontSize: this.opts.fontSize, text: c.text, muted: c.mutedText, up: c.upText, down: c.downText, background: c.background };
    const slot = this.cross ? this.cross.slot : -1;
    this.paneList.forEach((pane, pi) => {
      const titled = this.series.filter((s) => s.paneIndex === pi && s.options.visible && s.options.title);
      if (!this.opts.legend.visible || titled.length === 0 || !(this.plotW > 0)) {
        pane.legend?.hide();
        return;
      }
      if (!pane.legend) pane.legend = new LegendBox(this.doc, this.root);
      const entries = titled.map((s) => {
        let r = slot >= 0 ? s.rowAtSlot(slot) : s.count - 1;
        if (slot < 0) while (r >= 0 && !s.rows[r]) r--;
        const row = r >= 0 ? s.rows[r] : null;
        let prev = null;
        for (let k = r - 1; k >= 0 && k >= r - 64; k--) if (s.rows[k]) {
          prev = s.rows[k];
          break;
        }
        const precision = resolvePriceFormat(s.options.priceFormat).precision;
        const f = this.opts.localization.priceFormatter;
        const fmt = (v) => f ? f(v) : formatPrice(v, precision);
        const d = describeRow(row, prev, fmt, (x) => s.def.value(x));
        const colourRow = row ?? s.lastRow();
        const dot = !colourRow || isOhlc(colourRow) ? "" : s.def.lastValueColor(colourRow, s.options, c);
        return { title: s.options.title, dot, values: d.values, change: d.change };
      });
      pane.legend.update(entries, { left: this.plotL + 6, top: pane.top + 6, maxWidth: Math.floor(this.plotW - 12) }, st);
    });
  }
  // ── keyboard inspect mode and the live region ──
  /** Spoken text for a bar: its stamp, then each series' values ("open, high, low, close" or one value). */
  describeSlot(slot) {
    const parts = [this.stampText(slot)];
    for (const s of this.series) {
      if (!s.options.visible) continue;
      const r = s.rowAtSlot(slot);
      const row = r >= 0 ? s.rows[r] : null;
      if (!row) continue;
      const fmt = (v) => {
        const f = this.opts.localization.priceFormatter;
        return f ? f(v) : formatPrice(v, this.precisionOf(s.options.priceScaleId, s.paneIndex));
      };
      const name = s.options.title || s.def.type;
      const ohlc = ["open", "high", "low", "close"].every((k) => typeof row[k] === "number");
      parts.push(ohlc ? `${name}: open ${fmt(row.open)}, high ${fmt(row.high)}, low ${fmt(row.low)}, close ${fmt(row.close)}` : `${name} ${fmt(s.def.value(row))}`);
    }
    return parts.filter(Boolean).join("; ");
  }
  inspecting() {
    return this.inspect;
  }
  toggleInspect() {
    if (this.inspect) {
      this.endInspect();
      return;
    }
    if (this.index.count === 0) return;
    this.inspect = true;
    const vis = this.ts.visibleBars();
    const slot = this.cross ? this.cross.slot : vis ? Math.min(vis.to, this.index.count - 1) : this.index.count - 1;
    this.inspectAt(slot);
  }
  endInspect() {
    this.inspect = false;
    this.cross = null;
    this.live.textContent = "";
    this.invalidate(OVERLAY);
    this.fireCross(null);
  }
  inspectStep(bars) {
    if (!this.cross) return;
    this.inspectAt(this.cross.slot + bars);
  }
  inspectEdge(edge) {
    this.inspectAt(edge === "first" ? 0 : this.index.count - 1);
  }
  inspectAt(slot) {
    const s = Math.max(0, Math.min(this.index.count - 1, Math.round(slot)));
    const x = this.ts.indexToX(s);
    const margin = this.ts.barSpacing;
    if (x < margin || x > this.plotW - margin) {
      const shift = x < margin ? (x - margin) / this.ts.barSpacing : (x - (this.plotW - margin)) / this.ts.barSpacing;
      this.ts.rightOffset += Math.sign(shift) * Math.ceil(Math.abs(shift));
      this.ts.clamp();
      this.invalidate(MAIN);
    }
    this.cross = { x: this.ts.indexToX(s), y: this.paneOf(0).height / 2, slot: s, pane: 0 };
    this.live.textContent = this.describeSlot(s);
    this.invalidate(OVERLAY);
    this.fireCross({ x: this.cross.x, y: this.crossY(this.cross) });
  }
  // ── plugin input (drawing tools) ──
  pointerHandlers() {
    return this.handlers;
  }
  addPointerHandler(h) {
    this.handlers.push(h);
    this.syncDom();
    return () => {
      const i = this.handlers.indexOf(h);
      if (i >= 0) this.handlers.splice(i, 1);
      if (!this.removed) this.syncDom();
    };
  }
  setCursor(cursor) {
    this.forcedCursor = cursor;
    this.setRootCursor(this.rootCursor);
    this.syncDom();
  }
  setRootCursor(cursor) {
    this.rootCursor = cursor;
    css(this.root, { cursor: this.forcedCursor ?? (cursor || "default") });
  }
  pluginEvent(p, e, pane) {
    const pi = pane !== void 0 && pane >= 0 && pane < this.paneList.length ? pane : paneAt(this.paneList, p.y);
    const x = p.x - this.plotL;
    return {
      point: { x, y: pi >= 0 ? p.y - this.paneList[pi].top : p.y },
      paneIndex: pi,
      logical: this.ts.xToIndex(x),
      area: this.hit(p.x, p.y),
      pointerType: e.pointerType ?? "mouse",
      shiftKey: e.shiftKey,
      altKey: e.altKey,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey
    };
  }
  /** Median gap of the last bars (seconds), for extrapolating times past the data. */
  barStep() {
    const { times, count } = this.index;
    if (this.index.ordinal) return this.index.span(() => this.index.businessDays ? 86400 : 60);
    if (count < 2) return 60;
    const gaps = [];
    for (let i = Math.max(1, count - 64); i < count; i++) gaps.push(times[i] - times[i - 1]);
    gaps.sort((a, b) => a - b);
    return gaps[gaps.length >> 1] || 60;
  }
  timeToLogical(time) {
    if (this.index.count === 0) return null;
    return this.index.logicalOf(typeof time === "number" ? time : timeToSeconds(time), () => this.barStep());
  }
  logicalToTime(logical) {
    return this.index.timeOf(logical, () => this.barStep());
  }
  // ── input target ──
  interaction() {
    return this.opts.interaction;
  }
  hit(x, y) {
    if (x < 0 || y < 0 || x > this.cssW || y > this.cssH) return "none";
    const inPlot = x >= this.plotL && x <= this.plotL + this.plotW;
    if (y >= this.panesH) return inPlot ? "time" : "none";
    if (paneAt(this.paneList, y) < 0) return "none";
    return inPlot ? "pane" : "price";
  }
  gestureStart(p) {
    const pane = Math.max(0, paneAt(this.paneList, p.y));
    const pn = this.paneOf(pane);
    const side = p.x < this.plotL ? "left" : p.x > this.plotL + this.plotW ? "right" : pn.shown.right || !pn.shown.left ? "right" : "left";
    this.drag = { pane, side };
  }
  eventParams(cross, point) {
    const seriesData = /* @__PURE__ */ new Map();
    if (!point || !cross || this.index.count === 0) return { seriesData };
    const slot = cross.slot;
    for (const s of this.series) {
      const r = s.rowAtSlot(slot);
      const row = r >= 0 ? s.rows[r] : null;
      const h = this.handles.get(s);
      if (row && h) seriesData.set(h, row);
    }
    return { time: this.timeAt(slot), logical: slot, point, paneIndex: cross.pane, seriesData };
  }
  fireCross(point) {
    if (this.crossSubs.size === 0) return;
    const params = this.eventParams(this.cross, point);
    for (const h of this.crossSubs) h(params);
  }
  /** `point` is chart-relative (from the input layer). */
  setCrosshair(point) {
    if (this.inspect) {
      this.inspect = false;
      this.live.textContent = "";
    }
    const prev = this.cross;
    const pane = point ? paneAt(this.paneList, point.y) : -1;
    if (point && pane >= 0 && this.index.count > 0 && point.x >= this.plotL && point.x <= this.plotL + this.plotW) {
      const x = point.x - this.plotL;
      const slot = Math.max(0, Math.min(this.index.count - 1, Math.round(this.ts.xToIndex(x))));
      this.cross = { x, y: point.y - this.paneList[pane].top, slot, pane };
    } else this.cross = null;
    if (prev === null && this.cross === null) return;
    this.invalidate(OVERLAY);
    this.fireCross(this.cross ? { x: this.cross.x, y: this.cross.y } : null);
  }
  refreshCrossSlot() {
    if (!this.cross || this.inspect) return;
    this.cross.slot = Math.max(0, Math.min(this.index.count - 1, Math.round(this.ts.xToIndex(this.cross.x))));
  }
  dragScale() {
    const pane = this.paneOf(this.drag.pane);
    return pane.scales.get(this.drag.side);
  }
  pan(dx, dy) {
    this.ts.pan(dx);
    if (dy !== 0) {
      const scale = this.dragScale();
      if (!scale.options.autoScale) scale.shiftBy(dy);
    }
    this.refreshCrossSlot();
    this.invalidate(MAIN | OVERLAY);
  }
  zoom(anchorX, factor) {
    this.ts.zoom(Math.max(0, anchorX - this.plotL), factor);
    this.refreshCrossSlot();
    this.invalidate(MAIN | OVERLAY);
  }
  stretchPrice(dy) {
    const scale = this.dragScale();
    if (scale.isEmpty()) return;
    scale.options.autoScale = false;
    scale.scaleBy(Math.exp(dy * 5e-3));
    this.invalidate(MAIN | OVERLAY);
  }
  resetView() {
    this.ts.reset();
    for (const p of this.paneList) for (const s of p.scales.values()) s.options.autoScale = true;
    this.invalidate(LAYOUT | MAIN | OVERLAY);
  }
  panBars(bars) {
    this.pan(-bars * this.ts.barSpacing, 0);
  }
  zoomCentre(factor) {
    this.zoom(this.plotL + this.plotW / 2, factor);
  }
  home() {
    if (this.index.count === 0) return;
    this.ts.rightOffset = -this.ts.last() + this.plotW / this.ts.barSpacing - 1;
    this.ts.clamp();
    this.invalidate(MAIN | OVERLAY);
  }
  end() {
    this.ts.scrollToRealTime();
    this.invalidate(MAIN | OVERLAY);
  }
  click(point) {
    if (this.clickSubs.size === 0) return;
    const pane = paneAt(this.paneList, point.y);
    if (pane < 0) return;
    const x = point.x - this.plotL;
    const slot = Math.max(0, Math.min(this.index.count - 1, Math.round(this.ts.xToIndex(x))));
    const local = { x, y: point.y - this.paneList[pane].top };
    const params = this.eventParams({ ...local, slot, pane }, local);
    for (const h of this.clickSubs) h(params);
  }
  paneWidth() {
    return this.plotL + this.plotW;
  }
  reducedMotion() {
    return !!this.motionQuery?.matches;
  }
  focusChanged() {
    this.invalidate(OVERLAY);
  }
  // ── public API ──
  applyView(v) {
    const ts = this.ts;
    if (v.kind === "fit") ts.fitContent();
    else if (v.kind === "logical") ts.setVisibleLogicalRange(v.range);
    else if (v.kind === "span") {
      const ix = this.index;
      const first = Math.max(0, Math.min(spanFirstIndex(v.span, ix.times, ix.count, ix.displayZone()), ix.count - 5));
      ts.setVisibleLogicalRange({ from: first - 0.5, to: ix.count - 1 + ts.options.rightOffset });
    } else {
      const a = this.index.lowerBound(timeToSeconds(v.range.from));
      const b = this.index.lowerBound(timeToSeconds(v.range.to), true) - 1;
      if (b >= a) ts.setVisibleLogicalRange({ from: a, to: b });
    }
  }
  timeScale() {
    const chart = this;
    const ts = this.ts;
    const done = () => {
      chart.refreshCrossSlot();
      chart.invalidate(MAIN | OVERLAY);
    };
    const ensureWidth = () => {
      if (!(ts.width > 0) || chart.dirty & LAYOUT) {
        chart.measure();
        chart.layout();
      }
    };
    const request = (v) => {
      ensureWidth();
      if (ts.width > 0 && chart.index.count > 0) {
        chart.pendingView = null;
        chart.needsInitialView = false;
        chart.applyView(v);
      } else chart.pendingView = v;
      done();
    };
    return {
      fitContent() {
        request({ kind: "fit" });
      },
      scrollToRealTime() {
        ts.scrollToRealTime();
        done();
      },
      resetTimeScale() {
        ts.reset();
        done();
      },
      getVisibleRange() {
        const r = ts.visibleLogicalRange();
        if (!r || chart.index.count === 0) return null;
        const a = Math.max(0, Math.ceil(r.from - 0.5));
        const b = Math.min(chart.index.count - 1, Math.floor(r.to + 0.5));
        if (a > b) return null;
        return { from: chart.timeAt(a), to: chart.timeAt(b) };
      },
      setVisibleRange(range) {
        request({ kind: "time", range: { from: range.from, to: range.to } });
      },
      getVisibleLogicalRange: () => {
        const r = ts.visibleLogicalRange();
        return r ? { ...r } : null;
      },
      setVisibleLogicalRange(range) {
        request({ kind: "logical", range: { from: range.from, to: range.to } });
      },
      setVisibleSpan(span) {
        const p = parseSpan(span);
        if (!p) throw new RangeError(`Chartist Lite: unknown span ${JSON.stringify(span)}; use '1D', '5D', '1M', 'YTD', 'All' or { days }`);
        request({ kind: "span", span: p });
      },
      isAtRealTime: () => chart.atRealTime(),
      isOrdinal: () => chart.index.ordinal,
      subscribeRealTimeChange(h) {
        chart.rtSubs.add(h);
      },
      unsubscribeRealTimeChange(h) {
        chart.rtSubs.delete(h);
      },
      scrollPosition: () => ts.rightOffset,
      timeToCoordinate(time) {
        const slot = chart.index.indexOf(timeToSeconds(time));
        return slot >= 0 ? ts.indexToX(slot) : null;
      },
      coordinateToTime(x) {
        const slot = Math.round(ts.xToIndex(x));
        return chart.timeAt(slot) ?? null;
      },
      logicalToCoordinate: (l) => ts.width > 0 ? ts.indexToX(l) : null,
      coordinateToLogical: (x) => ts.width > 0 ? ts.xToIndex(x) : null,
      timeToLogical: (time) => chart.timeToLogical(time),
      logicalToTime: (logical) => chart.logicalToTime(logical),
      width: () => chart.plotW,
      applyOptions(o) {
        chart.applyOptions({ timeScale: o });
      },
      options: () => chart.opts.timeScale,
      subscribeVisibleLogicalRangeChange(h) {
        chart.rangeSubs.add(h);
      },
      unsubscribeVisibleLogicalRangeChange(h) {
        chart.rangeSubs.delete(h);
      }
    };
  }
  /**
   * A handle on one scale of one pane. A pane that does not exist is an error (RangeError), never silently pane 0.
   * The handle stays bound to that scale: after `series.moveToPane`, take a new one with `series.priceScale()`.
   */
  priceScale(id = "right", paneIndex = 0) {
    if (!Number.isInteger(paneIndex) || paneIndex < 0 || paneIndex >= this.paneList.length) {
      throw new RangeError(`Chartist Lite: there is no pane ${paneIndex} (the chart has ${this.paneList.length}); add a series to it first`);
    }
    const scale = this.ensureScale(id, paneIndex);
    const chart = this;
    return {
      applyOptions(o) {
        const mode = scale.options.mode;
        mergeInto(scale.options, o);
        if (scale.options.mode !== mode) {
          scale.min = NaN;
          scale.max = NaN;
        }
        chart.invalidate(LAYOUT | MAIN | OVERLAY);
      },
      options: () => scale.options,
      width: () => {
        const pane = chart.paneOf(paneIndex);
        if (id === "right") return pane.shown.right ? chart.rightW : 0;
        if (id === "left") return pane.shown.left ? chart.leftW : 0;
        return 0;
      }
    };
  }
  panes() {
    return this.paneList.map((pane) => {
      const chart = this;
      const idx = () => chart.paneList.indexOf(pane);
      const api = {
        paneIndex: idx,
        getHeight: () => pane.height,
        setHeight(height) {
          const i = idx();
          if (i < 0 || chart.paneList.length < 2) return;
          const avail = chart.panesH - SEPARATOR * (chart.paneList.length - 1);
          pane.stretch = stretchForHeight(chart.paneList.map((p) => p.stretch), i, height, avail);
          chart.invalidate(LAYOUT | MAIN | OVERLAY);
        },
        getStretchFactor: () => pane.stretch,
        setStretchFactor(f) {
          if (!(f > 0) || !Number.isFinite(f)) return;
          pane.stretch = f;
          chart.invalidate(LAYOUT | MAIN | OVERLAY);
        },
        getSeries: () => chart.series.filter((s) => s.paneIndex === idx()).map((s) => chart.handles.get(s)),
        priceScale: (id = "right") => chart.priceScale(id, Math.max(0, idx())),
        attachPrimitive: (p) => chart.attachTo(pane.prims, p, null),
        detachPrimitive: (p) => chart.detachFrom(pane.prims, p)
      };
      return api;
    });
  }
  resize(width, height) {
    this.opts.autoSize = false;
    this.opts.width = Math.max(0, width);
    this.opts.height = Math.max(0, height);
    this.syncDom();
    this.invalidate(LAYOUT | MAIN | OVERLAY);
  }
  subscribeCrosshairMove(h) {
    this.crossSubs.add(h);
  }
  unsubscribeCrosshairMove(h) {
    this.crossSubs.delete(h);
  }
  subscribeClick(h) {
    this.clickSubs.add(h);
  }
  unsubscribeClick(h) {
    this.clickSubs.delete(h);
  }
  takeScreenshot() {
    this.paint();
    const out = this.doc.createElement("canvas");
    out.width = this.main.canvas.width;
    out.height = this.main.canvas.height;
    const ctx = out.getContext("2d");
    if (ctx) {
      ctx.drawImage(this.main.canvas, 0, 0);
      ctx.drawImage(this.top.canvas, 0, 0);
    }
    return out;
  }
  element() {
    return this.root;
  }
  /** Run `fn` once when the chart is removed (plugins drop their own listeners there). Returns an unsubscribe. */
  onRemove(fn) {
    if (this.removed) {
      try {
        fn();
      } catch {
      }
      return () => {
      };
    }
    this.removeSubs.add(fn);
    return () => {
      this.removeSubs.delete(fn);
    };
  }
  remove() {
    if (this.removed) return;
    this.removed = true;
    for (const f of [...this.removeSubs]) {
      try {
        f();
      } catch {
      }
    }
    this.removeSubs.clear();
    if (this.raf) this.win.cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.input.destroy();
    for (const f of this.cleanups) f();
    this.cleanups = [];
    const all = [];
    for (const p of this.paneList) all.push(...p.prims);
    for (const s of this.series) all.push(...s.primitives);
    for (const p of this.paneList) p.prims = [];
    for (const s of this.series) s.primitives = [];
    for (const p of all) p.detached?.();
    this.crossSubs.clear();
    this.clickSubs.clear();
    this.rangeSubs.clear();
    this.rtSubs.clear();
    this.main.destroy();
    this.top.destroy();
    for (const p of this.paneList) p.legend?.remove();
    this.root.remove();
    this.series = [];
    this.handles.clear();
  }
};
function CSS_ESCAPE(id) {
  return id.replace(/[^a-zA-Z0-9_-]/g, "");
}
function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
function focusVisibleOn(el) {
  try {
    return el.matches(":focus-visible");
  } catch {
    try {
      return el.matches(":focus");
    } catch {
      return false;
    }
  }
}
var MAX_BATCHES = 8;
var distinct = [];
function histogramColumn(spacingDev, ratio) {
  const l = candleLayout(spacingDev, ratio);
  return { width: l.body, columns: l.mode === "columns" };
}
var foldX = new Float64Array(256);
var foldV = new Float64Array(256);
var foldC = [];
function drawFolded(s, baseY, fallback) {
  const { ctx, rows, from, to, x, y, options: o } = s;
  if (foldX.length < to - from + 2) {
    foldX = new Float64Array((to - from + 2) * 2);
    foldV = new Float64Array(foldX.length);
  }
  let n = 0;
  const vals = s.values;
  const slots = s.slots;
  if (vals && slots && s.xStep !== void 0 && s.xOrigin !== void 0) {
    const x0 = s.xOrigin;
    const xs = s.xStep;
    const base = o.base;
    let edge = -Infinity;
    for (let i = from; i <= to; i++) {
      const v = vals[i];
      if (v !== v) continue;
      const sl = slots[i];
      if (sl < edge) {
        if (Math.abs(v - base) > Math.abs(foldV[n - 1] - base)) {
          foldV[n - 1] = v;
          foldC[n - 1] = rows[i].color;
        }
        continue;
      }
      const col = Math.floor(x0 + xs * sl);
      edge = (col + 1 - x0) / xs;
      foldX[n] = col;
      foldV[n] = v;
      foldC[n] = rows[i].color;
      n++;
    }
  } else {
    let cur = Number.NaN;
    for (let i = from; i <= to; i++) {
      const r = rows[i];
      if (!r) continue;
      const col = Math.floor(x(i));
      if (col !== cur) {
        cur = col;
        foldX[n] = col;
        foldV[n] = r.value;
        foldC[n] = r.color;
        n++;
      } else if (Math.abs(r.value - o.base) > Math.abs(foldV[n - 1] - o.base)) {
        foldV[n - 1] = r.value;
        foldC[n - 1] = r.color;
      }
    }
  }
  let done = 0;
  let pass = 0;
  const seen = distinct;
  seen.length = 0;
  while (done < n && pass < 64) {
    const want = pass === 0 ? fallback : seen[pass - 1];
    if (pass > 0 && want === void 0) break;
    ctx.beginPath();
    for (let k = 0; k < n; k++) {
      const c = foldC[k] ?? fallback;
      if (c !== want) {
        if (pass === 0 && seen.indexOf(c) < 0) seen.push(c);
        continue;
      }
      const yv = Math.round(y(foldV[k]));
      if (!Number.isFinite(yv)) continue;
      ctx.rect(foldX[k], Math.min(yv, baseY), 1, Math.max(1, Math.abs(yv - baseY)));
      done++;
    }
    ctx.fillStyle = want;
    ctx.fill();
    pass++;
  }
}
function drawHistogram(s) {
  const { ctx, rows, from, to, x, y, options: o, colors } = s;
  const baseY = Math.round(y(o.base));
  if (!Number.isFinite(baseY)) return;
  const fallback = o.color ?? colors.volume;
  const { width, columns } = histogramColumn(s.barSpacing, s.pixelRatio);
  if (s.barSpacing < 1) {
    drawFolded(s, baseY, fallback);
    return;
  }
  distinct.length = 0;
  let overflow = false;
  for (let i = from; i <= to; i++) {
    const c = rows[i]?.color;
    if (c === void 0 || c === fallback) continue;
    if (distinct.indexOf(c) < 0) {
      if (distinct.length >= MAX_BATCHES) {
        overflow = true;
        continue;
      }
      distinct.push(c);
    }
  }
  const passes = distinct.length + 1 + (overflow ? 1 : 0);
  for (let pass = 0; pass < passes; pass++) {
    const batched = pass <= distinct.length;
    const want = pass === 0 ? fallback : batched ? distinct[pass - 1] : "";
    if (!batched) {
      for (let i = from; i <= to; i++) {
        const r = rows[i];
        if (!r || r.color === void 0 || r.color === fallback || distinct.indexOf(r.color) >= 0) continue;
        ctx.beginPath();
        rect(ctx, x(i), y(r.value), baseY, width, columns);
        ctx.fillStyle = r.color;
        ctx.fill();
      }
      continue;
    }
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const r = rows[i];
      if (!r) continue;
      const c = r.color === void 0 ? fallback : r.color;
      if (c !== want) continue;
      rect(ctx, x(i), y(r.value), baseY, width, columns);
    }
    ctx.fillStyle = want;
    ctx.fill();
  }
}
function rect(ctx, cx, yv, baseY, width, columns) {
  if (!Number.isFinite(yv)) return;
  const yy = Math.round(yv);
  const top = Math.min(yy, baseY);
  const h = Math.max(1, Math.abs(yy - baseY));
  ctx.rect(columns ? Math.floor(cx) : Math.round(cx - width / 2), top, width, h);
}
var HistogramSeries = {
  type: "histogram",
  defaults: { base: 0 },
  normalize(input) {
    if (input.value === void 0) return null;
    const v = input.value;
    if (typeof v !== "number" || !Number.isFinite(v)) {
      throw new TypeError(`Chartist Lite: histogram row needs a finite "value" (time ${JSON.stringify(input.time)})`);
    }
    const c = input.color;
    if (c !== void 0 && (typeof c !== "string" || c === "")) {
      throw new TypeError(`Chartist Lite: histogram row "color" must be a non-empty CSS colour string (time ${JSON.stringify(input.time)})`);
    }
    const row = { time: copyTime(input.time), value: v };
    if (c !== void 0) row.color = c;
    return row;
  },
  value: (r) => r.value,
  // Columns grow from `base`, so autoscale includes it (the chart passes the options).
  low: (r, o) => Math.min(r.value, o?.base ?? 0),
  high: (r, o) => Math.max(r.value, o?.base ?? 0),
  // The quiet default fill is too faint for a tag or a legend dot: those take the muted ink instead.
  lastValueColor: (r, o, c) => r.color ?? o.color ?? c.mutedText,
  draw: drawHistogram
};
var MARKER_BASE_SIZE = 10;
var MARKER_MAX_TEXT = 16;
var POSITIONS = ["aboveBar", "belowBar", "inBar"];
var SHAPES = ["arrowUp", "arrowDown", "circle", "square"];
function prepareMarkers(markers) {
  if (!Array.isArray(markers)) throw new TypeError("Chartist Lite: setMarkers needs an array of markers");
  const out = [];
  for (let i = 0; i < markers.length; i++) {
    const m = markers[i];
    if (!m || typeof m !== "object") throw new TypeError(`Chartist Lite: marker ${i} is not an object`);
    if (!POSITIONS.includes(m.position)) throw new TypeError(`Chartist Lite: marker ${i} "position" must be "aboveBar", "belowBar" or "inBar"`);
    if (!SHAPES.includes(m.shape)) throw new TypeError(`Chartist Lite: marker ${i} "shape" must be "arrowUp", "arrowDown", "circle" or "square"`);
    if (m.size !== void 0 && !(typeof m.size === "number" && m.size >= 0.5 && m.size <= 4)) {
      throw new TypeError(`Chartist Lite: marker ${i} "size" must be a number from 0.5 to 4`);
    }
    let text = m.text === void 0 ? "" : String(m.text);
    if (text.length > MARKER_MAX_TEXT) text = `${text.slice(0, MARKER_MAX_TEXT - 1)}\u2026`;
    out.push({ t: timeToSeconds(m.time), m: { ...m, time: m.time }, size: Math.round(MARKER_BASE_SIZE * (m.size ?? 1)), text });
  }
  return out.sort((a, b) => a.t - b.t);
}
var StackCursor = class {
  constructor() {
    this.shapeY = 0;
    this.textY = NaN;
    this.top = 0;
    this.bottom = 0;
    this.mid = 0;
    this.inCount = 0;
  }
  reset(barTopY, barBottomY) {
    this.top = Math.min(barTopY, barBottomY);
    this.bottom = Math.max(barTopY, barBottomY);
    this.mid = (this.top + this.bottom) / 2;
    this.inCount = 0;
  }
  place(position, size, textH, gap) {
    this.textY = NaN;
    if (position === "aboveBar") {
      this.shapeY = this.top - gap - size / 2;
      this.top = this.shapeY - size / 2;
      if (textH > 0) {
        this.textY = this.top - textH / 2;
        this.top -= textH;
      }
    } else if (position === "belowBar") {
      this.shapeY = this.bottom + gap + size / 2;
      this.bottom = this.shapeY + size / 2;
      if (textH > 0) {
        this.textY = this.bottom + textH / 2;
        this.bottom += textH;
      }
    } else {
      const k = this.inCount++;
      const step = size + gap;
      this.shapeY = this.mid + (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * step;
      if (textH > 0) this.textY = this.shapeY + size / 2 + textH / 2;
    }
  }
};
function findRow(rows, seconds) {
  let lo = 0;
  let hi = rows.length - 1;
  while (lo <= hi) {
    const mid = lo + hi >> 1;
    const t = timeToSeconds(rows[mid].time);
    if (t === seconds) return mid;
    if (t < seconds) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}
function rowExtent(row) {
  const r = row;
  if (typeof r.high === "number" && typeof r.low === "number") return [r.low, r.high];
  const v = typeof r.value === "number" ? r.value : typeof r.close === "number" ? r.close : NaN;
  return Number.isFinite(v) ? [v, v] : null;
}
function drawShape(ctx, shape, cx, cy, size) {
  const h = size / 2;
  if (shape === "circle") {
    ctx.moveTo(cx + h, cy);
    ctx.arc(cx, cy, h, 0, Math.PI * 2);
  } else if (shape === "square") {
    const q = size * 0.8;
    ctx.rect(cx - q / 2, cy - q / 2, q, q);
  } else {
    const d = shape === "arrowUp" ? -1 : 1;
    const tip = cy + d * h;
    const baseY = cy - d * h * 0.1;
    const stemW = size * 0.3;
    const end = cy - d * h;
    ctx.moveTo(cx, tip);
    ctx.lineTo(cx + h, baseY);
    ctx.lineTo(cx + stemW / 2, baseY);
    ctx.lineTo(cx + stemW / 2, end);
    ctx.lineTo(cx - stemW / 2, end);
    ctx.lineTo(cx - stemW / 2, baseY);
    ctx.lineTo(cx - h, baseY);
    ctx.closePath();
  }
}
function createSeriesMarkers(series, markers = []) {
  let list = prepareMarkers(markers);
  let host = null;
  let attached = true;
  const cursor = new StackCursor();
  const GAP = 4;
  const primitive = {
    zOrder: "top",
    attached(h) {
      host = h;
    },
    detached() {
      host = null;
    },
    draw(s) {
      if (list.length === 0) return;
      const rowAt = s.seriesRowAt;
      let rows = null;
      const { ctx, pane, pixelRatio: r } = s;
      const fontSize = Math.max(12, s.fontSize);
      const textH = fontSize + 2;
      ctx.save();
      ctx.font = `500 ${fontSize}px ${s.fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      let prevT = NaN;
      let pathColor = "";
      let pathOpen = false;
      const flush = () => {
        if (!pathOpen) return;
        ctx.fillStyle = pathColor;
        ctx.fill();
        pathOpen = false;
      };
      let barX = NaN;
      let skip = false;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (p.t !== prevT) {
          prevT = p.t;
          skip = true;
          barX = NaN;
          const x = s.timeToX(p.m.time);
          if (x !== null && x >= pane.x - 20 && x <= pane.x + pane.width + 20) {
            let row = null;
            if (rowAt) row = rowAt(p.m.time);
            else {
              rows ?? (rows = series.data());
              const idx = findRow(rows, p.t);
              row = idx >= 0 ? rows[idx] : null;
            }
            const ext2 = row ? rowExtent(row) : null;
            const yHigh = ext2 ? s.priceToY(ext2[1]) : null;
            const yLow = ext2 ? s.priceToY(ext2[0]) : null;
            if (yHigh !== null && yLow !== null) {
              skip = false;
              barX = Math.round(x * r) / r;
              cursor.reset(yHigh, yLow);
            }
          }
        }
        if (skip) continue;
        cursor.place(p.m.position, p.size, p.text ? textH : 0, GAP);
        const cy = Math.round(cursor.shapeY * r) / r;
        const color = p.m.color ?? (p.m.shape === "arrowUp" ? s.colors.up : p.m.shape === "arrowDown" ? s.colors.down : s.colors.line);
        if (!pathOpen || color !== pathColor) {
          flush();
          ctx.beginPath();
          pathColor = color;
          pathOpen = true;
        }
        drawShape(ctx, p.m.shape, barX, cy, p.size);
        if (p.text) {
          flush();
          ctx.fillStyle = color;
          ctx.fillText(p.text, barX, cursor.textY);
        }
      }
      flush();
      ctx.restore();
    }
  };
  series.attachPrimitive(primitive);
  return {
    setMarkers(next) {
      list = prepareMarkers(next);
      host?.requestUpdate();
    },
    markers: () => list.map((p) => ({ ...p.m })),
    remove() {
      if (!attached) return;
      attached = false;
      series.detachPrimitive(primitive);
    }
  };
}
var version = "0.1.0";
function createChart(container, options) {
  let el;
  if (typeof container === "string") {
    el = typeof document === "undefined" ? null : document.getElementById(container);
    if (!el) throw new Error(`Chartist Lite: no element with id "${container}"`);
  } else el = container;
  if (!el || typeof el.appendChild !== "function") throw new TypeError("Chartist Lite: createChart needs a container element");
  return new Chart(el, options);
}

// ../mrchartist/lite_charts/dist/chunks/chunk-YE5GWQXV.js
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
function num3(row, key) {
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
    const open = num3(input, "open");
    const high = num3(input, "high");
    const low = num3(input, "low");
    const close = num3(input, "close");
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
  AreaSeries,
  BarSeries,
  BaselineSeries,
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  MINUS_SIGN,
  createChart,
  createColumns,
  createPriceLine,
  createSeriesMarkers,
  crispCoord,
  darkTheme,
  decimateColumns,
  deviceWidth,
  formatPercent,
  formatPrice,
  hairline,
  lightTheme,
  version
};
