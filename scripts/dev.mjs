/** `npm run dev`: the API (server/index.mjs) and Vite together; Vite proxies data to the API. */
import { spawn } from 'node:child_process';

// Node itself runs both, without a shell: on Windows a shell splits "C:\Program Files\nodejs" at the space.
const run = args => spawn(process.execPath, args, { stdio: 'inherit' });
// `npm run dev:recorded` replays a recorded real session instead of the demo market.
const api = run(['server/index.mjs', ...process.argv.slice(2)]);
const web = run(['node_modules/vite/bin/vite.js']);
const stop = () => { api.kill(); web.kill(); process.exit(); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
api.on('exit', code => { if (code) { console.error(`API exited (${code})`); web.kill(); process.exit(code); } });
web.on('exit', code => { api.kill(); process.exit(code ?? 0); });
