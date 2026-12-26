/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */

// src/plugins/zones.ts
function drawZone(s, z) {
  const x0 = s.timeToX(z.from), a = s.priceToY(z.top), b = s.priceToY(z.bottom);
  if (x0 === null || a === null || b === null) return;
  const { ctx, pane } = s;
  const edge = pane.x + pane.width;
  const x1 = z.to == null ? edge : s.timeToX(z.to) ?? edge;
  const left = Math.max(pane.x - 2, Math.min(x0, x1)), right = Math.min(edge + 2, Math.max(x0, x1));
  const top = Math.min(a, b), height = Math.max(1, Math.abs(b - a));
  if (right <= pane.x || left >= edge || top > pane.y + pane.height || top + height < pane.y) return;
  ctx.save();
  ctx.fillStyle = z.color;
  ctx.strokeStyle = z.color;
  ctx.globalAlpha = z.faded ? 0.06 : 0.16;
  ctx.fillRect(left, top, right - left, height);
  ctx.globalAlpha = z.faded ? 0.35 : 0.7;
  ctx.lineWidth = 1;
  if (z.faded) ctx.setLineDash([3, 3]);
  ctx.strokeRect(left + 0.5, Math.round(top) + 0.5, Math.max(0, right - left - 1), Math.max(0, Math.round(height) - 1));
  ctx.restore();
  if (!z.text) return;
  const wide = s.measureText(z.text, 600);
  if (height < s.fontSize + 2 || right - left < wide + 12) return;
  s.text(z.text, right - 6, top + height / 2, z.faded ? s.colors.mutedText : s.colors.text, 600, "right");
}
function zonesPrimitive(read) {
  return { zOrder: "bottom", draw(s) {
    for (const z of read()) drawZone(s, z);
  } };
}
function createZones(series, zones = []) {
  let list = [...zones];
  let host = null;
  let attached = true;
  const primitive = { ...zonesPrimitive(() => list), attached(h) {
    host = h;
  }, detached() {
    host = null;
  } };
  series.attachPrimitive(primitive);
  return {
    setZones(next) {
      list = [...next];
      host?.requestUpdate();
    },
    zones: () => list,
    remove() {
      if (attached) {
        attached = false;
        series.detachPrimitive(primitive);
      }
    }
  };
}

export {
  zonesPrimitive,
  createZones
};
