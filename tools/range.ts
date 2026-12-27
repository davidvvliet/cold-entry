import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
import type { Game } from '../src/game';
import { WORK } from '../src/weapon/longgun';

/**
 * A shooting range for the shotgun, without a game: the armed men of a mission as they stand there, one after the other, 2 to 30 m away.
 *   npx tsx tools/sim.ts m1_checkin --plan "import('$PWD/tools/range.ts').then((m) => m.run(g, 'out.jsonl'))"
 * It writes down where every pellet goes and not what it does, so that any harm can be reckoned from the same shells afterwards: per shell the distance, how he stands
 * (`alert`: facing him, gun up; `calm`: facing, gun down; `away`: his back turned), and per pellet H head, T body, A arm or leg with the body behind it, L arm or leg alone, - past him.
 * The aim is a person's: at the middle of the chest, off by `shake` (radians, as in storm.ts). The pellets scatter as in LongGun.scatter.
 */
export function run(g: Game, out: string, shake = 0.018, each = 60): string {
  const p = WORK.ferrant.pellets!, lines: string[] = [], chest = new THREE.Vector3(), eye = new THREE.Vector3(), dir = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0); let own = 12345; const die = () => { own = (Math.imul(own, 1103515245) + 12345) & 0x7fffffff; return (own >>> 8) / 8388608; };
  const men = g.npcs.filter((n) => n.hostile && !n.dead);
  for (const n of men) for (const how of ['alert', 'calm', 'away'] as const) {
    const m = n.model, face = how === 'away' ? Math.PI : 0; m.group.position.set(0, 0, 0); m.group.rotation.y = face; /* he looks along -z at yaw 0, and whoever shoots stands there */
    for (let i = 0; i < 150; i++) m.update(1 / 60, { speed: 0, pose: 'stand', lookYaw: 0, lookPitch: 0, alert: how === 'alert' ? 1 : 0, aimPitch: 0 }); m.chestPos(chest);
    for (const d of [2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 30]) for (let k = 0; k < each; k++) {
      eye.set(0, 1.62, -d); dir.subVectors(chest, eye).normalize(); X.crossVectors(dir, UP).normalize(); Y.crossVectors(X, dir); const l0 = Math.sqrt(-2 * Math.log(1 - die() * 0.999)) * shake, a0 = die() * Math.PI * 2, aim = dir.clone().addScaledVector(X, Math.cos(a0) * l0).addScaledVector(Y, Math.sin(a0) * l0).normalize(); X.crossVectors(aim, UP).normalize(); Y.crossVectors(X, aim); let s = '';
      for (let i = 0; i < p.n; i++) { const a = die() * Math.PI * 2, l = Math.min(2.4, Math.sqrt(-2 * Math.log(1 - die() * 0.999))) * p.spread / 3.8, q = aim.clone().addScaledVector(X, Math.cos(a) * l).addScaledVector(Y, Math.sin(a) * l).normalize(), r = m.raycast(eye, q, 60); s += !r ? '-' : r.part === 'head' ? 'H' : r.part === 'torso' ? 'T' : m.raycast(eye, q, 60, true) ? 'A' : 'L'; }
      lines.push(JSON.stringify({ m: n.id, w: n.weapon, how, d, s }));
    }
  }
  writeFileSync(out, lines.join('\n') + '\n'); return `${lines.length} shells at ${men.length} men, written to ${out}`;
}
