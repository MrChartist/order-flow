/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */
import {
  zonesPrimitive
} from "./chunks/chunk-PO6R4R77.js";
import {
  INDICATORS,
  legendLabel
} from "./chunks/chunk-7YWHRWCL.js";
import {
  parseRows,
  sortRows
} from "./chunks/chunk-N735YBRU.js";
import "./chunks/chunk-MKIDNLC3.js";
import {
  HistogramSeries,
  createChart
} from "./chunks/chunk-ZDUEG7VX.js";
import {
  createPriceLine,
  localMidnight,
  parseSpan
} from "./chunks/chunk-W6AUFCRW.js";
import "./chunks/chunk-QYJCQMF2.js";
import {
  CHART_TYPES,
  applyChartType
} from "./chunks/chunk-7VEUM2C3.js";
import "./chunks/chunk-WLBCVSWB.js";
import {
  AreaSeries,
  BarSeries,
  BaselineSeries
} from "./chunks/chunk-4TU3Q3OS.js";
import {
  CandlestickSeries,
  LineSeries
} from "./chunks/chunk-NBL6UZTQ.js";
import {
  MINUS_SIGN,
  darkTheme,
  formatPrice,
  lightTheme
} from "./chunks/chunk-O4H3JBG2.js";
import {
  daysFromCivil,
  isValidTimeZone,
  localTimeZone,
  zoneDayNumber,
  zoneOffsetMs
} from "./chunks/chunk-MECEXR6V.js";
import "./chunks/chunk-MIX3ZO4P.js";

// src/widget/chart-types.ts
var CORE_CHART_TYPES = [
  { id: "candles", name: "Candles", kind: "series" },
  { id: "bars", name: "Bars", kind: "series" },
  { id: "line", name: "Line", kind: "series" },
  { id: "area", name: "Area", kind: "series" },
  { id: "baseline", name: "Baseline", kind: "series" }
];
function chartTypeIcon(id) {
  const k = id.toLowerCase().replace(/[^a-z]/g, "");
  if (k.includes("hollow")) return "hollow";
  if (k.includes("heikin")) return "heikin";
  if (k.includes("renko")) return "renko";
  if (k.includes("kagi")) return "kagi";
  if (k.includes("point") || k === "pnf") return "pnf";
  if (k.includes("break")) return "linebreak";
  if (k.includes("range")) return "range";
  if (k.includes("highlow")) return "bars";
  if (k.includes("step")) return "step";
  if (k.includes("hlc")) return "hlc";
  if (k.includes("column")) return "columns";
  if (k.includes("baseline")) return "baseline";
  if (k.includes("area")) return "area";
  if (k.includes("line")) return "line";
  if (k.includes("bar") || k === "ohlc") return "bars";
  return "candles";
}
function chartTypeList(t) {
  const list2 = t && Array.isArray(t.CHART_TYPES) ? t.CHART_TYPES.filter((x) => x && typeof x.id === "string" && typeof x.name === "string") : [];
  return list2.length ? list2 : CORE_CHART_TYPES;
}
function core(id, rows) {
  const value = () => rows.map((r) => ({ time: r.time, value: r.close }));
  switch (id) {
    case "bars":
      return { definition: BarSeries, data: rows };
    case "line":
      return { definition: LineSeries, data: value() };
    case "area":
      return { definition: AreaSeries, data: value() };
    case "baseline": {
      const base = rows.length ? rows[Math.max(0, rows.length - 200)].close : 0;
      return { definition: BaselineSeries, data: value(), options: { baseValue: base } };
    }
    default:
      return { definition: CandlestickSeries, data: rows };
  }
}
function resolveChartType(id, rows, t) {
  const apply = t && typeof t.applyChartType === "function" ? t.applyChartType : null;
  if (apply && chartTypeList(t).some((c) => c.id === id)) {
    try {
      const r = apply(id, rows, {});
      if (r && r.definition && Array.isArray(r.data)) return { ...r, transformed: (chartTypeList(t).find((c) => c.id === id)?.kind ?? "series") === "transform" };
    } catch {
    }
  }
  return { ...core(CORE_CHART_TYPES.some((c) => c.id === id) ? id : "candles", rows), transformed: false };
}

// src/widget/intervals.ts
var UNIT_S = { s: 1, m: 60, h: 3600, D: 86400, W: 604800, M: 2629746 };
function normalizeInterval(text) {
  const t = String(text ?? "").trim();
  if (/^\d{1,4}$/.test(t)) {
    const n = +t;
    if (n <= 0) return null;
    return n % 60 === 0 && n < 1440 ? `${n / 60}h` : n === 1440 ? "1D" : `${n}m`;
  }
  const m = /^(\d{1,4})\s*([smhHdDwWM])$/.exec(t);
  if (!m || +m[1] <= 0) return null;
  const u = m[2];
  const unit = u === "H" ? "h" : u === "d" ? "D" : u === "w" ? "W" : u;
  return `${+m[1]}${unit}`;
}
function intervalSeconds(text) {
  const n = normalizeInterval(text);
  if (!n) return NaN;
  return parseInt(n, 10) * UNIT_S[n.slice(-1)];
}
function intervalFromDigits(digits) {
  return /^\d{1,4}$/.test(digits) ? normalizeInterval(digits) : null;
}
function sortIntervals(list2) {
  return [...list2].filter((i) => normalizeInterval(i)).sort((a, b) => intervalSeconds(a) - intervalSeconds(b));
}
function nearestInterval(wanted, available) {
  const w = intervalSeconds(wanted);
  let best = null, bestD = Infinity;
  for (const a of available) {
    const s = intervalSeconds(a);
    if (!(s > 0)) continue;
    const d = Math.abs(Math.log(s / w));
    if (d < bestD) {
      bestD = d;
      best = a;
    }
  }
  return best;
}
function spanSeconds(span, lastSec) {
  switch (span.unit) {
    case "D":
      return span.n * 86400;
    case "W":
      return span.n * 604800;
    case "M":
      return span.n * 2629746;
    case "Y":
      return span.n * 31556952;
    case "YTD": {
      const y = new Date(lastSec * 1e3).getUTCFullYear();
      return Math.max(86400 * 7, lastSec - Date.UTC(y, 0, 1) / 1e3);
    }
    default:
      return Infinity;
  }
}
var SPAN_TARGET = {
  "1D": "5m",
  "5D": "15m",
  "1M": "1h",
  "3M": "4h",
  "6M": "1D",
  YTD: "1D",
  "1Y": "1D",
  "5Y": "1W",
  ALL: "1W"
};
function intervalForSpan(key, available) {
  const span = parseSpan(key);
  if (!span) return null;
  const k = span.unit === "YTD" || span.unit === "ALL" ? span.unit : `${span.n}${span.unit}`;
  const target = SPAN_TARGET[k] ?? (span.unit === "D" ? "15m" : span.unit === "W" ? "30m" : span.unit === "M" ? "4h" : "1D");
  return available.includes(target) ? target : nearestInterval(target, available);
}
function barsForSpan(key, interval, lastSec) {
  const span = parseSpan(key);
  const s = intervalSeconds(interval);
  if (!span || !(s > 0)) return 500;
  if (span.unit === "ALL") return 5e3;
  return Math.min(5e3, Math.ceil(spanSeconds(span, lastSec) / s * 1.5) + 200);
}
function intervalWords(text, words) {
  const n = normalizeInterval(text);
  if (!n) return text;
  const v = parseInt(n, 10);
  const u = n.slice(-1);
  const w = u === "m" ? words.minutes : u === "h" ? words.hours : u === "D" ? words.days : u === "W" ? words.weeks : u === "M" ? words.months : "s";
  return `${v} ${w}`;
}
var toLiveInterval = (i) => (normalizeInterval(i) ?? i).replace(/D$/, "d");

// src/widget/demo.ts
var CRYPTO_SYMBOLS = [
  { symbol: "BTC-USD", description: "Bitcoin", exchange: "Crypto" },
  { symbol: "ETH-USD", description: "Ethereum", exchange: "Crypto" },
  { symbol: "SOL-USD", description: "Solana", exchange: "Crypto" },
  { symbol: "XRP-USD", description: "XRP", exchange: "Crypto" },
  { symbol: "DOGE-USD", description: "Dogecoin", exchange: "Crypto" },
  { symbol: "ADA-USD", description: "Cardano", exchange: "Crypto" },
  { symbol: "LTC-USD", description: "Litecoin", exchange: "Crypto" },
  { symbol: "BNB-USD", description: "BNB", exchange: "Crypto" }
];
var START = { BTC: 64e3, ETH: 3100, SOL: 150, XRP: 0.6, DOGE: 0.15, ADA: 0.45, LTC: 80, BNB: 580 };
function seedOf(text) {
  let h2 = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h2 ^= text.charCodeAt(i);
    h2 = Math.imul(h2, 16777619);
  }
  return h2 >>> 0;
}
function demoBars(symbol, interval, count = 600, endSec = Math.floor(Date.now() / 1e3)) {
  const step = intervalSeconds(interval) || 86400;
  let s = seedOf(`${symbol}|${interval}`) || 1;
  const rnd = () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
  const base = START[symbol.split(/[-/]/)[0].toUpperCase()] ?? 100;
  const vol = 0.022 * Math.sqrt(step / 86400) + 12e-4;
  const end = Math.floor(endSec / step) * step;
  const out = [];
  let p = base;
  let drift = 0;
  for (let i = 0; i < count; i++) {
    drift = drift * 0.92 + (rnd() - 0.5) * vol * 0.18;
    const o = p;
    const c = Math.max(base * 0.05, o * (1 + drift + (rnd() + rnd() + rnd() - 1.5) * vol * 1.3));
    const hi = Math.max(o, c) * (1 + rnd() * rnd() * vol * 1.2);
    const lo = Math.min(o, c) * (1 - rnd() * rnd() * vol * 1.2);
    const dp = base < 1 ? 5 : base < 10 ? 4 : 2;
    const r = (x) => Math.round(x * 10 ** dp) / 10 ** dp;
    out.push({ time: end - (count - 1 - i) * step, open: r(o), high: r(hi), low: r(lo), close: r(c), volume: Math.round((200 + rnd() * 800) * (1 + Math.abs(c - o) / o * 60)) });
    p = c;
  }
  return out;
}

// src/widget/icons.ts
var WIDGET_ICONS = {
  search: "M15.5 15.5L20 20M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0",
  chevron: "M7 10l5 5 5-5",
  chevronUp: "M7 14l5-5 5 5",
  candles: "M7 3.5v3M7 15.5v5M4.5 6.5h5v9h-5zM17 3.5v5M17 17.5v3M14.5 8.5h5v9h-5z",
  hollow: "M7 3.5v3M7 15.5v5M4.5 6.5h5v9h-5zM17 3.5v5M17 17.5v3M14.5 8.5h5v9h-5z",
  bars: "M8 4v16M4.5 8H8M8 15h3.5M16 6v13M12.5 10H16M16 16h3.5",
  line: "M3.5 17l5-6 4 3.5 8-9",
  step: "M3.5 18H8v-6h5V8h4V5h3.5",
  area: "M3.5 16l5-6 4 3.5 8-8.5M3.5 20.5h17",
  baseline: "M3.5 15.5l4-6 4 4 3-5 6 7M3 12h2M8 12h2M13 12h2M18 12h3",
  columns: "M5 20.5v-8M10 20.5V7M15 20.5v-5M20 20.5V10",
  heikin: "M7 4v2.5M7 15.5V20M4.5 6.5h5v9h-5zM17 6v2M17 18v2M14.5 8h5v10h-5zM9.5 11h5",
  renko: "M3.5 20.5h5v-5h-5zM8.5 15.5h5v-5h-5zM13.5 10.5h5v-5h-5z",
  kagi: "M4 18V9h5v8h5V5h6v9",
  pnf: "M4.5 5l4 4M8.5 5l-4 4M4.5 15l4 4M8.5 15l-4 4M17 7.5a2.5 2.5 0 1 1-.01 0M17 14.5a2.5 2.5 0 1 1-.01 0",
  linebreak: "M4 20.5v-6h4v-4h4v-4h4v10h4",
  range: "M5 18V11M9 15V8M13 13V5M17 10v8M21 12v7M3.5 11h3M7.5 8h3M11.5 5h3M15.5 18h3M19.5 19h3",
  hlc: "M3.5 9l5-4 4 3 8-4M3.5 19l5-5 4 3 8-6M3.5 14l5-4.5 4 3 8-5",
  indicators: "M3.5 19.5c3-9 5-13 7-13s2.5 6 4.5 6 3-3.5 5.5-6.5M3.5 4.5v15h17",
  compare: "M3.5 17.5l5-5 3.5 3 8.5-9M3.5 11l5 2 3.5-4 8.5 3",
  undo: "M9 5.5L4 10.5l5 5M4 10.5h10.5a5 5 0 0 1 0 10H12",
  redo: "M15 5.5l5 5-5 5M20 10.5H9.5a5 5 0 0 0 0 10H12",
  camera: "M3.5 8.5a2 2 0 0 1 2-2h2.5l1.5-2h5l1.5 2h2.5a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
  expand: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  shrink: "M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5",
  sun: "M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4",
  moon: "M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z",
  sliders: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5",
  more: "M6 12h.01M12 12h.01M18 12h.01",
  pencil: "M4.5 19.5l1-4.5L16 4.5l3.5 3.5L9 18.5zM13.5 7l3.5 3.5",
  bell: "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0",
  replay: "M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v3.5H8M10.5 9l4 3-4 3z",
  calendar: "M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4",
  clock: "M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0M12 7.5V12l3 2",
  latest: "M6 7l5 5-5 5M12.5 7l5 5-5 5M20.5 5v14",
  close: "M6.5 6.5l11 11M17.5 6.5l-11 11",
  eye: "M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6zM14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
  eyeOff: "M4 4l16 16M9.9 6.2A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-2.6 3.2M6.6 7.6A15.6 15.6 0 0 0 2.5 12s3.5 6 9.5 6a9.3 9.3 0 0 0 4.2-1",
  gear: "M20.9 10.9V13.1L18.5 13.8L17.9 15.3L19.1 17.6L17.6 19.1L15.3 17.9L13.8 18.5L13.1 20.9H10.9L10.2 18.5L8.7 17.9L6.4 19.1L4.9 17.6L6.1 15.3L5.5 13.8L3.1 13.1V10.9L5.5 10.2L6.1 8.7L4.9 6.4L6.4 4.9L8.7 6.1L10.2 5.5L10.9 3.1H13.1L13.8 5.5L15.3 6.1L17.6 4.9L19.1 6.4L17.9 8.7L18.5 10.2zM14.8 12a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 1 1 5.6 0",
  trash: "M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13",
  up: "M12 19V5M6.5 10.5L12 5l5.5 5.5",
  down: "M12 5v14M6.5 13.5L12 19l5.5-5.5",
  maximise: "M4.5 4.5h15v15h-15zM4.5 9h15",
  plus: "M12 5v14M5 12h14",
  check: "M5 12.5l4.5 4.5L19 7.5",
  globe: "M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5"
};
var SVG = "http://www.w3.org/2000/svg";
function svgIcon(doc, name, px = 20) {
  const svg = doc.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(px));
  svg.setAttribute("height", String(px));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const d = WIDGET_ICONS[name] ?? "";
  const path = doc.createElementNS(SVG, "path");
  path.setAttribute("d", d);
  if (name === "more") path.setAttribute("stroke-width", "2.6");
  svg.appendChild(path);
  return svg;
}

// src/widget/dom.ts
function h(doc, tag, cls = "", attrs = {}, kids = []) {
  const el = doc.createElement(tag);
  if (cls) el.className = cls;
  for (const k of Object.keys(attrs)) {
    const v = attrs[k];
    if (v === void 0 || v === null || v === false) continue;
    el.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of kids) if (c !== null && c !== void 0) el.append(c);
  return el;
}
function btn(doc, opts) {
  const iconOnly = !!opts.icon && opts.text === void 0;
  const b = h(doc, "button", `b${iconOnly ? " i" : ""}${opts.cls ? ` ${opts.cls}` : ""}`, { type: "button", "aria-label": opts.label, title: opts.label, ...opts.attrs });
  if (opts.icon) b.append(svgIcon(doc, opts.icon, opts.iconPx ?? 20));
  if (opts.text !== void 0) b.append(h(doc, "span", "t", {}, [opts.text]));
  if (opts.onClick) b.addEventListener("click", opts.onClick);
  return b;
}
var FOCUSABLE = 'button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea,[tabindex]:not([tabindex="-1"])';
var Layers = class {
  constructor(host, root) {
    this.host = host;
    this.root = root;
    this.stack = [];
  }
  get open() {
    return this.stack.length > 0;
  }
  top() {
    return this.stack.length ? this.stack[this.stack.length - 1].el : null;
  }
  /** Show `el` (already filled) as a layer. Returns a function that closes it. */
  push(el, opts) {
    const doc = this.host.ownerDocument;
    let scrim = null;
    if (opts.scrim || opts.sheet) {
      scrim = h(doc, "div", `scrim${opts.scrim || opts.sheet ? "" : " clear"}`);
      scrim.addEventListener("pointerdown", (ev) => ev.preventDefault());
      scrim.addEventListener("click", () => close(true));
      this.host.appendChild(scrim);
    }
    if (opts.sheet) {
      el.classList.add("sheet");
      el.prepend(h(doc, "div", "grip", { "aria-hidden": "true" }));
    }
    this.host.appendChild(el);
    let closed = false;
    const close = (returnFocus = true) => {
      if (closed) return;
      closed = true;
      const i = this.stack.findIndex((l) => l.el === el);
      if (i >= 0) {
        for (const l of this.stack.slice(i + 1).reverse()) l.close(false);
        this.stack.splice(i, 1);
      }
      el.remove();
      scrim?.remove();
      if (fit && vv) {
        vv.removeEventListener("resize", fit);
        vv.removeEventListener("scroll", fit);
      }
      try {
        opts.onClose?.();
      } catch {
      }
      if (returnFocus && opts.opener && opts.opener.isConnected) opts.opener.focus();
    };
    const vv = doc.defaultView?.visualViewport;
    let fit = null;
    if (opts.sheet && vv) {
      fit = () => {
        const r = this.host.getBoundingClientRect();
        const bottom = vv.offsetTop + vv.height;
        const lift = Math.round(r.bottom - bottom);
        if (lift > 0) {
          el.style.setProperty("bottom", `${lift}px`, "important");
          el.style.setProperty("max-height", `${Math.max(120, Math.round(bottom - Math.max(r.top, vv.offsetTop) - 8))}px`);
        } else {
          el.style.removeProperty("bottom");
          el.style.removeProperty("max-height");
        }
      };
      vv.addEventListener("resize", fit);
      vv.addEventListener("scroll", fit);
    }
    const layer = { el, scrim, opts, close };
    this.stack.push(layer);
    el.addEventListener("keydown", (ev) => this.key(ev, layer));
    const first = opts.focus ?? (opts.kind === "menu" ? el.querySelector('[aria-checked="true"]') ?? el.querySelector('[role^="menuitem"]') : el.querySelector(FOCUSABLE));
    first?.focus({ preventScroll: true });
    return close;
  }
  /** A press outside the topmost popover (no scrim) closes it. Called from the widget's pointerdown listener. */
  pointerDown(path) {
    const l = this.stack[this.stack.length - 1];
    if (!l || l.scrim) return;
    if (path.includes(l.el) || l.opts.opener && path.includes(l.opts.opener)) return;
    l.close(false);
  }
  closeAll(returnFocus = false) {
    for (const l of [...this.stack].reverse()) l.close(returnFocus);
  }
  key(ev, l) {
    ev.stopPropagation();
    if (ev.key === "Escape") {
      ev.preventDefault();
      l.close(true);
      return;
    }
    const items = Array.from(l.el.querySelectorAll(l.opts.kind === "menu" ? '[role^="menuitem"]:not([aria-disabled="true"])' : FOCUSABLE)).filter((e) => e.offsetParent !== null || e === this.root.activeElement);
    if (!items.length) return;
    const active = this.root.activeElement;
    const i = active ? items.indexOf(active) : -1;
    if (ev.key === "Tab") {
      if (l.opts.kind === "menu") {
        l.close(false);
        return;
      }
      ev.preventDefault();
      const n2 = ev.shiftKey ? i <= 0 ? items.length - 1 : i - 1 : (i + 1) % items.length;
      items[n2].focus();
      return;
    }
    if (l.opts.kind !== "menu") return;
    let n = -1;
    if (ev.key === "ArrowDown") n = (i + 1) % items.length;
    else if (ev.key === "ArrowUp") n = i <= 0 ? items.length - 1 : i - 1;
    else if (ev.key === "Home") n = 0;
    else if (ev.key === "End") n = items.length - 1;
    else if ((ev.key === "Enter" || ev.key === " ") && active && items.includes(active)) {
      ev.preventDefault();
      active.click();
      return;
    }
    if (n >= 0) {
      ev.preventDefault();
      items[n].focus();
    }
  }
};
function placePopover(el, anchor, box, prefer = "below", align = "start") {
  const w = el.offsetWidth, hgt = el.offsetHeight;
  let left = align === "start" ? anchor.left - box.left : anchor.right - box.left - w;
  left = Math.max(8, Math.min(box.width - w - 8, left));
  const below = anchor.bottom - box.top + 6;
  const above = anchor.top - box.top - hgt - 6;
  let top = prefer === "below" ? below + hgt <= box.height - 8 || above < 8 ? below : above : above >= 8 ? above : below;
  top = Math.max(8, Math.min(box.height - hgt - 8, top));
  el.style.setProperty("left", `${Math.round(left)}px`);
  el.style.setProperty("top", `${Math.round(top)}px`);
}

// src/widget/layout.ts
var KEEP = 1e3;
function collapseBar(items, available, moreWidth) {
  const total = items.reduce((a, b) => a + b.width, 0);
  if (total <= available) return { visible: items.map((i) => i.id), overflow: [] };
  const order = items.map((it, idx) => ({ it, idx })).filter((x) => x.it.priority < KEEP).sort((a, b) => a.it.priority - b.it.priority || b.idx - a.idx);
  const dropped = /* @__PURE__ */ new Set();
  let used = total + moreWidth;
  for (const { it } of order) {
    if (used <= available) break;
    dropped.add(it.id);
    used -= it.width;
  }
  return { visible: items.filter((i) => !dropped.has(i.id)).map((i) => i.id), overflow: items.filter((i) => dropped.has(i.id)).map((i) => i.id) };
}
function useSheets(width, coarse) {
  return width < 560 || coarse && width < 760;
}

// src/widget/strings.ts
var DEFAULT_STRINGS = {
  symbol: "Symbol",
  searchSymbol: "Search symbol",
  searchPlaceholder: "Search, e.g. BTC or ETH",
  noMatches: "No matches",
  interval: "Interval",
  moreIntervals: "More intervals",
  typeInterval: "Interval {x}: press Enter",
  chartType: "Chart type",
  indicators: "Indicators",
  searchIndicators: "Search indicators",
  onChart: "On the chart",
  noIndicators: "No indicators yet. Pick one below.",
  add: "Add",
  remove: "Remove",
  settingsOf: "{x} settings",
  hide: "Hide",
  show: "Show",
  inputs: "Inputs",
  style: "Style",
  placement: "Placement",
  overlay: "On price",
  ownPane: "Own pane",
  colour: "Colour",
  lineWidth: "Width",
  visible: "Visible",
  done: "Done",
  noValues: "No values for this data (needs intraday or longer history)",
  defaults: "Defaults",
  compare: "Compare",
  compareSymbol: "Compare with a symbol",
  undo: "Undo",
  redo: "Redo",
  screenshot: "Screenshot",
  fullscreen: "Full screen",
  exitFullscreen: "Exit full screen",
  themeLight: "Light appearance",
  themeDark: "Dark appearance",
  settings: "Settings",
  more: "More",
  draw: "Drawing tools",
  drawingsUnavailable: "Drawings could not be loaded",
  alerts: "Price alert",
  alertsUnavailable: "Price alerts could not be loaded",
  extrasUnavailable: "This part could not be loaded",
  extrasNoUrl: "The extras file was not found: set data-extras on the terminal script",
  extrasOff: "The extras are turned off on this page",
  replay: "Replay",
  close: "Close",
  ranges: "Range",
  goToDate: "Go to date",
  goTo: "Go to",
  go: "Go",
  date: "Date",
  time: "Time",
  timeZone: "Time zone",
  localZone: "Local",
  scalePercent: "%",
  scaleLog: "Log",
  scaleAuto: "Auto",
  scalePercentLong: "Percent scale",
  scaleLogLong: "Logarithmic scale",
  scaleAutoLong: "Auto scale",
  latest: "Go to the latest bar",
  grid: "Grid lines",
  vertGrid: "Vertical grid lines",
  crosshair: "Crosshair",
  crosshairNormal: "Free",
  crosshairMagnet: "Magnet",
  crosshairHidden: "Hidden",
  scaleMode: "Price scale",
  scaleLinear: "Linear",
  volume: "Volume",
  sessionBreaks: "Session breaks",
  tooltip: "Tooltip",
  tooltipOff: "Off",
  tooltipFloating: "Floating",
  tooltipTracking: "Tracking",
  tooltipMagnifier: "Magnifier",
  watermark: "Watermark",
  reset: "Reset chart",
  appearance: "Appearance",
  loading: "Loading {x}",
  empty: "No data for {x}",
  error: "Could not load {x}",
  retry: "Try again",
  demoData: "Demo data",
  statusConnecting: "Connecting",
  statusLive: "Live",
  statusReconnecting: "Reconnecting",
  statusOffline: "Offline",
  statusError: "Unavailable",
  moveUp: "Move pane up",
  moveDown: "Move pane down",
  maximise: "Maximise pane",
  restore: "Restore panes",
  closePane: "Close pane",
  categoryTrend: "Trend",
  categoryMomentum: "Momentum",
  categoryVolatility: "Volatility",
  categoryVolume: "Volume",
  categoryOther: "Other",
  shortcuts: "Shortcuts: / search, comma intervals, Alt+I indicators, Alt+S screenshot, digits then Enter for an interval",
  chartLabel: "{x} chart",
  widgetLabel: "Chart workspace",
  minutes: "minutes",
  hours: "hours",
  days: "days",
  weeks: "weeks",
  months: "months"
};
function fill(text, x) {
  return text.split("{x}").join(String(x));
}

// src/widget/styles.ts
var WIDGET_CSS = `
:host{all:initial;display:block;position:relative;min-width:0;min-height:0;contain:layout paint;-webkit-text-size-adjust:100%}
:host([hidden]){display:none}
:host([data-fs]){contain:none}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;border:0;font:inherit;color:inherit;background:none;letter-spacing:normal;text-transform:none;text-decoration:none;text-align:left;line-height:inherit;outline:none;box-shadow:none;float:none;max-width:none;min-width:0}
svg{display:block;flex:none;pointer-events:none}
.w{--bar:#F2F2F5;--card:#FFFFFF;--pop:#FFFFFF;--ink:#1D1D1F;--muted:#64646A;--edge:rgba(60,60,67,.13);--hover:rgba(60,60,67,.075);--press:rgba(60,60,67,.13);--focus:#0066CC;--scrim:rgba(0,0,0,.22);--shadow:0 0 0 .5px rgba(0,0,0,.12),0 10px 30px rgba(0,0,0,.12),0 2px 6px rgba(0,0,0,.06);--up:#1E7E37;--down:#C8161F;--warn:#B25000;--field:#F2F2F5;--h:28px;--bh:40px;
position:absolute;top:0;right:0;bottom:0;left:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;background:var(--bar);color:var(--ink);overflow:hidden;
font:400 13px/1.3 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;font-variant-numeric:tabular-nums;direction:ltr;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.w.dark{--bar:#0F0F11;--card:#141414;--pop:#1E1E20;--ink:#F5F5F7;--muted:#9C9CA2;--edge:rgba(235,235,245,.11);--hover:rgba(235,235,245,.08);--press:rgba(235,235,245,.14);--focus:#0A84FF;--scrim:rgba(0,0,0,.5);--shadow:0 0 0 .5px rgba(255,255,255,.12),0 12px 34px rgba(0,0,0,.5);--up:#30D158;--down:#FF6961;--warn:#FF9F0A;--field:#2A2A2D}
.w.coarse{--h:44px;--bh:52px}
.bar{display:flex;align-items:center;gap:2px;height:var(--bh);padding:0 8px;min-width:0;white-space:nowrap}
.top{padding-top:2px}
.bot{padding-bottom:2px}
.grp{display:flex;align-items:center;gap:2px;flex:none}
.sp{flex:1 1 0;min-width:4px;display:flex;align-items:center;overflow:hidden;padding-left:4px}
.sep{flex:none;width:1px;height:16px;background:var(--edge);margin:0 6px}
.stage{position:relative;min-height:0;min-width:0}
.lbar,.tbar{display:none;position:relative;min-width:0;min-height:0}
.lbar{position:absolute;top:0;bottom:0;left:0;width:calc(var(--h) + 16px)}
.tbar{height:calc(var(--h) + 12px);padding:0 2px}
.w.rail .lbar,.w.tray .tbar{display:block}
.lbar.in,.tbar.in{animation:fade .14s ease-out}
.lbar.out,.tbar.out{animation:fadeout .12s ease-in forwards;pointer-events:none}
.w.rail .card{left:calc(var(--h) + 14px)}
.card{position:absolute;top:0;right:6px;bottom:0;left:6px;border-radius:10px;background:var(--card);box-shadow:0 0 0 1px var(--edge);overflow:hidden;isolation:isolate}
.plot{position:absolute;top:0;right:0;bottom:0;left:0}
.b{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;flex:none;height:var(--h);min-width:var(--h);padding:0 9px;border-radius:calc(var(--h) / 2);color:var(--ink);font-weight:500;cursor:pointer;transition:background-color .12s}
.b:hover{background:var(--hover)}
.b:active{background:var(--press)}
.b:focus-visible,.mi:focus-visible,.row:focus-visible,.f:focus-visible,.sw:focus-visible{box-shadow:0 0 0 2px var(--focus)}
.b,.mi,.row,.sw,.cs,.f{touch-action:manipulation}
.b.i{width:var(--h);padding:0}
.b[aria-pressed=true],.b.on{background:var(--ink);color:var(--bar)}
.b[disabled]{opacity:.35;cursor:default;background:none}
.k{color:var(--muted);padding:0 7px;min-width:30px}
.k[aria-checked=true]{color:var(--ink);font-weight:600}
.coarse .k{min-width:44px}
.rg{overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;flex:0 1 auto}
.rg::-webkit-scrollbar{display:none}
.rg.more{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent)}
.sym{padding:0 10px 0 8px;gap:8px;max-width:260px;flex:0 1 auto}
.sym .n{flex:none;max-width:100%}
.ms>*{flex:none!important}
.sym.tight .d{display:none}
.sym .n{font-weight:600;font-size:14px;overflow:hidden;text-overflow:ellipsis}
.sym .d{color:var(--muted);font-weight:400;overflow:hidden;text-overflow:ellipsis}
.sym.plain{cursor:default}
.sym.plain:hover{background:none}
.st{display:inline-flex;align-items:center;gap:6px;flex:none;height:22px;padding:0 9px 0 8px;border-radius:11px;color:var(--muted);font-size:12px;font-weight:500}
.dot{width:7px;height:7px;border-radius:50%;background:currentColor;flex:none}
.st[data-s=live] .dot{color:var(--up)}
.st[data-s=connecting] .dot,.st[data-s=reconnecting] .dot{color:var(--warn)}
.st[data-s=error] .dot,.st[data-s=offline] .dot{color:var(--down)}
.clk{color:var(--muted);font-weight:500;gap:6px}
.chev{opacity:.7;margin:0 -3px 0 -2px}
.hide{display:none!important}
.menu{position:absolute;z-index:40;display:flex;flex-direction:column;gap:1px;min-width:200px;max-width:min(340px,calc(100% - 16px));max-height:min(440px,calc(100% - 16px));overflow:auto;padding:5px;border-radius:12px;background:var(--pop);box-shadow:var(--shadow);animation:fade .12s ease-out;overscroll-behavior:contain;scrollbar-width:thin}
.menu.sheet,.dlg.sheet{left:0!important;right:0!important;bottom:0!important;top:auto!important;width:auto!important;max-width:none;max-height:78%;border-radius:16px 16px 0 0;padding:8px 8px max(10px,env(safe-area-inset-bottom));transform:none}
.sheet .grip,.sheet .dh,.sheet .df,.sheet .srch,.sheet .mh{touch-action:none}
.menu.sheet,.dlg.sheet{overscroll-behavior:contain}
.grip{align-self:center;width:36px;height:5px;border-radius:3px;background:var(--edge);margin:2px 0 8px;flex:none}
.mh{padding:8px 10px 4px;color:var(--muted);font-size:12px;font-weight:600}
.mi{display:flex;align-items:center;gap:10px;min-height:32px;padding:0 10px;border-radius:8px;cursor:pointer;white-space:nowrap;flex:none}
.coarse .mi{min-height:44px}
.mi:hover{background:var(--hover)}
.mi[aria-checked=true]{background:var(--ink);color:var(--pop)}
.mi[aria-checked=true] .x{color:inherit;opacity:.75}
.mi .t{flex:1 1 auto;overflow:hidden;text-overflow:ellipsis}
.mi .x{color:var(--muted);font-size:12px}
.mi[aria-disabled=true]{opacity:.4;cursor:default}
.msep{height:1px;background:var(--edge);margin:4px 6px;flex:none}
.scrim{touch-action:none;position:absolute;top:0;right:0;bottom:0;left:0;z-index:35;background:var(--scrim);animation:fade .16s ease-out}
.scrim.clear{background:transparent}
.dlg{position:absolute;z-index:45;left:50%;top:44px;transform:translateX(-50%);display:flex;flex-direction:column;width:min(600px,calc(100% - 24px));max-height:calc(100% - 64px);border-radius:14px;background:var(--pop);box-shadow:var(--shadow);animation:fade .14s ease-out;overflow:hidden}
.dh{display:flex;align-items:center;gap:8px;padding:12px 12px 8px 16px;flex:none}
.dh .ttl{flex:1;font-size:15px;font-weight:600}
.db{overflow:auto;padding:4px 8px 12px;min-height:0;overscroll-behavior:contain;scrollbar-width:thin}
.df{display:flex;justify-content:flex-end;gap:8px;padding:10px 12px;border-top:1px solid var(--edge);flex:none}
.srch{display:flex;align-items:center;gap:8px;margin:0 8px 6px;height:36px;padding:0 10px;border-radius:10px;background:var(--field);color:var(--muted);flex:none}
.srch input{flex:1;height:100%;color:var(--ink);font-size:14px;user-select:text;-webkit-user-select:text}
.coarse .srch{height:44px}
.coarse .srch input,.coarse .f{font-size:16px}
.coarse .f{height:44px}
input::placeholder{color:var(--muted);opacity:1}
.f{height:30px;padding:0 10px;border-radius:8px;background:var(--field);color:var(--ink);font-size:13px;min-width:0;user-select:text;-webkit-user-select:text;color-scheme:light}
.dark .f{color-scheme:dark}
select.f{padding-right:6px;cursor:pointer}
.fr{display:flex;align-items:center;gap:12px;min-height:40px;padding:0 8px}
.fr>label,.fr>.lb{flex:1 1 auto;color:var(--ink)}
.fr .f{width:140px}
.coarse .fr{flex-wrap:wrap;min-height:52px;row-gap:4px}
.fs{padding:10px 8px 4px;color:var(--muted);font-size:12px;font-weight:600}
.pill{display:inline-flex;padding:2px;border-radius:16px;background:var(--field);gap:2px}
.pill .b{height:26px;min-width:26px;border-radius:13px;font-size:12px}
.coarse .pill{border-radius:24px}
.coarse .pill .b{height:44px;min-width:44px;border-radius:22px}
.pill .b[aria-checked=true]{background:var(--pop);color:var(--ink);box-shadow:0 0 0 .5px var(--edge),0 1px 3px rgba(0,0,0,.12)}
.sw{position:relative;width:38px;height:22px;border-radius:11px;background:var(--press);cursor:pointer;flex:none;transition:background-color .15s}
.sw::after{content:"";position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:9px;background:#FFFFFF;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .15s}
.coarse .sw::before{content:"";position:absolute;top:-11px;bottom:-11px;left:-3px;right:-3px}
.sw[aria-checked=true]{background:var(--up)}
.sw[aria-checked=true]::after{transform:translateX(16px)}
.cl{display:flex;gap:6px}
.cs{flex:none;width:22px;height:22px;border-radius:11px;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}
.coarse .cl{gap:8px;flex-wrap:wrap}
.fr .fw{width:64px}
.coarse .fr .fw{width:92px}
.coarse .cs{position:relative;width:36px;height:36px;border-radius:18px}
.coarse .cs::before{content:"";position:absolute;top:-4px;bottom:-4px;left:-4px;right:-4px}
.cs[aria-checked=true]{box-shadow:0 0 0 2px var(--pop),0 0 0 4px var(--ink)}
.cols{display:grid;grid-template-columns:150px minmax(0,1fr);gap:4px;min-height:0;flex:1 1 auto}
.cats{display:flex;flex-direction:column;gap:1px;padding:0 0 8px 8px;overflow:auto}
.lst{overflow:auto;padding:0 8px 8px;min-height:0;scrollbar-width:thin}
.ind{display:flex;align-items:center;gap:10px;min-height:36px;padding:0 6px 0 10px;border-radius:8px}
.ind:hover,.ind:focus-within{background:var(--hover)}
.ind .t{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ind .x{color:var(--muted);font-size:12px}
.ind .acts{display:flex;gap:2px}
.ind .b{height:28px;min-width:28px}
.coarse .ind{min-height:48px}
.coarse .ind .b{height:44px;min-width:44px}
.empty{padding:14px 10px;color:var(--muted)}
.lg{position:absolute;z-index:2;display:flex;flex-direction:column;align-items:flex-start;gap:2px;pointer-events:none;max-width:calc(100% - 80px)}
.row{pointer-events:auto;display:inline-flex;align-items:center;gap:6px;height:22px;max-width:100%;padding:0 4px 0 6px;border-radius:6px;background:var(--rowbg);font-size:12px;line-height:22px;white-space:nowrap;cursor:default}
.row .sw2{width:8px;height:8px;border-radius:4px;flex:none}
.row .nm{color:var(--ink);font-weight:600;overflow:hidden;text-overflow:ellipsis}
.row .v{color:var(--muted)}
.row.off .nm,.row.off .v{opacity:.5}
.row .acts{display:none;align-items:center;gap:0;margin-left:2px}
.row:hover .acts,.row:focus-within .acts,.row.tap .acts{display:inline-flex}
.row .acts .b{height:22px;min-width:22px;width:22px;border-radius:6px}
.coarse .lg{gap:8px}
.coarse .row{position:relative;height:36px}
.coarse .row::before{content:"";position:absolute;left:0;right:0;top:-4px;bottom:-4px}
.coarse .row .acts .b{height:36px;width:44px;min-width:44px}
.coarse .row .acts .b::after{content:"";position:absolute;left:0;right:0;top:-4px;bottom:-4px}
.ov{position:absolute;top:0;right:0;bottom:0;left:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:var(--card);color:var(--muted);text-align:center;padding:24px}
.ov .msg{font-size:14px;color:var(--ink);font-weight:500;text-align:center}
.ov .sub{font-size:12px;color:var(--muted);max-width:360px;text-align:center}
.ov .b.pri{background:var(--ink);color:var(--card);padding:0 16px}
.skel{position:absolute;left:24px;right:84px;top:22%;bottom:22%;display:flex;align-items:flex-end;gap:2.2%;opacity:.55}
.skel i{flex:1;border-radius:3px;background:var(--hover);animation:pulse 1.6s ease-in-out infinite}
.latest{position:absolute;z-index:4;height:28px;padding:0 10px 0 8px;border-radius:14px;background:var(--pop);color:var(--ink);box-shadow:var(--shadow);font-size:12px;animation:fade .14s ease-out}
.latest:hover{background:var(--pop)}
.coarse .latest{height:44px;border-radius:22px}
.tip{position:absolute;z-index:4;left:50%;top:10px;transform:translateX(-50%);padding:6px 12px;border-radius:14px;background:var(--ink);color:var(--card);font-size:12px;font-weight:500;pointer-events:none;animation:fade .12s ease-out}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
:host(:fullscreen) .w{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
.w:fullscreen,.w.pseudo{position:fixed;z-index:2147483000;top:0;left:0;width:100%;height:100%;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
@keyframes fade{from{opacity:0}}
@keyframes fadeout{to{opacity:0}}
@keyframes pulse{50%{opacity:.45}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
`;
var sheets = /* @__PURE__ */ new WeakMap();
function widgetSheet(win) {
  if (!win || typeof win.CSSStyleSheet !== "function") return null;
  let s = sheets.get(win);
  if (!s) {
    try {
      s = new win.CSSStyleSheet();
      s.replaceSync(WIDGET_CSS);
    } catch {
      return null;
    }
    sheets.set(win, s);
  }
  return s;
}

// src/widget/workspace.ts
var WORKSPACE_FORMAT = "chartist-lite-workspace";
var WORKSPACE_VERSION = 2;
function defaultSettings() {
  return { grid: true, vertGrid: false, crosshair: "normal", scaleMode: "linear", autoScale: true, volume: true, sessionBreaks: false, tooltip: "off", watermark: false };
}
var isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var oneOf = (v, list2, def) => list2.includes(v) ? v : def;
function validateParams(spec, raw) {
  const given = isObj(raw) ? raw : {};
  const params = {};
  const issues = [];
  for (const input of spec.inputs) {
    const v = given[input.key];
    let out = input.default;
    if (v === void 0) {
      params[input.key] = out;
      continue;
    }
    if (input.type === "bool") {
      if (typeof v === "boolean") out = v;
      else issues.push(`${input.label}: expected on or off`);
    } else if (input.type === "select" || input.type === "source") {
      if (typeof v === "string" && (input.options ?? []).includes(v)) out = v;
      else issues.push(`${input.label}: not one of the choices`);
    } else {
      const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
      if (!Number.isFinite(n)) issues.push(`${input.label}: not a number`);
      else {
        let x = input.type === "int" ? Math.round(n) : n;
        if (input.type === "int" && x !== n) issues.push(`${input.label}: rounded to ${x}`);
        if (input.min !== void 0 && x < input.min) {
          x = input.min;
          issues.push(`${input.label}: at least ${input.min}`);
        }
        if (input.max !== void 0 && x > input.max) {
          x = input.max;
          issues.push(`${input.label}: at most ${input.max}`);
        }
        out = x;
      }
    }
    params[input.key] = out;
  }
  for (const k of Object.keys(given)) if (!spec.inputs.some((i) => i.key === k)) issues.push(`${k}: unknown input`);
  return { params, issues };
}
function normalizeStyle(v) {
  if (!isObj(v)) return {};
  const s = {};
  if (typeof v.color === "string" && v.color.length < 64) s.color = v.color;
  if (v.width === 1 || v.width === 2 || v.width === 3 || v.width === 4) s.width = v.width;
  if (typeof v.visible === "boolean") s.visible = v.visible;
  return s;
}
function normalizeIndicator(v, catalog) {
  if (!isObj(v) || typeof v.id !== "string") return null;
  const spec = catalog.find((s) => s.id === v.id);
  if (!spec) return null;
  const styles = {};
  if (isObj(v.styles)) {
    for (const o of spec.outputs) if (v.styles[o.key]) styles[o.key] = normalizeStyle(v.styles[o.key]);
  }
  return {
    id: spec.id,
    params: validateParams(spec, v.params).params,
    visible: v.visible !== false,
    placement: v.placement === "overlay" || v.placement === "pane" ? v.placement : spec.overlay ? "overlay" : "pane",
    styles
  };
}
var ALERT_LIMITS = { perSymbol: 100, total: 1e3, symbols: 200 };
var ALERT_ID = /^[A-Za-z0-9_-]{1,32}$/;
function normalizeAlert(v) {
  if (!isObj(v) || typeof v.id !== "string" || !ALERT_ID.test(v.id)) return null;
  if (typeof v.price !== "number" || !Number.isFinite(v.price) || v.price <= 0) return null;
  const a = { id: v.id, price: v.price, triggered: v.triggered === true };
  if (a.triggered) {
    if (v.direction === "up" || v.direction === "down") a.direction = v.direction;
    if (typeof v.value === "number" && Number.isFinite(v.value)) a.value = v.value;
    if (typeof v.time === "number" && Number.isFinite(v.time)) a.time = v.time;
  }
  return a;
}
function normalizeAlerts(raw) {
  if (!isObj(raw) || raw.version !== 1 || !isObj(raw.bySymbol)) return null;
  const bySymbol = {};
  let total = 0, symbols = 0;
  for (const [sym, list2] of Object.entries(raw.bySymbol)) {
    if (!sym || sym.length > 64 || !Array.isArray(list2) || symbols >= ALERT_LIMITS.symbols) continue;
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const item of list2) {
      if (out.length >= ALERT_LIMITS.perSymbol || total >= ALERT_LIMITS.total) break;
      const a = normalizeAlert(item);
      if (!a || seen.has(a.id)) continue;
      seen.add(a.id);
      out.push(a);
      total++;
    }
    if (out.length) {
      bySymbol[sym] = out;
      symbols++;
    }
  }
  return symbols ? { version: 1, bySymbol } : null;
}
function migrateWorkspace(raw) {
  if (!isObj(raw)) return null;
  if (raw.format !== void 0 && raw.format !== WORKSPACE_FORMAT) return null;
  const v = typeof raw.version === "number" ? raw.version : 1;
  if (v > WORKSPACE_VERSION) return null;
  if (v >= 2) return raw;
  const studies = Array.isArray(raw.studies) ? raw.studies : [];
  return {
    format: WORKSPACE_FORMAT,
    version: 2,
    symbol: typeof raw.symbol === "string" ? { symbol: raw.symbol } : raw.symbol,
    interval: raw.interval,
    chartType: raw.type ?? raw.chartType,
    theme: raw.dark === true ? "dark" : raw.dark === false ? "light" : raw.theme,
    timeZone: raw.timeZone,
    indicators: studies.map((s) => isObj(s) ? { id: String(s.name ?? "").toLowerCase(), params: s.inputs, visible: s.hidden !== true } : null),
    compare: raw.compare,
    settings: raw.settings,
    drawings: raw.drawings
  };
}
function readWorkspace(input, catalog, base) {
  let raw = input;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  const m = migrateWorkspace(raw);
  if (!m) return null;
  const sym = isObj(m.symbol) && typeof m.symbol.symbol === "string" && m.symbol.symbol ? m.symbol : base.symbol;
  const settings = { ...base.settings };
  if (isObj(m.settings)) {
    const s = m.settings;
    const d = defaultSettings();
    for (const k of ["grid", "vertGrid", "autoScale", "volume", "sessionBreaks", "watermark"]) if (typeof s[k] === "boolean") settings[k] = s[k];
    settings.crosshair = oneOf(s.crosshair, ["normal", "magnet", "hidden"], d.crosshair);
    settings.scaleMode = oneOf(s.scaleMode, ["linear", "log", "percent"], d.scaleMode);
    settings.tooltip = oneOf(s.tooltip, ["off", "floating", "tracking", "magnifier"], d.tooltip);
  }
  return {
    format: WORKSPACE_FORMAT,
    version: WORKSPACE_VERSION,
    symbol: { symbol: String(sym.symbol).slice(0, 64), ...typeof sym.description === "string" ? { description: sym.description.slice(0, 120) } : {}, ...typeof sym.exchange === "string" ? { exchange: sym.exchange.slice(0, 40) } : {} },
    interval: typeof m.interval === "string" && normalizeInterval(m.interval) || base.interval,
    chartType: typeof m.chartType === "string" && m.chartType ? m.chartType : base.chartType,
    theme: oneOf(m.theme, ["light", "dark", "auto"], base.theme),
    timeZone: typeof m.timeZone === "string" && m.timeZone ? m.timeZone : base.timeZone,
    indicators: Array.isArray(m.indicators) ? m.indicators.map((i) => normalizeIndicator(i, catalog)).filter((x) => !!x).slice(0, 32) : [],
    compare: Array.isArray(m.compare) ? m.compare.filter((x) => typeof x === "string").slice(0, 8) : [],
    settings,
    drawings: typeof m.drawings === "string" ? m.drawings : null,
    ...typeof m.drawingsOpen === "boolean" ? { drawingsOpen: m.drawingsOpen } : {},
    ...typeof m.drawingsHidden === "boolean" ? { drawingsHidden: m.drawingsHidden } : {},
    .../* @__PURE__ */ ((al) => al ? { alerts: al } : {})(normalizeAlerts(m.alerts))
  };
}

// src/widget/widget.ts
var RANGE_KEYS = ["1D", "5D", "1M", "3M", "6M", "YTD", "1Y", "5Y", "All"];
var DEFAULT_INTERVALS = ["1m", "5m", "15m", "1h", "4h", "1D", "1W"];
var LIVE_INTERVALS = ["1m", "5m", "15m", "1h", "6h", "1D"];
var ZONES = ["UTC", "local", "America/New_York", "America/Chicago", "America/Los_Angeles", "America/Sao_Paulo", "Europe/London", "Europe/Berlin", "Europe/Zurich", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore", "Asia/Hong_Kong", "Asia/Shanghai", "Asia/Tokyo", "Australia/Sydney"];
var CATEGORIES = ["trend", "momentum", "volatility", "volume", "other"];
var STORE_PREFIX = "chartist-lite-workspace:";
function accents(dark) {
  return dark ? ["#0A84FF", "#FF9F0A", "#40C8E0", "#FF6482", "#B8C65A", "#AEAEB2"] : ["#0066CC", "#C24E00", "#0A7E8C", "#C8174B", "#6B7F00", "#636366"];
}
function alpha(c, a) {
  const m = /^#([0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return c;
  const n = parseInt(m[1], 16);
  return `rgba(${n >> 16}, ${n >> 8 & 255}, ${n & 255}, ${a})`;
}
function formatValue(v) {
  if (!Number.isFinite(v)) return "";
  const a = Math.abs(v);
  return formatPrice(v, a >= 1e3 ? 2 : a >= 1 ? 2 : a >= 0.01 ? 4 : 6);
}
function valueAtTime(arr, t) {
  let lo = 0, hi = (arr?.length ?? 0) - 1;
  while (lo <= hi) {
    const m = lo + hi >> 1, mt = arr[m].time;
    if (mt === t) {
      const v = arr[m].value;
      return typeof v === "number" ? v : void 0;
    }
    if (mt < t) lo = m + 1;
    else hi = m - 1;
  }
  return void 0;
}
function toBar(r) {
  if (!r || typeof r !== "object") return null;
  let t;
  if (typeof r.time === "number") t = r.time > 1e11 ? Math.floor(r.time / 1e3) : r.time;
  else if (typeof r.time === "string") {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(r.time);
    t = m ? daysFromCivil(+m[1], +m[2], +m[3]) * 86400 : Math.floor(Date.parse(r.time) / 1e3);
  } else return null;
  if (!Number.isFinite(t)) return null;
  const v = typeof r.value === "number" ? r.value : NaN;
  const close = typeof r.close === "number" ? r.close : v;
  if (!Number.isFinite(close)) return null;
  const open = typeof r.open === "number" && Number.isFinite(r.open) ? r.open : close;
  const high = typeof r.high === "number" && Number.isFinite(r.high) ? r.high : Math.max(open, close);
  const low = typeof r.low === "number" && Number.isFinite(r.low) ? r.low : Math.min(open, close);
  const bar = { time: t, open, high: Math.max(high, open, close), low: Math.min(low, open, close), close };
  if (typeof r.volume === "number" && Number.isFinite(r.volume)) bar.volume = r.volume;
  return bar;
}
function toBars(rows) {
  const out = [];
  for (const r of rows ?? []) {
    const b = toBar(r);
    if (b) out.push(b);
  }
  out.sort((a, b) => a.time - b.time);
  let n = 0;
  for (let i = 0; i < out.length; i++) {
    if (n > 0 && out[n - 1].time === out[i].time) out[n - 1] = out[i];
    else out[n++] = out[i];
  }
  out.length = n;
  return out;
}
function offsetLabel(ms) {
  if (ms === 0) return "UTC";
  const m = Math.round(Math.abs(ms) / 6e4);
  return `UTC${ms < 0 ? MINUS_SIGN : "+"}${Math.floor(m / 60)}${m % 60 ? `:${String(m % 60).padStart(2, "0")}` : ""}`;
}
var seq = 0;
var hasZones = (spec) => spec.outputs.some((o) => o.kind === "zone");
function createWidget(container, options = {}) {
  const parent = typeof container === "string" ? typeof document === "undefined" ? null : document.getElementById(container) : container;
  if (!parent || typeof parent.appendChild !== "function") throw new TypeError("Chartist Lite: createWidget needs a container element (or its id)");
  const doc = parent.ownerDocument;
  const win = doc.defaultView;
  if (!win) throw new Error("Chartist Lite: the container is not in a window");
  const S = { ...DEFAULT_STRINGS, ...options.strings ?? {} };
  const catalog = options.catalog && options.catalog.length ? options.catalog : INDICATORS;
  const parts = { symbol: true, intervals: true, chartType: true, indicators: true, compare: true, alerts: true, draw: true, undo: true, screenshot: true, fullscreen: true, theme: true, settings: true, ranges: true, goto: true, clock: true, scale: true, status: true, ...options.toolbar ?? {} };
  const modules = { ...options.modules ?? {} };
  const liveOpt = options.live ? options.live === true ? {} : options.live : null;
  const feed = options.feed ?? null;
  const cleanups = [];
  const listen = (t, type, fn, opts) => {
    if (!t) return;
    t.addEventListener(type, fn, opts);
    cleanups.push(() => t.removeEventListener(type, fn, opts));
  };
  const timers = /* @__PURE__ */ new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };
  let destroyed = false;
  const defaultIntervals = feed?.intervals?.length ? sortIntervals(feed.intervals) : liveOpt ? LIVE_INTERVALS : sortIntervals(options.intervals ?? DEFAULT_INTERVALS);
  let intervals = defaultIntervals.length ? defaultIntervals : DEFAULT_INTERVALS;
  const symOpt = options.symbol ?? (liveOpt ? liveOpt.symbol ?? "BTC-USD" : "");
  let symbol = typeof symOpt === "string" ? { symbol: symOpt } : { ...symOpt };
  if (liveOpt && !symbol.description) symbol.description = CRYPTO_SYMBOLS.find((c) => c.symbol === symbol.symbol)?.description;
  let interval = normalizeInterval(options.interval ?? "") ?? (liveOpt ? "1h" : feed ? intervals[Math.min(3, intervals.length - 1)] : "1D");
  if (liveOpt || feed) interval = intervals.includes(interval) ? interval : nearestInterval(interval, intervals) ?? intervals[0];
  let chartType = options.chartType ?? "candles";
  let theme = options.theme ?? "light";
  let tz = options.timeZone && (options.timeZone === "local" || isValidTimeZone(options.timeZone)) ? options.timeZone : "UTC";
  let settings = { ...defaultSettings(), ...options.settings ?? {} };
  let rows = [];
  let compareSyms = [];
  let rangeKey = null;
  let ready = false;
  const inds = [];
  const handlers = /* @__PURE__ */ new Map();
  const emit = (e, d) => {
    for (const f of handlers.get(e) ?? []) {
      try {
        f(d);
      } catch {
      }
    }
    if (e !== "change" && e !== "status" && e !== "ready" && e !== "error") {
      emitChange();
    }
  };
  const host = h(doc, "div", "", { "data-chartist-widget": "" });
  host.style.setProperty("display", "block", "important");
  host.style.setProperty("position", "relative", "important");
  host.style.setProperty("width", "100%", "important");
  host.style.setProperty("height", options.height ? `${options.height}px` : "100%", "important");
  host.style.setProperty("min-height", "0", "important");
  host.style.setProperty("margin", "0", "important");
  host.style.setProperty("padding", "0", "important");
  host.style.setProperty("border", "0", "important");
  let shadow;
  try {
    shadow = host.attachShadow({ mode: "open" });
  } catch {
    throw new Error("Chartist Lite: the widget needs Shadow DOM");
  }
  const sheet = widgetSheet(win);
  if (sheet && "adoptedStyleSheets" in shadow) shadow.adoptedStyleSheets = [sheet];
  else {
    const st = doc.createElement("style");
    st.textContent = WIDGET_CSS;
    shadow.appendChild(st);
  }
  const w = h(doc, "div", "w", { role: "region", "aria-label": S.widgetLabel });
  const top = h(doc, "div", "bar top", { role: "toolbar", "aria-label": S.widgetLabel });
  const stage = h(doc, "div", "stage");
  const card = h(doc, "div", "card");
  const plot = h(doc, "div", "plot");
  const legendLayer = h(doc, "div", "");
  const bottom = h(doc, "div", "bar bot", { role: "toolbar", "aria-label": S.ranges });
  const live = h(doc, "div", "sr", { "aria-live": "polite" });
  const lbar = h(doc, "div", "lbar");
  const tbar = h(doc, "div", "tbar");
  card.append(plot, legendLayer);
  stage.append(lbar, card);
  w.append(top, stage, tbar, bottom, live);
  shadow.appendChild(w);
  parent.appendChild(host);
  if (!options.height && host.clientHeight < 160) host.style.setProperty("height", "560px", "important");
  const layers = new Layers(w, shadow);
  const coarseQ = win.matchMedia?.("(pointer: coarse)") ?? null;
  const darkQ = win.matchMedia?.("(prefers-color-scheme: dark)") ?? null;
  const zoneName = () => tz === "local" ? localTimeZone() : tz;
  const chart = createChart(plot, {
    ...options.chartOptions ?? {},
    theme,
    attribution: { visible: true, position: "axis-corner" },
    timeScale: { timeZone: tz },
    ariaLabel: fill(S.chartLabel, symbol.symbol || S.symbol),
    ariaDescription: `${chart0Desc()} ${S.shortcuts}.`
  });
  function chart0Desc() {
    return "Left and right arrows pan, plus and minus zoom, Home and End jump to the first and last bar. Press Enter to inspect bars one at a time; Escape stops.";
  }
  let main = null;
  let mainData = [];
  let mainDef = null;
  let mainKind = "series";
  let volume = null;
  let tools = null;
  let toolsLoading = null;
  const drawOpt = typeof options.drawings === "object" && options.drawings ? options.drawings : null;
  let drawingsJSON = typeof options.drawings === "string" ? options.drawings : drawOpt?.saved ?? null;
  let drawingsOn = drawOpt ? !!drawOpt.open : !!options.drawings;
  let drawSel = false;
  let drawingsHidden = false;
  let toolsPhone = false;
  const isDark = () => theme === "dark" || theme === "auto" && !!darkQ?.matches;
  const colors = () => ({ ...isDark() ? darkTheme : lightTheme, ...options.chartOptions?.colors ?? {} });
  async function getModule(name) {
    if (modules[name]) return modules[name];
    const loader = options.load?.[name];
    if (!loader) return null;
    try {
      const m = await loader();
      if (m) modules[name] = m;
      delete loadErrors[name];
      return m ?? null;
    } catch (e) {
      loadErrors[name] = e;
      emit("error", e);
      return null;
    }
  }
  const loadErrors = {};
  const BUILTIN = { CHART_TYPES, applyChartType };
  const transforms = () => modules.transforms ?? BUILTIN;
  const chartTypes = () => chartTypeList(transforms());
  function applyTheme() {
    w.classList.toggle("dark", isDark());
    const c = colors();
    w.style.setProperty("--rowbg", alpha(c.background.length === 7 ? c.background : "#FFFFFF", 0.86));
    w.style.setProperty("--card", c.background);
  }
  function applyCoarse() {
    w.classList.toggle("coarse", !!coarseQ?.matches);
  }
  listen(darkQ, "change", () => {
    if (theme === "auto") {
      applyTheme();
      restyleIndicators();
      syncTop();
    }
  });
  listen(coarseQ, "change", () => {
    applyCoarse();
    relayout();
  });
  function buildMain() {
    const r = resolveChartType(chartType, rows, transforms());
    const hadMain = !!main;
    if (main && mainDef === r.definition) {
      main.applyOptions({ title: symbol.symbol, ...r.options ?? {} });
      mainKind = r.transformed ? "transform" : "series";
      mainData = r.data;
      main.setData(r.data);
      syncVolume();
      syncCompare();
      return;
    }
    if (main) {
      chart.removeSeries(main);
      main = null;
    }
    mainDef = r.definition;
    main = chart.addSeries(r.definition, { title: symbol.symbol, ...r.options ?? {} }, 0);
    mainKind = r.transformed ? "transform" : "series";
    mainData = r.data;
    main.setData(r.data);
    syncVolume();
    syncCompare();
    if (hadMain) rehomeAlerts();
  }
  const indRows = () => chart.timeScale().isOrdinal() ? mainData : rows;
  function syncCompare() {
    for (const c of compareSyms) {
      try {
        c.series?.setData(chart.timeScale().isOrdinal() ? [] : c.rows.map((b) => ({ time: b.time, value: b.close })));
      } catch {
      }
    }
  }
  function syncVolume() {
    const src = mainKind === "series" ? rows : mainData;
    const want = settings.volume && rows.some((b) => typeof b.volume === "number") && src.some((b) => typeof b.volume === "number");
    if (want && !volume) {
      volume = chart.addSeries(HistogramSeries, { priceScaleId: "volume", lastValueVisible: false, priceLineVisible: false, priceFormat: { precision: 0, minMove: 1 } }, 0);
      chart.priceScale("volume").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    } else if (!want && volume) {
      chart.removeSeries(volume);
      volume = null;
    }
    chart.priceScale("right", 0).applyOptions({ scaleMargins: { top: 0.1, bottom: volume ? 0.22 : 0.1 } });
    volume?.setData(src.map((b) => ({ time: b.time, value: typeof b.volume === "number" ? b.volume : 0 })));
  }
  function setRows(next, keepView = false) {
    const prevCount = rows.length;
    rows = next;
    buildMain();
    for (const ind of inds) computeIndicator(ind);
    paintLegend(null);
    if (!rows.length) showOverlay("empty");
    else showOverlay(null);
    if (!keepView || !prevCount) {
      if (rangeKey && rangeKey !== "All") {
        try {
          chart.timeScale().setVisibleSpan(rangeKey);
        } catch {
          chart.timeScale().resetTimeScale();
        }
      } else if (rangeKey === "All") chart.timeScale().fitContent();
      else chart.timeScale().resetTimeScale();
    }
    alertsHandle?.rebase?.();
    if (!ready && rows.length) {
      ready = true;
      emit("ready", { chart });
    }
  }
  function updateRow(b) {
    if (!rows.length) {
      setRows([b]);
      return;
    }
    const last = rows[rows.length - 1];
    if (b.time < last.time) return;
    if (b.time === last.time) rows[rows.length - 1] = { ...b, volume: b.volume ?? last.volume };
    else rows.push(b);
    if (mainKind === "series" && main) {
      const r = resolveChartType(chartType, [rows[rows.length - 1]], transforms());
      const d = r.data[0];
      try {
        main.update(d);
      } catch {
        buildMain();
      }
      if (volume) volume.update({ time: b.time, value: rows[rows.length - 1].volume ?? 0 });
    }
    checkAlerts();
    scheduleRecompute();
  }
  let recomputeId = 0;
  let lastRecompute = 0;
  function scheduleRecompute() {
    if (recomputeId) return;
    const wait = Math.max(0, 250 - (Date.now() - lastRecompute));
    recomputeId = later(() => {
      recomputeId = 0;
      lastRecompute = Date.now();
      if (destroyed) return;
      if (mainKind === "transform") buildMain();
      for (const ind of inds) computeIndicator(ind);
      paintLegend(lastCross);
    }, wait);
  }
  function placeIndex(ind) {
    if (ind.placement === "overlay") return 0;
    let pane = 1;
    for (const o of inds) {
      if (o === ind) return pane;
      if (o.placement === "pane") pane++;
    }
    return pane;
  }
  function defaultStyles(spec, used) {
    const c = colors();
    const acc = accents(isDark());
    const out = {};
    let k = used;
    spec.outputs.forEach((o) => {
      const tone = o.tone ?? "line";
      const color = o.kind === "histogram" && tone === "line" ? c.up : tone === "up" ? c.up : tone === "down" ? c.down : tone === "muted" ? isDark() ? "#8E8E93" : "#8A8A8E" : typeof tone === "number" ? acc[(used + tone) % acc.length] : acc[k++ % acc.length];
      out[o.key] = { color, width: o.kind === "line" ? 2 : 1, visible: true };
    });
    return out;
  }
  function bandPrimitive(ind, up, lo) {
    const p = {
      zOrder: "bottom",
      draw(scope) {
        const a = ind.last[up], b = ind.last[lo];
        if (!ind.visible || !a || !b || !a.length) return;
        const st = ind.styles[up];
        if (st && !st.visible) return;
        const vr = scope.visibleLogicalRange;
        if (!vr) return;
        const n = Math.min(a.length, b.length, indRows().length);
        const from = Math.max(0, Math.floor(vr.from) - 1), to = Math.min(n - 1, Math.ceil(vr.to) + 1);
        const ctx = scope.ctx;
        const xs = [], yu = [], yl = [];
        for (let i = from; i <= to; i++) {
          const u = a[i]?.value, l = b[i]?.value;
          if (typeof u !== "number" || typeof l !== "number") continue;
          const x = scope.logicalToX(i), y1 = scope.priceToY(u), y2 = scope.priceToY(l);
          if (y1 === null || y2 === null) continue;
          xs.push(x);
          yu.push(y1);
          yl.push(y2);
        }
        if (xs.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(xs[0], yu[0]);
        for (let i = 1; i < xs.length; i++) ctx.lineTo(xs[i], yu[i]);
        for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(xs[i], yl[i]);
        ctx.closePath();
        ctx.fillStyle = alpha(st?.color && st.color.startsWith("#") ? st.color : colors().line, isDark() ? 0.12 : 0.09);
        ctx.fill();
      }
    };
    return p;
  }
  function teardownIndicator(ind) {
    for (const g of ind.guides) {
      try {
        g.remove();
      } catch {
      }
    }
    ind.guides = [];
    for (const b of ind.bands) {
      try {
        main?.detachPrimitive(b);
      } catch {
      }
    }
    ind.bands = [];
    for (const s of ind.series.values()) {
      try {
        chart.removeSeries(s);
      } catch {
      }
    }
    ind.series.clear();
  }
  function buildIndicator(ind) {
    teardownIndicator(ind);
    const pane = placeIndex(ind);
    const own = ind.placement === "pane";
    const scaleId = !own && !ind.spec.overlay ? `ind-${ind.uid}` : "right";
    for (const o of ind.spec.outputs) {
      if (o.kind === "zone") continue;
      const st = ind.styles[o.key];
      const common = { priceScaleId: scaleId, priceLineVisible: false, lastValueVisible: o.kind === "line" && st.visible && ind.visible && own, visible: st.visible && ind.visible, title: "" };
      const s = o.kind === "histogram" ? chart.addSeries(HistogramSeries, { ...common, color: st.color }, pane) : chart.addSeries(LineSeries, { ...common, color: st.color, lineWidth: st.width, lineStyle: o.kind === "markers" ? "dotted" : o.kind === "line" ? "solid" : "solid", crosshairMarkerVisible: o.kind === "line" }, pane);
      ind.series.set(o.key, s);
    }
    if (scaleId !== "right") chart.priceScale(scaleId, pane).applyOptions({ scaleMargins: { top: 0.7, bottom: 0.02 } });
    const first = ind.series.get(ind.spec.outputs[0]?.key ?? "");
    if (first && own && ind.spec.guides) {
      for (const g of ind.spec.guides) ind.guides.push(createPriceLine(first, { price: g, lineStyle: "dotted", axisLabelVisible: false, color: colors().mutedText }));
    }
    const ups = ind.spec.outputs.filter((o) => o.kind === "band-upper"), los = ind.spec.outputs.filter((o) => o.kind === "band-lower");
    if (main && !own) for (let k = 0; k < Math.min(ups.length, los.length); k++) {
      const b = bandPrimitive(ind, ups[k].key, los[k].key);
      ind.bands.push(b);
      main.attachPrimitive(b);
    }
    if (main && hasZones(ind.spec)) {
      const z = zonesPrimitive(() => ind.zones);
      ind.bands.push(z);
      main.attachPrimitive(z);
    }
    computeIndicator(ind);
  }
  function computeIndicator(ind) {
    let res = {};
    const src = indRows();
    try {
      res = ind.spec.compute(src, ind.params);
    } catch {
      res = {};
    }
    ind.last = res;
    ind.empty = src.length > 0 && !hasZones(ind.spec) && ind.spec.outputs.every((o) => !(res[o.key] ?? []).some((p) => typeof p.value === "number" && Number.isFinite(p.value)));
    ind.zones = (ind.visible ? ind.spec.zones?.(src, ind.params) ?? [] : []).flatMap((z) => {
      const st = ind.styles[z.output];
      if (!st?.visible || !src[z.from]) return [];
      return [{ from: src[z.from].time, to: z.to === null ? null : src[z.to]?.time ?? null, top: z.top, bottom: z.bottom, color: st.color, text: z.text, faded: z.faded }];
    });
    const c = colors();
    for (const o of ind.spec.outputs) {
      const s = ind.series.get(o.key);
      if (!s) continue;
      const arr = res[o.key] ?? [];
      const st = ind.styles[o.key];
      const signed = (o.tone ?? "line") === "line" && !ind.custom.has(o.key);
      const data = o.kind === "histogram" ? arr.map((p) => typeof p.value === "number" && Number.isFinite(p.value) ? { time: p.time, value: p.value, color: signed ? alpha(p.value >= 0 ? c.up : c.down, 0.6) : alpha(st.color, 0.75) } : { time: p.time }) : arr.map((p) => typeof p.value === "number" && Number.isFinite(p.value) ? { time: p.time, value: p.value } : { time: p.time });
      try {
        s.setData(data);
      } catch {
        s.setData([]);
      }
    }
  }
  function rebuildIndicators() {
    for (const ind of inds) teardownIndicator(ind);
    for (const ind of inds) buildIndicator(ind);
    applyPaneStretch();
    renderLegend();
  }
  function restyleIndicators() {
    rebuildIndicators();
  }
  function makeHandle(ind) {
    return {
      get uid() {
        return ind.uid;
      },
      get id() {
        return ind.spec.id;
      },
      get name() {
        return legendLabel(ind.spec, ind.params);
      },
      params: () => ({ ...ind.params }),
      setParams(p) {
        record(() => {
          ind.params = validateParams(ind.spec, { ...ind.params, ...p }).params;
          computeIndicator(ind);
          renderLegend();
        });
        emit("indicators", api.indicators());
      },
      setVisible(v) {
        record(() => {
          ind.visible = !!v;
          buildIndicator(ind);
          renderLegend();
        });
        emit("indicators", api.indicators());
      },
      visible: () => ind.visible,
      setPlacement(pl) {
        if (hasZones(ind.spec)) return;
        if (pl !== ind.placement) {
          record(() => {
            ind.placement = pl;
            rebuildIndicators();
          });
          emit("indicators", api.indicators());
        }
      },
      placement: () => ind.placement,
      setOutputStyle(key, st) {
        const cur = ind.styles[key];
        if (!cur) return;
        if (st.color) ind.custom.add(key);
        record(() => {
          ind.styles[key] = { ...cur, ...st };
          buildIndicator(ind);
          renderLegend();
        });
        emit("indicators", api.indicators());
      },
      remove() {
        api.removeIndicator(ind.uid);
      }
    };
  }
  function addIndicatorRaw(spec, state) {
    const used = inds.reduce((a, b) => a + b.spec.outputs.filter((o) => typeof o.tone !== "string" || o.tone === "line").length, 0);
    const base = defaultStyles(spec, used);
    const styles = {};
    for (const o of spec.outputs) styles[o.key] = { ...base[o.key], ...state.styles?.[o.key] ?? {} };
    const ind = {
      uid: `i${++seq}`,
      spec,
      params: validateParams(spec, state.params ?? {}).params,
      visible: state.visible !== false,
      placement: hasZones(spec) ? "overlay" : state.placement ?? (spec.overlay ? "overlay" : "pane"),
      styles,
      series: /* @__PURE__ */ new Map(),
      guides: [],
      bands: [],
      custom: new Set(Object.keys(state.styles ?? {}).filter((k) => state.styles?.[k]?.color)),
      last: {},
      empty: false,
      zones: [],
      handle: null,
      row: null,
      values: /* @__PURE__ */ new Map()
    };
    ind.handle = makeHandle(ind);
    inds.push(ind);
    return ind;
  }
  const indState = (ind) => ({ id: ind.spec.id, params: { ...ind.params }, visible: ind.visible, placement: ind.placement, styles: JSON.parse(JSON.stringify(ind.styles)) });
  let maximised = -1;
  function applyPaneStretch() {
    const panes = chart.panes();
    panes.forEach((p, i) => {
      if (maximised >= 0) p.setStretchFactor(i === maximised ? 100 : 1e-4);
      else p.setStretchFactor(i === 0 ? 3 : 1);
    });
  }
  function indsInPane(pane) {
    return inds.filter((i) => placeIndex(i) === pane && (pane > 0 ? i.placement === "pane" : i.placement === "overlay"));
  }
  function movePane(pane, dir) {
    const ownList = inds.filter((i) => i.placement === "pane");
    const a = pane - 1, b = a + dir;
    if (a < 0 || b < 0 || b >= ownList.length) return;
    record(() => {
      const ia = inds.indexOf(ownList[a]), ib = inds.indexOf(ownList[b]);
      [inds[ia], inds[ib]] = [inds[ib], inds[ia]];
      maximised = -1;
      rebuildIndicators();
    });
    emit("indicators", api.indicators());
  }
  let lastCross = null;
  let legendKey = "";
  const rowTop0 = () => 6 + Math.round(chart.options().fontSize * 1.5) + 4 + 4;
  function paneTops() {
    const tops = [];
    let y = 0;
    for (const p of chart.panes()) {
      tops.push(y);
      y += p.getHeight() + 1;
    }
    return tops;
  }
  function textTone(c) {
    const t = colors();
    return c === t.up ? t.upText : c === t.down ? t.downText : c;
  }
  function renderLegend() {
    legendLayer.textContent = "";
    legendKey = "";
    const groups = /* @__PURE__ */ new Map();
    const groupFor = (pane) => {
      let g = groups.get(pane);
      if (!g) {
        g = h(doc, "div", "lg", { role: "group", "aria-label": pane === 0 ? S.indicators : `${S.indicators} ${pane + 1}` });
        g.dataset.pane = String(pane);
        groups.set(pane, g);
        legendLayer.appendChild(g);
      }
      return g;
    };
    const ownCount = inds.filter((i) => i.placement === "pane").length;
    for (const ind of inds) {
      const pane = placeIndex(ind);
      const row = h(doc, "div", `row${ind.visible ? "" : " off"}`, { tabindex: "0", "aria-label": legendLabel(ind.spec, ind.params) });
      const first = ind.spec.outputs[0];
      row.append(h(doc, "span", "sw2", {}, []));
      row.lastChild.style.setProperty("background", ind.styles[first?.key ?? ""]?.color ?? colors().line);
      row.append(h(doc, "span", "nm", {}, [legendLabel(ind.spec, ind.params)]));
      ind.values.clear();
      for (const o of ind.spec.outputs) {
        if (o.kind === "band-lower" || !ind.styles[o.key].visible) continue;
        const v = h(doc, "span", "v");
        v.style.setProperty("color", textTone(ind.styles[o.key].color));
        ind.values.set(o.key, v);
        row.append(v);
      }
      const acts = h(doc, "span", "acts");
      acts.append(
        btn(doc, { icon: ind.visible ? "eye" : "eyeOff", label: ind.visible ? S.hide : S.show, iconPx: 16, onClick: () => ind.handle.setVisible(!ind.visible) }),
        btn(doc, { icon: "gear", label: fill(S.settingsOf, ind.spec.shortName), iconPx: 16, onClick: (ev) => openIndicatorSettings(ind, ev.currentTarget) }),
        btn(doc, { icon: "close", label: S.remove, iconPx: 16, onClick: () => ind.handle.remove() })
      );
      const isFirstInPane = pane > 0 && !Array.from(groupFor(pane).children).length;
      if (isFirstInPane) {
        const idx = pane - 1;
        acts.append(
          btn(doc, { icon: "up", label: S.moveUp, iconPx: 16, attrs: { disabled: idx === 0 }, onClick: () => movePane(pane, -1) }),
          btn(doc, { icon: "down", label: S.moveDown, iconPx: 16, attrs: { disabled: idx >= ownCount - 1 }, onClick: () => movePane(pane, 1) }),
          btn(doc, { icon: "maximise", label: maximised === pane ? S.restore : S.maximise, iconPx: 16, onClick: () => {
            maximised = maximised === pane ? -1 : pane;
            applyPaneStretch();
            renderLegend();
          } }),
          btn(doc, { icon: "trash", label: S.closePane, iconPx: 16, onClick: () => {
            record(() => {
              for (const i of indsInPane(pane)) {
                teardownIndicator(i);
                inds.splice(inds.indexOf(i), 1);
              }
              maximised = -1;
              rebuildIndicators();
            });
            emit("indicators", api.indicators());
          } })
        );
      }
      row.append(acts);
      row.addEventListener("pointerdown", (ev) => {
        if (ev.pointerType !== "mouse") {
          for (const r of Array.from(legendLayer.querySelectorAll(".row.tap"))) if (r !== row) r.classList.remove("tap");
          row.classList.toggle("tap");
        }
      });
      row.addEventListener("keydown", (ev) => {
        if (ev.key === "Delete" || ev.key === "Backspace") {
          ev.preventDefault();
          ind.handle.remove();
        } else if (ev.key === "Enter" && ev.target === row) {
          ev.preventDefault();
          openIndicatorSettings(ind, row);
        }
      });
      ind.row = row;
      groupFor(pane).appendChild(row);
    }
    for (const c of compareSyms) {
      const row = h(doc, "div", "row", { tabindex: "0", "aria-label": c.symbol });
      const color = c.series?.options()?.color ?? colors().line;
      const dot = h(doc, "span", "sw2");
      dot.style.setProperty("background", color);
      row.append(dot, h(doc, "span", "nm", {}, [c.symbol]));
      const acts = h(doc, "span", "acts");
      acts.append(btn(doc, { icon: "close", label: S.remove, iconPx: 16, onClick: () => removeCompare(c.symbol) }));
      row.append(acts);
      groupFor(0).appendChild(row);
    }
    placeLegend(true);
    paintLegend(lastCross);
  }
  let legendLeftCached = 6;
  function legendLeft() {
    legendLeftCached = chart.priceScale("left").width() + 6;
    return legendLeftCached;
  }
  function placeLegend(force = false) {
    const tops = paneTops();
    const left = legendLeft();
    const key = `${tops.join(",")}|${left}`;
    if (!force && key === legendKey) return;
    legendKey = key;
    for (const g of Array.from(legendLayer.children)) {
      const pane = Number(g.dataset.pane);
      g.style.setProperty("left", `${pane === 0 ? left : chart.priceScale("left").width() + 6}px`);
      g.style.setProperty("top", `${(tops[pane] ?? 0) + (pane === 0 ? rowTop0() : 6)}px`);
      const need = coarseQ?.matches ? (pane === 0 ? rowTop0() : 6) + g.children.length * 44 : 40;
      g.classList.toggle("hide", tops[pane] === void 0 || (chart.panes()[pane]?.getHeight() ?? 0) < need);
    }
  }
  function paintLegend(p) {
    lastCross = p;
    for (const ind of inds) {
      for (const [key, el] of ind.values) {
        let v;
        if (p && p.time !== void 0) v = valueAtTime(ind.last[key], p.time);
        else {
          const arr = ind.last[key];
          for (let i = (arr?.length ?? 0) - 1; i >= 0 && i >= arr.length - 3; i--) if (typeof arr[i].value === "number") {
            v = arr[i].value;
            break;
          }
        }
        const t = v === void 0 ? "" : formatValue(v);
        if (el.textContent !== t) el.textContent = t;
      }
      const none = ind.empty;
      const first = ind.values.values().next().value;
      if (none && first && first.textContent !== S.noValues) {
        first.textContent = S.noValues;
        first.style.setProperty("color", "var(--muted)");
      }
    }
  }
  const onCross = (p) => paintLegend(p.time !== void 0 ? p : null);
  chart.subscribeCrosshairMove(onCross);
  let placeQueued = false;
  const watcher = {
    draw() {
      if (placeQueued) return;
      const tops = paneTops();
      if (`${tops.join(",")}|${legendLeftCached}` === legendKey) return;
      placeQueued = true;
      win.requestAnimationFrame(() => {
        placeQueued = false;
        if (!destroyed) placeLegend();
      });
    }
  };
  chart.attachPrimitive(watcher);
  let overlay = null;
  function showOverlay(kind, detail = "") {
    overlay?.remove();
    overlay = null;
    if (!kind) return;
    const name = symbol.symbol || S.symbol;
    const ov = h(doc, "div", "ov", { role: kind === "error" ? "alert" : "status" });
    if (kind === "loading") {
      const sk = h(doc, "div", "skel", { "aria-hidden": "true" });
      const hs = [38, 52, 44, 61, 57, 70, 64, 58, 73, 80, 69, 77, 86, 79, 72, 84, 91, 83];
      for (const v of hs) {
        const i = h(doc, "i");
        i.style.setProperty("height", `${v}%`);
        sk.append(i);
      }
      ov.append(sk, h(doc, "div", "sub", {}, [fill(S.loading, name)]));
      ov.style.setProperty("justify-content", "flex-end");
      ov.style.setProperty("padding-bottom", "28px");
    } else {
      ov.append(h(doc, "div", "msg", {}, [fill(kind === "empty" ? S.empty : S.error, name)]));
      if (detail) ov.append(h(doc, "div", "sub", {}, [detail.replace(/^Chartist Lite: /, "")]));
      ov.append(btn(doc, { text: S.retry, label: S.retry, cls: "pri", onClick: () => void loadData() }));
    }
    card.appendChild(ov);
    overlay = ov;
  }
  let liveHandle = null;
  let feedUnsub = null;
  let loadToken = 0;
  let demo = false;
  async function loadData(limitOverride) {
    const token = ++loadToken;
    feedUnsub?.();
    feedUnsub = null;
    if (liveOpt) {
      await startLive();
      return;
    }
    if (feed) {
      showOverlay("loading");
      try {
        const last = rows.length ? rows[rows.length - 1].time : Math.floor(Date.now() / 1e3);
        const limit = limitOverride ?? (rangeKey ? barsForSpan(rangeKey, interval, last) : 600);
        const got = await feed.getBars({ symbol: symbol.symbol, interval, limit });
        if (token !== loadToken || destroyed) return;
        setRows(toBars(got));
        if (feed.subscribeBars) {
          const unsub = feed.subscribeBars({ symbol: symbol.symbol, interval }, (bar) => {
            if (token === loadToken && !destroyed) {
              const b = toBar(bar);
              if (b) updateRow(b);
            }
          });
          feedUnsub = typeof unsub === "function" ? unsub : null;
          setStatus("live");
        }
        for (const c of compareSyms) void loadCompare(c);
      } catch (e) {
        if (token !== loadToken || destroyed) return;
        showOverlay("error", e instanceof Error ? e.message : String(e));
        emit("error", e);
      }
      return;
    }
    setRows(toBars(options.data ?? []));
  }
  function setStatus(s, provider) {
    const el = statusEl;
    if (!el) return;
    el.dataset.s = s;
    const word = demo ? S.demoData : { connecting: S.statusConnecting, live: S.statusLive, reconnecting: S.statusReconnecting, offline: S.statusOffline, error: S.statusError }[s] ?? s;
    const prov = provider ? ` \xB7 ${provider[0].toUpperCase()}${provider.slice(1)}` : "";
    el.lastChild.textContent = `${word}${demo ? "" : prov}`;
    el.classList.toggle("hide", !parts.status);
    emit("status", { status: s, provider, demo });
  }
  async function startLive() {
    liveHandle?.disconnect();
    liveHandle = null;
    demo = false;
    showOverlay("loading");
    setStatus("connecting");
    const mod = await getModule("live");
    if (destroyed) return;
    if (!mod || typeof mod.connectLive !== "function") {
      fallbackDemo();
      return;
    }
    const token = loadToken;
    const sink = {
      seriesType: () => "candlestick",
      setData(list2) {
        if (token === loadToken) setRows(toBars(list2), rows.length > 0);
      },
      update(row) {
        if (token === loadToken) {
          const b = toBar(row);
          if (b) updateRow(b);
        }
      },
      data: () => rows,
      applyOptions() {
      }
    };
    const volSink = {
      seriesType: () => "histogram",
      setData(list2) {
        if (token !== loadToken) return;
        const m = new Map(list2.map((v) => [v.time, v.value]));
        for (const b of rows) {
          const v = m.get(b.time);
          if (v !== void 0) b.volume = v;
        }
        syncVolume();
      },
      update(v) {
        if (token !== loadToken || !rows.length) return;
        const last = rows[rows.length - 1];
        if (last.time === v.time) {
          last.volume = v.value;
          volume?.update(v);
        }
      },
      data: () => []
    };
    let failedOnce = false;
    liveHandle = mod.connectLive(sink, {
      symbol: symbol.symbol,
      interval: toLiveInterval(interval),
      provider: liveOpt?.provider ?? "coinbase",
      volumeSeries: volSink,
      chart,
      history: 720,
      onStatus: (s, info) => {
        if (token !== loadToken) return;
        setStatus(s, info?.provider);
        if (s === "error" && !rows.length) {
          failedOnce = true;
          fallbackDemo();
        }
      },
      onError: (e) => {
        if (token === loadToken) emit("error", e);
      }
    });
    later(() => {
      if (token === loadToken && !rows.length && !failedOnce && !destroyed && (liveHandle?.status() === "error" || liveHandle?.status() === "connecting")) fallbackDemo();
    }, 12e3);
  }
  function fallbackDemo() {
    liveHandle?.disconnect();
    liveHandle = null;
    demo = true;
    setRows(demoBars(symbol.symbol, interval, 600));
    setStatus("offline");
  }
  async function loadCompare(c) {
    try {
      let got = [];
      if (feed) got = toBars(await feed.getBars({ symbol: c.symbol, interval, limit: Math.max(rows.length, 300) }));
      else got = demoBars(c.symbol, interval, Math.max(rows.length, 300), rows.length ? rows[rows.length - 1].time : void 0);
      if (destroyed || !compareSyms.includes(c)) return;
      c.rows = got;
      syncCompare();
    } catch (e) {
      emit("error", e);
    }
  }
  function addCompare(sym) {
    if (!sym || compareSyms.some((c2) => c2.symbol === sym) || sym === symbol.symbol) return;
    const acc = accents(isDark());
    const c = { symbol: sym, series: chart.addSeries(LineSeries, { color: acc[(compareSyms.length + 1) % acc.length], lineWidth: 2, priceLineVisible: false, title: "" }, 0), rows: [] };
    compareSyms.push(c);
    settings.scaleMode = "percent";
    applySettings();
    void loadCompare(c);
    renderLegend();
    emit("indicators", api.indicators());
  }
  function removeCompare(sym) {
    const c = compareSyms.find((x) => x.symbol === sym);
    if (!c) return;
    if (c.series) chart.removeSeries(c.series);
    compareSyms = compareSyms.filter((x) => x !== c);
    if (!compareSyms.length && settings.scaleMode === "percent") {
      settings.scaleMode = "linear";
      applySettings();
    }
    renderLegend();
    emit("indicators", api.indicators());
  }
  function applySettings() {
    chart.applyOptions({
      grid: { horzLines: settings.grid, vertLines: settings.vertGrid },
      crosshair: { mode: settings.crosshair }
    });
    chart.priceScale("right", 0).applyOptions({ mode: settings.scaleMode, autoScale: settings.autoScale });
    syncVolume();
    chart.paint();
    syncScaleKeys();
    void syncExtras();
    schedulePersist();
  }
  let extraHandles = {};
  async function syncExtras() {
    const needs = settings.tooltip !== "off" || settings.watermark || settings.sessionBreaks;
    const x = needs ? await getModule("extras") : modules.extras ?? null;
    if (destroyed) return;
    const drop = (k) => {
      const hd = extraHandles[k];
      if (hd) {
        try {
          (hd.remove ?? hd.destroy)?.call(hd);
        } catch {
        }
      }
      extraHandles[k] = null;
    };
    drop("tooltip");
    drop("watermark");
    drop("breaks");
    if (!x) {
      if (needs && hasExtras()) extrasUnavailable(S.extrasUnavailable);
      return;
    }
    try {
      if (settings.tooltip !== "off" && typeof x.createTooltip === "function") extraHandles.tooltip = x.createTooltip(chart, { mode: settings.tooltip });
      if (settings.watermark && typeof x.createWatermark === "function") extraHandles.watermark = x.createWatermark(chart, { text: options.watermark ?? symbol.symbol, lines: options.watermark ? [] : [[symbol.description, interval].filter(Boolean).join(" \xB7 ")] });
      if (settings.sessionBreaks && intervalSeconds(interval) < 86400 && typeof x.createSessionBreaks === "function") extraHandles.breaks = x.createSessionBreaks(chart, { lineStyle: "dotted" });
    } catch (e) {
      emit("error", e);
    }
  }
  let alertsHandle = null;
  let alertsLoading = null;
  let alertStore = {};
  let alertsImporting = 0;
  let alertsFiring = false;
  const hasExtras = () => !!(modules.extras || options.load?.extras);
  const curAlerts = () => alertStore[symbol.symbol] ?? [];
  const copyAlert = (a) => ({ ...a });
  const alertRoom = () => {
    let others = 0;
    for (const [k, l] of Object.entries(alertStore)) if (k !== symbol.symbol) others += l.length;
    return Math.max(0, Math.min(ALERT_LIMITS.perSymbol, ALERT_LIMITS.total - others));
  };
  function alertsWorkspace() {
    const bySymbol = {};
    for (const [k, l] of Object.entries(alertStore)) if (l.length) bySymbol[k] = l.map(copyAlert);
    return Object.keys(bySymbol).length ? { version: 1, bySymbol } : null;
  }
  function storeAlerts(list2, history) {
    const before = history && !applyingHistory ? snapshot() : null;
    const next = list2.map(normalizeAlert).filter((a) => !!a).slice(0, alertRoom());
    const rest = { ...alertStore };
    delete rest[symbol.symbol];
    alertStore = next.length ? { ...rest, [symbol.symbol]: next } : rest;
    if (before) pushHistory({ kind: "ws", before, after: snapshot() });
    alertsHandle?.applyOptions({ maxAlerts: alertRoom() });
    emitChange();
  }
  function importAlerts() {
    const h2 = alertsHandle;
    if (!h2) return;
    alertsImporting++;
    try {
      h2.applyOptions({ maxAlerts: alertRoom() });
      h2.importJSON({ format: "chartist-lite-alerts", version: 1, alerts: curAlerts() });
    } catch {
    } finally {
      alertsImporting--;
    }
  }
  function alertsUnavailable() {
    extrasUnavailable(S.alertsUnavailable);
  }
  function extrasUnavailable(text) {
    const code = loadErrors.extras?.code;
    showTip(code === "extras-url" ? S.extrasNoUrl : code === "extras-off" ? S.extrasOff : text);
    later(() => showTip(null), 5e3);
  }
  function ensureAlerts() {
    if (alertsHandle) return Promise.resolve(alertsHandle);
    if (alertsLoading) return alertsLoading;
    const p = (async () => {
      const x = await getModule("extras");
      if (destroyed || !main) return null;
      if (!x || typeof x.createPriceAlerts !== "function") {
        alertsUnavailable();
        return null;
      }
      if (alertsHandle) return alertsHandle;
      alertsHandle = x.createPriceAlerts(chart, main, {
        addButton: true,
        watch: false,
        lastPrice: () => rows.length ? rows[rows.length - 1].close : null,
        maxAlerts: alertRoom(),
        onTrigger: (t) => {
          live.textContent = `${S.alerts}: ${formatValue(t.price)}`;
          showTip(`${S.alerts} ${formatValue(t.price)}`);
          later(() => showTip(null), 4e3);
          emit("status", { alert: t });
          emit("alert", { id: t.id, symbol: symbol.symbol, price: t.price, direction: t.direction, value: t.value, ...typeof t.time === "number" ? { time: t.time } : {} });
        },
        onChange: (list2) => {
          if (!alertsImporting) storeAlerts(list2, !alertsFiring);
        }
      });
      importAlerts();
      return alertsHandle;
    })();
    alertsLoading = p;
    void p.finally(() => {
      if (alertsLoading === p) alertsLoading = null;
    });
    return p;
  }
  function syncAlertsToSymbol() {
    if (alertsHandle) importAlerts();
    else if (curAlerts().length && hasExtras()) void ensureAlerts();
  }
  function checkAlerts() {
    const h2 = alertsHandle;
    const last = rows[rows.length - 1];
    if (!h2 || !last) return;
    alertsFiring = true;
    try {
      h2.check(last.close, last.time);
    } finally {
      alertsFiring = false;
    }
  }
  async function addAlert() {
    const last = rows[rows.length - 1];
    if (!last) return;
    try {
      await api.addAlert(last.close);
    } catch (e) {
      if (e instanceof RangeError) {
        showTip(e.message.replace(/^Chartist Lite: /, ""));
        later(() => showTip(null), 4e3);
      }
    }
  }
  function rehomeAlerts() {
    if (!alertsHandle) return;
    alertsHandle.destroy();
    alertsHandle = null;
    void ensureAlerts();
  }
  let replayHandle = null;
  function toolList(mod) {
    const want = drawOpt?.tools ?? "all";
    if (Array.isArray(want)) return want.length ? want : void 0;
    return want === "basic" ? mod.BASIC_TOOLS : mod.ALL_TOOLS;
  }
  function syncDrawChrome(fadeIn, open = drawingsOn && !!tools) {
    w.classList.toggle("rail", open && !toolsPhone);
    w.classList.toggle("tray", open && toolsPhone);
    for (const el of [lbar, tbar]) {
      el.classList.remove("out");
      el.classList.toggle("in", fadeIn);
    }
  }
  function hasDrawingsToShow() {
    if (!drawingsJSON || drawingsHidden) return false;
    try {
      const d = JSON.parse(drawingsJSON).drawings;
      return Array.isArray(d) && d.length > 0;
    } catch {
      return false;
    }
  }
  async function ensureTools(fadeIn = false) {
    if (tools || !main) return;
    if (toolsLoading) return toolsLoading;
    toolsLoading = (async () => {
      const mod = await getModule("drawings");
      if (destroyed || !main || tools || !drawingsOn && !hasDrawingsToShow()) return;
      if (!mod || typeof mod.createDrawingTools !== "function") {
        drawingsUnavailable();
        return;
      }
      toolsPhone = trayMode();
      if (drawingsOn) syncDrawChrome(fadeIn, true);
      const list2 = toolList(mod);
      let t;
      try {
        t = mod.createDrawingTools(chart, main, {
          toolbar: { container: toolsPhone ? tbar : lbar, variant: toolsPhone ? "bar" : "rail", styleContainer: styleSlot },
          ...list2 ? { tools: list2 } : {},
          magnet: true,
          shortcuts: drawingsOn
        });
      } catch (e) {
        syncDrawChrome(false, false);
        throw e;
      }
      tools = t;
      if (!drawingsOn) t.setToolbarVisible?.(false);
      if (drawingsHidden) t.setHidden(true);
      if (drawingsJSON) {
        try {
          t.importJSON(drawingsJSON);
        } catch {
        }
      }
      let sameTurn = false;
      const onChange = () => {
        drawingsJSON = tools?.exportJSON() ?? null;
        schedulePersist();
        if (applyingHistory || sameTurn) return;
        sameTurn = true;
        queueMicrotask(() => {
          sameTurn = false;
        });
        pushHistory({ kind: "draw" });
      };
      for (const e of ["created", "changed", "removed"]) t.on(e, onChange);
      t.on("hidden", () => {
        drawingsHidden = t.hidden();
        schedulePersist();
      });
      t.on("selected", (d) => {
        const on = !!d;
        if (on !== drawSel) {
          drawSel = on;
          relayout();
        }
      });
      syncTop();
      relayout();
    })();
    try {
      await toolsLoading;
    } finally {
      toolsLoading = null;
    }
  }
  function dropTools() {
    if (!tools) return;
    drawingsJSON = tools.exportJSON();
    tools.destroy();
    tools = null;
    drawSel = false;
    undoStack = undoStack.filter((e) => e.kind !== "draw");
    redoStack = redoStack.filter((e) => e.kind !== "draw");
    syncHistoryButtons();
  }
  function drawingsUnavailable() {
    showTip(S.drawingsUnavailable);
    later(() => showTip(null), 4e3);
    if (drawingsOn) {
      drawingsOn = false;
      syncDrawChrome(false, false);
      syncTop();
      relayout();
    }
  }
  let closeTimer = null;
  async function setDrawings(on) {
    drawingsOn = on;
    if (closeTimer) {
      clearTimeout(closeTimer);
      timers.delete(closeTimer);
      closeTimer = null;
    }
    syncTop();
    schedulePersist();
    relayout();
    if (on) {
      if (tools && trayMode() !== toolsPhone && !toolsLoading) dropTools();
      if (tools) {
        tools.setShortcuts?.(true);
        tools.setToolbarVisible?.(true);
        syncDrawChrome(true);
        relayout();
      } else await ensureTools(true);
      return;
    }
    if (!tools) {
      syncDrawChrome(false);
      return;
    }
    tools.setTool(null);
    tools.setShortcuts?.(false);
    for (const el of [lbar, tbar]) {
      el.classList.remove("in");
      el.classList.add("out");
    }
    closeTimer = later(() => {
      closeTimer = null;
      if (drawingsOn) return;
      tools?.setToolbarVisible?.(false);
      syncDrawChrome(false);
      relayout();
    }, 120);
  }
  let undoStack = [];
  let redoStack = [];
  let applyingHistory = false;
  function pushHistory(e) {
    undoStack.push(e);
    if (undoStack.length > 100) undoStack.shift();
    redoStack = [];
    syncHistoryButtons();
  }
  function record(fn) {
    if (applyingHistory) {
      fn();
      return;
    }
    const before = snapshot();
    fn();
    pushHistory({ kind: "ws", before, after: snapshot() });
    schedulePersist();
  }
  async function undo() {
    const e = undoStack.pop();
    if (!e) return;
    applyingHistory = true;
    try {
      if (e.kind === "draw") tools?.undo();
      else await applyWorkspace(e.before, false);
    } finally {
      applyingHistory = false;
    }
    redoStack.push(e);
    syncHistoryButtons();
  }
  async function redo() {
    const e = redoStack.pop();
    if (!e) return;
    applyingHistory = true;
    try {
      if (e.kind === "draw") tools?.redo();
      else await applyWorkspace(e.after, false);
    } finally {
      applyingHistory = false;
    }
    undoStack.push(e);
    syncHistoryButtons();
  }
  function snapshot() {
    return {
      format: WORKSPACE_FORMAT,
      version: WORKSPACE_VERSION,
      symbol: { ...symbol },
      interval,
      chartType,
      theme,
      timeZone: tz,
      indicators: inds.map(indState),
      compare: compareSyms.map((c) => c.symbol),
      settings: { ...settings },
      drawings: tools ? tools.exportJSON() : drawingsJSON,
      drawingsOpen: drawingsOn,
      drawingsHidden: tools ? tools.hidden() : drawingsHidden,
      .../* @__PURE__ */ ((al) => al ? { alerts: al } : {})(alertsWorkspace())
    };
  }
  async function applyWorkspace(ws, reload) {
    const symbolChanged = ws.symbol.symbol !== symbol.symbol;
    const intervalChanged = ws.interval !== interval;
    symbol = { ...ws.symbol };
    interval = ws.interval;
    chartType = chartTypes().some((c) => c.id === ws.chartType) ? ws.chartType : chartType;
    theme = ws.theme;
    tz = ws.timeZone === "local" || isValidTimeZone(ws.timeZone) ? ws.timeZone : tz;
    settings = { ...ws.settings };
    chart.applyOptions({ theme, timeScale: { timeZone: tz } });
    applyTheme();
    for (const ind of inds) teardownIndicator(ind);
    inds.length = 0;
    for (const st of ws.indicators) {
      const spec = catalog.find((s) => s.id === st.id);
      if (spec) addIndicatorRaw(spec, st);
    }
    for (const c of [...compareSyms]) {
      if (c.series) chart.removeSeries(c.series);
    }
    compareSyms = [];
    if (ws.drawings !== (tools ? tools.exportJSON() : drawingsJSON)) {
      drawingsJSON = ws.drawings;
      const t = tools;
      if (t && ws.drawings) {
        try {
          t.importJSON(ws.drawings);
        } catch {
        }
      }
    }
    const prevAlerts = alertStore;
    alertStore = {};
    for (const [k, l] of Object.entries(ws.alerts?.bySymbol ?? {})) {
      alertStore[k] = l.map((a) => {
        const cur = reload ? null : prevAlerts[k]?.find((x) => x.id === a.id && x.price === a.price);
        return cur && cur.triggered && !a.triggered ? copyAlert(cur) : copyAlert(a);
      });
    }
    syncAlertsToSymbol();
    if (reload && typeof ws.drawingsHidden === "boolean") {
      drawingsHidden = ws.drawingsHidden;
      if (tools && tools.hidden() !== drawingsHidden) tools.setHidden(drawingsHidden);
    }
    if ((symbolChanged || intervalChanged) && (feed || reload && liveOpt)) await loadData();
    else buildMain();
    rebuildIndicators();
    if (reload && typeof ws.drawingsOpen === "boolean" && ws.drawingsOpen !== drawingsOn && (modules.drawings || options.load?.drawings)) void setDrawings(ws.drawingsOpen);
    else if (reload && !tools && hasDrawingsToShow() && (modules.drawings || options.load?.drawings)) void ensureTools();
    for (const s of ws.compare) addCompare(s);
    applySettings();
    syncTop();
    syncBottom();
  }
  let persistTimer = null;
  const storage = () => {
    if (!options.persist) return null;
    if (options.persist.storage) return options.persist.storage;
    try {
      return win.localStorage;
    } catch {
      return null;
    }
  };
  function schedulePersist() {
    if (!options.persist || destroyed) return;
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      persistTimer = null;
      try {
        storage()?.setItem(STORE_PREFIX + options.persist.key, JSON.stringify(snapshot()));
      } catch {
      }
    }, 300);
  }
  let emitQueued = false;
  function emitChange() {
    schedulePersist();
    if (emitQueued) return;
    emitQueued = true;
    queueMicrotask(() => {
      emitQueued = false;
      for (const f of handlers.get("change") ?? []) {
        try {
          f(void 0);
        } catch {
        }
      }
    });
  }
  const items = /* @__PURE__ */ new Map();
  const symBtn = h(doc, "button", `b sym${canSearch() ? "" : " plain"}`, { type: "button", "aria-label": S.searchSymbol, title: canSearch() ? S.searchSymbol : "" });
  const symName = h(doc, "span", "n");
  const symDesc = h(doc, "span", "d");
  symBtn.append(symName, symDesc);
  symBtn.addEventListener("click", () => {
    if (canSearch()) openSymbolSearch(symBtn, "");
  });
  if (!canSearch()) {
    symBtn.setAttribute("tabindex", "-1");
    symBtn.removeAttribute("aria-label");
  }
  const statusEl = h(doc, "span", "st hide", { role: "status" }, [h(doc, "span", "dot"), h(doc, "span", "", {}, [""])]);
  const ivGroup = h(doc, "div", "grp", { role: "radiogroup", "aria-label": S.interval });
  const ivMore = btn(doc, { icon: "chevron", label: S.moreIntervals, iconPx: 16, attrs: { "aria-haspopup": "menu", "aria-expanded": "false" }, onClick: (ev) => openIntervalMenu(ev.currentTarget) });
  const ivCur = h(doc, "span", "hide", {}, [""]);
  ivCur.style.setProperty("font-weight", "600");
  ivMore.prepend(ivCur);
  const typeBtn = btn(doc, { icon: chartTypeIcon(chartType), label: S.chartType, attrs: { "aria-haspopup": "menu", "aria-expanded": "false" }, onClick: (ev) => openChartTypeMenu(ev.currentTarget) });
  const indBtn = btn(doc, { icon: "indicators", text: S.indicators, label: `${S.indicators} (Alt+I)`, attrs: { "aria-haspopup": "dialog" }, onClick: (ev) => openIndicators(ev.currentTarget) });
  const cmpBtn = btn(doc, { icon: "compare", label: S.compare, attrs: { "aria-haspopup": "dialog" }, onClick: (ev) => openSymbolSearch(ev.currentTarget, "", true) });
  const alertBtn = btn(doc, { icon: "bell", label: S.alerts, onClick: () => void addAlert() });
  const drawBtn = btn(doc, { icon: "pencil", label: S.draw, attrs: { "aria-pressed": "false" }, onClick: () => void setDrawings(!drawingsOn) });
  const undoBtn = btn(doc, { icon: "undo", label: `${S.undo} (Ctrl+Z)`, onClick: () => void undo() });
  const redoBtn = btn(doc, { icon: "redo", label: `${S.redo} (Ctrl+Shift+Z)`, onClick: () => void redo() });
  const shotBtn = btn(doc, { icon: "camera", label: `${S.screenshot} (Alt+S)`, onClick: () => void api.screenshot(true) });
  const fullBtn = btn(doc, { icon: "expand", label: S.fullscreen, onClick: () => toggleFullscreen() });
  const themeBtn = btn(doc, { icon: "moon", label: S.themeDark, onClick: () => api.setTheme(isDark() ? "light" : "dark") });
  const setBtn = btn(doc, { icon: "sliders", label: S.settings, attrs: { "aria-haspopup": "dialog" }, onClick: (ev) => openSettings(ev.currentTarget) });
  const moreBtn = btn(doc, { icon: "more", label: S.more, attrs: { "aria-haspopup": "menu", "aria-expanded": "false" }, onClick: (ev) => openMoreMenu(ev.currentTarget, "top") });
  const ivKeys = [];
  function canSearch() {
    return parts.symbol && (!!feed?.searchSymbols || !!liveOpt);
  }
  function canCompare() {
    return parts.compare && (!!feed?.getBars && !!feed?.searchSymbols || !!liveOpt && false);
  }
  function buildIntervalKeys() {
    ivGroup.textContent = "";
    ivKeys.length = 0;
    const shown = intervals.slice(0, 6);
    if (!shown.includes(interval)) shown[shown.length - 1] = interval;
    for (const iv of sortIntervals(shown)) {
      const k = h(doc, "button", "b k", { type: "button", role: "radio", "aria-checked": String(iv === interval), "aria-label": intervalWords(iv, S), title: intervalWords(iv, S) }, [iv]);
      k.dataset.iv = iv;
      k.addEventListener("click", () => void api.setInterval(iv));
      k.tabIndex = iv === interval ? 0 : -1;
      ivKeys.push(k);
      ivGroup.appendChild(k);
    }
  }
  ivGroup.addEventListener("keydown", (ev) => {
    const i = ivKeys.indexOf(shadow.activeElement);
    if (i < 0) return;
    let n = -1;
    if (ev.key === "ArrowRight") n = (i + 1) % ivKeys.length;
    else if (ev.key === "ArrowLeft") n = (i - 1 + ivKeys.length) % ivKeys.length;
    if (n >= 0) {
      ev.preventDefault();
      ivKeys[n].focus();
    }
  });
  const sep = () => h(doc, "span", "sep", { "aria-hidden": "true" });
  const styleSlot = h(doc, "span", "sp");
  const topDef = [
    { id: "symbol", el: symBtn, pri: KEEP },
    { id: "status", el: statusEl, pri: 50 },
    { id: "sepA", el: sep(), pri: 45 },
    { id: "intervals", el: ivGroup, pri: 90 },
    { id: "ivMore", el: ivMore, pri: KEEP, label: S.interval, icon: "chevron", run: (o) => openIntervalMenu(o) },
    { id: "sepB", el: sep(), pri: 44 },
    { id: "chartType", el: typeBtn, pri: 85, label: S.chartType, icon: "candles", run: (o) => openChartTypeMenu(o) },
    { id: "indicators", el: indBtn, pri: 88, label: S.indicators, icon: "indicators", run: (o) => openIndicators(o) },
    { id: "compare", el: cmpBtn, pri: 20, label: S.compare, icon: "compare", run: (o) => openSymbolSearch(o, "", true) },
    { id: "alerts", el: alertBtn, pri: 32, label: S.alerts, icon: "bell", run: () => void addAlert() },
    { id: "draw", el: drawBtn, pri: 60, label: S.draw, icon: "pencil", run: () => void setDrawings(!drawingsOn), on: () => drawingsOn },
    { id: "spacer", el: styleSlot, pri: KEEP },
    { id: "undo", el: undoBtn, pri: 30, label: S.undo, icon: "undo", run: () => void undo() },
    { id: "redo", el: redoBtn, pri: 29, label: S.redo, icon: "redo", run: () => void redo() },
    { id: "screenshot", el: shotBtn, pri: 40, label: S.screenshot, icon: "camera", run: () => void api.screenshot(true) },
    { id: "fullscreen", el: fullBtn, pri: 42, label: S.fullscreen, icon: "expand", run: () => toggleFullscreen() },
    { id: "theme", el: themeBtn, pri: 35, label: S.themeDark, icon: "moon", run: () => api.setTheme(isDark() ? "light" : "dark") },
    { id: "settings", el: setBtn, pri: 70, label: S.settings, icon: "sliders", run: (o) => openSettings(o) },
    { id: "more", el: moreBtn, pri: KEEP }
  ];
  const partOf = { symbol: "symbol", status: "status", intervals: "intervals", ivMore: "intervals", chartType: "chartType", indicators: "indicators", compare: "compare", alerts: "alerts", draw: "draw", undo: "undo", redo: "undo", screenshot: "screenshot", fullscreen: "fullscreen", theme: "theme", settings: "settings" };
  for (const d of topDef) {
    items.set(d.id, d.el);
    top.appendChild(d.el);
  }
  function enabledTop(id) {
    const p = partOf[id];
    if (p && !parts[p]) return false;
    if (id === "compare") return canCompare();
    if ((id === "intervals" || id === "ivMore") && !feed && !liveOpt && !options.intervals) return false;
    if (id === "draw") return !!(modules.drawings || options.load?.drawings);
    if (id === "alerts") return hasExtras();
    if (id === "status") return !!(liveOpt || feed?.subscribeBars) && parts.status;
    return true;
  }
  const rangeGroup = h(doc, "div", "grp rg", { role: "radiogroup", "aria-label": S.ranges });
  const rangeKeys = [];
  for (const k of RANGE_KEYS) {
    const b = h(doc, "button", "b k", { type: "button", role: "radio", "aria-checked": "false", title: k }, [k]);
    b.addEventListener("click", () => void api.setRange(k));
    b.tabIndex = rangeKeys.length === 0 ? 0 : -1;
    rangeKeys.push(b);
    rangeGroup.appendChild(b);
  }
  rangeGroup.addEventListener("keydown", (ev) => {
    const i = rangeKeys.indexOf(shadow.activeElement);
    if (i < 0) return;
    let n = -1;
    if (ev.key === "ArrowRight") n = (i + 1) % rangeKeys.length;
    else if (ev.key === "ArrowLeft") n = (i - 1 + rangeKeys.length) % rangeKeys.length;
    if (n >= 0) {
      ev.preventDefault();
      rangeKeys.forEach((b, j) => {
        b.tabIndex = j === n ? 0 : -1;
      });
      rangeKeys[n].focus();
    }
  });
  const rangeFade = () => {
    rangeGroup.classList.toggle("more", rangeGroup.scrollLeft + rangeGroup.clientWidth < rangeGroup.scrollWidth - 1);
  };
  rangeGroup.addEventListener("scroll", rangeFade, { passive: true });
  const gotoBtn = btn(doc, { icon: "calendar", text: S.goTo, label: S.goToDate, attrs: { "aria-haspopup": "dialog" }, onClick: (ev) => openGoTo(ev.currentTarget) });
  const clockBtn = btn(doc, { icon: "globe", text: "", label: S.timeZone, cls: "clk", iconPx: 16, attrs: { "aria-haspopup": "menu" }, onClick: (ev) => openZoneMenu(ev.currentTarget) });
  const scaleGroup = h(doc, "div", "grp", { role: "group", "aria-label": S.scaleMode });
  const pctBtn = h(doc, "button", "b k", { type: "button", "aria-pressed": "false", "aria-label": S.scalePercentLong, title: S.scalePercentLong }, [S.scalePercent]);
  const logBtn = h(doc, "button", "b k", { type: "button", "aria-pressed": "false", "aria-label": S.scaleLogLong, title: S.scaleLogLong }, [S.scaleLog]);
  const autoBtn = h(doc, "button", "b k", { type: "button", "aria-pressed": "true", "aria-label": S.scaleAutoLong, title: S.scaleAutoLong }, [S.scaleAuto]);
  pctBtn.addEventListener("click", () => {
    record(() => {
      settings.scaleMode = settings.scaleMode === "percent" ? "linear" : "percent";
    });
    applySettings();
  });
  logBtn.addEventListener("click", () => {
    record(() => {
      settings.scaleMode = settings.scaleMode === "log" ? "linear" : "log";
    });
    applySettings();
  });
  autoBtn.addEventListener("click", () => {
    record(() => {
      settings.autoScale = !settings.autoScale;
    });
    applySettings();
  });
  scaleGroup.append(pctBtn, logBtn, autoBtn);
  const botMore = btn(doc, { icon: "more", label: S.more, attrs: { "aria-haspopup": "menu" }, onClick: (ev) => openMoreMenu(ev.currentTarget, "bottom") });
  const botDef = [
    { id: "ranges", el: rangeGroup, pri: 80, label: S.ranges, icon: "calendar", run: (o) => openRangeMenu(o) },
    { id: "goto", el: gotoBtn, pri: 60, label: S.goToDate, icon: "calendar", run: (o) => openGoTo(o) },
    { id: "bspacer", el: h(doc, "span", "sp"), pri: KEEP },
    { id: "clock", el: clockBtn, pri: 40, label: S.timeZone, icon: "globe", run: (o) => openZoneMenu(o) },
    { id: "bsep", el: sep(), pri: 39 },
    { id: "scale", el: scaleGroup, pri: 50, label: S.scaleMode, icon: "sliders", run: (o) => openScaleMenu(o) },
    { id: "bmore", el: botMore, pri: KEEP }
  ];
  const botPart = { ranges: "ranges", goto: "goto", clock: "clock", bsep: "clock", scale: "scale" };
  for (const d of botDef) {
    items.set(d.id, d.el);
    bottom.appendChild(d.el);
  }
  const latestBtn = btn(doc, { icon: "latest", text: "", label: S.latest, cls: "latest hide", iconPx: 16, onClick: () => {
    chart.timeScale().scrollToRealTime();
    latestBtn.classList.add("hide");
    chart.element().focus();
  } });
  card.appendChild(latestBtn);
  const onRT = (rt) => {
    latestBtn.classList.toggle("hide", rt);
    if (!rt) {
      const right = chart.priceScale("right").width() + 10;
      const panesH = chart.panes().reduce((a, p) => a + p.getHeight() + 1, -1);
      latestBtn.style.setProperty("right", `${right}px`);
      latestBtn.style.setProperty("bottom", `${Math.max(8, plot.clientHeight - panesH + 10)}px`);
    }
  };
  chart.timeScale().subscribeRealTimeChange(onRT);
  let programmatic = 0;
  const onRange = () => {
    if (programmatic > Date.now()) return;
    if (rangeKey) {
      rangeKey = null;
      syncBottom();
    }
  };
  chart.timeScale().subscribeVisibleLogicalRangeChange(onRange);
  const overflowTop = [];
  const overflowBot = [];
  function syncTop() {
    symName.textContent = symbol.symbol || S.symbol;
    symDesc.textContent = symbol.description ?? "";
    symDesc.classList.toggle("hide", !symbol.description);
    if (canSearch()) symBtn.append(...symBtn.querySelector("svg") ? [] : [svgIcon(doc, "search", 16)]);
    ivCur.textContent = interval;
    for (const k of ivKeys) {
      const on = k.dataset.iv === interval;
      k.setAttribute("aria-checked", String(on));
      k.tabIndex = on ? 0 : -1;
    }
    if (!ivKeys.some((k) => k.dataset.iv === interval)) buildIntervalKeys();
    typeBtn.replaceChildren(svgIcon(doc, chartTypeIcon(chartType), 20));
    const ct = chartTypes().find((c) => c.id === chartType);
    typeBtn.title = `${S.chartType}: ${ct?.name ?? chartType}`;
    typeBtn.setAttribute("aria-label", typeBtn.title);
    drawBtn.setAttribute("aria-pressed", String(drawingsOn));
    const dark = isDark();
    themeBtn.replaceChildren(svgIcon(doc, dark ? "sun" : "moon", 20));
    themeBtn.title = dark ? S.themeLight : S.themeDark;
    themeBtn.setAttribute("aria-label", themeBtn.title);
    const fs = isFullscreen();
    fullBtn.replaceChildren(svgIcon(doc, fs ? "shrink" : "expand", 20));
    fullBtn.title = fs ? S.exitFullscreen : S.fullscreen;
    fullBtn.setAttribute("aria-label", fullBtn.title);
    syncHistoryButtons();
  }
  function syncHistoryButtons() {
    undoBtn.disabled = undoStack.length === 0;
    redoBtn.disabled = redoStack.length === 0;
  }
  function syncScaleKeys() {
    pctBtn.setAttribute("aria-pressed", String(settings.scaleMode === "percent"));
    logBtn.setAttribute("aria-pressed", String(settings.scaleMode === "log"));
    autoBtn.setAttribute("aria-pressed", String(settings.autoScale));
  }
  function syncBottom() {
    rangeKeys.forEach((b) => b.setAttribute("aria-checked", String(b.textContent === rangeKey)));
    syncScaleKeys();
    tickClock(true);
  }
  let measured = /* @__PURE__ */ new Map();
  const styleRoom = () => 3 * ((coarseQ?.matches ? 44 : 28) + 2) + 10 + 12;
  function relayout() {
    if (destroyed) return;
    const width = w.clientWidth;
    if (!(width > 0)) return;
    const narrow = sheets2();
    symBtn.style.removeProperty("max-width");
    let symCap = 0;
    if (tools && drawingsOn && !toolsLoading && trayMode() !== toolsPhone) {
      dropTools();
      void ensureTools();
      return;
    }
    for (const [defs, partMap, bar, more, overflow] of [[topDef, partOf, top, moreBtn, overflowTop], [botDef, botPart, bottom, botMore, overflowBot]]) {
      for (const d of defs) {
        const p = partMap[d.id];
        const enabled = bar === top ? enabledTop(d.id) : !(p && !parts[p]);
        d.el.classList.toggle("hide", !enabled);
        d.el._en = enabled;
      }
      for (const d of defs) if (d.el._en && d.id !== "spacer" && d.id !== "bspacer") d.el.classList.remove("hide");
      more.classList.remove("hide");
      bar.classList.add("ms");
      measured = /* @__PURE__ */ new Map();
      const list2 = [];
      for (const d of defs) {
        if (!d.el._en || d.el === more) continue;
        let wd = d.id === "bspacer" ? 8 : d.id === "spacer" ? tools && drawSel ? styleRoom() : 8 : d.el.offsetWidth + 2 + (d.el.classList.contains("sep") ? 12 : 0);
        if (d.id === "symbol") {
          const cap = tools && drawSel && narrow ? 96 : Math.max(120, Math.round(width * 0.42));
          if (wd > cap) {
            wd = cap;
            symCap = cap - 2;
          }
        }
        if (d.id === "ranges" && narrow) wd = Math.min(wd, 5 * (coarseQ?.matches ? 46 : 32), Math.max(2 * 46, bar.clientWidth - 16 - more.offsetWidth - 14));
        measured.set(d.id, wd);
        list2.push({ id: d.id, width: wd, priority: d.id === "draw" && drawingsOn ? 89 : d.id === "ivMore" && tools && drawSel && narrow ? 86 : d.pri });
      }
      bar.classList.remove("ms");
      const avail = bar.clientWidth - 16;
      const res = collapseBar(list2, avail, more.offsetWidth + 2);
      overflow.length = 0;
      for (const id of res.overflow) overflow.push(id);
      for (const d of defs) {
        if (d.el === more) continue;
        const en = d.el._en;
        d.el.classList.toggle("hide", !en || res.overflow.includes(d.id));
      }
      more.classList.toggle("hide", !res.overflow.some((id) => defs.find((d) => d.id === id)?.run) && !(bar === top && hasExtras()));
    }
    if (symCap) symBtn.style.setProperty("max-width", `${symCap}px`);
    symBtn.classList.toggle("tight", symCap > 0 && symCap < 110);
    const ivHidden = overflowTop.includes("intervals");
    ivCur.textContent = interval;
    ivCur.classList.toggle("hide", !ivHidden);
    ivMore.classList.toggle("i", !ivHidden);
    rangeFade();
    placeLegend(true);
  }
  const RO = win.ResizeObserver;
  let roQueued = false;
  if (RO) {
    const ro = new RO(() => {
      if (roQueued) return;
      roQueued = true;
      win.requestAnimationFrame(() => {
        roQueued = false;
        relayout();
      });
    });
    ro.observe(w);
    cleanups.push(() => ro.disconnect());
  }
  let clockId = null;
  let clockText = "";
  function tickClock(force = false) {
    const now = Date.now();
    const zone = zoneName();
    const off = zoneOffsetMs(zone, now);
    const t = new Date(now + off);
    const p2 = (n) => String(n).padStart(2, "0");
    const text = `${p2(t.getUTCHours())}:${p2(t.getUTCMinutes())}:${p2(t.getUTCSeconds())} ${offsetLabel(off)}`;
    if (!force && text === clockText) return;
    clockText = text;
    const span = clockBtn.querySelector(".t");
    if (span) span.textContent = text;
    clockBtn.title = `${S.timeZone}: ${tz === "local" ? `${S.localZone} (${zone})` : zone}`;
    clockBtn.setAttribute("aria-label", clockBtn.title);
  }
  if (parts.clock) {
    clockId = setInterval(() => tickClock(), 1e3);
    cleanups.push(() => {
      if (clockId) clearInterval(clockId);
    });
  }
  const sheets2 = () => useSheets(w.clientWidth, !!coarseQ?.matches);
  const trayMode = () => sheets2() && w.clientHeight >= 420;
  function menuItem(label, opts) {
    const it = h(doc, "div", "mi", { role: opts.radio ? "menuitemradio" : "menuitem", tabindex: "-1", "aria-checked": opts.radio ? String(!!opts.checked) : void 0, "aria-disabled": opts.disabled ? "true" : void 0 });
    if (opts.icon) it.append(svgIcon(doc, opts.icon, 20));
    it.append(h(doc, "span", "t", {}, [label]));
    if (opts.hint) it.append(h(doc, "span", "x", {}, [opts.hint]));
    if (!opts.disabled) it.addEventListener("click", () => opts.onPick());
    return it;
  }
  function openMenu(opener, label, fillMenu, align = "start", prefer = "below") {
    layers.closeAll(false);
    const m = h(doc, "div", "menu", { role: "menu", "aria-label": label });
    let close = () => {
    };
    fillMenu(m, () => close(true));
    const sheet2 = sheets2();
    opener.setAttribute("aria-expanded", "true");
    if (!sheet2) {
      m.style.setProperty("visibility", "hidden");
      w.appendChild(m);
      placePopover(m, opener.getBoundingClientRect(), w.getBoundingClientRect(), prefer, align);
      m.style.removeProperty("visibility");
    }
    close = layers.push(m, { kind: "menu", opener, sheet: sheet2, onClose: () => opener.setAttribute("aria-expanded", "false") });
  }
  function openIntervalMenu(opener) {
    openMenu(opener, S.interval, (m, close) => {
      const list2 = sortIntervals(liveOpt ? LIVE_INTERVALS : feed?.intervals?.length ? feed.intervals : Array.from(/* @__PURE__ */ new Set([...intervals, ...feed ? [] : []])));
      let lastUnit = "";
      for (const iv of list2) {
        const u = iv.slice(-1);
        if (lastUnit && u !== lastUnit) m.append(h(doc, "div", "msep"));
        lastUnit = u;
        m.append(menuItem(intervalWords(iv, S), { radio: true, checked: iv === interval, hint: iv, onPick: () => {
          close();
          void api.setInterval(iv);
        } }));
      }
    });
  }
  function openChartTypeMenu(opener) {
    openMenu(opener, S.chartType, (m, close) => {
      for (const t of chartTypes()) m.append(menuItem(t.name, { icon: chartTypeIcon(t.id), radio: true, checked: t.id === chartType, onPick: () => {
        close();
        api.setChartType(t.id);
      } }));
    });
  }
  function openZoneMenu(opener) {
    openMenu(opener, S.timeZone, (m, close) => {
      m.append(h(doc, "div", "mh", {}, [S.timeZone]));
      const now = Date.now();
      for (const z of ZONES) {
        const real = z === "local" ? localTimeZone() : z;
        const label = z === "local" ? `${S.localZone} (${real.split("/").pop()?.replace(/_/g, " ")})` : z === "UTC" ? "UTC" : (z.split("/").pop() ?? z).replace(/_/g, " ");
        m.append(menuItem(label, { radio: true, checked: z === tz, hint: offsetLabel(zoneOffsetMs(real, now)), onPick: () => {
          close();
          setZone(z);
        } }));
      }
    }, "end", "above");
  }
  function openRangeMenu(opener) {
    openMenu(opener, S.ranges, (m, close) => {
      for (const k of RANGE_KEYS) m.append(menuItem(k, { radio: true, checked: rangeKey === k, onPick: () => {
        close();
        void api.setRange(k);
      } }));
    }, "start", "above");
  }
  function openScaleMenu(opener) {
    openMenu(opener, S.scaleMode, (m, close) => {
      m.append(menuItem(S.scalePercentLong, { radio: true, checked: settings.scaleMode === "percent", onPick: () => {
        close();
        pctBtn.click();
      } }));
      m.append(menuItem(S.scaleLogLong, { radio: true, checked: settings.scaleMode === "log", onPick: () => {
        close();
        logBtn.click();
      } }));
      m.append(menuItem(S.scaleAutoLong, { radio: true, checked: settings.autoScale, onPick: () => {
        close();
        autoBtn.click();
      } }));
    }, "end", "above");
  }
  function openMoreMenu(opener, which) {
    const defs = which === "top" ? topDef : botDef;
    const ids = which === "top" ? overflowTop : overflowBot;
    openMenu(opener, S.more, (m, close) => {
      for (const id of ids) {
        const d = defs.find((x2) => x2.id === id);
        if (!d || !d.run || !d.label) continue;
        if (id === "intervals") continue;
        const label = id === "theme" ? isDark() ? S.themeLight : S.themeDark : id === "fullscreen" && isFullscreen() ? S.exitFullscreen : d.label;
        const icon = id === "theme" ? isDark() ? "sun" : "moon" : id === "chartType" ? chartTypeIcon(chartType) : d.icon;
        m.append(menuItem(label, { icon, onPick: () => {
          close();
          d.run(opener);
        } }));
      }
      const x = modules.extras;
      if (which === "top" && (x && typeof x.createReplay === "function" || !x && options.load?.extras)) m.append(menuItem(S.replay, { icon: "replay", onPick: () => {
        close();
        void startReplay();
      } }));
    }, "end", which === "top" ? "below" : "above");
  }
  async function startReplay() {
    const x = await getModule("extras");
    if (!x && hasExtras()) {
      extrasUnavailable(S.extrasUnavailable);
      return;
    }
    if (!x || typeof x.createReplay !== "function" || !main || rows.length < 2 || mainKind !== "series") return;
    replayHandle?.destroy?.();
    const data = resolveChartType(chartType, rows, transforms()).data;
    try {
      replayHandle = x.createReplay(chart, main, {
        data,
        onState: (info) => {
          if (!info.active) {
            const h2 = replayHandle;
            replayHandle = null;
            later(() => h2?.destroy?.(), 0);
          }
        }
      });
      replayHandle?.start(Math.floor(rows.length * 0.8));
    } catch (e) {
      emit("error", e);
    }
  }
  function dialog(title, opener, wide = false) {
    layers.closeAll(false);
    const el = h(doc, "div", "dlg", { role: "dialog", "aria-modal": "true", "aria-label": title });
    if (wide) el.style.setProperty("width", "min(680px, calc(100% - 24px))");
    const head = h(doc, "div", "dh", {}, [h(doc, "div", "ttl", {}, [title])]);
    const body = h(doc, "div", "db");
    const foot = h(doc, "div", "df");
    let close = () => {
    };
    head.append(btn(doc, { icon: "close", label: S.close, onClick: () => close(true) }));
    el.append(head, body);
    return {
      el,
      body,
      foot,
      open: (focus) => {
        if (foot.childNodes.length) el.append(foot);
        close = layers.push(el, { kind: "dialog", opener, scrim: true, sheet: sheets2(), focus });
        return () => close(true);
      }
    };
  }
  function openSymbolSearch(opener, initial, compare = false) {
    if (!compare && !canSearch()) return;
    const d = dialog(compare ? S.compareSymbol : S.searchSymbol, opener);
    const field = h(doc, "div", "srch", {}, [svgIcon(doc, "search", 18)]);
    const input = h(doc, "input", "", { type: "search", placeholder: S.searchPlaceholder, "aria-label": S.searchSymbol, autocomplete: "off", spellcheck: "false", role: "combobox", "aria-expanded": "true", "aria-autocomplete": "list" });
    input.value = initial;
    field.append(input);
    const list2 = h(doc, "div", "lst", { role: "listbox", "aria-label": S.searchSymbol });
    d.el.insertBefore(field, d.body);
    d.body.append(list2);
    let token = 0;
    let results = [];
    let active = 0;
    const pick = (s) => {
      close();
      if (compare) addCompare(s.symbol);
      else void api.setSymbol(s);
    };
    const render = () => {
      list2.textContent = "";
      if (!results.length) {
        list2.append(h(doc, "div", "empty", {}, [S.noMatches]));
        return;
      }
      results.forEach((s, i) => {
        const it = h(doc, "div", "mi", { role: "option", "aria-selected": String(i === active), id: `opt-${i}` }, [h(doc, "span", "t", {}, [s.symbol]), h(doc, "span", "x", {}, [[s.description, s.exchange].filter(Boolean).join(" \xB7 ")])]);
        if (i === active) it.style.setProperty("background", "var(--hover)");
        it.addEventListener("click", () => pick(s));
        list2.append(it);
      });
      input.setAttribute("aria-activedescendant", `opt-${active}`);
    };
    const search = async () => {
      const q = input.value.trim();
      const t = ++token;
      let got = [];
      if (feed?.searchSymbols) {
        try {
          got = await feed.searchSymbols(q);
        } catch {
          got = [];
        }
      } else {
        const ql = q.toLowerCase();
        got = CRYPTO_SYMBOLS.filter((c) => !ql || c.symbol.toLowerCase().includes(ql) || (c.description ?? "").toLowerCase().includes(ql));
      }
      if (t !== token || destroyed) return;
      results = got.slice(0, 50).map((s) => ({ ...s }));
      active = 0;
      render();
    };
    input.addEventListener("input", () => void search());
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        active = Math.min(results.length - 1, active + 1);
        render();
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        active = Math.max(0, active - 1);
        render();
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        if (results[active]) pick(results[active]);
      }
    });
    const close = d.open(input);
    void search();
  }
  function catLabel(c) {
    return { trend: S.categoryTrend, momentum: S.categoryMomentum, volatility: S.categoryVolatility, volume: S.categoryVolume }[c] ?? S.categoryOther;
  }
  function openIndicators(opener) {
    const d = dialog(S.indicators, opener, true);
    const field = h(doc, "div", "srch", {}, [svgIcon(doc, "search", 18)]);
    const input = h(doc, "input", "", { type: "search", placeholder: S.searchIndicators, "aria-label": S.searchIndicators, autocomplete: "off", spellcheck: "false" });
    field.append(input);
    d.el.insertBefore(field, d.body);
    const render = () => {
      const q = input.value.trim().toLowerCase();
      d.body.textContent = "";
      if (!q) {
        d.body.append(h(doc, "div", "fs", {}, [S.onChart]));
        if (!inds.length) d.body.append(h(doc, "div", "empty", {}, [S.noIndicators]));
        for (const ind of inds) {
          const row = h(doc, "div", "ind");
          const dot = h(doc, "span", "sw2");
          dot.style.setProperty("width", "8px");
          dot.style.setProperty("height", "8px");
          dot.style.setProperty("border-radius", "4px");
          dot.style.setProperty("background", ind.styles[ind.spec.outputs[0]?.key ?? ""]?.color ?? colors().line);
          row.append(dot, h(doc, "span", "t", {}, [legendLabel(ind.spec, ind.params)]), h(doc, "span", "x", {}, [ind.placement === "pane" ? S.ownPane : S.overlay]));
          const acts = h(doc, "span", "acts");
          acts.append(
            btn(doc, { icon: ind.visible ? "eye" : "eyeOff", label: `${ind.visible ? S.hide : S.show} ${ind.spec.shortName}`, onClick: () => {
              ind.handle.setVisible(!ind.visible);
              render();
            } }),
            btn(doc, { icon: "gear", label: fill(S.settingsOf, ind.spec.shortName), onClick: (ev) => openIndicatorSettings(ind, ev.currentTarget) }),
            btn(doc, { icon: "trash", label: `${S.remove} ${ind.spec.shortName}`, onClick: () => {
              ind.handle.remove();
              render();
              input.focus();
            } })
          );
          row.append(acts);
          d.body.append(row);
        }
      }
      for (const cat of CATEGORIES) {
        const specs = catalog.filter((s) => (s.category ?? "other") === cat && (!q || s.name.toLowerCase().includes(q) || s.shortName.toLowerCase().includes(q) || s.id.includes(q)));
        if (!specs.length) continue;
        d.body.append(h(doc, "div", "fs", {}, [catLabel(cat)]));
        for (const s of specs) {
          const row = h(doc, "div", "ind");
          const count = inds.filter((i) => i.spec.id === s.id).length;
          row.append(h(doc, "span", "t", {}, [s.name]), h(doc, "span", "x", {}, [count ? `${s.shortName} \xB7 ${count}` : s.shortName]));
          const add = btn(doc, { icon: "plus", label: `${S.add} ${s.name}`, onClick: () => {
            api.addIndicator(s.id);
            render();
            live.textContent = `${s.name}: ${S.onChart}`;
            d.body.querySelector(`[data-add="${s.id}"]`)?.focus();
          } });
          add.dataset.add = s.id;
          row.append(add);
          row.addEventListener("dblclick", () => add.click());
          d.body.append(row);
        }
      }
      if (q && !d.body.childNodes.length) d.body.append(h(doc, "div", "empty", {}, [S.noMatches]));
    };
    input.addEventListener("input", render);
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        const first = d.body.querySelector("[data-add]");
        first?.click();
      }
    });
    render();
    d.open(input);
  }
  function openIndicatorSettings(ind, opener) {
    const d = dialog(fill(S.settingsOf, ind.spec.name), opener);
    const draft = { ...ind.params };
    const styles = JSON.parse(JSON.stringify(ind.styles));
    let placement = ind.placement;
    if (ind.spec.inputs.length) d.body.append(h(doc, "div", "fs", {}, [S.inputs]));
    for (const input of ind.spec.inputs) {
      const id = `in-${ind.uid}-${input.key}`;
      const row = h(doc, "div", "fr", {}, [h(doc, "label", "", { for: id }, [input.label])]);
      if (input.type === "bool") {
        const sw = h(doc, "button", "sw", { type: "button", role: "switch", id, "aria-checked": String(!!draft[input.key]), "aria-label": input.label });
        sw.addEventListener("click", () => {
          draft[input.key] = !draft[input.key];
          sw.setAttribute("aria-checked", String(!!draft[input.key]));
        });
        row.append(sw);
      } else if (input.type === "select" || input.type === "source") {
        const sel = h(doc, "select", "f", { id });
        for (const o of input.options ?? []) sel.append(h(doc, "option", "", { value: o, selected: o === draft[input.key] }, [o]));
        sel.addEventListener("change", () => {
          draft[input.key] = sel.value;
        });
        row.append(sel);
      } else {
        const f = h(doc, "input", "f", { id, type: "number", inputmode: input.type === "int" ? "numeric" : "decimal", min: input.min, max: input.max, step: input.step ?? (input.type === "int" ? 1 : 0.1), value: String(draft[input.key]) });
        f.addEventListener("change", () => {
          const v = validateParams({ inputs: [input] }, { [input.key]: f.value });
          draft[input.key] = v.params[input.key];
          f.value = String(v.params[input.key]);
        });
        row.append(f);
      }
      d.body.append(row);
    }
    d.body.append(h(doc, "div", "fs", {}, [S.style]));
    const palette = Array.from(/* @__PURE__ */ new Set([...accents(isDark()), colors().up, colors().down, isDark() ? "#8E8E93" : "#8A8A8E"]));
    for (const o of ind.spec.outputs) {
      const st = styles[o.key];
      const row = h(doc, "div", "fr", {}, [h(doc, "span", "lb", {}, [o.label])]);
      const cl = h(doc, "div", "cl", { role: "radiogroup", "aria-label": `${o.label} ${S.colour}` });
      for (const c of palette.includes(st.color) ? palette : [st.color, ...palette].slice(0, 9)) {
        const s = h(doc, "button", "cs", { type: "button", role: "radio", "aria-checked": String(c === st.color), "aria-label": `${S.colour} ${c}`, title: c });
        s.style.setProperty("background", c);
        s.addEventListener("click", () => {
          st.color = c;
          ind.custom.add(o.key);
          for (const x of Array.from(cl.children)) x.setAttribute("aria-checked", String(x === s));
        });
        cl.append(s);
      }
      const wsel = h(doc, "select", "f fw", { "aria-label": `${o.label} ${S.lineWidth}` });
      for (const wv of [1, 2, 3, 4]) wsel.append(h(doc, "option", "", { value: wv, selected: wv === st.width }, [`${wv} px`]));
      wsel.addEventListener("change", () => {
        st.width = Number(wsel.value);
      });
      const vis = h(doc, "button", "sw", { type: "button", role: "switch", "aria-checked": String(st.visible), "aria-label": `${o.label} ${S.visible}` });
      vis.addEventListener("click", () => {
        st.visible = !st.visible;
        vis.setAttribute("aria-checked", String(st.visible));
      });
      if (o.kind === "zone") row.append(cl, vis);
      else row.append(cl, wsel, vis);
      d.body.append(row);
    }
    const pill = h(doc, "div", "pill", { role: "radiogroup", "aria-label": S.placement });
    for (const [v, label] of [["overlay", S.overlay], ["pane", S.ownPane]]) {
      const b = h(doc, "button", "b", { type: "button", role: "radio", "aria-checked": String(placement === v) }, [label]);
      b.addEventListener("click", () => {
        placement = v;
        for (const x of Array.from(pill.children)) x.setAttribute("aria-checked", String(x === b));
      });
      pill.append(b);
    }
    if (!hasZones(ind.spec)) d.body.append(h(doc, "div", "fs", {}, [S.placement]), h(doc, "div", "fr", {}, [h(doc, "span", "lb", {}, [S.placement]), pill]));
    const reset = btn(doc, { text: S.defaults, label: S.defaults, onClick: () => {
      close();
      record(() => {
        ind.params = validateParams(ind.spec, {}).params;
        ind.styles = defaultStyles(ind.spec, inds.indexOf(ind));
        ind.placement = ind.spec.overlay ? "overlay" : "pane";
        rebuildIndicators();
      });
      emit("indicators", api.indicators());
    } });
    const done = btn(doc, { text: S.done, label: S.done, cls: "on", onClick: () => {
      close();
      record(() => {
        ind.params = validateParams(ind.spec, draft).params;
        ind.styles = styles;
        const moved = placement !== ind.placement;
        ind.placement = placement;
        if (moved) rebuildIndicators();
        else {
          buildIndicator(ind);
          renderLegend();
        }
      });
      emit("indicators", api.indicators());
    } });
    d.foot.append(reset, done);
    const close = d.open();
  }
  function openSettings(opener) {
    const d = dialog(S.settings, opener);
    const sw = (label, get, set) => {
      const b = h(doc, "button", "sw", { type: "button", role: "switch", "aria-checked": String(get()), "aria-label": label });
      b.addEventListener("click", () => {
        record(() => set(!get()));
        b.setAttribute("aria-checked", String(get()));
        applySettings();
      });
      return h(doc, "div", "fr", {}, [h(doc, "span", "lb", {}, [label]), b]);
    };
    const pills = (label, opts, get, set) => {
      const p = h(doc, "div", "pill", { role: "radiogroup", "aria-label": label });
      for (const [v, text] of opts) {
        const b = h(doc, "button", "b", { type: "button", role: "radio", "aria-checked": String(get() === v) }, [text]);
        b.addEventListener("click", () => {
          record(() => set(v));
          for (const x of Array.from(p.children)) x.setAttribute("aria-checked", String(x === b));
          applySettings();
        });
        p.append(b);
      }
      return h(doc, "div", "fr", {}, [h(doc, "span", "lb", {}, [label]), p]);
    };
    d.body.append(h(doc, "div", "fs", {}, [S.appearance]));
    d.body.append(pills(S.appearance, [["light", S.themeLight.split(" ")[0]], ["dark", S.themeDark.split(" ")[0]], ["auto", S.scaleAuto]], () => theme, (v) => {
      theme = v;
      chart.applyOptions({ theme: v });
      applyTheme();
      restyleIndicators();
      syncTop();
      emit("theme", v);
    }));
    d.body.append(sw(S.grid, () => settings.grid, (v) => {
      settings.grid = v;
    }));
    d.body.append(sw(S.vertGrid, () => settings.vertGrid, (v) => {
      settings.vertGrid = v;
    }));
    d.body.append(pills(S.crosshair, [["normal", S.crosshairNormal], ["magnet", S.crosshairMagnet], ["hidden", S.crosshairHidden]], () => settings.crosshair, (v) => {
      settings.crosshair = v;
    }));
    d.body.append(sw(S.volume, () => settings.volume, (v) => {
      settings.volume = v;
    }));
    d.body.append(h(doc, "div", "fs", {}, [S.scaleMode]));
    d.body.append(pills(S.scaleMode, [["linear", S.scaleLinear], ["log", S.scaleLog], ["percent", S.scalePercent]], () => settings.scaleMode, (v) => {
      settings.scaleMode = v;
    }));
    d.body.append(sw(S.scaleAutoLong, () => settings.autoScale, (v) => {
      settings.autoScale = v;
    }));
    const zsel = h(doc, "select", "f", { "aria-label": S.timeZone });
    for (const z of ZONES) zsel.append(h(doc, "option", "", { value: z, selected: z === tz }, [z === "local" ? S.localZone : z.replace(/_/g, " ")]));
    zsel.addEventListener("change", () => setZone(zsel.value));
    d.body.append(h(doc, "div", "fr", {}, [h(doc, "span", "lb", {}, [S.timeZone]), zsel]));
    if (modules.extras || options.load?.extras) {
      d.body.append(h(doc, "div", "fs", {}, [S.tooltip]));
      d.body.append(pills(S.tooltip, [["off", S.tooltipOff], ["floating", S.tooltipFloating], ["tracking", S.tooltipTracking], ["magnifier", S.tooltipMagnifier]], () => settings.tooltip, (v) => {
        settings.tooltip = v;
      }));
      d.body.append(sw(S.watermark, () => settings.watermark, (v) => {
        settings.watermark = v;
      }));
      d.body.append(sw(S.sessionBreaks, () => settings.sessionBreaks, (v) => {
        settings.sessionBreaks = v;
      }));
    }
    const resetB = btn(doc, { text: S.reset, label: S.reset, onClick: () => {
      close();
      record(() => {
        settings = { ...defaultSettings(), ...options.settings ?? {} };
        for (const i of inds) teardownIndicator(i);
        inds.length = 0;
        maximised = -1;
      });
      applySettings();
      rebuildIndicators();
      chart.timeScale().resetTimeScale();
      emit("indicators", api.indicators());
    } });
    d.foot.append(resetB, btn(doc, { text: S.done, label: S.done, cls: "on", onClick: () => close() }));
    const close = d.open();
  }
  function openGoTo(opener) {
    layers.closeAll(false);
    const m = h(doc, "div", "menu", { role: "dialog", "aria-label": S.goToDate });
    m.style.setProperty("padding", "10px");
    m.style.setProperty("gap", "8px");
    const last = rows.length ? rows[rows.length - 1].time : Date.now() / 1e3;
    const zone = zoneName();
    const dn = zoneDayNumber(zone, last * 1e3);
    const iso = new Date(dn * 864e5).toISOString().slice(0, 10);
    const dateF = h(doc, "input", "f", { type: "date", value: iso, "aria-label": S.date, max: iso });
    if (rows.length) dateF.min = new Date(zoneDayNumber(zone, rows[0].time * 1e3) * 864e5).toISOString().slice(0, 10);
    const intraday = intervalSeconds(interval) < 86400;
    const timeF = h(doc, "input", "f", { type: "time", value: "12:00", "aria-label": S.time });
    const go = btn(doc, { text: S.go, label: S.go, cls: "on" });
    const row = h(doc, "div", "fr", {}, [dateF]);
    row.style.setProperty("padding", "0");
    if (intraday) row.append(timeF);
    dateF.style.setProperty("width", "150px");
    timeF.style.setProperty("width", "100px");
    m.append(h(doc, "div", "mh", {}, [S.goToDate]), row, go);
    const submit = () => {
      const md = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateF.value);
      if (!md) {
        dateF.focus();
        return;
      }
      const days = daysFromCivil(+md[1], +md[2], +md[3]);
      let t = intervalSeconds(interval) >= 86400 ? days * 86400 : localMidnight(zone, days);
      if (intraday) {
        const mt = /^(\d{2}):(\d{2})/.exec(timeF.value);
        if (mt) t += +mt[1] * 3600 + +mt[2] * 60;
      }
      close();
      goToTime(t);
    };
    go.addEventListener("click", submit);
    m.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && ev.target.tagName === "INPUT") {
        ev.preventDefault();
        submit();
      }
    });
    const sheet2 = sheets2();
    if (!sheet2) {
      m.style.setProperty("visibility", "hidden");
      w.appendChild(m);
      placePopover(m, opener.getBoundingClientRect(), w.getBoundingClientRect(), "above");
      m.style.removeProperty("visibility");
    }
    const close = layers.push(m, { kind: "dialog", opener, sheet: sheet2, focus: dateF });
  }
  function goToTime(t) {
    const ts = chart.timeScale();
    const l = ts.timeToLogical(t);
    const r = ts.getVisibleLogicalRange();
    if (l === null || !r) return;
    const span = Math.max(20, r.to - r.from);
    programmatic = Date.now() + 300;
    rangeKey = null;
    ts.setVisibleLogicalRange({ from: l - span / 2, to: l + span / 2 });
    syncBottom();
    live.textContent = `${S.goToDate}: ${new Date(t * 1e3).toISOString().slice(0, 16).replace("T", " ")}`;
    if (feed && rows.length && t < rows[0].time) {
      const need = Math.ceil((rows[rows.length - 1].time - t) / (intervalSeconds(interval) || 86400)) + 200;
      void loadData(Math.min(5e3, need)).then(() => {
        const l2 = ts.timeToLogical(t);
        if (l2 !== null) {
          programmatic = Date.now() + 300;
          ts.setVisibleLogicalRange({ from: l2 - span / 2, to: l2 + span / 2 });
        }
      });
    }
  }
  function setZone(z) {
    if (z !== "local" && !isValidTimeZone(z)) return;
    record(() => {
      tz = z;
      chart.applyOptions({ timeScale: { timeZone: z } });
    });
    tickClock(true);
    schedulePersist();
  }
  let pseudo = false;
  const isFullscreen = () => pseudo || doc.fullscreenElement === host;
  let pageOverflow = null;
  function setPseudo(on) {
    pseudo = on;
    w.classList.toggle("pseudo", on);
    host.toggleAttribute("data-fs", on);
    const st = doc.documentElement.style;
    if (on && !pageOverflow) {
      pageOverflow = [st.getPropertyValue("overflow"), st.getPropertyPriority("overflow")];
      st.setProperty("overflow", "hidden");
    } else if (!on && pageOverflow) {
      if (pageOverflow[0]) st.setProperty("overflow", pageOverflow[0], pageOverflow[1]);
      else st.removeProperty("overflow");
      pageOverflow = null;
    }
    syncTop();
  }
  cleanups.push(() => {
    if (pseudo) setPseudo(false);
  });
  function toggleFullscreen() {
    if (isFullscreen()) {
      if (pseudo) setPseudo(false);
      else void doc.exitFullscreen?.().catch(() => {
      });
      return;
    }
    const req = host.requestFullscreen?.bind(host);
    if (req) req().catch(() => setPseudo(true));
    else setPseudo(true);
  }
  listen(doc, "fullscreenchange", () => {
    syncTop();
    win.requestAnimationFrame(() => {
      relayout();
      chart.paint();
    });
  });
  async function screenshot(download) {
    const src = chart.takeScreenshot();
    const cssW = plot.clientWidth || 1;
    const ratio = src.width / cssW;
    const out = doc.createElement("canvas");
    out.width = src.width;
    out.height = src.height;
    const ctx = out.getContext("2d");
    if (!ctx) return null;
    const c = colors();
    ctx.fillStyle = c.background;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, 0, 0);
    ctx.scale(ratio, ratio);
    const font = chart.options().fontFamily;
    const fs = chart.options().fontSize;
    const lb = rows[rows.length - 1];
    const left = chart.priceScale("left").width() + 12;
    ctx.textBaseline = "middle";
    let x = left;
    const put = (t, color, weight = 400) => {
      ctx.font = `${weight} ${fs}px ${font}`;
      ctx.fillStyle = color;
      ctx.fillText(t, x, 6 + 11);
      x += ctx.measureText(t).width;
    };
    ctx.fillStyle = alpha(c.background, 0.92);
    ctx.fillRect(left - 6, 6, Math.min(cssW - left, 560), 22);
    put(`${symbol.symbol} \xB7 ${interval}`, c.text, 600);
    if (lb) {
      put(`   O ${formatValue(lb.open)}  H ${formatValue(lb.high)}  L ${formatValue(lb.low)}  C ${formatValue(lb.close)}`, c.mutedText);
      const prev = rows[rows.length - 2];
      if (prev) {
        const ch = lb.close - prev.close;
        put(`  ${ch >= 0 ? "+" : MINUS_SIGN}${formatValue(Math.abs(ch))} (${ch >= 0 ? "+" : MINUS_SIGN}${(Math.abs(ch) / prev.close * 100).toFixed(2)}%)`, ch >= 0 ? c.upText : c.downText);
      }
    }
    const cardBox = card.getBoundingClientRect();
    for (const ind of inds) {
      if (!ind.row || !ind.row.isConnected || ind.row.offsetParent === null) continue;
      const r = ind.row.getBoundingClientRect();
      x = r.left - cardBox.left + 6;
      const y = r.top - cardBox.top;
      ctx.fillStyle = alpha(c.background, 0.86);
      ctx.fillRect(r.left - cardBox.left, y, Math.min(r.width, 420), r.height);
      ctx.font = `600 ${fs}px ${font}`;
      ctx.fillStyle = c.text;
      const name = legendLabel(ind.spec, ind.params);
      ctx.fillText(name, x + 14, y + r.height / 2);
      ctx.fillStyle = ind.styles[ind.spec.outputs[0]?.key ?? ""]?.color ?? c.line;
      ctx.beginPath();
      ctx.arc(x + 4, y + r.height / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      x += 14 + ctx.measureText(name).width + 8;
      ctx.font = `400 ${fs}px ${font}`;
      for (const [key, el] of ind.values) {
        if (!el.textContent) continue;
        ctx.fillStyle = ind.styles[key]?.color ?? c.mutedText;
        ctx.fillText(el.textContent, x, y + r.height / 2);
        x += ctx.measureText(el.textContent).width + 8;
      }
    }
    const blob = await new Promise((res) => {
      try {
        out.toBlob((b) => res(b), "image/png");
      } catch {
        res(null);
      }
    });
    if (blob && download) {
      const url = URL.createObjectURL(blob);
      const a = doc.createElement("a");
      const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 16).replace(/[-:T]/g, "");
      a.href = url;
      a.download = `${(symbol.symbol || "chart").replace(/[^\w.-]+/g, "_")}-${interval}-${stamp}.png`;
      a.rel = "noopener";
      shadow.appendChild(a);
      a.click();
      a.remove();
      later(() => URL.revokeObjectURL(url), 4e3);
    }
    return blob;
  }
  let digits = "";
  let digitTimer = null;
  let tipEl = null;
  function showTip(text) {
    tipEl?.remove();
    tipEl = null;
    if (!text) return;
    tipEl = h(doc, "div", "tip", { "aria-hidden": "true" }, [text]);
    card.appendChild(tipEl);
    live.textContent = text;
  }
  function shortcut(e, fromChart) {
    const t = e.composedPath?.()[0] ?? e.target;
    const tag = t?.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return false;
    if (layers.open) return false;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.altKey && (e.key === "z" || e.key === "Z")) {
      if (e.shiftKey) void redo();
      else void undo();
      return true;
    }
    if (mod && !e.altKey && (e.key === "y" || e.key === "Y")) {
      void redo();
      return true;
    }
    if (e.altKey && !mod && e.code === "KeyI") {
      openIndicators(indBtn.isConnected && !indBtn.classList.contains("hide") ? indBtn : moreBtn);
      return true;
    }
    if (e.altKey && !mod && e.code === "KeyS") {
      void api.screenshot(true);
      return true;
    }
    if (mod || e.altKey) return false;
    if (e.key === "/" && canSearch()) {
      openSymbolSearch(symBtn, "");
      return true;
    }
    if (e.key === ",") {
      openIntervalMenu(ivMore.classList.contains("hide") ? moreBtn : ivMore);
      return true;
    }
    if (/^[0-9]$/.test(e.key)) {
      digits = (digits + e.key).slice(-4);
      if (digitTimer) clearTimeout(digitTimer);
      digitTimer = later(() => {
        digits = "";
        showTip(null);
      }, 2500);
      showTip(fill(S.typeInterval, intervalFromDigits(digits) ?? digits));
      return true;
    }
    if (e.key === "Enter" && digits) {
      const iv = intervalFromDigits(digits);
      digits = "";
      showTip(null);
      if (iv) {
        const pick = liveOpt || feed ? nearestInterval(iv, liveOpt ? LIVE_INTERVALS : intervals) : iv;
        if (pick) void api.setInterval(pick);
      }
      return true;
    }
    if (e.key === "Escape" && digits) {
      digits = "";
      showTip(null);
      return true;
    }
    if (canSearch() && e.key.length === 1 && /[a-z]/i.test(e.key) && !e.shiftKey && !(fromChart && tools && drawingsOn)) {
      openSymbolSearch(symBtn, e.key);
      return true;
    }
    return false;
  }
  const removeKeyHandler = chart.addPointerHandler({ keyDown: (e) => shortcut(e, true) });
  cleanups.push(removeKeyHandler);
  listen(w, "keydown", (ev) => {
    const e = ev;
    if (chart.element().contains(e.target) && e.target !== w) {
      if (e.defaultPrevented) return;
    }
    if ((e.composedPath?.() ?? []).includes(chart.element())) return;
    if (shortcut(e, false)) e.preventDefault();
  });
  listen(w, "pointerdown", (ev) => layers.pointerDown(ev.composedPath()), true);
  const api = {
    chart,
    element: host,
    async setSymbol(s) {
      const next = typeof s === "string" ? { symbol: s, description: CRYPTO_SYMBOLS.find((c) => c.symbol === s)?.description } : { ...s };
      if (!next.symbol || next.symbol === symbol.symbol) return;
      record(() => {
        symbol = next;
      });
      syncAlertsToSymbol();
      chart.applyOptions({ ariaLabel: fill(S.chartLabel, symbol.symbol) });
      for (const c of [...compareSyms]) if (c.symbol === symbol.symbol) removeCompare(c.symbol);
      syncTop();
      relayout();
      emit("symbol", { ...symbol });
      if (liveOpt && liveHandle && !demo) {
        showOverlay("loading");
        rows = [];
        loadToken++;
        await startLive();
      } else if (liveOpt) await startLive();
      else if (feed) await loadData();
      else buildMain();
      void syncExtras();
    },
    async setInterval(iv) {
      const n = normalizeInterval(iv);
      if (!n || n === interval) return;
      record(() => {
        interval = n;
      });
      syncTop();
      emit("interval", interval);
      if (liveOpt) {
        loadToken++;
        await startLive();
      } else if (feed) await loadData();
      void syncExtras();
    },
    setChartType(id) {
      if (id === chartType || !chartTypes().some((c) => c.id === id)) return;
      record(() => {
        chartType = id;
        buildMain();
        for (const ind of inds) computeIndicator(ind);
        if (tools) {
          dropTools();
          void ensureTools();
        }
        for (const ind of inds) for (const b of ind.bands) main?.attachPrimitive(b);
        paintLegend(null);
      });
      syncTop();
      emit("chartType", chartType);
    },
    addIndicator(id, params, state) {
      const spec = catalog.find((s) => s.id === id);
      if (!spec) throw new RangeError(`Chartist Lite: unknown indicator "${id}"; see INDICATORS in the indicators catalog`);
      let ind = null;
      record(() => {
        ind = addIndicatorRaw(spec, { ...state ?? {}, params: params ?? {} });
        if (ind.placement === "pane") rebuildIndicators();
        else {
          buildIndicator(ind);
          renderLegend();
        }
      });
      emit("indicators", api.indicators());
      return ind.handle;
    },
    removeIndicator(hd) {
      const uid = typeof hd === "string" ? hd : hd.uid;
      const ind = inds.find((i) => i.uid === uid || typeof hd === "string" && i.spec.id === hd);
      if (!ind) return;
      record(() => {
        teardownIndicator(ind);
        inds.splice(inds.indexOf(ind), 1);
        maximised = -1;
        rebuildIndicators();
      });
      emit("indicators", api.indicators());
    },
    indicators: () => inds.map((i) => i.handle),
    setTheme(t) {
      if (t !== "light" && t !== "dark" && t !== "auto") return;
      record(() => {
        theme = t;
      });
      chart.applyOptions({ theme: t });
      applyTheme();
      restyleIndicators();
      syncTop();
      emit("theme", t);
    },
    async setRange(key) {
      const span = parseSpan(key);
      if (!span) throw new RangeError(`Chartist Lite: unknown range "${key}"`);
      rangeKey = key;
      syncBottom();
      const avail = liveOpt ? LIVE_INTERVALS : feed ? feed.intervals?.length ? sortIntervals(feed.intervals) : intervals : null;
      if (avail) {
        const iv = intervalForSpan(key, avail);
        if (iv && iv !== interval) {
          interval = iv;
          syncTop();
          emit("interval", interval);
          if (liveOpt) {
            loadToken++;
            await startLive();
            return;
          }
          await loadData();
          return;
        }
        if (feed && rows.length) {
          const need = barsForSpan(key, interval, rows[rows.length - 1].time);
          if (need > rows.length * 1.2 && rows.length < 5e3) {
            await loadData(need);
            return;
          }
        }
      }
      programmatic = Date.now() + 300;
      if (key === "All") chart.timeScale().fitContent();
      else chart.timeScale().setVisibleSpan(key);
      live.textContent = `${S.ranges} ${key}`;
    },
    setData(list2, o) {
      setRows(toBars(list2), !!o?.keepView);
    },
    mainSeries: () => main,
    save: () => snapshot(),
    async load(json) {
      const ws = readWorkspace(json, catalog, snapshot());
      if (!ws) throw new TypeError("Chartist Lite: that is not a saved widget workspace");
      record(() => {
      });
      await applyWorkspace(ws, true);
      emit("indicators", api.indicators());
    },
    on(event, fn) {
      let set = handlers.get(event);
      if (!set) {
        set = /* @__PURE__ */ new Set();
        handlers.set(event, set);
      }
      set.add(fn);
      if (event === "ready" && ready) {
        try {
          fn({ chart });
        } catch {
        }
      }
      return () => {
        set?.delete(fn);
      };
    },
    alerts: () => curAlerts().map(copyAlert),
    async addAlert(price) {
      if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) throw new RangeError("Chartist Lite: an alert needs a finite price above zero");
      if (curAlerts().length >= alertRoom()) throw new RangeError(`Chartist Lite: at most ${ALERT_LIMITS.perSymbol} alerts per symbol and ${ALERT_LIMITS.total} in all`);
      const h2 = await ensureAlerts();
      if (!h2) throw new Error("Chartist Lite: price alerts need the extras module");
      const a = h2.add(price);
      live.textContent = `${S.alerts}: ${formatValue(price)}`;
      return copyAlert(a);
    },
    removeAlert(id) {
      if (!curAlerts().some((a) => a.id === id)) return false;
      if (alertsHandle) return alertsHandle.remove(id);
      storeAlerts(curAlerts().filter((a) => a.id !== id), true);
      return true;
    },
    clearAlerts() {
      if (!curAlerts().length) return;
      if (alertsHandle) alertsHandle.clear();
      else storeAlerts([], true);
    },
    screenshot: (download = true) => screenshot(download),
    destroy() {
      if (destroyed) return;
      destroyed = true;
      layers.closeAll(false);
      liveHandle?.disconnect();
      liveHandle = null;
      feedUnsub?.();
      feedUnsub = null;
      if (persistTimer) {
        clearTimeout(persistTimer);
        persistTimer = null;
      }
      for (const id of timers) clearTimeout(id);
      timers.clear();
      alertsHandle?.destroy();
      alertsHandle = null;
      replayHandle?.destroy?.();
      replayHandle = null;
      for (const k of ["tooltip", "watermark", "breaks"]) {
        const hd = extraHandles[k];
        if (hd) {
          try {
            (hd.remove ?? hd.destroy)?.call(hd);
          } catch {
          }
        }
      }
      extraHandles = {};
      tools?.destroy();
      tools = null;
      for (const f of cleanups) {
        try {
          f();
        } catch {
        }
      }
      cleanups.length = 0;
      chart.unsubscribeCrosshairMove(onCross);
      chart.timeScale().unsubscribeRealTimeChange(onRT);
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(onRange);
      chart.remove();
      if (doc.fullscreenElement === host) void doc.exitFullscreen?.().catch(() => {
      });
      host.remove();
      handlers.clear();
      inds.length = 0;
    }
  };
  applyTheme();
  applyCoarse();
  let restored = null;
  if (options.persist) {
    try {
      const raw = storage()?.getItem(STORE_PREFIX + options.persist.key);
      if (raw) restored = readWorkspace(raw, catalog, snapshot());
    } catch {
      restored = null;
    }
  }
  if (restored) {
    symbol = restored.symbol;
    interval = restored.interval;
    chartType = restored.chartType;
    theme = restored.theme;
    tz = restored.timeZone;
    settings = restored.settings;
    if (restored.drawings) drawingsJSON = restored.drawings;
    drawingsOn = restored.drawingsOpen ?? !!restored.drawings;
    drawingsHidden = restored.drawingsHidden ?? false;
    if (restored.alerts) for (const [k, l] of Object.entries(restored.alerts.bySymbol)) alertStore[k] = l.map(copyAlert);
    chart.applyOptions({ theme, timeScale: { timeZone: tz } });
    applyTheme();
    for (const st of restored.indicators) {
      const spec = catalog.find((s) => s.id === st.id);
      if (spec) addIndicatorRaw(spec, st);
    }
  } else {
    for (const it of options.indicators ?? []) {
      const st = typeof it === "string" ? { id: it } : it;
      const spec = catalog.find((s) => s.id === st.id);
      if (spec) addIndicatorRaw(spec, st);
    }
  }
  buildIntervalKeys();
  syncTop();
  syncBottom();
  relayout();
  buildMain();
  rebuildIndicators();
  applySettings();
  void (async () => {
    if (!modules.transforms && options.load?.transforms) {
      await getModule("transforms");
      if (!destroyed) {
        syncTop();
        if (chartType !== "candles") buildMain();
      }
    }
    await loadData();
    if (destroyed) return;
    if (restored) for (const s of restored.compare) addCompare(s);
    syncAlertsToSymbol();
    if ((drawingsOn || hasDrawingsToShow()) && (modules.drawings || options.load?.drawings)) await ensureTools();
    relayout();
  })().catch((e) => {
    if (!destroyed) {
      showOverlay("error", e instanceof Error ? e.message : String(e));
      emit("error", e);
    }
  });
  return api;
}

// src/widget/element.ts
var defaults = {};
var loadDefaults = {};
function setTerminalModules(m) {
  defaults = { ...defaults, ...m };
}
function setTerminalLoad(l) {
  loadDefaults = { ...loadDefaults, ...l ?? {} };
}
var OBSERVED = ["symbol", "description", "interval", "intervals", "chart-type", "theme", "time-zone", "live", "provider", "indicators", "drawings", "src", "height", "persist", "toolbar-off"];
var IN_PLACE = /* @__PURE__ */ new Set(["symbol", "interval", "chart-type", "theme"]);
var list = (v) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);
function terminalOptions(get, has) {
  const o = {};
  const sym = get("symbol");
  if (sym) o.symbol = get("description") ? { symbol: sym, description: get("description") } : sym;
  if (get("interval")) o.interval = get("interval");
  if (list(get("intervals")).length) o.intervals = list(get("intervals"));
  if (get("chart-type")) o.chartType = get("chart-type");
  const th = get("theme");
  if (th === "light" || th === "dark" || th === "auto") o.theme = th;
  if (get("time-zone")) o.timeZone = get("time-zone");
  if (has("live")) o.live = { symbol: sym ?? "BTC-USD", ...get("provider") ? { provider: get("provider") } : {} };
  if (list(get("indicators")).length) o.indicators = list(get("indicators"));
  if (has("drawings")) {
    const d = get("drawings");
    o.drawings = d === "basic" || d === "all" ? { open: true, tools: d } : true;
  }
  const h2 = Number(get("height"));
  if (get("height") && h2 > 0) o.height = h2;
  if (get("persist")) o.persist = { key: get("persist") };
  const off = list(get("toolbar-off"));
  if (off.length) o.toolbar = Object.fromEntries(off.map((p) => [p, false]));
  return o;
}
function defineTerminalElement(tagName = "chartist-terminal") {
  if (typeof customElements === "undefined" || typeof HTMLElement === "undefined") return null;
  const existing = customElements.get(tagName);
  if (existing) return existing;
  class ChartistTerminalElement extends HTMLElement {
    constructor() {
      super(...arguments);
      this.w = null;
      this.abort = null;
      this.token = 0;
      this.rows = null;
    }
    static get observedAttributes() {
      return OBSERVED;
    }
    get widget() {
      return this.w;
    }
    get chart() {
      return this.w ? this.w.chart : null;
    }
    set data(v) {
      this.rows = Array.isArray(v) ? v : null;
      if (this.isConnected) this.build();
    }
    connectedCallback() {
      if (!this.style.display) this.style.setProperty("display", "block");
      this.syncHeight();
      this.build();
    }
    disconnectedCallback() {
      this.teardown();
    }
    attributeChangedCallback(name, old, value) {
      if (old === value || !this.isConnected) return;
      if (name === "height") {
        this.syncHeight();
        return;
      }
      if (this.w && IN_PLACE.has(name) && value) {
        if (name === "symbol") void this.w.setSymbol(value);
        else if (name === "interval") void this.w.setInterval(value);
        else if (name === "chart-type") this.w.setChartType(value);
        else if (name === "theme" && (value === "light" || value === "dark" || value === "auto")) this.w.setTheme(value);
        return;
      }
      this.build();
    }
    syncHeight() {
      const h2 = Number(this.getAttribute("height"));
      if (h2 > 0) this.style.setProperty("height", `${h2}px`);
      else if (!this.style.height) this.style.setProperty("height", "560px");
    }
    teardown() {
      this.token++;
      this.abort?.abort();
      this.abort = null;
      this.w?.destroy();
      this.w = null;
    }
    build() {
      this.teardown();
      const token = this.token;
      const opts = terminalOptions((n) => this.getAttribute(n), (n) => this.hasAttribute(n));
      opts.modules = { ...defaults };
      opts.load = { ...loadDefaults };
      const start = (data) => {
        if (token !== this.token) return;
        try {
          this.w = createWidget(this, { ...opts, ...data ? { data } : {} });
          this.w.on("ready", () => this.dispatchEvent(new CustomEvent("chartist-ready", { bubbles: true, composed: true, detail: { widget: this.w, chart: this.w?.chart } })));
          this.w.on("error", (e) => this.dispatchEvent(new CustomEvent("chartist-error", { bubbles: true, composed: true, detail: { message: e instanceof Error ? e.message : String(e), error: e } })));
        } catch (e) {
          this.dispatchEvent(new CustomEvent("chartist-error", { bubbles: true, composed: true, detail: { message: e instanceof Error ? e.message : String(e), error: e } }));
        }
      };
      const src = this.getAttribute("src");
      if (this.rows) start(this.rows);
      else if (src && !opts.live) {
        const ac = typeof AbortController === "undefined" ? null : new AbortController();
        this.abort = ac;
        fetch(src, { signal: ac?.signal, credentials: "same-origin" }).then((r) => {
          if (!r.ok) throw new Error(`Chartist Lite: could not load ${src} (HTTP ${r.status})`);
          return r.text();
        }).then((t) => start(sortRows(parseRows(t)))).catch((e) => {
          if (e?.name !== "AbortError") {
            start([]);
            this.dispatchEvent(new CustomEvent("chartist-error", { bubbles: true, composed: true, detail: { message: String(e?.message ?? e), error: e } }));
          }
        });
      } else start();
    }
  }
  customElements.define(tagName, ChartistTerminalElement);
  return ChartistTerminalElement;
}
export {
  ALERT_LIMITS,
  CORE_CHART_TYPES,
  CRYPTO_SYMBOLS,
  DEFAULT_INTERVALS,
  DEFAULT_STRINGS,
  RANGE_KEYS,
  WIDGET_ICONS,
  WORKSPACE_FORMAT,
  WORKSPACE_VERSION,
  barsForSpan,
  chartTypeList,
  collapseBar,
  createWidget,
  defaultSettings,
  defineTerminalElement,
  demoBars,
  formatValue,
  intervalForSpan,
  intervalFromDigits,
  intervalSeconds,
  migrateWorkspace,
  nearestInterval,
  normalizeAlerts,
  normalizeInterval,
  offsetLabel,
  readWorkspace,
  setTerminalLoad,
  setTerminalModules,
  toBar,
  toBars,
  useSheets,
  validateParams
};
