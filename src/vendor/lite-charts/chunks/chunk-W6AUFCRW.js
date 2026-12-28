/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */
import {
  crispCoord,
  deviceWidth
} from "./chunk-O4H3JBG2.js";
import {
  civilKeyFromDays,
  daysFromCivil,
  zoneDayNumber,
  zoneOffsetMs
} from "./chunk-MECEXR6V.js";

// src/plugins/price-line.ts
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

// src/core/span.ts
var DAY_MS = 864e5;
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
  const local = days * DAY_MS;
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

export {
  parseSpan,
  localMidnight,
  spanStartDay,
  spanFirstIndex,
  dashPattern,
  createPriceLine
};
