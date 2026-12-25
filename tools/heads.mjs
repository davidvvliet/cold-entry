// node tools/heads.mjs <mission id> <out.png> [x y z yaw]   A strip of every person's head from the front: at 1 m, at 3 m and at 3 m in a torch beam.
// All of them stand on the same spot (default: the player's start, 1.6 m ahead of him), so the light is the same for all. With a spot given, the person stands there and faces the camera at `yaw`.
import { chromium } from 'playwright'; import sharp from 'sharp'; import { slot } from './slot.mjs';
const [id, out, X, Y, Z, W] = process.argv.slice(2); await slot('browser', 2);
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', (e) => console.log('[page]', String(e).slice(0, 300))); await pg.goto(`http://localhost:${process.env.PORT ?? 5199}/cold-entry/?auto=${id}&manual=1`); await pg.waitForFunction(() => window.ce?.game?.level && window.ce.ready !== false, null, { timeout: 120000 }); await pg.waitForTimeout(1500);
  const ids = await pg.evaluate(() => { const g = window.ce.game; g.noGun = true; for (const n of g.npcs) n.frozen = true; return g.npcs.map((n) => n.id); }), S = 240, cells = [];
  for (const [r, id] of ids.entries()) for (const [c, d, torch] of [[0, 1, 0], [1, 3, 0], [2, 3, 1]]) {
    const at = await pg.evaluate(({ id, d, torch, spot }) => {
      const { game: g, THREE } = window.ce, p = g.player, n = g.get(id), yaw = spot ? spot[3] * Math.PI / 180 : p.yaw, f = [-Math.sin(yaw), -Math.cos(yaw)]; window.home ??= spot ?? [p.pos.x + f[0] * 1.6, p.pos.y, p.pos.z + f[1] * 1.6]; const h = window.home; // facing: yaw 0 looks along -Z
      for (const q of g.npcs) if (q !== n) q.pos.set(h[0], h[1] - 60, h[2]), q.prev.copy(q.pos);
      n.pos.set(h[0], h[1], h[2]); n.prev.copy(n.pos); n.yaw = n.prevYaw = yaw + Math.PI; Object.assign(n.state, { pose: 'stand', speed: 0, lookYaw: 0, lookPitch: 0, alert: 0, torchOn: false });
      const crown = n.model.body.rig.face[1] * 1, eye = p.eyeHeight ?? 1.62; void eye; let k; const put = () => { p.pos.set(h[0] - f[0] * d, h[1], h[2] - f[1] * d); p.prev.copy(p.pos); p.yaw = yaw; p.pitch = 0; p.dead = false; };
      g.extraSpots.length = 0; if (torch) g.extraSpots.push({ pos: new THREE.Vector3(h[0] - f[0] * d + f[1] * 0.25, h[1] + 1.35, h[2] - f[1] * d - f[0] * 0.25), dir: new THREE.Vector3(f[0], 0.06, f[1]).normalize(), color: new THREE.Color(2.4, 2.2, 1.8), angle: 0.42, range: 16 });
      put(); for (let i = 0; i < 40; i++) g.draw(1 / 60, 1); g.cam.updateMatrixWorld(); const v = new THREE.Vector3(h[0], h[1] + crown, h[2]).project(g.cam); const px = 720 / (2 * Math.tan(g.cam.fov * Math.PI / 360) * d); return { x: (v.x + 1) * 640, y: (1 - v.y) * 360, half: px * 0.26, fov: g.cam.fov };
    }, { id, d, torch, spot: X === undefined ? null : [+X, +Y, +Z, +W] });
    const h = Math.min(359, at.half), clip = { x: Math.max(0, Math.min(1280 - 2 * h, at.x - h)), y: Math.max(0, Math.min(720 - 2 * h, at.y - h)), width: 2 * h, height: 2 * h };
    cells.push({ input: await sharp(await pg.screenshot({ clip })).resize(S, S, { kernel: 'nearest' }).composite(c ? [] : [{ input: Buffer.from(`<svg width="${S}" height="24"><rect width="${S}" height="24" fill="#000a"/><text x="6" y="17" fill="#fff" font-size="15" font-family="Helvetica">${id}</text></svg>`), top: 0, left: 0 }]).png().toBuffer(), left: (r % 5) * S, top: 0, r, c });
  }
  const bands = Math.ceil(ids.length / 5); for (const q of cells) q.top = (Math.floor(q.r / 5) * 3 + q.c) * S;
  await sharp({ create: { width: 5 * S, height: bands * 3 * S, channels: 3, background: '#222' } }).composite(cells.map(({ input, left, top }) => ({ input, left, top }))).png().toFile(out); console.log(out, ids.length, 'heads');
} finally { await br.close(); }
