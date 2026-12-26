/** Six o'clock: the last shot of the mission. The men who are still alive stand before the guests' television in the restaurant and see what he has done. */
import * as THREE from 'three';
import { CharacterModel } from '../../actors/characterModel';
import type { Npc } from '../../actors/npc';
import type { V3 } from '../../core/mesh';
import type { Game } from '../../game';
import { S, SET, SET_YAW } from './plan';
import type { Rules } from './rules';

export const SIX = 8.5;
/** what it needs of the shared last look, see src/last.ts */ interface Eye { text: string; at(sec: number, fn: () => void): void; view(from: [V3, V3], to: V3, fov?: number): void }
const A = SET_YAW * Math.PI / 180, F = [Math.sin(A), Math.cos(A)], ease = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
/** A place before the set: `d` metres away from the tube, `s` to the side; and the way to look at the tube from there. */
const before = (d: number, s: number) => { const x = SET[0] + F[0] * d + F[1] * s, z = SET[2] + F[1] * d - F[0] * s; return { x, z, yaw: Math.atan2(x - SET[0], z - SET[2]) }; };
const SAID: Record<string, string> = { tape: 'That is last night\'s rehearsal. Turn it off. Somebody turn it off!', transmitter: 'Nothing. On every channel, nothing.', general: 'Where is the general?', announcer: 'He has nobody to read it.' };

export class Six {
  private men: Npc[] = []; private star: { m: CharacterModel; n: Npc | null } | null = null; private fake: Npc['state'] = { speed: 0, pose: 'sit_desk', lookYaw: 0, lookPitch: 0, alert: 0, aimPitch: 0 };
  constructor(private g: Game, private r: Rules) {}
  /** Everybody to his mark. */
  start() {
    const g = this.g, goal = this.r.v.goal!, first = ['pichler', 'zima', 'hron', 'sova', 'marek'], rank = (n: Npc) => (first.indexOf(n.id) + 99) % 99, up = g.npcs.filter((n) => n.alive && n.d.armed !== false && n.mode !== 'held' && !['straka', 'kord', 'lisec'].includes(n.id)).sort((a, b) => rank(a) - rank(b));
    for (const n of g.npcs) if (n.alive) { n.frozen = true; n.state.speed = n.state.strafe = 0; n.state.alert = 0; n.overridePose = null; }
    /* they have switched on the lamp behind them */ g.level.setLight('six', true);
    /* the dead have been carried away by then */ for (const n of g.npcs) if (n.dead) g.level.scene.remove(n.model.group);
    const put = (n: Npc, x: number, y: number, z: number, yaw: number) => { n.pos.set(x, y, z); n.prev.copy(n.pos); n.yaw = n.prevYaw = yaw; n.state.lookYaw = n.state.lookPitch = 0; n.state.pose = 'stand'; };
    for (const [i, [d, s]] of ([[1.85, 0.62], [2.05, -0.66], [1.5, -1.25]] as const).entries()) { const n = up[i]; if (!n) break; const q = before(d, s); put(n, q.x, SET[1], q.z, q.yaw); n.state.lookPitch = -0.16; if (i === 2) n.state.pose = 'smoke'; this.men.push(n); }
    /* a lamp on the wall behind them, so that coats and webbing can be read against the windows */ g.extraSpots.length = 0; g.extraSpots.push({ pos: new THREE.Vector3(-5.1, SET[1] + 2.05, 3.95), dir: new THREE.Vector3(0.3, -0.85, 4.45).normalize(), color: new THREE.Color(0.8, 0.64, 0.43), angle: 0.62, range: 14 });
    this.r.show = goal === 'transmitter' ? { k: 'snow' } : { k: 'live', c: 7 };
    // ---- what the studio sends
    const n = g.get('straka')!; if (goal === 'tape' || (goal === 'announcer' && n.alive)) {
      if (n.alive) { put(n, -1.85, S, 11.98, 0); n.state.pose = 'sit_desk'; this.star = { m: n.model, n }; }
      else { /* it was taped before he died */ const m = new CharacterModel({ weapon: 'none', seed: 77, ...n.d.look }); m.group.position.set(-1.85, S, 11.98); g.level.scene.add(m.group); g.level.lightObj(m.group, m.group.position.clone().setY(S + 1.2)); this.star = { m, n: null }; }
    }
    if (goal === 'general') { const k = g.get('kord'); if (k?.alive) put(k, -3.7, S, 11.7, -0.35); }
  }
  /** One step of the shot, `t` seconds into it: slowly up to the set, between the two men. */
  run(t: number, dt: number, s: Eye) {
    const g = this.g, at = this.star, goal = this.r.v.goal!, a = before(4.1, 0.12), b = before(1.55, 0), y = SET[1];
    if (at) { // he reads, stumbles, loses his temper; or he looks at the chair beside him
      const st = at.n ? at.n.state : this.fake, mad = goal === 'tape' && t > 2.2 && t < 7.6;
      if (goal === 'tape') { st.pose = mad ? (t % 2.3 < 1.5 ? 'operate' : 'warm_hands') : 'sit_desk'; st.lookYaw = mad ? 0.75 * Math.sin(t * 2.1) + 0.12 * Math.sin(t * 23) : 0; st.lookPitch = mad ? 0.1 + 0.1 * Math.sin(t * 17) : t < 2.2 ? -0.35 : -0.1; } else { st.lookYaw = t > 1.4 && t < 4.6 ? 1.05 : t > 5.6 ? -0.5 : 0; st.lookPitch = t > 5.6 ? 0.1 : -0.12; }
      if (!at.n) at.m.update(dt, st);
    }
    const [one, two] = this.men; if (one) { s.at(3.4, () => { g.say(one, 'guard_lost', 0.8); s.text = SAID[goal]; if (two) two.state.lookYaw = -0.8; }); s.at(5.6, () => { if (two) two.state.lookYaw = 0; }); s.at(7.6, () => { s.text = ''; }); }
    /* nobody comes: they take the picture off */ if (goal === 'general' || goal === 'announcer') s.at(6.2, () => { this.r.show = { k: 'studio' }; });
    s.view([[a.x, y + 1.6, a.z], [b.x, y + 1.24, b.z]], [SET[0], y + 0.95, SET[2]], 50);
  }
}
