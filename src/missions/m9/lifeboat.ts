/** The lifeboat hangs on its slide as a piece of its own, not as part of the building, so that it can leave. Built out of the way (men's floor grid and boxes are measured level), then hung bow down. */
import * as THREE from 'three';
import type { LevelBuilder } from '../../world/builder';
import type { Game } from '../../game';
import { G } from '../../core/psmaterial';
import { B, BOAT } from './plan';
import { seaAt } from './sea';

const TILT = -0.42, HUNG = new THREE.Vector3(47.6 - Math.sin(TILT) * 0.15, B - 0.55 + Math.cos(TILT) * 0.15, 12);
export function boatIn(b: LevelBuilder) { b.dynProp('lifeboat', 'm9_boat', HUNG.x, HUNG.y - 12, HUNG.z); }
export function hang(g: Game) {
  const o = g.level.dyn.lifeboat; if (!o) return; const back = o.matrixWorld.clone().invert(); o.position.copy(HUNG); o.rotation.set(0, 0, TILT); o.updateMatrixWorld(true);
  for (const q of g.level.dynBoxes.lifeboat ?? []) { q.m.premultiply(back).premultiply(o.matrixWorld); q.inv.copy(q.m).invert(); }
  g.level.lightObj(o, new THREE.Vector3(45.6, B + 1.6, 10.4));
}

/** Down the slide, off its end, and into the sea. Everything a function of the time since the hook let go. */
const RUN = 3.3, PULL = 9.81 * Math.sin(-TILT) * 0.88, T1 = Math.sqrt(2 * RUN / PULL), V1 = PULL * T1, SX = Math.cos(TILT), SY = Math.sin(TILT);
export function fallen(t: number, sea: (x: number) => number): { x: number; y: number; tilt: number; wet: number } {
  if (t < T1) { const s = PULL * t * t / 2; return { x: HUNG.x + SX * s, y: HUNG.y + SY * s, tilt: TILT, wet: 0 }; }
  const u = t - T1, x0 = HUNG.x + SX * RUN, y0 = HUNG.y + SY * RUN, vy = V1 * SY, hit = (vy + Math.sqrt(vy * vy + 2 * 9.81 * (y0 - 0.5))) / 9.81;
  if (u < hit) return { x: x0 + V1 * SX * u, y: y0 + vy * u - 9.81 * u * u / 2, tilt: TILT - 0.42 * u / hit, wet: 0 };
  // it dives, comes up and lies on the swell, still going away from the hull
  const w = u - hit, x = x0 + V1 * SX * hit + 5.5 * (1 - Math.exp(-w * 0.9)), dive = 0.5 - 2.4 * Math.sin(Math.min(Math.PI, w * 2.3)) * Math.exp(-w * 0.7), up = Math.min(1, w / 1.5); return { x, y: dive + sea(x) * up, tilt: (TILT - 0.42) * (1 - up) + 0.16 * Math.sin(w * 3) * Math.exp(-w), wet: w };
}
export function leave(g: Game, reason: string) {
  const o = g.level.dyn.lifeboat, z = HUNG.z, sea = (x: number) => seaAt(x, z, G.uTime.value); if (!o) { g.win(reason); return; } let splashed = false;
  for (const n of g.npcs) if (n.id.startsWith('crew')) n.model.group.scale.setScalar(0); // aboard
  g.last(5.2, (t, _dt, s) => {
    const p = fallen(t, sea); o.position.set(p.x, p.y, z); o.rotation.set(0, 0, p.tilt); o.updateMatrixWorld(true);
    s.at(0.02, () => g.sound('metal_groan', BOAT, 0.7, { rate: 1.5 })); s.at(T1, () => g.sound('hoist_release', [p.x, p.y, z], 0.8, { rate: 0.8 }));
    // from the sea before it, sinking with it: the boat comes down past the rig, and the rig stands over it
    const low = Math.max(2.7, 14.4 - (HUNG.y - p.y) * 0.86), ahead = 60.5 + Math.min(3, t); s.view([ahead, low, 2.8 - Math.min(1.6, t * 0.4)], [p.x - 1.5, p.y + 1.2 + Math.min(1, p.wet) * 1.6, z - 0.5], 62);
    if (p.wet > 0 && !splashed) { // white water, or it is lost against the black sea
      splashed = true; g.sound('water_splash', undefined, 1); g.sound('water_splash', undefined, 0.8, { rate: 0.6 });
      const old = g.pipe.mode === 'classic'; /* its puffs are grey and thin */ for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 1 + (i % 5) * 0.35; g.fx.puff('smoke_puff', new THREE.Vector3(p.x + 1 + Math.cos(a) * r * 1.4, 0.2, z + Math.sin(a) * r), new THREE.Vector3(1.6 + Math.cos(a) * 3.4, 4.5 + (i % 7) * 1.1, Math.sin(a) * 3.6), 0.8 + (i % 4) * 0.35, 1.5, { op: old ? 1 : 0.5, g: 8.5, grow: 2.4, glow: old ? 1 : 0.3 }); }
    }
  }, reason);
}
