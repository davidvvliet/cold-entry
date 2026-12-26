// Does every door leaf swing free? Turns each leaf on its hinge through its whole way and looks for standing pieces of the level inside it. A leaf that lies against a wall at the very end is fine.
import type { Game } from '../../src/game'; import { LIMIT, type Find } from './limits.mts'; import { Vector3 } from 'three';
const DEG = Math.PI / 180;
export default function (g: Game): Find[] {
  const ph = g.level.physics, out: Find[] = [];
  for (const d of g.level.doors) {
    const q = d.d, was = d.angle; if (q.slide) continue; let first = 0, where: Vector3 | null = null, hits = 0;
    for (let a = 14; a <= 98; a += 4) { d.angle = a / 98; d.place(); for (let s = 0.2; s <= q.w; s += 0.09) { const p = new Vector3(Math.min(s, q.w - 0.03), 0.17 /* above the slope that feet feel on a stair */, 0).applyMatrix4(d.group.matrixWorld); if (ph.overlaps(p, 0.02, q.h - 0.23, 0)) { hits++; if (!where) { first = a; where = p; } } } }
    d.angle = was; d.place(); if (where && first < LIMIT.leaf && hits > 3) out.push({ kind: 'door', id: q.id, at: q.pos, text: `${q.id} stopped at ${first} degrees by something at ${where.toArray().map((v) => v.toFixed(2)).join()}` });
  }
  return out;
}
