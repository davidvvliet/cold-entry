/** Eight men and the crew. Where each of them stands, and what he does when he smells gas. */
import { TALK } from './onair';
import * as THREE from 'three';
import { rng } from '../../core/rng';
import type { LevelBuilder } from '../../world/builder';
import type { Game } from '../../game';
import type { Npc, NpcDef, Stop } from '../../actors/npc';
import { CLEAR, SMELL, type Gas } from './gas';
import { A, B, C, D, H, S, START, type Room } from './plan';

export function marks(b: LevelBuilder) {
  const k = (n: string, x: number, y: number, z: number, yaw = 0) => b.mark(n, x, y, z, yaw);
  k('start', ...START, -62);
  // moon pool gallery
  k('pe1', 9.3, A, 9.4, -120); k('pe2', 19.2, A, 8.9, -90); k('pe3', 18.8, A, 18.7, 40); k('pe4', 9.4, A, 18.8, -40);
  // machine deck
  k('fa1', 29.6, A, 18.8, 40); k('fa2', 35.6, A, 19.3, 0); k('fa3', 36.4, A, 12.8, -90); k('fa4', 20.5, A, 21.9, 90); k('fa5', 24.4, A, 18.9, 0); k('fa6', 36, A, 21.9, 90);
  // quarters
  k('vi1', 34.6, B, 13.2, 180); k('vi2', 34.4, B, 19.4, 180); k('vi3', 31, B, 5.2, 0); k('vi4', 31, B, 17.4, 180); k('du1', 33.0, B, 8.3, 35); k('du2', 37.9, B, 8.4, 20);
  // drill floor, weather deck, heights
  k('ho1', 18.6, D, 18.8, 45); k('ho2', 9.0, D, 19.6, -40); k('ho3', 8.7, D, 11.6, -90); k('ho4', 23.55, D, 10.3, -90); /* at the heater, and his face to it: he used to stand with his back to it, looking out of the window at whoever crossed the floor */ k('so1', 25.7, B, 27.4, 180); k('so2', 13.9, B, 29.2, 180); k('so3', 41.6, B, 8.2, -90); k('so4', 34, C, 20.0, 180); k('so6', 25.7, B, 13, 90); /* on the side of the quarters: from the other side he would look in under the wind wall of the stair, where one waits for Holm */
  // control and radio room
  k('ma1', 34.6, C, 3.85, 0); k('ma2', 29.15, C, 5.4, 90); k('ma3', 31.6, C, 3.75, 10); /* at the mimic board: with his back to the glass door */ k('ra1', 35.7, C, 12.4, -90); k('ra2', 36.4, C, 7.2, -90);
  k('fan', 33.75, A, 6.6, 90);
  // clean air
  k('m_deck', 24.6, B, 3.2, 60); k('m_deck2', 22.8, B, 1.8, 100); k('m_terr', 30.4, C, 18.6, -90); k('m_terr2', 32.3, C, 18.6, 90); k('m_west', 5.4, B, 12.6, 90); k('m_alley', 23.8, B, 9.6, 90); k('m_gen', 37, A, 19.3, 0);
  // crew
  for (const [i, [x, z, yaw]] of ([[34.05, 4.36, 3], [35.21, 4.36, 0], [35.79, 4.36, -4], [36.95, 4.36, 3]] as const).entries()) k('crew' + i, x, B, z, yaw); for (let i = 0; i < 4; i++) k('boat' + i, 42.6, B, 10.4 + i * 1.1, -90);
  k('nav_s', 8, S, 8); k('nav_l', -5, 1.5, 17); k('nav_boom', -8, B, 10.5); k('nav_mb', 14, 38, 17.6); k('nav_heli', 34, H, 4); k('nav_shake', 12.1, A, 5.6); k('nav_cab', 29, B, 6); k('nav_store', 5.4, A, 16); k('nav_dry', 28.8, B, 19.4); k('nav_trunk', 33, S, 8.2);
}
type Man = { home: Room[]; to: string };
/** Which rooms a man answers for, and where he goes when they smell. */
const HOME: Record<string, Man> = { petrak: { home: ['moon'], to: 'm_west' }, falk: { home: ['pump', 'cora'], to: 'm_gen' }, vidal: { home: ['mess', 'corb'], to: 'm_deck' }, dunne: { home: ['cine', 'corb'], to: 'm_deck2' }, holm: { home: ['drill'], to: 'm_alley' }, maddern: { home: ['ctrl'], to: 'm_terr' }, rask: { home: ['ctrl', 'radio'], to: 'm_terr2' } };

export function people(g: Game, gas: Gas) {
  const man = (id: string, name: string, outfit: NpcDef['look']['outfit'], weapon: NonNullable<NpcDef['look']['weapon']>, face: number, hair: number, route: Stop[], o: Partial<NpcDef> = {}, look: Partial<NpcDef['look']> = {}) => { const n = g.npc({ id, name, look: { outfit, weapon, face, hair, seed: face * 13 + hair + id.length, torch: o.torch, ...look }, route, ...o }); gas.teach(n); return n; };
  man('petrak', 'Petrak', 'naval', 'uzi', 1, 0, [{ p: 'pe1', wait: 7 }, { p: 'pe2', wait: 15, pose: 'warm_hands' }, { p: 'pe3', wait: 6 }, { p: 'pe4', wait: 12, pose: 'lean' }], { torch: true, start: 2 });
  man('falk', 'Falk', 'engineer', 'mp5', 2, 1, [{ p: 'fa1', wait: 9 }, { p: 'fa2', wait: 14, pose: 'operate' }, { p: 'fa3', wait: 8 }, { p: 'fa6', wait: 3 }, { p: 'fa4', wait: 15, pose: 'clipboard' }, { p: 'fa5', wait: 5 }], { start: 1 });
  man('vidal', 'Vidal', 'gunman', 'skorpion', 3, 2, [{ p: 'vi1', wait: 26, pose: 'sit' }, { p: 'vi2', wait: 9, pose: 'drink' }, { p: 'vi3', wait: 6 }, { p: 'vi4', wait: 4 }]);
  man('dunne', 'Dunne', 'gunman', 'uzi', 4, 0, [{ p: 'du1', wait: 34, pose: 'lean' }, { p: 'du2', wait: 12 }], {}, { hat: false });
  man('holm', 'Holm', 'naval', 'akms', 0, 3, [{ p: [18, D, 18.9], yaw: 45, wait: 6 }, /* beside the column: the mark ho1 lies in it, and from the west he never got there */ { p: 'ho2', wait: 5 }, { p: 'ho3', wait: 7, pose: 'binoculars' }, { p: 'ho4', wait: 22, pose: 'warm_hands' }], { torch: true, start: 3 });
  man('sorley', 'Sorley', 'naval', 'akms', 2, 3, [{ p: 'so1', wait: 4, pose: 'binoculars' }, { p: 'so2', wait: 9 }, { p: 'so1', wait: 0 }, { p: 'so3', wait: 9, pose: 'binoculars' }, { p: 'so6', wait: 5 }, /* long at his look-out: over the pipe deck and up the stair to the drill floor takes thirteen seconds at a quiet walk */ { p: 'so4', wait: 15, pose: 'binoculars' }], { torch: true, start: 5 });
  man('maddern', 'Maddern', 'officer', 'p1', 1, 2, [{ p: 'ma1', wait: 30, pose: 'operate' }, { p: 'ma2', wait: 22 }, { p: 'ma3', wait: 9, pose: 'clipboard' }], { sight: 1 });
  man('rask', 'Rask, the engineer', 'engineer', 'skorpion', 3, 1, [{ p: 'ra1', wait: 40, pose: 'sit_desk', on: () => { g.vars.air = g.time + TALK; } }, { p: 'ra2', wait: 11, pose: 'operate' }], {}, { hat: false });
  for (let i = 0; i < 4; i++) g.npc({ id: 'crew' + i, name: 'a man of the crew', look: { outfit: i === 3 ? 'engineer' : 'hostage_m', weapon: 'none', face: i === 3 ? 3 : i + 1, hair: 3 - i, seed: 40 + i, hat: false }, route: [{ p: 'crew' + i, wait: 9999, pose: 'sit' }], armed: false, civilian: true, passive: true });

  // ---- they smell it, they go, they come back
  const busy = new Set<string>(), gone: Record<string, boolean> = {}; delete g.vars.fix; const level = (m: Man) => Math.max(...m.home.map((r) => gas.s.c[r])), up = new Map<string, number>();
  g.every(0.5, () => {
    if (g.alarmed) return; for (const id in HOME) {
      const n = g.get(id), m = HOME[id]; if (!n?.alive) continue; const here = gas.at(n.pos), c = level(m); if (gone[id]) { if (c < CLEAR && n.mode === 'routine' && !busy.has(id)) gone[id] = false; continue; }
      if (Math.max(here, c) < SMELL || !['routine', 'notice', 'investigate'].includes(n.mode)) continue; gone[id] = true; up.set(id, g.time); g.say(n, 'cough', 0.7);
      errand(g, id, [{ p: m.to, wait: 9999, run: true, until: () => !gone[id] }]); if (id === 'rask') g.vars.fix = g.time + (g.skill.easy ? 45 : 30); if (id === 'maddern' && !g.get('rask')?.alive) g.vars.fix = -1;
    }
    // Rask knows the fans: he waits a while in the clean air, then goes down and puts the levers right
    const f = g.vars.fix as number | undefined, r = g.get('rask'); if (f && f > 0 && g.time > f && r?.alive && r.mode === 'routine' && !busy.has('rask')) { g.vars.fix = -1; if (gas.s.extract && gas.s.intake === 'sea') return; busy.add('rask'); errand(g, 'rask', [{ p: 'fan', wait: 5, pose: 'operate', on: () => g.after(2, () => { if (!r.alive || r.mode !== 'routine') return; gas.s.extract = true; gas.s.intake = 'sea'; g.vars.levers = true; g.sound('switch', [33.1, A + 1.3, 6.6], 0.9); }) }, { p: HOME.rask.to, wait: 9999, until: () => gas.s.c.ctrl < CLEAR && gas.s.c.radio < CLEAR }], () => { busy.delete('rask'); gone.rask = false; }); }
  });
  // Holm goes to the gap in the rail over the pipe slide and looks down on the pipe deck, now after a short while, now after a long one. First his boots on the grating overhead, then his torch: about six seconds in which one can still get under the edge.
  let next = g.time + 16 + rng.next() * 16, look: Stop[] | null = null, left = 1; g.vars.edge = 0; // 1 on his way, 2 looking
  g.every(0.25, () => {
    const h = g.get('holm'); if (look && (!h?.alive || h.d.route !== look)) { look = null; next = g.time + 30; } if (!h?.alive || g.alarmed || h.mode !== 'routine') { g.vars.edge = 0; return; }
    if (look) { g.vars.edge = h.pos.z > 20.7 && h.state.speed < 0.3 ? 2 : h.stop < 3 ? 1 : 0; return; } g.vars.edge = 0; if (h.stop === 3) { left = 1; next = g.time + 2 + rng.next() * 30; } /* once on every round, now early, now late */ if (left < 1 || g.time < next || gone.holm || h.stop > 2 || h.pos.y < D - 0.4 || h.pos.x > 21) return;
    left--; const o = g.where(h.d.route[h.stop].p, new THREE.Vector3()); if (Math.hypot(o.x - h.pos.x, o.z - h.pos.z) < 0.6) h.stop++; /* he was done there */
    const x = 13.1 + rng.next() * 1.7, side = rng.chance(0.5) ? 1 : -1; if (errand(g, 'holm', [{ p: [14, D, 19.3], wait: 2.3 }, { p: [x, D, 21.2], wait: 2.2 + rng.next() * 1.8, yaw: 180 + side * 36 }, { p: [x, D, 21.2], wait: 1.8 + rng.next() * 2.8, yaw: 180 - side * 40 }, { p: [14, D, 19.3], wait: 0.4 }])) look = h.d.route;
  });
  g.every(0.47, () => { const h = g.get('holm'); if (g.vars.edge === 1 && h?.alive && h.stop < 2) g.sound('metal_step_above', new THREE.Vector3(h.pos.x, D - 0.4, h.pos.z), 0.75, { ref: 6 }); });
  g.every(1 / 60, () => { if (g.vars.edge !== 2) return; const h = g.get('holm'); if (h?.alive) h.state.lookPitch = -0.42; });
  // the quarters smell too, on the board in the radio room: he goes down for that as well
  g.every(1, () => { const r = g.get('rask'); if (!r?.alive || gone.rask || g.alarmed || g.vars.fix || r.mode !== 'routine') return; if (gas.s.c.mess > 0.3 || gas.s.c.corb > 0.3) g.vars.fix = g.time + (g.skill.easy ? 70 : 50); }); g.every(1, () => { if (g.vars.fix === -1 && !busy.has('rask') && gas.s.c.mess < 0.2 && gas.s.c.ctrl < 0.2) delete g.vars.fix; });
}

/** Give somebody something else to do; when he has done it he goes back to his round. */
export function errand(g: Game, id: string, stops: Stop[], done?: () => void) {
  const n = g.get(id); if (!n || n.dead || !['routine', 'notice', 'investigate'].includes(n.mode)) return false; const e = n as unknown as { calmPose: boolean; path: unknown[]; own?: { r: Stop[]; s: number } }; e.own ??= { r: n.d.route, s: n.stop };
  const set = (r: Stop[], s: number) => { n.d.route = r; n.stop = s; e.calmPose = false; e.path = []; n.state.pose = 'stand'; if (n.mode !== 'routine') n.resume(); }, home = e.own;
  set([...stops, { p: stops[stops.length - 1].p, wait: 0, on: () => { delete e.own; done?.(); set(home.r, home.s); } }], 0); return true;
}
/** The crew runs for the boat. */
export function freeCrew(g: Game) { for (let i = 0; i < 4; i++) { const n = g.get('crew' + i); if (!n?.alive) continue; n.d.passive = true; n.d.route = [{ p: 'boat' + i, wait: 9999, run: true }]; n.stop = 0; const e = n as unknown as { calmPose: boolean; path: unknown[] }; e.calmPose = false; e.path = []; n.state.pose = 'stand'; } }
