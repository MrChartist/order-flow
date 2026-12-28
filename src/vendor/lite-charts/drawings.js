/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */
import {
  css,
  cssReset
} from "./chunks/chunk-QYJCQMF2.js";
import {
  MINUS_SIGN,
  crispCoord,
  deviceWidth,
  formatPercent,
  lightTheme
} from "./chunks/chunk-O4H3JBG2.js";
import {
  timeToSeconds
} from "./chunks/chunk-MECEXR6V.js";
import {
  __export
} from "./chunks/chunk-MIX3ZO4P.js";

// src/drawings/contract.ts
var GROUP_ORDER = [
  { id: "lines", label: "Lines" },
  { id: "channels", label: "Channels and pitchforks" },
  { id: "fib", label: "Fibonacci and Gann" },
  { id: "shapes", label: "Shapes" },
  { id: "measure", label: "Measure and analysis" },
  { id: "positions", label: "Positions" },
  { id: "annotate", label: "Annotate" }
];
function readNumbers(raw, min, max, count = 24) {
  if (!Array.isArray(raw)) return void 0;
  const out = [];
  for (const v of raw) if (typeof v === "number" && Number.isFinite(v) && v >= min && v <= max && !out.includes(v)) out.push(v);
  return out.slice(0, count);
}

// src/drawings/engine.ts
var BODY = 100;
function registry(defs) {
  const m = /* @__PURE__ */ new Map();
  for (const d of defs) {
    if (!d || typeof d.id !== "string" || typeof d.render !== "function" || typeof d.hit !== "function") throw new TypeError("Chartist Lite: a tool definition needs an id, render and hit");
    if (!m.has(d.id)) m.set(d.id, d);
  }
  return m;
}
function handlePoints(def, d, pts, view) {
  return def.handles ? def.handles(d, pts, view) : pts.slice();
}
function hitWith(def, d, pts, p, tol, view) {
  const hs = handlePoints(def, d, pts, view);
  for (let i = 0; i < hs.length; i++) if (Math.hypot(p.x - hs[i].x, p.y - hs[i].y) <= tol + 2) return i;
  return def.hit(d, pts, p, tol, view) ? BODY : -1;
}
function paintBox(def, pts, pad = 200) {
  if (!def || def.bounds === "pane" || pts.length === 0) return null;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of pts) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    if (p.x < x0) x0 = p.x;
    if (p.x > x1) x1 = p.x;
    if (p.y < y0) y0 = p.y;
    if (p.y > y1) y1 = p.y;
  }
  if (x0 === Infinity) return null;
  if (def.id === "channel" && pts.length === 3) {
    const [a, b, c] = pts;
    const off = c.y - (b.x === a.x ? a.y : a.y + (b.y - a.y) * (c.x - a.x) / (b.x - a.x));
    y0 = Math.min(y0, y0 + off);
    y1 = Math.max(y1, y1 + off);
  }
  return { x: x0 - pad, y: y0 - pad, width: x1 - x0 + 2 * pad, height: y1 - y0 + 2 * pad };
}
function overlaps(a, b) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}
function groupsFor(defs) {
  const out = [];
  const known = new Set(GROUP_ORDER.map((g) => g.id));
  for (const g of GROUP_ORDER) {
    const tools = defs.filter((t) => t.group === g.id).map((t) => t.id);
    if (tools.length) out.push({ id: g.id, label: g.label, tools });
  }
  for (const t of defs) {
    if (known.has(t.group)) continue;
    const g = out.find((x) => x.id === t.group);
    if (g) g.tools.push(t.id);
    else out.push({ id: t.group, label: t.group, tools: [t.id] });
  }
  return out;
}
function keysFor(defs) {
  const out = {};
  const taken = /* @__PURE__ */ new Set();
  for (const t of defs) if (t.key && !taken.has(t.key)) {
    out[t.id] = t.key;
    taken.add(t.key);
  }
  return out;
}

// src/drawings/geometry.ts
var geometry_exports = {};
__export(geometry_exports, {
  FIB_LEVELS: () => FIB_LEVELS,
  arcThrough: () => arcThrough,
  arrowHead: () => arrowHead,
  capPoints: () => capPoints,
  chunkBoxes: () => chunkBoxes,
  circleThrough: () => circleThrough,
  clipLine: () => clipLine,
  constrainAngle: () => constrainAngle,
  distToPolygon: () => distToPolygon,
  distToPolyline: () => distToPolyline,
  distToPolylineChunked: () => distToPolylineChunked,
  distToSegment: () => distToSegment,
  ellipsePoints: () => ellipsePoints,
  fibPrices: () => fibPrices,
  formatSpan: () => formatSpan,
  inBox: () => inBox,
  inPolygon: () => inPolygon,
  measureStats: () => measureStats,
  nearestOhlc: () => nearestOhlc,
  positionStats: () => positionStats,
  rotatedRectCorners: () => rotatedRectCorners,
  sampleBezier: () => sampleBezier,
  screenAngle: () => screenAngle,
  simplifyPath: () => simplifyPath
});
function distToSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
function distToPolyline(p, pts) {
  if (pts.length === 1) return Math.hypot(p.x - pts[0].x, p.y - pts[0].y);
  let d = Infinity;
  for (let i = 1; i < pts.length; i++) d = Math.min(d, distToSegment(p, pts[i - 1], pts[i]));
  return d;
}
function clipLine(a, b, r, mode) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = mode === "extended" ? -Infinity : 0;
  let t1 = mode === "segment" ? 1 : Infinity;
  if (dx === 0 && dy === 0) return mode === "segment" ? [a, b] : null;
  const p = [-dx, dx, -dy, dy];
  const q = [a.x - r.x, r.x + r.width - a.x, a.y - r.y, r.y + r.height - a.y];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return null;
      continue;
    }
    const t = q[i] / p[i];
    if (p[i] < 0) {
      if (t > t1) return null;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return null;
      if (t < t1) t1 = t;
    }
  }
  if (!Number.isFinite(t0) || !Number.isFinite(t1)) return null;
  return [{ x: a.x + t0 * dx, y: a.y + t0 * dy }, { x: a.x + t1 * dx, y: a.y + t1 * dy }];
}
function perpendicular(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
function simplifyPath(points, tolerance = 1.5) {
  if (points.length <= 2) return points.slice();
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    let max = 0;
    let at = -1;
    for (let i = s + 1; i < e; i++) {
      const d = perpendicular(points[i], points[s], points[e]);
      if (d > max) {
        max = d;
        at = i;
      }
    }
    if (at >= 0 && max > tolerance) {
      keep[at] = 1;
      stack.push([s, at], [at, e]);
    }
  }
  return points.filter((_, i) => keep[i] === 1);
}
function arrowHead(tail, tip, size) {
  const len = Math.hypot(tip.x - tail.x, tip.y - tail.y);
  if (!(len > 1e-8) || !(size > 0)) return null;
  const ux = (tip.x - tail.x) / len;
  const uy = (tip.y - tail.y) / len;
  const s = Math.min(len * 0.5, size);
  return [
    { x: tip.x - s * ux - s * 0.5 * uy, y: tip.y - s * uy + s * 0.5 * ux },
    { x: tip.x, y: tip.y },
    { x: tip.x - s * ux + s * 0.5 * uy, y: tip.y - s * uy - s * 0.5 * ux }
  ];
}
function constrainAngle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const step = Math.PI / 4;
  const ang = Math.round(Math.atan2(dy, dx) / step) * step;
  const cx = Math.round(Math.cos(ang) * 1e9) / 1e9;
  const cy = Math.round(Math.sin(ang) * 1e9) / 1e9;
  const along = dx * cx + dy * cy;
  return { x: a.x + along * cx, y: a.y + along * cy };
}
var FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
function fibPrices(start, end, levels = FIB_LEVELS) {
  return levels.map((l) => end - (end - start) * l);
}
function formatSpan(seconds) {
  const s = Math.abs(Math.round(seconds));
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return m % 60 ? `${h}h ${m % 60}m` : `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 14) return h % 24 ? `${d}d ${h % 24}h` : `${d}d`;
  return `${Math.round(d / 7)}w`;
}
function measureStats(a, b) {
  const change = b.price - a.price;
  return {
    change,
    percent: a.price !== 0 ? change / Math.abs(a.price) * 100 : 0,
    bars: Math.round(b.logical - a.logical),
    seconds: b.time - a.time,
    dir: change > 0 ? 1 : change < 0 ? -1 : 0
  };
}
function positionStats(entry, target, stop) {
  const reward = Math.abs(target - entry);
  const risk = Math.abs(entry - stop);
  return {
    reward,
    risk,
    ratio: risk > 0 ? reward / risk : 0,
    targetPct: entry !== 0 ? (target - entry) / Math.abs(entry) * 100 : 0,
    stopPct: entry !== 0 ? (stop - entry) / Math.abs(entry) * 100 : 0
  };
}
function nearestOhlc(row, price) {
  if (!row) return price;
  let best = price;
  let d = Infinity;
  for (const k of ["open", "high", "low", "close", "value"]) {
    const v = row[k];
    if (typeof v === "number" && Math.abs(v - price) < d) {
      d = Math.abs(v - price);
      best = v;
    }
  }
  return best;
}
function inBox(p, a, b, tol = 0) {
  return p.x >= Math.min(a.x, b.x) - tol && p.x <= Math.max(a.x, b.x) + tol && p.y >= Math.min(a.y, b.y) - tol && p.y <= Math.max(a.y, b.y) + tol;
}
function inPolygon(p, poly) {
  let inside2 = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside2 = !inside2;
  }
  return inside2;
}
function distToPolygon(p, poly) {
  if (poly.length < 2) return poly.length ? Math.hypot(p.x - poly[0].x, p.y - poly[0].y) : Infinity;
  let d = distToSegment(p, poly[poly.length - 1], poly[0]);
  for (let i = 1; i < poly.length; i++) d = Math.min(d, distToSegment(p, poly[i - 1], poly[i]));
  return d;
}
function ellipsePoints(c, rx, ry, n = 64) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / n * Math.PI * 2;
    out.push({ x: c.x + rx * Math.cos(t), y: c.y + ry * Math.sin(t) });
  }
  return out;
}
function circleThrough(a, b, c) {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  if (Math.abs(d) < 1e-9) return null;
  const a2 = a.x * a.x + a.y * a.y, b2 = b.x * b.x + b.y * b.y, c2 = c.x * c.x + c.y * c.y;
  const x = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d;
  const y = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d;
  return { x, y, r: Math.hypot(a.x - x, a.y - y) };
}
function arcThrough(a, b, c, n = 48) {
  const k = circleThrough(a, b, c);
  if (!k || k.r > 1e5) return [a, c];
  const t0 = Math.atan2(a.y - k.y, a.x - k.x);
  const tb = Math.atan2(b.y - k.y, b.x - k.x);
  let t1 = Math.atan2(c.y - k.y, c.x - k.x);
  const norm = (t) => (t % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  const ccw = norm(tb - t0) < norm(t1 - t0);
  if (ccw) {
    while (t1 < t0) t1 += 2 * Math.PI;
  } else {
    while (t1 > t0) t1 -= 2 * Math.PI;
  }
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + (t1 - t0) * i / n;
    out.push({ x: k.x + k.r * Math.cos(t), y: k.y + k.r * Math.sin(t) });
  }
  return out;
}
function sampleBezier(start, end, control, n = 48) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push({ x: u * u * start.x + 2 * u * t * control.x + t * t * end.x, y: u * u * start.y + 2 * u * t * control.y + t * t * end.y });
  }
  return out;
}
function rotatedRectCorners(a, b, c) {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length < 1e-8) return null;
  const nx = -(b.y - a.y) / length, ny = (b.x - a.x) / length;
  const height = (c.x - a.x) * nx + (c.y - a.y) * ny;
  return [a, b, { x: b.x + height * nx, y: b.y + height * ny }, { x: a.x + height * nx, y: a.y + height * ny }];
}
function chunkBoxes(pts, size = 32) {
  const out = [];
  for (let s = 0; s < pts.length - 1; s += size) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const e = Math.min(pts.length - 1, s + size);
    for (let i = s; i <= e; i++) {
      const p = pts[i];
      if (p.x < x0) x0 = p.x;
      if (p.x > x1) x1 = p.x;
      if (p.y < y0) y0 = p.y;
      if (p.y > y1) y1 = p.y;
    }
    out.push({ x: x0, y: y0, width: x1 - x0, height: y1 - y0 });
  }
  return out;
}
function distToPolylineChunked(p, pts, boxes, tol, size = 32) {
  if (pts.length < 2) return distToPolyline(p, pts);
  let d = Infinity;
  for (let c = 0; c < boxes.length; c++) {
    const b = boxes[c];
    if (p.x < b.x - tol || p.x > b.x + b.width + tol || p.y < b.y - tol || p.y > b.y + b.height + tol) continue;
    const s = c * size, e = Math.min(pts.length - 1, s + size);
    for (let i = s + 1; i <= e; i++) d = Math.min(d, distToSegment(p, pts[i - 1], pts[i]));
  }
  return d;
}
function capPoints(pts, max) {
  if (pts.length <= max) return pts.slice();
  const out = [];
  for (let i = 0; i < max; i++) out.push(pts[Math.round(i * (pts.length - 1) / (max - 1))]);
  return out;
}
function screenAngle(a, b) {
  return Math.atan2(a.y - b.y, b.x - a.x) * 180 / Math.PI;
}

// src/drawings/paint.ts
var colorOf = (d, c) => d.style.color ?? c.line;
function alpha(color, a) {
  const h = color.trim();
  if (h[0] === "#" && h.length === 7) return `rgba(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)}, ${a})`;
  const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(h);
  return m ? `rgba(${m[1]}, ${m[2]}, ${m[3]}, ${a})` : h;
}
function stroke(rc, d, color, extra = 0, dash = d.style.dash, width) {
  const { ctx } = rc;
  const w = deviceWidth((width ?? d.style.width) + extra, rc.ratio) / rc.ratio;
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash(dash === "dashed" ? [w * 4, w * 3] : []);
  ctx.stroke();
  ctx.setLineDash([]);
}
function guide(rc, d, color, extra = 0, a = 0.7, dash = "solid") {
  const prev = rc.ctx.globalAlpha;
  rc.ctx.globalAlpha = prev * a;
  stroke(rc, d, color, extra, dash, 1);
  rc.ctx.globalAlpha = prev;
}
function crispY(rc, d, y, width = d.style.width) {
  const w = deviceWidth(width, rc.ratio);
  return crispCoord(y, w, rc.ratio) / rc.ratio;
}
function crispX(rc, d, x, width = d.style.width) {
  const w = deviceWidth(width, rc.ratio);
  return crispCoord(x, w, rc.ratio) / rc.ratio;
}
var labelPx = (rc) => Math.max(12, rc.fontSize);
function label(rc, text2, x, y, color, align = "center", opts = {}) {
  const weight = opts.weight ?? 500;
  const w = rc.measure(text2, weight) + 12;
  const h = labelPx(rc) + 8;
  let left = align === "left" ? x : align === "center" ? x - w / 2 : x - w;
  left = Math.max(rc.rect.x + 2, Math.min(rc.rect.x + rc.rect.width - w - 2, left));
  const top = Math.max(rc.rect.y + 2, Math.min(rc.rect.y + rc.rect.height - h - 2, y - h / 2));
  const { ctx } = rc;
  ctx.fillStyle = opts.fill ?? alpha(rc.colors.background, 0.92);
  ctx.beginPath();
  roundRect(ctx, left, top, w, h, 4);
  ctx.fill();
  if (opts.border) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = opts.border;
    ctx.stroke();
  }
  rc.text(text2, left + w / 2, top + h / 2, color, weight, "center");
  return { x: left, y: top, w, h };
}
function roundRect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}
var sign = (v, body) => (/[1-9]/.test(body) ? v > 0 ? "+" : v < 0 ? MINUS_SIGN : "" : "") + body;
var arrowFor = (dir) => dir > 0 ? "\u25B2 " : dir < 0 ? "\u25BC " : "";
var dirText = (rc, dir) => dir > 0 ? rc.colors.upText : dir < 0 ? rc.colors.downText : rc.colors.text;
var dirMark = (rc, dir) => dir > 0 ? rc.colors.up : dir < 0 ? rc.colors.down : rc.colors.text;
function path(ctx, pts, close = false) {
  if (!pts.length) return;
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  if (close) ctx.closePath();
}
function fillPoly(rc, pts, color, a) {
  rc.ctx.beginPath();
  path(rc.ctx, pts, true);
  rc.ctx.fillStyle = alpha(color, a);
  rc.ctx.fill();
}
function lineTo(rc, a, b, mode) {
  const s = clipLine(a, b, rc.rect, mode);
  if (!s) return false;
  rc.ctx.moveTo(s[0].x, s[0].y);
  rc.ctx.lineTo(s[1].x, s[1].y);
  return true;
}
function head(rc, tail, tip, size, color) {
  const h = arrowHead(tail, tip, size);
  if (!h) return;
  rc.ctx.beginPath();
  rc.ctx.moveTo(h[0].x, h[0].y);
  rc.ctx.lineTo(h[1].x, h[1].y);
  rc.ctx.lineTo(h[2].x, h[2].y);
  rc.ctx.closePath();
  rc.ctx.fillStyle = color;
  rc.ctx.fill();
}
function dot(rc, p, r, color, filled = true) {
  rc.ctx.beginPath();
  rc.ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  if (filled) {
    rc.ctx.fillStyle = color;
    rc.ctx.fill();
  } else {
    rc.ctx.lineWidth = 1.5;
    rc.ctx.strokeStyle = color;
    rc.ctx.stroke();
  }
}
function lineYAt(a, b, x) {
  return b.x === a.x ? a.y : a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x);
}
function font(rc, weight = 500, px = labelPx(rc)) {
  rc.ctx.font = `${weight} ${px}px ${rc.fontFamily}`;
  rc.ctx.textBaseline = "middle";
  rc.ctx.direction = "ltr";
}
function spaced(ys, gap) {
  const order = ys.map((y, i) => [y, i]).sort((a, b) => a[0] - b[0]);
  const keep = new Array(ys.length).fill(false);
  let last = -Infinity;
  for (const [y, i] of order) if (Number.isFinite(y) && y - last >= gap) {
    keep[i] = true;
    last = y;
  }
  return keep;
}

// src/drawings/tools/common.ts
var ring = (x, y) => `M${x + 2} ${y}a2 2 0 1 1-4 0a2 2 0 1 1 4 0`;
function nearLine(p, a, b, tol, view, mode = "segment") {
  const s = mode === "segment" ? [a, b] : clipLine(a, b, view.rect, mode);
  return !!s && distToSegment(p, s[0], s[1]) <= tol;
}
var inside = (p, a, b, tol) => inBox(p, a, b, tol);
var level = (pts, i, a) => {
  const out = pts.map((p) => ({ ...p }));
  out[i] = a;
  const price = i === 0 ? a.price : out[0].price;
  for (const q of out) q.price = price;
  return out;
};
function levelsReader(defaults) {
  return (raw) => {
    const o = raw && typeof raw === "object" ? raw : {};
    const lv = readNumbers(o.levels, -5, 10);
    return { levels: lv && lv.length ? lv.sort((a, b) => a - b) : defaults.slice() };
  };
}
var levelsOf = (o, defaults) => {
  const lv = o?.levels;
  return Array.isArray(lv) && lv.length ? lv : defaults;
};
var ratioText = (r) => String(Math.round(r * 1e3) / 1e3);
var ok = (pts, n) => {
  if (pts.length < n) return false;
  for (let i = 0; i < n; i++) if (!Number.isFinite(pts[i].x) || !Number.isFinite(pts[i].y)) return false;
  return true;
};

// src/drawings/tools/basic.ts
var line = (id, name, icon2, key) => {
  const mode = id === "ray" ? "ray" : id === "extended" ? "extended" : "segment";
  return {
    id,
    label: name,
    icon: icon2,
    key,
    group: id === "arrow" ? "annotate" : "lines",
    points: 2,
    bounds: mode === "segment" ? "anchors" : "pane",
    render(rc, d, [a, b], extra) {
      if (!ok([a, b], 2)) return;
      const color = colorOf(d, rc.colors);
      rc.ctx.beginPath();
      if (!lineTo(rc, a, b, mode)) return;
      stroke(rc, d, color, extra);
      if (id === "arrow") head(rc, a, b, 9 + 2 * d.style.width, color);
    },
    hit: (_d, [a, b], p, tol, view) => ok([a, b], 2) && nearLine(p, a, b, tol, view, mode)
  };
};
function positionComplete(pts) {
  const out = pts.map((p) => ({ ...p }));
  if (out.length === 2) out.push({ time: out[1].time, price: out[0].price - (out[1].price - out[0].price) / 2 });
  if (out.length >= 3) out[2].time = out[1].time;
  return out.slice(0, 3);
}
function positionHandle(pts, i, a) {
  const out = pts.map((p) => ({ ...p }));
  out[i] = a;
  if (i === 1 && out[2]) out[2] = { time: a.time, price: out[2].price };
  if (i === 2) out[2] = { time: out[1].time, price: a.price };
  return out;
}
var position = (id, name, icon2, key) => ({
  id,
  label: name,
  icon: icon2,
  key,
  group: "positions",
  points: 2,
  minPoints: 2,
  maxPoints: 3,
  hint: `${name}: entry, then target (the stop starts at half the distance)`,
  complete: positionComplete,
  moveHandle: positionHandle,
  render(rc, d, [a, b, c], extra) {
    if (!ok([a, b, c], 3)) return;
    const { ctx, colors } = rc;
    const x0 = crispX(rc, d, Math.min(a.x, b.x));
    const x1 = crispX(rc, d, Math.max(a.x, b.x));
    ctx.fillStyle = alpha(colors.up, 0.14);
    ctx.fillRect(x0, Math.min(a.y, b.y), x1 - x0, Math.abs(b.y - a.y));
    ctx.fillStyle = alpha(colors.down, 0.14);
    ctx.fillRect(x0, Math.min(a.y, c.y), x1 - x0, Math.abs(c.y - a.y));
    const ye = crispY(rc, d, a.y);
    ctx.beginPath();
    ctx.moveTo(x0, ye);
    ctx.lineTo(x1, ye);
    stroke(rc, d, colors.text, extra);
  },
  labels(rc, d, [a, b, c]) {
    if (!ok([a, b, c], 3)) return;
    const st = positionStats(d.points[0].price, d.points[1].price, d.points[2].price);
    const x = Math.max(a.x, b.x) - 6;
    const fs = labelPx(rc);
    const yt = b.y + (b.y < a.y ? fs : -fs), ys = c.y + (c.y < a.y ? fs : -fs);
    const fits = spaced([yt, ys, a.y], fs + 8);
    label(rc, `Target ${rc.fmt(d.points[1].price)} (${formatPercent(st.targetPct, 2)})`, x, yt, rc.colors.upText, "right");
    label(rc, `Stop ${rc.fmt(d.points[2].price)} (${formatPercent(st.stopPct, 2)})`, x, ys, rc.colors.downText, "right");
    if (fits[2] && Math.abs(a.y - yt) >= fs + 8 && Math.abs(a.y - ys) >= fs + 8) label(rc, `R:R ${st.ratio.toFixed(2)}`, x, a.y, rc.colors.text, "right");
  },
  hit(_d, [a, b, c], p, tol) {
    if (!ok([a, b, c], 3)) return false;
    return inBox(p, { x: a.x, y: Math.min(a.y, b.y, c.y) }, { x: b.x, y: Math.max(a.y, b.y, c.y) }, tol);
  }
});
var horizontal = (id, label0, icon2, key) => ({
  id,
  label: label0,
  icon: icon2,
  key,
  group: "lines",
  points: 1,
  bounds: "pane",
  moveHandle: (pts, _i, a) => [id === "horizontal" ? { time: pts[0].time, price: a.price } : a],
  render(rc, d, [a], extra) {
    if (!ok([a], 1)) return;
    const color = colorOf(d, rc.colors);
    const y = crispY(rc, d, a.y);
    const x0 = id === "horizontal" ? rc.rect.x : Math.max(rc.rect.x, a.x);
    rc.ctx.beginPath();
    rc.ctx.moveTo(x0, y);
    rc.ctx.lineTo(rc.rect.x + rc.rect.width, y);
    stroke(rc, d, color, extra);
    if (d.text) label(rc, d.text, rc.rect.x + rc.rect.width - 4, y - labelPx(rc), color, "right");
  },
  hit: (_d, [a], p, tol) => !!a && Math.abs(p.y - a.y) <= tol && (id === "horizontal" || p.x >= a.x - tol),
  handles: (_d, [a], view) => id === "horizontal" && a ? [{ x: Math.min(Math.max(a.x, view.rect.x + 12), view.rect.x + view.rect.width - 12), y: a.y }] : a ? [a] : [],
  axisTags: (d, c) => [{ price: d.points[0].price, color: d.style.color ?? c.line }]
});
var trend = line("trend", "Trend line", `${ring(5, 19)}${ring(19, 5)}M6.4 17.6L17.6 6.4`, "T");
var ray = line("ray", "Ray", `${ring(5, 19)}M6.4 17.6L20 4M20 4h-5.5M20 4v5.5`);
var extended = line("extended", "Extended line", `${ring(8, 16)}${ring(16, 8)}M2.5 21.5l4.1-4.1M9.4 14.6l5.2-5.2M17.4 6.6l4.1-4.1`);
var arrow = line("arrow", "Arrow", "M5 19L18.5 5.5M11 5.5h7.5V13", "A");
var horizontalLine = horizontal("horizontal", "Horizontal line", `${ring(12, 12)}M2.5 12H10M14 12h7.5`, "H");
var horizontalRay = horizontal("horizontalRay", "Horizontal ray", `${ring(5, 12)}M7 12h14.5M18.5 9l3 3-3 3`);
var vertical = {
  id: "vertical",
  label: "Vertical line",
  key: "V",
  group: "lines",
  points: 1,
  bounds: "pane",
  icon: `${ring(12, 12)}M12 2.5V10M12 14v7.5`,
  moveHandle: (pts, _i, a) => [{ time: a.time, price: pts[0].price }],
  render(rc, d, [a], extra) {
    if (!a || !Number.isFinite(a.x)) return;
    const x = crispX(rc, d, a.x);
    rc.ctx.beginPath();
    rc.ctx.moveTo(x, rc.rect.y);
    rc.ctx.lineTo(x, rc.rect.y + rc.rect.height);
    stroke(rc, d, colorOf(d, rc.colors), extra);
  },
  hit: (_d, [a], p, tol) => !!a && Math.abs(p.x - a.x) <= tol,
  handles: (_d, [a], view) => a ? [{ x: a.x, y: view.rect.y + view.rect.height / 2 }] : []
};
var rectangle = {
  id: "rectangle",
  label: "Rectangle",
  key: "R",
  group: "shapes",
  points: 2,
  icon: "M4 6.5h16v11H4z",
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    const x0 = crispX(rc, d, Math.min(a.x, b.x));
    const x1 = crispX(rc, d, Math.max(a.x, b.x));
    const y0 = crispY(rc, d, Math.min(a.y, b.y));
    const y1 = crispY(rc, d, Math.max(a.y, b.y));
    rc.ctx.fillStyle = alpha(color, 0.1);
    rc.ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    rc.ctx.beginPath();
    rc.ctx.rect(x0, y0, x1 - x0, y1 - y0);
    stroke(rc, d, color, extra);
  },
  hit: (_d, [a, b], p, tol) => ok([a, b], 2) && inside(p, a, b, tol)
};
var channel = {
  id: "channel",
  label: "Parallel channel",
  group: "channels",
  points: 3,
  minPoints: 2,
  maxPoints: 3,
  hint: "Parallel channel: two points for the line, a third for the width",
  icon: `${ring(4, 13)}${ring(10, 20)}M5.5 11.7L19.5 4M11.5 18.7L20.5 13.8`,
  render(rc, d, [a, b, c], extra) {
    if (!ok([a, b], 2)) return;
    const { ctx } = rc;
    const color = colorOf(d, rc.colors);
    const off = c && Number.isFinite(c.y) ? c.y - lineYAt(a, b, c.x) : 0;
    const a2 = { x: a.x, y: a.y + off };
    const b2 = { x: b.x, y: b.y + off };
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(b2.x, b2.y);
    ctx.lineTo(a2.x, a2.y);
    ctx.closePath();
    ctx.fillStyle = alpha(color, 0.08);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    if (c) {
      ctx.moveTo(a2.x, a2.y);
      ctx.lineTo(b2.x, b2.y);
    }
    stroke(rc, d, color, extra);
    if (c) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y + off / 2);
      ctx.lineTo(b.x, b.y + off / 2);
      ctx.globalAlpha = 0.6;
      stroke(rc, d, color, 0, "dashed");
      ctx.globalAlpha = 1;
    }
  },
  hit(_d, [a, b, c], p, tol) {
    if (!ok([a, b], 2)) return false;
    const off = c ? c.y - lineYAt(a, b, c.x) : 0;
    const yl = lineYAt(a, b, p.x);
    const inX = p.x >= Math.min(a.x, b.x) - tol && p.x <= Math.max(a.x, b.x) + tol;
    return inX && p.y >= Math.min(yl, yl + off) - tol && p.y <= Math.max(yl, yl + off) + tol;
  }
};
var fib = {
  id: "fib",
  label: "Fibonacci retracement",
  key: "F",
  group: "fib",
  points: 2,
  icon: "M3.5 4.5h17M3.5 9.5h12M3.5 14.5h8M3.5 19.5h17",
  defaults: { levels: FIB_LEVELS.slice() },
  readOptions: levelsReader(FIB_LEVELS),
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const { ctx } = rc;
    const color = colorOf(d, rc.colors);
    const levels = levelsOf(d.options, FIB_LEVELS);
    const x0 = Math.min(a.x, b.x);
    const x1 = Math.max(a.x, b.x);
    const span = b.y - a.y;
    for (let i = 0; i < levels.length; i++) {
      const y = crispY(rc, d, b.y - span * levels[i]);
      if (i > 0) {
        const yPrev = b.y - span * levels[i - 1];
        ctx.fillStyle = alpha(color, i % 2 ? 0.06 : 0.03);
        ctx.fillRect(x0, Math.min(y, yPrev), x1 - x0, Math.abs(y - yPrev));
      }
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      stroke(rc, d, color, extra);
    }
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2)) return;
    const levels = levelsOf(d.options, FIB_LEVELS);
    const start = d.points[0].price, end = d.points[1].price;
    const x0 = Math.min(a.x, b.x);
    const ys = levels.map((lv) => b.y - (b.y - a.y) * lv);
    const fits = spaced(ys, labelPx(rc) + 6);
    levels.forEach((lv, i) => {
      if (fits[i]) label(rc, `${ratioText(lv)} (${rc.fmt(end - (end - start) * lv)})`, x0 + 2, ys[i] - labelPx(rc) / 2 - 4, colorOf(d, rc.colors), "left");
    });
  },
  hit(d, [a, b], p, tol) {
    if (!ok([a, b], 2)) return false;
    const levels = levelsOf(d.options, FIB_LEVELS);
    let lo = 0, hi = 1;
    for (const lv of levels) {
      lo = Math.min(lo, lv);
      hi = Math.max(hi, lv);
    }
    const span = b.y - a.y;
    return inBox(p, { x: a.x, y: b.y - span * lo }, { x: b.x, y: b.y - span * hi }, tol);
  }
};
var measure = {
  id: "measure",
  label: "Measure",
  key: "M",
  group: "measure",
  points: 2,
  icon: "M3.5 16.5l13-13 4 4-13 13zM7.5 12.5l1.5 1.5M10.5 9.5l1.5 1.5M13.5 6.5l1.5 1.5",
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    rc.ctx.fillStyle = alpha(b.y <= a.y ? rc.colors.up : rc.colors.down, 0.1);
    rc.ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, a.y);
    rc.ctx.lineTo(b.x, b.y);
    stroke(rc, d, colorOf(d, rc.colors), extra);
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2)) return;
    const st = measureStats({ logical: a.l, price: d.points[0].price, time: d.points[0].time }, { logical: b.l, price: d.points[1].price, time: d.points[1].time });
    const body = rc.fmt(Math.abs(st.change)).replace(MINUS_SIGN, "");
    const below = b.y >= a.y;
    const fs = labelPx(rc);
    const y = below ? Math.max(a.y, b.y) + fs + 6 : Math.min(a.y, b.y) - fs - 6;
    label(rc, `${arrowFor(st.dir)}${sign(st.change, body)} (${formatPercent(st.percent, 2)})  ${st.bars} bars, ${formatSpan(st.seconds)}`, (a.x + b.x) / 2, y, dirText(rc, st.dir));
  },
  hit: (_d, [a, b], p, tol) => ok([a, b], 2) && inside(p, a, b, tol)
};
var long = position("long", "Long position", "M3.5 4.5h11v8h-11zM3.5 12.5h11v7h-11zM19.5 19.5v-15M16.5 7.5l3-3 3 3", "L");
var short = position("short", "Short position", "M3.5 4.5h11v7h-11zM3.5 11.5h11v8h-11zM19.5 4.5v15M16.5 16.5l3 3 3-3", "S");
var text = {
  id: "text",
  label: "Text note",
  key: "N",
  group: "annotate",
  points: 1,
  text: "Text",
  icon: "M6 5.5h12M12 5.5v13M9.5 18.5h5",
  render(rc, d, [a]) {
    if (!ok([a], 1)) return;
    font(rc, 500, labelPx(rc) + 1);
    rc.ctx.fillStyle = colorOf(d, rc.colors);
    rc.ctx.textAlign = "left";
    rc.ctx.fillText(d.text || "Text", a.x, a.y);
  },
  hit: (d, [a], p, tol, view) => ok([a], 1) && inBox(p, { x: a.x, y: a.y - 10 }, { x: a.x + view.measure(d.text || "Text"), y: a.y + 10 }, tol),
  handles: () => []
};
var chunks = /* @__PURE__ */ new WeakMap();
function hitPath(pts, p, tol) {
  let boxes = chunks.get(pts);
  if (!boxes) {
    boxes = chunkBoxes(pts);
    chunks.set(pts, boxes);
  }
  return distToPolylineChunked(p, pts, boxes, tol) <= tol;
}
var brush = {
  id: "brush",
  label: "Brush",
  key: "B",
  group: "annotate",
  points: 0,
  minPoints: 2,
  maxPoints: 0,
  icon: "M4 18.5c3 0 3.5-5 6.5-5s3 5 6 5 3-7.5 3.5-10.5",
  render(rc, d, pts, extra) {
    if (pts.length < 2) return;
    rc.ctx.beginPath();
    rc.ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) rc.ctx.lineTo(pts[i].x, pts[i].y);
    stroke(rc, d, colorOf(d, rc.colors), extra);
  },
  hit: (_d, pts, p, tol) => hitPath(pts, p, tol),
  handles: () => []
};
var BASIC_TOOLS = [
  trend,
  ray,
  extended,
  horizontalLine,
  horizontalRay,
  vertical,
  rectangle,
  channel,
  fib,
  measure,
  long,
  short,
  arrow,
  text,
  brush
];

// src/drawings/toolbar.ts
var SVG = "http://www.w3.org/2000/svg";
var INSET = 6;
var SIZE = 28;
var GAP = 4;
var PAD = 6;
var HOLD_MS = 350;
var UI_ICONS = {
  cursor: "M7 4.5l10.5 9.8-4.7.7-2.5 4.3z",
  more: "M6 12h.01M12 12h.01M18 12h.01",
  keep: "M7.5 11V8a4.5 4.5 0 0 1 9 0v3M6 11h12v9H6zM12 14.5v2",
  magnet: "M6 4.5v7.5a6 6 0 0 0 12 0V4.5h-4V12a2 2 0 0 1-4 0V4.5zM6 8.5h4M14 8.5h4",
  hide: "M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6zM14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
  trash: "M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5",
  undo: "M9 5.5L4 10.5l5 5M4 10.5h10.5a5 5 0 0 1 0 10H12",
  redo: "M15 5.5l5 5-5 5M20 10.5H9.5a5 5 0 0 0 0 10H12",
  dash: "M3 12h4M10 12h4M17 12h4",
  solid: "M3 12h18"
};
var ICONS = { ...Object.fromEntries(BASIC_TOOLS.map((t) => [t.id, t.icon])), ...UI_ICONS };
function icon(doc, d, px = 24) {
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
  const path2 = doc.createElementNS(SVG, "path");
  path2.setAttribute("d", d);
  svg.appendChild(path2);
  return svg;
}
function swatches(c) {
  return [c.line, c.up, c.down, isDark(c.background) ? "#FF9F0A" : "#C93400", c.text];
}
function isDark(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return false;
  const n = parseInt(m[1], 16);
  return ((n >> 16) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1e3 < 128;
}
function toolTitle(id, defs = BASIC_TOOLS) {
  const info = defs.find((t) => t.id === id);
  const key = info?.key;
  return `${info ? info.label : id}${key ? ` (${key})` : ""}`;
}
function placeFlyout(button, chartBox, want, vertical2) {
  const M = 4;
  const width = Math.max(0, Math.min(want.width, chartBox.width - 2 * M));
  const height = Math.max(0, Math.min(want.height, chartBox.height - 2 * M));
  let left, top;
  if (vertical2) {
    left = button.right + 6;
    if (left + width > chartBox.width - M) left = button.left - 6 - width;
    if (left < M) left = button.right < M ? M : Math.max(M, chartBox.width - M - width);
    top = button.top - 4;
    if (top + height > chartBox.height - M) top = chartBox.height - M - height;
  } else {
    left = Math.min(button.left, chartBox.width - M - width);
    top = button.bottom + 6;
    if (top + height > chartBox.height - M) top = button.top - 6 - height;
    if (top < M) top = Math.max(M, chartBox.height - M - height);
  }
  left = Math.min(left, chartBox.width - M - width);
  top = Math.min(top, chartBox.height - M - height);
  return { left: Math.max(M, left), top: Math.max(M, top), width, height };
}
function mountHost(doc, parent, fill) {
  const host = doc.createElement("div");
  host.setAttribute("data-chartist-drawing-ui", "mounted");
  cssReset(host, fill ? { display: "block", position: "relative", width: "100%", height: "100%", "min-width": "0", "min-height": "0", overflow: "hidden" } : { display: "block", position: "relative" });
  let shadow = host;
  try {
    shadow = host.attachShadow({ mode: "open" });
  } catch {
    shadow = host;
  }
  for (const t of ["pointerdown", "pointermove", "pointerup", "wheel", "dblclick", "keydown"]) host.addEventListener(t, (ev) => ev.stopPropagation());
  parent.appendChild(host);
  return { host, shadow };
}
function createToolbar(chart, ctl, position2, mount = {}) {
  const defs = ctl.tools();
  const byId2 = new Map(defs.map((t) => [t.id, t]));
  const TOOL_GROUPS2 = groupsFor(defs);
  const TOOL_KEYS2 = keysFor(defs);
  const toolInfo = (id) => byId2.get(id);
  const title = (id) => toolTitle(id, defs);
  const root = chart.element();
  const doc = root.ownerDocument;
  const ic = (name, px) => icon(doc, byId2.get(name)?.icon ?? UI_ICONS[name] ?? "", px);
  const win = doc.defaultView;
  const coarse = () => {
    try {
      return !!win?.matchMedia?.("(pointer: coarse)").matches;
    } catch {
      return false;
    }
  };
  const external = !!mount.container;
  const vertical2 = external ? mount.variant !== "bar" : position2 === "left";
  const host = doc.createElement("div");
  host.setAttribute("data-chartist-drawing-ui", "");
  cssReset(host, { position: "absolute", "z-index": "3", display: "block", left: "0", top: "0", width: "0", height: "0" });
  let shadow = host;
  try {
    shadow = host.attachShadow({ mode: "open" });
  } catch {
    shadow = host;
  }
  for (const t of ["pointerdown", "pointermove", "pointerup", "wheel", "dblclick", "keydown"]) host.addEventListener(t, (ev) => ev.stopPropagation());
  root.appendChild(host);
  const rail = doc.createElement("div");
  rail.setAttribute("role", "toolbar");
  rail.setAttribute("aria-label", "Drawing tools");
  rail.setAttribute("aria-orientation", vertical2 ? "vertical" : "horizontal");
  const railMount = mount.container ? mountHost(doc, mount.container, true) : null;
  const styleMount = mount.styleContainer ? mountHost(doc, mount.styleContainer, false) : null;
  (railMount ? railMount.shadow : shadow).appendChild(rail);
  const buttons = [];
  const seps = [];
  let railShown = true;
  let confirmClear = false;
  const current = new Map(TOOL_GROUPS2.map((g) => [g.id, g.tools[0]]));
  function colors() {
    return ctl.colors() ?? lightTheme;
  }
  function focusRing(el) {
    let v = false;
    try {
      v = el.matches(":focus-visible");
    } catch {
      v = false;
    }
    css(el, { "box-shadow": v ? `0 0 0 2px ${colors().focusRing}` : "none" });
  }
  function button(kind, label2, iconName, onClick, group) {
    const el = doc.createElement("button");
    el.type = "button";
    el.setAttribute("aria-label", label2);
    el.title = label2;
    el.tabIndex = -1;
    el.appendChild(ic(iconName));
    el.addEventListener("click", (ev) => {
      if (kind !== "clear") confirmClear = false;
      onClick(ev);
      sync();
    });
    el.addEventListener("pointerdown", () => css(el, { transform: "scale(0.97)" }));
    const release = () => css(el, { transform: "none" });
    el.addEventListener("pointerup", release);
    el.addEventListener("pointerleave", () => {
      release();
      hover(el, false);
    });
    el.addEventListener("pointerenter", () => hover(el, true));
    el.addEventListener("focus", () => focusRing(el));
    el.addEventListener("blur", () => {
      focusRing(el);
      if (kind === "clear" && confirmClear) {
        confirmClear = false;
        sync();
      }
    });
    const b = { el, kind, group };
    buttons.push(b);
    rail.appendChild(el);
    return b;
  }
  function sep(apart = false) {
    const d = doc.createElement("div");
    d.setAttribute("role", "separator");
    d._apart = apart;
    rail.appendChild(d);
    seps.push(d);
  }
  function hover(el, on) {
    if (el.getAttribute("aria-pressed") === "true") return;
    css(el, { background: on ? colors().grid : "transparent" });
  }
  button("cursor", "Cursor (Escape)", "cursor", () => ctl.setTool(null));
  for (const g of TOOL_GROUPS2) {
    const b = button("group", g.label, current.get(g.id), (ev) => {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      const r = b.el.getBoundingClientRect();
      if (g.tools.length > 1 && ev.clientX > r.right - 10 && ev.clientY > r.bottom - 10) {
        openMenu(b, false);
        return;
      }
      const t = current.get(g.id);
      ctl.setTool(ctl.tool() === t ? null : t);
    }, g);
    if (g.tools.length > 1) {
      b.el.setAttribute("aria-haspopup", "menu");
      b.el.setAttribute("aria-expanded", "false");
      const mark = doc.createElementNS(SVG, "svg");
      mark.setAttribute("viewBox", "0 0 4 4");
      mark.setAttribute("width", "4");
      mark.setAttribute("height", "4");
      mark.setAttribute("aria-hidden", "true");
      const tri = doc.createElementNS(SVG, "path");
      tri.setAttribute("d", "M4 0V4H0z");
      tri.setAttribute("fill", "currentColor");
      mark.appendChild(tri);
      b.el.appendChild(mark);
      b.mark = mark;
      let holdTimer = null;
      const cancel = () => {
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
      };
      b.el.addEventListener("pointerdown", () => {
        cancel();
        holdTimer = setTimeout(() => {
          holdTimer = null;
          suppressClick = true;
          openMenu(b, false);
        }, HOLD_MS);
      });
      b.el.addEventListener("pointerup", cancel);
      b.el.addEventListener("pointerleave", cancel);
      b.el.addEventListener("pointercancel", cancel);
    }
  }
  sep();
  button("keep", "Keep drawing", "keep", () => ctl.setKeepDrawing(!ctl.keepDrawing()));
  button("magnet", "Magnet: snap to open, high, low, close", "magnet", () => ctl.setMagnet(!ctl.magnet()));
  button("hide", "Hide drawings", "hide", () => ctl.setHidden(!ctl.hidden()));
  sep(true);
  button("undo", "Undo (ctrl or cmd + Z)", "undo", () => ctl.undo());
  button("redo", "Redo (ctrl or cmd + shift + Z)", "redo", () => ctl.redo());
  button("clear", "Delete all drawings", "trash", () => {
    if (!ctl.drawings().length) return;
    if (confirmClear) {
      confirmClear = false;
      ctl.clear();
    } else confirmClear = true;
  });
  let suppressClick = false;
  rail.addEventListener("scroll", () => fades());
  function fades() {
    const start = vertical2 ? rail.scrollTop : rail.scrollLeft;
    const len = vertical2 ? rail.scrollHeight - rail.clientHeight : rail.scrollWidth - rail.clientWidth;
    const dir = vertical2 ? "to bottom" : "to right";
    const a = start > 1 ? "transparent" : "#000";
    const b = start < len - 1 ? "transparent" : "#000";
    const mask = len > 1 ? `linear-gradient(${dir}, ${a}, #000 18px, #000 calc(100% - 18px), ${b})` : "none";
    css(rail, { "mask-image": mask, "-webkit-mask-image": mask });
  }
  let focusAt = 0;
  rail.addEventListener("keydown", (ev) => {
    const k = ev.key;
    const next = vertical2 ? "ArrowDown" : "ArrowRight";
    const prev = vertical2 ? "ArrowUp" : "ArrowLeft";
    const open = vertical2 ? "ArrowRight" : "ArrowDown";
    let i = focusAt;
    const b = buttons[focusAt];
    if (k === open && b && b.group && b.group.tools.length > 1) {
      ev.preventDefault();
      openMenu(b, true);
      return;
    }
    if (k === next) i = (focusAt + 1) % buttons.length;
    else if (k === prev) i = (focusAt - 1 + buttons.length) % buttons.length;
    else if (k === "Home") i = 0;
    else if (k === "End") i = buttons.length - 1;
    else if (k === "Escape") {
      ctl.setTool(null);
      root.focus();
      ev.preventDefault();
      return;
    } else return;
    ev.preventDefault();
    focusAt = i;
    sync();
    buttons[i].el.focus();
  });
  rail.addEventListener("focusin", (ev) => {
    const i = buttons.findIndex((x) => x.el === ev.target);
    if (i >= 0 && i !== focusAt) {
      focusAt = i;
      sync();
    }
  });
  const menu = doc.createElement("div");
  menu.setAttribute("role", "menu");
  shadow.appendChild(menu);
  let menuFor = null;
  function closeMenu(returnFocus) {
    if (!menuFor) return;
    const b = menuFor;
    menuFor = null;
    b.el.setAttribute("aria-expanded", "false");
    cssReset(menu, { display: "none" });
    menu.textContent = "";
    if (returnFocus) b.el.focus();
  }
  function openMenu(b, byKeyboard) {
    const g = b.group;
    if (!g) return;
    if (menuFor === b) {
      closeMenu(true);
      return;
    }
    closeMenu(false);
    menuFor = b;
    b.el.setAttribute("aria-expanded", "true");
    menu.setAttribute("aria-label", g.label);
    menu.textContent = "";
    const c = colors();
    const items = [];
    for (const t of g.tools) {
      const row = doc.createElement("div");
      row.setAttribute("role", "menuitemradio");
      const on = ctl.tool() === t || ctl.tool() === null && current.get(g.id) === t;
      row.setAttribute("aria-checked", String(ctl.tool() === t));
      row.tabIndex = -1;
      const glyph = ic(t, 20);
      const name = doc.createElement("span");
      name.textContent = toolInfo(t)?.label ?? t;
      const key = doc.createElement("span");
      key.textContent = TOOL_KEYS2[t] ?? "";
      cssReset(glyph, { display: "block", "flex-shrink": "0" });
      cssReset(name, { display: "block", "flex-grow": "1", "white-space": "nowrap", color: "inherit", font: "inherit" });
      cssReset(key, { display: "block", color: ctl.tool() === t ? "inherit" : c.mutedText, font: "inherit", "min-width": "12px", "text-align": "right", "font-variant-numeric": "tabular-nums" });
      row.append(glyph, name, key);
      const pick = () => {
        current.set(g.id, t);
        closeMenu(true);
        ctl.setTool(t);
        swapIcon(b);
        sync();
      };
      row.addEventListener("click", pick);
      row.addEventListener("keydown", (ev) => {
        const i = items.indexOf(row);
        if (ev.key === "ArrowDown") {
          ev.preventDefault();
          items[(i + 1) % items.length].focus();
        } else if (ev.key === "ArrowUp") {
          ev.preventDefault();
          items[(i - 1 + items.length) % items.length].focus();
        } else if (ev.key === "Home") {
          ev.preventDefault();
          items[0].focus();
        } else if (ev.key === "End") {
          ev.preventDefault();
          items[items.length - 1].focus();
        } else if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          pick();
        } else if (ev.key === "Escape" || (vertical2 ? ev.key === "ArrowLeft" : false)) {
          ev.preventDefault();
          closeMenu(true);
        } else if (ev.key === "Tab") closeMenu(false);
      });
      row.addEventListener("pointerenter", () => {
        if (row.getAttribute("aria-checked") !== "true") css(row, { background: c.grid });
      });
      row.addEventListener("pointerleave", () => {
        if (row.getAttribute("aria-checked") !== "true") css(row, { background: "transparent" });
      });
      row.addEventListener("focus", () => focusRing(row));
      row.addEventListener("blur", () => focusRing(row));
      const checked = ctl.tool() === t;
      cssReset(row, {
        display: "flex",
        "align-items": "center",
        gap: "10px",
        height: `${coarse() ? 44 : 32}px`,
        "flex-shrink": "0",
        padding: "0 10px",
        "border-radius": "8px",
        background: checked ? c.text : "transparent",
        color: checked ? c.background : c.text,
        cursor: "pointer",
        outline: "none"
      });
      items.push(row);
      menu.appendChild(row);
      void on;
    }
    const r = b.el.getBoundingClientRect();
    const rr = root.getBoundingClientRect();
    const rowH = coarse() ? 44 : 32;
    cssReset(menu, {
      position: "absolute",
      display: "flex",
      "flex-direction": "column",
      gap: "2px",
      padding: "4px",
      "min-width": "0",
      background: c.background,
      border: `1px solid ${c.paneSeparator}`,
      "border-radius": "12px",
      color: c.text,
      font: `400 13px ${chart.options().fontFamily}`,
      "pointer-events": "auto",
      "z-index": "4",
      "box-sizing": "border-box",
      "overflow-y": "auto",
      "overflow-x": "hidden",
      "scrollbar-width": "thin",
      visibility: "hidden",
      left: "0",
      top: "0"
    });
    const box = placeFlyout(
      { left: r.left - rr.left, top: r.top - rr.top, right: r.right - rr.left, bottom: r.bottom - rr.top },
      { width: rr.width, height: rr.height },
      { width: Math.max(200, menu.scrollWidth + 2), height: g.tools.length * (rowH + 2) + 8 },
      vertical2
    );
    css(menu, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, "max-height": `${box.height}px`, visibility: "visible" });
    const start = items[Math.max(0, g.tools.indexOf(current.get(g.id)))];
    if (byKeyboard) start.focus();
  }
  function swapIcon(b) {
    if (!b.group) return;
    const t = current.get(b.group.id);
    const old = b.el.querySelector("svg");
    if (old) old.replaceWith(ic(t));
  }
  const outside = (ev) => {
    const path2 = ev.composedPath();
    if (panelOpen && !path2.includes(panel) && !path2.includes(bar)) {
      panelOpen = false;
      sync();
    }
    if (!menuFor) return;
    if (path2.includes(menu) || path2.includes(menuFor.el)) return;
    closeMenu(false);
  };
  doc.addEventListener("pointerdown", outside, true);
  const bar = doc.createElement("div");
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "Drawing style");
  (styleMount ? styleMount.shadow : shadow).appendChild(bar);
  const swatchEls = [];
  for (let i = 0; i < 5; i++) {
    const b = doc.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.addEventListener("click", () => {
      const sel = ctl.selected();
      if (sel) ctl.update(sel.id, { style: { color: b._c } });
      sync();
    });
    swatchEls.push(b);
    bar.appendChild(b);
  }
  const widthEls = [];
  for (const w of [1, 2, 3]) {
    const b = doc.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-label", `Line width ${w}`);
    b.title = `Line width ${w}`;
    const svg = ic("solid", 20);
    svg.setAttribute("stroke-width", String(w * 1.2));
    b.appendChild(svg);
    b.addEventListener("click", () => {
      const sel = ctl.selected();
      if (sel) ctl.update(sel.id, { style: { width: w } });
      sync();
    });
    widthEls.push(b);
    bar.appendChild(b);
  }
  const dashEl = doc.createElement("button");
  dashEl.type = "button";
  dashEl.setAttribute("aria-label", "Dashed line");
  dashEl.title = "Dashed line";
  dashEl.appendChild(ic("dash", 20));
  dashEl.addEventListener("click", () => {
    const sel = ctl.selected();
    if (sel) ctl.update(sel.id, { style: { dash: sel.style.dash === "dashed" ? "solid" : "dashed" } });
    sync();
  });
  bar.appendChild(dashEl);
  const delEl = doc.createElement("button");
  delEl.type = "button";
  delEl.setAttribute("aria-label", "Delete drawing");
  delEl.title = "Delete drawing";
  delEl.appendChild(ic("trash", 20));
  delEl.addEventListener("click", () => {
    const sel = ctl.selected();
    if (sel) ctl.remove(sel.id);
    sync();
  });
  bar.appendChild(delEl);
  const colorEl = doc.createElement("button");
  colorEl.type = "button";
  colorEl.setAttribute("aria-label", "Colour, width and dash");
  colorEl.title = "Colour, width and dash";
  colorEl.setAttribute("aria-haspopup", "true");
  const moreEl = doc.createElement("button");
  moreEl.type = "button";
  moreEl.setAttribute("aria-label", "More style options");
  moreEl.title = "More style options";
  moreEl.setAttribute("aria-haspopup", "true");
  moreEl.appendChild(ic("more", 20));
  const panel = doc.createElement("div");
  panel.setAttribute("role", "group");
  panel.setAttribute("aria-label", "Drawing style options");
  shadow.appendChild(panel);
  let panelOpen = false;
  let compact = false;
  const togglePanel = () => {
    panelOpen = !panelOpen;
    sync();
  };
  colorEl.addEventListener("click", togglePanel);
  moreEl.addEventListener("click", togglePanel);
  for (const b of [...swatchEls, ...widthEls, dashEl, delEl, colorEl, moreEl]) {
    b.addEventListener("focus", () => focusRing(b));
    b.addEventListener("blur", () => focusRing(b));
  }
  function arrange(next) {
    if (next === compact && bar.childElementCount) return;
    compact = next;
    bar.textContent = "";
    panel.textContent = "";
    if (compact) {
      bar.append(colorEl, moreEl, delEl);
      panel.append(...swatchEls, ...widthEls, dashEl);
    } else {
      bar.append(...swatchEls, ...widthEls, dashEl, delEl);
      panelOpen = false;
    }
  }
  let editor = null;
  function plotLeft() {
    return chart.priceScale("left").width();
  }
  function paneTop(pane) {
    const panes = chart.panes();
    let y = 0;
    for (let i = 0; i < pane && i < panes.length; i++) y += panes[i].getHeight() + 1;
    return y;
  }
  function legendBottom() {
    const lg = root.querySelector("[data-chartist-legend]");
    if (!lg || lg.getClientRects().length === 0) return 0;
    const r = lg.getBoundingClientRect();
    return r.height > 0 ? r.bottom - root.getBoundingClientRect().top : 0;
  }
  function sync() {
    const c = colors();
    const size = coarse() ? 44 : SIZE;
    const font2 = `500 12px ${chart.options().fontFamily}`;
    const p0h = chart.panes()[0]?.getHeight() ?? 0;
    const top = Math.max(INSET, legendBottom() + INSET);
    const maxLen = vertical2 ? p0h - top - INSET : chart.timeScale().width() - 2 * INSET;
    if (external) {
      cssReset(rail, {
        position: "absolute",
        left: "0",
        top: "0",
        right: "0",
        bottom: "0",
        display: "flex",
        "flex-direction": vertical2 ? "column" : "row",
        "align-items": "center",
        "justify-content": "flex-start",
        gap: `${GAP}px`,
        padding: `${PAD}px`,
        background: "transparent",
        border: "0",
        "border-radius": "0",
        "box-shadow": "none",
        [vertical2 ? "overflow-y" : "overflow-x"]: "auto",
        [vertical2 ? "overflow-x" : "overflow-y"]: "hidden",
        "scrollbar-width": "none",
        "pointer-events": "auto",
        "box-sizing": "border-box"
      });
      if (!railShown) css(rail, { display: "none" });
    } else cssReset(rail, {
      position: "absolute",
      display: railShown ? "flex" : "none",
      "flex-direction": vertical2 ? "column" : "row",
      "align-items": "center",
      gap: `${GAP}px`,
      padding: `${PAD}px`,
      background: c.background,
      border: `1px solid ${c.paneSeparator}`,
      // Concentric with the buttons: the button radius plus the padding.
      "border-radius": `${size / 2 + PAD}px`,
      left: `${plotLeft() + INSET}px`,
      top: `${top}px`,
      [vertical2 ? "max-height" : "max-width"]: `${Math.max(size + 2 * PAD, maxLen)}px`,
      [vertical2 ? "overflow-y" : "overflow-x"]: "auto",
      [vertical2 ? "overflow-x" : "overflow-y"]: "hidden",
      "scrollbar-width": "none",
      "pointer-events": "auto",
      "box-sizing": "border-box"
    });
    for (const s of seps) {
      const apart = s._apart;
      cssReset(s, {
        display: "block",
        "flex-shrink": "0",
        background: c.paneSeparator,
        // In a host's bar: the length of a chrome separator (16 px), even space on both sides.
        [vertical2 ? "width" : "height"]: `${external ? 16 : size - 8}px`,
        [vertical2 ? "height" : "width"]: "1px",
        margin: vertical2 ? `${external ? 4 : apart ? 6 : 2}px 0` : `0 ${external ? 4 : apart ? 6 : 2}px`
      });
    }
    buttons.forEach((b, i) => {
      let pressed = null;
      if (b.kind === "cursor") pressed = ctl.tool() === null;
      else if (b.kind === "group" && b.group) {
        const t = ctl.tool();
        pressed = t !== null && b.group.tools.includes(t);
        if (pressed && t && current.get(b.group.id) !== t) {
          current.set(b.group.id, t);
          swapIcon(b);
        }
        const cur2 = current.get(b.group.id);
        const label2 = b.group.tools.length > 1 ? `${b.group.label}: ${title(cur2)}. Hold, or press the arrow away from the rail, for more` : title(cur2);
        b.el.setAttribute("aria-label", label2);
        b.el.title = b.group.tools.length > 1 ? `${title(cur2)}. Hold for more ${b.group.label.toLowerCase()}` : title(cur2);
      } else if (b.kind === "keep") pressed = ctl.keepDrawing();
      else if (b.kind === "magnet") pressed = ctl.magnet();
      else if (b.kind === "hide") pressed = ctl.hidden();
      const disabled = b.kind === "undo" && !ctl.canUndo() || b.kind === "redo" && !ctl.canRedo() || b.kind === "clear" && !ctl.drawings().length;
      if (pressed === null) b.el.removeAttribute("aria-pressed");
      else b.el.setAttribute("aria-pressed", String(pressed));
      b.el.disabled = disabled;
      b.el.tabIndex = i === focusAt ? 0 : -1;
      const danger = b.kind === "clear" && confirmClear;
      if (b.kind === "clear") {
        const l = danger ? "Click again to delete all drawings" : "Delete all drawings";
        b.el.setAttribute("aria-label", l);
        b.el.title = l;
      }
      cssReset(b.el, {
        position: "relative",
        display: "inline-flex",
        "align-items": "center",
        "justify-content": "center",
        width: `${size}px`,
        height: `${size}px`,
        "border-radius": `${size / 2}px`,
        "flex-shrink": "0",
        background: pressed ? c.text : danger ? c.grid : "transparent",
        color: pressed ? c.background : danger ? c.downText : c.text,
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? "0.35" : "1",
        font: font2
      });
      if (b.mark) cssReset(b.mark, { position: "absolute", right: "4px", bottom: "4px", display: "block", opacity: "0.7" });
    });
    fades();
    const sel = ctl.hidden() ? null : ctl.selected();
    if (!sel) {
      panelOpen = false;
      cssReset(bar, { display: "none" });
      cssReset(panel, { display: "none" });
      return;
    }
    const sw = swatches(c);
    const plotW = chart.timeScale().width();
    const boxH = root.clientHeight || p0h;
    const cell = size + 2;
    const fullW = 10 * cell + 8 + 2;
    arrange(fullW > (styleMount ? mount.styleContainer.clientWidth || plotW : plotW - 8));
    const barW = (compact ? 3 * cell : 10 * cell) + 8 + 2;
    const barH = size + 8 + 2;
    const pos = selectionPoint(sel);
    const left = Math.max(plotLeft() + 4, Math.min(plotLeft() + plotW - barW - 4, pos.x - barW / 2));
    const barTop = Math.max(4, Math.min(boxH - barH - 4, pos.y - size - 22));
    if (styleMount) cssReset(bar, { position: "static", display: "flex", "flex-direction": "row", "align-items": "center", gap: "2px", padding: "0", background: "transparent", border: "0", "pointer-events": "auto" });
    else cssReset(bar, {
      position: "absolute",
      display: "flex",
      "flex-direction": "row",
      "align-items": "center",
      gap: "2px",
      padding: "4px",
      background: c.background,
      border: `1px solid ${c.paneSeparator}`,
      "border-radius": "12px",
      left: `${left}px`,
      top: `${barTop}px`,
      "pointer-events": "auto",
      "box-sizing": "border-box"
    });
    if (compact && panelOpen) {
      const panelW = Math.min(5 * cell + 8 + 2, plotW - 8);
      const rows = Math.ceil(9 / Math.max(1, Math.floor((panelW - 10) / cell)));
      const panelH = rows * cell + 8 + 2;
      const pLeft = Math.max(plotLeft() + 4, Math.min(plotLeft() + plotW - panelW - 4, left));
      let pTop = styleMount ? 4 : barTop + barH + 4;
      if (pTop + panelH > boxH - 4) pTop = Math.max(4, barTop - panelH - 4);
      cssReset(panel, {
        position: "absolute",
        display: "flex",
        "flex-wrap": "wrap",
        "align-items": "center",
        gap: "2px",
        padding: "4px",
        "box-sizing": "border-box",
        width: `${panelW}px`,
        left: `${pLeft}px`,
        top: `${pTop}px`,
        background: c.background,
        border: `1px solid ${c.paneSeparator}`,
        "border-radius": "12px",
        "pointer-events": "auto",
        "z-index": "4"
      });
    } else cssReset(panel, { display: "none" });
    const cur = sel.style.color ?? c.line;
    colorEl.setAttribute("aria-expanded", String(panelOpen));
    moreEl.setAttribute("aria-expanded", String(panelOpen));
    colorEl.textContent = "";
    const swatch = doc.createElement("span");
    cssReset(swatch, { display: "block", width: "16px", height: "16px", "border-radius": "8px", background: cur, margin: "auto" });
    colorEl.appendChild(swatch);
    for (const [b, on] of [[colorEl, panelOpen], [moreEl, panelOpen]]) {
      cssReset(b, { display: "inline-flex", "align-items": "center", "justify-content": "center", width: `${size}px`, height: `${size}px`, "border-radius": `${size / 2}px`, background: on ? c.grid : "transparent", color: c.text, cursor: "pointer", "flex-shrink": "0", padding: "0" });
    }
    swatchEls.forEach((b, i) => {
      const col = sw[i];
      b._c = col;
      const on = (sel.style.color ?? c.line) === col;
      b.setAttribute("aria-checked", String(on));
      b.setAttribute("aria-label", ["Blue", "Green", "Red", "Orange", "Ink"][i]);
      b.title = ["Blue", "Green", "Red", "Orange", "Ink"][i];
      cssReset(b, {
        display: "inline-block",
        width: `${size}px`,
        height: `${size}px`,
        "border-radius": `${size / 2}px`,
        background: "transparent",
        cursor: "pointer",
        "flex-shrink": "0",
        "box-shadow": on ? `inset 0 0 0 2px ${c.text}` : "none",
        padding: "0"
      });
      b.textContent = "";
      const dot2 = doc.createElement("span");
      cssReset(dot2, { display: "block", width: "14px", height: "14px", "border-radius": "7px", background: col, margin: "auto" });
      b.appendChild(dot2);
    });
    widthEls.forEach((b, i) => {
      const on = sel.style.width === i + 1;
      b.setAttribute("aria-checked", String(on));
      cssReset(b, { display: "inline-flex", "align-items": "center", "justify-content": "center", width: `${size}px`, height: `${size}px`, "border-radius": `${size / 2}px`, background: on ? c.text : "transparent", color: on ? c.background : c.text, cursor: "pointer", "flex-shrink": "0" });
    });
    dashEl.setAttribute("aria-pressed", String(sel.style.dash === "dashed"));
    for (const [b, on] of [[dashEl, sel.style.dash === "dashed"], [delEl, false]]) {
      cssReset(b, { display: "inline-flex", "align-items": "center", "justify-content": "center", width: `${size}px`, height: `${size}px`, "border-radius": `${size / 2}px`, background: on ? c.text : "transparent", color: on ? c.background : c.text, cursor: "pointer", "flex-shrink": "0" });
    }
  }
  function selectionPoint(d) {
    const ts = chart.timeScale();
    const s = chart.panes()[d.pane]?.getSeries()[0];
    let x = 0, y = Infinity, n = 0;
    for (const p of d.points) {
      const l = ts.timeToLogical(p.time);
      const px = l === null ? null : ts.logicalToCoordinate(l);
      const py = s?.priceToCoordinate(p.price) ?? null;
      if (px === null || py === null) continue;
      x += px;
      n++;
      y = Math.min(y, py);
    }
    const ph = chart.panes()[d.pane]?.getHeight() ?? 0;
    const top = paneTop(d.pane);
    return { x: plotLeft() + (n ? x / n : ts.width() / 2), y: top + (Number.isFinite(y) ? Math.max(0, Math.min(ph, y)) : 0) };
  }
  function editText(d, at, onDone) {
    editor?.remove();
    const input = doc.createElement("input");
    input.type = "text";
    input.value = d.text ?? "";
    input.placeholder = toolInfo(d.tool)?.text ?? "Text";
    input.setAttribute("aria-label", "Text of the note");
    input.maxLength = 200;
    const c = colors();
    const plotW = chart.timeScale().width();
    const boxH = root.clientHeight || (chart.panes()[0]?.getHeight() ?? 0);
    const w = Math.max(80, Math.min(200, plotW - 8));
    const h = coarse() ? 40 : 28;
    const left = Math.max(plotLeft() + 4, Math.min(plotLeft() + plotW - w - 4, plotLeft() + at.x));
    const top = Math.max(4, Math.min(boxH - h - 4, paneTop(d.pane) + at.y - h / 2));
    cssReset(input, {
      position: "absolute",
      left: `${left}px`,
      top: `${top}px`,
      width: `${w}px`,
      height: `${h}px`,
      "box-sizing": "border-box",
      padding: "0 8px",
      "border-radius": "8px",
      border: `1px solid ${c.focusRing}`,
      background: c.background,
      color: c.text,
      font: `500 ${coarse() ? 16 : 13}px ${chart.options().fontFamily}`,
      "pointer-events": "auto",
      outline: "none"
    });
    let done = false;
    const finish = (keepText) => {
      if (done) return;
      done = true;
      const v = input.value.trim();
      input.remove();
      editor = null;
      if (onDone) onDone(keepText && v ? v : null);
      else if (keepText && v) ctl.update(d.id, { text: v });
      root.focus();
    };
    input.addEventListener("keydown", (ev) => {
      ev.stopPropagation();
      if (ev.key === "Enter") finish(true);
      else if (ev.key === "Escape") finish(false);
    });
    let focused = false;
    input.addEventListener("focus", () => {
      focused = true;
    });
    input.addEventListener("blur", () => {
      if (focused) finish(true);
    });
    shadow.appendChild(input);
    editor = input;
    if (win) win.requestAnimationFrame(() => input.focus());
    else input.focus();
  }
  sync();
  return {
    sync,
    setRailVisible(on) {
      if (on === railShown) return;
      railShown = on;
      if (!on) closeMenu(false);
      sync();
    },
    editText,
    destroy() {
      editor?.remove();
      doc.removeEventListener("pointerdown", outside, true);
      host.remove();
      railMount?.host.remove();
      styleMount?.host.remove();
    }
  };
}

// src/drawings/controller.ts
var FORMAT = "chartist-lite-drawings";
var VERSION = 2;
var LIMITS = {
  /** Drawings per chart. */
  drawings: 2e3,
  /** Points of one freehand drawing (brush, highlighter): longer strokes are thinned evenly. */
  freehandPoints: 2e3,
  /** Characters of JSON `importJSON` and persistence accept. */
  jsonChars: 4e6
};
var TOUCH_LIFT = 36;
var DRAG_START = 4;
var seq = 0;
var newId = () => `d${Date.now().toString(36)}${(++seq).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
function copy(d) {
  const out = { ...d, points: d.points.map((p) => ({ time: p.time, price: p.price })), style: { ...d.style } };
  if (d.options) out.options = JSON.parse(JSON.stringify(d.options));
  return out;
}
var BASIC = registry(BASIC_TOOLS);
var asRegistry = (tools) => !tools ? BASIC : tools instanceof Map ? tools : registry(tools);
function normalizeSpec(spec, base, tools) {
  const reg = asRegistry(tools);
  const def = spec && typeof spec.tool === "string" ? reg.get(spec.tool) : void 0;
  if (!def) throw new TypeError(`Chartist Lite: unknown drawing tool "${String(spec && spec.tool)}"`);
  const name = def.label.toLowerCase();
  if (!Array.isArray(spec.points) || spec.points.length === 0) throw new TypeError(`Chartist Lite: a ${name} needs points`);
  let points = spec.points.map((p, i) => {
    const time = typeof p.time === "number" ? p.time : timeToSeconds(p.time);
    if (!Number.isFinite(time) || typeof p.price !== "number" || !Number.isFinite(p.price)) throw new TypeError(`Chartist Lite: drawing point ${i} needs a time and a finite price`);
    return { time, price: p.price };
  });
  const need = def.minPoints ?? (def.points || 2);
  if (points.length < need) throw new TypeError(`Chartist Lite: a ${name} needs ${need} points`);
  if (def.complete) points = def.complete(points);
  const keep = def.maxPoints ?? def.points;
  points = keep > 0 ? points.slice(0, keep) : capPoints(points, LIMITS.freehandPoints);
  const st = { ...base, ...def.style ?? {}, ...spec.style ?? {} };
  const width = st.width === 1 || st.width === 2 || st.width === 3 ? st.width : base.width;
  const d = {
    id: typeof spec.id === "string" && spec.id ? spec.id.slice(0, 64) : newId(),
    tool: def.id,
    points,
    style: { color: typeof st.color === "string" && st.color.length < 64 ? st.color : void 0, width, dash: st.dash === "dashed" ? "dashed" : "solid" },
    text: typeof spec.text === "string" ? spec.text.slice(0, 200) : void 0,
    pane: Number.isInteger(spec.pane) && spec.pane >= 0 ? spec.pane : 0,
    locked: spec.locked === true ? true : void 0
  };
  const options = def.readOptions ? def.readOptions(spec.options ?? def.defaults) : void 0;
  if (options) d.options = options;
  return d;
}
function drawingsToJSON(list) {
  return JSON.stringify({ format: FORMAT, version: VERSION, drawings: list.map(copy) });
}
function migrate(data) {
  if (data.version >= VERSION) return data;
  const drawings = data.drawings.map((raw) => {
    const r = raw;
    if (r && r.tool === "fib" && r.options === void 0) return { ...r, options: { levels: FIB_LEVELS.slice() } };
    return raw;
  });
  return { version: VERSION, drawings };
}
function drawingsFromJSON(json, base, tools) {
  if (typeof json !== "string") throw new TypeError("Chartist Lite: not a drawings export");
  if (json.length > LIMITS.jsonChars) throw new RangeError(`Chartist Lite: a drawings export is limited to ${LIMITS.jsonChars} characters (this one has ${json.length})`);
  const data = JSON.parse(json);
  if (!data || data.format !== FORMAT || !Array.isArray(data.drawings)) throw new TypeError("Chartist Lite: not a drawings export");
  if (typeof data.version !== "number" || data.version > VERSION) throw new TypeError(`Chartist Lite: drawings export version ${String(data.version)} is newer than this library reads`);
  const m = migrate({ version: data.version, drawings: data.drawings });
  const reg = asRegistry(tools);
  const out = [];
  const ids = /* @__PURE__ */ new Set();
  for (const raw of m.drawings) {
    try {
      const d = normalizeSpec(raw, base, reg);
      if (ids.has(d.id)) d.id = newId();
      ids.add(d.id);
      out.push(d);
    } catch {
    }
  }
  return out;
}
function createDrawingTools(chart, series, options = {}) {
  const defList = options.tools && options.tools.length ? options.tools : BASIC_TOOLS;
  const defs = registry(defList);
  const keys = keysFor(defList);
  const base = { color: void 0, width: 2, dash: "solid", ...options.defaultStyle ?? {} };
  let list = [];
  let tool = null;
  let selectedId = null;
  let hoveredId = null;
  let magnet = options.magnet !== false;
  let keep = options.keepDrawing === true;
  let hidden = false;
  let shortcuts = options.shortcuts !== false;
  let toolbarShown = true;
  let colors = null;
  let past = [];
  let future = [];
  let lastCross = null;
  let destroyed = false;
  let cursor = null;
  let persistBlocked = false;
  const listeners = /* @__PURE__ */ new Map();
  const anchors = /* @__PURE__ */ new Map();
  const prims = /* @__PURE__ */ new Map();
  let creating = null;
  let drag = null;
  let liveId = null;
  let layoutKey = "";
  const ts = chart.timeScale();
  const def = (id) => defs.get(id);
  const emit = (ev, d) => {
    for (const h of listeners.get(ev) ?? []) h(d ? copy(d) : null);
  };
  const emitError = (e) => {
    for (const h of listeners.get("error") ?? []) {
      try {
        h(e);
      } catch {
      }
    }
  };
  const snapshot = () => JSON.stringify(list);
  const repaint = () => {
    for (const p of prims.values()) p.host?.requestUpdate();
  };
  const repaintOverlay = () => {
    for (const p of prims.values()) {
      const h = p.host;
      if (h) (h.requestOverlay ?? h.requestUpdate)();
    }
  };
  const setCursor = (c) => {
    cursor = c;
    chart.setCursor(c);
  };
  function persist() {
    const p = options.persist;
    if (!p || persistBlocked) return;
    try {
      const json = drawingsToJSON(list);
      if (json.length > LIMITS.jsonChars) throw new RangeError(`the drawings need ${json.length} characters, over the limit of ${LIMITS.jsonChars}`);
      (p.storage ?? globalThis.localStorage)?.setItem(p.key, json);
    } catch (e) {
      emitError(new Error(`Chartist Lite: drawings could not be saved under "${p.key}": ${e?.message ?? String(e)}`));
    }
  }
  function commit(before) {
    past.push(before);
    if (past.length > 100) past.shift();
    future = [];
    persist();
    ui?.sync();
  }
  function seriesPane() {
    return paneOf(series);
  }
  function paneOf(s) {
    try {
      return s.paneIndex();
    } catch {
      return -1;
    }
  }
  function paneSeries(pane) {
    if (pane === seriesPane()) return series;
    const panes = chart.panes();
    return panes[pane]?.getSeries()[0] ?? null;
  }
  function anchorOf(d) {
    let s = anchors.get(d.id) ?? null;
    if (!s) {
      s = paneSeries(d.pane);
      if (s) anchors.set(d.id, s);
    }
    return s;
  }
  let paneSig = "";
  function syncPanes(force = false) {
    let sig = String(chart.panes().length);
    for (const s of new Set(anchors.values())) sig += `,${paneOf(s)}`;
    if (!force && sig === paneSig) return;
    paneSig = sig;
    for (const d of list) {
      const s = anchorOf(d);
      const p = s ? paneOf(s) : -1;
      if (p >= 0) d.pane = p;
    }
    ensurePrims();
  }
  function ensurePrims() {
    const want = /* @__PURE__ */ new Set([series]);
    for (const d of list) {
      const s = anchorOf(d);
      if (s && paneOf(s) >= 0) want.add(s);
    }
    for (const [s, p] of prims) if (!want.has(s)) {
      try {
        s.detachPrimitive(p.prim);
      } catch {
      }
      prims.delete(s);
    }
    for (const s of want) {
      if (prims.has(s)) continue;
      const entry = { prim: null, host: null };
      entry.prim = makePrimitive(s, entry);
      prims.set(s, entry);
      try {
        s.attachPrimitive(entry.prim);
      } catch {
        prims.delete(s);
      }
    }
  }
  const drawnBy = (s, d) => anchors.get(d.id) === s;
  const alive = (d) => {
    const s = anchors.get(d.id);
    return !!s && paneOf(s) >= 0;
  };
  let barCache = null;
  let barVersion = 0;
  function bars() {
    let rows;
    try {
      rows = series.data();
    } catch {
      return null;
    }
    const volRows = options.volumeSeries ? (() => {
      try {
        return options.volumeSeries.data();
      } catch {
        return null;
      }
    })() : null;
    const ord = !!ts.isOrdinal?.();
    if (barCache && barCache.rows === rows && barCache.vol === volRows && barCache.ord === ord) return barCache.access;
    const n = rows.length;
    const times = new Float64Array(n);
    for (let i = 0; i < n; i++) times[i] = ord ? ts.logicalToTime(i) ?? Number.NaN : timeToSeconds(rows[i].time);
    let volByTime = null;
    if (volRows) {
      volByTime = /* @__PURE__ */ new Map();
      volRows.forEach((r, i) => {
        const v = r.value;
        if (typeof v === "number") volByTime.set(ord ? times[i] : timeToSeconds(r.time), v);
      });
    }
    const num = (v) => typeof v === "number" ? v : Number.NaN;
    const access = {
      count: n,
      times,
      version: ++barVersion,
      row(i) {
        const r = rows[i];
        const v = typeof r.value === "number" ? r.value : Number.NaN;
        const close = typeof r.close === "number" ? r.close : v;
        const vol = typeof r.volume === "number" ? r.volume : volByTime ? volByTime.get(times[i]) ?? null : null;
        return { time: times[i], open: Number.isFinite(num(r.open)) ? num(r.open) : close, high: Number.isFinite(num(r.high)) ? num(r.high) : close, low: Number.isFinite(num(r.low)) ? num(r.low) : close, close, volume: vol };
      },
      indexAtOrAfter(t) {
        let lo = 0, hi = n;
        while (lo < hi) {
          const m = lo + hi >> 1;
          if (times[m] < t) lo = m + 1;
          else hi = m;
        }
        return lo;
      }
    };
    barCache = { rows, vol: volRows, access, ord };
    return access;
  }
  function scopeView(scope, usesBars) {
    return {
      rect: scope.pane,
      x: (l) => scope.logicalToX(l),
      y: (p) => scope.priceToY(p) ?? Number.NaN,
      logical: (t) => ts.timeToLogical(t) ?? Number.NaN,
      get bars() {
        return usesBars ? bars() : null;
      },
      measure: (t, w) => scope.measureText(t, w),
      fontSize: scope.fontSize
    };
  }
  function chartFont() {
    try {
      const o = chart.options();
      return { size: Math.max(12, o.fontSize ?? 12), family: o.fontFamily };
    } catch {
      return { size: 12, family: "sans-serif" };
    }
  }
  let measureCtx;
  function apiView(pane) {
    const s = paneSeries(pane);
    const f = chartFont();
    return {
      rect: paneRect(pane),
      x: (l) => ts.logicalToCoordinate(l) ?? Number.NaN,
      y: (p) => s?.priceToCoordinate(p) ?? Number.NaN,
      logical: (t) => ts.timeToLogical(t) ?? Number.NaN,
      get bars() {
        return bars();
      },
      measure(t, w = 500) {
        try {
          if (measureCtx === void 0) measureCtx = chart.element().ownerDocument.createElement("canvas").getContext("2d");
          if (measureCtx) {
            measureCtx.font = `${w} ${f.size}px ${f.family}`;
            return measureCtx.measureText(t).width;
          }
        } catch {
          measureCtx = null;
        }
        return t.length * f.size * 0.6;
      },
      fontSize: f.size
    };
  }
  function projScope(d, scope) {
    return d.points.map((p) => {
      const l = ts.timeToLogical(p.time) ?? Number.NaN;
      const y = scope.priceToY(p.price);
      return { x: scope.logicalToX(l), y: y ?? Number.NaN, l };
    });
  }
  const projCache = /* @__PURE__ */ new WeakMap();
  function viewKey(pane) {
    const s = paneSeries(pane);
    let n = 0;
    try {
      n = series.data().length;
    } catch {
      n = 0;
    }
    return `${ts.logicalToCoordinate(0)}|${ts.logicalToCoordinate(1)}|${ts.width()}|${s?.priceToCoordinate(1)}|${s?.priceToCoordinate(1e3)}|${n}|${pane}`;
  }
  function projApi(d, key = viewKey(d.pane)) {
    const hit = projCache.get(d.points);
    if (hit && hit.key === key) return hit.pts;
    const s = paneSeries(d.pane);
    const pts = d.points.map((p) => {
      const l = ts.timeToLogical(p.time) ?? Number.NaN;
      return { x: ts.logicalToCoordinate(l) ?? Number.NaN, y: s?.priceToCoordinate(p.price) ?? Number.NaN, l };
    });
    projCache.set(d.points, { key, pts });
    return pts;
  }
  function paneRect(pane) {
    return { x: 0, y: 0, width: ts.width(), height: chart.panes()[pane]?.getHeight() ?? 0 };
  }
  function rowAt(s, logical) {
    if (ts.isOrdinal?.()) return s.data()[Math.round(logical)] ?? null;
    const t = ts.logicalToTime(Math.round(logical));
    if (t === null) return null;
    if (s === series) {
      const b = bars();
      if (!b) return null;
      const i = b.indexAtOrAfter(t);
      return i < b.count && b.times[i] === t ? series.data()[i] : null;
    }
    const rows = s.data();
    let lo = 0, hi = rows.length - 1;
    while (lo <= hi) {
      const mid = lo + hi >> 1;
      const tm = timeToSeconds(rows[mid].time);
      if (tm === t) return rows[mid];
      if (tm < t) lo = mid + 1;
      else hi = mid - 1;
    }
    return null;
  }
  function anchorAt(e, pane, lift) {
    const s = paneSeries(pane);
    if (!s) return null;
    const y = e.point.y - (lift && e.pointerType === "touch" ? TOUCH_LIFT : 0);
    let logical = e.logical;
    let price = s.coordinateToPrice(y);
    if (price === null) return null;
    if (magnet !== (e.ctrlKey || e.metaKey)) {
      logical = Math.round(logical);
      price = nearestOhlc(rowAt(s, logical), price);
    }
    const time = ts.logicalToTime(logical);
    return time === null ? null : { time, price };
  }
  function constrained(prev, a, pane) {
    const s = paneSeries(pane);
    const l0 = ts.timeToLogical(prev.time);
    const l1 = ts.timeToLogical(a.time);
    if (!s || l0 === null || l1 === null) return a;
    const p0 = { x: ts.logicalToCoordinate(l0) ?? 0, y: s.priceToCoordinate(prev.price) ?? 0 };
    const p1 = { x: ts.logicalToCoordinate(l1) ?? 0, y: s.priceToCoordinate(a.price) ?? 0 };
    const c = constrainAngle(p0, p1);
    const l = ts.coordinateToLogical(c.x);
    const price = s.coordinateToPrice(c.y);
    const time = l === null ? null : ts.logicalToTime(l);
    return time === null || price === null ? a : { time, price };
  }
  function hitTest(p, pane, tol) {
    if (hidden) return null;
    syncPanes();
    const view = apiView(pane);
    const key = viewKey(pane);
    const near = { x: p.x - tol, y: p.y - tol, width: 2 * tol, height: 2 * tol };
    for (let i = list.length - 1; i >= 0; i--) {
      const d = list[i];
      const t = def(d.tool);
      if (d.pane !== pane || !t || !alive(d)) continue;
      const pts = projApi(d, key);
      const box = paintBox(t, pts);
      if (box && !overlaps(box, near)) continue;
      const part = hitWith(t, d, pts, p, tol, view);
      if (part >= 0) return { d, part: d.id === selectedId || part === BODY ? part : BODY };
    }
    return null;
  }
  function makeRc(scope, usesBars) {
    const v = scopeView(scope, usesBars);
    return Object.assign(v, {
      ctx: scope.ctx,
      colors: scope.colors,
      ratio: scope.pixelRatio,
      fontFamily: scope.fontFamily,
      fmt: scope.formatPrice,
      text: scope.text
    });
  }
  function paint(scope, d, extra = 0, labels = true) {
    const t = def(d.tool);
    if (!t) return;
    const pts = projScope(d, scope);
    const box = paintBox(t, pts);
    if (box && !overlaps(box, scope.pane)) return;
    const rc = makeRc(scope, !!t.usesBars);
    rc.ctx.save();
    rc.ctx.beginPath();
    t.render(rc, d, pts, extra);
    if (labels && t.labels) t.labels(rc, d, pts);
    rc.ctx.restore();
  }
  function makePrimitive(s, entry) {
    return {
      zOrder: "normal",
      attached(h) {
        entry.host = h;
      },
      detached() {
        entry.host = null;
        queueMicrotask(() => {
          if (!destroyed) {
            syncPanes(true);
            repaint();
          }
        });
      },
      draw(scope) {
        syncPanes();
        const changed = colors !== scope.colors && JSON.stringify(colors) !== JSON.stringify(scope.colors);
        colors = scope.colors;
        const r = scope.pane;
        const key = `${r.x},${r.y},${r.width},${r.height}`;
        if (s === series && seriesPane() === 0 && key !== layoutKey) {
          layoutKey = key;
          ui?.sync();
        } else if (changed) ui?.sync();
        if (hidden) return;
        for (const d of list) if (d.id !== liveId && drawnBy(s, d)) paint(scope, d);
      },
      drawOverlay(scope) {
        if (hidden) return;
        const ctx = scope.ctx;
        const pane = paneOf(s);
        const live = liveId ? list.find((d) => d.id === liveId) : null;
        if (live && drawnBy(s, live)) paint(scope, live);
        if (creating && creating.pane === pane && paneSeries(pane) === s) {
          const t = def(creating.tool);
          const pts = creating.free ? creating.pts : creating.pts.slice(0, creating.placed + 1);
          const done = t?.complete && pts.length >= (t.minPoints ?? (t.points || 2)) ? t.complete(pts) : pts;
          const preview = { id: "", tool: creating.tool, points: done, style: { ...base, ...t?.style ?? {} }, pane };
          if (t?.readOptions) preview.options = t.readOptions(t.defaults);
          paint(scope, preview);
        }
        const hov = hoveredId && hoveredId !== selectedId ? list.find((d) => d.id === hoveredId) : null;
        if (hov && drawnBy(s, hov)) {
          ctx.save();
          ctx.globalAlpha = 0.25;
          paint(scope, hov, 3, false);
          ctx.restore();
        }
        const sel = selectedId ? list.find((d) => d.id === selectedId) : null;
        const st = sel ? def(sel.tool) : void 0;
        if (sel && st && drawnBy(s, sel)) {
          const color = colorOf(sel, scope.colors);
          for (const h of handlePoints(st, sel, projScope(sel, scope), scopeView(scope, !!st.usesBars))) {
            if (!Number.isFinite(h.x) || !Number.isFinite(h.y)) continue;
            ctx.beginPath();
            ctx.arc(h.x, h.y, 5, 0, Math.PI * 2);
            ctx.fillStyle = scope.colors.background;
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = color;
            ctx.stroke();
          }
        }
      },
      priceAxisLabels(c) {
        if (hidden) return [];
        const out = [];
        for (const d of list) {
          if (!drawnBy(s, d)) continue;
          const t = def(d.tool);
          if (t?.axisTags) out.push(...t.axisTags(d, c));
        }
        return out;
      }
    };
  }
  function finishCreate() {
    if (!creating) return;
    const c = creating;
    creating = null;
    const t = def(c.tool);
    let pts = c.pts.slice(0, c.free ? c.pts.length : c.placed);
    if (c.free) {
      const s = paneSeries(c.pane);
      if (pts.length < 2 || !s) {
        repaintOverlay();
        return;
      }
      const px = pts.map((p, i) => ({ x: ts.logicalToCoordinate(ts.timeToLogical(p.time) ?? 0) ?? 0, y: s.priceToCoordinate(p.price) ?? 0, i }));
      pts = simplifyPath(px, 1.5).map((p) => pts[p.i]);
    }
    if (pts.length < (t.minPoints ?? (t.points || 2))) {
      repaintOverlay();
      return;
    }
    let d;
    try {
      d = ctl.add({ tool: c.tool, points: pts, pane: c.pane });
    } catch {
      repaintOverlay();
      return;
    }
    ctl.select(d.id);
    if (t.text !== void 0 && ui) {
      const s = paneSeries(d.pane);
      const l = ts.timeToLogical(d.points[0].time);
      const at = { x: l === null ? 0 : ts.logicalToCoordinate(l) ?? 0, y: s?.priceToCoordinate(d.points[0].price) ?? 0 };
      const id = d.id;
      ui.editText(d, at, (text2) => finishText(id, text2));
    }
    if (!keep) ctl.setTool(null);
  }
  function finishText(id, text2) {
    const d = list.find((x) => x.id === id);
    if (!d) return;
    if (!text2) {
      list = list.filter((x) => x !== d);
      anchors.delete(id);
      past.pop();
      if (selectedId === id) {
        selectedId = null;
        emit("selected", null);
      }
      if (hoveredId === id) hoveredId = null;
      persist();
      emit("removed", d);
    } else {
      d.text = text2.slice(0, 200);
      persist();
      emit("changed", d);
    }
    repaint();
    ui?.sync();
  }
  function movePoints(d, e) {
    if (!drag) return;
    const s = paneSeries(drag.pane);
    if (!s) return;
    if (drag.part === BODY) {
      const price = s.coordinateToPrice(e.point.y);
      if (price === null) return;
      const dl = Math.round(e.logical - drag.start.logical);
      const dp = price - drag.start.price;
      d.points = drag.orig.map((p) => {
        const l = ts.timeToLogical(p.time);
        const t = l === null ? p.time : ts.logicalToTime(l + dl) ?? p.time;
        return { time: t, price: p.price + dp };
      });
    } else {
      let a = anchorAt(e, drag.pane, true);
      if (!a) return;
      const i = drag.part;
      if (e.shiftKey && i > 0) a = constrained(d.points[i - 1], a, drag.pane);
      const t = def(d.tool);
      if (t?.moveHandle) d.points = t.moveHandle(d.points, i, a);
      else {
        const pts = d.points.map((p) => ({ ...p }));
        pts[i] = a;
        d.points = pts;
      }
    }
  }
  function startCreate(t, pane, a, e) {
    if (t.points === 1) {
      creating = { tool: t.id, pane, pts: [a], placed: 1, down: e.point, moved: false, free: false };
      finishCreate();
      return;
    }
    creating = { tool: t.id, pane, pts: [a, { ...a }], placed: 1, down: e.point, moved: false, free: t.points === 0 };
    repaintOverlay();
  }
  const handler = {
    pointerDown(e) {
      if (destroyed || e.area !== "pane" || e.paneIndex < 0) return false;
      syncPanes();
      const tol = e.pointerType === "touch" ? 14 : 6;
      if (tool || creating) {
        const t = def(creating ? creating.tool : tool);
        const pane = creating ? creating.pane : e.paneIndex;
        const a = anchorAt(e, pane, true);
        if (!a) return true;
        if (creating) {
          const prev = creating.pts[creating.placed - 1];
          if (t.open && Math.hypot(e.point.x - creating.down.x, e.point.y - creating.down.y) <= tol && creating.placed >= (t.minPoints ?? 2)) {
            finishCreate();
            return true;
          }
          creating.pts[creating.placed] = e.shiftKey && prev ? constrained(prev, a, pane) : a;
          creating.placed++;
          creating.down = e.point;
          creating.moved = false;
          if (creating.placed >= t.points) finishCreate();
          else creating.pts[creating.placed] = { ...creating.pts[creating.placed - 1] };
          repaintOverlay();
          return true;
        }
        startCreate(t, pane, a, e);
        return true;
      }
      const hit = hitTest(e.point, e.paneIndex, tol);
      if (!hit) {
        if (selectedId) ctl.select(null);
        return false;
      }
      ctl.select(hit.d.id);
      if (!hit.d.locked) {
        const s = paneSeries(hit.d.pane);
        drag = {
          id: hit.d.id,
          part: hit.part,
          pane: hit.d.pane,
          start: { logical: e.logical, price: s?.coordinateToPrice(e.point.y) ?? 0 },
          orig: hit.d.points.map((p) => ({ ...p })),
          down: e.point,
          moved: false,
          before: snapshot()
        };
      }
      return true;
    },
    pointerMove(e) {
      if (creating) {
        const a = anchorAt(e, creating.pane, true);
        if (!a) return;
        if (Math.hypot(e.point.x - creating.down.x, e.point.y - creating.down.y) > DRAG_START) creating.moved = true;
        if (creating.free) {
          const last = creating.pts[creating.pts.length - 1];
          if ((last.time !== a.time || last.price !== a.price) && creating.pts.length < 20 * LIMITS.freehandPoints) creating.pts.push(a);
        } else {
          const prev = creating.pts[creating.placed - 1];
          creating.pts[creating.placed] = e.shiftKey && prev ? constrained(prev, a, creating.pane) : a;
        }
        repaintOverlay();
        return;
      }
      if (!drag) return;
      const d = list.find((x) => x.id === drag?.id);
      if (!d) return;
      if (!drag.moved && Math.hypot(e.point.x - drag.down.x, e.point.y - drag.down.y) < 2) return;
      movePoints(d, e);
      if (!drag.moved) {
        drag.moved = true;
        liveId = d.id;
        repaint();
      } else repaintOverlay();
    },
    pointerUp(_e, cancelled) {
      if (creating) {
        if (cancelled) {
          creating = null;
          repaintOverlay();
          return;
        }
        if (creating.free) {
          finishCreate();
          return;
        }
        if (creating.moved && creating.placed === 1) {
          const t = def(creating.tool);
          creating.placed = 2;
          if (creating.placed >= t.points) finishCreate();
          else {
            creating.pts.push({ ...creating.pts[1] });
            creating.moved = false;
            creating.down = _e.point;
          }
        }
        repaintOverlay();
        return;
      }
      if (!drag) return;
      const g = drag;
      drag = null;
      liveId = null;
      if (g.moved) {
        const d = list.find((x) => x.id === g.id);
        if (cancelled && d) d.points = g.orig;
        else if (d) {
          commit(g.before);
          emit("changed", d);
        }
      }
      repaint();
    },
    hover(e) {
      if (creating && !creating.free) {
        const a = anchorAt(e, creating.pane, false);
        if (a) {
          const prev = creating.pts[creating.placed - 1];
          creating.pts[creating.placed] = e.shiftKey && prev ? constrained(prev, a, creating.pane) : a;
          repaintOverlay();
        }
        return;
      }
      if (tool) return;
      const hit = e.area === "pane" && e.paneIndex >= 0 ? hitTest(e.point, e.paneIndex, 6) : null;
      const id = hit ? hit.d.id : null;
      setCursor(hit ? hit.d.locked ? "pointer" : hit.part === BODY ? "move" : "grab" : null);
      if (id !== hoveredId) {
        hoveredId = id;
        repaintOverlay();
      }
    },
    keyDown(e) {
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key;
      if (mod && (k === "z" || k === "Z")) return e.shiftKey ? ctl.redo() || true : ctl.undo() || true;
      if (mod && (k === "y" || k === "Y")) return ctl.redo() || true;
      if (mod) return false;
      if (creating && (k === "Enter" || k === "Escape")) {
        const t = def(creating.tool);
        if (t?.open && creating.placed >= (t.minPoints ?? 2)) {
          finishCreate();
          return true;
        }
        if (k === "Escape") {
          creating = null;
          repaintOverlay();
          return true;
        }
      }
      if (shortcuts && !e.shiftKey && !e.altKey && k.length === 1) {
        const id = Object.keys(keys).find((t) => keys[t] === k.toUpperCase());
        if (id) {
          ctl.setTool(tool === id ? null : id);
          return true;
        }
      }
      if (k === "Escape") {
        if (tool) {
          ctl.setTool(null);
          return true;
        }
        if (selectedId) {
          ctl.select(null);
          return true;
        }
        return false;
      }
      if (shortcuts && e.shiftKey && (k === "H" || k === "h") && defs.has("horizontal")) {
        const row = lastCross?.seriesData.get(series);
        const all = series.data();
        const last = all[all.length - 1];
        const src = row ?? last;
        const price = src ? typeof src.close === "number" ? src.close : src.value : Number.NaN;
        const time = src ? timeToSeconds(src.time) : Number.NaN;
        if (!Number.isFinite(price) || !Number.isFinite(time)) return true;
        try {
          const d = ctl.add({ tool: "horizontal", points: [{ time, price }], pane: seriesPane() });
          ctl.select(d.id);
        } catch {
        }
        return true;
      }
      const sel = selectedId ? list.find((d) => d.id === selectedId) : null;
      if (!sel) return false;
      if (k === "Delete" || k === "Backspace") {
        ctl.remove(sel.id);
        return true;
      }
      if (sel.locked) return false;
      const step = e.shiftKey ? 10 : 1;
      if (k === "ArrowLeft" || k === "ArrowRight") {
        const before = snapshot();
        const dl = (k === "ArrowLeft" ? -1 : 1) * step;
        sel.points = sel.points.map((p) => {
          const l = ts.timeToLogical(p.time);
          return { time: l === null ? p.time : ts.logicalToTime(l + dl) ?? p.time, price: p.price };
        });
        commit(before);
        emit("changed", sel);
        repaint();
        return true;
      }
      if (k === "ArrowUp" || k === "ArrowDown") {
        const before = snapshot();
        const pf = paneSeries(sel.pane)?.options()?.priceFormat;
        const move = (pf?.minMove ?? 0.01) * step * (k === "ArrowUp" ? 1 : -1);
        sel.points = sel.points.map((p) => ({ time: p.time, price: p.price + move }));
        commit(before);
        emit("changed", sel);
        repaint();
        return true;
      }
      return false;
    },
    // Native touch gestures are off while a tool is armed, a drawing is being made, or one is selected (so a selected
    // drawing can be dragged in any direction with a finger); a tap on empty space deselects and gives them back.
    blocksTouch() {
      return tool !== null || creating !== null || selectedId !== null;
    }
  };
  function room() {
    return LIMITS.drawings - list.length;
  }
  const ctl = {
    setTool(id) {
      if (id !== null && !defs.has(id)) throw new TypeError(`Chartist Lite: unknown drawing tool "${String(id)}"`);
      tool = id;
      creating = null;
      if (id) {
        hoveredId = null;
        if (selectedId) {
          selectedId = null;
          emit("selected", null);
        }
      }
      setCursor(id ? "crosshair" : null);
      repaintOverlay();
      ui?.sync();
    },
    tool: () => tool,
    tools: () => defList,
    drawings: () => list.map(copy),
    add(spec) {
      const d = normalizeSpec(spec, base, defs);
      if (room() <= 0) {
        const err = new RangeError(`Chartist Lite: a chart holds at most ${LIMITS.drawings} drawings; remove some first`);
        emitError(err);
        throw err;
      }
      if (list.some((x) => x.id === d.id)) d.id = newId();
      const before = snapshot();
      list.push(d);
      anchorOf(d);
      ensurePrims();
      commit(before);
      emit("created", d);
      repaint();
      return copy(d);
    },
    update(id, patch) {
      const d = list.find((x) => x.id === id);
      if (!d) return null;
      const next = normalizeSpec({
        tool: d.tool,
        id: d.id,
        points: patch.points ?? d.points,
        style: { ...d.style, ...patch.style ?? {} },
        text: patch.text ?? d.text,
        pane: patch.pane ?? d.pane,
        locked: patch.locked ?? d.locked,
        options: patch.options ?? d.options
      }, base, defs);
      const before = snapshot();
      if (next.pane !== d.pane) anchors.delete(d.id);
      Object.assign(d, next);
      anchorOf(d);
      ensurePrims();
      commit(before);
      emit("changed", d);
      repaint();
      return copy(d);
    },
    remove(id) {
      const i = list.findIndex((x) => x.id === id);
      if (i < 0) return false;
      const before = snapshot();
      const [d] = list.splice(i, 1);
      anchors.delete(id);
      if (selectedId === id) {
        selectedId = null;
        emit("selected", null);
        syncTouch();
      }
      if (hoveredId === id) hoveredId = null;
      commit(before);
      emit("removed", d);
      repaint();
      return true;
    },
    clear() {
      if (!list.length) return;
      const before = snapshot();
      const gone = list;
      list = [];
      anchors.clear();
      selectedId = null;
      hoveredId = null;
      commit(before);
      for (const d of gone) emit("removed", d);
      emit("selected", null);
      syncTouch();
      repaint();
    },
    select(id) {
      const next = id && list.some((d) => d.id === id) ? id : null;
      if (next === selectedId) return;
      selectedId = next;
      emit("selected", next ? list.find((d) => d.id === next) ?? null : null);
      syncTouch();
      repaintOverlay();
      ui?.sync();
    },
    selected: () => {
      const d = list.find((x) => x.id === selectedId);
      return d ? copy(d) : null;
    },
    exportJSON: () => drawingsToJSON(list),
    importJSON(json, mode = "replace") {
      let incoming;
      try {
        incoming = drawingsFromJSON(json, base, defs);
      } catch (e) {
        if (e instanceof RangeError) {
          emitError(e);
          return 0;
        }
        throw e;
      }
      const keepList = mode === "replace" ? [] : list;
      const free = LIMITS.drawings - keepList.length;
      if (incoming.length > free) {
        emitError(new RangeError(`Chartist Lite: a chart holds at most ${LIMITS.drawings} drawings; ${incoming.length - Math.max(0, free)} of the imported ones were left out`));
        incoming = incoming.slice(0, Math.max(0, free));
      }
      const used = new Set(keepList.map((d) => d.id));
      for (const d of incoming) {
        if (used.has(d.id)) d.id = newId();
        used.add(d.id);
      }
      const before = snapshot();
      const gone = mode === "replace" ? list : [];
      list = [...keepList, ...incoming];
      if (mode === "replace") anchors.clear();
      for (const d of incoming) anchorOf(d);
      if (selectedId && !list.some((d) => d.id === selectedId)) selectedId = null;
      if (mode === "replace") selectedId = null;
      syncPanes(true);
      commit(before);
      for (const d of gone) emit("removed", d);
      for (const d of incoming) emit("created", d);
      syncTouch();
      repaint();
      return incoming.length;
    },
    on(event, h) {
      let set = listeners.get(event);
      if (!set) {
        set = /* @__PURE__ */ new Set();
        listeners.set(event, set);
      }
      set.add(h);
      return () => {
        set?.delete(h);
      };
    },
    undo() {
      return restore(past, future);
    },
    redo() {
      return restore(future, past);
    },
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
    setMagnet(on) {
      magnet = on;
      ui?.sync();
    },
    magnet: () => magnet,
    setKeepDrawing(on) {
      keep = on;
      ui?.sync();
    },
    keepDrawing: () => keep,
    setHidden(on) {
      const was = hidden;
      hidden = !!on;
      if (hidden && selectedId) {
        selectedId = null;
        emit("selected", null);
      }
      if (hidden) {
        hoveredId = null;
        syncTouch();
      }
      repaint();
      ui?.sync();
      if (was !== hidden) emit("hidden", null);
    },
    hidden: () => hidden,
    setShortcuts(on) {
      shortcuts = !!on;
    },
    shortcuts: () => shortcuts,
    setToolbarVisible(on) {
      toolbarShown = !!on;
      ui?.setRailVisible(toolbarShown);
    },
    toolbarVisible: () => toolbarShown && !!ui,
    colors: () => colors,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      removeHandler();
      try {
        chart.unsubscribeCrosshairMove(onCross);
      } catch {
      }
      for (const [s, p] of prims) {
        try {
          s.detachPrimitive(p.prim);
        } catch {
        }
      }
      prims.clear();
      try {
        if (cursor !== null) chart.setCursor(null);
      } catch {
      }
      ui?.destroy();
      ui = null;
      unRemove?.();
      unRemove = null;
    }
  };
  let unRemove = null;
  function syncTouch() {
    if (destroyed) return;
    try {
      chart.setCursor(cursor);
    } catch {
    }
  }
  function restore(from, to) {
    const snap = from.pop();
    if (snap === void 0) return false;
    to.push(snapshot());
    const prev = new Map(list.map((d) => [d.id, JSON.stringify(d)]));
    list = JSON.parse(snap);
    const now = new Map(list.map((d) => [d.id, JSON.stringify(d)]));
    if (selectedId && !now.has(selectedId)) {
      selectedId = null;
      syncTouch();
    }
    for (const id of [...anchors.keys()]) if (!now.has(id)) anchors.delete(id);
    syncPanes(true);
    persist();
    for (const [id, j] of prev) if (!now.has(id)) emit("removed", JSON.parse(j));
    for (const d of list) {
      const was = prev.get(d.id);
      if (was === void 0) emit("created", d);
      else if (was !== now.get(d.id)) emit("changed", d);
    }
    repaint();
    ui?.sync();
    return true;
  }
  const onCross = (p) => {
    lastCross = p.point || p.logical !== void 0 ? p : null;
  };
  chart.subscribeCrosshairMove(onCross);
  const removeHandler = chart.addPointerHandler(handler);
  if (options.persist) {
    const key = options.persist.key;
    let raw = null;
    try {
      raw = (options.persist.storage ?? globalThis.localStorage)?.getItem(key) ?? null;
    } catch (e) {
      persistBlocked = true;
      queueMicrotask(() => emitError(new Error(`Chartist Lite: saved drawings under "${key}" could not be read (${e?.message ?? e}); nothing will be saved`)));
    }
    if (raw) {
      try {
        list = drawingsFromJSON(raw, base, defs).slice(0, LIMITS.drawings);
      } catch (e) {
        persistBlocked = true;
        list = [];
        queueMicrotask(() => emitError(new Error(`Chartist Lite: the data saved under "${key}" is not a drawings export this library reads (${e?.message ?? e}); it is left untouched and nothing will be saved under that key`)));
      }
    }
  }
  for (const d of list) anchorOf(d);
  syncPanes(true);
  let ui = null;
  const tb = options.toolbar;
  if (tb) ui = createToolbar(chart, ctl, typeof tb === "object" && tb.position === "top" ? "top" : "left", typeof tb === "object" ? tb : {});
  const offRemove = chart.onRemove?.(() => ctl.destroy()) ?? null;
  unRemove = offRemove;
  return ctl;
}

// src/drawings/tools/lines.ts
function infoText(d, a, b, fmt) {
  const st = measureStats({ logical: a.l, price: d.points[0].price, time: d.points[0].time }, { logical: b.l, price: d.points[1].price, time: d.points[1].time });
  const body = fmt(Math.abs(st.change)).replace(MINUS_SIGN, "");
  const ang = Math.round(screenAngle(a, b));
  return { text: `${arrowFor(st.dir)}${sign(st.change, body)} (${formatPercent(st.percent, 2)})  ${st.bars} bars, ${formatSpan(st.seconds)}  ${ang < 0 ? MINUS_SIGN : ""}${Math.abs(ang)}\xB0`, dir: st.dir };
}
var infoLine = {
  id: "infoLine",
  label: "Info line",
  group: "lines",
  points: 2,
  hint: "Info line: a segment that reads its change, percent, bars, time and angle",
  icon: `${ring(5, 19)}${ring(19, 9)}M6.8 18.1L17.2 9.9M13 4.5h7`,
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, a.y);
    rc.ctx.lineTo(b.x, b.y);
    stroke(rc, d, colorOf(d, rc.colors), extra);
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2)) return;
    const { text: text2, dir } = infoText(d, a, b, rc.fmt);
    const fs = labelPx(rc);
    label(rc, text2, b.x, b.y + (b.y <= a.y ? -fs - 4 : fs + 4), dirText(rc, dir), b.x >= a.x ? "right" : "left");
  },
  hit: (_d, [a, b], p, tol, view) => ok([a, b], 2) && nearLine(p, a, b, tol, view)
};
var trendAngle = {
  id: "trendAngle",
  label: "Trend angle",
  group: "lines",
  points: 2,
  hint: "Trend angle: a segment with its angle to the horizontal, as drawn on screen",
  icon: `${ring(5, 18)}M6.6 16.8L19 6M7 18h13.5M12.5 18a7.5 7.5 0 0 0-1.6-4.6`,
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    const { ctx } = rc;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    stroke(rc, d, color, extra);
    const len = Math.max(24, Math.min(80, Math.abs(b.x - a.x)));
    const dirX = b.x >= a.x ? 1 : -1;
    const y = crispY(rc, d, a.y, 1);
    ctx.beginPath();
    ctx.moveTo(a.x, y);
    ctx.lineTo(a.x + dirX * len, y);
    guide(rc, d, color, extra, 0.7, "dashed");
    const r = Math.min(28, len - 4);
    const t1 = Math.atan2(b.y - a.y, b.x - a.x);
    const t0 = dirX > 0 ? 0 : Math.PI;
    ctx.beginPath();
    ctx.arc(a.x, a.y, r, t0, t1, dirX > 0 ? t1 < 0 : t1 > 0);
    guide(rc, d, color, extra, 0.9);
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2)) return;
    const ang = screenAngle(a, b);
    const shown2 = Math.abs(ang) > 90 ? ang > 0 ? 180 - ang : -180 - ang : ang;
    const t = `${shown2 < 0 ? MINUS_SIGN : ""}${Math.abs(shown2).toFixed(1)}\xB0`;
    const dirX = b.x >= a.x ? 1 : -1;
    label(rc, t, a.x + dirX * 34, a.y + (b.y < a.y ? -labelPx(rc) / 2 - 2 : labelPx(rc) / 2 + 2), colorOf(d, rc.colors), dirX > 0 ? "left" : "right");
  },
  hit: (_d, [a, b], p, tol, view) => ok([a, b], 2) && nearLine(p, a, b, tol, view)
};
var crossLine = {
  id: "crossLine",
  label: "Cross line",
  group: "lines",
  points: 1,
  bounds: "pane",
  hint: "Cross line: a horizontal and a vertical line through one point",
  icon: `${ring(12, 12)}M2.5 12H10M14 12h7.5M12 2.5V10M12 14v7.5`,
  render(rc, d, [a], extra) {
    if (!ok([a], 1)) return;
    const x = crispX(rc, d, a.x), y = crispY(rc, d, a.y);
    rc.ctx.beginPath();
    rc.ctx.moveTo(rc.rect.x, y);
    rc.ctx.lineTo(rc.rect.x + rc.rect.width, y);
    rc.ctx.moveTo(x, rc.rect.y);
    rc.ctx.lineTo(x, rc.rect.y + rc.rect.height);
    stroke(rc, d, colorOf(d, rc.colors), extra);
  },
  hit: (_d, [a], p, tol) => ok([a], 1) && (Math.abs(p.y - a.y) <= tol || Math.abs(p.x - a.x) <= tol),
  axisTags: (d, c) => [{ price: d.points[0].price, color: d.style.color ?? c.line }]
};
var horizontalSegment = {
  id: "horizontalSegment",
  label: "Horizontal segment",
  group: "lines",
  points: 2,
  hint: "Horizontal segment: a level between two times",
  icon: `${ring(5, 12)}${ring(19, 12)}M7 12h10`,
  complete: (pts) => pts.map((p, i) => ({ time: p.time, price: i === 0 ? p.price : pts[0].price })),
  moveHandle: level,
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const y = crispY(rc, d, a.y);
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, y);
    rc.ctx.lineTo(b.x, y);
    stroke(rc, d, colorOf(d, rc.colors), extra);
    if (d.text) label(rc, d.text, Math.max(a.x, b.x), y - labelPx(rc), colorOf(d, rc.colors), "right");
  },
  hit: (_d, [a, b], p, tol) => ok([a, b], 2) && Math.abs(p.y - a.y) <= tol && p.x >= Math.min(a.x, b.x) - tol && p.x <= Math.max(a.x, b.x) + tol,
  axisTags: (d, c) => [{ price: d.points[0].price, color: d.style.color ?? c.line }]
};

// src/drawings/tools/channels.ts
function leastSquares(xs, ys) {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return null;
  let mx = 0, my = 0;
  for (let i = 0; i < n; i++) {
    mx += xs[i];
    my += ys[i];
  }
  mx /= n;
  my /= n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = my - slope * mx;
  let ss = 0;
  for (let i = 0; i < n; i++) {
    const r = ys[i] - (slope * xs[i] + intercept);
    ss += r * r;
  }
  return { slope, intercept, sd: Math.sqrt(ss / n), n };
}
var regCache = /* @__PURE__ */ new Map();
function regressionOver(bars, view, t0, t1) {
  const lo = Math.min(t0, t1), hi = Math.max(t0, t1);
  const key = `${bars.version}:${lo}:${hi}`;
  if (regCache.has(key)) return regCache.get(key) ?? null;
  const xs = [], ys = [];
  for (let i = bars.indexAtOrAfter(lo); i < bars.count && bars.times[i] <= hi; i++) {
    const r = bars.row(i);
    const l = view.logical(r.time);
    if (Number.isFinite(l) && Number.isFinite(r.close)) {
      xs.push(l);
      ys.push(r.close);
    }
  }
  const out = leastSquares(xs, ys);
  if (regCache.size > 64) regCache.clear();
  regCache.set(key, out);
  return out;
}
var DEVIATIONS = 2;
function regressionLines(d, pts, view) {
  const [a, b] = pts;
  if (!view.bars || !ok([a, b], 2)) return null;
  const r = regressionOver(view.bars, view, d.points[0].time, d.points[1].time);
  if (!r) return null;
  const k = typeof d.options?.deviations === "number" ? d.options.deviations : DEVIATIONS;
  const at = (x, off) => ({ x: x.x, y: view.y(r.slope * x.l + r.intercept + off) });
  const c = [at(a, 0), at(b, 0)];
  const u = [at(a, k * r.sd), at(b, k * r.sd)];
  const w = [at(a, -k * r.sd), at(b, -k * r.sd)];
  return [...c, ...u, ...w].every((p) => Number.isFinite(p.y)) ? { c, u, w } : null;
}
var regression = {
  id: "regression",
  label: "Regression trend",
  group: "channels",
  points: 2,
  usesBars: true,
  hint: "Regression trend: the least-squares line of the closes between two times, with bands at 2 deviations",
  icon: "M3.5 15l17-7M3.5 20l17-7M3.5 10l17-7M7 13.6v.1M12 12v.1M16.5 9v.1",
  defaults: { deviations: DEVIATIONS },
  readOptions(raw) {
    const k = raw?.deviations;
    return { deviations: typeof k === "number" && Number.isFinite(k) && k >= 0 && k <= 5 ? k : DEVIATIONS };
  },
  render(rc, d, pts, extra) {
    const g = regressionLines(d, pts, rc);
    const color = colorOf(d, rc.colors);
    if (!g) {
      const [a, b] = pts;
      if (!ok([a, b], 2)) return;
      rc.ctx.beginPath();
      rc.ctx.moveTo(a.x, a.y);
      rc.ctx.lineTo(b.x, b.y);
      guide(rc, d, color, extra, 0.7, "dashed");
      return;
    }
    fillPoly(rc, [g.u[0], g.u[1], g.w[1], g.w[0]], color, 0.07);
    rc.ctx.beginPath();
    path(rc.ctx, g.u);
    path(rc.ctx, g.w);
    stroke(rc, d, color, extra, d.style.dash, 1);
    rc.ctx.beginPath();
    path(rc.ctx, g.c);
    stroke(rc, d, color, extra);
  },
  hit(d, pts, p, tol, view) {
    const g = regressionLines(d, pts, view);
    if (!g) return ok(pts, 2) && nearLine(p, pts[0], pts[1], tol, view);
    if (p.x < Math.min(g.c[0].x, g.c[1].x) - tol || p.x > Math.max(g.c[0].x, g.c[1].x) + tol) return false;
    const yu = lineYAt(g.u[0], g.u[1], p.x), yw = lineYAt(g.w[0], g.w[1], p.x);
    return p.y >= Math.min(yu, yw) - tol && p.y <= Math.max(yu, yw) + tol;
  },
  handles(d, pts, view) {
    const g = regressionLines(d, pts, view);
    return g ? g.c.slice() : pts.slice(0, 2);
  }
};
var flatChannel = {
  id: "flatChannel",
  label: "Flat top or bottom",
  group: "channels",
  points: 3,
  hint: "Flat channel: two points for the sloped side, a third for the flat side",
  icon: `${ring(4, 18)}${ring(20, 10)}M5.8 17.1l12.4-6.2M3.5 5.5h17`,
  render(rc, d, [a, b, c], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    const y = c && Number.isFinite(c.y) ? c.y : a.y;
    fillPoly(rc, [a, b, { x: b.x, y }, { x: a.x, y }], color, 0.08);
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, a.y);
    rc.ctx.lineTo(b.x, b.y);
    if (c) {
      rc.ctx.moveTo(a.x, y);
      rc.ctx.lineTo(b.x, y);
    }
    stroke(rc, d, color, extra);
  },
  hit(_d, [a, b, c], p, tol) {
    if (!ok([a, b, c], 3)) return false;
    const poly = [a, b, { x: b.x, y: c.y }, { x: a.x, y: c.y }];
    return inPolygon(p, poly) || distToSegment(p, a, b) <= tol || distToSegment(p, poly[2], poly[3]) <= tol;
  },
  handles: (_d, [a, b, c]) => c ? [a, b, { x: Math.min(Math.max(c.x, Math.min(a.x, b.x)), Math.max(a.x, b.x)), y: c.y }] : [a, b]
};
var disjointChannel = {
  id: "disjointChannel",
  label: "Disjoint channel",
  group: "channels",
  points: 4,
  hint: "Disjoint channel: two lines of two points each, free to converge or diverge",
  icon: `${ring(4, 8)}${ring(4, 16)}M5.8 7.2L20 3.5M5.8 16.8L20 20.5`,
  render(rc, d, [a, b, c, e], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    if (c && e && ok([c, e], 2)) fillPoly(rc, [a, b, e, c], color, 0.08);
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, a.y);
    rc.ctx.lineTo(b.x, b.y);
    if (c && e && ok([c, e], 2)) {
      rc.ctx.moveTo(c.x, c.y);
      rc.ctx.lineTo(e.x, e.y);
    }
    stroke(rc, d, color, extra);
  },
  hit(_d, [a, b, c, e], p, tol) {
    if (!ok([a, b, c, e], 4)) return false;
    return inPolygon(p, [a, b, e, c]) || distToSegment(p, a, b) <= tol || distToSegment(p, c, e) <= tol;
  }
};
function pitchforkLines(kind, p0, p1, p2) {
  const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
  const origin = kind === "andrews" ? p0 : kind === "schiff" ? { x: p0.x, y: (p0.y + p1.y) / 2 } : mid(p0, p1);
  const target = kind === "inside" ? p2 : mid(p1, p2);
  return { origin, target, dir: { x: target.x - origin.x, y: target.y - origin.y }, tines: kind === "inside" ? [p0, p1] : [p1, p2] };
}
var ahead = (p, dir, k) => ({ x: p.x + dir.x * k, y: p.y + dir.y * k });
function reach(view, dir) {
  const len = Math.hypot(dir.x, dir.y);
  return len > 1e-9 ? 2 * Math.hypot(view.rect.width, view.rect.height) / len : 0;
}
function pitchforkTool(kind, id, name, icon2) {
  const lines = (pts) => ok(pts, 3) ? pitchforkLines(kind, pts[0], pts[1], pts[2]) : null;
  return {
    id,
    label: name,
    group: "channels",
    points: 3,
    bounds: "pane",
    icon: icon2,
    hint: `${name}: three points (the pivot, then the two reactions)`,
    render(rc, d, pts, extra) {
      const color = colorOf(d, rc.colors);
      const f = lines(pts);
      if (!f) {
        if (ok(pts, 2)) {
          rc.ctx.beginPath();
          rc.ctx.moveTo(pts[0].x, pts[0].y);
          rc.ctx.lineTo(pts[1].x, pts[1].y);
          guide(rc, d, color, extra, 0.7, "dashed");
        }
        return;
      }
      const k = reach(rc, f.dir);
      const [t0, t1] = f.tines;
      fillPoly(rc, [t0, ahead(t0, f.dir, k), ahead(t1, f.dir, k), t1], color, 0.06);
      rc.ctx.beginPath();
      lineTo(rc, f.origin, f.target, "ray");
      lineTo(rc, t0, ahead(t0, f.dir, 1), "ray");
      lineTo(rc, t1, ahead(t1, f.dir, 1), "ray");
      stroke(rc, d, color, extra);
      rc.ctx.beginPath();
      rc.ctx.moveTo(t0.x, t0.y);
      rc.ctx.lineTo(t1.x, t1.y);
      if (kind === "schiff" || kind === "modifiedSchiff") {
        rc.ctx.moveTo(pts[0].x, pts[0].y);
        rc.ctx.lineTo(f.origin.x, f.origin.y);
      }
      if (kind === "inside") {
        rc.ctx.moveTo(f.origin.x, f.origin.y);
        rc.ctx.lineTo(pts[2].x, pts[2].y);
      }
      guide(rc, d, color, extra, 0.6, "dashed");
      if (kind === "inside") {
        rc.ctx.beginPath();
        for (const t of f.tines) {
          const m = { x: (t.x + f.target.x) / 2, y: (t.y + f.target.y) / 2 };
          lineTo(rc, m, ahead(m, f.dir, 1), "ray");
        }
        guide(rc, d, color, extra, 0.5, "dashed");
      }
    },
    hit(_d, pts, p, tol, view) {
      const f = lines(pts);
      if (!f) return false;
      const k = reach(view, f.dir);
      const [t0, t1] = f.tines;
      if (inPolygon(p, [t0, ahead(t0, f.dir, k), ahead(t1, f.dir, k), t1])) return true;
      return nearLine(p, f.origin, f.target, tol, view, "ray") || distToSegment(p, t0, t1) <= tol;
    }
  };
}
var pitchfork = pitchforkTool("andrews", "pitchfork", "Pitchfork", `${ring(4, 12)}M6 12h14.5M10 6.5h10.5M10 17.5h10.5M10 6.5v11`);
var schiffPitchfork = pitchforkTool("schiff", "schiffPitchfork", "Schiff pitchfork", `${ring(4, 18)}M4 15.9V12h16.5M10 6.5h10.5M10 17.5h10.5M10 6.5v11`);
var modifiedSchiffPitchfork = pitchforkTool("modifiedSchiff", "modifiedSchiffPitchfork", "Modified Schiff pitchfork", `${ring(4, 18)}M5.4 16.6L7 12h13.5M10 6.5h10.5M10 17.5h10.5M10 6.5v11`);
var insidePitchfork = pitchforkTool("inside", "insidePitchfork", "Inside pitchfork", `${ring(4, 12)}M6 12h14.5M10 6.5h10.5M10 17.5h10.5M10 6.5v11M13 9.25h7.5M13 14.75h7.5`);

// src/drawings/tools/fibonacci.ts
var FIB_EXTENSION_LEVELS = [0, 0.382, 0.618, 1, 1.272, 1.618, 2, 2.618];
var FIB_CHANNEL_LEVELS = [0, 0.382, 0.618, 1, 1.618];
var FIB_FAN_LEVELS = [0.236, 0.382, 0.5, 0.618, 0.786, 1];
var FIB_ARC_LEVELS = [0.382, 0.5, 0.618, 1];
var SPEED_FAN_LEVELS = [1 / 3, 2 / 3, 1];
var GANN_ANGLES = [
  { label: "1x8", ratio: 1 / 8 },
  { label: "1x4", ratio: 1 / 4 },
  { label: "1x3", ratio: 1 / 3 },
  { label: "1x2", ratio: 1 / 2 },
  { label: "1x1", ratio: 1 },
  { label: "2x1", ratio: 2 },
  { label: "3x1", ratio: 3 },
  { label: "4x1", ratio: 4 },
  { label: "8x1", ratio: 8 }
];
var GANN_BOX_LEVELS = [0, 0.25, 0.382, 0.5, 0.618, 0.75, 1];
function fibExtensionPrices(a, b, c, levels = FIB_EXTENSION_LEVELS) {
  return levels.map((r) => c + r * (b - a));
}
function fibSequence(count) {
  const out = [];
  let a = 0, b = 1;
  while (out.length < count) {
    if (out[out.length - 1] !== a) out.push(a);
    [a, b] = [b, a + b];
  }
  return out;
}
var x01 = (a, b) => [Math.min(a.x, b.x), Math.max(a.x, b.x)];
var fibExtension = {
  id: "fibExtension",
  label: "Fibonacci extension",
  group: "fib",
  points: 3,
  hint: "Trend-based Fibonacci extension: the move A to B projected from C",
  icon: `${ring(4, 19)}M5.4 17.6L10 8l3.5 6M14 4.5h6.5M14 9.5h6.5M14 14.5h6.5`,
  defaults: { levels: FIB_EXTENSION_LEVELS.slice() },
  readOptions: levelsReader(FIB_EXTENSION_LEVELS),
  render(rc, d, [a, b, c], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, a.y);
    rc.ctx.lineTo(b.x, b.y);
    if (c && ok([c], 1)) rc.ctx.lineTo(c.x, c.y);
    guide(rc, d, color, extra, 0.6, "dashed");
    if (!c || !ok([c], 1)) return;
    const levels = levelsOf(d.options, FIB_EXTENSION_LEVELS);
    const x0 = c.x, x1 = Math.max(b.x, c.x) + Math.max(60, Math.abs(b.x - a.x) * 0.6);
    let prev = null;
    levels.forEach((r, i) => {
      const y = crispY(rc, d, c.y + r * (b.y - a.y));
      if (prev !== null) {
        rc.ctx.fillStyle = alpha(color, i % 2 ? 0.06 : 0.03);
        rc.ctx.fillRect(x0, Math.min(prev, y), x1 - x0, Math.abs(y - prev));
      }
      prev = y;
      rc.ctx.beginPath();
      rc.ctx.moveTo(x0, y);
      rc.ctx.lineTo(x1, y);
      stroke(rc, d, color, extra, d.style.dash, r === 0 || r === 1 ? d.style.width : 1);
    });
  },
  labels(rc, d, [a, b, c]) {
    if (!ok([a, b, c], 3)) return;
    const levels = levelsOf(d.options, FIB_EXTENSION_LEVELS);
    const prices = fibExtensionPrices(d.points[0].price, d.points[1].price, d.points[2].price, levels);
    const ys = levels.map((r) => c.y + r * (b.y - a.y));
    const fits = spaced(ys, labelPx(rc) + 6);
    levels.forEach((r, i) => {
      if (fits[i]) label(rc, `${ratioText(r)} (${rc.fmt(prices[i])})`, c.x + 2, ys[i] - labelPx(rc) / 2 - 4, colorOf(d, rc.colors), "left");
    });
  },
  hit(d, [a, b, c], p, tol) {
    if (!ok([a, b, c], 3)) return false;
    if (distToSegment(p, a, b) <= tol || distToSegment(p, b, c) <= tol) return true;
    const levels = levelsOf(d.options, FIB_EXTENSION_LEVELS);
    const ys = levels.map((r) => c.y + r * (b.y - a.y));
    const x1 = Math.max(b.x, c.x) + Math.max(60, Math.abs(b.x - a.x) * 0.6);
    return inBox(p, { x: c.x, y: Math.min(...ys) }, { x: x1, y: Math.max(...ys) }, tol);
  }
};
var fibChannel = {
  id: "fibChannel",
  label: "Fibonacci channel",
  group: "fib",
  points: 3,
  hint: "Fibonacci channel: a base line, then a point for the width; levels parallel to the base",
  icon: `${ring(4, 15)}M5.5 13.6L20 5M4 20l16-9.5M4 10.5L13 5.2M9 19.6l11-6.6`,
  defaults: { levels: FIB_CHANNEL_LEVELS.slice() },
  readOptions: levelsReader(FIB_CHANNEL_LEVELS),
  render(rc, d, [a, b, c], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    const off = c && ok([c], 1) ? c.y - lineYAt(a, b, c.x) : 0;
    const levels = c ? levelsOf(d.options, FIB_CHANNEL_LEVELS) : [0];
    let prev = null;
    levels.forEach((r, i) => {
      const o = r * off;
      if (prev !== null) fillPoly(rc, [{ x: a.x, y: a.y + prev }, { x: b.x, y: b.y + prev }, { x: b.x, y: b.y + o }, { x: a.x, y: a.y + o }], color, i % 2 ? 0.06 : 0.03);
      prev = o;
      rc.ctx.beginPath();
      rc.ctx.moveTo(a.x, a.y + o);
      rc.ctx.lineTo(b.x, b.y + o);
      stroke(rc, d, color, extra, d.style.dash, r === 0 || r === 1 ? d.style.width : 1);
    });
  },
  labels(rc, d, [a, b, c]) {
    if (!ok([a, b, c], 3)) return;
    const off = c.y - lineYAt(a, b, c.x);
    const left = a.x <= b.x ? a : b;
    const lv = levelsOf(d.options, FIB_CHANNEL_LEVELS);
    const fits = spaced(lv.map((r) => left.y + r * off), labelPx(rc) + 6);
    lv.forEach((r, i) => {
      if (fits[i]) label(rc, ratioText(r), left.x - 4, left.y + r * off, colorOf(d, rc.colors), "right");
    });
  },
  hit(d, [a, b, c], p, tol) {
    if (!ok([a, b, c], 3)) return false;
    const off = c.y - lineYAt(a, b, c.x);
    const lv = levelsOf(d.options, FIB_CHANNEL_LEVELS);
    const lo = Math.min(0, ...lv) * off, hi = Math.max(1, ...lv) * off;
    return inPolygon(p, [{ x: a.x, y: a.y + lo }, { x: b.x, y: b.y + lo }, { x: b.x, y: b.y + hi }, { x: a.x, y: a.y + hi }]) || distToSegment(p, a, b) <= tol;
  }
};
function fanTargets(a, b, levels) {
  return levels.map((r) => ({ x: b.x, y: a.y + r * (b.y - a.y) }));
}
var fibFan = {
  id: "fibFan",
  label: "Fibonacci fan",
  group: "fib",
  points: 2,
  bounds: "pane",
  hint: "Fibonacci fan: rays from the first point through Fibonacci fractions of the move",
  icon: `${ring(4, 20)}M5.5 18.5L20 4M5.8 19.2L20 12M6 20h14.5`,
  defaults: { levels: FIB_FAN_LEVELS.slice() },
  readOptions: levelsReader(FIB_FAN_LEVELS),
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    const ts = fanTargets(a, b, levelsOf(d.options, FIB_FAN_LEVELS));
    rc.ctx.beginPath();
    for (const t of ts) lineTo(rc, a, t, "ray");
    stroke(rc, d, color, extra, d.style.dash, 1);
    rc.ctx.beginPath();
    rc.ctx.moveTo(b.x, a.y);
    rc.ctx.lineTo(b.x, b.y);
    guide(rc, d, color, extra, 0.5, "dashed");
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2)) return;
    const lv = levelsOf(d.options, FIB_FAN_LEVELS);
    const ts = fanTargets(a, b, lv);
    const fits = spaced(ts.map((t) => t.y), labelPx(rc) + 6);
    ts.forEach((t, i) => {
      if (fits[i]) label(rc, ratioText(lv[i]), t.x + (b.x >= a.x ? 6 : -6), t.y, colorOf(d, rc.colors), b.x >= a.x ? "left" : "right");
    });
  },
  hit: (d, [a, b], p, tol, view) => ok([a, b], 2) && fanTargets(a, b, levelsOf(d.options, FIB_FAN_LEVELS)).some((t) => nearLine(p, a, t, tol, view, "ray"))
};
var fibSpeedFan = {
  id: "fibSpeedFan",
  label: "Speed resistance fan",
  group: "fib",
  points: 2,
  bounds: "pane",
  hint: "Speed resistance fan: rays at thirds of the move in price and in time",
  icon: "M4 20L20 4M4 20l16-5.3M4 20l5.3-16M4 4h16v16",
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    rc.ctx.beginPath();
    for (const r of SPEED_FAN_LEVELS) {
      lineTo(rc, a, { x: b.x, y: a.y + r * (b.y - a.y) }, "ray");
      if (r < 1) lineTo(rc, a, { x: a.x + r * (b.x - a.x), y: b.y }, "ray");
    }
    stroke(rc, d, color, extra, d.style.dash, 1);
    rc.ctx.beginPath();
    rc.ctx.rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    guide(rc, d, color, extra, 0.45, "dashed");
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2)) return;
    const right = b.x >= a.x;
    const fits = spaced(SPEED_FAN_LEVELS.map((r) => a.y + r * (b.y - a.y)), labelPx(rc) + 6);
    SPEED_FAN_LEVELS.forEach((r, i) => {
      if (fits[i]) label(rc, r === 1 ? "1" : r < 0.5 ? "1/3" : "2/3", b.x + (right ? 6 : -6), a.y + r * (b.y - a.y), colorOf(d, rc.colors), right ? "left" : "right");
    });
  },
  hit(_d, [a, b], p, tol, view) {
    if (!ok([a, b], 2)) return false;
    for (const r of SPEED_FAN_LEVELS) {
      if (nearLine(p, a, { x: b.x, y: a.y + r * (b.y - a.y) }, tol, view, "ray")) return true;
      if (r < 1 && nearLine(p, a, { x: a.x + r * (b.x - a.x), y: b.y }, tol, view, "ray")) return true;
    }
    return false;
  }
};
var fibArcs = {
  id: "fibArcs",
  label: "Fibonacci arcs",
  group: "fib",
  points: 2,
  hint: "Fibonacci arcs: half circles around the first point at Fibonacci fractions of the move, facing it",
  icon: `${ring(5, 12)}M7 12h13.5M20.5 12a8 8 0 0 0-8-8M20.5 12a8 8 0 0 1-8 8M16 12a4 4 0 0 0-4-4M16 12a4 4 0 0 1-4 4`,
  defaults: { levels: FIB_ARC_LEVELS.slice() },
  readOptions: levelsReader(FIB_ARC_LEVELS),
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const t = Math.atan2(b.y - a.y, b.x - a.x);
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, a.y);
    rc.ctx.lineTo(b.x, b.y);
    guide(rc, d, color, extra, 0.6, "dashed");
    for (const r of levelsOf(d.options, FIB_ARC_LEVELS)) {
      rc.ctx.beginPath();
      rc.ctx.arc(a.x, a.y, r * len, t - Math.PI / 2, t + Math.PI / 2);
      stroke(rc, d, color, extra, d.style.dash, r === 1 ? d.style.width : 1);
    }
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2)) return;
    const lv = levelsOf(d.options, FIB_ARC_LEVELS);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let last = -Infinity;
    for (const r of lv) {
      if (r * len - last < labelPx(rc) * 2.2) continue;
      last = r * len;
      label(rc, ratioText(r), a.x + r * (b.x - a.x), a.y + r * (b.y - a.y), colorOf(d, rc.colors));
    }
  },
  hit(d, [a, b], p, tol) {
    if (!ok([a, b], 2)) return false;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const dist = Math.hypot(p.x - a.x, p.y - a.y);
    const facing = (p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y) >= -tol * len;
    return facing && (levelsOf(d.options, FIB_ARC_LEVELS).some((r) => Math.abs(dist - r * len) <= tol) || distToSegment(p, a, b) <= tol);
  },
  handles: (_d, [a, b]) => [a, b]
};
function timeZoneXs(a, b, maxX, minX = -Infinity) {
  const unit = b - a;
  if (Math.abs(unit) < 1e-9) return [];
  const out = [];
  for (const f of fibSequence(16)) {
    const x = a + f * unit;
    if (unit > 0 && x > maxX || unit < 0 && x < minX) break;
    out.push({ f, x });
  }
  return out;
}
var fibTimeZones = {
  id: "fibTimeZones",
  label: "Fibonacci time zones",
  group: "fib",
  points: 2,
  bounds: "pane",
  hint: "Fibonacci time zones: vertical lines at 0, 1, 2, 3, 5, 8 ... times the first span",
  icon: "M4 3.5v17M7 3.5v17M10 3.5v17M14 3.5v17M20 3.5v17",
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    const zs = timeZoneXs(a.x, b.x, rc.rect.x + rc.rect.width, rc.rect.x);
    rc.ctx.beginPath();
    for (const z of zs) {
      const x = crispX(rc, d, z.x, 1);
      rc.ctx.moveTo(x, rc.rect.y);
      rc.ctx.lineTo(x, rc.rect.y + rc.rect.height);
    }
    stroke(rc, d, color, extra, d.style.dash, 1);
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, a.y);
    rc.ctx.lineTo(b.x, b.y);
    guide(rc, d, color, extra, 0.6, "dashed");
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2)) return;
    let last = -Infinity;
    for (const z of timeZoneXs(a.x, b.x, rc.rect.x + rc.rect.width, rc.rect.x)) {
      const w = rc.measure(String(z.f), 500) + 16;
      if (Math.abs(z.x - last) < w) continue;
      last = z.x;
      label(rc, String(z.f), z.x + 3, rc.rect.y + rc.rect.height - labelPx(rc), colorOf(d, rc.colors), "left");
    }
  },
  hit: (_d, [a, b], p, tol, view) => ok([a, b], 2) && (timeZoneXs(a.x, b.x, view.rect.x + view.rect.width, view.rect.x).some((z) => Math.abs(p.x - z.x) <= tol) || distToSegment(p, a, b) <= tol),
  handles: (_d, [a, b]) => [a, b]
};
function gannRays(a, b) {
  return GANN_ANGLES.map((g) => ({
    label: g.label,
    ratio: g.ratio,
    to: g.ratio <= 1 ? { x: b.x, y: a.y + g.ratio * (b.y - a.y) } : { x: a.x + (b.x - a.x) / g.ratio, y: b.y }
  }));
}
var gannFan = {
  id: "gannFan",
  label: "Gann fan",
  group: "fib",
  points: 2,
  bounds: "pane",
  hint: "Gann fan: the first two points set the 1x1 angle; the others are its multiples",
  icon: `${ring(4, 20)}M5.4 18.6L20 4M5.9 19.4L20 14M4.6 18.1L10 4`,
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    rc.ctx.beginPath();
    for (const g of gannRays(a, b)) if (g.ratio !== 1) lineTo(rc, a, g.to, "ray");
    guide(rc, d, color, extra, 0.75, d.style.dash);
    rc.ctx.beginPath();
    lineTo(rc, a, b, "ray");
    stroke(rc, d, color, extra);
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2)) return;
    const room = Math.abs(b.x - a.x) > 120 && Math.abs(b.y - a.y) > 120;
    for (const g of gannRays(a, b)) {
      if (!room && g.ratio !== 1 && g.ratio !== 0.5 && g.ratio !== 2) continue;
      label(rc, g.label, g.to.x, g.to.y, colorOf(d, rc.colors));
    }
  },
  hit: (_d, [a, b], p, tol, view) => ok([a, b], 2) && gannRays(a, b).some((g) => nearLine(p, a, g.to, tol, view, "ray"))
};
var gannBox = {
  id: "gannBox",
  label: "Gann box",
  group: "fib",
  points: 2,
  hint: "Gann box: the box of two points divided at the Gann ratios, with its diagonals",
  icon: "M4 4h16v16H4zM4 20L20 4M4 4l16 16M12 4v16M4 12h16",
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    const [x0, x1] = x01(a, b);
    const y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
    rc.ctx.fillStyle = alpha(color, 0.05);
    rc.ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    rc.ctx.beginPath();
    for (const r of GANN_BOX_LEVELS) {
      if (r === 0 || r === 1) continue;
      const x = crispX(rc, d, x0 + r * (x1 - x0), 1), y = crispY(rc, d, y0 + r * (y1 - y0), 1);
      rc.ctx.moveTo(x, y0);
      rc.ctx.lineTo(x, y1);
      rc.ctx.moveTo(x0, y);
      rc.ctx.lineTo(x1, y);
    }
    guide(rc, d, color, extra, 0.45);
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, a.y);
    rc.ctx.lineTo(b.x, b.y);
    rc.ctx.moveTo(a.x, b.y);
    rc.ctx.lineTo(b.x, a.y);
    guide(rc, d, color, extra, 0.8);
    rc.ctx.beginPath();
    rc.ctx.rect(crispX(rc, d, x0), crispY(rc, d, y0), crispX(rc, d, x1) - crispX(rc, d, x0), crispY(rc, d, y1) - crispY(rc, d, y0));
    stroke(rc, d, color, extra);
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2) || Math.abs(b.y - a.y) < 7 * (labelPx(rc) + 6)) return;
    const [x0] = x01(a, b);
    const y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
    for (const r of GANN_BOX_LEVELS) label(rc, ratioText(r), x0 - 4, y1 - r * (y1 - y0), colorOf(d, rc.colors), "right");
  },
  hit: (_d, [a, b], p, tol) => ok([a, b], 2) && inBox(p, a, b, tol)
};

// src/drawings/tools/shapes.ts
function hitEllipse(a, b, p, tol) {
  const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
  const rx = Math.abs(b.x - a.x) / 2 + tol, ry = Math.abs(b.y - a.y) / 2 + tol;
  if (rx <= 0 || ry <= 0) return false;
  return ((p.x - cx) / rx) ** 2 + ((p.y - cy) / ry) ** 2 <= 1;
}
var ellipse = {
  id: "ellipse",
  label: "Ellipse",
  group: "shapes",
  points: 2,
  hint: "Ellipse: two opposite corners of its box",
  icon: "M20.5 12c0 3.6-3.8 6.5-8.5 6.5S3.5 15.6 3.5 12 7.3 5.5 12 5.5s8.5 2.9 8.5 6.5z",
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    rc.ctx.beginPath();
    rc.ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 0, Math.PI * 2);
    rc.ctx.fillStyle = alpha(color, 0.1);
    rc.ctx.fill();
    stroke(rc, d, color, extra);
  },
  hit: (_d, [a, b], p, tol) => ok([a, b], 2) && hitEllipse(a, b, p, tol)
};
var triangle = {
  id: "triangle",
  label: "Triangle",
  group: "shapes",
  points: 3,
  hint: "Triangle: three corners",
  icon: "M12 4.5l8.5 15h-17z",
  render(rc, d, [a, b, c], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    const pts = c && ok([c], 1) ? [a, b, c] : [a, b];
    if (pts.length === 3) fillPoly(rc, pts, color, 0.1);
    rc.ctx.beginPath();
    path(rc.ctx, pts, pts.length === 3);
    stroke(rc, d, color, extra);
  },
  hit: (_d, [a, b, c], p, tol) => ok([a, b, c], 3) && (inPolygon(p, [a, b, c]) || distToPolygon(p, [a, b, c]) <= tol)
};
var rotatedRectangle = {
  id: "rotatedRectangle",
  label: "Rotated rectangle",
  group: "shapes",
  points: 3,
  hint: "Rotated rectangle: two points for one side, a third for the height",
  icon: "M3.5 14.5L13 5l7.5 7.5-9.5 9.5z",
  render(rc, d, [a, b, c], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    const k = c && ok([c], 1) ? rotatedRectCorners(a, b, c) : null;
    if (k) fillPoly(rc, k, color, 0.1);
    rc.ctx.beginPath();
    if (k) path(rc.ctx, k, true);
    else {
      rc.ctx.moveTo(a.x, a.y);
      rc.ctx.lineTo(b.x, b.y);
    }
    stroke(rc, d, color, extra);
  },
  hit(_d, [a, b, c], p, tol) {
    if (!ok([a, b, c], 3)) return false;
    const k = rotatedRectCorners(a, b, c);
    return !!k && (inPolygon(p, k) || distToPolygon(p, k) <= tol);
  },
  // The third handle sits in the middle of the far side (where the height is read).
  handles(_d, [a, b, c]) {
    if (!c) return [a, b].filter(Boolean);
    const k = rotatedRectCorners(a, b, c);
    return k ? [a, b, { x: (k[2].x + k[3].x) / 2, y: (k[2].y + k[3].y) / 2 }] : [a, b, c];
  }
};
var polyline = {
  id: "polyline",
  label: "Path",
  group: "shapes",
  points: 50,
  minPoints: 2,
  maxPoints: 50,
  open: true,
  hint: "Path: click each point; double click or press Enter to finish",
  icon: `${ring(4, 18)}${ring(20, 6)}M5.6 16.8L10 10l4 5 4.6-7.4`,
  render(rc, d, pts, extra) {
    if (pts.length < 2) return;
    rc.ctx.beginPath();
    path(rc.ctx, pts);
    stroke(rc, d, colorOf(d, rc.colors), extra);
  },
  hit: (_d, pts, p, tol) => pts.length >= 2 && hitPath(pts, p, tol)
};
function arcSamples(pts) {
  const [a, b, c] = pts;
  return c && ok([c], 1) ? arcThrough(a, c, b) : [a, b];
}
var arc = {
  id: "arc",
  label: "Arc",
  group: "shapes",
  points: 3,
  hint: "Arc: start, end, then a point it passes through",
  icon: `${ring(4, 18)}${ring(20, 18)}M4.6 16.1a8 8 0 0 1 14.8 0`,
  render(rc, d, pts, extra) {
    if (!ok(pts, 2)) return;
    rc.ctx.beginPath();
    path(rc.ctx, arcSamples(pts));
    stroke(rc, d, colorOf(d, rc.colors), extra);
  },
  hit: (_d, pts, p, tol) => ok(pts, 3) && distToPolyline(p, arcSamples(pts)) <= tol
};
function curveSamples(pts) {
  const [a, b, c] = pts;
  return c && ok([c], 1) ? sampleBezier(a, b, c) : [a, b];
}
var curve = {
  id: "curve",
  label: "Curve",
  group: "shapes",
  points: 3,
  hint: "Curve: start, end, then the point it bends towards",
  icon: `${ring(4, 18)}${ring(20, 18)}M5.5 16.5C8 8 16 8 18.5 16.5`,
  render(rc, d, pts, extra) {
    if (!ok(pts, 2)) return;
    const color = colorOf(d, rc.colors);
    rc.ctx.beginPath();
    path(rc.ctx, curveSamples(pts));
    stroke(rc, d, color, extra);
  },
  hit: (_d, pts, p, tol) => ok(pts, 3) && distToPolyline(p, curveSamples(pts)) <= tol
};

// src/drawings/tools/ranges.ts
function priceText(rc, d) {
  const p0 = d.points[0].price, p1 = d.points[1].price;
  const change = p1 - p0;
  const dir = change > 0 ? 1 : change < 0 ? -1 : 0;
  const body = rc.fmt(Math.abs(change)).replace(MINUS_SIGN, "");
  return { text: `${arrowFor(dir)}${sign(change, body)} (${formatPercent(p0 !== 0 ? change / Math.abs(p0) * 100 : 0, 2)})`, dir };
}
function dateText(d, a, b) {
  const st = measureStats({ logical: a.l, price: 0, time: d.points[0].time }, { logical: b.l, price: 0, time: d.points[1].time });
  return `${st.bars} bars, ${formatSpan(st.seconds)}`;
}
var priceRange = {
  id: "priceRange",
  label: "Price range",
  group: "measure",
  points: 2,
  hint: "Price range: the change and percent between two prices",
  icon: "M4 4.5h16M4 19.5h16M12 7.5v9M9 10l3-3 3 3M9 14l3 3 3-3",
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const dir = Math.sign(d.points[1].price - d.points[0].price);
    const mark = dirMark(rc, dir);
    const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x);
    rc.ctx.fillStyle = alpha(mark, 0.08);
    rc.ctx.fillRect(x0, Math.min(a.y, b.y), x1 - x0, Math.abs(b.y - a.y));
    rc.ctx.beginPath();
    for (const y of [crispY(rc, d, a.y), crispY(rc, d, b.y)]) {
      rc.ctx.moveTo(x0, y);
      rc.ctx.lineTo(x1, y);
    }
    stroke(rc, d, mark, extra);
    const xm = crispX(rc, d, (a.x + b.x) / 2);
    rc.ctx.beginPath();
    rc.ctx.moveTo(xm, a.y);
    rc.ctx.lineTo(xm, b.y);
    stroke(rc, d, mark, extra);
    if (Math.abs(b.y - a.y) > 12) head(rc, { x: xm, y: a.y }, { x: xm, y: b.y }, 8 + 2 * d.style.width, mark);
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2)) return;
    const { text: text2, dir } = priceText(rc, d);
    const fs = labelPx(rc);
    label(rc, text2, (a.x + b.x) / 2, b.y + (b.y <= a.y ? -fs - 6 : fs + 6), dirText(rc, dir));
  },
  hit: (_d, [a, b], p, tol) => ok([a, b], 2) && inBox(p, a, b, tol)
};
var dateRange = {
  id: "dateRange",
  label: "Date range",
  group: "measure",
  points: 2,
  hint: "Date range: bars and time between two dates",
  icon: "M4.5 4v16M19.5 4v16M7.5 12h9M10 9l-3 3 3 3M14 9l3 3-3 3",
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    const y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
    rc.ctx.fillStyle = alpha(color, 0.08);
    rc.ctx.fillRect(Math.min(a.x, b.x), y0, Math.abs(b.x - a.x), y1 - y0);
    rc.ctx.beginPath();
    for (const x of [crispX(rc, d, a.x), crispX(rc, d, b.x)]) {
      rc.ctx.moveTo(x, y0);
      rc.ctx.lineTo(x, y1);
    }
    const ym = crispY(rc, d, (a.y + b.y) / 2);
    rc.ctx.moveTo(a.x, ym);
    rc.ctx.lineTo(b.x, ym);
    stroke(rc, d, color, extra);
    if (Math.abs(b.x - a.x) > 12) head(rc, { x: a.x, y: ym }, { x: b.x, y: ym }, 8 + 2 * d.style.width, color);
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2)) return;
    label(rc, dateText(d, a, b), (a.x + b.x) / 2, Math.max(a.y, b.y) + labelPx(rc) + 6, rc.colors.text);
  },
  hit: (_d, [a, b], p, tol) => ok([a, b], 2) && inBox(p, a, b, tol)
};
var datePriceRange = {
  id: "datePriceRange",
  label: "Date and price range",
  group: "measure",
  points: 2,
  hint: "Date and price range: change, percent, bars and time across a box",
  icon: "M4 4h16v16H4zM8 16l8-8M16 8h-4M16 8v4",
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const dir = Math.sign(d.points[1].price - d.points[0].price);
    const mark = dirMark(rc, dir);
    const x0 = crispX(rc, d, Math.min(a.x, b.x)), x1 = crispX(rc, d, Math.max(a.x, b.x));
    const y0 = crispY(rc, d, Math.min(a.y, b.y)), y1 = crispY(rc, d, Math.max(a.y, b.y));
    rc.ctx.fillStyle = alpha(mark, 0.08);
    rc.ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    rc.ctx.beginPath();
    rc.ctx.rect(x0, y0, x1 - x0, y1 - y0);
    guide(rc, d, mark, extra, 0.5);
    const xm = crispX(rc, d, (a.x + b.x) / 2), ym = crispY(rc, d, (a.y + b.y) / 2);
    rc.ctx.beginPath();
    rc.ctx.moveTo(xm, a.y);
    rc.ctx.lineTo(xm, b.y);
    rc.ctx.moveTo(a.x, ym);
    rc.ctx.lineTo(b.x, ym);
    stroke(rc, d, mark, extra);
    if (Math.abs(b.y - a.y) > 12) head(rc, { x: xm, y: a.y }, { x: xm, y: b.y }, 8 + 2 * d.style.width, mark);
    if (Math.abs(b.x - a.x) > 12) head(rc, { x: a.x, y: ym }, { x: b.x, y: ym }, 8 + 2 * d.style.width, mark);
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2)) return;
    const { text: text2, dir } = priceText(rc, d);
    const fs = labelPx(rc);
    const y = b.y <= a.y ? Math.min(a.y, b.y) - fs - 6 : Math.max(a.y, b.y) + fs + 6;
    label(rc, `${text2}  ${dateText(d, a, b)}`, (a.x + b.x) / 2, y, dirText(rc, dir));
  },
  hit: (_d, [a, b], p, tol) => ok([a, b], 2) && inBox(p, a, b, tol)
};
var vwapCache = /* @__PURE__ */ new Map();
function anchoredVwap(bars, time) {
  const from = bars.indexAtOrAfter(time);
  if (from >= bars.count) return null;
  const key = `${bars.version}:${from}`;
  const hit = vwapCache.get(key);
  if (hit) return hit;
  const n = bars.count - from;
  let weighted = false;
  for (let i = from; i < bars.count; i++) {
    const v = bars.row(i).volume;
    if (v !== null && v > 0) {
      weighted = true;
      break;
    }
  }
  const vwap = new Float64Array(n), sd = new Float64Array(n);
  let sv = 0, spv = 0, sppv = 0;
  for (let k = 0; k < n; k++) {
    const r = bars.row(from + k);
    const tp = (r.high + r.low + r.close) / 3;
    const v = weighted ? r.volume !== null && r.volume > 0 ? r.volume : 0 : 1;
    if (Number.isFinite(tp) && v > 0) {
      sv += v;
      spv += tp * v;
      sppv += tp * tp * v;
    }
    const m = sv > 0 ? spv / sv : Number.NaN;
    vwap[k] = m;
    sd[k] = sv > 0 ? Math.sqrt(Math.max(0, sppv / sv - m * m)) : Number.NaN;
  }
  const out = { from, vwap, sd, weighted };
  if (vwapCache.size > 32) vwapCache.clear();
  vwapCache.set(key, out);
  return out;
}
function vwapLines(d, view) {
  if (!view.bars) return null;
  const s = anchoredVwap(view.bars, d.points[0].time);
  if (!s) return null;
  const bands = readNumbers(d.options?.bands, 0.1, 5, 3) ?? [];
  const bars = view.bars;
  const leftL = Math.floor(lookupLogical(view, view.rect.x)) - 1;
  const mid = [];
  const bandPts = bands.flatMap(() => [[], []]);
  let lo = s.from, hi = bars.count;
  while (lo < hi) {
    const m = lo + hi >> 1;
    if (view.logical(bars.times[m]) < leftL) lo = m + 1;
    else hi = m;
  }
  for (let k = lo - s.from; k < s.vwap.length; k++) {
    const t = bars.times[s.from + k];
    const l = view.logical(t);
    const x = view.x(l);
    if (x > view.rect.x + view.rect.width + 20) break;
    const m = s.vwap[k];
    if (!Number.isFinite(m)) continue;
    mid.push({ x, y: view.y(m) });
    bands.forEach((b, j) => {
      bandPts[2 * j].push({ x, y: view.y(m + b * s.sd[k]) });
      bandPts[2 * j + 1].push({ x, y: view.y(m - b * s.sd[k]) });
    });
  }
  return { mid, bands: bandPts, last: s.vwap[s.vwap.length - 1], weighted: s.weighted };
}
function lookupLogical(view, x) {
  const x0 = view.x(0), x1 = view.x(1);
  return x1 !== x0 ? (x - x0) / (x1 - x0) : 0;
}
var anchoredVwapTool = {
  id: "anchoredVwap",
  label: "Anchored VWAP",
  group: "measure",
  points: 1,
  usesBars: true,
  bounds: "pane",
  hint: "Anchored VWAP: the volume-weighted average price from the bar you click",
  icon: `${ring(4, 18)}M5.6 16.6C9 12 12 13 14 10s4-4 6.5-4.5M8 20.5c3-3 6-2.5 8-5s3-3.5 4.5-4`,
  defaults: { bands: [] },
  readOptions(raw) {
    return { bands: readNumbers(raw?.bands, 0.1, 5, 3) ?? [] };
  },
  moveHandle: (_pts, _i, a) => [a],
  render(rc, d, _pts, extra) {
    const g = vwapLines(d, rc);
    if (!g || g.mid.length < 1) return;
    const color = colorOf(d, rc.colors);
    if (g.bands.length) {
      rc.ctx.beginPath();
      for (const b of g.bands) {
        if (b.length < 2) continue;
        rc.ctx.moveTo(b[0].x, b[0].y);
        for (let i = 1; i < b.length; i++) rc.ctx.lineTo(b[i].x, b[i].y);
      }
      guide(rc, d, color, extra, 0.7, "dashed");
    }
    rc.ctx.beginPath();
    rc.ctx.moveTo(g.mid[0].x, g.mid[0].y);
    for (let i = 1; i < g.mid.length; i++) rc.ctx.lineTo(g.mid[i].x, g.mid[i].y);
    stroke(rc, d, color, extra);
  },
  labels(rc, d) {
    const g = vwapLines(d, rc);
    if (!g || !g.mid.length) return;
    const end = g.mid[g.mid.length - 1];
    label(rc, `${g.weighted ? "AVWAP" : "AVWAP, no volume: time-weighted"} ${rc.fmt(g.last)}`, end.x - 4, end.y - labelPx(rc) - 2, colorOf(d, rc.colors), "right");
  },
  hit(d, _pts, p, tol, view) {
    const g = vwapLines(d, view);
    return !!g && g.mid.length > 1 && distToPolyline(p, g.mid) <= tol;
  },
  handles(d, pts, view) {
    const g = vwapLines(d, view);
    const a = pts[0];
    if (!a || !g) return a ? [a] : [];
    const first = g.mid.find((q) => Math.abs(q.x - a.x) < 1);
    return [first ?? a];
  }
};
function volumeProfile(bars, t0, t1, bins = 24) {
  const lo = Math.min(t0, t1), hi = Math.max(t0, t1);
  const from = bars.indexAtOrAfter(lo);
  let low = Infinity, high = -Infinity, weighted = false, to = from;
  for (let i = from; i < bars.count && bars.times[i] <= hi; i++, to = i) {
    const r = bars.row(i);
    if (r.low < low) low = r.low;
    if (r.high > high) high = r.high;
    if (r.volume !== null && r.volume > 0) weighted = true;
  }
  if (to <= from || !Number.isFinite(low) || !(high > low)) return null;
  const volume = new Float64Array(bins);
  const step = (high - low) / bins;
  for (let i = from; i < to; i++) {
    const r = bars.row(i);
    const v = weighted ? r.volume !== null && r.volume > 0 ? r.volume : 0 : 1;
    if (!(v > 0)) continue;
    const b0 = Math.max(0, Math.min(bins - 1, Math.floor((r.low - low) / step)));
    const b1 = Math.max(0, Math.min(bins - 1, Math.floor((r.high - low) / step)));
    for (let b = b0; b <= b1; b++) volume[b] += v / (b1 - b0 + 1);
  }
  let poc = 0, total = 0;
  for (let b = 0; b < bins; b++) {
    total += volume[b];
    if (volume[b] > volume[poc]) poc = b;
  }
  let vaLow = poc, vaHigh = poc, acc = volume[poc];
  while (acc < total * 0.7 && (vaLow > 0 || vaHigh < bins - 1)) {
    const down = vaLow > 0 ? volume[vaLow - 1] : -1;
    const up = vaHigh < bins - 1 ? volume[vaHigh + 1] : -1;
    if (up >= down) {
      vaHigh++;
      acc += volume[vaHigh];
    } else {
      vaLow--;
      acc += volume[vaLow];
    }
  }
  return { bins, low, high, volume, poc, vaLow, vaHigh, weighted };
}
var vpCache = /* @__PURE__ */ new Map();
function profileOf(d, bars) {
  const key = `${bars.version}:${d.points[0].time}:${d.points[1]?.time}`;
  if (vpCache.has(key)) return vpCache.get(key) ?? null;
  const p = d.points[1] ? volumeProfile(bars, d.points[0].time, d.points[1].time) : null;
  if (vpCache.size > 32) vpCache.clear();
  vpCache.set(key, p);
  return p;
}
var volumeProfileTool = {
  id: "volumeProfile",
  label: "Fixed range volume profile",
  group: "measure",
  points: 2,
  usesBars: true,
  hint: "Volume profile: volume by price between two times, with the point of control and the 70% value area",
  icon: "M4 4v16M4 6.5h6M4 9.5h10M4 12.5h15M4 15.5h9M4 18.5h5",
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x);
    const pr = rc.bars ? profileOf(d, rc.bars) : null;
    if (!pr) {
      rc.ctx.beginPath();
      rc.ctx.rect(x0, Math.min(a.y, b.y), x1 - x0, Math.abs(b.y - a.y));
      guide(rc, d, color, extra, 0.6, "dashed");
      return;
    }
    const step = (pr.high - pr.low) / pr.bins;
    let max = 0;
    for (let i = 0; i < pr.bins; i++) max = Math.max(max, pr.volume[i]);
    const width = (x1 - x0) * 0.7;
    const yTop = rc.y(pr.high), yBot = rc.y(pr.low);
    rc.ctx.beginPath();
    rc.ctx.rect(crispX(rc, d, x0, 1), Math.min(yTop, yBot), crispX(rc, d, x1, 1) - crispX(rc, d, x0, 1), Math.abs(yBot - yTop));
    guide(rc, d, color, extra, 0.35);
    for (let i = 0; i < pr.bins; i++) {
      const ya = rc.y(pr.low + i * step), yb = rc.y(pr.low + (i + 1) * step);
      const h = Math.abs(ya - yb);
      const w = max > 0 ? pr.volume[i] / max * width : 0;
      rc.ctx.fillStyle = alpha(color, i >= pr.vaLow && i <= pr.vaHigh ? 0.32 : 0.14);
      rc.ctx.fillRect(x0, Math.min(ya, yb) + (h > 3 ? 0.5 : 0), w, Math.max(1, h - (h > 3 ? 1 : 0)));
    }
    const yPoc = crispY(rc, d, rc.y(pr.low + (pr.poc + 0.5) * step));
    rc.ctx.beginPath();
    rc.ctx.moveTo(x0, yPoc);
    rc.ctx.lineTo(x1, yPoc);
    stroke(rc, d, color, extra);
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2) || !rc.bars) return;
    const pr = profileOf(d, rc.bars);
    if (!pr) return;
    const step = (pr.high - pr.low) / pr.bins;
    const price = pr.low + (pr.poc + 0.5) * step;
    label(rc, `${pr.weighted ? "POC" : "POC, no volume: bar count"} ${rc.fmt(price)}`, Math.max(a.x, b.x) - 4, rc.y(price) - labelPx(rc) / 2 - 6, colorOf(d, rc.colors), "right");
  },
  hit(d, [a, b], p, tol, view) {
    if (!ok([a, b], 2)) return false;
    const pr = view.bars ? profileOf(d, view.bars) : null;
    if (!pr) return inBox(p, a, b, tol);
    return inBox(p, { x: a.x, y: view.y(pr.high) }, { x: b.x, y: view.y(pr.low) }, tol);
  },
  handles(d, [a, b], view) {
    const pr = view.bars && a && b ? profileOf(d, view.bars) : null;
    if (!pr) return [a, b].filter(Boolean);
    const y = view.y((pr.low + pr.high) / 2);
    return [{ x: a.x, y }, { x: b.x, y }];
  }
};

// src/drawings/tools/annotations.ts
var PAD_X = 8;
function textBox(view, text2, x, y) {
  const w = view.measure(text2, 500) + 2 * PAD_X;
  const h = Math.max(12, view.fontSize) + 12;
  return { x, y: y - h / 2, w, h };
}
function boxText(rc, d, text2, b, extra) {
  const color = colorOf(d, rc.colors);
  rc.ctx.beginPath();
  roundRect(rc.ctx, b.x, b.y, b.w, b.h, 6);
  rc.ctx.fillStyle = alpha(rc.colors.background, 0.96);
  rc.ctx.fill();
  rc.ctx.fillStyle = alpha(color, 0.1);
  rc.ctx.fill();
  stroke(rc, d, color, extra, "solid", 1);
  rc.text(text2, b.x + b.w / 2, b.y + b.h / 2, rc.colors.text, 500, "center");
}
var shown = (d, placeholder) => d.text && d.text.trim() ? d.text : placeholder;
var anchoredText = {
  id: "anchoredText",
  label: "Pinned text",
  group: "annotate",
  points: 1,
  text: "Note",
  hint: "Pinned text: a note in a box, pinned to a bar and a price",
  icon: `${ring(5, 18)}M6.5 16.5L9 14M9 5h11.5v9H9zM12 8.5h5.5M12 11h3.5`,
  render(rc, d, [a], extra) {
    if (!ok([a], 1)) return;
    const b = textBox(rc, shown(d, "Note"), a.x + 10, a.y - 16);
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, a.y);
    rc.ctx.lineTo(b.x + 6, b.y + b.h);
    stroke(rc, d, colorOf(d, rc.colors), extra, "solid", 1);
    boxText(rc, d, shown(d, "Note"), b, extra);
    dot(rc, a, 3, colorOf(d, rc.colors));
  },
  hit(d, [a], p, tol, view) {
    if (!ok([a], 1)) return false;
    const b = textBox(view, shown(d, "Note"), a.x + 10, a.y - 16);
    return inBox(p, { x: b.x, y: b.y }, { x: b.x + b.w, y: b.y + b.h }, tol) || Math.hypot(p.x - a.x, p.y - a.y) <= tol;
  }
};
var callout = {
  id: "callout",
  label: "Callout",
  group: "annotate",
  points: 2,
  text: "Callout",
  hint: "Callout: the point it refers to, then where the text goes",
  icon: `${ring(5, 19)}M6.4 17.6L10 14M8 4.5h12.5v9.5H8z`,
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const t = shown(d, "Callout");
    const box = textBox(rc, t, b.x, b.y);
    box.x -= box.w / 2;
    const cx = Math.max(box.x, Math.min(box.x + box.w, a.x)), cy = Math.max(box.y, Math.min(box.y + box.h, a.y));
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, a.y);
    rc.ctx.lineTo(cx, cy);
    stroke(rc, d, colorOf(d, rc.colors), extra);
    boxText(rc, d, t, box, extra);
    dot(rc, a, 3, colorOf(d, rc.colors));
  },
  hit(d, [a, b], p, tol, view) {
    if (!ok([a, b], 2)) return false;
    const box = textBox(view, shown(d, "Callout"), b.x, b.y);
    box.x -= box.w / 2;
    return inBox(p, { x: box.x, y: box.y }, { x: box.x + box.w, y: box.y + box.h }, tol) || distToSegment(p, a, b) <= tol;
  },
  handles: (_d, [a, b]) => [a, b]
};
function tagBox(view, text2, a) {
  const w = view.measure(text2, 600) + 14;
  const h = Math.max(12, view.fontSize) + 10;
  return { x: a.x - w / 2, y: a.y - h - 7, w, h };
}
var priceLabel = {
  id: "priceLabel",
  label: "Price label",
  group: "annotate",
  points: 1,
  hint: "Price label: a tag with the price of the point",
  icon: "M5 4.5h14v10h-4.5L12 18l-2.5-3.5H5zM9 9.5h6",
  render(rc, d, [a]) {
    if (!ok([a], 1)) return;
    const t = rc.fmt(d.points[0].price);
    const b = tagBox(rc, t, a);
    const color = colorOf(d, rc.colors);
    rc.ctx.beginPath();
    roundRect(rc.ctx, b.x, b.y, b.w, b.h, 5);
    rc.ctx.moveTo(a.x - 5, b.y + b.h);
    rc.ctx.lineTo(a.x, a.y - 1);
    rc.ctx.lineTo(a.x + 5, b.y + b.h);
    rc.ctx.fillStyle = color;
    rc.ctx.fill();
    rc.text(t, a.x, b.y + b.h / 2, rc.colors.background, 600, "center");
  },
  hit(d, [a], p, tol, view) {
    if (!ok([a], 1)) return false;
    const b = tagBox(view, String(d.points[0].price), a);
    return inBox(p, { x: b.x, y: b.y }, { x: b.x + b.w, y: a.y }, tol);
  },
  handles: (_d, [a]) => a ? [a] : []
};
var priceNote = {
  id: "priceNote",
  label: "Price note",
  group: "annotate",
  points: 2,
  hint: "Price note: a line from a point to a label with its price",
  icon: `${ring(5, 18)}M6.5 16.5L11 12M11 7.5h9.5V12H11z`,
  render(rc, d, [a, b], extra) {
    if (!ok([a, b], 2)) return;
    const color = colorOf(d, rc.colors);
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, a.y);
    rc.ctx.lineTo(b.x, b.y);
    stroke(rc, d, color, extra);
    dot(rc, a, 3, color);
  },
  labels(rc, d, [a, b]) {
    if (!ok([a, b], 2)) return;
    label(rc, rc.fmt(d.points[0].price), b.x + (b.x >= a.x ? 4 : -4), b.y, colorOf(d, rc.colors), b.x >= a.x ? "left" : "right", { border: alpha(colorOf(d, rc.colors), 0.6) });
  },
  hit: (_d, [a, b], p, tol) => ok([a, b], 2) && distToSegment(p, a, b) <= tol
};
function markerPath(rc, a, up, s = 1) {
  const k = up ? 1 : -1;
  const tip = { x: a.x, y: a.y + k * 4 };
  const { ctx } = rc;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(tip.x + 8 * s, tip.y + k * 9 * s);
  ctx.lineTo(tip.x + 3.5 * s, tip.y + k * 9 * s);
  ctx.lineTo(tip.x + 3.5 * s, tip.y + k * 20 * s);
  ctx.lineTo(tip.x - 3.5 * s, tip.y + k * 20 * s);
  ctx.lineTo(tip.x - 3.5 * s, tip.y + k * 9 * s);
  ctx.lineTo(tip.x - 8 * s, tip.y + k * 9 * s);
  ctx.closePath();
}
function marker(up) {
  return {
    id: up ? "arrowUp" : "arrowDown",
    label: up ? "Arrow mark up" : "Arrow mark down",
    group: "annotate",
    points: 1,
    hint: up ? "Arrow mark up: a buy or rise marker under the point" : "Arrow mark down: a sell or fall marker over the point",
    icon: up ? "M12 4l6.5 7H14v8.5h-4V11H5.5z" : "M12 20l6.5-7H14V4.5h-4V13H5.5z",
    render(rc, d, [a], extra) {
      if (!ok([a], 1)) return;
      const color = d.style.color ?? (up ? rc.colors.up : rc.colors.down);
      markerPath(rc, a, up, 1 + extra * 0.08);
      rc.ctx.fillStyle = color;
      rc.ctx.fill();
      if (d.text) label(rc, d.text, a.x, a.y + (up ? 1 : -1) * (24 + labelPx(rc) / 2 + 4), up ? rc.colors.upText : rc.colors.downText);
    },
    hit: (_d, [a], p, tol) => ok([a], 1) && inBox(p, { x: a.x - 8, y: a.y }, { x: a.x + 8, y: a.y + (up ? 24 : -24) }, tol),
    handles: (_d, [a]) => a ? [a] : []
  };
}
var arrowUp = marker(true);
var arrowDown = marker(false);
var flag = {
  id: "flag",
  label: "Flag",
  group: "annotate",
  points: 1,
  hint: "Flag: marks a bar",
  icon: "M6 20.5V4M6 4.5h11l-2.5 4 2.5 4H6",
  render(rc, d, [a], extra) {
    if (!ok([a], 1)) return;
    const color = colorOf(d, rc.colors);
    const top = a.y - 26;
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, a.y);
    rc.ctx.lineTo(a.x, top);
    stroke(rc, d, color, extra, "solid", 2);
    rc.ctx.beginPath();
    rc.ctx.moveTo(a.x, top);
    rc.ctx.lineTo(a.x + 16, top);
    rc.ctx.lineTo(a.x + 12, top + 5.5);
    rc.ctx.lineTo(a.x + 16, top + 11);
    rc.ctx.lineTo(a.x, top + 11);
    rc.ctx.closePath();
    rc.ctx.fillStyle = color;
    rc.ctx.fill();
    if (d.text) {
      font(rc);
      rc.ctx.textAlign = "left";
      rc.ctx.fillStyle = rc.colors.text;
      rc.ctx.fillText(d.text, a.x + 20, top + 5.5);
    }
  },
  hit: (_d, [a], p, tol) => ok([a], 1) && inBox(p, { x: a.x - 2, y: a.y - 26 }, { x: a.x + 16, y: a.y }, tol),
  handles: (_d, [a]) => a ? [a] : []
};
var highlighter = {
  id: "highlighter",
  label: "Highlighter",
  group: "annotate",
  points: 0,
  minPoints: 2,
  maxPoints: 0,
  hint: "Highlighter: press and drag to mark an area",
  icon: "M14.5 4.5l5 5-8 8H6.5v-5zM4 20.5h16",
  style: { color: "#F5B700" },
  render(rc, d, pts, extra) {
    if (pts.length < 2) return;
    const { ctx } = rc;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.lineWidth = 6 * d.style.width + extra;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = alpha(colorOf(d, rc.colors), 0.32);
    ctx.stroke();
  },
  hit: (d, pts, p, tol) => pts.length >= 2 && hitPath(pts, p, tol + 3 * d.style.width),
  handles: () => []
};

// src/drawings/tools/all.ts
var ALL_TOOLS = [
  trend,
  ray,
  extended,
  infoLine,
  trendAngle,
  horizontalLine,
  horizontalRay,
  horizontalSegment,
  vertical,
  crossLine,
  channel,
  regression,
  flatChannel,
  disjointChannel,
  pitchfork,
  schiffPitchfork,
  modifiedSchiffPitchfork,
  insidePitchfork,
  fib,
  fibExtension,
  fibChannel,
  fibFan,
  fibSpeedFan,
  fibArcs,
  fibTimeZones,
  gannFan,
  gannBox,
  rectangle,
  rotatedRectangle,
  ellipse,
  triangle,
  polyline,
  arc,
  curve,
  measure,
  priceRange,
  dateRange,
  datePriceRange,
  anchoredVwapTool,
  volumeProfileTool,
  long,
  short,
  text,
  anchoredText,
  callout,
  priceLabel,
  priceNote,
  arrowUp,
  arrowDown,
  flag,
  arrow,
  brush,
  highlighter
];

// src/drawings/tools.ts
var TOOLS = ALL_TOOLS;
var byId = new Map(ALL_TOOLS.map((t) => [t.id, t]));
var TOOL_GROUPS = groupsFor(ALL_TOOLS);
var TOOL_KEYS = keysFor(ALL_TOOLS);
export {
  ALL_TOOLS,
  BASIC_TOOLS,
  FORMAT,
  GROUP_ORDER,
  ICONS,
  LIMITS,
  TOOLS,
  TOOL_GROUPS,
  TOOL_KEYS,
  VERSION,
  createDrawingTools,
  drawingsFromJSON,
  drawingsToJSON,
  geometry_exports as geometry,
  groupsFor,
  migrate,
  normalizeSpec
};
