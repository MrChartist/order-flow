/**
 * Two last steps of `npm run build`.
 *
 *   slimCss    The workspace stylesheets are shared with the other Mr. Chartist
 *              tools; this page uses a small part. Rules whose classes, ids or
 *              attributes appear nowhere in the built script are dropped.
 *              State classes put together at run time (`is-${side}`) are kept.
 *   packed     Leaves a .br and a .gz beside each text file, at the slowest,
 *              smallest setting, for server/index.mjs to hand out as they are.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { PurgeCSS } from 'purgecss';

/** Class names the code builds from parts. A new `prefix-${value}` must start with one of these. */
const BUILT_AT_RUN_TIME = [/^is-/, /^has-/, /^mf-/, /^ui-flow/, /^ui-capsule--/, /^ui-symbol-mark/];

export function slimCss() {
  return {
    name: 'order-flow:slim-css',
    apply: 'build',
    enforce: 'post',
    async generateBundle(_options, bundle) {
      const files = Object.values(bundle);
      const script = files.filter(file => file.type === 'chunk').map(file => ({ raw: file.code, extension: 'js' }));
      const page = { raw: fs.readFileSync(path.resolve('index.html'), 'utf8'), extension: 'html' };
      for (const file of files) {
        if (file.type !== 'asset' || !file.fileName.endsWith('.css')) continue;
        const [slim] = await new PurgeCSS().purge({
          content: [...script, page], css: [{ raw: String(file.source) }],
          defaultExtractor: text => text.match(/[\w-]+/g) ?? [],
          safelist: { standard: ['html', 'body', ':root', ...BUILT_AT_RUN_TIME] }, keyframes: true,
        });
        file.source = slim.css;
      }
    },
    // The name's hash was made from the whole sheet. Browsers keep it for a year, so it must follow what is really in it.
    writeBundle({ dir }, bundle) {
      for (const file of Object.values(bundle)) {
        if (file.type !== 'asset' || !file.fileName.endsWith('.css')) continue;
        const hash = crypto.createHash('sha256').update(String(file.source)).digest('base64url').slice(0, 8);
        const name = file.fileName.replace(/-[\w-]{8}\.css$/, `-${hash}.css`);
        // A script loaded later lists what it needs, the page's own sheet included. The page has linked that already, and the
        // script's name would not follow the sheet's new one: the page's own script, loaded as well, stands in its place.
        const page = path.join(dir, 'index.html');
        const linked = fs.readFileSync(page, 'utf8').includes(file.fileName);
        const entry = Object.values(bundle).find(other => other.type === 'chunk' && other.isEntry);
        for (const other of Object.values(bundle)) {
          if (other.type !== 'chunk' || !other.code.includes(path.basename(file.fileName))) continue;
          if (!linked || !entry) throw new Error(`${other.fileName} names ${file.fileName}: slimCss cannot rename it.`);
          const at = path.join(dir, other.fileName);
          fs.writeFileSync(at, fs.readFileSync(at, 'utf8').replaceAll(file.fileName, entry.fileName));
        }
        fs.renameSync(path.join(dir, file.fileName), path.join(dir, name));
        fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replaceAll(file.fileName, name));
      }
    },
  };
}

export function packed() {
  let dir = 'dist';
  return {
    name: 'order-flow:packed',
    apply: 'build',
    configResolved(config) { dir = path.resolve(config.root, config.build.outDir); },
    closeBundle() {
      if (!fs.existsSync(dir)) return;
      for (const name of fs.readdirSync(dir, { recursive: true })) {
        const file = path.join(dir, String(name));
        if (!/\.(html|js|css|svg|json)$/.test(file)) continue;
        const raw = fs.readFileSync(file);
        if (raw.length < 1024) continue;
        fs.writeFileSync(`${file}.br`, zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } }));
        fs.writeFileSync(`${file}.gz`, zlib.gzipSync(raw, { level: 9 }));
      }
    },
  };
}
