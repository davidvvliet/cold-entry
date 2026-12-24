// node tools/test-left.mjs   A left-handed man is a right-handed one turned round in his movements only. For every outfit and pose: the same man, right-handed in this world and left-handed in the looking-glass world, must match joint by joint;
// and he must not be a mirrored mesh, for that would turn his sash, buttons and lapels to the wrong side and give him away.
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2); let bad = 1;
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const pg = await br.newPage(); pg.on('pageerror', (e) => console.log('[pageerror]', e.message)); await pg.goto(`http://localhost:${process.env.PORT ?? 5199}/cold-entry/?auto=t0_test&manual=1&classic=1`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
  const r = await pg.evaluate(async (SEED) => {
    const { CharacterModel, OUTFITS, POSES, charactersReady } = await import('/cold-entry/src/actors/characterModel.ts'), { BONES } = await import('/cold-entry/src/actors/charRig.ts'); await charactersReady();
    const other = BONES.map((n) => { const i = BONES.indexOf(n.slice(0, -1) + (n.endsWith('L') ? 'R' : 'L')); return i < 0 ? BONES.indexOf(n) : i; }), out = { runs: 0, worstMm: 0, worstTurn: 0, where: '', mirrored: 0, geometry: 0, look: 0, /** joint by joint without the looking-glass: must be far apart, or this test sees nothing */ apartMm: 0, fall: { right: [9, -9], left: [9, -9] }, lost: 0, /** what he holds, mm */ held: 0, things: 0 };
    const run = (look, pose, alert) => {
      const a = new CharacterModel({ ...look, seed: 71 }), b = new CharacterModel({ ...look, seed: 71, left: true }), s = { speed: 0, strafe: 0, pose, lookYaw: 0, lookPitch: 0, alert, aimPitch: 0 }; let x = 3, z = -2, yaw = 0.7; out.runs++;
      for (let i = 0; i < 420; i++) { // stand or pose, walk an arc looking aside, stand again
        const go = i > 150 && i < 330; s.speed = go ? 1.3 : 0; s.strafe = go && i > 260 ? 0.4 : 0; s.lookYaw = Math.sin(i * 0.03) * 0.6; s.torchOn = i > 60; if (go) yaw += 0.012; const c = Math.cos(yaw), q = Math.sin(yaw); x += (-q * s.speed + c * s.strafe) / 60; z += (-c * s.speed - q * s.strafe) / 60;
        a.group.position.set(x, 0, z); a.group.rotation.y = yaw; b.group.position.set(-x, 0, z); b.group.rotation.y = -yaw; if (i === 200) { a.flinch(0.8); b.flinch(-0.8); } if (i === 90 || i === 270) { a.cough(); b.cough(); } a.update(1 / 60, s); b.update(1 / 60, { ...s, lookYaw: -s.lookYaw, strafe: -s.strafe });
        const A = a.joints, C = b.joints; for (let k = 0; k < BONES.length; k++) { const p = A.P[k], o = C.P[other[k]], u = A.O[k], v = C.O[other[k]], d = Math.hypot(p.x + o.x, p.y - o.y, p.z - o.z) * 1000, t = 1 - Math.abs(u.x * v.x - u.y * v.y - u.z * v.z + u.w * v.w); if (d > out.worstMm) { out.worstMm = d; out.where = `${look.outfit} ${pose} ${BONES[k]} at step ${i}`; } out.worstTurn = Math.max(out.worstTurn, t); const w = C.P[k]; out.apartMm = Math.max(out.apartMm, Math.hypot(p.x - w.x, p.y - w.y, p.z - w.z) * 1000); }
        for (const w of ['gun', 'torch', 'prop']) { const u = a[w], v = b[w]; if (!u !== !v) out.held = 1e3; if (!u || !v || (w === 'torch' && !u.visible)) continue; out.things++; out.held = Math.max(out.held, Math.hypot(u.position.x + v.position.x, u.position.y - v.position.y, u.position.z - v.position.z) * 1000, (1 - Math.abs(u.quaternion.x * v.quaternion.x - u.quaternion.y * v.quaternion.y - u.quaternion.z * v.quaternion.z + u.quaternion.w * v.quaternion.w)) * 1e6); } // cup, fork, gun
      }
      a.group.updateMatrixWorld(true); b.group.updateMatrixWorld(true); if (b.group.matrixWorld.determinant() < 0) out.mirrored++; a.meshes.forEach((m, i) => { if (m.geometry !== b.meshes[i].geometry) out.geometry++; }); // the very same clothes
      { const e = b.eyeForward(), f = a.eyeForward(); out.look = Math.max(out.look, Math.hypot(e.x + f.x, e.y - f.y, e.z - f.z)); }
      const dice = Math.random; for (const [who, n] of [['right', a], ['left', b]]) { let q = out.runs * 7919 + SEED; Math.random = () => { q = (q + 0x6d2b79f5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; /* both fall with the same dice, or the test fails now and then by chance */ n.die(alert ? 'chest' : 'choke', 0.9); for (let i = 0; i < 400; i++) n.update(1 / 60, s); const f = out.fall[who]; for (const p of n.joints.P) { if (!(p.lengthSq() < 9)) out.lost++; f[0] = Math.min(f[0], p.y); f[1] = Math.max(f[1], p.y); } } Math.random = dice;
      a.dispose(); b.dispose();
    };
    for (const pose of POSES) run({ outfit: 'king', face: 1, weapon: 'none' }, pose, 0);
    for (const outfit of OUTFITS) run({ outfit, weapon: 'none' }, 'stand', 0); for (const weapon of ['mp5', 'akms', 'p1', 'uzi']) for (const alert of [0, 1]) run({ outfit: 'office_guard', weapon, torch: true }, 'stand', alert);
    return out;
  }, +(process.env.SEED ?? 1));
  console.log(JSON.stringify(r)); bad = +(r.worstMm > 0.01 || r.worstTurn > 1e-6 || r.look > 1e-5 || r.mirrored || r.geometry || r.lost || r.held > 0.01 || !r.things || r.apartMm < 100 || r.fall.left[0] < Math.min(-0.2, r.fall.right[0] - 0.05) || r.fall.left[1] > Math.max(0.7, r.fall.right[1] + 0.1));
} finally { await br.close(); } process.exitCode = bad;
