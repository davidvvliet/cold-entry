/** Who is on the train and what they do all night. */
import * as THREE from 'three';
import { DT, type Game } from '../../game';
import { hash } from '../../core/rng';
import type { Npc, Stop } from '../../actors/npc';
import { because } from '../../cause';
import type { V3 } from '../../core/mesh';
import type { Door } from '../../world/level';
import { DOME, DOORS, type Room } from './build';
import { BODY, NAVZ, P, SUPPER, X, boreAt, nextBore, where } from './plan';
import type { World } from './world';

type Part = 'supper' | 'home' | 'bed';
export const HOME = 60, CALM = 240;
const S = (p: string | V3, wait = 0, o: Partial<Stop> = {}): Stop => ({ p, wait, ...o });

/** in the lookout, and on the floor under it */
const SEAT = P(6, DOME.u + 0.1, 1.62, DOME.z), FOOT = P(6, DOME.u + 0.06, 0, 0.16);
export class People {
  rehm!: Npc; kolb!: Npc; wenzel!: Npc; dressler!: Npc; fink!: Npc; steward!: Npc;
  /** what the courier is doing by the clock */ part: Part = 'supper'; /** he lies down */ lying = 0; /** he has stirred at a noise; a second one wakes him */ stir = 0; /** sits up awake until then */ awake = -1;
  /** the search for the case */ hunt: { t: number; stop: number } | null = null; onHome: () => void = () => {}; onHunt: (reason: string) => void = () => {}; onHuntEnd: () => void = () => {}; /** Kolb looks into the bedroom */ onLook: () => void = () => {}; /** he stands in front of the curtain, before Rehm comes in */ onRound: () => void = () => {};
  private slides: { n: Npc; from: THREE.Vector3; to: THREE.Vector3; t: number }[] = []; private routes: Record<string, Stop[]> = {}; private ring = 0; private rung = -1;

  constructor(private g: Game, private w: World) {
    const man = (id: string, name: string, look: Record<string, unknown>, route: Stop[], o: Record<string, unknown> = {}) => { const n = g.npc({ id, name, look: { seed: id.length * 31 + id.charCodeAt(1), ...look }, route, ...o } as never); this.routes[id] = route; return n; };
    const civ = { armed: false, civilian: true }, bare = { weapon: 'none' };
    // 0: the baggage master
    man('toller', 'Toller', { outfit: 'engineer', head: 'm2', hat: true, face: 2, build: 1.06, ...bare }, [S('t_desk', 62, { pose: 'sit_desk' }), S('t_stove', 8, { pose: 'warm_hands' }), S('t_desk', 34, { pose: 'sit_desk' }), S('t_hold', 5, { pose: 'clipboard' }), S('t_far', 6, { pose: 'clipboard' }), S('t_vest', 5)], { ...civ, torch: true });
    // 1: the mail
    const hatch = (open: boolean) => () => { const d = g.door('mailn'), n = g.get('hauk')!; if (n.mode === 'routine') g.openDoor(d, open, n); };
    man('hauk', 'Hauk', { outfit: 'soldier', head: 'm3', weapon: 'uzi', face: 0 }, [S('h_table', 20, { pose: 'read' }), S('h_west', 5), S('h_door', 2, { on: hatch(true) }), S('h_door', 12, { pose: 'smoke' }), S('h_door', 1, { on: hatch(false) }), S('h_east', 5)], {});
    man('sorter', 'Pauli', { outfit: 'waiter', head: 'm6', face: 2, ...bare }, [S('sorter', 9999, { pose: 'operate' })], civ);
    // 2: a conscript who cannot sleep
    man('imre', 'Imre', { outfit: 'soldier', head: 'm1', hat: false, ...bare }, [S('i_win', 26, { pose: 'smoke' }), S('i_west', 9), S('i_win', 18, { pose: 'smoke' }), S('i_wc', 14, { pose: 'piss' })], { ...civ, speed: 1.05 });
    // 3: the steward
    this.steward = man('benedikt', 'Benedikt', { outfit: 'waiter', head: 'm5', face: 0, ...bare }, [S('b_seat', 46, { pose: 'sit' }), S('b_pantry', 9, { pose: 'operate' })], civ);
    // 4 and 5: kitchen and dining car
    man('osk', 'Osk', { outfit: 'waiter', head: 'm6', build: 1.1, ...bare }, [S('o_range', 13, { pose: 'operate' }), S('o_pass', 8, { pose: 'operate' }), S('o_range2', 11, { pose: 'operate' }), S('o_pass', 5), S('o_cold', 7, { pose: 'operate' })], civ);
    man('laszlo', 'Laszlo', { outfit: 'waiter', head: 'm0', ...bare }, [S('l_bar', 14, { pose: 'clipboard' }), S('l_t1', 5), S('l_t2', 7), S('l_bar', 16), S('l_pass', 6), S('l_t2', 5)], civ);
    man('madame', 'Madame Orlay', { outfit: 'guest_f', head: 'f2', ...bare }, [S('madame', 9999, { pose: 'table' })], { ...civ, passive: true, tag: 'ignore' });
    // the courier and his man
    this.rehm = man('rehm', 'Rehm', { outfit: 'suit', head: 'm7', ...bare }, [S('r_table', 9999, { pose: 'eat' })], { ...civ, sight: 0.6 });
    this.kolb = man('kolb', 'Kolb', { outfit: 'suit_grey', head: 'm1', weapon: 'skorpion', build: 1.08 }, [S('k_table', 9999, { pose: 'eat' })], { torch: true, leaves: true });
    // 6: the guarded coach
    this.dressler = man('dressler', 'Dressler', { outfit: 'castle', head: 'm0:0^', weapon: 'mp5' }, [S('d_post', 24), S('d_vest', 9, { pose: 'smoke' })], { torch: true });
    this.fink = man('fink', 'Fink', { outfit: 'castle', head: 'm3', weapon: 'mp5' }, [S('f_east', 8), S('f_mid', 9, { pose: 'smoke' }), S('f_west', 5), S('f_mid', 4), S('f_room', 15, { pose: 'read' }), S('f_dome', 1, { yaw: 180, on: () => this.climb(true) }), S(SEAT, 16, { pose: 'sit', yaw: 90 }), S(SEAT, 30, { pose: 'sit', yaw: 90, on: () => this.climb(false) }), S(FOOT, 1), S('f_west', 1) /* down from the lookout he goes to the far end first: who lies in the duct cannot see him up there, takes the corridor for empty, and would have him under the last grille six seconds later. He sits up there ten seconds less for it, so that his round stays as long as it was: longer, he fell out of step with Kolb and the waiter, and nobody got past coach 5 any more */], { torch: true, start: 4 });
    man('moritz', 'Moritz', { outfit: 'soldier', head: 'm5', hat: false, ...bare }, [S(P(6, 3.25, 0.62, 1.38), 9999)], { armed: false, passive: true });
    // the conductor: 2 to 6 and back, looking into every compartment that is not bolted
    const look = (i: number, r: Room): Stop[] => [S(`w_${i}${r}`, 0.6, { on: () => this.peek(i, r) }), S(`w_${i}${r}`, 2.2, { on: () => this.peeked(i, r) })];
    const out = [S('w_2w', 6), ...look(2, 'b'), ...look(2, 'd'), ...look(3, 'b'), S('w_4', 5), S('w_5', 6, { pose: 'clipboard' }), ...look(6, 'c'), ...look(6, 'd'), S('w_6e', 6, { pose: 'clipboard' })];
    // as long as Rehm sits at table the guards' coach is shut to him: he turns round in the dining car
    const back = [S('w_4', 5), ...look(3, 'b'), ...look(2, 'd'), S('w_2seat', 24, { pose: 'clipboard' }), ...look(2, 'b')], full = [...out, ...look(6, 'd'), S('w_5', 5), ...back], n5 = out.findIndex((q) => q.p === 'w_5'), short = [...out.slice(0, n5 + 1), ...back], more = full.length - short.length, dine = () => this.partAt(w.time()) === 'supper';
    this.wenzel = man('wenzel', 'Wenzel', { outfit: 'officer', head: 'm2:0^', hat: true, face: 0, ...bare }, dine() ? short : full, { ...civ, start: g.time < 5 ? n5 : 0, speed: 1.15 }); this.routes.wenzel = full;
    g.every(0.5, () => { const n = this.wenzel, r = n.d.route, to = dine() ? short : full; if (r === to || (r !== short && r !== full)) return; if (n.stop <= n5) n.d.route = to; else if (to === full) { n.stop += more; n.d.route = to; } else if (n.stop > n5 + more) { n.stop -= more; n.d.route = to; } });

    this.eyes(this.rehm); this.eyes(this.kolb);
    { const n = this.rehm, hear = n.hear.bind(n); n.hear = (p, d, r, kind, from) => { if (!this.lying) { hear(p, d, r, kind, from); return; } this.disturb(1 - d / r, kind); }; }
    const m = g.get('moritz')!; m.state.pose = 'stand';
    g.on('panic', (x) => { const n = x as Npc; if (n !== this.rehm) g.noise(n.pos, 9, 'shout', n); if (n === this.rehm) this.woken('Rehm called for his man.'); });
    const told = new Set<string>(); g.on('fled', (x) => { const n = x as Npc; if (told.has(n.id)) return; told.add(n.id); g.after(n.id === 'toller' ? 9 : 5, () => { if (n.dead || g.over) return; if (w.loose) { if (this.kolb.alive && this.kolb.mode !== 'alert') { this.kolb.poi.copy(n.poi); this.kolb.lastSeen.copy(n.poi); this.kolb.why ??= because(n, 'called for help'); this.kolb.goAlert(false); } told.delete(n.id); return; } g.alarm(because(n, n.id === 'toller' ? 'rang the guards from the telephone in the van' : 'reached the train telephone'), n.poi); }); });
    g.on('kill', (x) => { const n = x as Npc; n.model.group.rotation.x = 0; if (n === this.fink && this.up6) { this.up6 = false; n.pos.set(...FOOT); n.prev.copy(n.pos); } });
    // somebody who sits down goes round the arm of the bench, not through it
    const t = w.time(); this.part = this.partAt(t); g.after(0.02, () => this.settle(true)); g.every(DT, () => this.tick());
    // a train is one man wide: two who meet turn their shoulders, and whoever stands behind a door that opens steps out of its way. Only the player holds a door
    const doors = g as unknown as { doorHits(d: Door): boolean }, hits = doors.doorHits.bind(g); doors.doorHits = (d) => { if (d.target <= d.angle) return hits(d); const all = g.npcs; g.npcs = []; try { return hits(d); } finally { g.npcs = all; } };
    g.every(0.1, () => this.makeWay()); g.every(0.1, () => this.sleepSound());
    g.every(0.3, () => { const on = !this.lying, l = g.level.lamps.find((q) => q.d.id === 'l7_bed'); if (!l || l.on === on || l.broken || !this.rehm.alive) return; g.level.setLight('bed7', on); g.sound('light_switch', new THREE.Vector3(...l.d.pos), 0.5); });
  }
  /** Fink sits in the glass lookout on the roof of coach 6 and watches the roofs as far as the dining car. Not in a tunnel: there is nothing to see. */
  up6 = false;
  private climb(up: boolean) { const n = this.fink; if (up === this.up6 || !n.alive) return; this.up6 = up; n.d.sight = up ? 2 : 1; this.sit(n, up ? SEAT : FOOT); this.g.sound('metal_step_above', n.pos, 0.5); }
  /** asleep, or his eyes on his plate: he sees nothing, or little */
  private eyes(n: Npc) { const e = n as unknown as { sight(): number; lookAround(): void }, see = e.sight.bind(n), look = e.lookAround.bind(n); e.sight = () => (this.lying && n === this.rehm ? 0 : see()); e.lookAround = () => { if (!(this.lying && n === this.rehm)) look(); }; }
  /** the first supper ends then, by `World.time`; sooner when the dining car goes dark */ early = SUPPER[0][1]; /** and the second */ early2 = SUPPER[1][1];
  partAt(t: number): Part { const meals = SUPPER.map(([a, b], i) => [a, i ? this.early2 : this.early]); for (const [a, b] of meals) if (t >= a && t < b) return 'supper'; for (const [, b] of meals) if (t >= b && t < b + HOME) return 'home'; return 'bed'; }

  /** The dining car is dark: the waiter goes through the kitchen to the panel. */
  relight(done: () => void) { const n = this.g.get('laszlo'); if (!n?.alive) return; if (n.mode !== 'routine') { this.g.after(5, () => this.relight(done)); return; } this.send(n, [S('l_bar', 3.5), S('l_panel', 3, { pose: 'operate', on: () => this.g.after(1.8, () => { if (n.alive && n.mode === 'routine') done(); }) }), S('l_bar', 1, { on: () => this.send(n, this.routes.laszlo) })]); }

  // ---- the courier's evening ----------------------------------------------------------------------------------
  /** Put the two where the clock wants them. `now`: at once, at the start of the mission or after a checkpoint. */
  settle(now = false) {
    const g = this.g, r = this.rehm, k = this.kolb; if (!r.alive || this.hunt) return; this.up();
    if (this.part === 'supper') {
      this.send(r, [S(P(5, 11.86, 0, -0.35), 0.8, { on: () => this.sit(r, P(5, 11.86, 0, 0.95)) }), S(P(5, 11.86, 0, 0.95), 9999, { pose: 'eat', yaw: 90 })]);
      if (k.alive) this.send(k, [S(P(5, 11.55, 0, -0.35), 0.8, { on: () => this.sit(k, P(5, 11.86, 0, -1.12)) }), S(P(5, 11.86, 0, -1.12), 12, { pose: 'eat', yaw: 90, on: () => { this.sat = g.time; }, until: () => g.time - this.sat > 3 && this.served() }), S(P(5, 11.55, 0, -0.35), 3.4, { yaw: -90 })]);
      if (now) { r.pos.set(...P(5, 11.86, 0, 0.95)); r.prev.copy(r.pos); r.stop = 1; if (k.alive) { k.pos.set(...P(5, 11.86, 0, -1.12)); k.prev.copy(k.pos); k.stop = 1; } }
    } else if (this.part === 'home') {
      this.send(r, [S('r_desk', 9999, { pose: 'read' })]); if (k.alive) this.send(k, [S('r_night', 4.4, { yaw: -90, on: () => this.onRound() }), S('k_parl', 7), S('k_cor', 4), S('k_vest', 9999)]); // he goes through the rooms before Rehm sits down
      if (now) { this.jump(r, 'r_desk'); if (k.alive) this.jump(k, 'k_vest'); }
    } else {
      this.send(r, [S('r_bed', 1.2, { on: () => { if (this.g.time > this.awake) this.lie(); } }), S('r_night', 9999, { pose: 'sit', until: () => this.g.time > this.awake })]);
      if (k.alive) this.send(k, [S('k_vest', 20, { pose: 'smoke' }), S('k_cor', 5), S(P(7, 6.65, 0, NAVZ), 3.4, { yaw: 180, on: () => { this.g.openDoor(this.g.door('d7bed'), true, k); this.g.after(1.6, () => { if (k.alive && k.mode === 'routine') this.onLook(); }); } }), S(P(7, 6.65, 0, NAVZ), 0.5, { yaw: 180, on: () => this.g.closeDoor(this.g.door('d7bed'), k) }), S('k_vest', 26), S('k_parl', 9)]); if (k.alive && !now) k.stop = 1; // the first look comes soon after the lamp is out
      if (now) { this.jump(r, 'r_bed'); if (k.alive) this.jump(k, 'k_vest'); }
    }
  }
  /** Kolb sits down at table */ private sat = -1;
  /** The waiter has just left their table: whenever nobody stands beside them any more, Kolb gets up and looks round, and then he eats. So the two are out of the way together at every round of the waiter */
  private served() { const l = this.g.get('laszlo'); return !!l?.alive && l.mode === 'routine' && (l.stop === 3 || l.stop === 0) && l.state.speed > 0.1 && l.pos.x > X(5, 8.8) && l.pos.x < X(5, 10.3); }
  private jump(n: Npc, m: string) { n.pos.copy(this.g.where(m)); n.prev.copy(n.pos); }
  send(n: Npc, route: Stop[]) { n.d.route = route; n.stop = 0; if (n.mode === 'routine' || n.mode === 'notice' || n.mode === 'investigate') { const w = n.wary; n.resume(); n.wary = w; } }
  private sit(n: Npc, to: V3) { n.frozen = true; this.slides.push({ n, from: n.pos.clone(), to: new THREE.Vector3(...to), t: 0 }); }
  /** How he breathes: loud for about three seconds, then nothing for two, now and then for five. What clinks while he breathes out he does not hear. */
  private snore = { n: 0, to: -1, next: 0 };
  /** so many seconds more of the loud half; 0 = it is quiet */ snoring() { return this.lying ? Math.max(0, this.snore.to - this.g.time) : 0; }
  private sleepSound() { const g = this.g, s = this.snore; if (!this.lying || !this.rehm.alive || g.time < s.next || (this.stir && g.time - this.stir < 5)) return; const rate = g.skill.easy ? 0.74 : g.skill.expert ? 1 : 0.88, q = hash(++s.n * 1.7); s.to = g.time + 2.7 / rate; s.next = s.to + (q > 0.8 ? 4.6 : 1.3 + q * 1.6); g.sound('breath_calm', this.rehm.pos, 2.2, { rate, bus: 'voice', ref: 2 }); }
  private lie() { const r = this.rehm; this.lying = 1; this.stir = 0; r.pos.set(...P(7, 4.42, 0.6, 1.36)); r.prev.copy(r.pos); r.yaw = r.prevYaw = Math.PI; r.frozen = true; r.state.pose = 'stand'; r.state.speed = 0; }
  private up() { const r = this.rehm; if (!this.lying) return; this.lying = 0; r.frozen = false; r.model.group.rotation.x = 0; this.jump(r, 'r_bed'); }
  /** A noise beside the bed. The first makes him turn over, the next wakes him. */
  private disturb(k: number, kind: string) {
    const g = this.g; if (k <= 0) return; if (kind === 'shot' || kind === 'shout' || kind === 'alarm') { this.woken('Rehm woke and called for his man.'); return; } if (g.time < this.stir + 1.2 && this.stir) return;
    if (this.stir && g.time - this.stir < 9) { if (k > 0.25) this.woken('Rehm woke and found somebody beside his bed.'); else this.stir = g.time; return; } if (k < 0.12) return; this.stir = g.time; g.sound('cloth', this.rehm.pos, 1); g.sound('breath_calm', this.rehm.pos, 1.6, { rate: 1.25, bus: 'voice', ref: 2 }); if (k > 0.7) g.after(1, () => this.woken('Rehm woke and called for his man.'));
  }
  woken(reason: string) {
    const g = this.g, r = this.rehm; if (!r.alive || g.over || g.time < this.awake - CALM + 6) return; this.awake = g.time + CALM; this.up(); g.sound('guard_alert', r.pos, 0.9, { bus: 'voice', ref: 2.5 }); g.noise(r.pos, 12, 'shout', r); const see = r.pos.distanceTo(g.player.pos) < 4.5;
    if (this.kolb.alive) { this.kolb.lastSeen.copy(see ? g.player.pos : r.pos); this.kolb.poi.copy(r.pos); this.kolb.why ??= reason; this.kolb.goAlert(false); } this.send(r, [S('r_night', 9999, { pose: 'sit', until: () => g.time > this.awake }), S('r_bed', 1.2, { on: () => this.lie() })]); r.mode = 'routine'; g.tell(`${reason} He will sit up for some minutes now.`);
  }

  /** Whoever comes face to face with another in a corridor passes him shoulder to shoulder. */
  private makeWay() {
    const l = this.g.npcs; for (const n of l) n.slim = Math.max(0, n.slim - 0.12);
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const a = l[i], b = l[j]; if (a.dead || b.dead || Math.abs(a.pos.y - b.pos.y) > 1) continue; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, e = Math.hypot(dx, dz); if (e > 1.5 || e < 0.01) continue;
      const f = (n: Npc, s: number) => (-Math.sin(n.yaw) * dx - Math.cos(n.yaw) * dz) * s / e; const fa = f(a, 1), fb = f(b, -1); if ((fa > 0.5 && (fb > 0.2 || b.state.speed < 0.05)) || (fb > 0.5 && (fa > 0.2 || a.state.speed < 0.05))) a.slim = b.slim = Math.min(1, Math.max(a.slim, b.slim) + 0.34);
    }
  }
  /** Get him out of bed without a fright: the wheels have stopped. */
  rouse() { this.awake = 1e9; this.up(); }
  /** Kolb goes to bring the case from the cloakroom. */
  fetch(then: () => void) { const k = this.kolb, d = this.g.door('cloak'); if (!k.alive || k.mode !== 'routine') { if (k.alive) this.g.after(4, () => this.fetch(then)); return; } this.send(k, [S(P(5, 13.3, 0, -0.7), 6, { yaw: 180, on: () => { this.g.openDoor(d, true, k); this.g.after(1.6, () => { if (k.alive && k.mode === 'routine') then(); }); } }), S('k_table', 999)]); }

  // ---- the conductor ------------------------------------------------------------------------------------------
  private peek(i: number, r: Room) { const g = this.g, d = g.door(`d${i}${r}`), n = this.wenzel; if (n.mode !== 'routine') return; if (d.locked) { g.sound('door_locked', d.center, 0.8); g.after(0.7, () => g.sound('knock_door', d.center, 0.7)); return; } g.openDoor(d, true, n); }
  private peeked(i: number, r: Room) { const g = this.g, d = g.door(`d${i}${r}`); if (d.locked) return; g.after(1.9, () => { if (this.wenzel.mode === 'routine') g.closeDoor(d, this.wenzel); }); }

  /** The bell in one of the steward's compartments. */
  bell(r: 'a' | 'b' | 'c' | 'd') { const g = this.g, n = this.steward; g.sound('door_bell', g.where('b_seat'), 0.9); if (!n.alive || n.mode !== 'routine' || this.rung === g.time) return; this.rung = g.time; this.ring++; const id = this.ring; g.after(1.6, () => { if (!n.alive || n.mode !== 'routine' || id !== this.ring) return; this.send(n, [S('b_' + r, 1.4, { on: () => { const d = g.door('d3' + r); if (d.locked) { g.sound('knock_door', d.center, 0.8); return; } g.openDoor(d, true, n); } }), S('b_in_' + r, 7), S('b_' + r, 1, { on: () => { const d = g.door('d3' + r); if (!d.locked) g.closeDoor(d, n); } }), S('b_seat', 9999, { pose: 'sit' })]); g.after(45, () => { if (id === this.ring && n.alive && n.mode === 'routine') this.send(n, this.routes.benedikt); }); }); }

  // ---- the search ---------------------------------------------------------------------------------------------
  /** The case is gone: from the tail to the engine, every room that is not bolted. Three men, one in front, one behind, one who opens the doors. */
  search(reason: string) {
    const g = this.g; if (this.hunt || g.over) return; this.hunt = { t: g.time, stop: 0 }; this.onHunt(reason); if (this.rehm.alive) { this.up(); this.awake = 1e9; this.send(this.rehm, [S('r_desk', 9999)]); }
    // single file, for the corridor is one man wide: Dressler goes ahead and holds the next vestibule, Fink opens the rooms, Kolb closes up behind and has the tail to himself first
    const men = [this.dressler, this.fink, this.kolb].filter((n) => n.alive), last = S(P(2, 1.75, 0, NAVZ), 9999), front: Stop[] = [], doors: Stop[] = [], back: Stop[] = []; let coach = 7; const open = (d: ReturnType<Game['door']>, n: Npc) => { if (!d) return; if (d.locked) { g.sound('door_locked', d.center, 1); g.after(0.6, () => g.sound('knock_door', d.center, 1)); } else { g.openDoor(d, true, n); g.after(4.5, () => g.closeDoor(d, n)); } };
    const rooms: Record<number, Room[]> = { 6: ['d', 'c', 'b'], 5: [], 4: [], 3: ['d', 'b', 'wc'], 2: ['d', 'b', 'wc'] }, gap = (i: number, n: () => Npc): Stop => { const at = { done: false }; return S([X(i, BODY + 0.7), 0, 0], 60, { yaw: i % 2 ? 0 : 180, on: () => { at.done = false; this.lookOut(n(), i, () => { at.done = true; }); }, until: () => at.done }); };
    const [a, m, z] = [men[0], men[1] ?? men[0], men[2] ?? men[1] ?? men[0]]; if (!a) { this.hunt = null; return; }
    // Kolb: his own coach, then the gap behind the guards' coach
    back.push(S(P(7, 6.65, 0, NAVZ), 2.5, { yaw: 180, on: () => open(g.door('d7bed'), z) }), S(P(7, 2.45, 0, NAVZ), 2.5, { yaw: 180, on: () => open(g.door('d7bath'), z) }), gap(6, () => z));
    for (let i = 6; i >= 2; i--) {
      if (i < 6) front.push(gap(i, () => a)); front.push(S(P(i, 0.7, 0, 0), 90, { yaw: 90, until: () => coach < i })); doors.push(S(P(i, 13.2, 0, i === 5 ? -0.75 : NAVZ), i === 6 ? 10 : 1, { yaw: 90, on: () => { coach = i; } }));
      if (i === 5) doors.push(S(P(5, 13.3, 0, -0.75), 2.5, { yaw: 180, on: () => open(g.door('cloak'), m) }), S(P(5, 7, 0, -0.35), 4)); if (i === 4) doors.push(S(P(4, 7, 0, NAVZ), 3, { yaw: 180 }), S(P(4, 2.45, 0, NAVZ), 2, { yaw: 180 }));
      for (const r of rooms[i]) doors.push(S(P(i, DOORS[r], 0, NAVZ), 3.2, { yaw: 180, on: () => open(g.door(`d${i}${r}`), m) })); doors.push(S(P(i, 1.75, 0, i === 5 ? -0.3 : NAVZ), 0.5, { on: () => { coach = i - 1; } })); back.push(S(P(i, 14.7, 0, 0), 90, { yaw: -90, until: () => coach < i }));
    }
    const go = (n: Npc, l: Stop[]) => { n.d.loop = false; if (n.mode === 'alert' || n.mode === 'search') n.resume(); this.send(n, l); n.wary = 1; }; if (men.length === 1) go(a, [...doors, last]); else { go(a, [...front, S(P(2, 0.7, 0, 0), 9999)]); go(m, [...doors, last]); if (men[2]) go(z, [...back, S(P(2, 14.7, 0, 0), 9999)]); }
    g.sound('radio_chatter', this.kolb.pos, 0.9, { ref: 3 }); const w0 = this.wenzel; if (w0.alive) this.send(w0, [S('w_2seat', 9999)]);
    g.every(1, () => { const h = this.hunt; if (!h || g.over) return; if (!m.alive || coach < 2 || g.time - h.t > 280) this.calm(men); });
  }
  /** Between two coaches one of them unlaces the canvas and puts his torch out: down into the pocket on that side, and up over the bellows. Never in a tunnel: he knows the thirty centimetres as well as you do. The pocket on the other side he cannot see. */
  private lookOut(n: Npc, i: number, done: () => void) {
    const g = this.g, x = X(i, BODY + 0.7), z = i % 2 ? -1 : 1, gr = g.level.grates.find((q) => q.d.id === 'flap' + i), at = new THREE.Vector3(x, 1, z * 0.6); let t = -1, waited = 0;
    const it = g.every(0.1, () => {
      const end = () => { it.dead = true; done(); }; if (!n.alive || !this.hunt) { end(); return; } if (n.mode !== 'routine') return; const s = this.w.s, b = boreAt(x, s), q = nextBore(x, s);
      if (t < 0) { if (b || (q && q.m / this.w.v < 6)) { if ((waited += 0.1) > 60) end(); return; } t = 0; g.sound('cloth', at, 1.6, { ref: 3 }); g.sound('key_jingle', at, 0.5, { ref: 3 }); return; }
      t += 0.1; if (t > 0.7 && t < 0.81) g.sound('cloth', at, 1.6, { ref: 3 }); if (t > 1.5 && gr && !gr.open) { gr.setOpen(); g.level.sound.closed.set(gr.d.id, 0); g.sound('vent_grate_off', at, 0.7); }
      if (t > 1.7 && t < 4.6) { const p = g.player.pos, near = Math.abs(p.x - x) < 0.8 && p.y < 3.1; if (near && (p.y > 1.8 || p.z * z > 0.45)) { n.lastSeen.copy(p); n.sus = 1; n.goAlert(true); end(); return; } }
      if (t > 4.8) end();
    }, 0);
  }
  private calm(men: Npc[]) { if (!this.hunt) return; this.hunt = null; this.awake = this.g.time + CALM; for (const n of men) if (n.alive) { n.d.loop = true; if (n !== this.kolb) this.send(n, this.routes[n.id]); } if (this.wenzel.alive) this.send(this.wenzel, this.routes.wenzel); this.onHuntEnd(); this.part = this.partAt(this.w.time()); this.settle(); }

  private tick() {
    const g = this.g, t = this.w.time();
    for (const s of this.slides) { s.t = Math.min(1, s.t + DT / 0.75); const k = s.t * s.t * (3 - 2 * s.t); s.n.prev.copy(s.n.pos); s.n.pos.lerpVectors(s.from, s.to, k); if (s.t >= 1) { s.n.frozen = false; const q = s.n.d.route.findIndex((o) => Array.isArray(o.p) && Math.hypot(o.p[0] - s.to.x, o.p[2] - s.to.z) < 0.05); if (q >= 0) { s.n.stop = q; (s.n as unknown as { calmPose: boolean }).calmPose = false; } } } this.slides = this.slides.filter((s) => s.t < 1 && !s.n.dead);
    const p = this.partAt(t); if (p !== this.part && !this.hunt && !this.w.loose) { this.part = p; this.settle(); if (p === 'home') this.onHome(); }
    const f = this.fink; if (this.up6 && f.alive && !f.frozen && (f.d.route !== this.routes.fink || (f.mode !== 'routine' && f.mode !== 'notice'))) this.climb(false);
    if (this.lying) this.rehm.model.group.rotation.x = -Math.PI / 2; const m = g.get('moritz')!; if (m.alive) { m.frozen = true; m.yaw = m.prevYaw = Math.PI; m.model.group.rotation.x = -Math.PI / 2; }
  }
  /** Which coach is this man in? */
  coach(n: Npc) { return where(n.pos.x).i; }
}
export { X };
