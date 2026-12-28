/** The two loads that move: the crate, and the sand behind it. Each has a few fixed places; between them it is only ever on its way, and stays where he lets go of it. It stops sight, bullets and people, and people's ways are redrawn round it. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { dynBox, type DynBox } from '../../world/physics';
import type { Air, Cab } from './air';
import { CRATE, FEET, MD, MOVES, PLACES, RD, SAND, SAND_AT, SAND_MOVES, inFloor, type Face, type Place, type SandPlace } from './plan';

const V = new THREE.Vector3(), /** metres a second once it moves; so long it takes to get two tonnes going */ PACE = 0.47, START = 1.1, /** metres it carries in silence: in thin air 5.9 */ DIN = 26;
export { DIN };
export interface Where<P extends string> { at: P; to: P | null; f: number; chains: boolean }
interface Spec<P extends string> {
  id: string; name: string; l: number; w: number; /** body, from and to */ y0: number; y1: number; places: Record<P, [number, number]>; moves: { from: P; to: P; face: Face; word: string }[]; state: (c: Cab) => Where<P>;
  /** what holds it: seconds, and what the key says */ hold: number; free: string; /** where he takes hold of the chains, from its middle */ at: [number, number, number]; /** what the key says on the side where he cannot get at it */ far?: string; /** why it cannot go there now */ stop: (to: P, c: Cab) => string; /** not aboard any more */ out?: (c: Cab) => boolean;
}
export const CRATE_SPEC: Spec<Place> = { id: '', name: 'crate', l: CRATE.l, w: CRATE.w, y0: FEET + 0.06, y1: CRATE.h + 0.06, places: PLACES, moves: MOVES, state: (c) => c.load, hold: 2.6, free: 'loosen the chains', at: [-CRATE.l / 2 - 0.02, 0.8, 0], out: (c) => c.out,
  stop: (to, c) => (to === 'mat' && c.load.at === 'rail' && (c.sand.at !== 'aside' || c.sand.to) ? (c.sand.chains ? 'the sand stands in the way: its pins have red ribbons, low on its side' : 'the sand stands in the way: push it aside first') : to === 'rail' && (c.sand.at === 'rail' || c.sand.to === 'rail') ? 'the sand stands there' : to === 'tail' && c.rdT <= 0.98 ? 'the rear door is down' : to === 'tail' && c.ramp < 0.98 ? 'the ramp is up' : '') };
export const SAND_SPEC: Spec<SandPlace> = { id: 's_', name: 'sand', l: SAND.l, w: SAND.w, y0: 0.06, y1: SAND.h, places: SAND_AT, moves: SAND_MOVES, state: (c) => c.sand, hold: 1.6, free: 'pull the pins of the pallet', at: [-0.7, 0.42, -SAND.w / 2 - 0.02], far: 'its pins are on the other side',
  stop: (to, c) => { const crate = c.out ? '' : c.load.to ? 'way' : c.load.at; return to === 'home' && (crate === 'mat' || crate === 'way') ? 'the crate stands there' : to === 'rail' && (crate === 'rail' || crate === 'mat' || crate === 'way') ? 'the crate stands there' : ''; } };

export class Heavy<P extends string = string> {
  box: DynBox; private din = 0;
  constructor(private g: Game, private air: Air, readonly d: Spec<P>) {
    this.box = dynBox([d.l / 2, (d.y1 - d.y0) / 2, d.w / 2], 'wood', { tag: d.name, on: false }); g.level.physics.boxes.push(this.box); this.set(); const s = this.s;
    g.after(0, () => { this.box.on = !this.out; }); g.every(1 / 60, () => { if (this.working && g.time - this.last > 0.05) this.working = this.pace = 0; });
    const chains = g.interact({ id: d.id + 'chains', pos: [0, 0, 0], r: d.far ? 0.62 : 0.45, hold: d.hold, word: d.free, noise: 6, /* two tonnes hang on them: from the first moment one hears and sees that they give */ tick: (f) => { this.slack = f; if (g.time - this.clink > 0.42) { this.clink = g.time; g.sound('chain_link', chains.pos, 0.55 + 0.4 * f, { rate: 0.85 + 0.25 * f }); } }, use: () => { s.chains = false; this.slack = 0; this.hands(); } }); g.every(0.1, () => { if (this.slack && g.time - this.clink > 0.6) this.slack = 0; }); this.grips.push([chains, () => { const [x, z] = this.at(); chains.pos.set(x + d.at[0], d.at[1], z + d.at[2]); return s.chains; }]);
    /* on the face where he would push or pull he learns why nothing gives */ if (!d.far) { const tied = g.interact({ id: d.id + 'tied', pos: [0, 0, 0], r: 0.5, hold: 1, once: false, idle: () => true, word: 'chained down: the chains are at its front end', use: () => { /* they are loosened at the other end */ } }); this.grips.push([tied, () => { const [x, z] = this.at(); this.slide(tied.pos, 'aft', x + d.l / 2 + 0.02, 1.1, z); return !this.out && s.chains; }]); }
    if (d.far) { const far = g.interact({ id: d.id + 'far', pos: [0, 0, 0], r: 0.5, hold: 1, once: false, idle: () => true, word: d.far, use: () => { /* he sees them from the other side only */ } }); this.grips.push([far, () => { const [x, z] = this.at(); far.pos.set(x, 0.75, z + d.w / 2 + 0.02); return s.chains; }]); }
    for (const m of d.moves) {
      const i = g.interact({ id: `${d.id}${m.word.slice(0, 4)}_${m.from}_${m.to}`, pos: [0, 0, 0], r: m.face === 'aft' ? 0.27 : 0.5, hold: 1e6, once: false, idle: () => !s.to && (this.came === m.to || !!this.d.stop(this.goal(m), air.c)), word: () => (!s.to && this.came === m.to ? `it stands right: step back first, then ${m.word}` : this.d.stop(this.goal(m), air.c) || m.word), keep: () => this.working > 0 && !i.done, use: () => { /* the work is in tick */ }, tick: () => { this.pulled = m.word.startsWith('pull') && (m.face !== 'left' || m.from !== ('home' as string)); this.face = m.face; this.push(m.to); } });
      this.grips.push([i, () => { const [x, z] = this.at(); if (m.face === 'left') this.slide(i.pos, 'left', x, m.word.startsWith('pull') ? 1.0 : 1.2, z - d.w / 2 - 0.02); else this.slide(i.pos, m.face, x + (m.face === 'fore' ? -1 : 1) * (d.l / 2 + 0.02), m.face === 'fore' ? 1.15 : m.word.startsWith('pull') ? 0.75 : 1.4, z); return !this.out && !s.chains && /* half way it only goes on where it was going: with both ways offered at one place his hand changed from one to the other */ s.at === m.from && (!s.to || s.to === m.to) && ((m.to as string) !== 'tail' || air.c.rdT > 0.98); }]);
    }
    this.hands(); g.every(0.1, () => this.hands());
  }
  /** Where this pull or push takes it: half way between two places both ends are open to it already. */ private goal(m: { to: P }) { return m.to; }
  /** seconds he has been at it without a break, 0 when he is not */ working = 0; /** he hangs on the strap; otherwise he leans against it */ pulled = false; face: Face = 'aft'; /** 0..1 within a step */ heave = 0; /** metres a second now */ pace = 0; private last = -9; private gait = 0; /** how he stands at it: off its face, and beside its middle */ private stand: [number, number] = [0, 0]; private told = false;
  private grips: [ReturnType<Game['interact']>, () => boolean][] = [];
  get s(): Where<P> { return this.d.state(this.air.c); }
  get out() { return !!this.d.out?.(this.air.c); }
  /** Where its middle is now. */
  at(): [number, number] { const s = this.s, a = this.d.places[s.at], b = this.d.places[s.to ?? s.at]; return [a[0] + (b[0] - a[0]) * s.f, a[1] + (b[1] - a[1]) * s.f]; }
  set() { const [x, z] = this.at(); this.box.m.makeTranslation(x, (this.d.y1 + this.d.y0) / 2, z); this.box.inv.copy(this.box.m).invert(); if (this.out) this.box.on = false; }
  /** The place to take hold of lies where he looks on that face, from edge to edge: only its middle used to answer. */
  private slide(to: THREE.Vector3, face: Face, x: number, y: number, z: number) {
    const o = this.g.cam.position, d = this.g.cam.getWorldDirection(V), left = face === 'left', room = Math.max(0, (left ? this.d.l : this.d.w) / 2 - 0.12), n = left ? d.z : d.x, t = Math.abs(n) > 0.05 ? ((left ? z - o.z : x - o.x) / n) : -1; to.set(x, y, z); if (t <= 0 || t > 3) return;
    if (left) to.x = x + Math.max(-room, Math.min(room, o.x + d.x * t - x)); else to.z = z + Math.max(-room, Math.min(room, o.z + d.z * t - z));
  }
  /** where it has just come from: back there it goes only when he has let go and stepped away from it. The same key at the same place took it back again */ private came: P | '' = '';
  /** 0..1, how far the chains are loose while he works at them */ slack = 0; private clink = -9;
  private hands() { if (this.came) { const [x, z] = this.at(), p = this.g.player.pos; if (Math.max(Math.abs(p.x - x) - this.d.l / 2, Math.abs(p.z - z) - this.d.w / 2) > 0.95) this.came = ''; } for (const [i, on] of this.grips) i.done = !on(); }
  /** One tick of work. He goes with it, step by step. */
  private push(to: P) {
    const g = this.g, s = this.s, { l, w } = this.d, dt = 1 / 120, was = this.at(); const p = g.player.pos, left = this.face === 'left', sign = this.face === 'aft' ? 1 : -1, half = left ? w / 2 : l / 2, cap = Math.max(0, (left ? l : w) / 2 - 0.2);
    if (g.time - this.last > 0.1) { this.working = 0; this.gait = 0; this.told = false; this.stand = [Math.max(0.33, Math.min(0.75, sign * (left ? p.z - was[1] : p.x - was[0]) - half)), Math.max(-cap, Math.min(cap, left ? p.x - was[0] : p.z - was[1]))]; g.sound('metal_groan', [was[0], 0.3, was[1]], 0.12, { rate: 0.7, max: 16 }); } this.last = g.time; this.working += dt;
    if (!s.to && this.came === to) { this.pace = 0; return; } const no = s.to && s.at === to ? '' : this.d.stop(to, this.air.c); if (no && !s.to) { this.pace = 0; if (!this.told) { this.told = true; g.refuse(no); g.tell(no[0].toUpperCase() + no.slice(1) + '.'); } return; }
    /* both hands are on it: he does not walk round it meanwhile, whatever his feet are told, and comes to arm's length */ const hold = (x: number, z: number) => { const T = this.stand; T[0] += (0.42 - T[0]) * Math.min(1, dt * 3); const a = sign * (half + T[0]); p.x = x + (left ? T[1] : a); p.z = z + (left ? a : T[1]); g.player.vel.x = g.player.vel.z = 0; }; hold(was[0], was[1]);
    /* a second in which nothing gives; then step by step, quicker as he straightens a leg */ const k = Math.max(0, Math.min(1, (this.working - 0.55) / START)); this.gait += dt / 0.86; this.heave = 0.5 - 0.5 * Math.cos(this.gait * Math.PI * 2); this.pace = PACE * k * k * (3 - 2 * k) * (0.62 + 0.76 * this.heave); if (this.pace <= 0) return; if (!s.to) { s.to = to; s.f = 0; } const back = s.at === to, a = this.d.places[s.at], b = this.d.places[s.to], L = Math.hypot(b[0] - a[0], b[1] - a[1]), df = this.pace * dt / L * (back ? -1 : 1), f = Math.max(0, Math.min(1, s.f + df));
    const nx = a[0] + (b[0] - a[0]) * f, nz = a[1] + (b[1] - a[1]) * f, hit = (p: THREE.Vector3, r: number) => p.y > -0.6 && Math.abs(p.x - nx) < l / 2 + r && Math.abs(p.z - nz) < w / 2 + r;
    const who = g.npcs.find((n) => !n.hidden && hit(n.pos, 0.28)); if (who) { this.pace = 0; if (!this.told) { this.told = true; g.refuse(who.dead ? 'somebody lies in the way' : 'somebody stands in the way'); } return; } this.told = false; hold(nx, nz);
    s.f = f; if ((this.din -= dt) <= 0) { this.din = 0.4; g.sound('body_drag', p, 0.8, { rate: 0.6 }); g.noise(V.set(nx, 0.3, nz), DIN, 'odd'); }
    if (f === 0 || f === 1) { if (f) { this.came = s.at; s.at = s.to; } s.to = null; s.f = 0; g.sound('door_metal_close', [nx, 0.3, nz], 0.5); g.noise(V.set(nx, 0.3, nz), 9, 'odd'); }
    this.set(); this.hands();
  }
}
/** The crate. */ export class Load extends Heavy<Place> { constructor(g: Game, air: Air) { super(g, air, CRATE_SPEC); } get gone() { return this.out || this.s.at !== 'rail' || !!this.s.to; } }
export class Sand extends Heavy<SandPlace> { constructor(g: Game, air: Air) { super(g, air, SAND_SPEC); } }

/** People walk round the loads: every place of the grid that one covers, or could come to on this move, is taken out. The two doors too, while they are down, and open holes in the floor. */
export class Ways {
  private links: number[][] | null = null; private room: number[] | null = null; private key = '';
  constructor(private g: Game, private air: Air, private all: Heavy<never>[]) { g.after(0, () => this.draw()); g.every(0.1, () => this.draw()); }
  draw() {
    const nav = this.g.level.nav; if (!nav.x.length) return; this.links ??= nav.links; this.room ??= nav.room; const c = this.air.c, k = `${this.all.map((q) => `${q.s.at}${q.s.to}${q.out}`)}${c.rdT > 0.98}${c.mdT > 0.98}${this.g.level.grates.map((q) => +q.open).join('')}`; if (k === this.key) return; this.key = k;
    const boxes = this.all.filter((q) => !q.out).map((q) => { const P = q.d.places as Record<string, [number, number]>, a = P[q.s.at], b = P[q.s.to ?? q.s.at], { l, w } = q.d; return [Math.min(a[0], b[0]) - l / 2 - 0.26, Math.max(a[0], b[0]) + l / 2 + 0.26, Math.min(a[1], b[1]) - w / 2 - 0.26, Math.max(a[1], b[1]) + w / 2 + 0.26]; }), shut = c.rdT <= 0.98, mid = c.mdT <= 0.98, inside = (n: number, e: number) => boxes.some(([x0, x1, z0, z1]) => nav.x[n] > x0 + e && nav.x[n] < x1 - e && nav.z[n] > z0 + e && nav.z[n] < z1 - e);
    const holes = this.g.level.grates.filter((q) => q.open && inFloor(q.d.id)), off = nav.x.map((x, n) => nav.y[n] > -0.6 && nav.y[n] < 1 && (inside(n, 0) || (shut && Math.abs(x - RD.x) < 0.35) || (mid && Math.abs(x - MD.x) < 0.35) || holes.some((q) => Math.abs(x - q.d.pos[0]) < 0.62 && Math.abs(nav.z[n] - q.d.pos[2]) < 0.62)));
    /* nobody walks into such a place, but whoever stands in one (he had gone to look at something) finds the way out: along the edge, never through the crate or a shut door */
    const core = (n: number) => nav.y[n] < 1 && inside(n, 0.2), low = (n: number) => nav.y[n] < 1, side = (n: number, m: number) => (!shut || !low(n) || (nav.x[n] < RD.x) === (nav.x[m] < RD.x)) && (!mid || !low(n) || (nav.x[n] < MD.x) === (nav.x[m] < MD.x));
    nav.links = this.links.map((l, n) => l.filter((m) => !off[m] || (off[n] && !core(m) && side(n, m))).filter((m) => !off[n] || side(n, m)));
    /* the way is drawn straight wherever there is room, and that asks for the room alone: none here, and least of all inside the crate */ nav.room = this.room.map((r, n) => (off[n] ? (core(n) ? -9 : -1) : r));
  }
}
