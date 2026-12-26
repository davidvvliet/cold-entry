/** The drowned church, as one sees it from the winch: a boatmen's lantern under the bell from the first minute; white water where the moving lake cuts the walls; and when the lake comes back it takes the candles first, then the lantern, the bell last. The colonel gets as far as the breach: there he hangs at the wall in the edge of the floodlight, his torch on the dam, and goes under. */
import * as THREE from 'three';
import { DT, type Game } from '../../game';
import type { Npc } from '../../actors/npc';
import { BREACH, HOLDS, LAKE_RATE } from './plan';
import type { Water } from './water';

const X0 = -14, Z0 = -28, W = 29, D = 25, RES = 0.125, FW = W / RES, FH = D / RES;
/** How far every point of the lake near the church is from a wall at this height: 0 to 1 m. */
function shores(g: Game, y: number) {
  const b = g.level.b, d = new Float32Array(FW * FH), P: [number, number, number] = [0, y, 0]; for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { P[0] = X0 + (i + 0.5) * RES; P[2] = Z0 + (j + 0.5) * RES; d[j * FW + i] = b.isAir(P) ? 99 : 0; }
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= FW || j >= FH ? 99 : d[j * FW + i]); for (const s of [1, -1]) for (let n = 0; n < FW * FH; n++) { const k = s > 0 ? n : FW * FH - 1 - n, i = k % FW, j = (k - i) / FW; if (d[k]) d[k] = Math.min(d[k], at(i - s, j) + 1, at(i, j - s) + 1, at(i - s, j - s) + 1.41, at(i + s, j - s) + 1.41); }
  const px = new Uint8Array(FW * FH); for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) px[j * FW + i] = i < 2 || j < 2 || i > FW - 3 || j > FH - 3 ? 255 : Math.min(255, d[j * FW + i] * RES * 255); // the rim is open water: the texture is held there for the whole lake
  const t = new THREE.DataTexture(px, FW, FH, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

/** Out of his depth: the water carries him up the wall, he goes under and comes up again, and at the end he does not. */
function hang(g: Game, w: Water, o: Npc) {
  const v = g.vars; let said = 0, beat = 0, star = 0; const eye = new THREE.Vector3(), dir = new THREE.Vector3();
  g.every(DT, () => {
    if (!v.caught || o.dead) { said = v.hangs = 0; return; } const y = v.lake as number, t = v.wet as number ?? 0; if (!said) { said = 1; g.say(o, 'guard_alert', 1.2); }
    if (y - BREACH[1] < 1.35) return; v.hangs = y; const end = Math.max(0, t - HOLDS + 1.6), at = o.d.route[0].p as [number, number, number];
    o.pos.y = Math.max(BREACH[1], y - 1.08 + 0.05 * Math.sin(t * 5) - 0.34 * Math.max(0, Math.sin(t * 1.5 - 0.6)) ** 2 - end * end * 0.6); at[1] = o.pos.y; o.d.route[0].yaw = -147 + 16 * Math.sin(t * 2.6); o.state.torchOn = true;
    /* who looks into a torch sees a star, however far off */ if ((star -= DT) < 0 && o.pos.y + 1.2 > y - 0.1) { star = 0.09; o.model.torchPose(eye, dir); const to = g.cam.position.clone().sub(eye).normalize(), k = Math.max(0, to.dot(dir)) ** 3; if (k > 0.05) g.fx.puff('spark', eye.addScaledVector(to, 0.3), dir.set(0, 0, 0), 0.9 + 1.2 * k, 0.16, { op: 0.45 + 0.55 * k, add: true, glow: 1, grow: 0 }); }
    if (t > said * 2.6) { said++; if (end === 0) g.say(o, said % 2 ? 'guard_alert' : 'guard_pain', 1.3); }
    if ((beat -= DT) < 0) { beat = 0.45 + Math.random() * 0.3; const p = new THREE.Vector3(o.pos.x, y + 0.05, o.pos.z); w.ring(p.x, p.z, 0.8); g.sound('water_splash', p, 0.7, { ref: 6 }); for (let i = 0; i < 3; i++) g.fx.puff('smoke_puff', p, new THREE.Vector3((Math.random() - 0.5) * 1.6, 1.4 + Math.random(), (Math.random() - 0.5) * 1.6), 0.42, 0.6, { op: 0.8, grow: 2, g: 5, glow: 0.12 }); }
  });
  g.on('kill', (n) => { if (n !== o || !v.caught) return; for (let i = 0; i < 5; i++) g.after(0.2 + i * 0.7, () => { w.ring(BREACH[0], BREACH[2], 0.9 - i * 0.15); g.sound('water_drip', [BREACH[0], v.lake as number, BREACH[2]], 1); }); });
}

export function drowned(g: Game, w: Water, colonel: Npc) {
  hang(g, w, colonel);
  const v = g.vars, L = g.level, lake = w.planes.find((q) => q.name === 'lake')!, foam = [5.5, 8, 10.9].map((y) => shores(g, y)), tex = () => foam[(v.lake as number) > 10.6 ? 2 : (v.lake as number) > 7.6 ? 1 : 0], own = { value: tex() };
  lake.u.uFoam = own; lake.u.uBox = { value: new THREE.Vector4(X0, Z0, W, D) };
  /** how far the lake has come back: 0 before it was ever low, 1 low, then one step for each thing it takes */
  v.took ??= 0; if ((v.took as number) < 4) L.setLight('belfry', true);
  const toll = (gain: number, rate = 0.8) => g.sound('bell_church', [-5.5, 13.4, -14.8], gain, { ref: 16, rate }); let was = v.lake as number, chop = lake.u.uChop.value as number; const calm = chop;
  g.every(DT, () => {
    const y = v.lake as number, k = Math.min(1, Math.abs(y - was) / (LAKE_RATE * DT)), up = y > was; was = y; own.value = tex();
    lake.u.uFoamy.value += (0.75 * k - lake.u.uFoamy.value) * DT * (k ? 1.4 : 0.4); chop += (calm + 0.1 * k - chop) * DT; lake.u.uChop.value = chop;
    const t = v.took as number; if (t === 0 && y < 6) v.took = 1; if (!up || !t) return;
    if (t === 1 && y > 8.2) { v.took = 2; toll(1.1); } // the current has the rope
    if (t === 2 && y > 9.6) { v.took = 3; toll(1.3, 0.77); }
    if (t === 3 && y > 10.5) { v.took = 4; L.setLight('belfry', false, true); }
    if (t === 4 && y > 11.2) { v.took = 5; g.after(1.2, () => toll(0.9, 0.7)); }
  });
}
