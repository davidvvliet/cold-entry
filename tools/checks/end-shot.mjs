// node tools/checks/end-shot.mjs <mission> <outPrefix> "<js that starts the ending, g is the game>" 0.3,1.2,2.5 [--size 960x540] [--only classic|real] [--without glob]   Pictures of a mission's last look at these seconds of it, in both pictures. PORT and Q as in hd-shot.mjs.
import { chromium } from 'playwright'; import { slot } from '../slot.mjs'; await slot('browser', 2, { first: !!process.env.CE_FIRST });
const a = process.argv.slice(2), opt = {}, pos = []; for (let i = 0; i < a.length; i++) a[i].startsWith('--') ? (opt[a[i].slice(2)] = a[++i]) : pos.push(a[i]);
const [id, out, js, list] = pos, times = list.split(',').map(Number), [W, H] = (opt.size ?? '960x540').split('x').map(Number);
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] });
try {
  for (const mode of opt.only ? [opt.only] : ['classic', 'real']) {
    const pg = await br.newPage({ viewport: { width: W, height: H } }); pg.on('console', (m) => { if (m.type() === 'error' || /last look/.test(m.text())) console.log(`[${m.type()}]`, m.text().slice(0, 600)); }); pg.on('pageerror', (e) => console.log('[pageerror]', e.message));
    if (opt.without) await pg.route(opt.without, (r) => r.fulfill({ status: 404, body: '' }));
    await pg.goto(`http://localhost:${process.env.PORT ?? 5200}/cold-entry/?auto=${id}&manual=1&classic=1${process.env.Q ?? ''}`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
    if (mode === 'real') { const e = await pg.evaluate(async () => { window.ce.picture.instant = true; await window.ce.setPicture('real'); return window.ce.picture.error; }); if (e) { console.log('realistic:', e); continue; } }
    await pg.evaluate((js) => { const g = window.ce.game; g.paused = false; window.ce.advance(1); (0, eval)(`((g) => {${js}})`)(g); if (!g.ending) throw new Error('no last look has started'); }, js);
    for (const [i, t] of times.entries()) {
      const s = await pg.evaluate(async (t) => { const { game: g, G, pipe } = window.ce, dev = pipe.real?.r?.backend?.device, real = pipe.mode === 'real'; let n = 0; while (g.ending.t < t && !g.over) { G.uTime.value += 1 / 60; window.ce.advance(1 / 60); window.ce.render(1); if (real && ++n % 3 === 2) await dev?.queue.onSubmittedWorkDone(); } await new Promise((r) => setTimeout(r, 60)); return `${g.ending.t.toFixed(2)} s, blocked ${g.ending.blocked}, over ${!!g.over}`; }, t);
      await pg.screenshot({ path: `${out}${i}_${mode}.png` }); console.log(mode, i, s);
    }
    await pg.close();
  }
} finally { await br.close(); }
