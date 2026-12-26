/**
 * Copies a built Chartist Lite (https://github.com/MrChartist/Lite_Charts) into
 * src/vendor/lite-charts: the entries the page uses, the chunks they share and
 * their types. The package is not on npm, so its files are held here.
 *
 *   node scripts/vendor-lite-charts.mjs [path to Lite_Charts, default ../Lite_Charts]
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const from = path.resolve(process.argv[2] ?? '../Lite_Charts');
const to = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'vendor', 'lite-charts');
const dist = path.join(from, 'dist');
const ENTRIES = { index: 'index', widget: 'widget/index', indicators: 'indicators/index', drawings: 'drawings/index', extras: 'plugins/extras/index' };
if (!fs.existsSync(path.join(dist, 'widget.js'))) throw new Error(`No build in ${dist}: run "npm ci && npm run build" there first.`);

// The README is written by hand; everything else here comes from the build.
for (const name of fs.readdirSync(to)) if (name !== 'README.md') fs.rmSync(path.join(to, name), { recursive: true });

const seen = new Set();
function take(file) {
  if (seen.has(file)) return;
  seen.add(file);
  const code = fs.readFileSync(path.join(dist, file), 'utf8').replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n');
  fs.mkdirSync(path.dirname(path.join(to, file)), { recursive: true });
  fs.writeFileSync(path.join(to, file), code);
  for (const [, next] of code.matchAll(/(?:from|import)\s*"(\.{1,2}\/[^"]+)"/g)) take(path.posix.join(path.posix.dirname(file), next));
}
for (const [name, types] of Object.entries(ENTRIES)) {
  take(`${name}.js`);
  fs.writeFileSync(path.join(to, `${name}.d.ts`), `export * from './types/${types}.js';\n`);
}
fs.cpSync(path.join(dist, 'types'), path.join(to, 'types'), { recursive: true });
for (const name of ['LICENSE', 'NOTICE']) fs.copyFileSync(path.join(from, name), path.join(to, name));

const git = (...args) => { try { return execFileSync('git', ['-C', from, ...args], { encoding: 'utf8' }).trim(); } catch { return ''; } };
const { version } = JSON.parse(fs.readFileSync(path.join(from, 'package.json'), 'utf8'));
const changed = git('status', '--porcelain') ? ', with changes not committed there' : '';
fs.writeFileSync(path.join(to, 'VERSION'), `${version} at ${git('rev-parse', '--short', 'HEAD') || 'an unknown commit'} (${git('branch', '--show-current') || 'no branch'}${changed})\n`);
console.log(`Chartist Lite ${fs.readFileSync(path.join(to, 'VERSION'), 'utf8').trim()}: ${seen.size} scripts`);
