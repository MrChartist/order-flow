# Chartist Lite (Lite Charts)

The built files of [MrChartist/Lite_Charts](https://github.com/MrChartist/Lite_Charts), under the Apache License 2.0 (`LICENSE`, `NOTICE`). `VERSION` names the version and commit. The package is not on npm, so it is held here.

The page uses its ready-made chart (`widget`), its indicator catalogue (`indicators`), its drawing tools (`drawings`) and its alerts and tooltips (`extras`). They load when a chart is opened, the last two when first used.

Nothing here is edited by hand. To update, build Lite Charts (`npm ci && npm run build` in its folder, beside this one), then:

```bash
npm run vendor:charts
```
