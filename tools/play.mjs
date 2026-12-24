// node tools/play.mjs <mission id> [--expert] [--every 8] [--out dir] [--max 900]   Bot playthrough with film strip.
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 3); import { mkdirSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const a = process.argv.slice(2), has = (k) => a.includes('--' + k), opt = (k, d) => (has(k) ? a[a.indexOf('--' + k) + 1] : d), id = a[0], out = opt('out', 'shots/play-' + id); mkdirSync(out, { recursive: true });
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: 960, height: 540 } }); pg.on('console', (m) => { if (m.type() === 'error' || has('log')) console.log(`[${m.type()}]`, m.text().slice(0, 400)); }); pg.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await pg.goto(`http://localhost:5199/cold-entry/?auto=${id}&manual=1${has('expert') ? '&expert=1' : ''}`); await pg.waitForFunction('window.ready', null, { timeout: 90000 }); const files = [];
  await pg.exposeFunction('__shot', async (l) => { const f = `${out}/${String(files.length).padStart(3, '0')}.png`; await pg.screenshot({ path: f }); files.push(f); console.log('shot', files.length - 1, l); });
  const r = await pg.evaluate(async (o) => { const { playthrough } = await import('/cold-entry/src/bot.ts'); const w = window; if (!w.ce?.game) return { error: 'mission did not load: ' + w.error }; return playthrough(w.ce.game, { max: o.max, every: o.every, shot: o.every ? w.__shot : undefined }); }, { max: +opt('max', 900), every: +opt('every', 0) });
  for (const l of r.log ?? []) console.log(' ', l); delete r.log; console.log(JSON.stringify(r, null, 1)); if (files.length) execFileSync('node', ['tools/montage.mjs', `${out}/strip.png`, '4', '1920', ...files]); if (files.length) console.log('strip', `${out}/strip.png`); process.exitCode = r.won ? 0 : 1;
} finally { await br.close(); }
