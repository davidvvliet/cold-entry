/**
 * What a canal at night lives on: lit windows and lamps lying in the water as broken streaks that run towards whoever looks.
 * Every light has its mirror point between him and itself; round it lie short dashes across the line of sight, and the swell pushes them about.
 * One mesh, one draw call, a few hundred triangles. Nothing here belongs to the baked level, so the light file does not know about it.
 */
import * as THREE from 'three';
import type { Game } from '../../game';
import { MeshBuilder, type V3 } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import { psMaterial } from '../../core/psmaterial';
import { FZ, LANTERNS, LIGHTS, WL, type Gleam } from './canal';
import { T } from './kit';

const DASH = 9, FAR = 46;

export function shine(g: Game) {
  lanterns(g);
  const all: Gleam[] = [...LIGHTS, ...LANTERNS.map(([x, y, z]) => ({ x, y: y + 0.2, z, w: 0.34, k: 1.5 }))], n = all.length * DASH; if (!n) return;
  const pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), uv = new Float32Array(n * 8), idx: number[] = [];
  for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) nor[i * 12 + k * 3 + 1] = 1; uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); const o = i * 4; idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const geo = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3); P.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', P); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = psMaterial({ tex: 'light_glow', add: true, light: 'dynamic', depthWrite: false, double: true, glow: 1, color: '#ffa850', opacity: 1 }), mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.userData.classicOnly = true; mesh.userData.gleams = [...LIGHTS]; /* the realistic water mirrors lamps by itself and gets the windows from this list */ g.level.scene.add(mesh);
  g.every(1 / 60, () => {
    const p = g.player.pos, near = p.z < -13 && p.y < 1; mesh.visible = near; if (!near) return;
    const ey = Math.max(0.5, p.y + 1.6 - WL), t = g.time; let q = 0;
    for (const [i, l] of all.entries()) {
      const dx = l.x - p.x, dz = l.z - p.z, L = Math.hypot(dx, dz), h = l.y - WL, ux = dx / L, uz = dz / L, mid = ey / (ey + h);
      for (let k = 0; k < DASH; k++, q += 12) {
        if (L > FAR || L < 1.2) { pos.fill(0, q, q + 12); continue; }
        // from a good way before the mirror point to a little behind it, thinning out at both ends
        const f = (k + 0.5) / DASH, s = mid + (f - 0.62) * Math.min(0.5, 0.2 + h * 0.035), d = Math.min(0.97, Math.max(0.06, s)) * L, fade = Math.sin(Math.PI * (0.12 + f * 0.8)), roll = Math.sin(t * (1.1 + (k % 3) * 0.37) + k * 2.4 + i * 1.7), w = (l.w * 0.75 + d * 0.022) * fade * (0.85 + 0.25 * roll) * l.k, a = (0.1 + d * 0.034) * (0.75 + 0.35 * Math.sin(t * 1.9 + k * 1.3 + i)), o = roll * (0.05 + d * 0.008), cx = p.x + ux * d - uz * o, cz = p.z + uz * d + ux * o, y = WL + 0.025;
        pos[q] = cx + uz * w - ux * a; pos[q + 1] = y; pos[q + 2] = cz - ux * w - uz * a; pos[q + 3] = cx - uz * w - ux * a; pos[q + 4] = y; pos[q + 5] = cz + ux * w - uz * a;
        pos[q + 6] = cx - uz * w + ux * a; pos[q + 7] = y; pos[q + 8] = cz + ux * w + uz * a; pos[q + 9] = cx + uz * w + ux * a; pos[q + 10] = y; pos[q + 11] = cz - ux * w + uz * a;
      }
    }
    P.needsUpdate = true;
  }, 0);
}

/** The lamps beside the gate: six panes of lead glass with light behind them, in an iron frame. They cover the plain body the level has. */
function lanterns(g: Game) {
  const fn = (b: MeshBuilder) => { const glass = T('canal_window_lit', 'candle_wax') + '#glow1.25#two'; for (const [x, y, z] of LANTERNS) { const r0 = 0.122, r1 = 0.198, P = (i: number, r: number, h: number): V3 => [x + Math.cos(i * Math.PI / 3) * r, y + h, z + Math.sin(i * Math.PI / 3) * r]; for (let i = 0; i < 6; i++) { b.quad(glass, P(i, r0, -0.01), P(i + 1, r0, -0.01), P(i + 1, r1, 0.4), P(i, r1, 0.4), { uv: [[0.1, 0.1], [0.6, 0.1], [0.6, 0.6], [0.1, 0.6]] }); b.tube('suit_black', [P(i, r0 + 0.004, -0.02), P(i, r1 + 0.004, 0.41)], 0.009, { seg: 4 }); for (const [r, h] of [[r0 + 0.004, -0.01], [r1 + 0.004, 0.4], [(r0 + r1) / 2 + 0.003, 0.2]] as const) b.tube('suit_black', [P(i, r, h), P(i + 1, r, h)], 0.007, { seg: 4 }); } b.lathe('suit_black', [[0.001, -0.1], [0.03, -0.07], [0.02, -0.045], [r0, -0.01]], [x, y, z], { seg: 6 }); } }, b = new MeshBuilder(); fn(b); const o = toDynamic(b, fn); g.level.scene.add(o); g.level.lightObj(o, new THREE.Vector3(-11.1, 0.4, FZ - 1.4));
}
