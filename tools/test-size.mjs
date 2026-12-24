// The drawn size must stay full while refreshes are met, shrink when the graphics chip falls behind, and come back. For 20 s the chip gets extra work of its own.
//   node tools/test-size.mjs [mission] [loops of extra work]
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2);
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: 2560, height: 1440 } }); pg.on('pageerror', (e) => console.log(String(e))); await pg.goto(`http://localhost:${process.env.PORT ?? 5200}/cold-entry/?auto=${process.argv[2] ?? 'm2_thunder'}&manual=1&classic=1`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
  const r = await pg.evaluate(async (loops) => {
    const { game: g, pipe, picture, setPicture, DT } = window.ce; picture.instant = true; await setPicture('real'); if (picture.error) return { error: picture.error }; const R = pipe.real, dv = R.r.backend.device; R.dynamic = true; g.noGun = g.paused = false;
    const m = dv.createShaderModule({ code: `@group(0) @binding(0) var<storage, read_write> a: array<f32>; @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) i: vec3u) { var x = f32(i.x); for (var k = 0; k < ${loops}; k++) { x = sin(x * 1.3 + 1.); } a[i.x & 1023u] = x; }` }), p = dv.createComputePipeline({ layout: 'auto', compute: { module: m, entryPoint: 'main' } }), b = dv.createBuffer({ size: 4096, usage: GPUBufferUsage.STORAGE }), bg = dv.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: b } }] });
    const full = R.h, log = []; let was = 0; const t0 = performance.now(), miss = [0, 0, 0], n = [0, 0, 0]; let at = document.timeline.currentTime, low = full, end = 0, before = full; const after = 75;
    for (;;) { const t = (performance.now() - t0) / 1000, part = t < 15 ? 0 : t < 35 ? 1 : 2; if (t > after) break; g.step(DT); g.step(DT); g.draw(1 / 60, 1); if (part === 1) { const e = dv.createCommandEncoder(), q = e.beginComputePass(); q.setPipeline(p); q.setBindGroup(0, bg); q.dispatchWorkgroups(4096); q.end(); dv.queue.submit([e.finish()]); }
      if (R.h !== was) log.push(`${t.toFixed(1)} s ${R.h}`); was = R.h; if (part === 0) before = Math.min(before, R.h); if (part === 1) low = Math.min(low, R.h); end = R.h; await new Promise((r) => requestAnimationFrame(r)); const now = document.timeline.currentTime; n[part]++; if (now - at > 21) miss[part]++; at = now; }
    return { full, before, low, end, log, miss: miss.map((x, i) => (x / n[i] * 100).toFixed(1) + ' %') };
  }, +(process.argv[3] ?? 12000));
  if (r.error) throw new Error(r.error); const ok = r.before > r.full * 0.94 && r.low < r.full * 0.94 && r.end > r.full * 0.94; if (!ok) process.exitCode = 1;
  console.log(`${ok ? 'ok   ' : 'FAIL '} full ${r.full}, before the extra work ${r.before}, during it ${r.low}, at the end ${r.end}; refreshes missed ${r.miss.join(', ')}; ${r.log.join(', ')}`);
} finally { await br.close(); }
