/**
 * The house answers a loud shot: the Ferrant, and every gun without a silencer. His own pistol, knife, hands and poison are not concerned, and neither is an alarm over somebody found.
 *   heard   in the house and behind the scenes: the orchestra falls apart, the hall gets up and presses into the foyer, and the general goes to his boat by the way he has anyway, his shadow ahead of him; a guard runs to the water gate to make it safe. Once he is gone, the evening is lost.
 *   dull    in the cellar and at the water gate: a blow somewhere below. The nearest of the staff goes to look, and the evening goes on.
 */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Npc } from '../../actors/npc';
import type { Rules } from './rules';
import type { Crowd } from './crowd';

const DULL = ['water gate', 'canal', 'drain', 'understage', 'trap room', 'arms store', 'instruments', 'band room', 'pit corridor'];
/** Seconds from the shot until he steps into his boat. */
export const LEAVES = { easy: 70, hard: 45, expert: 35 };
type Mind = { path: unknown[]; calmPose: boolean; fleeing: boolean };

export function answer(g: Game, rules: Rules, crowd: Crowd) {
  const v = rules.v, r = rules.rule, him = g.get('sarkany')!, racz = g.get('racz')!, halmi = g.get('halmi')!, all = g.skill.expert ? LEAVES.expert : g.skill.easy ? LEAVES.easy : LEAVES.hard; let dull = -99;
  const save = g.saveCheckpoint.bind(g); g.saveCheckpoint = () => { if (v.shot === undefined) save(); }; // once the house runs nothing is kept: he starts again from before the shot
  g.on('shot', (x) => { const s = x as { own: boolean; pos: THREE.Vector3 }; if (s.own || g.over || g.restoring) return; if (DULL.includes(r.area())) { below(s.pos.clone()); return; } if (v.shot === undefined) { v.shot = g.time; house(s.pos.clone()); } });

  /** Somebody of the staff goes to see what fell over. */
  const below = (p: THREE.Vector3) => {
    if (g.time - dull < 20 || v.shot !== undefined) return; dull = g.time; const near = g.npcs.filter((n) => n.alive && n.d.civilian && n !== him && n.mode === 'routine' && !r.busy(n) && !['moroni', 'adria', 'contessa', 'nella'].includes(n.id)).sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p))[0];
    if (near) g.after(1.6, () => { if (near.alive && near.mode === 'routine') r.errand(near, [{ p: [p.x, p.y - 1.5, p.z], wait: 4 }]); });
  };

  const house = (p: THREE.Vector3) => {
    g.after(0.7, () => g.sound('crowd_gasp', [0, 2, 8], 1, { ref: 10 })); for (const [t, q] of [[1.6, [-4, 3, 11]], [2.6, [5, 5, 14]], [4.4, [0, 2, 20]]] as const) g.after(t, () => g.sound('scream_far', [...q], 0.8)); crowd.flee(g.time, p);
    // stage and house run towards each other through the pass door: the first to come near throws it open, nobody shuts it, and they squeeze past each other
    const pass = ['pass', 'passB'].map((d) => g.door(d)); for (const d of pass) d.d.shut = false; g.after(2.2, () => { for (const id of ['house', 'houseE', 'cloak', 'pantry']) { const d = g.door(id); d.d.shut = false; if (!d.locked) g.openDoor(d, true); } }); /* the stalls press out into the foyer */ for (const n of g.npcs) if (n.d.civilian || n === racz || n === halmi) n.slim = 1;
    g.every(0.1, () => { for (const d of pass) if (d.target < 1 && !d.locked) { const n = g.npcs.find((q) => q.alive && q.state.speed > 1 && Math.abs(q.pos.y - d.d.pos[1]) < 1.2 && Math.hypot(q.pos.x - d.d.pos[0], q.pos.z - d.d.pos[2]) < 4); if (n) g.openDoor(d, true, n); } }, 0);
    // everybody without a gun runs, not all in the same second
    g.npcs.filter((n) => n.d.civilian && n !== him).forEach((n, i) => g.after(0.6 + (i * 0.37) % 3.4, () => { if (n.alive) n.panic(p); })); if (!him.alive || rules.done) return;
    for (const n of [him, racz, halmi]) r.hold(n);
    g.after(1.8, () => { if (!him.alive) return; if (racz.alive) { racz.state.lookYaw = 0; g.say(racz, 'guard_alert', 1); } g.tell(`${racz.alive ? 'Racz' : 'Sarkany'}, loud enough for the whole floor: "The boat! ${racz.alive ? 'Get the general' : 'Take me'} to the boat!"`); });
    const exit = g.where('g_exit'), way = g.level.nav.path(him.pos, exit) ?? [], L = way.reduce((s, q, i) => (i ? s + q.distanceTo(way[i - 1]) : 0), 0), t0 = g.time, pace = Math.min(3.3, Math.max(1.5, L / (all - 9)));
    const left = (n: Npc) => (g.level.nav.path(n.pos, exit) ?? []).reduce((q, w, i, a) => (i ? q + w.distanceTo(a[i - 1]) : 0), 0), lead = (n: Npc, to: string | [number, number, number] = 'g_exit', v = pace) => { const e = n as unknown as Mind; n.d.route = [{ p: to, wait: 1e9 }]; n.d.speed = v; n.stop = 0; e.path = []; e.calmPose = false; e.fleeing = false; n.state.pose = 'stand'; if (n.mode !== 'routine') n.resume(); };
    const side: [number, number, number] = [exit.x + 1.3, exit.y, exit.z + 0.5]; // he waits beside the boat, not in the general's place
    let lost = 0, away = 0, k = 0; g.every(0.25, () => {
      if (!him.alive || g.over) return; const t = g.time - t0; if (t < 2.2) return; if (him.d.route[0].p !== 'g_exit' || him.d.route.length > 1 || him.mode !== 'routine') lead(him);
      // his shadow goes four metres ahead of him, unless he has the man with the gun before his eyes
      if (racz.alive) { lost = racz.mode === 'alert' && racz.seesPlayer ? 0 : lost + 0.25; if (k++ % 2 === 0) racz.d.speed = left(racz) > left(him) - 4 ? Math.min(3.8, pace * 1.6) : pace * 0.9; if (lost > 2 && (racz.mode !== 'routine' || racz.d.route.length > 1 || racz.d.route[0].p !== side)) lead(racz, side, racz.d.speed); }
      // and the man from the doors of the foyer runs ahead to the water gate, so that it is safe when they come
      if (halmi.alive && t > 3) { away = halmi.mode === 'alert' && halmi.seesPlayer ? 0 : away + 0.25; if (away > 2 && (halmi.mode !== 'routine' || halmi.d.route[0].p !== 'k_canal' || halmi.d.route.length > 1)) lead(halmi, 'k_canal', 3.4); }
      if (t >= all && (him.pos.distanceTo(exit) < 2.5 || t > all + 15)) g.fail(`The whole house heard the shot. ${Math.round(t)} seconds later the general was in his boat${rules.v.list ? '' : ', and the list with him'}.`);
    }, 0);
  };
}
