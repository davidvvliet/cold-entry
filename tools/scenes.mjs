// node tools/scenes.mjs <mission id> <scenes.json> <out dir> [--expert] [--every n --count m]   Pictures of a running mission from chosen places, without playing there.
// scenes: [{ "name": "roof", "pos": [x, y, z], "yaw": 90, "pitch": 0, "crouch": false, "js": "code run once with g", "steps": 30 }]. Prints draw calls and triangles of every picture.
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; import { mkdirSync, readFileSync } from 'node:fs';
const [id, file, out] = process.argv.slice(2), has = (k) => process.argv.includes('--' + k), opt = (k, d) => (has(k) ? process.argv[process.argv.indexOf('--' + k) + 1] : d), scenes = JSON.parse(readFileSync(file, 'utf8')); mkdirSync(out, { recursive: true });
await slot('browser', 2);
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}]`, m.text().slice(0, 300)); }); pg.on('pageerror', (e) => console.log('[page]', String(e).slice(0, 400)));
  await pg.goto(`http://localhost:${process.env.PORT ?? 5199}/cold-entry/?auto=${id}&manual=1${has('expert') ? '&expert=1' : ''}`); await pg.waitForFunction(() => window.ce?.game?.level && window.ce.ready !== false, null, { timeout: 120000 }); await pg.waitForTimeout(1500);
  for (const s of scenes) for (let n = 0; n < +opt('count', '1'); n++) {
    const r = await pg.evaluate(({ s, n, every }) => {
      const g = window.ce.game, p = g.player, put = () => { p.pos.set(...s.pos); p.prev.copy(p.pos); p.vel?.set(0, 0, 0); p.yaw = s.yaw * Math.PI / 180; p.pitch = (s.pitch ?? 0) * Math.PI / 180; p.dead = false; if (s.crouch !== undefined) { p.crouchT = s.crouch ? 1 : 0; } };
      g.silent = false; if (n === 0 && s.js) new Function('g', s.js)(g); const k = n === 0 ? s.steps ?? 30 : every; for (let i = 0; i < k; i++) { put(); g.step(1 / 120); if (i % 2) { put(); g.draw(1 / 60, 1); } } put(); for (let i = 0; i < 12; i++) g.draw(1 / 60, 1);
      const pipe = g.pipe, q = pipe.renderer.info.render; return { calls: q.calls, tris: q.triangles, over: g.over?.reason };
    }, { s, n, every: +opt('every', '30') });
    const f = `${out}/${s.name}${+opt('count', '1') > 1 ? '-' + n : ''}.png`; await pg.screenshot({ path: f }); console.log(f, JSON.stringify(r));
  }
} finally { await br.close(); }
