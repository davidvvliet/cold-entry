// node tools/hd-motion.mjs <mission> <outPrefix> "x,y,z,yaw,pitch" ... [--size 1600x900]   How the realistic picture behaves while the camera moves.
// Per view: standing still (flicker), strafing 2.4 m/s, turning 120 degrees/s. The last moving frame is compared with the settled picture from the same spot; strips of moving | settled | difference x4 are saved.
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2); import sharp from 'sharp';
const a = process.argv.slice(2), i = a.indexOf('--size'), [W, H] = (i < 0 ? '1600x900' : a.splice(i, 2)[1]).split('x').map(Number), [id, out, ...views] = a;
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: W, height: H } }); pg.on('console', (m) => { if (m.type() === 'error') console.log('  console:', m.text().slice(0, 300)); }); await pg.goto(`http://localhost:${process.env.PORT ?? 5200}/cold-entry/?auto=${id}&manual=1&classic=1`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
  await pg.evaluate(async () => { const { game: g, pipe, picture, setPicture } = window.ce; picture.instant = true; await setPicture('real'); let clock = performance.now(); performance.now = () => clock; pipe.grade.grain = 0;
    window.one = async (v, k, freeze) => { const D = Math.PI / 180, c = g.cam; clock += 1000 / 60; const yaw = (v[3] + (k.turn ?? 0)) * D; c.position.set(v[0] + Math.cos(v[3] * D) * (k.side ?? 0), v[1], v[2] - Math.sin(v[3] * D) * (k.side ?? 0)); c.rotation.set(v[4] * D, yaw, 0, 'YXZ'); c.fov = 65; c.aspect = pipe.width / pipe.height; c.updateProjectionMatrix(); c.updateMatrixWorld(); g.level.frame(); pipe.render(g.level.scene, c); await pipe.real.r.backend.device.queue.onSubmittedWorkDone(); }; });
  const grab = async () => { const b = await pg.screenshot(); return sharp(b).removeAlpha().raw().toBuffer(); }, save = (b, f) => sharp(b, { raw: { width: W, height: H, channels: 3 } });
  const cmp = (x, y) => { let s = 0, big = 0; const d = Buffer.alloc(x.length); for (let q = 0; q < x.length; q++) { const e = Math.abs(x[q] - y[q]); s += e; if (e > 24) big++; d[q] = Math.min(255, e * 4); } return { mean: s / x.length, big: big / x.length * 100, d }; };
  for (let n = 0; n < views.length; n++) {
    const v = views[n].split(',').map(Number); await pg.evaluate(async (v) => { window.ce.pipe.real.cut(); for (let k = 0; k < 70; k++) await window.one(v, {}); }, v);
    const still = []; for (let k = 0; k < 6; k++) { await pg.evaluate((v) => window.one(v, {}), v); still.push(await grab()); } let fl = 0, worst = 0; for (let k = 1; k < 6; k++) { const q = cmp(still[k], still[k - 1]); fl += q.mean / 5; worst = Math.max(worst, q.big); }
    const res = [`still flicker ${fl.toFixed(2)}/255, ${worst.toFixed(2)}% jump`];
    for (const [name, f] of [['strafe', (k) => ({ side: (k - 29) * 0.04 })], ['turn', (k) => ({ turn: (k - 29) * 2 })]]) {
      const fs = f.toString(); await pg.evaluate(async ([v, fs]) => { const f = (0, eval)(fs); window.ce.pipe.real.cut(); for (let k = 0; k < 30; k++) await window.one(v, f(k)); }, [v, fs]); const mv = await grab(); await pg.evaluate(async (v) => { window.ce.pipe.real.cut(); for (let k = 0; k < 70; k++) await window.one(v, {}); }, v); const ref = await grab(), q = cmp(mv, ref); res.push(`${name} off by ${q.mean.toFixed(2)}/255, ${q.big.toFixed(2)}% wrong`);
      const parts = await Promise.all([mv, ref, q.d].map((b) => save(b).png().toBuffer())); await sharp({ create: { width: W, height: H * 3, channels: 3, background: '#000' } }).composite(parts.map((input, k) => ({ input, left: 0, top: k * H }))).png().toFile(`${out}${n}_${name}.png`);
    }
    console.log(views[n], '|', res.join(' | '));
  }
} finally { await br.close(); }
