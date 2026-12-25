// node tools/shot.mjs <path-or-url> <out.png> [--eval "js"] [--wait ms] [--size 1280x720] [--until "js expr"]
// Repeat "path out" pairs to take several shots in one browser. The dev server must be running (npm run dev).
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2, { first: !!process.env.CE_FIRST });
const a = process.argv.slice(2), opt = {}, pos = [];
for (let i = 0; i < a.length; i++) a[i].startsWith('--') ? (opt[a[i].slice(2)] = a[++i]) : pos.push(a[i]);
const [W, H] = (opt.size ?? '1280x720').split('x').map(Number);
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: W, height: H } });
  pg.on('console', (m) => { if (['error', 'warning'].includes(m.type()) || opt.log) console.log(`[${m.type()}]`, m.text()); });
  pg.on('pageerror', (e) => console.log('[pageerror]', e.message));
  for (let i = 0; i < pos.length; i += 2) {
    const u = pos[i].startsWith('http') ? pos[i] : `http://localhost:${process.env.PORT ?? 5199}/cold-entry/` + pos[i].replace(/^\//, '');
    await pg.goto(u);
    await pg.waitForFunction(opt.until ?? 'window.ready', null, { timeout: +(opt.timeout ?? 60000) });
    if (opt.eval) { const r = await pg.evaluate(opt.eval); if (r !== undefined) console.log(JSON.stringify(r)); }
    await pg.waitForTimeout(+(opt.wait ?? 100));
    await pg.screenshot({ path: pos[i + 1] });
    console.log('wrote', pos[i + 1]);
  }
} finally { await br.close(); }
