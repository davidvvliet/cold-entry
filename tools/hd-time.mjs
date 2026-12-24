// node tools/hd-time.mjs <mission> "x,y,z,yaw,pitch" [--size 2560x1440]   Whole-frame time with the GPU finished after every frame, and what leaving out each part saves.
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2);
const a = process.argv.slice(2), i = a.indexOf('--size'), [W, H] = (i < 0 ? '2560x1440' : a.splice(i, 2)[1]).split('x').map(Number), [id, view] = a;
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: W, height: H } }); await pg.goto(`http://localhost:${process.env.PORT ?? 5200}/cold-entry/?auto=${id}&manual=1&classic=1`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
  console.log(JSON.stringify(await pg.evaluate(async (v) => {
    const { game: g, pipe, picture, setPicture, G } = window.ce; picture.instant = true; await setPicture('real'); const R = pipe.real, q = R.r.backend.device.queue, c = g.cam, [x, y, z, yaw, pitch] = v, D = Math.PI / 180;
    const one = async () => { const t = performance.now(); G.uTime.value += 1 / 60; c.position.set(x, y, z); c.rotation.set(pitch * D, yaw * D, 0, 'YXZ'); c.fov = 65; c.aspect = pipe.width / pipe.height; c.updateProjectionMatrix(); c.updateMatrixWorld(); g.level.frame(); pipe.render(g.level.scene, c); await q.onSubmittedWorkDone(); return performance.now() - t; };
    const run = async (n = 60) => { for (let i = 0; i < 6; i++) await one(); const t = []; for (let i = 0; i < n; i++) t.push(await one()); t.sort((a, b) => a - b); return { min: +t[0].toFixed(1), p25: +t[n >> 2].toFixed(1), median: +t[n >> 1].toFixed(1) }; };
    const out = { size: [R.w, R.h, R.dw, R.dh], full: await run() }, skip = async (name, o, k) => { const f = o[k]; o[k] = () => {}; out['without ' + name] = await run(40); o[k] = f; };
    for (const k of ['light', 'air', 'ao', 'ssr']) await skip(k, R.p[k], 'render'); await skip('upscaler', R.p.resolve, 'render'); await skip('film', R.p.film, 'render'); await skip('bloom', { set render(f) { for (const q of [...R.downs, ...R.ups]) q.render = f; }, get render() { return Object.getPrototypeOf(R.downs[0]).render; } }, 'render'); await skip('surfaces', { set render(f) { R.S.solid.visible = f.length > 0; }, get render() { return (a) => a; } }, 'render'); out.again = await run(); return out;
  }, view.split(',').map(Number)), null, 1));
} finally { await br.close(); }
