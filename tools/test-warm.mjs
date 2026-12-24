// What is made for the first time while playing? After loading, no pipeline and hardly any draw object may be new.
//   node tools/test-warm.mjs [mission] [route] [game seconds]
import { chromium } from 'playwright';
import { slot } from './slot.mjs';
const [id = 'm2_thunder', route = 'ghost', max = '900'] = process.argv.slice(2), port = process.env.PORT ?? 5200; await slot('browser', 2);
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: 960, height: 540 } }); pg.on('pageerror', (e) => console.log(String(e))); await pg.goto(`http://localhost:${port}/cold-entry/?auto=${id}&manual=1&classic=1&route=${route}`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
  const r = await pg.evaluate(async (max) => {
    const { Bot } = await import('/cold-entry/src/bot.ts'), { game: g, pipe, picture, setPicture, DT } = window.ce; picture.instant = true; const t0 = performance.now(); await setPicture('real'); const load = performance.now() - t0;
    const R = pipe.real, N = R.r._nodes, dev = R.r.backend.device, objs = [], pipes = []; g.noGun = g.paused = false; let frame = 0;
    const f = N.getForRender.bind(N); N.getForRender = (o, ...x) => { const had = !!N.get(o).nodeBuilderState, size = N.nodeBuilderCache.size, a = performance.now(), s = f(o, ...x); if (!had) objs.push({ t: g.time, frame, ms: performance.now() - a, code: N.nodeBuilderCache.size > size, what: `${o.material.name || o.material.type} | ${o.object.type} ${o.object.name || ''} | ${o.context.renderTarget?.texture?.name || o.context.width}${o.camera.isOrthographicCamera ? ' ortho' : ''}` }); return s; };
    for (const k of ['createRenderPipeline', 'createRenderPipelineAsync']) { const p = dev[k].bind(dev); dev[k] = (d) => { pipes.push({ t: g.time, frame, what: d.label ?? '' }); return p(d); }; }
    const b = new Bot(g), it = g.mission.bot(g, b); let done = false; while (g.time < max && !b.failed && !g.over) { if (!done) done = !!it.next().done; b.tick(DT * 2); g.step(DT); g.step(DT); g.draw(1 / 60, 1); frame++; await dev.queue.onSubmittedWorkDone(); }
    return { load, objs, pipes, time: g.time, over: String(g.over ?? ''), failed: String(b.failed ?? '') };
  }, +max);
  const later = r.objs.filter((o) => o.frame > 5); console.log(`${id}: loaded in ${(r.load / 1000).toFixed(1)} s, played ${r.time.toFixed(0)} s; new draw objects: ${r.objs.length - later.length} in the first frames, ${later.length} later (${later.filter((o) => o.code).length} built code, ${later.reduce((s, o) => s + o.ms, 0).toFixed(0)} ms); pipelines ${r.pipes.length}`);
  for (const p of r.pipes) console.log(`  pipeline ${p.t.toFixed(1)} s ${p.what}`);
  const by = {}, fr = {}; for (const o of later) { const k = (by[o.what] ??= { n: 0, ms: 0, t: [] }); k.n++; k.ms += o.ms; k.t.push(o.t.toFixed(0)); const q = (fr[o.frame] ??= { n: 0, ms: 0, t: o.t }); q.n++; q.ms += o.ms; }
  for (const [k, v] of Object.entries(by).sort((a, b) => b[1].ms - a[1].ms).slice(0, 25)) console.log(`  ${String(v.n).padStart(4)}x ${v.ms.toFixed(1).padStart(6)} ms ${k}  at ${v.t.slice(0, 5).join(' ')} s`);
  console.log('  most in one frame: ' + Object.values(fr).sort((a, b) => b.n - a.n).slice(0, 10).map((q) => `${q.n} at ${q.t.toFixed(1)} s (${q.ms.toFixed(0)} ms)`).join(', '));
  if (r.pipes.some((p) => p.frame > 5)) process.exitCode = 1;
} finally { await br.close(); }
