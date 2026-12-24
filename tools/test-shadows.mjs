// node tools/test-shadows.mjs [mission] ["x,y,z,yaw,pitch"] [--save prefix]   Lamp shadows are redrawn only where something has changed (src/core/hd/lamps.ts). While the game runs and doors open and shut, the same moment is drawn with that and with everything redrawn.
import { gpuErrors, refused } from './gpu-errors.mjs'; import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2); let bad = 0; const a = process.argv.slice(2), sv = a.indexOf('--save'), save = sv < 0 ? '' : a.splice(sv, 2)[1];
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: 960, height: 540 } }), errs = gpuErrors(pg); pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto(`http://localhost:${process.env.PORT ?? 5200}/cold-entry/?auto=${a[0] ?? 't0_test'}&manual=1`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
  const r = await pg.evaluate(async ([v, save]) => {
    const { game: g, pipe, picture, setPicture, G, THREE } = window.ce; picture.instant = true; await setPicture('real'); if (picture.error) return { error: picture.error }; const R = pipe.real, q = R.r.backend.device.queue, c = g.cam, D = Math.PI / 180, cv = document.createElement('canvas'); cv.width = 480; cv.height = 270; const x2 = cv.getContext('2d', { willReadFrequently: true }); R.dynamic = false; g.paused = false;
    const at = new THREE.Vector3(v[0], v[1], v[2]), doors = g.level.doors.slice().sort((p, q) => new THREE.Vector3(...p.d.pos).distanceTo(at) - new THREE.Vector3(...q.d.pos).distanceTo(at)).slice(0, 4), home = () => { g.player.place(new THREE.Vector3(v[0], v[1] - 1.62, v[2]), v[3] * D); g.player.pitch = v[4] * D; };
    const show = async () => { c.position.copy(at); c.rotation.set(v[4] * D, v[3] * D, 0, 'YXZ'); c.fov = 65; c.aspect = pipe.width / pipe.height; c.updateProjectionMatrix(); c.updateMatrixWorld(); g.level.frame(); for (const n of g.npcs) n.sync(1); pipe.render(g.level.scene, c); await q.onSubmittedWorkDone(); };
    const grab = async (n) => { for (let i = 0; i < n; i++) await show(); while (R.frame % 32) await show(); pipe.render(g.level.scene, c); x2.drawImage(R.canvas, 0, 0, 480, 270); await q.onSubmittedWorkDone(); return x2.getImageData(0, 0, 480, 270).data; };
    const diff = (a, b) => { let most = 0, s = 0; for (let y = 0; y < 270; y += 18) for (let x = 0; x < 480; x += 20) { let d = 0; for (let j = 0; j < 18; j++) for (let k = 0; k < 20; k++) { const p = ((y + j) * 480 + x + k) * 4 + 1; d += Math.abs(a[p] - b[p]); } d /= 360; s += d; if (d > most) most = d; } return [s / 360, most]; };
    const L = R.lamps, usual = [], ours = [], calls = [0, 0], shots = [], turn = [];
    for (let k = 0; k < 10; k++) {
      for (const [i, d] of doors.entries()) if (k % 4 === 1 + (i & 1)) d.target = 1; else if (k % 4 === 3) d.target = 0;
      L.thrift = true; for (let i = 0; i < (k === 9 ? 130 : 23 + k * 7); i++) { home(); window.ce.advance(1 / 60); await show(); } turn.push(doors.map((d) => +d.angle.toFixed(2)).join('/')); calls[1] += R.stats.calls;
      const t = G.uTime.value, A = await grab(40); if (save) shots.push(cv.toDataURL()); L.thrift = false; const B = await grab(40); if (save) shots.push(cv.toDataURL()); calls[0] += R.stats.calls; const C = await grab(40); G.uTime.value = t; usual.push(diff(B, C)); ours.push(diff(A, B));
    }
    return { usual, ours, calls: calls.map((x) => Math.round(x / 10)), shots, turn, dropped: L.dropped };
  }, [(a[1] ?? '13.7,1.62,4.0,40,-2').split(',').map(Number), save]);
  if (r.error) throw new Error(r.error); if (save) { const fs = await import('node:fs'); r.shots.forEach((s, i) => fs.writeFileSync(`${save}${i >> 1}${i & 1 ? '_all' : ''}.png`, Buffer.from(s.split(',')[1], 'base64'))); }
  const top = (l, k) => Math.max(...l.map((x) => x[k])), wrong = top(r.ours, 0) > top(r.usual, 0) + 0.4 || top(r.ours, 1) > top(r.usual, 1) * 1.5 + 4; if (wrong) bad++; if (refused(errs)) bad++;
  console.log(wrong ? 'FAIL ' : 'ok   ', `draw calls ${r.calls[1]} instead of ${r.calls[0]}; difference of 255, whole picture / worst spot: twice the same ${top(r.usual, 0).toFixed(2)} / ${top(r.usual, 1).toFixed(2)}, with and without ${top(r.ours, 0).toFixed(2)} / ${top(r.ours, 1).toFixed(2)}`); console.log('      by moment', r.ours.map((x, i) => x.map((y) => y.toFixed(1)).join('/') + ' (doors ' + r.turn[i] + ')').join('  '));
} finally { await br.close(); } process.exitCode = bad ? 1 : 0;
