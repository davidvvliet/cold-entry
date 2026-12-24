// node tools/hd-shot.mjs <mission> <outPrefix> "x,y,z,yaw,pitch[,1 gun | 2 aiming]" ... [--size 1600x900] [--frames 40] [--classic] [--eval js] [--time] [--debug 1,2]
// Looks at a mission from fixed places in the realistic picture (and in classic with --classic). Angles in degrees, y is the eye height.
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2);
const a = process.argv.slice(2), opt = {}, pos = []; for (let i = 0; i < a.length; i++) a[i].startsWith('--') ? (['--classic', '--time', '--log'].includes(a[i]) ? (opt[a[i].slice(2)] = 1) : (opt[a[i].slice(2)] = a[++i])) : pos.push(a[i]);
const [W, H] = (opt.size ?? '1600x900').split('x').map(Number), [id, out, ...views] = pos;
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-webgpu-developer-features', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: W, height: H } }); const seen = new Map(); pg.on('console', (m) => { const t = m.text(); const n = (seen.get(t.slice(0, 200)) ?? 0) + 1; seen.set(t.slice(0, 200), n); if ((['error', 'warning'].includes(m.type()) || opt.log) && n <= 1) console.log(`[${m.type()}]`, t.slice(0, 2500)); }); pg.on('pageerror', (e) => console.log('[pageerror]', e.message, (e.stack ?? '').slice(0, 600)));
  await pg.goto(`http://localhost:${process.env.PORT ?? 5200}/cold-entry/?auto=${id}&manual=1&classic=1${process.env.Q ?? ''}`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
  const go = async (v, mode, file) => {
    const s = await pg.evaluate(async ({ v, frames, ev, tm }) => {
      const { game: g, pipe, THREE, G } = window.ce, [x, y, z, yaw, pitch, gun] = v; g.noGun = !gun; if (ev) await (0, eval)(`(async()=>{${ev}})()`); const c = g.cam, D = Math.PI / 180;
      const one = () => { G.uTime.value += 1 / 60; if (gun) { g.paused = false; window.ce.input.held[gun > 1 ? 'add' : 'delete']('ads'); g.player.place(new THREE.Vector3(x, y - 1.62, z), yaw * D); g.player.pitch = pitch * D; window.ce.advance(1 / 60); g.player.place(new THREE.Vector3(x, y - 1.62, z), yaw * D); g.player.pitch = pitch * D; g.draw(1 / 60, 1); } else { c.position.set(x, y, z); c.rotation.set(pitch * D, yaw * D, 0, 'YXZ'); c.fov = 65; c.aspect = pipe.width / pipe.height; c.updateProjectionMatrix(); c.updateMatrixWorld(); for (const n of g.npcs) { n.sync(1); n.model.update(1 / 60, n.state); } g.level.frame(); pipe.render(g.level.scene, c); } };
      const R = pipe.real, dev = R?.r?.backend?.device; if (R) R.cut(); for (let i = 0; i < frames; i++) { one(); if (i % 4 === 3) { await new Promise((r) => setTimeout(r, 4)); await dev?.queue.onSubmittedWorkDone(); } }
      let ms = 0; if (dev && pipe.mode === 'real') { const n = 30; await dev.queue.onSubmittedWorkDone(); const t = performance.now(); for (let i = 0; i < n; i++) { one(); if (i % 3 === 2) await dev.queue.onSubmittedWorkDone(); } await dev.queue.onSubmittedWorkDone(); ms = (performance.now() - t) / n; }
      await new Promise((r) => setTimeout(r, 60)); let gpu; if (tm && R && pipe.mode === 'real') { R.measure = true; for (let i = 0; i < 60; i++) { one(); await dev.queue.onSubmittedWorkDone(); await new Promise((r) => setTimeout(r, 10)); } R.measure = false; const med = (a) => a.slice().sort((x, y) => x - y)[0]; gpu = Object.fromEntries(Object.entries(R.gpuMs).map(([k, a]) => [k, +med(a).toFixed(2)])); gpu.total = +Object.values(gpu).reduce((s, q) => s + q, 0).toFixed(2); R.gpuMs = {}; }
      return { ms: +ms.toFixed(2), gpu, w: R?.w, h: R?.h, dw: R?.dw, dh: R?.dh, ...Object.fromEntries(Object.entries(R?.stats ?? {}).map(([k, q]) => [k, +q.toFixed(2)])) };
    }, { v, frames: +(opt.frames ?? 40), ev: opt.eval, tm: !!opt.time });
    await pg.screenshot({ path: file }); console.log(file, mode, JSON.stringify(s));
  };
  const V = views.map((s) => s.split(',').map(Number)); if (opt.classic) for (let i = 0; i < V.length; i++) await go(V[i], 'classic', `${out}${i}_classic.png`);
  await pg.evaluate(() => { window.ce.picture.instant = true; }); const t0 = Date.now(); const err = await pg.evaluate(async () => { await window.ce.setPicture('real'); return window.ce.picture.error; }); console.log('switch', Date.now() - t0, 'ms', err || 'ok'); if (!err) for (const d of (opt.debug ?? '0').split(',')) { await pg.evaluate((d) => { window.ce.pipe.real.debug = +d; }, d); for (let i = 0; i < V.length; i++) await go(V[i], 'real', `${out}${i}${d === '0' ? '' : '_d' + d}.png`); }
} finally { await br.close(); }
