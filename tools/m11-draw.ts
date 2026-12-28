/** A sheet of pictures of the grey cargo hold without a browser: the live game of tools/sim.ts, its scene drawn on the processor in average colours and plain light. Run as t1-check.ts is: q.sheet({ Game, ... }, 'out.png'). It shows places, postures, hose and bag; it says nothing about light. */
import * as THREE from 'three';
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import type { Game } from '../src/game';
import { GRILLES, KEEL, OUTSIDE } from '../src/missions/m11/plan';
import type { Air } from '../src/missions/m11/air';
import type { Load } from '../src/missions/m11/load';
import type { Man } from '../src/missions/m11/men';

const q0 = new THREE.Vector3(), q1 = new THREE.Vector3(), M4 = new THREE.Matrix4();
type Any = any; const T = () => (globalThis as Any).t1 as { air: Air; load: Load; men: Man[] }, W = 640, H = 360, colours = new Map<string, number[]>();
async function colour(tex: string) { let c = colours.get(tex); if (!c) { const f = `public/tex/${tex}.png`; c = existsSync(f) ? [...await sharp(f).removeAlpha().resize(1, 1).raw().toBuffer()] : [150, 150, 150]; colours.set(tex, c); } return c; }
interface View { cam: [number, number, number, number, number]; label: string; fov?: number; /** nothing above this height is drawn */ cut?: number }
async function shot(g: Game, v: View): Promise<Buffer> {
  const [cx, cy, cz, yaw, pitch] = v.cam, a = yaw * Math.PI / 180, e = pitch * Math.PI / 180, F = W / 2 / Math.tan((v.fov ?? 74) / 2 * Math.PI / 180), im = Buffer.alloc(W * H * 3, 14), depth = new Float32Array(W * H), p = new THREE.Vector3(), meshes: THREE.Mesh[] = [];
  g.level.scene.updateMatrixWorld(true); g.level.scene.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).geometry?.getAttribute('position')) meshes.push(o as THREE.Mesh); });
  for (const m of meshes) {
    const mt = m.material as Any; if (Array.isArray(mt) || mt.visible === false || mt.transparent) continue; const ps = mt.userData?.ps ?? {}, tex = String(ps.tex ?? ps.key ?? '').split('#')[0]; if (/^sky|blob|shadow/.test(tex)) continue; const rgb = await colour(tex || 'none'), geo = m.geometry, pos = geo.getAttribute('position'), idx = geo.index, sk = m as THREE.SkinnedMesh, N = pos.count, P = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { p.fromBufferAttribute(pos as THREE.BufferAttribute, i); if (sk.isSkinnedMesh) { /* the model writes its bones' matrices itself */ const si = geo.getAttribute('skinIndex'), sw = geo.getAttribute('skinWeight'), bm = sk.skeleton.boneMatrices as Float32Array; q0.set(0, 0, 0); for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (w) q0.addScaledVector(q1.copy(p).applyMatrix4(M4.fromArray(bm, si.getComponent(i, j) * 16)), w); } p.copy(q0); } p.applyMatrix4(m.matrixWorld); P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; }
    const n = idx ? idx.count : N; for (let i = 0; i < n; i += 3) {
      const t = [0, 1, 2].map((j) => (idx ? idx.getX(i + j) : i + j) * 3).map((o) => [P[o], P[o + 1], P[o + 2]]), [A, B, C] = t; if (v.cut !== undefined && Math.max(A[1], B[1], C[1]) > v.cut) continue;
      const u = B.map((q, j) => q - A[j]), w = C.map((q, j) => q - A[j]), nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...nn); if (l < 1e-9) continue; if ((nn[0] * (cx - A[0]) + nn[1] * (cy - A[1]) + nn[2] * (cz - A[2])) <= 0 && mt.side !== THREE.DoubleSide) continue;
      const vw = t.map(([x0, y0, z0]) => { const x = x0 - cx, y = y0 - cy, z = z0 - cz, f = -x * Math.sin(a) - z * Math.cos(a); return [x * Math.cos(a) - z * Math.sin(a), y * Math.cos(e) - f * Math.sin(e), f * Math.cos(e) + y * Math.sin(e)]; }), poly: number[][] = [];
      for (let j = 0; j < 3; j++) { const a0 = vw[j], b0 = vw[(j + 1) % 3]; if (a0[2] > 0.05) poly.push(a0); if (a0[2] > 0.05 !== b0[2] > 0.05) { const k = (0.05 - a0[2]) / (b0[2] - a0[2]); poly.push(a0.map((s, q) => s + (b0[q] - s) * k)); } } if (poly.length < 3) continue;
      const y = nn[1] / l, lit = 0.55 + 0.4 * Math.max(0, y) + 0.45 * Math.abs(nn[0] / l * 0.5 + nn[2] / l * 0.8), dim = Math.max(0.45, 1 - Math.hypot(A[0] - cx, A[2] - cz) * 0.018), col = rgb.map((q) => Math.min(255, (q * 1.25 + 14) * lit * (v.cut ? 1 : dim))), s = poly.map((q) => [W / 2 + q[0] / q[2] * F, H / 2 - q[1] / q[2] * F, 1 / q[2]]);
      for (let k = 1; k < s.length - 1; k++) { const a1 = s[0], b1 = s[k], c1 = s[k + 1], d = (b1[1] - c1[1]) * (a1[0] - c1[0]) + (c1[0] - b1[0]) * (a1[1] - c1[1]); if (Math.abs(d) < 1e-9) continue; const x0 = Math.max(0, Math.floor(Math.min(a1[0], b1[0], c1[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(a1[0], b1[0], c1[0]))), y0 = Math.max(0, Math.floor(Math.min(a1[1], b1[1], c1[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(a1[1], b1[1], c1[1])));
        for (let yy = y0; yy <= y1; yy++) for (let x = x0; x <= x1; x++) { const g1 = ((b1[1] - c1[1]) * (x - c1[0]) + (c1[0] - b1[0]) * (yy - c1[1])) / d, h1 = ((c1[1] - a1[1]) * (x - c1[0]) + (a1[0] - c1[0]) * (yy - c1[1])) / d; if (g1 < 0 || h1 < 0 || g1 + h1 > 1) continue; const z = g1 * a1[2] + h1 * b1[2] + (1 - g1 - h1) * c1[2], o = yy * W + x; if (z > depth[o]) { depth[o] = z; im[o * 3] = col[0]; im[o * 3 + 1] = col[1]; im[o * 3 + 2] = col[2]; } } }
    }
  }
  const text = `<svg width="${W}" height="${H}"><rect y="${H - 26}" width="${W}" height="26" fill="#000" opacity=".72"/><text x="10" y="${H - 8}" font-family="Helvetica" font-size="15" fill="#fff">${v.label.replace(/&/g, '&amp;')}</text></svg>`;
  return sharp(im, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: Buffer.from(text) }]).png().toBuffer();
}
export async function sheet(c: Any, out: string) {
  (globalThis as Any).t1show = true; const g = new c.Game(c.pipe, c.input, c.m, c.skill) as Game; await g.load(() => { /* no bar */ }); g.silent = true; g.begin(null); let n = 0; const run = (s: number) => { for (let t = 0; t < s; t += 1 / 60) { g.step(1 / 120); g.step(1 / 120); if ((n++ & 1) === 0) for (const q of g.npcs) { q.sync(1); q.model.update(1 / 30, q.state); } } };
  const { air, load, men } = T(), a = air.c, tiles: Buffer[] = [], add = async (v: View) => { tiles.push(await shot(g, v)); }, until = (f: () => boolean, max = 90) => { for (let i = 0; i < max * 10 && !f(); i++) run(0.1); }, hm = () => `fore ${(a.fore / 1000).toFixed(1)} km, aft ${(a.aft / 1000).toFixed(1)} km`, [H1, O1] = men, away = () => { g.player.place(new THREE.Vector3(KEEL.x0, KEEL.y, 0), 0); g.input.crouchOn = true; };
  const eye: View['cam'] = [30.9, 0.8, -1.25, 86, 2]; run(1); await add({ cam: eye, label: 'First look, from behind the crate', fov: 72 }); until(() => H1.s.mask === 'fetch', 20); run(0.8); await add({ cam: eye, label: 'The bell: Hadek runs to the socket', fov: 72 }); until(() => H1.n.pos.x > 26.2, 20); run(0.4); await add({ cam: eye, label: `The hose stops him, ${hm()}`, fov: 72 });
  away(); until(() => !a.show, 80); run(20); await add({ cam: [24.8, 31, 0, 0, -90], label: 'Plan, ceiling off: nose left, tail right', fov: 52, cut: 3.0 }); await add({ cam: [31.6, 0.42, 1.55, 68, -2], label: 'Standing in the open hole: boots under the loads', fov: 72 }); await add({ cam: [28.6, KEEL.y + 0.75, 0, -90, 2], label: 'Crawl, looking aft: red pipe, yellow frames under the grilles', fov: 72 });
  air.turn('aft', 3); until(() => men.filter((m) => !m.inside).every((m) => m.s.mask === 'hose'), 90); run(4); await add({ cam: [30.6, 3.1, 1.7, 62, -12], label: `Cargo bay from aft, ${hm()}` });
  a.fore = a.aft = 2400; a.set = { fore: 1, aft: 1 }; run(1); until(() => men.every((m) => m.inside || m.n.pos.x < 20.4), 90); air.door('md'); run(3); air.turn('fore', 0); air.turn('aft', 3); run(40); await add({ cam: [24.4, 1.65, 1.6, 78, -4], label: `Middle door down, ${hm()}` });
  a.aft = OUTSIDE; run(0.5); air.door('rd'); run(3); load.s.chains = false; load.s.at = 'mat'; load.s.to = 'tail'; load.s.f = 0.3; (load as Any).set(); run(0.2); await add({ cam: [27.6, 1.65, 0.9, -80, -8], label: 'Rear door up, crate on its way through' });
  const C = 3, R = Math.ceil(tiles.length / C); await sharp({ create: { width: W * C, height: H * R, channels: 3, background: '#000' } }).composite(tiles.map((input, i) => ({ input, left: i % C * W, top: Math.floor(i / C) * H }))).png().toFile(out); return `${out}: ${tiles.length} pictures`;
}
