/**
 * The one idea of the mission. Every room holds an amount of gas from 0 to 1. It comes up with the mud into the shaker room and moves on through doors, louvres and fans.
 * A game rule, no physics: each room moves towards its neighbours at the rate of the way between them and towards nothing at the rate of its own draught.
 */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Npc } from '../../actors/npc';
import type { Lamp } from '../../world/level';
import { rng } from '../../core/rng';
import { CHARGES, ROOMS, type Room } from './plan';

/** From here on it burns. */ export const BURN = 0.35;
/** From here on a man smells it and goes. */ export const SMELL = 0.27;
/** Below this he comes back. */ export const CLEAR = 0.14;
export interface GasState { c: Record<Room, number>; leak: boolean; flare: boolean; extract: boolean; intake: 'sea' | 'pits'; damper: 'quarters' | 'control'; turned: boolean; burnt: number; flashes: number; live: Record<string, boolean> }
const IDS = [...new Set(ROOMS.map((r) => r.id))];
type Way = [Room, Room, number];

export class Gas {
  s: GasState;
  constructor(private g: Game) {
    this.s = (g.vars.gas ??= { c: Object.fromEntries(IDS.map((i) => [i, 0])), leak: true, flare: true, extract: true, intake: 'sea', damper: 'quarters', turned: false, burnt: 0, flashes: 0, live: Object.fromEntries(CHARGES.map((c) => [c.id, true])) }) as GasState;
    if (!g.vars.gasSet) { g.vars.gasSet = true; for (let i = 0; i < 2400; i++) this.flow(0.25); }
    g.every(0.25, () => this.flow(0.25)); this.sparks();
  }
  /** Room at a point, or null in the wind. */
  room(p: { x: number; y: number; z: number }): Room | null { for (const r of ROOMS) if (p.x >= r.lo[0] && p.x <= r.hi[0] && p.y >= r.lo[1] && p.y <= r.hi[1] && p.z >= r.lo[2] && p.z <= r.hi[2]) return r.id; return null; }
  at(p: { x: number; y: number; z: number }) { const r = this.room(p); return r ? this.s.c[r] : 0; }

  /** Ways between rooms and how fast gas passes them now. */
  ways(): Way[] {
    const s = this.s, d = (id: string, k: number, shut = 0.1) => k * (this.g.door(id).isOpen ? 1 : shut), fan = s.damper === 'quarters', air = 0.07;
    const w: Way[] = [['shake', 'pits', 0.06], ['shake', 'moon', 0.016 + d('d_shake', 0.03)], ['pits', 'pump', 0.02 + d('d_pp', 0.04)], ['pits', 'fan', d('d_pf', 0.05)], ['moon', 'cora', d('d_moon', 0.03)], ['pump', 'cora', d('d_pump', 0.03)], ['moon', 'drill', s.turned ? 0.05 : 0.012], ['corb', 'mess', 0.012], ['corb', 'radio', 0.004], ['ctrl', 'radio', d('d_ctrl', 0.03)]];
    if (s.intake === 'pits') w.push(['pits', 'supply', 0.3]);
    w.push(['supply', 'corb', fan ? air : 0.001], ['supply', 'mess', fan ? air : 0.001], ['supply', 'cine', fan ? air * 0.42 : 0.001], ['supply', 'ctrl', fan ? 0.001 : air]);
    return w;
  }
  private flow(dt: number) {
    const s = this.s, c = s.c, in_: Record<string, number> = {}, ext = s.extract, x = this.g.skill.expert, src = s.leak && this.g.time >= s.burnt ? (s.flare ? 0.82 : 1) : 0;
    /** Draught of each room: how fast it airs by itself. The gale keeps the moon pool and the drill floor clean until it turns. */
    const out: Record<Room, number> = { shake: ext ? 0.055 : 0.012, pits: ext ? 0.1 : 0.01, pump: ext ? 0.05 : 0.012, moon: s.turned ? 0.012 : 0.024, fan: 0.03, gen: 0.2, cora: 0.03, supply: s.intake === 'sea' ? 0.3 : 0.015, corb: 0.012, mess: 0.012, cine: 0.022, ctrl: 0.011, radio: 0.03, drill: s.turned ? 0.03 : 0.12 }; void x;
    for (const r of IDS) in_[r] = -out[r] * c[r]; in_.shake += 0.12 * (src - c.shake) * (src || c.shake < 0.01 ? 1 : 0.15);
    // with the flare shut the well has only the rig to blow into
    if (src && !s.flare) { in_.pits += 0.026; in_.pump += 0.013; }
    // with the wind from the other side the sea intake lies in the lee of the shakers
    if (s.turned && s.intake === 'sea') in_.supply += 0.3 * 0.62 * src;
    for (const [a, b, k] of this.ways()) { const q = k * (c[a] - c[b]); in_[b] += q; if (q < 0) in_[a] -= q; }
    for (const r of IDS) c[r] = Math.min(1, Math.max(0, c[r] + in_[r] * dt));
  }

  /** Everything that would burn if it caught here. */
  body(r: Room): Room[] { const c = this.s.c; if (c[r] < BURN) return []; const seen = new Set<Room>([r]), q = [r]; const w = this.ways(); while (q.length) { const a = q.pop()!; for (const [i, j, k] of w) { const o = i === a ? j : j === a ? i : null; if (o && k > 0.0035 && !seen.has(o) && c[o] >= 0.25) { seen.add(o); q.push(o); } } } return [...seen]; }
  /** Would a flash here take a charge or one of these men with it? */
  dear(r: Room, not?: Npc) { const b = this.body(r); return CHARGES.some((c) => c.room && this.s.live[c.id] && b.includes(c.room)) || (b.includes('cine') && !this.g.vars.crew) || this.g.npcs.some((n) => n !== not && n.alive && b.includes(this.room(n.pos)!)); }

  /** A spark at a point. True if it caught. */
  spark(p: THREE.Vector3, why: 'shot' | 'lamp' | 'their shot') {
    const g = this.g, r = this.room(p); if (!r || g.over) return false; const b = this.body(r); if (!b.length) return false; const s = this.s, pl = g.player, inside = (q: THREE.Vector3) => { const o = this.room(q); return !!o && b.includes(o); };
    const who = { shot: 'Your shot', lamp: 'A broken lamp', 'their shot': 'A guard\'s shot' }[why], hot = CHARGES.find((c) => c.room && s.live[c.id] && b.includes(c.room)), hurt = inside(pl.pos); for (const o of b) s.c[o] = 0; s.burnt = g.time + 40; s.flashes++;
    this.fire(b, p); for (const n of g.npcs) if (n.alive && inside(n.pos)) n.die('chest', rng.range(-3, 3)); for (const l of g.level.lamps) if (!l.broken && l.d.breakable !== false && inside(new THREE.Vector3(...l.d.pos))) g.level.setLight(l.d.id, false, true);
    if (hot) { g.fail(`${who} set off the gas, and the flash reached the live charge on the ${hot.name}.`); return true; } if (b.includes('cine') && !g.vars.crew) { g.fail(`${who} set off the gas, and it burned through the cinema. The crew was still in there.`); return true; }
    if (hurt) { if (g.skill.easy && pl.hp > 0.75) { pl.hp -= 0.7; pl.hurtT = 11; g.pipe.dim = 0.35; } else { pl.hp = 0; pl.dead = true; g.fail(`${who} set off the gas, and you were standing in it.`); return true; } }
    // the first may have been an accident; two are not
    const at = p.clone(); if (s.flashes > 1) g.alarm('Two fires in one night. They know somebody is aboard.', at, true); else { g.note('A flash. They will take it for an accident, once.'); for (const n of g.npcs) if (n.alive && !n.d.civilian && n.id !== 'maddern' && n.mode === 'routine' && n.pos.distanceTo(at) < 24) n.investigate(at.clone(), 'hear', true); }
    void why; return true;
  }
  private fire(b: Room[], p: THREE.Vector3) {
    const g = this.g; g.sound('explosion', p, 1, { ref: 9 }); (g as unknown as { flash: number; shake: number }).shake = p.distanceTo(g.player.pos) < 25 ? 1.6 : 0.6; g.vars.flashAt = g.time;
    const boxes = ROOMS.filter((r) => b.includes(r.id)); let k = 0; for (const r of boxes) for (let i = 0; i < Math.ceil(26 / boxes.length); i++, k++) { const q = new THREE.Vector3(r.lo[0] + Math.random() * (r.hi[0] - r.lo[0]), r.lo[1] + 0.4 + Math.random() * Math.min(3, r.hi[1] - r.lo[1]), r.lo[2] + Math.random() * (r.hi[2] - r.lo[2])); g.fx.puff(k % 3 ? 'muzzle_flash_a' : 'smoke_puff', q, new THREE.Vector3((Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 3), 0.9 + Math.random(), k % 3 ? 0.45 : 2.6, k % 3 ? { add: true, glow: 1, op: 0.9, grow: 3 } : { op: 0.5, grow: 1.4 }); }
  }

  /** What makes sparks: every shot where it is fired and where it strikes, every lamp shot out. */
  private sparks() {
    const g = this.g, v = new THREE.Vector3(), d = new THREE.Vector3();
    g.on('shot', (x) => { const o = (x as { pos: THREE.Vector3 }).pos; if (this.spark(o, 'shot')) return; g.cam.getWorldDirection(d); const h = g.level.physics.ray('bullet', o, d, 90); if (h) this.spark(v.copy(o).addScaledVector(d, Math.max(0, h.t - 0.15)), 'shot'); });
    g.on('lamp', (x) => { const l = x as Lamp; if (l?.d?.pos && l.broken) this.spark(v.set(...l.d.pos), 'lamp'); });
  }
  /** Teaches a man with a gun the same rule: in gas, or into gas with something dear in it, he does not fire. He comes on and strikes. */
  teach(n: Npc) {
    const g = this.g, q = n as unknown as { shoot: () => void; shotT: number }, old = q.shoot.bind(n); let warned = -99, blow = 0;
    q.shoot = () => {
      const pl = g.player, mine = this.at(n.pos) >= BURN, r = this.room(pl.pos), there = r !== null && this.s.c[r] >= BURN, reach = n.pos.distanceTo(pl.pos) < 1.5;
      if (!mine && !there) return old();
      if (reach) { if (g.time > blow) { blow = g.time + 1.3; g.sound('takedown', n.pos, 0.9); g.hurtPlayer(n); } q.shotT = 0.25; return; }
      if (!mine && there && !this.dear(r!, n)) { if (g.time - warned > 8) { warned = g.time; g.say(n, 'guard_alert', 1); q.shotT = g.skill.easy ? 2.8 : 1.9; return; } old(); this.spark(pl.pos.clone().setY(pl.pos.y + 1), 'their shot'); return; }
      // he will not fire: he walks up to him
      q.shotT = 0.12; const nav = n as unknown as { path: THREE.Vector3[]; goTo(p: THREE.Vector3): boolean; follow(dt: number, s: number): boolean }; nav.goTo(pl.pos); for (let i = 0; i < 14; i++) nav.follow(1 / 120, 3.0);
    };
  }
}
