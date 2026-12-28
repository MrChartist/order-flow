/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */

// src/render/dom.ts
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

export {
  css,
  cssReset
};
