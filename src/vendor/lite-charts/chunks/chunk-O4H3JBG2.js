/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */

// src/core/format.ts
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

// src/core/theme.ts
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

// src/render/pixel.ts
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

export {
  MINUS_SIGN,
  formatPrice,
  formatPercent,
  formatClock,
  formatDayMonth,
  formatMonth,
  formatStamp,
  resolvePriceFormat,
  lightTheme,
  darkTheme,
  readableTextOn,
  parseColor,
  deviceWidth,
  crispCoord,
  hairline,
  COLUMN_MODE_BELOW,
  candleLayout
};
