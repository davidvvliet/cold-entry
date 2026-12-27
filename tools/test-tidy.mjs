// The clearing of memory (Tidy in src/core/hd/index.ts) leans on what browsers do, not on what they promise. So: does it use a pause, once, never come in play or in a hidden page, and stop where the browser does not react?
//   node tools/test-tidy.mjs [mission]
import { gpuErrors, refused } from './gpu-errors.mjs'; import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2); let bad = 0;
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] });
const say = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok   ' : 'FAIL ', what); };
try { for (const kind of process.argv[3] ? process.argv[3].split(',') : ['as it is', 'deaf']) {
  const cx = await br.newContext({ viewport: { width: 640, height: 360 } }), pg = await cx.newPage(), errs = gpuErrors(pg); pg.on('pageerror', (e) => { errs.push(String(e)); });
  await pg.addInitScript((kind) => { if (kind === 'deaf') window.FinalizationRegistry = class { register() {} };
    const B = window.ArrayBuffer; window.made = 0; window.ArrayBuffer = new Proxy(B, { construct(T, a) { if (a[0] === 16 << 20) window.made++; return Reflect.construct(T, a); } }); }, kind);
  await pg.goto(`http://localhost:${process.env.PORT ?? 5200}/cold-entry/?auto=${process.argv[2] ?? 't0_test'}&manual=1&classic=1`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
  const r = await pg.evaluate(async () => {
    const { game: g, pipe, picture, setPicture, DT } = window.ce; picture.instant = true; await setPicture('real'); if (picture.error) return { error: picture.error }; const R = pipe.real, Y = R.tidy, S = R.stats; Y.every = 1500; g.noGun = true;
    const run = async (s, paused) => { g.paused = paused; const had = window.made, c = S.tidied ?? 0; for (const t = performance.now(); performance.now() - t < s * 1000;) { if (!paused) { g.step(DT); g.step(DT); } g.draw(1 / 60, 1); await new Promise((r) => requestAnimationFrame(r)); } return { made: window.made - had, cleared: (S.tidied ?? 0) - c }; };
    const play = await run(8, false), pause = await run(6, true), longer = await run(6, true), between = await run(3, false), second = await run(6, true), third = (await run(3, false), await run(6, true)); await run(1, false);
    Object.defineProperty(document, 'hidden', { value: true, configurable: true }); const hidden = await run(5, true); delete document.hidden; return { play, pause, longer, between, second, third, hidden, off: Y.off, deaf: S.tidyDeaf ?? 0 };
  });
  if (r.error) throw new Error(r.error); console.log(kind + ': ' + JSON.stringify(r)); const deaf = kind === 'deaf';
  say(!r.play.made && !r.between.made, 'nothing in play'); say(!r.hidden.made, 'nothing in a hidden page'); say(r.longer.made === 0, 'once in a pause, however long it is');
  if (deaf) say(r.off && r.deaf === 2 && r.pause.made <= 12 && !r.third.made, 'gives up after two pauses without a reaction'); else say(r.pause.cleared === 1 && r.second.cleared === 1 && !r.off, 'every pause clears');
  if (refused(errs)) bad++; await cx.close();
} } finally { await br.close(); } process.exitCode = bad ? 1 : 0;
