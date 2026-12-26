// Is everything a level holds prepared for the realistic picture once loading is over? No play, no way to go: every mesh of the level is looked up among what the renderer has already drawn, also what is
// hidden, far away or not yet there in any copy. A mesh that is missing here costs a pause of up to 45 ms when it first comes into view.
//   node tools/test-ready.mjs [mission …]      PORT: a running server
import { chromium } from 'playwright';
import { slot } from './slot.mjs';
const ids = process.argv.slice(2), port = process.env.PORT ?? 5200; if (!ids.length) ids.push('m6_express'); await slot('browser', 2);
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] });
try {
  for (const id of ids) {
    const pg = await br.newPage({ viewport: { width: 640, height: 360 } }); pg.on('pageerror', (e) => console.log(String(e))); await pg.goto(`http://localhost:${port}/cold-entry/?auto=${id}&manual=1&classic=1`); await pg.waitForFunction('window.ready', null, { timeout: 240000 });
    const r = await pg.evaluate(async () => {
      const { game: g, pipe, picture, setPicture } = window.ce; picture.instant = true; await setPicture('real'); const R = pipe.real, have = new Set(), all = [], miss = {};
      for (const q of R.r._objects._renderObjects) if (q.pipeline || q.getNodeBuilderState) have.add(q.object);
      const need = (o, from, name) => { all.push(o); if (!have.has(o)) { const k = `${from} ${name}`; miss[k] = (miss[k] ?? 0) + 1; } }, kinds = R.many_?.kinds ?? new Map();
      const walk = (o) => { const u = o.userData; if (u.classicOnly || u.person || u.crowd || u.hdRing || u.hdOwn) return; if (u.prop && (u.hdProp || o.hdProp)) return; if (u.hdMany && kinds.get(u.hdMany)) return; if (u.hdTwin) return; if (o.isMesh && o.material?.userData?.ps) need(o, 'moved by the level:', `${o.name || o.parent?.name || '?'} ${((q) => q.key ?? (typeof q.tex === 'string' ? q.tex : 'drawn picture'))(o.material.userData.ps)}${o.parent?.name || o.parent?.parent?.name ? ' in ' + (o.parent.name || o.parent.parent.name) : ''}`); o.children.forEach(walk); }; walk(g.level.scene);
      for (const K of kinds.values()) if (K) for (const row of K.rows) for (const p of row) for (const l of p.g.lods) for (const q of l) need(q.mesh, 'running past:', q.mesh.material.name);
      for (const p of R.hl?.props ?? []) p.lods.forEach((l, i) => l.forEach((q) => need(q.mesh, `placed thing, size ${i}:`, q.mesh.material.name)));
      return { all: all.length, miss, err: picture.error };
    });
    if (r.err) { console.log(`${id}: cannot be shown: ${r.err}`); process.exitCode = 1; await pg.close(); continue; } const n = Object.values(r.miss).reduce((a, b) => a + b, 0); console.log(`${id}: ${r.all} meshes, ${n} not prepared`); for (const [k, v] of Object.entries(r.miss).sort((a, b) => b[1] - a[1]).slice(0, 40)) console.log(`  ${String(v).padStart(4)}x ${k}`); if (n) process.exitCode = 1; await pg.close();
  }
} finally { await br.close(); }
