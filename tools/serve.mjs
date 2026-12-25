// node tools/serve.mjs <checkout folder> <program> [arguments …]
// Waits for a browser place FIRST, then starts that folder's dev server on a free port, runs the program with PORT set, and ends both together.
// Nobody needs a server standing about (150 MB each) while a picture waits twenty minutes for its turn. CE_FIRST=1 as everywhere, only with the main session's word.
import { spawn } from 'node:child_process'; import { createHash } from 'node:crypto'; import { createServer as net } from 'node:net'; import { existsSync } from 'node:fs'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url'; import { slot } from './slot.mjs';
const [dir, cmd, ...args] = process.argv.slice(2); if (!cmd || !existsSync(`${dir}/vite.config.ts`)) { console.log('node tools/serve.mjs <checkout folder> <program> [arguments]'); process.exit(2); }
const root = resolve(dir), here = process.cwd(); await slot('browser', 2);
process.chdir(root); // the config and its plugins read files relative to the checkout
const port = await new Promise((ok) => { const s = net(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const { createServer } = await import(pathToFileURL(`${root}/node_modules/vite/dist/node/index.js`).href);
const v = await createServer({ root, configFile: `${root}/vite.config.ts`, logLevel: 'error', cacheDir: `/private/tmp/cold-entry-vite/${createHash('sha1').update(root).digest('hex').slice(0, 10)}`, server: { port, strictPort: true, hmr: false, watch: null, fs: { strict: false } } }); await v.listen();
console.log(`(${root} on port ${port})`);
const p = spawn(cmd, args, { cwd: here, stdio: 'inherit', detached: true, env: { ...process.env, PORT: String(port), CE_QUIET: '1' /* the place is already held here */ } }), stop = () => { try { process.kill(-p.pid, 'SIGTERM'); } catch { /* gone */ } };
process.on('exit', stop); p.on('error', (e) => { console.log(e.message); process.exit(1); }); p.on('exit', (code, sig) => process.exit(sig ? 1 : code ?? 1));
