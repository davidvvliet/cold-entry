// node tools/hd-hitch.mjs <mission>   Longest realistic frames when shots, blood, smoke and cases first appear, and while turning in every large room.
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2); const id = process.argv[2];
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('console', (m) => { if (m.type() === 'error') console.log('  console:', m.text().slice(0, 300)); }); pg.on('pageerror', (e) => console.log('[pageerror]', e.message)); await pg.goto(`http://localhost:${process.env.PORT ?? 5200}/cold-entry/?auto=${id}&manual=1&classic=1${process.env.STREAM ? "&stream=1" : ""}`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
  console.log(id, JSON.stringify(await pg.evaluate(async () => {
    const w = window.ce, g = w.game; w.picture.instant = true; const t0 = performance.now(); await w.setPicture('real'); if (w.picture.error) return w.picture.error; const open = performance.now() - t0, q = w.pipe.real.r.backend.device.queue, V3 = g.cam.position.constructor;
    const one = async () => { const a = performance.now(); w.advance(1 / 60); w.render(); await q.onSubmittedWorkDone(); return +(performance.now() - a).toFixed(1); }, st = (T) => { const s = [...T].sort((a, b) => a - b); return { median: s[s.length >> 1], worst: s.slice(-4) }; };
    for (let i = 0; i < 40; i++) await one(); const calm = []; for (let i = 0; i < 40; i++) calm.push(await one());
    const f = [], c = g.cam.position, fx = g.fx; for (let i = 0; i < 30; i++) { if (i % 5 === 0) { const p = new V3(c.x, c.y - 0.3, c.z), n = new V3(0, 1, 0); fx.impact(['metal', 'wood', 'glass', 'concrete', 'snow', 'carpet'][i / 5], p, n); fx.decal('blood_spray', p, n, 0.3); fx.pool(p); fx.puff('blood_spray', p, n, 0.1, 0.5); fx.toss(['case', 'live', 'coin', 'mag'][i / 5 % 4], p, n); } f.push(await one()); }
    const V = g.level.b.vols.filter((v) => v.air && v.max[1] - v.min[1] > 1.9).sort((a, b) => (b.max[0] - b.min[0]) * (b.max[2] - b.min[2]) - (a.max[0] - a.min[0]) * (a.max[2] - a.min[2])).slice(0, 10), T = []; for (const v of V) for (let k = 0; k < 4; k++) { g.player.place({ x: (v.min[0] + v.max[0]) / 2, y: v.min[1] + 0.05, z: (v.min[2] + v.max[2]) / 2 }, k * 1.571); T.push(await one()); }
    return { 'open ms': Math.round(open), calm: st(calm), fight: st(f), rooms: st(T) };
  })));
} finally { await br.close(); }
