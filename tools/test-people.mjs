// node tools/test-people.mjs <mission>   Every person the eye has a clear line to must be handed to the realistic renderer, not left out as hidden. It checks the draw list, not the pixels.
import { gpuErrors, refused } from './gpu-errors.mjs'; import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2); const id = process.argv[2] ?? 'm2_thunder';
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] }); let bad = 0;
try {
  const pg = await br.newPage({ viewport: { width: 960, height: 540 } }); const errs = gpuErrors(pg); await pg.goto(`http://localhost:${process.env.PORT ?? 5200}/cold-entry/?auto=${id}&manual=1&classic=1${process.env.Q ?? ''}`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
  const r = await pg.evaluate(async () => {
    const { game: g, pipe, picture, setPicture, THREE } = window.ce; picture.instant = true; await setPicture('real'); const c = g.cam, R = pipe.real, out = [], wait = async () => { await R.r.backend.device.queue.onSubmittedWorkDone(); await new Promise((r) => setTimeout(r, 6)); };
    const one = async () => { c.updateProjectionMatrix(); c.updateMatrixWorld(); for (const n of g.npcs) { n.sync(1); n.model.update(1 / 60, n.state); } g.level.frame(); pipe.render(g.level.scene, c); await wait(); };
    const drawn = (n) => { let k = 0; const s = new Set(); n.model.group.traverse((o) => { if ((o.isSkinnedMesh)) s.add(o); }); for (const m of R.people.dress(n.model)?.solid ?? []) s.add(m); /* his realistic body, or the classic one: a gun alone is not a man */ for (const o of R.S.solid.children) if (s.has(o)) k++; return k; };
    const look = async (n, d, a, h) => { const p = n.pos, t = new THREE.Vector3(p.x, p.y + 1.1, p.z), e = new THREE.Vector3(p.x + Math.sin(a) * d, p.y + h, p.z + Math.cos(a) * d), to = t.clone().sub(e), L = to.length(); if (!g.level.b.isAir([e.x, e.y, e.z]) || g.level.physics.ray('bullet', e, to.clone().normalize(), L - 0.6)) return; c.fov = 65; c.aspect = pipe.width / pipe.height; c.position.copy(e); c.up.set(0, 1, 0); c.lookAt(t); for (let i = 0; i < 9; i++) await one(); out.push({ n: g.npcs.indexOf(n), d, a: +a.toFixed(1), drawn: drawn(n), at: e.toArray().map((x) => +x.toFixed(1)) }); };
    // first from a distance, then straight on to the next man, so the remembered depth is as wrong as it can be
    for (const n of g.npcs) for (const [d, h] of [[2.5, 1.6], [7, 1.9], [16, 2.4]]) for (let k = 0; k < 3; k++) await look(n, d, k * 2.1 + d, h);
    return out;
  });
  bad = r.filter((q) => !q.drawn).length; console.log(`${r.length} clear lines to people, ${bad} not drawn`); for (const q of r.filter((q) => !q.drawn).slice(0, 10)) console.log('  FAIL', JSON.stringify(q));
  if (refused(errs)) bad++;
} finally { await br.close(); } process.exit(bad ? 1 : 0);
