/** The crewman's lantern beside the wheels at Drosk, in both looks, near and as the player sees it. PORT=5352 node tools/m11-lantern.mjs <out prefix> */
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2);
const out = process.argv[2], br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--mute-audio', '--enable-dawn-features=allow_unsafe_apis'] });
try { for (const look of (process.env.LOOKS ?? 'classic,real').split(',')) {
  const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', (e) => console.log('[error]', String(e).slice(0, 300)));
  await pg.goto(`http://localhost:${process.env.PORT ?? 5352}/cold-entry/?auto=m11_cabin&manual=1&classic=1&nobake=1`); await pg.waitForFunction('window.ready', null, { timeout: 150000 });
  if (look === 'real') console.log(await pg.evaluate(async () => { window.ce.picture.instant = true; await window.ce.setPicture('real'); return window.ce.picture.error || 'ok'; }));
  /* 5 s: he kneels, the lantern on the snow, the ramp still open; 14 s: he walks with it, the ramp shut */
  for (const [name, at, back] of [['kneel_near', 5, 1.6], ['kneel', 5.4, 5], ['walk', 14, 4]]) {
    const say = await pg.evaluate(async ([t, r]) => { const g = window.ce.game, V = window.ce.THREE.Vector3, p = g.player; g.fail = () => {}; g.hurtPlayer = () => {}; while (g.time < t) window.ce.advance(1 / 30); let l = null; g.level.scene.traverse((o) => { if (o.name === 'drosk_lantern') l = o; }); if (!l) return 'no lantern'; const w = l.getWorldPosition(new V());
      p.pos.set(w.x - r * 0.75, p.pos.y, w.z - r * 0.66); p.prev?.copy(p.pos); for (let i = 0; i < 8; i++) { const e = p.head(new V()); p.yaw = Math.atan2(-(w.x - e.x), -(w.z - e.z)); p.pitch = Math.atan2(w.y + 0.15 - e.y, Math.hypot(w.x - e.x, w.z - e.z)); window.ce.advance(1 / 60); window.ce.render?.(); await new Promise((f) => requestAnimationFrame(f)); } return `lantern at ${w.toArray().map((q) => q.toFixed(1))}, game time ${g.time.toFixed(1)}`; }, [at, back]);
    await pg.waitForTimeout(400); await pg.screenshot({ path: `${out}_${look}_${name}.png` }); console.log(look, name, say); }
  await pg.close(); } } finally { await br.close(); }
console.log('LANTERNDONE');
