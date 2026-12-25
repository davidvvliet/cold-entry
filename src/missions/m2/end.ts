/** What the dead station is good for: two aircraft come in from the sea, low over the ridge, and nobody sees them. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { MeshBuilder } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import { audio } from '../../audio/audio';
import type { Storm } from './storm';

type Jet = { o: THREE.Group; from: THREE.Vector3; at: number; h: ReturnType<Game['sound']> | null };
/** metres a second, and the way they fly: in over his head, out over the dish */ const V = 118, DIR = new THREE.Vector3(-0.62, 0.02, -0.78).normalize(), OUT = -140;
/** Both wait under the ground, so that every picture has their materials ready. Fifteen metres long, swept wings, two tails. */
export function aircraft(g: Game): Jet[] {
  const make = (b: MeshBuilder) => {
    const K = 'hull_black', o = { tess: 9 }; b.box(K, [1.5, 1.2, 9], [0, 0, 0.5], o); b.cyl(K, 0.62, 0.06, 4.4, [0, 0.05, -6.1], { seg: 8, rot: [-Math.PI / 2, 0, 0] }); b.box(K, [0.8, 0.7, 2.2], [0, 0.7, -2.6], o);
    for (const s of [-1, 1]) {
      const wing = (y: number, x0: number, x1: number, a: number, c: number, d: number, e: number) => { const q = [[s * x0, y, a], [s * x1, y, c], [s * x1, y, d], [s * x0, y, e]] as [number, number, number][]; b.quad(K, q[0], q[1], q[2], q[3], o); b.quad(K, q[3], q[2], q[1], q[0], o); };
      wing(0.1, 0.7, 5.2, -1.6, 2.6, 4.1, 3.4); wing(0, 0.7, 2.9, 4.4, 6.4, 7.4, 6.6); const f = [[s * 0.95, 0.4, 2.8], [s * 1.5, 2.9, 5.4], [s * 1.5, 2.9, 6.6], [s * 0.95, 0.4, 6]] as [number, number, number][]; b.quad(K, f[0], f[1], f[2], f[3], o); b.quad(K, f[3], f[2], f[1], f[0], o);
      b.cyl(K, 0.5, 0.5, 3, [s * 0.6, -0.05, 5.4], { seg: 10, rot: [Math.PI / 2, 0, 0] }); b.quad('glow_sodium#add', [s * 0.6 - 1.1, -1.15, 7], [s * 0.6 + 1.1, -1.15, 7], [s * 0.6 + 1.1, 1.05, 7], [s * 0.6 - 1.1, 1.05, 7], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], tint: 2.4 });
    }
  };
  return [0, 1].map((i) => { const b = new MeshBuilder(); make(b); const o = toDynamic(b, make); o.position.set(40, -70, 30 + i * 12); o.rotation.order = 'YXZ'; o.rotation.y = Math.atan2(-DIR.x, -DIR.z); g.level.scene.add(o); return { o, from: new THREE.Vector3(i ? 30 : 46, i ? 40 : 33, i ? 38 : 34), at: i ? 3.05 : 2.35, h: null }; });
}
/** A jet from noise: the roar underneath, the tearing on top, and the crackle that only comes from something very loud. */
const jetNoise = (x: Float32Array, r: number) => {
  let a = 0, b = 0, c = 0, e = 0, s = 7; const n = x.length, k1 = 1 - Math.exp(-2 * Math.PI * 95 / r), k2 = 1 - Math.exp(-2 * Math.PI * 620 / r), k3 = 1 - Math.exp(-2 * Math.PI * 3200 / r); let top = 0;
  for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; const w = s / 2147483648; a += (w - a) * k1; b += (w - b) * k2; c += (w - c) * k3; if ((s & 0x7ff) === 0) e = 1; e *= 0.985; const t = i / n, v = a * 5 + b * 1.5 + (c - b) * 0.55 * (1 + e * 1.8) * (0.8 + 0.2 * Math.sin(i / r * 41)); x[i] = v * Math.min(1, t / 0.12) * Math.min(1, (1 - t) / 0.35); top = Math.max(top, Math.abs(x[i])); }
  for (let i = 0; i < n; i++) x[i] *= 0.92 / top;
};
export function overhead(g: Game, storm: Storm, jets: Jet[], reason: string) {
  const p = new THREE.Vector3(), q = new THREE.Vector3(), where = (j: Jet, t: number, o: THREE.Vector3) => o.copy(j.from).addScaledVector(DIR, (t - j.at) * V);
  audio.make('jet', { gain: 0.9, bus: 'sfx', ref: 42, max: 2000, pv: 0, gv: 0 }, 6, jetNoise);
  g.last(6, (t, _dt, s) => {
    s.view([[58.4, 2.3, 53.2], [58.0, 2.1, 53.6]], [[40, 9.5, 28], [31, 15, 16]], 74);
// lightning: once for the dark station alone, then behind each of the two
    for (const q of [0.45, 2.42, 3.12]) s.at(q, () => { const T = (g.vars.T as number) + 0.02; g.vars.storm = { flash: T, roll: T + 1.45, n: storm.s.n + 1, dir: storm.s.dir }; });
    for (const j of jets) {
      if ((t - j.at) * V > OUT) { j.o.position.copy(where(j, t, p)); j.o.rotation.z = 0.12 * Math.sin(t * 1.3 + j.at); j.o.updateMatrixWorld(true); }
      // its sound comes from where it was when that sound left it
      const d = where(j, t, p).distanceTo(s.pos); where(j, t - d / 340, q); s.at(j.at - 1.5, () => { j.h = g.sound('jet', q, 1, { occlude: false }); }); j.h?.setPos(q); j.h?.setRate(1.12 - 0.3 * Math.min(1, Math.max(0, (t - j.at - 0.1) / 0.9)), 0.05);
    }
  }, reason);
}
