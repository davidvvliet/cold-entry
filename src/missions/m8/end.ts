/** What came of the night: the lake he let go carries him out. First over the edge with the flood, then the dam from the river while its lamps go out behind him. */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';
import { LAUNCH } from './plan';

/** the water over the spillway: z, y (as in pour.ts) */
const CHUTE: [number, number][] = [[-2, 8.95], [4.4, 8.9], [5.4, 8.62], [6.8, 7.75], [8.4, 6.5], [10.4, 4.95], [12, 3.92], [13.4, 3.32], [15, 3.0], [16.2, 2.5], [17.3, 1.35], [18.1, 0]];
const surface = (z: number) => { for (let i = 1; i < CHUTE.length; i++) if (z < CHUTE[i][0]) { const [a, p] = CHUTE[i - 1], [b, q] = CHUTE[i], k = Math.max(0, (z - a) / (b - a)); return p + (q - p) * k; } return 0; };
const /** cut to the river */ CUT = 2.5, SEC = 6.3, LAST: [number, string][] = [[2.9, 'gates'], [3.25, 'gatehouse'], [3.7, 'crest'], [4.35, 'bridge'], [4.85, 'river']];

export function castOff(g: Game, reason: string) {
  const L = g.level, boat = L.dyn.launch, lift = new THREE.Vector3(), start = boat?.position.clone() ?? new THREE.Vector3(...LAUNCH); g.vars.cast = true;
  g.loop('truck_idle', undefined, 0.55, { rate: 1.5 }); g.loop('amb_rain_heavy', undefined, 0.9, { rate: 0.5 });
  const spray = (n: number, x: number, y: number, z: number, k: number) => { for (let i = 0; i < n; i++) g.fx.puff('smoke_puff', new THREE.Vector3(x + (Math.random() - 0.5) * 2, y, z + (Math.random() - 0.5)), new THREE.Vector3((Math.random() - 0.5) * 2.4, 1 + Math.random() * 1.8 * k, (Math.random() - 0.5) * 1.6), 0.16 + 0.14 * k, 0.8, { op: 0.24 * k, grow: 2.6, g: 3 }); };
  let n = 0; const place = (x: number, z: number) => { if (!boat) return; const a = surface(z + 1.2), b = surface(z - 1.2); boat.position.set(x, Math.max((a + b) / 2, surface(z)) - 0.2, z); boat.rotation.set(Math.atan2(b - a, 2.4), 0, Math.sin(g.time * 2.3) * 0.045); boat.updateMatrixWorld(); };
  g.last(SEC, (t, _dt, s) => {
    n++;
    if (t < CUT) { // aboard, over her bow: she swings free, slides to the edge and goes over
      const k = t / CUT, z = start.z + (12 - start.z) * k * k * (0.35 + 0.65 * k); place(start.x, z); s.at(0.05, () => g.sound('metal_groan', undefined, 0.7)); s.at(1.35, () => g.sound('thunder_near', undefined, 0.5)); if (n % 5 === 0) spray(1, start.x, surface(z + 2.7), z + 2.7, 0.5 + k);
      if (boat) { const low = Math.max(0, (k - 0.55) / 0.45); /* she ducks under the footbridge */ lift.set(0, 1.62 - 0.4 * low, 1.0).applyEuler(boat.rotation).add(boat.position); const d = surface(z + 9); s.view([lift.x, lift.y, lift.z], [start.x, d + 0.9 + (1 - k) * 0.6 - 0.9 * low, z + 10], 66); } return;
    }
    // from her stern, down the river: what he leaves behind
    const q = t - CUT, z = 22.4 + 7.1 * (1 - (1 - q / (SEC - CUT)) ** 1.7), x = 19.5; place(x, z + 3.2); s.at(CUT, () => { g.sound('water_splash', undefined, 1); spray(9, x, 0, z - 1.5, 1); });
    s.view([x, 1.32 + 0.05 * Math.sin(t * 2.6) + 0.16 * q, z], [18.4 - q * 0.5, 4.2 + q * 0.75, 6], 62); if (n % 6 === 0) spray(1, x, -0.05, z - 1.4, 0.45);
    for (const [at, id] of LAST) s.at(at, () => { L.setLight(id, false); g.sound(id === 'crest' ? 'power_down' : 'breaker_down', [6, 9, 12] as V3, id === 'crest' ? 1.3 : 0.8, { ref: 26 }); });
  }, reason);
}
