/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */
import {
  isSeriesTypeName,
  seriesShape
} from "./chunk-MKIDNLC3.js";

// src/element/parse.ts
var DEFAULT_HEIGHT = "360px";
var LENGTH_RE = /^\d+(?:\.\d+)?(?:px|vh|svh|dvh|em|rem|%)?$/;
var FALSE_WORDS = /* @__PURE__ */ new Set(["false", "0", "off", "no", "hidden"]);
function parseBoolAttr(value, fallback) {
  if (value === null) return fallback;
  return !FALSE_WORDS.has(value.trim().toLowerCase());
}
function parseHeight(value) {
  if (value === null || value.trim() === "") return { height: DEFAULT_HEIGHT };
  const v = value.trim();
  if (!LENGTH_RE.test(v)) return { height: DEFAULT_HEIGHT, issue: `height "${value}" is not a number or a CSS length such as 360, 50vh or 24rem` };
  return { height: /^\d+(?:\.\d+)?$/.test(v) ? `${v}px` : v };
}
function parseElementConfig(get) {
  const issues = [];
  const rawType = get("type");
  let type = "candlestick";
  if (rawType !== null && rawType.trim() !== "") {
    const t = rawType.trim().toLowerCase();
    if (isSeriesTypeName(t)) type = t;
    else issues.push(`type "${rawType}" is not one of candlestick, line, area, bar, histogram, baseline`);
  }
  const rawTheme = get("theme");
  let theme = "auto";
  if (rawTheme !== null && rawTheme.trim() !== "") {
    const t = rawTheme.trim().toLowerCase();
    if (t === "light" || t === "dark" || t === "auto") theme = t;
    else issues.push(`theme "${rawTheme}" is not light, dark or auto`);
  }
  const h = parseHeight(get("height"));
  if (h.issue) issues.push(h.issue);
  const tz = get("time-zone");
  return {
    config: {
      type,
      theme,
      height: h.height,
      timeZone: tz !== null && tz.trim() !== "" ? tz.trim() : null,
      volume: parseBoolAttr(get("volume"), false),
      attribution: parseBoolAttr(get("attribution"), true),
      ariaLabel: get("aria-label")
    },
    issues
  };
}
var ALIASES = {
  time: "time",
  date: "time",
  datetime: "time",
  timestamp: "time",
  t: "time",
  open: "open",
  o: "open",
  high: "high",
  h: "high",
  low: "low",
  l: "low",
  close: "close",
  c: "close",
  volume: "volume",
  vol: "volume",
  v: "volume",
  value: "value"
};
var DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;
var DATE_TIME_RE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;
var NUMBER_RE = /^-?\d+(?:\.\d+)?$/;
function parseTime(value, where = "row") {
  if (typeof value === "number") return value > 1e11 ? Math.floor(value / 1e3) : value;
  if (value && typeof value === "object") return value;
  if (typeof value !== "string") throw new TypeError(`Chartist Lite: ${where}: missing time`);
  const s = value.trim();
  if (DATE_ONLY_RE.test(s)) return s;
  if (NUMBER_RE.test(s)) return parseTime(Number(s), where);
  const ms = Date.parse(DATE_TIME_RE.test(s) ? `${s.replace(" ", "T")}Z` : s);
  if (Number.isNaN(ms)) throw new TypeError(`Chartist Lite: ${where}: cannot read the time "${value}"; use YYYY-MM-DD, an ISO date and time, or UNIX seconds`);
  return Math.floor(ms / 1e3);
}
function timeKey(time) {
  if (typeof time === "number") return time;
  if (typeof time === "string") return Date.parse(`${time}T00:00:00Z`) / 1e3;
  const b = time;
  return Date.UTC(b.year, b.month - 1, b.day) / 1e3;
}
function parseNumber(cell, field, where) {
  if (cell === void 0 || cell === null) return void 0;
  if (typeof cell === "number") return Number.isFinite(cell) ? cell : void 0;
  const s = String(cell).trim();
  if (s === "") return void 0;
  const n = Number(s);
  if (!Number.isFinite(n)) throw new TypeError(`Chartist Lite: ${where}: ${field} "${s}" is not a number`);
  return n;
}
function splitCsv(text) {
  const src = text.charCodeAt(0) === 65279 ? text.slice(1) : text;
  const firstLine = src.slice(0, Math.max(0, src.search(/\r|\n/)) || src.length);
  const delim = [",", ";", "	"].reduce((best, d) => firstLine.split(d).length > firstLine.split(best).length ? d : best, ",");
  const out = [];
  let row = [];
  let cell = "";
  let quoted = false;
  let any = false;
  const endRow = () => {
    row.push(cell);
    if (row.length > 1 || row[0].trim() !== "") out.push(row);
    row = [];
    cell = "";
    any = false;
  };
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === "") {
      quoted = true;
      any = true;
    } else if (ch === delim) {
      row.push(cell);
      cell = "";
      any = true;
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      endRow();
    } else {
      cell += ch;
      any = true;
    }
  }
  if (any || cell !== "" || row.length) endRow();
  return out;
}
function canonicalizeKeys(raw) {
  const out = {};
  for (const key of Object.keys(raw)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    const canon = ALIASES[key.trim().toLowerCase()] ?? key;
    if (!(canon in out) || canon === key) out[canon] = raw[key];
  }
  return out;
}
function canonicalRows(input) {
  if (!Array.isArray(input)) throw new TypeError("Chartist Lite: data must be an array of rows");
  return input.map((item, i) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new TypeError(`Chartist Lite: row ${i + 1} is not an object`);
    const r = canonicalizeKeys(item);
    r.time = parseTime(r.time, `row ${i + 1}`);
    return r;
  });
}
function rowsFromCsv(text) {
  const records = splitCsv(text);
  if (records.length === 0) return [];
  const header = records[0].map((h) => ALIASES[h.trim().toLowerCase()] ?? h.trim().toLowerCase());
  if (!header.includes("time")) throw new TypeError("Chartist Lite: the CSV needs a header row with a time (or date) column, for example time,open,high,low,close,volume");
  const out = [];
  for (let r = 1; r < records.length; r++) {
    const rec = records[r];
    const obj = {};
    header.forEach((name, c) => {
      const cell = rec[c];
      if (cell !== void 0 && cell.trim() !== "") obj[name] = cell.trim();
    });
    obj.time = parseTime(obj.time, `CSV line ${r + 1}`);
    out.push(obj);
  }
  return out;
}
function parseRows(text) {
  const trimmed = text.replace(/^﻿/, "").trim();
  if (trimmed === "") return [];
  if (trimmed[0] === "[" || trimmed[0] === "{") {
    let json;
    try {
      json = JSON.parse(trimmed);
    } catch (e) {
      throw new SyntaxError(`Chartist Lite: the data is not valid JSON (${e.message})`);
    }
    if (!Array.isArray(json) && json && typeof json === "object") {
      const o = json;
      json = Array.isArray(o.data) ? o.data : o.rows;
    }
    return canonicalRows(json);
  }
  return rowsFromCsv(trimmed);
}
function sortRows(rows) {
  let sorted = true;
  for (let i = 1; i < rows.length && sorted; i++) if (timeKey(rows[i].time) < timeKey(rows[i - 1].time)) sorted = false;
  if (sorted) return rows;
  return rows.map((row, i) => ({ row, i, k: timeKey(row.time) })).sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.row);
}
function shapeRows(rows, shape, type) {
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const where = `row ${i + 1}`;
    if (shape === "value") {
      const v = parseNumber(r.value ?? r.close, "value", where);
      out.push(v === void 0 ? { time: r.time } : { time: r.time, value: v });
    } else {
      const o = parseNumber(r.open, "open", where);
      const h = parseNumber(r.high, "high", where);
      const l = parseNumber(r.low, "low", where);
      const c = parseNumber(r.close, "close", where);
      if (o === void 0 && h === void 0 && l === void 0 && c === void 0 && r.value === void 0) {
        out.push({ time: r.time });
      } else if (o === void 0 || h === void 0 || l === void 0 || c === void 0) {
        throw new TypeError(`Chartist Lite: ${where}: ${type ?? "this"} data needs open, high, low and close; use type="line" for a single value per row`);
      } else out.push({ time: r.time, open: o, high: h, low: l, close: c });
    }
  }
  return out;
}
function shapeRowsForType(rows, type) {
  return shapeRows(rows, seriesShape(type), type);
}
function volumeRows(rows) {
  return rows.map((r, i) => {
    const v = parseNumber(r.volume, "volume", `row ${i + 1}`);
    return v === void 0 ? { time: r.time } : { time: r.time, value: v };
  });
}

export {
  DEFAULT_HEIGHT,
  parseElementConfig,
  parseTime,
  splitCsv,
  canonicalRows,
  parseRows,
  sortRows,
  shapeRowsForType,
  volumeRows
};
