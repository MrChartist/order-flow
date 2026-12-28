/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */
import {
  createZones
} from "./chunks/chunk-PO6R4R77.js";
import {
  dashPattern,
  localMidnight,
  parseSpan,
  spanStartDay
} from "./chunks/chunk-W6AUFCRW.js";
import {
  css,
  cssReset
} from "./chunks/chunk-QYJCQMF2.js";
import {
  CandlestickSeries,
  LineSeries
} from "./chunks/chunk-NBL6UZTQ.js";
import {
  MINUS_SIGN,
  candleLayout,
  darkTheme,
  formatPercent,
  formatPrice,
  formatStamp,
  lightTheme,
  parseColor,
  readableTextOn,
  resolvePriceFormat
} from "./chunks/chunk-O4H3JBG2.js";
import {
  civilKeyFromDays,
  copyTime,
  inferTimeKind,
  localTimeZone,
  timeToSeconds,
  weekdayOfDay,
  zoneDayNumber,
  zoneMinuteOfDay
} from "./chunks/chunk-MECEXR6V.js";
import "./chunks/chunk-MIX3ZO4P.js";

// src/plugins/extras/series/palette.ts
function isDarkBackground(color) {
  const rgb = parseColor(color);
  return !!rgb && (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1e3 < 128;
}
function seriesPalette(colors) {
  return isDarkBackground(colors.background) ? ["#FFB340", "#40C8E0", "#E5E54C", "#A8B3C4", "#FF6482", "#63E6BE"] : ["#B25000", "#007A99", "#7A6A00", "#4A5568", "#C41E3A", "#00785A"];
}
function alphaOf(color, alpha) {
  const rgb = parseColor(color);
  return rgb ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})` : color;
}

// src/plugins/extras/common.ts
function isDarkColor(color) {
  const rgb = parseColor(color);
  return !!rgb && (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1e3 < 128;
}
function resolveColors(chart) {
  const o = chart.options();
  let name = o.theme;
  if (name === "auto") {
    let dark = false;
    try {
      dark = !!chart.element().ownerDocument.defaultView?.matchMedia?.("(prefers-color-scheme: dark)").matches;
    } catch {
      dark = false;
    }
    name = dark ? "dark" : "light";
  }
  return { ...name === "dark" ? darkTheme : lightTheme, ...o.colors };
}
function withAlpha(color, alpha) {
  const rgb = parseColor(color);
  return rgb ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})` : color;
}
function mixColors(a, b, t) {
  const x = parseColor(a);
  const y = parseColor(b);
  if (!x || !y) return a;
  const m = (i) => Math.round(x[i] + (y[i] - x[i]) * t);
  return `rgb(${m(0)}, ${m(1)}, ${m(2)})`;
}
function luminance(rgb) {
  const f = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
}
function contrastRatio(a, b) {
  const x = parseColor(a);
  const y = parseColor(b);
  if (!x || !y) return 1;
  const la = luminance(x);
  const lb = luminance(y);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function accentFor(colors) {
  return isDarkColor(colors.background) ? "#FFB340" : "#A84A00";
}
var uiRegistry = /* @__PURE__ */ new WeakMap();
function useChartUi(chart) {
  let entry = uiRegistry.get(chart);
  if (!entry) {
    const el = chart.element();
    const colors = resolveColors(chart);
    const state = {
      colors,
      fontFamily: chart.options().fontFamily,
      fontSize: Math.max(12, chart.options().fontSize),
      plot: { x: 0, y: 0, width: el.clientWidth, height: el.clientHeight },
      pixelRatio: 1,
      dark: isDarkColor(colors.background)
    };
    const subs = /* @__PURE__ */ new Set();
    const prim = {
      zOrder: "bottom",
      draw(s) {
        state.colors = s.colors;
        state.fontFamily = s.fontFamily;
        state.fontSize = Math.max(12, s.fontSize);
        state.plot = { x: s.pane.x, y: s.pane.y, width: s.pane.width, height: s.pane.height };
        state.pixelRatio = s.pixelRatio;
        state.dark = isDarkColor(s.colors.background);
        for (const fn of [...subs]) fn(state);
      }
    };
    entry = { state, subs, refs: 0, prim };
    chart.attachPrimitive(prim);
    uiRegistry.set(chart, entry);
  }
  const e = entry;
  e.refs++;
  const mine = /* @__PURE__ */ new Set();
  let released = false;
  return {
    state: () => e.state,
    onFrame(fn) {
      e.subs.add(fn);
      mine.add(fn);
      return () => {
        e.subs.delete(fn);
        mine.delete(fn);
      };
    },
    release() {
      if (released) return;
      released = true;
      for (const fn of mine) e.subs.delete(fn);
      mine.clear();
      if (--e.refs === 0) {
        try {
          chart.detachPrimitive(e.prim);
        } catch {
        }
        uiRegistry.delete(chart);
      }
    }
  };
}
function reducedMotion(chart) {
  try {
    return !!chart.element().ownerDocument.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}
function createHost(chart, name, interactive, z = 3, placement = {}) {
  const parent = placement.parent ?? chart.element();
  const doc = parent.ownerDocument;
  const host = doc.createElement("div");
  host.setAttribute(`data-chartist-${name}`, "");
  cssReset(host, placement.inline ? {
    position: "relative",
    display: "inline-block",
    "z-index": String(z),
    direction: "ltr",
    "text-align": "left"
  } : {
    position: "absolute",
    left: "0",
    top: "0",
    width: "0",
    height: "0",
    "z-index": String(z),
    display: "block",
    overflow: "visible",
    "pointer-events": "none",
    direction: "ltr",
    "text-align": "left"
  });
  let root = host;
  try {
    root = host.attachShadow({ mode: "open" });
  } catch {
    root = host;
  }
  if (interactive) {
    for (const t of ["pointerdown", "pointermove", "pointerup", "pointercancel", "wheel", "dblclick", "keydown"]) {
      host.addEventListener(t, (ev) => ev.stopPropagation());
    }
  }
  parent.appendChild(host);
  return { host, root, doc, destroy: () => host.remove() };
}
function make(doc, tag, styles, parent) {
  const el = doc.createElement(tag);
  cssReset(el, styles);
  if (parent) parent.appendChild(el);
  return el;
}
function formatterFor(chart, series) {
  const f = chart.options().localization.priceFormatter;
  if (f) return f;
  const precision = resolvePriceFormat(series.options().priceFormat).precision;
  return (v) => formatPrice(v, precision);
}
function zoneOf(chart) {
  const tz = chart.options().timeScale.timeZone;
  return tz === "local" ? localTimeZone() : tz;
}
function calendarOf(seconds, zone, businessDay) {
  let dayNum;
  let minute;
  if (businessDay) {
    dayNum = Math.floor(seconds / 86400);
    minute = 0;
  } else {
    const ms = seconds * 1e3;
    dayNum = zoneDayNumber(zone, ms);
    minute = zoneMinuteOfDay(zone, ms);
  }
  const key = civilKeyFromDays(dayNum);
  return { year: Math.floor(key / 1e4), month: Math.floor(key / 100) % 100, day: key % 100, minute, weekday: weekdayOfDay(dayNum), dayNum };
}
function kindOfRows(rows, ordinal = false) {
  const n = Math.min(rows.length, 257);
  const times = [];
  for (let i = rows.length - n; i < rows.length; i++) times.push(timeToSeconds(rows[i].time));
  return inferTimeKind(times, n, ordinal);
}
function stampText(chart, time, kind) {
  const o = chart.options().localization;
  if (o.timeFormatter) return o.timeFormatter(time);
  const c = calendarOf(timeToSeconds(time), zoneOf(chart), typeof time !== "number");
  return formatStamp(c, kind, { hours12: o.hours12, dateOrder: o.dateOrder });
}
function lowerBoundRows(rows, seconds) {
  let lo = 0;
  let hi = rows.length;
  while (lo < hi) {
    const mid = lo + hi >> 1;
    if (timeToSeconds(rows[mid].time) < seconds) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
function rowIndexAt(rows, seconds) {
  const i = lowerBoundRows(rows, seconds);
  return i < rows.length && timeToSeconds(rows[i].time) === seconds ? i : -1;
}
function numberOf(row) {
  const r = row;
  if (!r) return NaN;
  if (typeof r.value === "number") return r.value;
  if (typeof r.close === "number") return r.close;
  return NaN;
}
function isOhlcRow(row) {
  const r = row;
  return !!r && ["open", "high", "low", "close"].every((k) => typeof r[k] === "number");
}
function paneTopOf(chart, index) {
  const panes = chart.panes();
  let y = 0;
  for (let i = 0; i < index && i < panes.length; i++) y += panes[i].getHeight() + 1;
  return y;
}
function allSeries(chart) {
  const out = [];
  for (const p of chart.panes()) for (const s of p.getSeries()) out.push(s);
  return out;
}
function removable(h, remove) {
  let done = false;
  const once = () => {
    if (done) return;
    done = true;
    remove();
  };
  return Object.assign(h, { remove: once, destroy: once });
}
var readouts = /* @__PURE__ */ new WeakMap();
function setReadout(series, r) {
  if (r) readouts.set(series, r);
  else readouts.delete(series);
}
function readoutOf(series) {
  return readouts.get(series);
}
function focusRing(el, color) {
  const on = () => {
    let visible = true;
    try {
      visible = el.matches(":focus-visible");
    } catch {
      visible = true;
    }
    if (visible) css(el, { outline: `2px solid ${color()}`, "outline-offset": "2px" });
  };
  el.addEventListener("focus", on);
  el.addEventListener("blur", () => css(el, { outline: "none" }));
}
var SVG_NS = "http://www.w3.org/2000/svg";
function iconEl(doc, path2, px = 18, strokeWidth = 1.8) {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(px));
  svg.setAttribute("height", String(px));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", String(strokeWidth));
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const p = doc.createElementNS(SVG_NS, "path");
  p.setAttribute("d", path2);
  svg.appendChild(p);
  return svg;
}
function surfaceStyle(ui) {
  return {
    background: ui.colors.background,
    border: `1px solid ${ui.colors.paneSeparator}`,
    "box-shadow": ui.dark ? "0 2px 10px rgba(0,0,0,0.5)" : "0 2px 10px rgba(0,0,0,0.1)"
  };
}
function roundedRectPath(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

// src/plugins/extras/tooltip.ts
function describeChange(close, base, fmt) {
  const ch = close - base;
  if (!Number.isFinite(ch) || !Number.isFinite(base) || base === 0) return null;
  const amount = fmt(Math.abs(ch));
  const zero = !/[1-9]/.test(amount);
  const dir = zero ? 0 : ch > 0 ? 1 : -1;
  const sign = dir > 0 ? "+" : dir < 0 ? MINUS_SIGN : "";
  const arrow = dir > 0 ? "\u25B2 " : dir < 0 ? "\u25BC " : "";
  const percent = formatPercent(ch / Math.abs(base) * 100, 2);
  return { text: `${arrow}${sign}${amount} (${percent})`, dir, amount: `${sign}${amount}`, percent };
}
function describeBar(row, prev, fmt) {
  if (!row) return { kind: "none", cells: [], value: "", change: null };
  const r = row;
  if (isOhlcRow(row)) {
    const base = isOhlcRow(prev) ? prev.close : r.open;
    return {
      kind: "ohlc",
      cells: [{ label: "O", value: fmt(r.open) }, { label: "H", value: fmt(r.high) }, { label: "L", value: fmt(r.low) }, { label: "C", value: fmt(r.close) }],
      value: fmt(r.close),
      change: describeChange(r.close, base, fmt)
    };
  }
  const v = numberOf(row);
  if (!Number.isFinite(v)) return { kind: "none", cells: [], value: "", change: null };
  const pv = numberOf(prev);
  return { kind: "value", cells: [], value: fmt(v), change: Number.isFinite(pv) ? describeChange(v, pv, fmt) : null };
}
var MARGIN = 4;
var clamp = (v, lo, hi) => hi < lo ? lo : Math.max(lo, Math.min(hi, v));
function placeFloating(pointer, size, bounds, gap = 14, above = false) {
  let x = pointer.x + gap;
  if (x + size.w > bounds.w - MARGIN) x = pointer.x - gap - size.w;
  let y = above ? pointer.y - gap - size.h : pointer.y + gap;
  if (above ? y < MARGIN : y + size.h > bounds.h - MARGIN) y = above ? pointer.y + gap : pointer.y - gap - size.h;
  return { x: clamp(x, MARGIN, bounds.w - size.w - MARGIN), y: clamp(y, MARGIN, bounds.h - size.h - MARGIN) };
}
function placeTracking(barX, topY, bottomY, size, plot, gap = 14) {
  const x = clamp(barX - size.w / 2, plot.x + MARGIN, plot.x + plot.width - size.w - MARGIN);
  let y = topY - gap - size.h;
  let below = false;
  if (y < MARGIN) {
    y = bottomY + gap;
    below = true;
  }
  return { x: Math.round(x), y: Math.round(clamp(y, MARGIN, plot.height - size.h - MARGIN)), below };
}
var ARROW_DIR_COLOR = (c, dir) => dir > 0 ? c.upText : dir < 0 ? c.downText : c.mutedText;
function text(doc, parent, value, color, extra = {}) {
  const el = make(doc, "span", { display: "inline", color, "white-space": "pre", font: "inherit", "font-variant-numeric": "tabular-nums", ...extra }, parent);
  el.textContent = value;
  return el;
}
function dotEl(doc, parent, color) {
  return make(doc, "span", { display: "inline-block", width: "8px", height: "8px", "border-radius": "4px", background: color, "margin-right": "6px", "vertical-align": "middle", "margin-top": "-2px", "flex-shrink": "0" }, parent);
}
function cellsGrid(doc, parent, entry, st, columns) {
  const c = st.colors;
  const grid = make(doc, "div", { display: "grid", "grid-template-columns": `repeat(${columns}, auto)`, "column-gap": "14px", "row-gap": "1px", "justify-content": "start" }, parent);
  for (const cell of entry.text.cells) {
    const item = make(doc, "div", { display: "block", "white-space": "pre" }, grid);
    text(doc, item, `${cell.label} `, c.mutedText);
    text(doc, item, cell.value, c.text);
  }
}
function changeLine(doc, parent, entry, st, extra = {}) {
  const ch = entry.text.change;
  if (!ch) return;
  text(doc, parent, ch.text, ARROW_DIR_COLOR(st.colors, ch.dir), { "font-weight": "600", ...extra });
}
function renderCard(doc, card, info, mode, st, format) {
  card.textContent = "";
  const c = st.colors;
  if (format) {
    const out = format(info);
    const lines = typeof out === "string" ? out.split("\n") : out;
    for (const line of lines) make(doc, "div", { display: "block", "white-space": "pre" }, card).textContent = line;
    return;
  }
  if (mode === "magnifier") {
    renderStrip(doc, card, info, st);
    return;
  }
  const compact = mode === "tracking";
  make(doc, "div", { display: "block", color: c.mutedText, "font-weight": "500", "white-space": "nowrap" }, card).textContent = info.stamp;
  info.entries.forEach((entry, i) => {
    const block = make(doc, "div", { display: "block", "margin-top": i === 0 ? "4px" : "8px" }, card);
    const head = make(doc, "div", { display: "flex", "align-items": "center", "white-space": "nowrap", "justify-content": "space-between", gap: "12px" }, block);
    const left = make(doc, "span", { display: "inline-flex", "align-items": "center", font: "inherit" }, head);
    dotEl(doc, left, entry.color);
    text(doc, left, entry.title, c.text, { "font-weight": "600" });
    if (entry.readout !== null) {
      text(doc, head, entry.readout, c.text, { "font-weight": "600" });
      return;
    }
    if (entry.text.kind === "value") text(doc, head, entry.text.value, c.text, { "font-weight": "600" });
    if (entry.text.kind === "ohlc") cellsGrid(doc, block, entry, st, compact ? 4 : 2);
    if (entry.text.change) {
      const line = make(doc, "div", { display: "block", "white-space": "nowrap", "margin-top": entry.text.kind === "ohlc" ? "3px" : "1px" }, block);
      changeLine(doc, line, entry, st);
    }
  });
}
function renderStrip(doc, card, info, st) {
  const c = st.colors;
  css(card, { display: "flex", "align-items": "center", gap: "22px", "flex-wrap": "nowrap", overflow: "hidden" });
  info.entries.forEach((entry, i) => {
    const lead = i === 0;
    const block = make(doc, "div", { display: "flex", "flex-direction": "column", "flex-shrink": "0" }, card);
    const top = make(doc, "div", { display: "flex", "align-items": "center", "white-space": "nowrap" }, block);
    if (lead) text(doc, top, `${info.stamp}   ${entry.title}`, c.mutedText, { "font-weight": "500" });
    else {
      dotEl(doc, top, entry.color);
      text(doc, top, entry.title, c.mutedText, { "font-weight": "500" });
    }
    const big = make(doc, "div", { display: "flex", "align-items": "baseline", gap: "10px", "white-space": "nowrap" }, block);
    text(doc, big, entry.readout ?? entry.text.value, c.text, { "font-size": lead ? "24px" : "16px", "font-weight": "600", "line-height": lead ? "30px" : "20px" });
    if (lead) changeLine(doc, big, entry, st);
    if (lead && entry.text.kind === "ohlc") {
      const cells = make(doc, "div", { display: "flex", gap: "14px", "white-space": "nowrap", "flex-shrink": "0" }, card);
      for (const cell of entry.text.cells) {
        const col = make(doc, "div", { display: "flex", "flex-direction": "column" }, cells);
        text(doc, col, cell.label, c.mutedText, { "font-weight": "500" });
        text(doc, col, cell.value, c.text);
      }
    }
  });
}
function createTooltip(chart, options = {}) {
  let opts = { mode: "floating", ...options };
  const checkMode = (m) => {
    if (m !== "floating" && m !== "tracking" && m !== "magnifier") throw new TypeError('Chartist Lite: tooltip "mode" must be "floating", "tracking" or "magnifier"');
  };
  checkMode(opts.mode);
  const ui = useChartUi(chart);
  const dom = createHost(chart, "tooltip", false, 4);
  const doc = dom.doc;
  const win = doc.defaultView;
  const card = make(doc, "div", {
    position: "absolute",
    left: "0",
    top: "0",
    display: "none",
    "pointer-events": "none",
    "white-space": "nowrap",
    "user-select": "none",
    "-webkit-user-select": "none",
    "will-change": "transform"
  }, dom.root);
  card.setAttribute("aria-hidden", "true");
  const dot = make(doc, "div", { position: "absolute", left: "0", top: "0", display: "none", "pointer-events": "none", width: "12px", height: "12px", "border-radius": "6px" }, dom.root);
  dot.setAttribute("aria-hidden", "true");
  let shown = false;
  let lastKey = "";
  let size = { w: 0, h: 0 };
  let touchX = null;
  let primHost = null;
  const kinds = /* @__PURE__ */ new WeakMap();
  const kindOf = (s) => {
    const rows = s.data();
    const hit = kinds.get(rows);
    if (hit && hit.n === rows.length) return hit.kind;
    const kind = rows.length ? kindOfRows(rows, chart.timeScale().isOrdinal?.()) : "daily";
    kinds.set(rows, { n: rows.length, kind });
    return kind;
  };
  const picked = () => opts.series ? [...opts.series].filter((s) => s.options().visible) : allSeries(chart).filter((s) => {
    const o = s.options();
    return o.visible && (!!o.title || !!readoutOf(s));
  });
  const rowOf = (s, seconds, rep) => {
    const rows = s.data();
    const i = rowIndexAt(rows, seconds);
    return i < 0 || !rep ? i : i + rep < rows.length && timeToSeconds(rows[i + rep].time) === seconds ? i + rep : i;
  };
  const repOf = (time, l) => Math.max(0, l - Math.round(chart.timeScale().timeToLogical(time) ?? l));
  const info = (time, st, rep = 0) => {
    const seconds = timeToSeconds(time);
    const entries = [];
    let lead = null;
    for (const s of picked()) {
      const rows = s.data();
      const idx = rowOf(s, seconds, rep);
      if (idx < 0) continue;
      const row = rows[idx];
      const prev = idx > 0 ? rows[idx - 1] : null;
      const ro = readoutOf(s);
      const o = s.options();
      const fmt = formatterFor(chart, s);
      const bar = describeBar(row, prev, fmt);
      const dir = bar.change ? bar.change.dir : 0;
      const color = ro ? ro.color : bar.kind === "ohlc" ? dir < 0 ? st.colors.down : st.colors.up : o.color ?? st.colors.line;
      entries.push({ title: o.title || ro?.title || s.seriesType(), color, text: bar, readout: ro ? ro.text(seconds) : null });
      lead ?? (lead = s);
    }
    if (!entries.length || !lead) return null;
    return { time, stamp: stampText(chart, time, kindOf(lead)), entries };
  };
  const hide = () => {
    if (!shown) return;
    shown = false;
    lastKey = "";
    css(card, { display: "none" });
    css(dot, { display: "none" });
  };
  const show = (time, l, p, touch) => {
    const st = { colors: ui.state().colors, ui: ui.state() };
    const rep = repOf(time, l);
    const data = info(time, st, rep);
    if (!data) {
      hide();
      return;
    }
    const plot = ui.state().plot;
    const mode = opts.mode;
    const key = JSON.stringify([data.stamp, data.entries.map((e) => [e.title, e.color, e.text, e.readout]), mode, st.colors.background, st.colors.text, !!opts.format, opts.format ? opts.format(data) : 0]);
    if (key !== lastKey || !shown) {
      lastKey = key;
      const c = st.colors;
      css(card, {
        display: mode === "magnifier" ? "flex" : "block",
        font: `400 ${ui.state().fontSize}px/${Math.round(ui.state().fontSize * 1.4)}px ${ui.state().fontFamily}`,
        color: c.text,
        "font-variant-numeric": "tabular-nums",
        direction: "ltr",
        "text-align": "left",
        "box-sizing": "border-box",
        background: withAlpha(c.background, mode === "magnifier" ? 1 : 0.96),
        border: mode === "magnifier" ? "0" : `1px solid ${c.paneSeparator}`,
        "border-bottom": mode === "magnifier" ? `1px solid ${c.paneSeparator}` : `1px solid ${c.paneSeparator}`,
        "border-radius": mode === "magnifier" ? "0" : "10px",
        "box-shadow": mode === "magnifier" ? "none" : ui.state().dark ? "0 6px 20px rgba(0,0,0,0.5)" : "0 6px 20px rgba(0,0,0,0.12)",
        padding: mode === "magnifier" ? "6px 14px" : mode === "tracking" ? "6px 9px" : "8px 11px",
        width: mode === "magnifier" ? `${Math.round(plot.width)}px` : "max-content",
        "min-width": mode === "floating" ? "168px" : "0"
      });
      renderCard(doc, card, data, mode, st, opts.format);
      shown = true;
      size = { w: card.offsetWidth, h: card.offsetHeight };
    }
    const bounds = { w: dom.host.parentElement?.clientWidth ?? plot.x + plot.width, h: dom.host.parentElement?.clientHeight ?? plot.height };
    let at;
    let dotAt = null;
    if (mode === "magnifier") at = { x: plot.x, y: plot.y };
    else if (mode === "floating") at = placeFloating(p, size, bounds, touch ? 28 : 14, touch);
    else {
      const lead = picked().find((s) => rowOf(s, timeToSeconds(time), rep) >= 0);
      const bx = barX(l);
      const row = lead ? lead.data()[rowOf(lead, timeToSeconds(time), rep)] : null;
      const top = lead ? paneTopOf(chart, lead.paneIndex()) : 0;
      const yOf = (v) => {
        const y = lead ? lead.priceToCoordinate(v) : null;
        return y === null ? null : top + y;
      };
      const hi = row ? yOf(typeof row.high === "number" ? row.high : numberOf(row)) : null;
      const lo = row ? yOf(typeof row.low === "number" ? row.low : numberOf(row)) : null;
      const mark = row ? yOf(numberOf(row)) : null;
      if (bx === null || hi === null || lo === null) at = placeFloating(p, size, bounds, 14, false);
      else {
        const t = placeTracking(bx, Math.min(hi, lo), Math.max(hi, lo), size, { x: plot.x, width: plot.width, height: plot.y + plot.height }, 16);
        at = t;
        if (mark !== null) dotAt = { x: bx, y: mark };
      }
    }
    css(card, { transform: `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px)` });
    if (dotAt) {
      const c = st.colors;
      css(dot, {
        display: "block",
        transform: `translate(${Math.round(dotAt.x - 6)}px, ${Math.round(dotAt.y - 6)}px)`,
        background: data.entries[0].color,
        border: `2px solid ${c.background}`,
        "box-shadow": `0 0 0 1px ${data.entries[0].color}`
      });
    } else css(dot, { display: "none" });
  };
  const fromCrosshair = (params) => {
    if (touchX !== null) return;
    if (params.time === void 0 || !params.point) {
      hide();
      return;
    }
    const plot = ui.state().plot;
    show(params.time, params.logical ?? 0, { x: plot.x + params.point.x, y: paneTopOf(chart, params.paneIndex ?? 0) + params.point.y }, false);
  };
  chart.subscribeCrosshairMove(fromCrosshair);
  const root = chart.element();
  const MOVE_SLOP = 8;
  let press = null;
  const barX = (l) => {
    const x = chart.timeScale().logicalToCoordinate(l);
    return x === null ? null : x + ui.state().plot.x;
  };
  const clearPress = () => {
    if (press && press.timer) win.clearTimeout(press.timer);
    press = null;
  };
  const endTouch = () => {
    touchX = null;
    hide();
    primHost?.requestOverlay?.();
  };
  const touchShow = (cx, cy) => {
    const r = root.getBoundingClientRect();
    const x = cx - r.left;
    const y = cy - r.top;
    const plot = ui.state().plot;
    if (x < plot.x || x > plot.x + plot.width) {
      endTouch();
      return;
    }
    const time = chart.timeScale().coordinateToTime(x - plot.x);
    const l = Math.round(chart.timeScale().coordinateToLogical(x - plot.x) ?? 0);
    if (time === null) {
      endTouch();
      return;
    }
    touchX = barX(l);
    primHost?.requestOverlay?.();
    show(time, l, { x, y }, true);
  };
  const onDown = (e) => {
    if (e.pointerType !== "touch" || !e.isTrusted) return;
    if (press) {
      const was = press.active;
      clearPress();
      if (was) endTouch();
      return;
    }
    const id = e.pointerId;
    press = { id, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, timer: 0, active: false };
  };
  const onMove = (e) => {
    if (!press || e.pointerId !== press.id || !e.isTrusted) return;
    press.x = e.clientX;
    press.y = e.clientY;
    if (press.active) touchShow(e.clientX, e.clientY);
    else if (Math.hypot(e.clientX - press.sx, e.clientY - press.sy) > MOVE_SLOP) clearPress();
  };
  const onUp = (e) => {
    if (!e.isTrusted || !press || e.pointerId !== press.id) return;
    const was = press.active;
    clearPress();
    if (was) endTouch();
  };
  const onTouchMove = (e) => {
    if (press?.active && e.cancelable) e.preventDefault();
  };
  const listeners = [
    ["pointerdown", onDown, { passive: true }],
    ["pointermove", onMove, { passive: true }],
    ["pointerup", onUp, { passive: true }],
    ["pointercancel", onUp, { passive: true }],
    ["touchmove", onTouchMove, { passive: false }]
  ];
  for (const [t, fn, o] of listeners) root.addEventListener(t, fn, o);
  const removeLongPress = chart.addPointerHandler({
    longPress: () => {
      if (!press || press.active) return false;
      press.active = true;
      touchShow(press.x, press.y);
      return true;
    },
    pointerUp: () => {
      if (press?.active) {
        clearPress();
        endTouch();
      }
    }
  });
  const prim = {
    zOrder: "top",
    attached(h) {
      primHost = h;
    },
    detached() {
      primHost = null;
    },
    drawOverlay(s) {
      if (touchX === null) return;
      const { ctx, pane } = s;
      ctx.save();
      ctx.strokeStyle = s.colors.crosshair;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      const x = Math.round(touchX) + 0.5;
      ctx.moveTo(x, pane.y);
      ctx.lineTo(x, pane.y + pane.height);
      ctx.stroke();
      ctx.restore();
    }
  };
  chart.attachPrimitive(prim);
  return removable({
    applyOptions(patch) {
      if (patch.mode !== void 0) checkMode(patch.mode);
      opts = { ...opts, ...patch };
      lastKey = "";
      hide();
    },
    options: () => ({ ...opts })
  }, () => {
    chart.unsubscribeCrosshairMove(fromCrosshair);
    for (const [t, fn, o] of listeners) root.removeEventListener(t, fn, o);
    removeLongPress();
    clearPress();
    try {
      chart.detachPrimitive(prim);
    } catch {
    }
    dom.destroy();
    ui.release();
  });
}

// src/plugins/extras/watermark.ts
var POSITIONS = ["center", "top-left", "top-right", "bottom-left", "bottom-right"];
var EDGE = 16;
function placeBlock(position, w, h, pane) {
  switch (position) {
    case "top-left":
      return { x: EDGE, y: EDGE };
    case "top-right":
      return { x: pane.width - w - EDGE, y: EDGE };
    case "bottom-left":
      return { x: EDGE, y: pane.height - h - EDGE };
    case "bottom-right":
      return { x: pane.width - w - EDGE, y: pane.height - h - EDGE };
    default:
      return { x: (pane.width - w) / 2, y: (pane.height - h) / 2 };
  }
}
function fitFontSize(size, measured, max) {
  if (!(measured > max) || !(max > 0)) return size;
  return Math.max(10, Math.floor(size * max / measured));
}
function merge(base, patch) {
  const out = { ...base, ...patch };
  if (typeof out.text !== "string") throw new TypeError('Chartist Lite: watermark "text" must be a string');
  if (!POSITIONS.includes(out.position)) throw new TypeError('Chartist Lite: watermark "position" must be "center", "top-left", "top-right", "bottom-left" or "bottom-right"');
  if (!(out.opacity >= 0 && out.opacity <= 1)) throw new TypeError('Chartist Lite: watermark "opacity" must be between 0 and 1');
  if (!(out.fontSize > 0) || !Number.isFinite(out.fontSize)) throw new TypeError('Chartist Lite: watermark "fontSize" must be a number above 0');
  return out;
}
function createWatermark(chart, options) {
  let opts = merge({ text: "", position: "center", opacity: 0.08, fontSize: 56 }, options);
  let host = null;
  const prim = {
    zOrder: "bottom",
    attached(h) {
      host = h;
    },
    detached() {
      host = null;
    },
    draw(s) {
      const lines = [opts.text, ...opts.lines ?? []].filter(Boolean);
      if (!lines.length) return;
      const { ctx, pane } = s;
      const place = pane.width - EDGE * 2;
      ctx.save();
      ctx.globalAlpha = opts.opacity;
      ctx.fillStyle = opts.color ?? s.colors.text;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      let size = opts.fontSize;
      ctx.font = `700 ${size}px ${s.fontFamily}`;
      size = fitFontSize(size, ctx.measureText(lines[0]).width, place);
      const small = Math.max(12, Math.round(size * 0.4));
      const widths = [];
      const heights = [];
      lines.forEach((l, i) => {
        const px = i === 0 ? size : small;
        ctx.font = `${i === 0 ? 700 : 600} ${px}px ${s.fontFamily}`;
        widths.push(ctx.measureText(l).width);
        heights.push(Math.round(px * 1.25));
      });
      const w = Math.max(...widths);
      const h = heights.reduce((a, b) => a + b, 0);
      const at = placeBlock(opts.position, w, h, pane);
      let y = pane.y + at.y;
      lines.forEach((l, i) => {
        const px = i === 0 ? size : small;
        ctx.font = `${i === 0 ? 700 : 600} ${px}px ${s.fontFamily}`;
        const align = opts.position === "center" ? (w - widths[i]) / 2 : opts.position.endsWith("right") ? w - widths[i] : 0;
        ctx.fillText(l, pane.x + at.x + align, y + heights[i] / 2);
        y += heights[i];
      });
      ctx.restore();
    }
  };
  chart.attachPrimitive(prim);
  return removable({
    applyOptions(patch) {
      opts = merge(opts, patch);
      host?.requestUpdate();
    },
    options: () => ({ ...opts })
  }, () => {
    try {
      chart.detachPrimitive(prim);
    } catch {
    }
  });
}
function createImageWatermark(chart, options) {
  let opts = { position: "bottom-right", opacity: 0.35, width: 120, ...options };
  let host = null;
  let img = null;
  let removed = false;
  const load = (src) => {
    if (typeof src !== "string") {
      img = src;
      return;
    }
    const win = chart.element().ownerDocument.defaultView;
    if (!win) return;
    const el = new win.Image();
    el.crossOrigin = "anonymous";
    el.onload = () => {
      if (!removed) {
        img = el;
        host?.requestUpdate();
      }
    };
    el.src = src;
  };
  load(opts.image);
  const size = (i) => {
    const a = i;
    return { w: a.naturalWidth || a.width || 1, h: a.naturalHeight || a.height || 1 };
  };
  const prim = {
    zOrder: "bottom",
    attached(h) {
      host = h;
    },
    detached() {
      host = null;
    },
    draw(s) {
      if (!img) return;
      const n = size(img);
      const w = Math.min(opts.width, s.pane.width - EDGE * 2);
      const h = w * n.h / n.w;
      const at = placeBlock(opts.position, w, h, s.pane);
      s.ctx.save();
      s.ctx.globalAlpha = opts.opacity;
      s.ctx.drawImage(img, s.pane.x + at.x, s.pane.y + at.y, w, h);
      s.ctx.restore();
    }
  };
  chart.attachPrimitive(prim);
  return removable({
    applyOptions(patch) {
      opts = { ...opts, ...patch };
      if (patch.image !== void 0) load(patch.image);
      host?.requestUpdate();
    }
  }, () => {
    removed = true;
    try {
      chart.detachPrimitive(prim);
    } catch {
    }
  });
}

// src/plugins/extras/realtime-button.ts
function newestBarHidden(scrollPosition) {
  return scrollPosition < -0.5;
}
var SIZE = 36;
function createGoToRealtimeButton(chart, options = {}) {
  let opts = { right: 12, bottom: 12, label: "Go to the latest bar", ...options };
  const ui = useChartUi(chart);
  const dom = createHost(chart, "realtime-button", true, 3);
  const btn = make(dom.doc, "button", {
    position: "absolute",
    left: "0",
    top: "0",
    width: `${SIZE}px`,
    height: `${SIZE}px`,
    "border-radius": `${SIZE / 2}px`,
    display: "flex",
    "align-items": "center",
    "justify-content": "center",
    cursor: "pointer",
    "pointer-events": "auto",
    appearance: "none",
    "-webkit-appearance": "none",
    opacity: "0",
    visibility: "hidden",
    "touch-action": "manipulation"
  }, dom.root);
  btn.type = "button";
  btn.appendChild(iconEl(dom.doc, "M5 6l6 6-6 6M12 6l6 6-6 6M20.5 5v14", 18, 2));
  btn.setAttribute("aria-label", opts.label);
  btn.title = opts.label;
  focusRing(btn, () => ui.state().colors.focusRing);
  let colorKey = "";
  let shown = false;
  const paintTheme = () => {
    const s = ui.state();
    if (colorKey === s.colors.background + s.colors.text) return;
    colorKey = s.colors.background + s.colors.text;
    css(btn, { ...surfaceStyle(s), color: s.colors.text });
  };
  const sync = () => {
    const s = ui.state();
    paintTheme();
    const want = !chart.timeScale().isAtRealTime() && s.plot.width > SIZE * 3;
    const x = Math.round(s.plot.x + s.plot.width - SIZE - opts.right);
    const y = Math.round(s.plot.y + s.plot.height - SIZE - opts.bottom);
    css(btn, { transform: `translate(${x}px, ${y}px)` });
    if (want === shown) return;
    shown = want;
    const motion = !reducedMotion(chart);
    css(btn, {
      opacity: want ? "1" : "0",
      visibility: want ? "visible" : "hidden",
      transition: motion ? `opacity 140ms ease-out, visibility 0s linear ${want ? "0s" : "140ms"}` : "none"
    });
  };
  const onClick = () => {
    chart.timeScale().scrollToRealTime();
    chart.element().focus({ preventScroll: true });
  };
  btn.addEventListener("click", onClick);
  const off = ui.onFrame(sync);
  sync();
  return removable({
    applyOptions(patch) {
      opts = { ...opts, ...patch };
      btn.setAttribute("aria-label", opts.label);
      btn.title = opts.label;
      sync();
    },
    visible: () => shown
  }, () => {
    off();
    btn.removeEventListener("click", onClick);
    dom.destroy();
    ui.release();
  });
}

// src/plugins/extras/range.ts
var RANGE_KEYS = ["1D", "5D", "1M", "3M", "6M", "YTD", "1Y", "5Y", "All"];
var isLeapYear = (y) => y % 4 === 0 && y % 100 !== 0 || y % 400 === 0;
function daysInMonth(year, month) {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}
function civilOfDay(dayNum) {
  const k = civilKeyFromDays(dayNum);
  return { year: Math.floor(k / 1e4), month: Math.floor(k / 100) % 100, day: k % 100 };
}
function addMonths(c, n) {
  const total = c.year * 12 + (c.month - 1) + n;
  const year = Math.floor(total / 12);
  const month = total - year * 12 + 1;
  return { year, month, day: Math.min(c.day, daysInMonth(year, month)) };
}
function rangeStartDay(key, lastDay) {
  const span = parseSpan(key);
  return span ? spanStartDay(span, lastDay) : null;
}
var zoneMidnightSeconds = (zone, dayNum) => localMidnight(zone, dayNum);
function resolveRange(key, first, last, zone, businessDay) {
  if (key === "All") return { from: first, to: last, clamped: false };
  const z = businessDay ? "UTC" : zone;
  const lastDay = businessDay ? Math.floor(last / 86400) : zoneDayNumber(z, last * 1e3);
  const startDay = rangeStartDay(key, lastDay);
  const start = businessDay ? startDay * 86400 : zoneMidnightSeconds(z, startDay);
  return start <= first ? { from: first, to: last, clamped: start < first } : { from: start, to: last, clamped: false };
}
function logicalRangeFor(fromLogical, lastLogical, rightOffset, minBars = 5) {
  let from = Math.max(0, Math.ceil(fromLogical - 1e-9));
  if (lastLogical - from + 1 < minBars) from = Math.max(0, lastLogical - minBars + 1);
  return { from: from - 0.5, to: lastLogical + rightOffset };
}

// src/plugins/extras/range-switcher.ts
var KEY_W = 38;
var KEY_H = 28;
var PAD = 2;
function checkRanges(r) {
  if (!Array.isArray(r) || r.length === 0) throw new TypeError('Chartist Lite: range switcher "ranges" needs at least one key');
  for (const k of r) if (!RANGE_KEYS.includes(k)) throw new TypeError(`Chartist Lite: unknown range "${k}"; use ${RANGE_KEYS.join(", ")}`);
  if (new Set(r).size !== r.length) throw new TypeError('Chartist Lite: range switcher "ranges" has a repeated key');
}
function nextIndex(key, index, n) {
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return (index + 1) % n;
    case "ArrowLeft":
    case "ArrowUp":
      return (index - 1 + n) % n;
    case "Home":
      return 0;
    case "End":
      return n - 1;
    default:
      return -1;
  }
}
function switcherColors(ui) {
  const c = ui.colors;
  const track = mixColors(c.background, c.text, ui.dark ? 0.14 : 0.07);
  const thumb = ui.dark ? mixColors(c.background, c.text, 0.28) : c.background;
  return { track, thumb, label: mixColors(c.text, track, 0.2), selected: c.text };
}
function createRangeSwitcher(chart, options = {}) {
  let opts = { ranges: RANGE_KEYS, position: "bottom-left", label: "Visible range", ...options };
  checkRanges(opts.ranges);
  const ui = useChartUi(chart);
  const inline = !!opts.container;
  const dom = createHost(chart, "range-switcher", true, 3, { parent: opts.container, inline });
  const doc = dom.doc;
  let big = false;
  try {
    big = !!doc.defaultView?.matchMedia?.("(pointer: coarse)").matches;
  } catch {
  }
  const ITEM_W = big ? 44 : KEY_W;
  const ITEM_H = big ? 44 : KEY_H;
  const group = make(doc, "div", {
    position: inline ? "relative" : "absolute",
    left: "0",
    top: "0",
    display: "flex",
    padding: `${PAD}px`,
    "border-radius": "999px",
    "pointer-events": "auto",
    "flex-wrap": "nowrap",
    "overflow-x": "auto",
    "overflow-y": "hidden",
    "scrollbar-width": "none",
    "max-width": "100%"
  }, dom.root);
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-label", opts.label);
  const inner = make(doc, "div", { position: "relative", display: "flex", "flex-shrink": "0" }, group);
  const thumb = make(doc, "div", { position: "absolute", left: "0", top: "0", width: `${ITEM_W}px`, height: `${ITEM_H}px`, "border-radius": "999px", opacity: "0", "pointer-events": "none" }, inner);
  thumb.setAttribute("aria-hidden", "true");
  let buttons = [];
  let selected = null;
  let expected = null;
  let styleKey = "";
  const paint = () => {
    const s = ui.state();
    const col = switcherColors(s);
    const k = `${col.track}|${col.thumb}|${selected}|${opts.position}|${s.plot.x}|${s.plot.y}|${s.plot.width}|${s.plot.height}`;
    if (k === styleKey) return;
    styleKey = k;
    css(group, { background: col.track, ...inline ? {} : { "max-width": `${Math.max(120, Math.floor(s.plot.width - 16))}px` } });
    css(thumb, {
      background: col.thumb,
      "box-shadow": s.dark ? "0 1px 3px rgba(0,0,0,0.5)" : "0 1px 3px rgba(0,0,0,0.2), 0 0 0 0.5px rgba(0,0,0,0.04)"
    });
    buttons.forEach((b, i) => {
      const on = opts.ranges[i] === selected;
      css(b, { color: on ? col.selected : col.label, "font-weight": on ? "600" : "500" });
    });
    if (!inline) {
      const w = group.offsetWidth || opts.ranges.length * ITEM_W + PAD * 2;
      const h = ITEM_H + PAD * 2;
      const m = 8;
      const x = opts.position.endsWith("right") ? s.plot.x + s.plot.width - w - m : s.plot.x + m;
      const y = opts.position.startsWith("top") ? s.plot.y + m : s.plot.y + s.plot.height - h - m;
      css(group, { transform: `translate(${Math.round(x)}px, ${Math.round(y)}px)` });
    }
  };
  const moveThumb = (animate) => {
    const i = selected === null ? -1 : opts.ranges.indexOf(selected);
    css(thumb, {
      opacity: i < 0 ? "0" : "1",
      transform: `translateX(${Math.max(0, i) * ITEM_W}px)`,
      transition: animate && !reducedMotion(chart) ? "transform 180ms cubic-bezier(0.3, 0.7, 0.2, 1), opacity 120ms" : "none"
    });
    buttons.forEach((b, j) => {
      b.setAttribute("aria-checked", String(j === i));
      b.tabIndex = i < 0 ? j === 0 ? 0 : -1 : j === i ? 0 : -1;
    });
    styleKey = "";
    paint();
  };
  const build = () => {
    for (const b of buttons) b.remove();
    buttons = opts.ranges.map((key, i) => {
      const b = make(doc, "button", {
        position: "relative",
        width: `${ITEM_W}px`,
        height: `${ITEM_H}px`,
        "border-radius": "999px",
        cursor: "pointer",
        appearance: "none",
        "-webkit-appearance": "none",
        font: `500 12px/${ITEM_H}px ${ui.state().fontFamily}`,
        "text-align": "center",
        "font-variant-numeric": "tabular-nums",
        "flex-shrink": "0",
        "touch-action": "manipulation",
        "user-select": "none",
        "-webkit-user-select": "none"
      }, inner);
      b.type = "button";
      b.textContent = key;
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", "false");
      focusRing(b, () => ui.state().colors.focusRing);
      b.addEventListener("click", () => choose(i, true));
      b.addEventListener("keydown", (e) => {
        const next = nextIndex(e.key, i, opts.ranges.length);
        if (next < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        buttons[next].focus();
        choose(next, true);
      });
      return b;
    });
    moveThumb(false);
  };
  const apply = (key) => {
    const ts = chart.timeScale();
    const vr = ts.getVisibleLogicalRange();
    if (!vr) return null;
    const lastLogical = vr.to - ts.scrollPosition();
    const firstTime = ts.logicalToTime(0);
    const lastTime = ts.logicalToTime(lastLogical);
    if (firstTime === null || lastTime === null) return null;
    const visible = ts.getVisibleRange();
    const businessDay = visible ? typeof visible.to !== "number" : lastTime % 86400 === 0 && firstTime % 86400 === 0;
    const r = resolveRange(key, firstTime, lastTime, zoneOf(chart), businessDay);
    if (key === "All") ts.fitContent();
    else ts.setVisibleSpan(key);
    const after = ts.getVisibleLogicalRange();
    if (after) expected = { sp: ts.scrollPosition(), width: after.to - after.from };
    return { key, ...r };
  };
  const choose = (i, user) => {
    const key = opts.ranges[i];
    const res = apply(key);
    if (!res) return;
    selected = key;
    moveThumb(true);
    if (user) opts.onChange?.(key, res);
  };
  const onFrame = () => {
    if (selected !== null && expected) {
      const ts = chart.timeScale();
      const vr = ts.getVisibleLogicalRange();
      if (vr && (Math.abs(ts.scrollPosition() - expected.sp) > 0.75 || Math.abs(vr.to - vr.from - expected.width) > 1.5)) {
        selected = null;
        expected = null;
        moveThumb(true);
      }
    }
    paint();
  };
  const off = ui.onFrame(onFrame);
  build();
  return removable({
    select(key) {
      if (key === null) {
        selected = null;
        expected = null;
        moveThumb(true);
        return;
      }
      const i = opts.ranges.indexOf(key);
      if (i < 0) throw new TypeError(`Chartist Lite: range "${key}" is not in this switcher`);
      choose(i, false);
    },
    selected: () => selected,
    applyOptions(patch) {
      if (patch.ranges) checkRanges(patch.ranges);
      opts = { ...opts, ...patch };
      group.setAttribute("aria-label", opts.label);
      if (patch.ranges) {
        if (selected && !opts.ranges.includes(selected)) selected = null;
        build();
      }
      styleKey = "";
      paint();
    }
  }, () => {
    off();
    dom.destroy();
    ui.release();
  });
}

// src/plugins/extras/alerts.ts
function crossings(prev, next, levels) {
  if (prev === null || !Number.isFinite(prev) || !Number.isFinite(next) || prev === next) return [];
  const up = next > prev;
  const hit = [];
  for (const l of levels) {
    if (up ? prev < l.price && next >= l.price : prev > l.price && next <= l.price) hit.push({ id: l.id, price: l.price, direction: up ? "up" : "down" });
  }
  hit.sort((a, b) => up ? a.price - b.price : b.price - a.price);
  return hit.map((h) => ({ id: h.id, direction: h.direction }));
}
function snapPrice(price, minMove, precision) {
  if (!(minMove > 0)) return Number(price.toFixed(precision));
  return Number((Math.round(price / minMove) * minMove).toFixed(Math.max(0, Math.min(10, precision))));
}
function nearestLine(lines, y, tolerance) {
  let best = null;
  let dist = tolerance + 1e-9;
  for (const l of lines) {
    const d = Math.abs(l.y - y);
    if (d <= dist) {
      dist = d;
      best = l.id;
    }
  }
  return best;
}
var ALERTS_FORMAT = "chartist-lite-alerts";
function cleanAlert(a) {
  const out = { id: a.id, price: a.price, triggered: a.triggered };
  if (a.triggered) {
    if (a.direction === "up" || a.direction === "down") out.direction = a.direction;
    if (typeof a.value === "number" && Number.isFinite(a.value)) out.value = a.value;
    if (typeof a.time === "number" && Number.isFinite(a.time)) out.time = a.time;
  }
  return out;
}
function alertsToJSON(alerts) {
  return JSON.stringify({ format: ALERTS_FORMAT, version: 1, alerts: alerts.map(cleanAlert) });
}
function alertsFromJSON(json) {
  let data = json;
  if (typeof json === "string") {
    try {
      data = JSON.parse(json);
    } catch {
      throw new TypeError("Chartist Lite: importJSON needs valid JSON text");
    }
  }
  const d = data;
  if (!d || typeof d !== "object" || d.format !== ALERTS_FORMAT) throw new TypeError(`Chartist Lite: importJSON expects "format": "${ALERTS_FORMAT}"`);
  if (d.version !== 1) throw new TypeError('Chartist Lite: importJSON supports "version": 1');
  if (!Array.isArray(d.alerts)) throw new TypeError('Chartist Lite: importJSON needs an "alerts" array');
  const seen = /* @__PURE__ */ new Set();
  return d.alerts.map((a, i) => {
    const r = a;
    if (!r || typeof r !== "object") throw new TypeError(`Chartist Lite: alert ${i} is not an object`);
    if (typeof r.id !== "string" || r.id === "") throw new TypeError(`Chartist Lite: alert ${i} needs a text "id"`);
    if (seen.has(r.id)) throw new TypeError(`Chartist Lite: alert id "${r.id}" appears twice`);
    seen.add(r.id);
    if (typeof r.price !== "number" || !Number.isFinite(r.price)) throw new TypeError(`Chartist Lite: alert "${r.id}" needs a finite "price"`);
    return cleanAlert({ ...r, id: r.id, price: r.price, triggered: r.triggered === true });
  });
}
function layoutAlertChips(lines, o) {
  const h = o.height;
  const gap = o.gap ?? 2;
  const step = h + gap;
  const blocked = [...o.obstacles ?? []].map((b) => ({ y0: Math.min(b.y0, b.y1) - gap, y1: Math.max(b.y0, b.y1) + gap })).sort((a, b) => a.y0 - b.y0);
  const free = [];
  let at = o.top;
  for (const b of blocked) {
    if (b.y0 - at >= h) free.push({ lo: at, hi: b.y0 });
    at = Math.max(at, b.y1);
  }
  if (o.bottom - at >= h) free.push({ lo: at, hi: o.bottom });
  if (!free.length) free.push({ lo: o.top, hi: Math.max(o.top + h, o.bottom) });
  const sorted = lines.map((l, i) => ({ l, i })).filter((x) => Number.isFinite(x.l.y)).sort((a, b) => a.l.y - b.l.y || a.i - b.i);
  const per = free.map(() => []);
  for (const { l } of sorted) {
    let best = 0, dist = Infinity;
    free.forEach((f, k) => {
      const d = l.y < f.lo ? f.lo - l.y : l.y > f.hi ? l.y - f.hi : 0;
      if (d < dist) {
        dist = d;
        best = k;
      }
    });
    per[best].push({ ids: [l.id], line: l.y, n: 1 });
  }
  const out = [];
  free.forEach((f, k) => {
    let items = per[k];
    if (!items.length) return;
    const cap = Math.max(1, Math.floor((f.hi - f.lo + gap) / step));
    const maxStack = Math.max(1, Math.min(o.maxStack ?? 5, cap));
    for (; ; ) {
      const blocks = [];
      const place = (b) => {
        const size = b.items.length * step - gap;
        let sum2 = 0;
        b.items.forEach((it, j) => {
          sum2 += it.line - h / 2 - j * step;
        });
        b.top = Math.max(f.lo, Math.min(f.hi - size, sum2 / b.items.length));
      };
      for (const it of items) {
        const b = { items: [it], top: 0 };
        place(b);
        blocks.push(b);
        while (blocks.length > 1) {
          const last = blocks[blocks.length - 1], prev = blocks[blocks.length - 2];
          if (last.top >= prev.top + prev.items.length * step) break;
          blocks.pop();
          prev.items = prev.items.concat(last.items);
          place(prev);
        }
      }
      const big = blocks.find((b) => b.items.length > maxStack);
      if (!big) {
        for (const b of blocks) b.items.forEach((it, j) => out.push({ ids: it.ids, y: b.top + j * step + h / 2, line: it.line }));
        return;
      }
      const n = big.items.reduce((a, it) => a + it.n, 0);
      const group = { ids: big.items.flatMap((it) => it.ids), line: big.items.reduce((a, it) => a + it.line * it.n, 0) / n, n };
      const first = items.indexOf(big.items[0]);
      items = [...items.slice(0, first), group, ...items.slice(first + big.items.length)];
    }
  });
  return out.sort((a, b) => a.y - b.y);
}
var CHIP_H = 22;
var BELL = "M12 3.5a5 5 0 0 0-5 5v3.2c0 1.3-.5 2.3-1.4 3.3h12.8c-.9-1-1.4-2-1.4-3.3V8.5a5 5 0 0 0-5-5zM10 18.5a2 2 0 0 0 4 0";
var PLUS_X = 24;
var PLUS_R = 11;
var LINE_HIT = 5;
function createPriceAlerts(chart, series, options = {}) {
  let opts = { removeOnTrigger: false, addButton: true, watch: true, ...options };
  let list = [];
  let counter = 0;
  let selected = null;
  let host = null;
  let hover = null;
  let drag = null;
  let cursor = null;
  let prev = null;
  let destroyed = false;
  const chips = /* @__PURE__ */ new Map();
  let plotW = 0;
  const lastValue = () => {
    if (opts.lastPrice) {
      try {
        const v = opts.lastPrice();
        return typeof v === "number" && Number.isFinite(v) ? v : null;
      } catch {
        return null;
      }
    }
    const rows = series.data();
    for (let i = rows.length - 1; i >= 0; i--) {
      const v = numberOf(rows[i]);
      if (Number.isFinite(v)) return v;
    }
    return null;
  };
  prev = lastValue();
  const changed = () => {
    host?.requestUpdate();
    try {
      opts.onChange?.(list.map(cleanAlert));
    } catch {
    }
  };
  const full = () => typeof opts.maxAlerts === "number" && list.length >= opts.maxAlerts;
  const fmtSeries = () => resolvePriceFormat(series.options().priceFormat);
  const snap = (p) => {
    const f = fmtSeries();
    return snapPrice(p, f.minMove, f.precision);
  };
  const fire = (value, time) => {
    const levels = list.filter((a) => !a.triggered);
    const hits = crossings(prev, value, levels);
    prev = value;
    const out = [];
    for (const h of hits) {
      const a = list.find((x) => x.id === h.id);
      if (!a) continue;
      a.triggered = true;
      a.direction = h.direction;
      a.value = value;
      if (typeof time === "number" && Number.isFinite(time)) a.time = time;
      else delete a.time;
      out.push({ id: a.id, price: a.price, direction: h.direction, value, time });
    }
    if (out.length) {
      if (opts.removeOnTrigger) list = list.filter((a) => !out.some((o) => o.id === a.id));
      changed();
      for (const t of out) {
        try {
          opts.onTrigger?.(t);
        } catch {
        }
      }
    }
    return out;
  };
  const onData = (kind, row) => {
    if (destroyed || !opts.watch) return;
    if (kind === "set") {
      prev = lastValue();
      return;
    }
    const v = numberOf(row);
    if (Number.isFinite(v)) fire(v, row.time);
  };
  series.subscribeDataChanged(onData);
  const priceAt = (y) => {
    const p = series.coordinateToPrice(y);
    return p === null || !Number.isFinite(p) ? null : snap(p);
  };
  const chipAt = (e) => {
    const tol = e.pointerType === "touch" || coarse() ? 22 : CHIP_H / 2;
    let best = null;
    let dist = Infinity;
    for (const [id, c] of chips) {
      const d = Math.abs(e.point.y - c.y);
      if (e.point.x >= c.x - 4 && e.point.x <= c.x + c.w + 4 && d <= tol && d < dist) {
        dist = d;
        best = { id, close: e.point.x >= c.closeX };
      }
    }
    return best;
  };
  const lineAt = (e) => {
    const lines = [];
    for (const a of list) {
      const y = series.priceToCoordinate(a.price);
      if (y !== null) lines.push({ id: a.id, y });
    }
    return nearestLine(lines, e.point.y, LINE_HIT);
  };
  const plusHit = (e) => opts.addButton && plotW > 0 && Math.hypot(e.point.x - (plotW - PLUS_X), 0) <= PLUS_R + 2 && Math.abs(e.point.y - (hover ? hover.y : e.point.y)) <= PLUS_R + 2;
  const setCursor = (c) => {
    if (c !== cursor) {
      cursor = c;
      chart.setCursor(c);
    }
  };
  let touchBlocked = false;
  const syncTouch = () => {
    if (destroyed || touchBlocked === (selected !== null)) return;
    touchBlocked = selected !== null;
    try {
      chart.setCursor(cursor);
    } catch {
    }
  };
  const mine = (e) => e.paneIndex === series.paneIndex() && series.options().visible;
  const removeAlert = (id) => {
    const i = list.findIndex((a) => a.id === id);
    if (i < 0) return false;
    list.splice(i, 1);
    chips.delete(id);
    if (selected === id) {
      selected = null;
      syncTouch();
    }
    changed();
    return true;
  };
  const addAlert = (price) => {
    if (typeof price !== "number" || !Number.isFinite(price)) throw new TypeError("Chartist Lite: an alert needs a finite price");
    if (full()) throw new RangeError(`Chartist Lite: at most ${opts.maxAlerts} price alerts`);
    const a = { id: `a${++counter}`, price, triggered: false };
    list.push(a);
    changed();
    return a;
  };
  const handler = {
    hover(e) {
      if (!mine(e) || e.area !== "pane") {
        hover = null;
        setCursor(null);
        host?.requestOverlay?.();
        return;
      }
      hover = { x: e.point.x, y: e.point.y };
      const chip = chipAt(e);
      if (chip) setCursor(chip.close ? "pointer" : "ns-resize");
      else if (plusHit(e)) setCursor("pointer");
      else setCursor(lineAt(e) ? "ns-resize" : null);
      host?.requestOverlay?.();
    },
    pointerDown(e) {
      if (!mine(e) || e.area !== "pane") return false;
      const chip = chipAt(e);
      if (chip?.close) {
        removeAlert(chip.id);
        return true;
      }
      if (!chip && plusHit(e)) {
        const p = full() ? null : priceAt(hover ? hover.y : e.point.y);
        if (p !== null) {
          const a = addAlert(p);
          selected = a.id;
          host?.requestUpdate();
          syncTouch();
        }
        return true;
      }
      const id = chip ? chip.id : lineAt(e);
      if (!id) {
        if (selected) {
          selected = null;
          host?.requestUpdate();
          syncTouch();
        }
        return false;
      }
      selected = id;
      drag = { id, moved: false };
      host?.requestUpdate();
      syncTouch();
      return true;
    },
    // A finger drags a selected alert in any direction: while one is selected the chart's native touch gestures are
    // off (a tap on the chip selects it; a tap on empty space deselects it and gives the page its scroll back).
    blocksTouch: () => selected !== null,
    pointerMove(e) {
      if (!drag) return;
      const p = priceAt(e.point.y);
      const a = list.find((x) => x.id === drag?.id);
      if (!a || p === null || p === a.price) return;
      a.price = p;
      drag.moved = true;
      host?.requestUpdate();
    },
    pointerUp(_e, cancelled) {
      const d = drag;
      drag = null;
      if (!d || !d.moved) return;
      const a = list.find((x) => x.id === d.id);
      if (a) {
        if (cancelled) return;
        a.triggered = false;
        delete a.direction;
        delete a.value;
        delete a.time;
        prev = lastValue();
        changed();
      }
    },
    keyDown(e) {
      if (!selected || e.altKey || e.ctrlKey || e.metaKey) return false;
      if (e.key === "Delete" || e.key === "Backspace") {
        removeAlert(selected);
        return true;
      }
      if (e.key === "Escape") {
        selected = null;
        host?.requestUpdate();
        syncTouch();
        return true;
      }
      return false;
    }
  };
  const removeHandler = chart.addPointerHandler(handler);
  const leave = () => {
    hover = null;
    setCursor(null);
    host?.requestOverlay?.();
  };
  chart.element().addEventListener("pointerleave", leave, { passive: true });
  let paneH = 0;
  const coarse = () => {
    try {
      return !!chart.element().ownerDocument.defaultView?.matchMedia?.("(pointer: coarse)").matches;
    } catch {
      return false;
    }
  };
  const layout = () => {
    const lines = [];
    for (const a of list) {
      if (drag && drag.id === a.id) continue;
      const y = series.priceToCoordinate(a.price);
      if (y === null || y < -CHIP_H || y > paneH + CHIP_H) continue;
      lines.push({ id: a.id, y });
    }
    return paneH > 0 ? layoutAlertChips(lines, { height: CHIP_H, gap: 2, top: 2, bottom: paneH - 2 }) : [];
  };
  let groups = [];
  let lastPlaced = [];
  let ui = null;
  let groupKey = "";
  let openGroup = null;
  let closeTimer = null;
  let look = null;
  const fmt = () => formatterFor(chart, series);
  function syncGroups(colors, family, size, pane) {
    look = { colors, font: family, size, pane };
    const key = `${groups.map((g) => `${g.ids.join(",")}@${Math.round(g.y)}`).join(";")}|${pane.x},${pane.y},${pane.width}|${colors.background}|${size}|${openGroup ?? ""}|${coarse()}|${list.map((a) => `${a.id}:${a.price}:${a.triggered}`).join(",")}`;
    if (key === groupKey) return;
    groupKey = key;
    if (!groups.length) {
      openGroup = null;
      if (ui) {
        ui.destroy();
        ui = null;
      }
      return;
    }
    if (!ui) ui = createHost(chart, "alert-groups", true, 5);
    const root = ui.root;
    const active = root.activeElement ?? null;
    const focusedGroup = active?.getAttribute?.("data-group") ?? null;
    const focusedPanel = active?.closest?.("[data-panel]")?.getAttribute("data-panel") ?? null;
    while (root.firstChild) root.removeChild(root.firstChild);
    const accent = accentFor(colors);
    const big = coarse();
    const hgt = big ? 44 : CHIP_H;
    const f = fmt();
    const follow = (gid) => {
      if (!gid || groups.some((g2) => g2.ids.join(",") === gid)) return gid;
      const old = new Set(gid.split(","));
      const g = groups.find((x) => x.ids.some((id) => old.has(id)));
      return g ? g.ids.join(",") : null;
    };
    openGroup = follow(openGroup);
    const panelNow = follow(focusedPanel);
    for (const g of groups) {
      const gid = g.ids.join(",");
      const members = list.filter((a) => g.ids.includes(a.id)).sort((a, b) => b.price - a.price);
      const wrap = make(ui.doc, "div", {
        position: "absolute",
        display: "flex",
        "flex-direction": "row-reverse",
        "align-items": "flex-start",
        gap: "8px",
        "pointer-events": "none",
        left: `${pane.x + pane.width - 52}px`,
        top: `${pane.y + g.y - hgt / 2}px`,
        transform: "translateX(-100%)"
      }, root);
      const btn = make(ui.doc, "button", {
        position: "relative",
        "pointer-events": "auto",
        height: `${hgt}px`,
        "min-width": `${hgt}px`,
        padding: "0 10px",
        "border-radius": `${hgt / 2}px`,
        background: colors.background,
        color: accent,
        border: `1px solid ${accent}`,
        font: `600 ${size}px ${family}`,
        cursor: "pointer",
        "white-space": "nowrap",
        "box-sizing": "border-box",
        display: "inline-flex",
        "align-items": "center",
        gap: "6px",
        outline: "none",
        "flex-shrink": "0"
      }, wrap);
      btn.type = "button";
      btn.setAttribute("data-group", gid);
      btn.setAttribute("aria-haspopup", "true");
      btn.setAttribute("aria-expanded", String(openGroup === gid));
      btn.setAttribute("aria-label", `${members.length} price alerts from ${f(members[members.length - 1]?.price ?? 0)} to ${f(members[0]?.price ?? 0)}`);
      btn.textContent = `${members.length} alerts`;
      const ring = (on) => css(btn, { "box-shadow": on ? `0 0 0 2px ${colors.focusRing}` : "none" });
      btn.addEventListener("focus", () => {
        ring(true);
        openList(gid);
      });
      btn.addEventListener("blur", () => ring(false));
      btn.addEventListener("pointerenter", (ev) => {
        if (ev.pointerType === "mouse") openList(gid);
      });
      btn.addEventListener("pointerleave", (ev) => {
        if (ev.pointerType === "mouse") closeSoon();
      });
      btn.addEventListener("click", () => {
        if (openGroup === gid) closeList();
        else openList(gid);
      });
      btn.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") {
          closeList();
          chart.element().focus();
        }
      });
      if (openGroup === gid) {
        const panel = make(ui.doc, "div", {
          position: "relative",
          "pointer-events": "auto",
          "min-width": "180px",
          padding: "4px",
          "border-radius": "10px",
          "box-sizing": "border-box",
          background: colors.background,
          border: `1px solid ${colors.paneSeparator}`,
          "box-shadow": "0 4px 16px rgba(0,0,0,0.18)",
          font: `500 ${size}px ${family}`,
          color: colors.text,
          "flex-shrink": "0",
          display: "flex",
          "flex-direction": "column",
          gap: "2px",
          "max-height": `${Math.max(80, pane.height - 8)}px`,
          "overflow-y": "auto",
          "overscroll-behavior": "contain"
        });
        wrap.appendChild(panel);
        panel.setAttribute("role", "group");
        panel.setAttribute("data-panel", gid);
        panel.setAttribute("aria-label", "Price alerts");
        const rowH = big ? 44 : 30;
        const want = Math.min(members.length * (rowH + 2) + 8, pane.height - 8);
        const topAt = Math.max(pane.y + 4, Math.min(pane.y + pane.height - 4 - want, pane.y + g.y - want / 2));
        css(panel, { top: `${topAt - (pane.y + g.y - hgt / 2)}px` });
        panel.addEventListener("pointerenter", (ev) => {
          if (ev.pointerType === "mouse" && closeTimer) {
            clearTimeout(closeTimer);
            closeTimer = null;
          }
        });
        panel.addEventListener("pointerleave", (ev) => {
          if (ev.pointerType === "mouse") closeSoon();
        });
        panel.addEventListener("keydown", (ev) => {
          if (ev.key === "Escape") {
            closeList();
            root.querySelector(`[data-group="${gid}"]`)?.focus();
          }
        });
        for (const a of members) {
          const row = make(ui.doc, "div", { display: "flex", "align-items": "center", gap: "8px", height: `${rowH}px`, padding: "0 4px 0 8px", "border-radius": "6px" }, panel);
          const price = make(ui.doc, "span", { "flex-grow": "1", color: colors.text, font: `600 ${size}px ${family}`, "font-variant-numeric": "tabular-nums" }, row);
          price.textContent = f(a.price);
          const state = make(ui.doc, "span", { color: a.triggered ? colors.mutedText : accent, font: `500 ${size}px ${family}` }, row);
          state.textContent = a.triggered ? "Triggered" : "Alert";
          const rm = make(ui.doc, "button", {
            width: `${big ? 44 : 26}px`,
            height: `${big ? 44 : 26}px`,
            "border-radius": "13px",
            background: "transparent",
            color: colors.text,
            border: "0",
            cursor: "pointer",
            font: `500 ${size + 2}px ${family}`,
            display: "inline-flex",
            "align-items": "center",
            "justify-content": "center",
            outline: "none"
          }, row);
          rm.type = "button";
          rm.textContent = "\xD7";
          rm.setAttribute("aria-label", `Remove the alert at ${f(a.price)}`);
          rm.addEventListener("focus", () => css(rm, { "box-shadow": `0 0 0 2px ${colors.focusRing}` }));
          rm.addEventListener("blur", () => css(rm, { "box-shadow": "none" }));
          rm.addEventListener("click", () => {
            removeAlert(a.id);
          });
        }
      }
    }
    if (focusedGroup) root.querySelector(`[data-group="${focusedGroup}"]`)?.focus();
    else if (focusedPanel) {
      const next = panelNow && root.querySelector(`[data-panel="${panelNow}"] button`) || root.querySelector("[data-group]");
      next?.focus();
    }
  }
  function openList(gid) {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    if (openGroup === gid) return;
    openGroup = gid;
    if (look) {
      groupKey = "";
      syncGroups(look.colors, look.font, look.size, look.pane);
    }
  }
  function closeList() {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    if (!openGroup) return;
    openGroup = null;
    if (look) {
      groupKey = "";
      syncGroups(look.colors, look.font, look.size, look.pane);
    }
  }
  function closeSoon() {
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      closeTimer = null;
      closeList();
    }, 250);
  }
  const prim = {
    zOrder: "top",
    attached(h) {
      host = h;
    },
    detached() {
      host = null;
    },
    draw(s) {
      plotW = s.pane.width;
      paneH = s.pane.height;
      chips.clear();
      const { ctx, pane } = s;
      const placed = list.length ? layout() : [];
      lastPlaced = placed.map((p) => ({ ids: p.ids.slice(), y: p.y, line: p.line }));
      groups = placed.filter((p) => p.ids.length > 1);
      syncGroups(s.colors, s.fontFamily, Math.max(12, s.fontSize), pane);
      if (!list.length) return;
      const accent = accentFor(s.colors);
      const size = Math.max(12, s.fontSize);
      ctx.save();
      ctx.font = `500 ${size}px ${s.fontFamily}`;
      ctx.textBaseline = "middle";
      for (const a of list) {
        const y = s.priceToY(a.price);
        if (y === null || y < pane.y - 2 || y > pane.y + pane.height + 2) continue;
        const sel = a.id === selected;
        const colour = a.triggered ? s.colors.mutedText : accent;
        const yc = Math.round(y) + 0.5;
        ctx.strokeStyle = colour;
        ctx.lineWidth = sel ? 1.5 : 1;
        ctx.setLineDash(a.triggered ? [1, 3] : sel ? [] : [4, 3]);
        ctx.beginPath();
        ctx.moveTo(pane.x, yc);
        ctx.lineTo(pane.x + pane.width, yc);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      const one = (a, lineY, chipY) => {
        const sel = a.id === selected;
        const colour = a.triggered ? s.colors.mutedText : accent;
        const label = a.triggered ? "Triggered" : "Alert";
        const tw = ctx.measureText(label).width;
        const w = Math.round(10 + 16 + 6 + tw + 8 + 16 + 6);
        const x = pane.x + pane.width - 52 - w;
        const y = pane.y + chipY;
        if (Math.abs(chipY - lineY) > 2) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + 2, y);
          ctx.lineTo(x - 10, pane.y + lineY);
          ctx.stroke();
        }
        const top = Math.round(y - CHIP_H / 2);
        ctx.fillStyle = s.colors.background;
        ctx.strokeStyle = colour;
        ctx.lineWidth = sel ? 2 : 1;
        ctx.beginPath();
        roundedRectPath(ctx, x + 0.5, top + 0.5, w, CHIP_H, CHIP_H / 2);
        ctx.fill();
        ctx.stroke();
        ctx.save();
        ctx.translate(x + 8, y - 8);
        ctx.scale(16 / 24, 16 / 24);
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke(new Path2D(BELL));
        ctx.restore();
        ctx.fillStyle = colour;
        ctx.textAlign = "left";
        ctx.fillText(label, x + 8 + 16 + 6, y + 0.5);
        const cx = x + w - 6 - 8;
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx - 3.5, y - 3.5);
        ctx.lineTo(cx + 3.5, y + 3.5);
        ctx.moveTo(cx + 3.5, y - 3.5);
        ctx.lineTo(cx - 3.5, y + 3.5);
        ctx.stroke();
        chips.set(a.id, { x: x - pane.x, y: chipY, w, h: CHIP_H, closeX: cx - 9 - pane.x });
      };
      for (const p of placed) {
        if (p.ids.length > 1) continue;
        const a = list.find((x) => x.id === p.ids[0]);
        if (a) one(a, p.line, p.y);
      }
      const dragged = drag ? list.find((x) => x.id === drag?.id) : void 0;
      if (dragged) {
        const y = series.priceToCoordinate(dragged.price);
        if (y !== null) {
          const cy = Math.max(CHIP_H / 2, Math.min(pane.height - CHIP_H / 2, y));
          one(dragged, y, cy);
          lastPlaced.push({ ids: [dragged.id], y: cy, line: y });
        }
      }
      ctx.restore();
    },
    drawOverlay(s) {
      if (!opts.addButton || !hover || drag) return;
      const { ctx, pane } = s;
      const near = Math.max(0, Math.min(1, 1 - (pane.width - hover.x - PLUS_X) / 140));
      if (near <= 0 || hover.y < PLUS_R || hover.y > pane.height - PLUS_R) return;
      const over = chips.size > 0 && [...chips.values()].some((c) => Math.abs(c.y - hover.y) < c.h);
      if (over) return;
      const accent = accentFor(s.colors);
      const cx = pane.x + pane.width - PLUS_X;
      const cy = pane.y + hover.y;
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.65 * near;
      ctx.fillStyle = s.colors.background;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, PLUS_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 4.5, cy);
      ctx.lineTo(cx + 4.5, cy);
      ctx.moveTo(cx, cy - 4.5);
      ctx.lineTo(cx, cy + 4.5);
      ctx.stroke();
      ctx.restore();
    },
    priceAxisLabels(colors) {
      const accent = accentFor(colors);
      const grouped = new Set(groups.flatMap((g) => g.ids));
      const out = list.filter((a) => !grouped.has(a.id)).map((a) => ({ price: a.price, color: a.triggered ? withAlpha(colors.mutedText, 1) : accent, textColor: colors.background }));
      for (const g of groups) {
        const members = list.filter((a) => g.ids.includes(a.id));
        if (!members.length) continue;
        const armed = members.some((a) => !a.triggered);
        out.push({ price: members.reduce((t, a) => t + a.price, 0) / members.length, color: armed ? accent : withAlpha(colors.mutedText, 1), textColor: colors.background });
      }
      return out;
    }
  };
  series.attachPrimitive(prim);
  const dropWatchers = () => {
    destroyed = true;
    series.unsubscribeDataChanged(onData);
  };
  let gone = false;
  return {
    alerts: () => list.map(cleanAlert),
    add: addAlert,
    remove: removeAlert,
    clear() {
      if (list.length) {
        list = [];
        chips.clear();
        selected = null;
        syncTouch();
        changed();
      }
    },
    check: (value, time) => fire(value, time),
    rebase() {
      prev = lastValue();
    },
    placements: () => lastPlaced.map((p) => ({ ids: p.ids.slice(), y: p.y, line: p.line })),
    exportJSON: () => alertsToJSON(list),
    importJSON(json) {
      const next = alertsFromJSON(json);
      list = next;
      for (const a of next) {
        const m = /^a(\d+)$/.exec(a.id);
        if (m) counter = Math.max(counter, Number(m[1]));
      }
      selected = null;
      syncTouch();
      prev = lastValue();
      changed();
    },
    applyOptions(patch) {
      opts = { ...opts, ...patch };
      host?.requestUpdate();
    },
    destroy() {
      if (gone) return;
      gone = true;
      dropWatchers();
      removeHandler();
      chart.element().removeEventListener("pointerleave", leave);
      setCursor(null);
      try {
        series.detachPrimitive(prim);
      } catch {
      }
      if (closeTimer) clearTimeout(closeTimer);
      ui?.destroy();
      ui = null;
    }
  };
}

// src/plugins/extras/compare.ts
function percentChange(value, ref) {
  return ref !== 0 && Number.isFinite(ref) && Number.isFinite(value) ? (value - ref) / Math.abs(ref) * 100 : NaN;
}
function rebaseFactor(baseRef, ownRef) {
  return ownRef !== 0 && Number.isFinite(ownRef) && Number.isFinite(baseRef) ? baseRef / ownRef : NaN;
}
function firstVisibleRef(rows, fromSeconds, valueOf = numberOf) {
  for (let i = lowerBoundRows(rows, fromSeconds); i < rows.length; i++) {
    const v = valueOf(rows[i]);
    if (Number.isFinite(v) && v !== 0) return v;
  }
  return NaN;
}
function scaleRows(rows, k) {
  const out = new Array(rows.length);
  for (let i = 0; i < rows.length; i++) out[i] = { time: rows[i].time, value: rows[i].value * k };
  return out;
}
function percentText(p) {
  if (!Number.isFinite(p)) return "";
  const t = formatPercent(p, 2);
  return `${p > 0 && t.startsWith("+") ? "\u25B2 " : t.startsWith("\u2212") ? "\u25BC " : ""}${t}`;
}
function createCompare(chart, options) {
  if (!options.base || typeof options.base.data !== "function") throw new TypeError('Chartist Lite: createCompare needs a "base" series');
  if (options.mode !== void 0 && options.mode !== "percent") throw new TypeError('Chartist Lite: createCompare "mode" must be "percent"');
  const opts = { mode: "percent", legend: true, ...options };
  const base = opts.base;
  const ui = useChartUi(chart);
  const lines = [];
  let counter = 0;
  let prevMode = null;
  let lastFrom = NaN;
  let baseRef = NaN;
  let legend = null;
  let hoverTime = null;
  let dark = ui.state().dark;
  let timer = 0;
  const win = chart.element().ownerDocument.defaultView;
  const scale = () => chart.priceScale(base.options().priceScaleId, base.paneIndex());
  const paletteColor = (i) => seriesPalette(ui.state().colors)[i % 6];
  const colorOf = (l, i) => l.color ?? paletteColor(i);
  const rebase = (force) => {
    const vr = chart.timeScale().getVisibleRange();
    if (!vr || lines.length === 0) return;
    const from = timeToSeconds(vr.from);
    if (!force && from === lastFrom) return;
    lastFrom = from;
    baseRef = firstVisibleRef(base.data(), from);
    for (const l of lines) {
      l.ref = firstVisibleRef(l.raw, from, (r) => r.value);
      const k = rebaseFactor(baseRef, l.ref);
      l.series.setData(Number.isFinite(k) ? scaleRows(l.raw, k) : l.raw.map((r) => ({ time: r.time })));
    }
    refreshLegend();
  };
  const schedule = () => {
    const big = lines.some((l) => l.raw.length > 3e4);
    if (!big) {
      rebase(false);
      return;
    }
    if (timer) win.clearTimeout(timer);
    timer = win.setTimeout(() => {
      timer = 0;
      rebase(false);
    }, 120);
  };
  const onRange = () => schedule();
  const valueAt = (raw, ref, valueOf) => {
    let i;
    if (hoverTime === null) i = raw.length - 1;
    else {
      i = lowerBoundRows(raw, hoverTime);
      if (i >= raw.length || timeToSeconds(raw[i].time) !== hoverTime) return "";
    }
    return i >= 0 ? percentText(percentChange(valueOf(raw[i]), ref)) : "";
  };
  const chipText = (value, text2, colors) => {
    value.textContent = text2;
    css(value, { color: text2.startsWith("\u25B2") ? colors.upText : text2.startsWith("\u25BC") ? colors.downText : colors.text });
  };
  const refreshLegend = () => {
    if (!legend) return;
    const s = ui.state();
    chipText(legend.baseChip.value, valueAt(base.data(), baseRef, numberOf), s.colors);
    lines.forEach((l, i) => {
      if (!l.chip) return;
      chipText(l.chip.value, valueAt(l.raw, l.ref, (r) => r.value), s.colors);
      css(l.chip.dot, { background: colorOf(l, i) });
    });
  };
  const chipBase = (parent, doc) => {
    const s = ui.state();
    return make(doc, "div", {
      display: "flex",
      "align-items": "center",
      height: "26px",
      padding: "0 8px 0 10px",
      "border-radius": "13px",
      gap: "6px",
      "white-space": "nowrap",
      font: `500 ${s.fontSize}px/16px ${s.fontFamily}`,
      color: s.colors.text,
      "font-variant-numeric": "tabular-nums",
      "pointer-events": "auto",
      ...surfaceStyle(s)
    }, parent);
  };
  const ensureLegend = () => {
    if (legend || !opts.legend) return;
    const dom = createHost(chart, "compare", true, 3);
    const s = ui.state();
    const row = make(dom.doc, "div", { position: "absolute", left: "0", top: "0", width: "max-content", display: "flex", "flex-wrap": "wrap", "justify-content": "flex-start", gap: "6px", "pointer-events": "none" }, dom.root);
    row.setAttribute("role", "list");
    row.setAttribute("aria-label", "Compared series");
    const chip = chipBase(row, dom.doc);
    chip.setAttribute("role", "listitem");
    const dot = make(dom.doc, "span", { display: "inline-block", width: "8px", height: "8px", "border-radius": "4px", background: s.colors.text, "flex-shrink": "0" }, chip);
    const title = make(dom.doc, "span", { display: "inline", font: "inherit", "font-weight": "600" }, chip);
    title.textContent = base.options().title || "Base";
    const value = make(dom.doc, "span", { display: "inline", font: "inherit", "font-weight": "600" }, chip);
    legend = { dom, row, baseChip: { value, dot } };
    placeLegend();
  };
  const placeLegend = () => {
    if (!legend) return;
    const s = ui.state();
    css(legend.row, {
      transform: `translate(${Math.round(s.plot.x + 8)}px, ${Math.round(s.plot.y + s.plot.height - 8)}px) translateY(-100%)`,
      "max-width": `${Math.max(120, Math.floor(s.plot.width - 16))}px`
    });
  };
  const addChip = (l, i) => {
    if (!legend) return;
    const doc = legend.dom.doc;
    const root = chipBase(legend.row, doc);
    root.setAttribute("role", "listitem");
    const dot = make(doc, "span", { display: "inline-block", width: "8px", height: "8px", "border-radius": "4px", background: colorOf(l, i), "flex-shrink": "0" }, root);
    const title = make(doc, "span", { display: "inline", font: "inherit", "font-weight": "600" }, root);
    title.textContent = l.title;
    const value = make(doc, "span", { display: "inline", font: "inherit", "font-weight": "600" }, root);
    const close = make(doc, "button", {
      display: "flex",
      "align-items": "center",
      "justify-content": "center",
      width: "18px",
      height: "18px",
      "border-radius": "9px",
      cursor: "pointer",
      color: ui.state().colors.mutedText,
      appearance: "none",
      "-webkit-appearance": "none",
      "margin-left": "2px",
      "pointer-events": "auto"
    }, root);
    close.type = "button";
    close.setAttribute("aria-label", `Remove ${l.title}`);
    close.appendChild(iconEl(doc, "M6 6l12 12M18 6L6 18", 12, 2.2));
    focusRing(close, () => ui.state().colors.focusRing);
    close.addEventListener("click", () => {
      api.remove(l);
    });
    l.chip = { root, dot, value };
  };
  const setMode = () => {
    if (prevMode !== null) return;
    const sc = scale();
    prevMode = sc.options().mode;
    sc.applyOptions({ mode: "percent" });
  };
  const restoreMode = () => {
    if (prevMode === null) return;
    try {
      scale().applyOptions({ mode: prevMode });
    } catch {
    }
    prevMode = null;
  };
  const onCross = (p) => {
    const t = p.time === void 0 ? null : timeToSeconds(p.time);
    if (t === hoverTime) return;
    hoverTime = t;
    refreshLegend();
  };
  const onFrame = (s) => {
    placeLegend();
    if (s.dark !== dark) {
      dark = s.dark;
      lines.forEach((l, i) => {
        if (!l.color) l.series.applyOptions({ color: paletteColor(i) });
      });
      refreshLegend();
    }
  };
  chart.timeScale().subscribeVisibleLogicalRangeChange(onRange);
  chart.subscribeCrosshairMove(onCross);
  const offFrame = ui.onFrame(onFrame);
  let gone = false;
  const api = {
    add(data, o) {
      if (gone) throw new Error("Chartist Lite: this compare handle was destroyed");
      if (!Array.isArray(data)) throw new TypeError('Chartist Lite: compare "add" needs an array of rows');
      if (!o || typeof o.title !== "string") throw new TypeError('Chartist Lite: compare "add" needs a "title"');
      const raw = [];
      for (const r of data) {
        const v = numberOf(r);
        if (Number.isFinite(v)) raw.push({ time: r.time, value: v });
      }
      raw.sort((a, b) => timeToSeconds(a.time) - timeToSeconds(b.time));
      setMode();
      const i = lines.length;
      const series = chart.addSeries(LineSeries, {
        color: o.color ?? paletteColor(i),
        title: "",
        priceScaleId: base.options().priceScaleId,
        lastValueVisible: true,
        priceLineVisible: false,
        lineWidth: 2
      }, base.paneIndex());
      const id = `c${++counter}`;
      const line = { id, title: o.title, series, raw, color: o.color, ref: NaN, chip: null };
      lines.push(line);
      setReadout(series, {
        title: o.title,
        color: o.color ?? paletteColor(i),
        text(seconds) {
          const k = lowerBoundRows(line.raw, seconds);
          return k < line.raw.length && timeToSeconds(line.raw[k].time) === seconds ? percentText(percentChange(line.raw[k].value, line.ref)) : null;
        }
      });
      ensureLegend();
      addChip(line, i);
      rebase(true);
      return line;
    },
    remove(l) {
      const id = typeof l === "string" ? l : l.id;
      const i = lines.findIndex((x) => x.id === id);
      if (i < 0) return false;
      const [line] = lines.splice(i, 1);
      line.chip?.root.remove();
      setReadout(line.series, null);
      try {
        chart.removeSeries(line.series);
      } catch {
      }
      if (lines.length === 0) {
        restoreMode();
        legend?.dom.destroy();
        legend = null;
        lastFrom = NaN;
      } else {
        lines.forEach((x, k) => {
          if (!x.color) x.series.applyOptions({ color: paletteColor(k) });
        });
        refreshLegend();
      }
      return true;
    },
    lines: () => [...lines],
    destroy() {
      if (gone) return;
      for (const l of [...lines]) api.remove(l);
      gone = true;
      if (timer) win.clearTimeout(timer);
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(onRange);
      chart.unsubscribeCrosshairMove(onCross);
      offFrame();
      restoreMode();
      ui.release();
    }
  };
  return api;
}

// src/plugins/extras/replay.ts
var REPLAY_SPEEDS = [1, 2, 4, 10];
var BASE_BAR_MS = 800;
function tickReplay(carry, dt, speed, baseMs = BASE_BAR_MS) {
  const interval = baseMs / speed;
  const total = carry + Math.max(0, Math.min(dt, 1e3));
  if (total >= interval) return { steps: 1, carry: Math.min(total - interval, interval * 0.999) };
  return { steps: 0, carry: total };
}
function startIndexAt(times, seconds) {
  const n = times.length;
  if (n === 0) return null;
  let lo = 0;
  let hi = n;
  while (lo < hi) {
    const mid = lo + hi >> 1;
    if (times[mid] < seconds) lo = mid + 1;
    else hi = mid;
  }
  return Math.min(lo, n - 1);
}
var stepIndex = (index, bars, last) => Math.max(0, Math.min(last, index + bars));
var H = 32;
function createReplay(chart, series, options) {
  const data = options.data;
  if (!Array.isArray(data) || data.length < 2) throw new TypeError('Chartist Lite: createReplay needs "data": an array of at least two rows');
  const times = data.map((r) => timeToSeconds(r.time));
  for (let i = 1; i < times.length; i++) if (times[i] <= times[i - 1]) throw new TypeError('Chartist Lite: createReplay "data" must be in ascending time order, one row per time');
  let opts = { position: "bottom", ...options };
  const last = data.length - 1;
  const ui = useChartUi(chart);
  const inline = !!opts.container;
  const dom = createHost(chart, "replay", true, 3, { parent: opts.container, inline });
  const doc = dom.doc;
  const win = doc.defaultView;
  let active = false;
  let playing = false;
  let index = -1;
  let speed = 1;
  let picking = false;
  let hoverX = null;
  let raf = 0;
  let prevTs = 0;
  let carry = 0;
  let primHost = null;
  let cursorSet = false;
  const info = () => ({ active, playing, index, length: data.length, speed, time: index >= 0 ? data[index].time : void 0 });
  const kind = kindOfRows(data);
  const stamp = (i) => stampText(chart, data[i].time, kind);
  const bar = make(doc, "div", {
    position: inline ? "relative" : "absolute",
    left: "0",
    top: "0",
    display: "flex",
    "align-items": "center",
    gap: "2px",
    height: `${H}px`,
    padding: "0 4px",
    "border-radius": `${H / 2}px`,
    "pointer-events": "auto",
    "white-space": "nowrap",
    overflow: "hidden",
    ...inline ? { "max-width": "100%" } : {}
  }, dom.root);
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "Bar replay");
  const sr = make(doc, "div", { position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", "white-space": "nowrap" }, dom.root);
  sr.setAttribute("aria-live", "polite");
  sr.setAttribute("aria-atomic", "true");
  const btn = (label, content, extra = {}) => {
    const b = make(doc, "button", {
      display: "inline-flex",
      "align-items": "center",
      "justify-content": "center",
      gap: "6px",
      height: "28px",
      "min-width": "28px",
      padding: "0 6px",
      "border-radius": "14px",
      cursor: "pointer",
      appearance: "none",
      "-webkit-appearance": "none",
      font: `500 12px/16px ${ui.state().fontFamily}`,
      "touch-action": "manipulation",
      "flex-shrink": "0",
      ...extra
    }, bar);
    b.type = "button";
    b.setAttribute("aria-label", label);
    b.title = label;
    if (typeof content === "string") b.textContent = content;
    else b.appendChild(content);
    focusRing(b, () => ui.state().colors.focusRing);
    return b;
  };
  const filled = (path2) => {
    const s = iconEl(doc, path2, 16, 2);
    s.setAttribute("fill", "currentColor");
    return s;
  };
  const replayBtn = btn("Start replay: pick a bar", (() => {
    const f = doc.createDocumentFragment();
    f.appendChild(filled("M8 5.5v13l10.5-6.5z"));
    const t = doc.createElement("span");
    t.textContent = "Replay";
    f.appendChild(t);
    return f;
  })(), { padding: "0 10px 0 8px" });
  const hint = make(doc, "span", { display: "none", padding: "0 8px", font: `400 12px/16px ${ui.state().fontFamily}` }, bar);
  hint.textContent = "Click a bar to start";
  const dateIn = make(doc, "input", { display: "none", height: "24px", padding: "0 6px", "border-radius": "12px", font: `400 12px/16px ${ui.state().fontFamily}`, width: "124px", "min-width": "0" }, bar);
  dateIn.type = "date";
  dateIn.setAttribute("aria-label", "Start replay on date");
  focusRing(dateIn, () => ui.state().colors.focusRing);
  const cancelBtn = btn("Cancel", iconEl(doc, "M6 6l12 12M18 6L6 18", 14, 2), { display: "none" });
  const backBtn = btn("Step back one bar", iconEl(doc, "M18 5.5l-9 6.5 9 6.5zM5.5 5.5v13", 16, 2), { display: "none" });
  const playBtn = btn("Play", filled("M8 5.5v13l10.5-6.5z"), { display: "none", width: "30px", "min-width": "30px" });
  const fwdBtn = btn("Step forward one bar", iconEl(doc, "M6 5.5l9 6.5-9 6.5zM18.5 5.5v13", 16, 2), { display: "none" });
  const speedGroup = make(doc, "div", { display: "none", "align-items": "center", gap: "0" }, bar);
  speedGroup.setAttribute("role", "group");
  speedGroup.setAttribute("aria-label", "Speed");
  const speedBtns = REPLAY_SPEEDS.map((v) => {
    const b = make(doc, "button", {
      height: "28px",
      "min-width": "30px",
      padding: "0 5px",
      "border-radius": "14px",
      cursor: "pointer",
      appearance: "none",
      "-webkit-appearance": "none",
      font: `600 12px/16px ${ui.state().fontFamily}`,
      "font-variant-numeric": "tabular-nums",
      "touch-action": "manipulation"
    }, speedGroup);
    b.type = "button";
    b.textContent = `${v}x`;
    b.setAttribute("aria-label", `Speed ${v}x`);
    b.addEventListener("click", () => api.setSpeed(v));
    focusRing(b, () => ui.state().colors.focusRing);
    return b;
  });
  const stampEl = make(doc, "span", { display: "none", padding: "0 8px", "font-variant-numeric": "tabular-nums", font: `500 12px/16px ${ui.state().fontFamily}` }, bar);
  const liveBtn = btn("Exit replay and show the latest bar", (() => {
    const f = doc.createDocumentFragment();
    const d = make(doc, "span", { width: "8px", height: "8px", "border-radius": "4px", display: "inline-block" });
    d.setAttribute("data-live-dot", "");
    f.appendChild(d);
    const t = doc.createElement("span");
    t.textContent = "Live";
    f.appendChild(t);
    return f;
  })(), { display: "none", padding: "0 10px 0 8px" });
  const controls = [replayBtn, cancelBtn, backBtn, playBtn, fwdBtn, ...speedBtns, liveBtn];
  const visibleControls = () => controls.filter((c) => c.style.getPropertyValue("display") !== "none" && (c.parentElement !== speedGroup || speedGroup.style.getPropertyValue("display") !== "none"));
  const syncTab = (focused) => {
    const vis = visibleControls();
    const target = focused && vis.includes(focused) ? focused : vis[0];
    for (const c of controls) c.tabIndex = c === target ? 0 : -1;
  };
  bar.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const vis = visibleControls();
    const i = vis.indexOf(e.target);
    if (i < 0 && !(e.target === bar)) return;
    let j = -1;
    if (e.key === "ArrowRight") j = (i + 1) % vis.length;
    else if (e.key === "ArrowLeft") j = (i - 1 + vis.length) % vis.length;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = vis.length - 1;
    else if (e.key === "Escape" && picking) {
      api.pick(false);
      e.preventDefault();
      return;
    }
    if (j < 0) return;
    e.preventDefault();
    syncTab(vis[j]);
    vis[j].focus();
  });
  bar.addEventListener("focusin", (e) => {
    if (controls.includes(e.target)) syncTab(e.target);
  });
  const show = (el, on, display = "inline-flex") => css(el, { display: on ? display : "none" });
  const paintStrip = () => {
    const s = ui.state();
    const c = s.colors;
    const accent = accentFor(c);
    css(bar, { ...surfaceStyle(s), color: c.text });
    const track = mixColors(c.background, c.text, s.dark ? 0.16 : 0.08);
    const ink = (el, on = false) => css(el, { color: on ? c.background : c.text, background: on ? c.text : "transparent" });
    for (const b of [replayBtn, cancelBtn, backBtn, fwdBtn, liveBtn]) ink(b);
    css(replayBtn, { color: c.text });
    css(hint, { color: c.mutedText });
    css(dateIn, { color: c.text, background: track, "color-scheme": s.dark ? "dark" : "light" });
    const playFill = c.line;
    css(playBtn, { background: playFill, color: readableTextOn(playFill) });
    css(stampEl, { color: c.mutedText });
    css(speedGroup, { background: track, "border-radius": "14px" });
    speedBtns.forEach((b, i) => {
      const on = REPLAY_SPEEDS[i] === speed;
      css(b, { background: on ? c.background : "transparent", color: on ? c.text : mixColors(c.text, track, 0.2), "box-shadow": on ? "0 1px 2px rgba(0,0,0,0.25)" : "none" });
      b.setAttribute("aria-pressed", String(on));
    });
    const dot = liveBtn.querySelector("[data-live-dot]");
    if (dot) css(dot, { background: accent });
    css(liveBtn, { color: c.text });
    const disabled = (b, off2) => {
      b.setAttribute("aria-disabled", String(off2));
      css(b, { opacity: off2 ? "0.4" : "1", cursor: off2 ? "default" : "pointer" });
    };
    disabled(backBtn, !active || index <= 0);
    disabled(fwdBtn, !active || index >= last);
    disabled(playBtn, !active || index >= last);
    if (!inline) {
      const w = bar.offsetWidth;
      const x = s.plot.x + (s.plot.width - w) / 2;
      const y = opts.position === "top" ? s.plot.y + 10 : s.plot.y + s.plot.height - H - 10;
      css(bar, { transform: `translate(${Math.round(x)}px, ${Math.round(y)}px)` });
    }
  };
  const layout = () => {
    show(replayBtn, !active && !picking);
    show(hint, picking, "inline");
    show(dateIn, picking, "inline-block");
    show(cancelBtn, picking);
    show(backBtn, active);
    show(playBtn, active);
    show(fwdBtn, active);
    show(speedGroup, active, "inline-flex");
    show(stampEl, active, "inline");
    show(liveBtn, active);
    if (active) stampEl.textContent = stamp(index);
    playBtn.replaceChildren(playing ? (() => {
      const s = iconEl(doc, "M9 6v12M15 6v12", 16, 3);
      return s;
    })() : filled("M8 5.5v13l10.5-6.5z"));
    playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    playBtn.title = playing ? "Pause" : "Play";
    syncTab();
    paintStrip();
  };
  const announce = (msg) => {
    sr.textContent = msg;
  };
  const emit = (stepped) => {
    layout();
    const i = info();
    try {
      if (stepped) opts.onStep?.(i);
      opts.onState?.(i);
    } catch {
    }
  };
  const stopLoop = () => {
    if (raf) win.cancelAnimationFrame(raf);
    raf = 0;
    prevTs = 0;
    carry = 0;
  };
  const frame = (ts) => {
    raf = 0;
    if (!playing) return;
    const dt = prevTs ? ts - prevTs : 0;
    prevTs = ts;
    const t = tickReplay(carry, dt, speed);
    carry = t.carry;
    if (t.steps) {
      if (index >= last) {
        pauseIt(true);
        return;
      }
      index++;
      series.update(data[index]);
      stepEmit();
      if (index >= last) {
        pauseIt(true);
        announce("Replay reached the last bar");
        return;
      }
    }
    raf = win.requestAnimationFrame(frame);
  };
  const stepEmit = () => {
    stampEl.textContent = stamp(index);
    paintStrip();
    try {
      opts.onStep?.(info());
    } catch {
    }
  };
  const pauseIt = (ended = false) => {
    if (!playing && !ended) return;
    playing = false;
    stopLoop();
    emit(false);
  };
  const begin = (i) => {
    active = true;
    picking = false;
    index = i;
    series.setData(data.slice(0, i + 1));
    chart.timeScale().scrollToRealTime();
    setPickCursor(false);
    announce(`Replay started at ${stamp(i)}`);
    emit(true);
    playBtn.focus();
  };
  const setPickCursor = (on) => {
    if (on === cursorSet) return;
    cursorSet = on;
    chart.setCursor(on ? "crosshair" : null);
  };
  const handler = {
    pointerDown(e) {
      if (!picking || e.area !== "pane") return false;
      const i = startIndexAt(times, chart.timeScale().logicalToTime(Math.round(e.logical)) ?? times[0]);
      if (i !== null) begin(i);
      return true;
    },
    hover(e) {
      if (!picking) return;
      hoverX = e.area === "pane" ? e.point.x : null;
      primHost?.requestOverlay?.();
    },
    keyDown(e) {
      if (picking && e.key === "Escape") {
        api.pick(false);
        return true;
      }
      return false;
    }
  };
  const removeHandler = chart.addPointerHandler(handler);
  const leave = () => {
    hoverX = null;
    primHost?.requestOverlay?.();
  };
  chart.element().addEventListener("pointerleave", leave, { passive: true });
  const prim = {
    zOrder: "top",
    attached(h) {
      primHost = h;
    },
    detached() {
      primHost = null;
    },
    drawOverlay(s) {
      if (!picking || hoverX === null) return;
      const { ctx, pane } = s;
      const accent = accentFor(s.colors);
      const x = Math.round(pane.x + hoverX) + 0.5;
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, pane.y);
      ctx.lineTo(x, pane.y + pane.height);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(x, pane.y + 6);
      ctx.lineTo(x + 7, pane.y + 14);
      ctx.lineTo(x, pane.y + 22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  };
  chart.attachPrimitive(prim);
  replayBtn.addEventListener("click", () => api.pick(true));
  cancelBtn.addEventListener("click", () => api.pick(false));
  backBtn.addEventListener("click", () => api.step(-1));
  fwdBtn.addEventListener("click", () => api.step(1));
  playBtn.addEventListener("click", () => {
    if (playing) api.pause();
    else api.play();
  });
  liveBtn.addEventListener("click", () => api.exit());
  dateIn.addEventListener("change", () => {
    if (!dateIn.value) return;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIn.value);
    if (!m) return;
    const zone = zoneOf(chart);
    const bd = typeof data[0].time !== "number";
    const want = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 864e5;
    let at = 0;
    while (at < last && calendarOf(times[at], zone, bd).dayNum < want) at++;
    begin(at);
  });
  const off = ui.onFrame(() => paintStrip());
  {
    const zone = zoneOf(chart);
    const bd = typeof data[0].time !== "number";
    const iso = (sec) => {
      const c = calendarOf(sec, zone, bd);
      return `${String(c.year).padStart(4, "0")}-${String(c.month).padStart(2, "0")}-${String(c.day).padStart(2, "0")}`;
    };
    dateIn.min = iso(times[0]);
    dateIn.max = iso(times[last]);
  }
  layout();
  const api = removable({
    start(at) {
      const i = typeof at === "number" && Number.isInteger(at) && at >= 0 && at < data.length && at < 1e9 ? at : startIndexAt(times, timeToSeconds(at));
      if (i === null) return;
      pauseIt();
      begin(i);
    },
    play() {
      if (!active || playing || index >= last) return;
      playing = true;
      prevTs = 0;
      carry = 0;
      raf = win.requestAnimationFrame(frame);
      emit(false);
    },
    pause() {
      pauseIt();
    },
    step(bars = 1) {
      if (!active) return;
      pauseIt();
      const to = stepIndex(index, bars, last);
      if (to === index) return;
      const forward = to === index + 1;
      index = to;
      if (forward) series.update(data[index]);
      else series.setData(data.slice(0, index + 1));
      announce(`Bar ${stamp(index)}`);
      stepEmit();
      layout();
    },
    setSpeed(v) {
      if (!REPLAY_SPEEDS.includes(v)) throw new TypeError("Chartist Lite: replay speed must be 1, 2, 4 or 10");
      speed = v;
      announce(`Speed ${v}x`);
      layout();
    },
    exit() {
      if (!active && !picking) return;
      const wasActive = active;
      playing = false;
      stopLoop();
      active = false;
      picking = false;
      index = -1;
      setPickCursor(false);
      if (wasActive) series.setData(data);
      announce("Replay ended: showing all bars");
      emit(false);
      replayBtn.focus();
    },
    pick(on = true) {
      if (on && active) return;
      picking = on;
      if (!on) hoverX = null;
      setPickCursor(on);
      primHost?.requestOverlay?.();
      layout();
      if (on) {
        hint.textContent = "Click a bar to start";
        cancelBtn.focus();
      } else replayBtn.focus();
    },
    info,
    applyOptions(patch) {
      opts = { ...opts, ...patch };
      paintStrip();
    }
  }, () => {
    playing = false;
    stopLoop();
    const wasActive = active;
    active = false;
    if (wasActive) series.setData(data);
    setPickCursor(false);
    removeHandler();
    chart.element().removeEventListener("pointerleave", leave);
    try {
      chart.detachPrimitive(prim);
    } catch {
    }
    off();
    dom.destroy();
    ui.release();
  });
  return api;
}

// src/plugins/extras/bands.ts
var SERIES_REMOVE = (series, prim) => {
  try {
    series.detachPrimitive(prim);
  } catch {
  }
};
function toEdge(rows) {
  const t = new Float64Array(rows.length);
  const v = new Float64Array(rows.length);
  for (let i = 0; i < rows.length; i++) {
    t[i] = timeToSeconds(rows[i].time);
    v[i] = typeof rows[i].value === "number" && Number.isFinite(rows[i].value) ? rows[i].value : NaN;
  }
  return { t, v };
}
function pairEdges(a, b) {
  const times = [];
  const up = [];
  const lo = [];
  let i = 0;
  let j = 0;
  while (i < a.t.length || j < b.t.length) {
    const ta = i < a.t.length ? a.t[i] : Infinity;
    const tb = j < b.t.length ? b.t[j] : Infinity;
    const t = Math.min(ta, tb);
    times.push(t);
    up.push(ta === t ? a.v[i] : NaN);
    lo.push(tb === t ? b.v[j] : NaN);
    if (ta === t) i++;
    if (tb === t) j++;
  }
  return { t: Float64Array.from(times), up: Float64Array.from(up), lo: Float64Array.from(lo) };
}
function bandExtent(up, lo, from, to) {
  let min = Infinity;
  let max = -Infinity;
  for (let i = Math.max(0, from); i <= Math.min(up.length - 1, to); i++) {
    if (!Number.isFinite(up[i]) || !Number.isFinite(lo[i])) continue;
    min = Math.min(min, up[i], lo[i]);
    max = Math.max(max, up[i], lo[i]);
  }
  return min <= max ? { min, max } : null;
}
function createBands(series, options) {
  let opts = options;
  if (!opts || !Array.isArray(opts.upper) || !Array.isArray(opts.lower)) throw new TypeError('Chartist Lite: createBands needs "upper" and "lower" arrays of { time, value }');
  let pair = pairEdges(toEdge(opts.upper), toEdge(opts.lower));
  let host = null;
  const prim = {
    zOrder: "bottom",
    attached(h) {
      host = h;
    },
    detached() {
      host = null;
    },
    draw(s) {
      const n = pair.t.length;
      if (n === 0) return;
      const { ctx, pane } = s;
      const xAt = (i) => {
        const x = s.timeToX(pair.t[i]);
        return x === null ? NaN : x;
      };
      const left = pane.x - 4;
      const right = pane.x + pane.width + 4;
      let lo = 0;
      let hi = n - 1;
      while (lo < hi) {
        const mid = lo + hi >> 1;
        let k = mid;
        let x = xAt(k);
        while (Number.isNaN(x) && k < hi) x = xAt(++k);
        if (Number.isNaN(x) || x >= left) hi = mid;
        else lo = k + 1;
      }
      const first = Math.max(0, lo - 1);
      const x0 = xAt(first);
      if (!Number.isFinite(x0) && first >= n - 1) return;
      const lastGuess = Math.min(n - 1, first + Math.ceil(pane.width * 4));
      const xl = xAt(lastGuess);
      const rowsPerPx = Number.isFinite(xl) && xl > x0 ? (lastGuess - first) / (xl - x0) : 1;
      const stride = Math.max(1, Math.floor(rowsPerPx));
      const fill = opts.fill ?? withAlpha(s.colors.line, 0.14);
      ctx.save();
      ctx.fillStyle = fill;
      let segX = [];
      let segUp = [];
      let segLo = [];
      const flush = () => {
        if (segX.length >= 2) {
          ctx.beginPath();
          ctx.moveTo(segX[0], segUp[0]);
          for (let k = 1; k < segX.length; k++) ctx.lineTo(segX[k], segUp[k]);
          for (let k = segX.length - 1; k >= 0; k--) ctx.lineTo(segX[k], segLo[k]);
          ctx.closePath();
          ctx.fill();
          if (opts.lineColor) {
            ctx.strokeStyle = opts.lineColor;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(segX[0], segUp[0]);
            for (let k = 1; k < segX.length; k++) ctx.lineTo(segX[k], segUp[k]);
            ctx.moveTo(segX[0], segLo[0]);
            for (let k = 1; k < segX.length; k++) ctx.lineTo(segX[k], segLo[k]);
            ctx.stroke();
          }
        }
        segX = [];
        segUp = [];
        segLo = [];
      };
      for (let i = first; i < n; i += stride) {
        const x = xAt(i);
        if (Number.isNaN(x)) continue;
        const u = pair.up[i];
        const l = pair.lo[i];
        const yu = Number.isFinite(u) ? s.priceToY(u) : null;
        const yl = Number.isFinite(l) ? s.priceToY(l) : null;
        if (yu === null || yl === null) {
          flush();
          continue;
        }
        segX.push(x);
        segUp.push(yu);
        segLo.push(yl);
        if (x > right) break;
      }
      flush();
      ctx.restore();
    },
    autoscale(range) {
      const chart = opts.chart;
      if (!chart || pair.t.length === 0) return null;
      const ts = chart.timeScale();
      let lo = 0;
      let hi = pair.t.length;
      while (lo < hi) {
        const mid = lo + hi >> 1;
        const l = ts.timeToLogical(pair.t[mid]);
        if (l !== null && l < range.from - 1) lo = mid + 1;
        else hi = mid;
      }
      let end = lo;
      while (end < pair.t.length - 1) {
        const l = ts.timeToLogical(pair.t[end + 1]);
        if (l === null || l > range.to + 1) break;
        end++;
      }
      return bandExtent(pair.up, pair.lo, lo, end);
    }
  };
  series.attachPrimitive(prim);
  return removable({
    setData(upper, lower) {
      pair = pairEdges(toEdge(upper), toEdge(lower));
      host?.requestUpdate();
    },
    applyOptions(patch) {
      opts = { ...opts, ...patch };
      if (patch.upper || patch.lower) pair = pairEdges(toEdge(opts.upper), toEdge(opts.lower));
      host?.requestUpdate();
    }
  }, () => SERIES_REMOVE(series, prim));
}
function createPartialPriceLine(series, options) {
  const check = (o) => {
    if (typeof o.price !== "number" || !Number.isFinite(o.price)) throw new TypeError('Chartist Lite: partial price line "price" must be a finite number');
    timeToSeconds(o.fromTime);
    if (!(o.lineWidth > 0)) throw new TypeError('Chartist Lite: partial price line "lineWidth" must be above 0');
  };
  let opts = { lineWidth: 1, lineStyle: "dashed", title: "", axisLabelVisible: true, ...options };
  check(opts);
  let host = null;
  let cache = null;
  const startTime = (s) => {
    if (s.timeToX(opts.fromTime) !== null) return opts.fromTime;
    const rows = series.data();
    const sec = timeToSeconds(opts.fromTime);
    if (cache && cache.n === rows.length && cache.at === sec) return rows[cache.t]?.time ?? null;
    const i = lowerBoundRows(rows, sec);
    cache = { n: rows.length, at: sec, t: i };
    return i < rows.length ? rows[i].time : null;
  };
  const prim = {
    zOrder: "normal",
    attached(h) {
      host = h;
    },
    detached() {
      host = null;
    },
    draw(s) {
      const y = s.priceToY(opts.price);
      const t = startTime(s);
      if (y === null || t === null) return;
      const sx = s.timeToX(t);
      if (sx === null) return;
      const { ctx, pane, pixelRatio: r } = s;
      const x0 = Math.max(pane.x, sx);
      if (x0 > pane.x + pane.width) return;
      const color = opts.color ?? s.colors.line;
      const w = Math.max(1, Math.round(opts.lineWidth * r));
      const yc = (Math.floor(y * r) + 0.5) / r;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = w / r;
      ctx.setLineDash(dashPattern(opts.lineStyle, w).map((d) => d / r));
      ctx.beginPath();
      ctx.moveTo(x0, yc);
      ctx.lineTo(pane.x + pane.width, yc);
      ctx.stroke();
      ctx.setLineDash([]);
      if (sx >= pane.x) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(sx, yc, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (opts.title) {
        const size = Math.max(12, s.fontSize);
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
      }
      ctx.restore();
    },
    priceAxisLabels(colors) {
      return opts.axisLabelVisible ? [{ price: opts.price, color: opts.color ?? colors.line }] : [];
    }
  };
  series.attachPrimitive(prim);
  return removable({
    applyOptions(patch) {
      const next = { ...opts, ...patch };
      check(next);
      opts = next;
      cache = null;
      host?.requestUpdate();
    },
    options: () => ({ ...opts })
  }, () => SERIES_REMOVE(series, prim));
}
function dayStarts(dayOf, from, to) {
  const out = [];
  if (to <= from) return out;
  let prev = dayOf(from);
  for (let i = from + 1; i <= to; i++) {
    const d = dayOf(i);
    if (d !== prev) {
      out.push(i);
      prev = d;
    }
  }
  return out;
}
function isIntraday(gapsSeconds) {
  if (!gapsSeconds.length) return false;
  const g = [...gapsSeconds].sort((a, b) => a - b);
  return g[g.length >> 1] < 86400 * 0.9;
}
function createSessionBreaks(chart, options = {}) {
  let opts = { lineStyle: "solid", ...options };
  let host = null;
  const prim = {
    zOrder: "bottom",
    attached(h) {
      host = h;
    },
    detached() {
      host = null;
    },
    draw(s) {
      const vr = s.visibleLogicalRange;
      const ts = chart.timeScale();
      if (!vr || ts.isOrdinal?.()) return;
      const from = Math.max(0, Math.floor(vr.from));
      const to = Math.ceil(vr.to);
      if (to - from > 4e3) return;
      const sec = (i) => ts.logicalToTime(i);
      const gaps = [];
      for (let i = from + 1; i <= Math.min(to, from + 40); i++) gaps.push(sec(i) - sec(i - 1));
      if (!isIntraday(gaps)) return;
      const zone = opts.timeZone === void 0 ? zoneOf(chart) : opts.timeZone === "local" ? localTimeZone() : opts.timeZone;
      const spacing = s.logicalToX(1) - s.logicalToX(0);
      const starts = dayStarts((i) => zoneDayNumber(zone, sec(i) * 1e3), from, to);
      if (!starts.length) return;
      const { ctx, pane, pixelRatio: r } = s;
      const w = Math.max(1, Math.round(r));
      ctx.save();
      ctx.strokeStyle = opts.color ?? s.colors.paneSeparator;
      ctx.lineWidth = w / r;
      ctx.setLineDash(dashPattern(opts.lineStyle, w).map((d) => d / r));
      ctx.beginPath();
      for (const i of starts) {
        const x = (Math.floor((s.logicalToX(i) - spacing / 2) * r) + 0.5) / r;
        if (x < pane.x || x > pane.x + pane.width) continue;
        ctx.moveTo(x, pane.y);
        ctx.lineTo(x, pane.y + pane.height);
      }
      ctx.stroke();
      ctx.restore();
    }
  };
  chart.attachPrimitive(prim);
  return removable({
    applyOptions(patch) {
      opts = { ...opts, ...patch };
      host?.requestUpdate();
    }
  }, () => {
    try {
      chart.detachPrimitive(prim);
    } catch {
    }
  });
}
function chipLeft(x, w, left, right) {
  const gap = 4;
  if (x + gap + w <= right) return x + gap;
  return Math.max(left, x - gap - w);
}
function createVerticalLine(chart, options) {
  let opts = { lineStyle: "dashed", lineWidth: 1, ...options };
  timeToSeconds(opts.time);
  let host = null;
  const prim = {
    zOrder: "normal",
    attached(h) {
      host = h;
    },
    detached() {
      host = null;
    },
    draw(s) {
      const logical = chart.timeScale().timeToLogical(opts.time);
      if (logical === null) return;
      const x = s.logicalToX(logical);
      const { ctx, pane, pixelRatio: r } = s;
      if (x < pane.x - 1 || x > pane.x + pane.width + 1) return;
      const color = opts.color ?? s.colors.mutedText;
      const w = Math.max(1, Math.round(opts.lineWidth * r));
      const xc = (Math.floor(x * r) + 0.5) / r;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = w / r;
      ctx.setLineDash(dashPattern(opts.lineStyle, w).map((d) => d / r));
      ctx.beginPath();
      ctx.moveTo(xc, pane.y);
      ctx.lineTo(xc, pane.y + pane.height);
      ctx.stroke();
      ctx.setLineDash([]);
      if (opts.label) {
        const size = Math.max(12, s.fontSize);
        ctx.font = `600 ${size}px ${s.fontFamily}`;
        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        const tw = ctx.measureText(opts.label).width;
        const cw = Math.ceil(tw + 12);
        const ch = size + 8;
        const cx = chipLeft(xc, cw, pane.x + 2, pane.x + pane.width - 2);
        const cy = pane.y + 34;
        const fill = opts.color ?? s.colors.tagBackground;
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(cx + 4, cy);
        ctx.arcTo(cx + cw, cy, cx + cw, cy + ch, 4);
        ctx.arcTo(cx + cw, cy + ch, cx, cy + ch, 4);
        ctx.arcTo(cx, cy + ch, cx, cy, 4);
        ctx.arcTo(cx, cy, cx + cw, cy, 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = opts.color ? readableTextOn(opts.color) : s.colors.tagText;
        ctx.fillText(opts.label, cx + 6, cy + ch / 2 + 0.5);
      }
      ctx.restore();
    }
  };
  chart.attachPrimitive(prim);
  return removable({
    applyOptions(patch) {
      opts = { ...opts, ...patch };
      timeToSeconds(opts.time);
      host?.requestUpdate();
    },
    options: () => ({ ...opts })
  }, () => {
    try {
      chart.detachPrimitive(prim);
    } catch {
    }
  });
}

// src/plugins/extras/series/stacked-area.ts
var sum = (v) => {
  let t = 0;
  for (const x of v) t += x;
  return t;
};
function drawStacked(s) {
  const { ctx, rows, from, to, x, y, options: o } = s;
  let layers = 0;
  for (let i = from; i <= to; i++) {
    const r = rows[i];
    if (r) layers = Math.max(layers, r.values.length);
  }
  if (layers === 0) return;
  const palette = seriesPalette(s.colors);
  const colour = (k) => o.colors?.[k] ?? palette[k % palette.length];
  const base = y(0);
  const stride = Math.max(1, Math.floor(1 / Math.max(1e-3, s.barSpacing)));
  ctx.lineJoin = "round";
  const segs = [];
  let cur = [];
  for (let i = from; i <= to; i += stride) {
    if (rows[i]) cur.push(i);
    else if (cur.length) {
      segs.push(cur);
      cur = [];
    }
  }
  if (cur.length) segs.push(cur);
  for (let k = layers - 1; k >= 0; k--) {
    for (const seg of segs) {
      if (seg.length < 2) continue;
      const topY = new Float64Array(seg.length);
      const botY = new Float64Array(seg.length);
      seg.forEach((ri, n) => {
        const v = rows[ri].values;
        let t = 0;
        for (let j = 0; j <= k; j++) {
          if (j === k) botY[n] = y(t);
          t += v[j] ?? 0;
        }
        topY[n] = y(t);
      });
      ctx.beginPath();
      ctx.moveTo(x(seg[0]), topY[0]);
      for (let n = 1; n < seg.length; n++) ctx.lineTo(x(seg[n]), topY[n]);
      for (let n = seg.length - 1; n >= 0; n--) ctx.lineTo(x(seg[n]), k === 0 ? base : botY[n]);
      ctx.closePath();
      ctx.fillStyle = alphaOf(colour(k), o.fillOpacity);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x(seg[0]), topY[0]);
      for (let n = 1; n < seg.length; n++) ctx.lineTo(x(seg[n]), topY[n]);
      ctx.strokeStyle = colour(k);
      ctx.lineWidth = Math.max(1, Math.round(o.lineWidth * s.pixelRatio));
      ctx.stroke();
    }
  }
}
var StackedAreaSeries = {
  type: "stacked-area",
  defaults: { fillOpacity: 0.78, lineWidth: 1.5 },
  normalize(input) {
    if (input.values === void 0) return null;
    const v = input.values;
    if (!Array.isArray(v) || v.length === 0 || v.some((n) => typeof n !== "number" || !Number.isFinite(n) || n < 0)) {
      throw new TypeError(`Chartist Lite: stacked area row needs "values": a non-empty array of finite numbers from 0 up (time ${JSON.stringify(input.time)})`);
    }
    return { time: copyTime(input.time), values: [...v], value: sum(v) };
  },
  value: (r) => r.value ?? sum(r.values),
  low: () => 0,
  high: (r) => r.value ?? sum(r.values),
  lastValueColor: (_r, o, c) => o.colors?.[0] ?? seriesPalette(c)[0],
  draw: drawStacked,
  crosshairMarker: (r, o, c) => ({ price: r.value ?? sum(r.values), color: o.colors?.[r.values.length - 1] ?? seriesPalette(c)[(r.values.length - 1) % 6] })
};

// src/plugins/extras/series/heatmap.ts
var LEVELS = 24;
function peakPrice(r) {
  let best = 0;
  for (let i = 1; i < r.cells.length; i++) if (r.cells[i] > r.cells[best]) best = i;
  return r.low + (best + 0.5) * r.step;
}
function drawHeat(s) {
  const { ctx, rows, from, to, x, y, options: o } = s;
  const colour = o.color ?? s.colors.line;
  const fills = [];
  for (let k = 0; k <= LEVELS; k++) fills.push(alphaOf(colour, k / LEVELS * o.maxOpacity));
  const half = s.barSpacing / 2;
  let level = -1;
  for (let i = from; i <= to; i++) {
    const r = rows[i];
    if (!r) continue;
    const x0 = Math.round(x(i) - half);
    const w = Math.max(1, Math.round(x(i) + half) - x0);
    for (let c = 0; c < r.cells.length; c++) {
      const v = r.cells[c];
      if (!(v >= o.floor)) continue;
      const yTop = y(r.low + (c + 1) * r.step);
      const yBot = y(r.low + c * r.step);
      if (!Number.isFinite(yTop) || !Number.isFinite(yBot)) continue;
      const top = Math.round(yTop);
      const lv = Math.max(1, Math.min(LEVELS, Math.round(v * LEVELS)));
      if (lv !== level) {
        ctx.fillStyle = fills[lv];
        level = lv;
      }
      ctx.fillRect(x0, top, w, Math.max(1, Math.round(yBot) - top));
    }
  }
}
var HeatmapSeries = {
  type: "heatmap",
  defaults: { maxOpacity: 0.95, floor: 0.04 },
  normalize(input) {
    if (input.cells === void 0 && input.low === void 0) return null;
    const { low, step, cells } = input;
    const at = `(time ${JSON.stringify(input.time)})`;
    if (typeof low !== "number" || !Number.isFinite(low)) throw new TypeError(`Chartist Lite: heatmap row needs a finite "low" ${at}`);
    if (typeof step !== "number" || !(step > 0) || !Number.isFinite(step)) throw new TypeError(`Chartist Lite: heatmap row needs a "step" above 0 ${at}`);
    if (!Array.isArray(cells) || cells.length === 0 || cells.some((c) => typeof c !== "number" || !Number.isFinite(c))) {
      throw new TypeError(`Chartist Lite: heatmap row needs "cells": a non-empty array of intensities ${at}`);
    }
    const row = { time: copyTime(input.time), low, step, cells: cells.map((c) => Math.max(0, Math.min(1, c))) };
    row.value = peakPrice(row);
    return row;
  },
  value: (r) => r.value ?? peakPrice(r),
  low: (r) => r.low,
  high: (r) => r.low + r.step * r.cells.length,
  lastValueColor: (_r, o, c) => o.color ?? c.line,
  draw: drawHeat,
  crosshairMarker: (r, o, c) => ({ price: r.value ?? peakPrice(r), color: o.color ?? c.line })
};

// src/plugins/extras/series/rounded-candles.ts
function cornerRadius(radius, w, h) {
  return Math.max(0, Math.min(radius * (w / 2), h / 2));
}
function path(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function drawRounded(s) {
  const layout = candleLayout(s.barSpacing, s.pixelRatio);
  if (layout.mode === "columns" || layout.body < 6) {
    CandlestickSeries.draw(s);
    return;
  }
  const { ctx, rows, from, to, x, y, options: o, colors } = s;
  const up = o.upColor ?? colors.up;
  const down = o.downColor ?? colors.down;
  const { body, wick } = layout;
  for (let pass = 0; pass < 2; pass++) {
    const wantUp = pass === 0;
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const r = rows[i];
      if (!r || r.close >= r.open !== wantUp) continue;
      const left = Math.round(x(i) - body / 2);
      if (o.wickVisible) {
        const top2 = Math.round(y(r.high));
        const bottom = Math.round(y(r.low));
        if (Number.isFinite(top2) && Number.isFinite(bottom)) path(ctx, left + (body - wick) / 2, top2, wick, Math.max(1, bottom - top2), wick / 2);
      }
      const yo = y(r.open);
      const yc = y(r.close);
      if (!Number.isFinite(yo) || !Number.isFinite(yc)) continue;
      const top = Math.round(Math.min(yo, yc));
      const h = Math.max(2, Math.round(Math.max(yo, yc)) - top);
      path(ctx, left, top, body, h, cornerRadius(o.radius, body, h));
    }
    ctx.fillStyle = wantUp ? up : down;
    ctx.fill();
  }
}
var RoundedCandlesSeries = {
  ...CandlestickSeries,
  type: "rounded-candles",
  defaults: { ...CandlestickSeries.defaults, radius: 0.5 },
  draw: drawRounded
};

// src/plugins/extras/series/whisker-box.ts
var KEYS = ["min", "q1", "median", "q3", "max"];
function boxWidth(spacing) {
  let w = Math.max(3, Math.min(40, Math.round(spacing * 0.6)));
  if (w % 2 === 0) w += 1;
  return w;
}
function drawBoxes(s) {
  const { ctx, rows, from, to, x, y, options: o } = s;
  const colour = o.color ?? s.colors.line;
  const w = boxWidth(s.barSpacing);
  const line = Math.max(1, Math.round(s.pixelRatio));
  const cap = Math.max(3, Math.floor(w * 0.6));
  ctx.fillStyle = alphaOf(colour, o.fillOpacity);
  ctx.beginPath();
  for (let i = from; i <= to; i++) {
    const r = rows[i];
    if (!r) continue;
    const yTop = y(r.q3);
    const yBot = y(r.q1);
    if (!Number.isFinite(yTop) || !Number.isFinite(yBot)) continue;
    const left = Math.round(x(i)) - (w - 1) / 2;
    const top = Math.round(yTop);
    ctx.rect(left, top, w, Math.max(1, Math.round(yBot) - top));
  }
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = line;
  ctx.beginPath();
  const half = line % 2 === 1 ? 0.5 : 0;
  for (let i = from; i <= to; i++) {
    const r = rows[i];
    if (!r) continue;
    const cx = Math.round(x(i)) + half;
    const yMax = Math.round(y(r.max)) + half;
    const yMin = Math.round(y(r.min)) + half;
    const yQ3 = Math.round(y(r.q3)) + half;
    const yQ1 = Math.round(y(r.q1)) + half;
    const yMed = Math.round(y(r.median)) + half;
    if (![yMax, yMin, yQ3, yQ1, yMed].every(Number.isFinite)) continue;
    const left = Math.round(x(i)) - (w - 1) / 2 + half;
    ctx.moveTo(cx, yMax);
    ctx.lineTo(cx, yQ3);
    ctx.moveTo(cx, yQ1);
    ctx.lineTo(cx, yMin);
    ctx.moveTo(cx - cap / 2, yMax);
    ctx.lineTo(cx + cap / 2, yMax);
    ctx.moveTo(cx - cap / 2, yMin);
    ctx.lineTo(cx + cap / 2, yMin);
    ctx.rect(left, yQ3, w - 1, Math.max(0, yQ1 - yQ3));
  }
  ctx.stroke();
  ctx.lineWidth = line * 2;
  ctx.beginPath();
  for (let i = from; i <= to; i++) {
    const r = rows[i];
    if (!r) continue;
    const ym = Math.round(y(r.median));
    if (!Number.isFinite(ym)) continue;
    const left = Math.round(x(i)) - (w - 1) / 2;
    ctx.moveTo(left, ym);
    ctx.lineTo(left + w, ym);
  }
  ctx.stroke();
}
var WhiskerBoxSeries = {
  type: "whisker-box",
  defaults: { fillOpacity: 0.22 },
  normalize(input) {
    if (KEYS.every((k) => input[k] === void 0)) return null;
    const at = `(time ${JSON.stringify(input.time)})`;
    const v = [];
    for (const k of KEYS) {
      const n = input[k];
      if (typeof n !== "number" || !Number.isFinite(n)) throw new TypeError(`Chartist Lite: whisker box row needs a finite "${k}" ${at}`);
      v.push(n);
    }
    for (let i = 1; i < v.length; i++) {
      if (v[i] < v[i - 1]) throw new TypeError(`Chartist Lite: whisker box row needs min <= q1 <= median <= q3 <= max ${at}`);
    }
    return { time: copyTime(input.time), min: v[0], q1: v[1], median: v[2], q3: v[3], max: v[4] };
  },
  value: (r) => r.median,
  low: (r) => r.min,
  high: (r) => r.max,
  lastValueColor: (_r, o, c) => o.color ?? c.line,
  draw: drawBoxes,
  crosshairMarker: (r, o, c) => ({ price: r.median, color: o.color ?? c.line })
};
export {
  HeatmapSeries,
  RANGE_KEYS,
  REPLAY_SPEEDS,
  RoundedCandlesSeries,
  StackedAreaSeries,
  WhiskerBoxSeries,
  accentFor,
  addMonths,
  alertsFromJSON,
  alertsToJSON,
  bandExtent,
  chipLeft,
  civilOfDay,
  contrastRatio,
  createBands,
  createCompare,
  createGoToRealtimeButton,
  createImageWatermark,
  createPartialPriceLine,
  createPriceAlerts,
  createRangeSwitcher,
  createReplay,
  createSessionBreaks,
  createTooltip,
  createVerticalLine,
  createWatermark,
  createZones,
  crossings,
  dayStarts,
  daysInMonth,
  describeBar,
  describeChange,
  firstVisibleRef,
  fitFontSize,
  isIntraday,
  isLeapYear,
  layoutAlertChips,
  logicalRangeFor,
  nearestLine,
  newestBarHidden,
  nextIndex,
  pairEdges,
  percentChange,
  percentText,
  placeBlock,
  placeFloating,
  placeTracking,
  rangeStartDay,
  rebaseFactor,
  resolveRange,
  scaleRows,
  seriesPalette,
  snapPrice,
  startIndexAt,
  stepIndex,
  switcherColors,
  tickReplay,
  zoneMidnightSeconds
};
