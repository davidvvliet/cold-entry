/** THE CHECK-IN: the two low grilles nobody found in the dark, and the end of the long duct. A weak lamp over each, a painted edge round the hole, and nothing of it baked. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { MeshBuilder, type V3 } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import { GY } from './levels';

/** a yellow edge round an opening w by h in a wall that faces south, its middle at `at` */
const EDGES: [at: V3, w: number, h: number][] = [[[8.6, 0.7, 11.2], 1.0, 1.0], [[25, GY + 0.7, 12.4], 1.0, 1.0]];
const LAMPS: V3[] = [[8.6, 1.42, 11.2], [25, GY + 1.5, 12.4]];
/** the ledge in the shaft at the end of the garage duct, over the head of whoever crawls up to it */ const LEDGE: V3 = [-1.5, GY + 1.2, 11.66];

export function goalMarks(g: Game) {
  const put = (make: (m: MeshBuilder) => void, by: THREE.Vector3) => { const m = new MeshBuilder(); make(m); const o = toDynamic(m, make); g.level.scene.add(o); o.updateMatrixWorld(true); g.level.lightObj(o, by); }, K = 'painted_metal_yellow';
  for (const [[x, y, z], w, h] of EDGES) put((m) => {
    for (const s of [-1, 1]) { m.box(K, [0.05, h + 0.1, 0.014], [x + s * (w / 2 + 0.025), y, z + 0.007], { tess: 9 }); m.box(K, [w, 0.05, 0.014], [x, y + s * (h / 2 + 0.025), z + 0.007], { tess: 9 }); }
  }, new THREE.Vector3(x, y, z + 0.5));
  put((m) => { m.box(K, [0.92, 0.06, 0.012], [LEDGE[0], LEDGE[1] - 0.035, LEDGE[2] - 0.004], { tess: 9 }); }, new THREE.Vector3(LEDGE[0], LEDGE[1] - 0.2, 11.2));
  /* hung this far aside they leave the whole hole free, seen from either end */ for (const q of g.level.grates) if (q.d.id === 'gExh' || q.d.id === 'gRamp') q.d.side = 1.09;
  LAMPS.forEach((p, i) => g.level.addDyn('goalLamp' + i, 'bulb_cage', p, 0, { on: true }, false));
}

/** Its light is for the eye only (`Game.still`): the guards see nobody better by it. */
export function goalLight(g: Game): Game['still'] {
  const p = g.player.pos, real = g.pipe.drawn === 'real', at = (q: V3, k: number, range: number, col: V3 = [1, 0.62, 0.3]): Game['still'] => (k > 0.01 ? { pos: q, col: [col[0] * k, col[1] * k, col[2] * k], range } : null), fade = (q: V3, near: number, far: number) => Math.min(1, Math.max(0, (far - Math.hypot(p.x - q[0], p.z - q[2])) / (far - near)));
  if (g.player.inVent) {
    /* the street lamp stands at the end of the garage duct. Its glow is where he has to go next: far down the duct, then in the shaft over the ledge, then before the last grille */ if (p.y > GY + 2.5) return null; const w = real ? 0.55 : 1.1, u = Math.min(1, Math.max(0, (6 - p.x) / 5)), v = Math.min(1, Math.max(0, (p.z - 11.5) / 1.2)), mix = (a: number, b: number, c: number) => (a + (b - a) * u) * (1 - v) + c * v, f = w * mix(1.5, 1, 1);
    return { pos: [mix(-1.3, -1.4, -1.5), GY + mix(0.75, 1.8, 1.75), mix(11.2, 11.3, 13.4)], col: [0.95 * f, 0.56 * f, 0.24 * f], range: mix(26, 9, 11), eye: true };
  }
  if (p.y > -1 && p.y < 2.5 && p.x < 10.1 && p.z > 11.1 && p.z < 18.1) return at([LAMPS[0][0], LAMPS[0][1] - 0.08, LAMPS[0][2] + 0.3], real ? 0.5 : 0.8, 4.5);
  if (p.y < GY + 3 && p.z > 12.3 && p.x > 4) return at([LAMPS[1][0], LAMPS[1][1] - 0.08, LAMPS[1][2] + 0.3], fade(LAMPS[1], 16, 24) * (real ? 0.5 : 0.8), 5);
  return null;
}
