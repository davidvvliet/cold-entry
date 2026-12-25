// The clearing of memory in play (Tidy in src/core/hd/index.ts) leans on what browsers do, not on what they promise. So: does it stop where nothing happens, where it makes for long frames itself, and rest while the game is paused?
//   node tools/test-tidy.mjs [mission]
import { gpuErrors, refused } from './gpu-errors.mjs'; import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2); let bad = 0;
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] });
const say = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok   ' : 'FAIL ', what); };
try { for (const kind of process.argv[3] ? process.argv[3].split(',') : ['as it is', 'deaf', 'slow']) {
  const cx = await br.newContext({ viewport: { width: 640, height: 360 } }), pg = await cx.newPage(), errs = gpuErrors(pg); pg.on('pageerror', (e) => { errs.push(String(e)); });
  await pg.addInitScript((kind) => { if (kind === 'deaf') window.FinalizationRegistry = class { register() {} };
    const B = window.ArrayBuffer; window.made = 0; window.ArrayBuffer = new Proxy(B, { construct(T, a) { if (a[0] === 16 << 20) { window.made++; if (kind === 'slow') { const t = performance.now(); while (performance.now() - t < 90); } } return Reflect.construct(T, a); } }); }, kind);
  await pg.goto(`http://localhost:${process.env.PORT ?? 5200}/cold-entry/?auto=${process.argv[2] ?? 't0_test'}&manual=1&classic=1`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
  const r = await pg.evaluate(async () => {
    const { game: g, pipe, picture, setPicture, DT } = window.ce; picture.instant = true; const t0 = performance.now(); await setPicture('real'); if (picture.error) return { error: picture.error }; const load = performance.now() - t0, R = pipe.real, Y = R.tidy; Y.every = Y.late = 1500; g.noGun = true; const S = R.stats, run = async (s) => { for (const t = performance.now(); performance.now() - t < s * 1000;) { if (!g.paused) { g.step(DT); g.step(DT); } g.draw(1 / 60, 1); await new Promise((r) => requestAnimationFrame(r)); } };
    g.paused = true; await run(6); const paused = window.made; g.paused = false; Object.defineProperty(document, 'hidden', { value: true, configurable: true }); await run(5); const hidden = window.made; delete document.hidden; await run(14); if (!Y.off) { for (let i = 0; i < 4; i++) { while (!Y.asking) await run(0.05); const t = performance.now(); while (performance.now() - t < 1100); await run(0.3); } } const a = window.made, off = Y.off; await run(5); return { load, paused, hidden, made: a, later: window.made - a, off, cleared: S.tidied ?? 0, deaf: S.tidyDeaf ?? 0, long: S.tidyLong ?? 0, longest: Math.round(S.tidyLongest ?? 0) };
  });
  if (r.error) throw new Error(r.error); const all = `${kind}: ${JSON.stringify(r)}`; say(r.paused === 0, `nothing while paused   ${all}`);
  say(r.hidden === 0, 'nothing in a hidden page'); if (kind === 'as it is') say(r.cleared > 2 && !r.off && r.long < 3, 'clears, and goes on, also after four stops of a second as in loading'); if (kind === 'deaf') say(r.off && r.made <= 24 && r.later === 0, 'gives up after two times without a reaction'); if (kind === 'slow') say(r.off && r.later === 0 && r.long === 3, 'gives up after three long frames running');
  if (refused(errs)) bad++; await cx.close();
} } finally { await br.close(); } process.exitCode = bad ? 1 : 0;
