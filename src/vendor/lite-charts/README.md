# Chartist Lite (Lite Charts)

The built files of [MrChartist/Lite_Charts](https://github.com/MrChartist/Lite_Charts) 0.1.0 at commit `19791a1`, under the Apache License 2.0 (`LICENSE`, `NOTICE`). The package is not on npm, so it is held here.

`index.js` is `dist/index.js` with its chunks joined into one file; the `.d.ts` files are copied from `dist/types`. Nothing else is changed. The page loads it only when a chart is opened.

To update: build Lite Charts (`npm run build` in its repository), then

```bash
npx esbuild ../Lite_Charts/dist/index.js --bundle --format=esm --target=es2022 --outfile=src/vendor/lite-charts/index.js
```

and copy the type files again.
