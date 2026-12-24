/**
 * The rules of mission 3. One object, stepped once per tick.
 * Hostage rooms are held by pairs. Each man is driven by the engine until his partner goes down; from then on
 * this file drives him: he understands, shouts, raises, turns to a hostage and fires.
 */
import * as THREE from 'three';
import { DT, type Game } from '../../game';
import { G } from '../../core/psmaterial';
import type { Npc, Stop } from '../../actors/npc';
import type { V3 } from '../../core/mesh';
import { F, B, ROOF } from './house';
import { Prep, draw, type PrepState } from './prep';

export interface Pair { id: string; room: string; men: [string, string]; hostages: string[] }
export const PAIRS: Pair[] = [
  { id: 'telex', room: 'the telex room', men: ['pike', 'stroud'], hostages: ['ht1', 'ht2', 'ht3'] },
  { id: 'ball', room: 'the ballroom', men: ['crewe', 'tull'], hostages: ['hb1', 'hb2', 'hb3', 'hb4', 'hb5', 'hb6'] },
  { id: 'study', room: 'the study', men: ['mercer', 'lomax'], hostages: ['hs1', 'hs2'] },
];
export const ROAMERS = ['dace', 'kell', 'varney'], GUNMEN = [...PAIRS.flatMap((p) => p.men), ...ROAMERS], HOSTAGES = PAIRS.flatMap((p) => p.hostages);
/** Seconds after a man starts to understand. */
export const PACE = { normal: { know: 0.8, raise: 2.2, fire: 3.4, next: 2.4, puzzle: 2.4, blind: 3.2, missing: 18, order: 5, seen: 4.5, roll: 110, dark: 30, tray: 55 }, hard: { know: 0.5, raise: 1.35, fire: 2.0, next: 1.5, puzzle: 1.6, blind: 2.2, missing: 12, order: 3, seen: 1.9, roll: 90, dark: 25, tray: 45 }, expert: { know: 0.35, raise: 1.0, fire: 1.5, next: 1.2, puzzle: 1.2, blind: 1.8, missing: 8, order: 2, seen: 1.35, roll: 70, dark: 20, tray: 34 } };
const VOICE: Record<string, number> = { mercer: 0.9, lomax: 1.05, pike: 1.0, stroud: 0.94, crewe: 1.08, tull: 0.88, dace: 1.03, kell: 1.12, varney: 0.84 };
type Why = 'saw' | 'body' | 'silence' | 'hurt' | 'order' | 'fight';
interface Count { t: number; why: Why; shots: number; target: string | null; next: number; said: boolean; burst: number }
interface State {
  lost: number; lostNames: string[]; order: boolean; orderBy: string; dark: number; red: boolean; timer: number; set: number; wind: number; heli: number; roll: number; missing: string[]; search: { who: string; t: number; for: string } | null; cleared: string[]; saved: boolean; chandelier: boolean; mirror: boolean; free: boolean; out: number; lift: number; edge: boolean; /** seconds until Mercer misses Lomax */ late: number; /** who was sent up to the silent study */ up: string[]; /** men standing still in the blackout, and where in their rounds they were */ halt: Record<string, { stop: number; pos: V3; yaw: number }>; prep: PrepState;
}
/** One turn of a beacon. */ const g0 = (x: number) => Math.max(0, Math.sin(x)) ** 6;
const v = new THREE.Vector3(), w = new THREE.Vector3(), eye = new THREE.Vector3(), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
interface Inner { turnLook(p: THREE.Vector3): void; calmPose: boolean; wait: number; path: unknown[] }

export class Siege {
  s: State; prep: Prep; k: typeof PACE.hard; counts = new Map<string, Count>(); private puzzled = new Map<string, number>(); private heard = new Map<string, number[]>(); private gone = new Map<string, number>(); private alarmT = new Map<string, number>(); private routes = new Map<string, { r: Stop[]; stop: number }>();
  private rollStep: { i: number; t: number; asked: number } | null = null; varneyUp = false; telexCall = false; private telexT = 20; private tickSnd: { stop: () => void; gain: (g: number, t?: number) => void } | null = null; private heliSnd: ReturnType<Game['loop']> | null = null; /** what comes in through windows and chimneys: a little of the blades, so that indoors too one hears what it is */ private heliChop: ReturnType<Game['loop']> | null = null; private fall: { t: number; o: THREE.Object3D; y: number } | null = null; private n = 0; private killer: string | null = null; ride: { to: number } | null = null; log: (s: string) => void = () => {};

  constructor(public g: Game) {
    this.k = g.skill.expert ? PACE.expert : g.skill.easy ? PACE.normal : PACE.hard;
    this.s = (g.vars.m3 ??= { lost: 0, lostNames: [], order: false, orderBy: '', dark: 0, red: false, timer: 0, set: 0, wind: 0, heli: 38, roll: this.k.roll * 0.75, missing: [], search: null, cleared: [], saved: false, chandelier: false, mirror: false, free: false, out: 0, lift: 2, edge: false, late: 0, up: [], halt: {}, prep: draw(g.skill.expert) } satisfies State) as State; this.prep = new Prep(g, this);
    for (const id of GUNMEN) { this.wire(g.get(id)!); this.trace(g.get(id)!); }
    g.on('kill', (x) => this.onKill(x as Npc)); g.on('spotted', (x) => { const n = x as Npc; if (!this.alarmT.has(n.id)) this.alarmT.set(n.id, 0); });
    g.on('body', (x) => { const n = (x as { by: Npc }).by; this.found.set(n.id, { o: (x as { body: Npc }).body, t: g.time }); if (ROAMERS.includes(n.id) || n.id === this.s.search?.who) this.alarmT.set(n.id, -this.k.seen * 0.5); });
    this.heliSnd = g.loop('helicopter', [15, 26, 20], 0.0001, { r: 200, bus: 'amb' }); this.heliChop = g.loop('helicopter', [15, 26, 20], 0.0001, { r: 200, bus: 'amb', occlude: false });
    if (this.s.chandelier) this.wreck(); if (this.s.mirror) this.breakMirror(false); if (g.restoring) this.resume();
    g.every(DT, () => this.step(), 0);
  }
  /** From a save: what the engine's snapshot does not know. Runs before the men are put back at their stops. */
  private resume() {
    const g = this.g, s = this.s; for (const id of s.up) this.sendUp(g.get(id)!); this.prep.resume(); if (s.timer > 0) this.tick(s.timer <= 3 ? 1.6 : s.timer <= 10 ? 0.8 : 0.35);
    for (const p of PAIRS) if (s.cleared.includes(p.id)) for (const h of p.hostages) { const o = g.get(h)!; o.d.route = [{ ...o.d.route[0], pose: p.id === 'ball' ? 'sit' : 'kneel' }]; }
    g.after(0, () => { if (s.dark > 0 || s.red) this.hum?.gain(0, 0.1); if (s.dark <= 0) return; for (const [id, q] of Object.entries(s.halt)) { const n = g.get(id)!; if (n.dead) continue; n.pos.set(...q.pos); n.prev.copy(n.pos); n.yaw = n.prevYaw = q.yaw; n.wary = 1; this.hold(n, q.stop); } for (const h of HOSTAGES) { const o = g.get(h)!; if (o.alive) o.state.pose = 'cower'; } });
  }
  private tick(gain: number) { this.tickSnd?.stop(); this.tickSnd = this.g.loop('pocket_watch', undefined, gain, { bus: 'foley' }); }
  /** The lamps are gone: he stands where he is until he sees again. */
  private hold(n: Npc, stop: number) { this.routes.set(n.id, { r: n.d.route, stop }); this.s.halt[n.id] = { stop, pos: n.pos.toArray() as V3, yaw: n.yaw }; n.d.route = [{ p: n.pos.toArray() as V3, wait: 999, yaw: n.yaw * 57.3 }]; n.stop = 0; n.state.pose = 'stand'; (n as unknown as Inner).calmPose = false; }
  private sendUp(n: Npc) { if ((n.d.route[0] as { p: unknown }).p !== 'lomax2') n.d.route = [{ p: 'lomax2', wait: 4 }, ...n.d.route]; }
  get calling() { return !!this.rollStep; } at(floor: number) { return Math.abs(this.carY - Siege.stops[floor]) < 0.01; }
  name(id: string) { return this.g.get(id)?.d.name ?? id; }
  pairOf(id: string) { return PAIRS.find((p) => p.men.includes(id)); }
  mate(id: string) { const p = this.pairOf(id); return p ? this.g.get(p.men[0] === id ? p.men[1] : p.men[0])! : null; }
  call(n: Npc, name = 'guard_idle', gain = 1.3) { if (n.dead) return; this.g.sound(name, n.head(new THREE.Vector3()), gain, { rate: VOICE[n.id] ?? 1, bus: 'voice', ref: 3.2 }); }

  /** For the bot's log: what a roamer goes to look at. */
  trace(n: Npc) { const f = n.investigate.bind(n); n.investigate = (p, k, q) => { if (n.mode === 'routine') this.log(`${n.id} goes to look (${k}) at ${p.toArray().map((x) => x.toFixed(1))} from ${n.pos.toArray().map((x) => x.toFixed(1))}`); f(p, k, q); }; }
  /** Put this mission's rules between the engine and each man's ears and nerves. */
  private wire(n: Npc) {
    const hear = n.hear.bind(n), alert = n.goAlert.bind(n); this.raw.set(n.id, alert); const p = this.pairOf(n.id), i = n as unknown as Inner;
    // the skylight from below, at night, with the hall lit: black glass and your own reflection. In the dark you can look out of it again
    const e = n as unknown as { sight(): number }, sight = e.sight.bind(n); e.sight = () => (this.g.player.pos.y > ROOF - 0.4 && n.pos.y < ROOF - 1 && this.s.dark <= 0 && !this.s.red ? ((n.seesPlayer = false), 0) : this.blind(n) ? ((n.seesPlayer = false), 0) : sight());
    n.hear = (at, d, r, kind) => {
      if (n.dead || this.counts.has(n.id)) return; if (!p) { if (n.id === 'varney' && !this.varneyUp && kind !== 'shout' && kind !== 'break' && d > 1.5) return; /* asleep, beside a boiler */ hear(at, d, r, kind); return; }
      if ((n.id === 'lomax' && this.s.search) || this.s.prep.fetch?.who === n.id) { hear(at, d, r, kind); return; }
      if (kind === 'shout') { this.s.edge = true; n.wary = 1; i.turnLook(at); return; } // shooting somewhere else: they stay with their hostages
      if (kind === 'shot') { const k = 1 - d / r; if (k <= 0) return; if (k < 0.4 || at.y < n.pos.y - 0.2) { n.wary = 1; i.turnLook(at); return; } // a dull knock through a floor is not a shot yet
        const l = this.heard.get(n.id) ?? []; l.push(this.g.time); this.heard.set(n.id, l); n.wary = 1; i.turnLook(at); this.g.after(0.3, () => this.missed(n, at)); return; }
      const m = this.mate(n.id); if (n.id === 'mercer' || (m && m.alive && m.mode !== 'routine')) { i.turnLook(at); return; } // one goes to look, the other stays
      hear(at, d, r, kind);
    };
    n.goAlert = (saw) => {
      if (this.s.prep.fetch?.who === n.id && !n.dead) { n.frozen = false; this.log(`${n.id} alert on his way for the tray`); this.prep.drop(n.id); alert(saw); return; } // alone in the hall he is one more roamer: he shouts, and that takes time
      // a body somewhere outside his room: he calls it and goes to look while the other stays. Only beside it does he raise the house
      if (p && !saw && n.id !== 'mercer' && !this.s.order && !this.counts.has(n.id) && this.mate(n.id)!.alive && n.hp >= 3) { const o = this.outside(n); if (o) { this.looks.set(n.id, o); this.call(n, 'guard_notice', 1.6); this.g.noise(n.pos, 8, 'odd', n); this.g.after(0.9, () => { if (n.alive && !this.counts.has(n.id) && n.mode !== 'alert') n.investigate(o.pos.clone(), 'odd', true); }); return; } }
      if (n.dead || n.mode === 'held') return; this.log(`${n.id} alert, saw ${saw}, at ${n.pos.toArray().map((q) => q.toFixed(1))}`);
      if (p && !(n.id === 'lomax' && this.s.search)) { if (!saw) { if (this.s.order) { this.begin(n, 'order', this.k.order); return; } const m = this.mate(n.id)!; this.begin(n, n.hp < 3 ? 'hurt' : m.dead ? 'body' : 'fight', 0); return; } if (n.id === 'mercer') { this.begin(n, 'fight', 0); return; } const m = this.mate(n.id)!; if (m.alive) this.begin(m, 'fight', 0.5); }
      n.frozen = false; alert(saw);
    };
  }
  /** The lamps have just gone and his eyes are still used to them: without a torch he sees what stands beside him, or in light. */
  private blind(n: Npc) { const p = this.g.player; return this.s.dark > 0 && !n.state.torchOn && this.g.playerLight < 0.34 && Math.hypot(p.pos.x - n.pos.x, (p.pos.y - n.pos.y) * 0.7, p.pos.z - n.pos.z) > 2.2; }
  /** The dead man he has just noticed, if it lies a room away and is not his partner. */
  private outside(n: Npc) { const f = this.found.get(n.id); return f && this.g.time - f.t < 0.05 && ROAMERS.includes(f.o.id) && f.o.pos.distanceTo(n.pos) > 5 ? f.o : null; }
  private found = new Map<string, { o: Npc; t: number }>();
  private looks = new Map<string, Npc>(); private raw = new Map<string, (saw: boolean) => void>();
  /** He has walked over to it: now everybody hears about it. */
  private looking() { for (const [id, o] of this.looks) { const n = this.g.get(id)!; if (n.dead || o.hidden || this.s.order) { this.looks.delete(id); continue; } if (n.pos.distanceTo(o.pos) < 2.6 && this.sees(n, o)) { this.looks.delete(id); this.log(`${id} stands over ${o.id}`); this.call(n, 'guard_body', 1.8); this.g.after(this.k.order, () => { if (n.alive) this.order(`${this.name(id)} found the body of ${this.name(o.id)}.`); }); } } }
  /** Can this man see that one, well enough to know something happened to him? */
  sees(n: Npc, o: Npc) {
    n.head(eye); n.face(w); v.copy(o.pos); v.y += o.dead ? 0.55 : 1.3; const d = v.distanceTo(eye), L = Math.max(this.g.level.brightness(v), n.state.torchOn ? 0.5 : 0); if (d > 2.6 + 15 * Math.max(0, L - 0.04)) return false;
    const dx = v.x - eye.x, dz = v.z - eye.z, f = Math.hypot(dx, dz) || 1; if ((w.x * dx + w.z * dz) / f < (d < 1.6 ? -0.4 : -0.05)) return false; if (this.g.level.physics.clear('sight', eye, v)) return true; v.y += 0.75; return this.g.level.physics.clear('sight', eye, v);
  }
  /** A shot that hit nobody. The first gets a man out of his chair; the second gets an answer. */
  private missed(n: Npc, at: THREE.Vector3) { if (n.dead || this.counts.has(n.id)) return; const m = this.mate(n.id)!; if (m.dead) return; const l = (this.heard.get(n.id) ?? []).filter((t) => this.g.time - t < 10); this.heard.set(n.id, l); if (l.length >= 2) { this.log(`${n.id} heard ${l.length} shots, last from ${at.toArray().map((q) => q.toFixed(1))}`); this.begin(n, 'fight', 0.4); } else if (n.id !== 'mercer' && m.mode === 'routine') n.investigate(at, 'hear', true); }

  begin(n: Npc, why: Why, delay = 0) {
    if (n.dead || n.mode === 'held') return; const c = this.counts.get(n.id); if (c) { if (why === 'hurt') c.t -= 0.45; if (why === 'saw' && c.t < 0) c.t = 0; return; } if (n.mode === 'alert' && n.seesPlayer) return;
    this.puzzled.delete(n.id); this.counts.set(n.id, { t: -delay, why, shots: 0, target: null, next: this.k.fire + (this.s.dark > 0 ? 0.7 : 0), said: false, burst: 0 }); n.frozen = true; n.state.speed = 0; if (n.state.pose !== 'stand' && n.id !== 'mercer') n.state.pose = 'stand'; this.log(`${n.id} begins (${why})`);
  }
  private turn(n: Npc, p: THREE.Vector3, rate: number) { const d = wrap(Math.atan2(-(p.x - n.pos.x), -(p.z - n.pos.z)) - n.yaw), m = rate * DT, s = Math.max(-m, Math.min(m, d * 0.12)); n.yaw = wrap(n.yaw + s); n.state.turnRate = s / DT; n.state.lookYaw = Math.max(-1.1, Math.min(1.1, d)); return Math.abs(d); }
  private pick(n: Npc): Npc | null {
    const p = this.pairOf(n.id); if (!p) return null; const l = p.hostages.map((h) => this.g.get(h)!).filter((h) => h.alive); if (!l.length) return null; n.head(eye); const c = (h: Npc) => (this.g.level.physics.clear('sight', eye, h.model.headPos(v)) ? 0 : 50) + h.pos.distanceTo(n.pos) + Math.abs(wrap(Math.atan2(-(h.pos.x - n.pos.x), -(h.pos.z - n.pos.z)) - n.yaw)) * 1.5; return l.sort((a, b) => c(a) - c(b))[0];
  }
  private count(n: Npc, c: Count) {
    const g = this.g, k = this.k, st = n.state; c.t += DT; st.speed = 0; if (n.dead) { this.counts.delete(n.id); return; } if (c.t < 0) { st.alert += (0.35 - st.alert) * DT * 5; return; }
    const m = this.mate(n.id); const p = this.pairOf(n.id)!;
    if (c.t < k.know) { if (m && !m.alive) this.turn(n, m.pos, 6); st.alert = Math.max(st.alert, 0.2); return; }
    if (!c.said) { c.said = true; this.call(n, m && m.dead ? 'guard_body' : 'guard_alert', 1.4); g.noise(n.pos, 8, 'odd', n); for (const h of p.hostages) { const o = g.get(h)!; if (o.alive) { this.cower(o); } } g.sound('hostage_whimper', g.get(p.hostages[0])!.pos, 1); }
    let h = c.target ? g.get(c.target)! : null; if (!h || h.dead) { h = this.pick(n); c.target = h?.id ?? null; } if (!h) { this.counts.delete(n.id); n.frozen = false; return; }
    // he is out in the hall or on the stairs: nobody is shot through a wall. He comes looking for you instead
    n.head(eye); if (h.pos.distanceTo(n.pos) > 5 && !p.hostages.some((q) => { const o = g.get(q)!; return o.alive && (g.level.physics.clear('sight', eye, o.model.headPos(v)) || g.level.physics.clear('sight', eye, o.model.chestPos(v))); })) { this.counts.delete(n.id); n.frozen = false; this.log(`${n.id} is out of the room and hunts`); if (n.mode !== 'alert') this.raw.get(n.id)!(false); return; }
    const off = this.turn(n, h.pos, 4.6); st.alert = Math.min(1, st.alert + DT * 2.2); h.model.chestPos(v); st.aimPitch = Math.atan2(v.y - (n.pos.y + 1.45), Math.max(0.4, Math.hypot(v.x - n.pos.x, v.z - n.pos.z)));
    if (c.t >= c.next && (off < 0.25 || c.t > c.next + 0.8) && !g.over) { n.model.fire(); n.model.muzzle(w); g.enemyShot(n, w); c.burst++; if (c.burst >= 3) { c.burst = 0; c.next = c.t + k.next; c.shots++; this.killer = n.id; h.hp = 0; h.die('chest', n.yaw - h.yaw); this.killer = null; c.target = null; } else c.next = c.t + 0.085; }
  }
  private cower(h: Npc) { h.d.route = [{ p: h.pos.toArray() as V3, wait: 999, pose: 'cower', yaw: h.yaw * 57.3 }]; h.stop = 0; h.state.pose = 'cower'; }

  private onKill(n: Npc) {
    const g = this.g, s = this.s;
    if (HOSTAGES.includes(n.id)) {
      g.stats.kills--; if (s.lostNames.includes(n.d.name!)) return; s.lost++; s.lostNames.push(n.d.name!); const by = this.killer ? this.name(this.killer) : 'You'; const line = by === 'You' ? `You shot ${n.d.name}.` : `${by} shot ${n.d.name}.`;
      if (by === 'You' || g.skill.expert || s.lost >= 2) g.after(0.8, () => g.fail(s.lost >= 2 ? `${line} Two hostages are dead.` : line)); else { s.edge = true; g.note(`${line} One dead. A second ends it.`); } return;
    }
    this.counts.delete(n.id); this.alarmT.delete(n.id); this.puzzled.delete(n.id); const m = this.mate(n.id); if (m && m.alive && !this.counts.has(m.id)) {
      if (this.sees(m, n)) this.begin(m, 'saw'); else { const l = this.heard.get(m.id); if (l && g.time - l[l.length - 1] < 0.4) this.puzzled.set(m.id, s.dark > 0 ? this.k.blind : this.k.puzzle); this.gone.set(m.id, 0); }
    }
    if (!s.free && !g.over && GUNMEN.every((q) => g.get(q)!.dead)) this.allDown(); // also after the order: whoever beats it has earned the door
  }
  private pairs() {
    const g = this.g; this.looking();
    for (const p of PAIRS) {
      const [a, b] = p.men.map((q) => g.get(q)!); if (a.dead && b.dead) { if (!this.s.cleared.includes(p.id)) this.cleared(p); continue; }
      for (const [n, o] of [[a, b], [b, a]] as const) {
        if (n.dead || this.counts.has(n.id)) continue; const away = this.s.search?.who === n.id || this.s.search?.who === o.id || this.s.prep.fetch?.who === n.id;
        if (o.mode === 'held' && !n.dead && n.mode !== 'held' && this.sees(n, o)) { this.begin(n, 'saw'); continue; }
        if (!o.dead || n.mode === 'held') continue; if (n.mode === 'alert') { if (!n.seesPlayer && g.time - n.lastSeenT > 1.6) { n.mode = 'routine'; this.begin(n, 'body'); } continue; }
        if (!away && this.sees(n, o)) { this.begin(n, 'body'); continue; }
        const z = this.puzzled.get(n.id); if (z !== undefined) { n.frozen = true; n.state.speed = 0; if (n.id !== 'mercer') n.state.pose = 'stand'; this.turn(n, o.pos, 3.4); n.state.alert += (0.3 - n.state.alert) * DT * 3; const t = z - DT; if (z > this.k.puzzle * 0.7 && t <= this.k.puzzle * 0.7) this.call(n, 'guard_notice', 1.2); if (t <= 0) this.begin(n, 'silence'); else this.puzzled.set(n.id, t); continue; }
        if (away) continue; const u = this.gone.get(n.id) ?? 0, lim = this.s.prep.late === o.id ? this.k.tray : this.k.missing * (p.id === 'study' ? 0.55 : 1); this.gone.set(n.id, u + DT); if (u < lim * 0.6 && u + DT >= lim * 0.6) this.call(n, 'guard_notice', 1.3); if (u + DT > lim) this.begin(n, 'silence');
      }
    }
  }
  private cleared(p: Pair) {
    const g = this.g, s = this.s; s.cleared.push(p.id); if (p.men.includes(s.prep.late)) s.prep.late = ''; this.log('cleared ' + p.id); g.after(1.2, () => { g.complete(p.id); for (const h of p.hostages) { const o = g.get(h)!; if (!o.alive) continue; o.d.route = [{ p: o.pos.toArray() as V3, wait: 999, pose: p.id === 'ball' ? 'sit' : 'kneel', yaw: o.yaw * 57.3 }]; o.stop = 0; o.state.pose = p.id === 'ball' ? 'sit' : 'kneel'; } });
    if (s.saved || g.skill.expert || s.cleared.length === 3) return; const t = g.every(0.5, () => { if (s.saved || g.over || s.order) { t.dead = true; return; } const calm = !this.counts.size && !this.puzzled.size && !this.rollStep && s.roll > 22 && !s.search && s.dark <= 0 && s.timer <= 0 && !this.fall && !this.ride && this.prep.idle && !g.drag && GUNMEN.every((q) => { const n = g.get(q)!; return n.dead || n.mode === 'routine'; }) && PAIRS.every((q) => { const d = q.men.filter((x) => g.get(x)!.dead).length; return d !== 1; }); if (calm) { t.dead = true; s.saved = true; g.saveCheckpoint(); } }, 2);
  }
  order(by: string) {
    const s = this.s, g = this.g; if (s.order || g.over) return; const left = PAIRS.some((p) => p.men.some((m) => g.get(m)!.alive)); if (!left) return; s.order = true; s.orderBy = by; this.log('ORDER ' + by); g.alarm(by, undefined, true); for (const p of PAIRS) for (const m of p.men) { const n = g.get(m)!; if (n.alive && n.mode !== 'alert') this.begin(n, 'order', this.k.order); }
  }

  // ---- the voices on the stairs
  private rolls() {
    const g = this.g, s = this.s, m = g.get('mercer')!; if (s.order) return; const busy = this.counts.size > 0 || this.puzzled.size > 0;
    if (!this.rollStep) { s.roll -= DT; const was = this.varneyUp; if (s.roll < 13 && !was && m.alive) { this.varneyUp = true; } if (s.roll <= 0) { s.roll = this.k.roll; if (m.dead) { this.silence(); g.after(4, () => (this.varneyUp = false)); } else if (!busy) this.rollStep = { i: 0, t: 0, asked: 0 }; } }
    else {
      const r = this.rollStep; if (m.dead || busy) { this.rollStep = null; this.varneyUp = false; return; }
      const id = ROAMERS[r.i]; if (!id) { this.rollStep = null; g.after(3, () => (this.varneyUp = false)); return; } if (s.missing.includes(id)) { r.i++; return; } const n = g.get(id)!, t0 = r.t; r.t += DT; const at = (x: number) => t0 <= x && r.t > x;
      if (at(0)) { this.call(m, 'guard_idle', 2.2); } const there = n.alive && n.mode !== 'held' && n.mode !== 'alert';
      if (there && r.t > 1.7 && t0 <= 1.7) { this.call(n, 'guard_idle', 2.2); } if (there && r.t > 3.4) { r.i++; r.t = 0; return; } if (there) return;
      if (at(4.6)) this.call(m, 'guard_notice', 2.4); if (r.t > 9) { r.i++; r.t = 0; this.absent(id); }
    }
  }
  /** Somebody did not answer. */
  private absent(id: string) {
    const g = this.g, s = this.s; s.missing.push(id); this.log('missing ' + id); if (s.missing.length >= 2) { this.order(`${this.name(s.missing[0])} and ${this.name(id)} did not answer. Mercer gave the order.`); return; }
    const l = g.get('lomax')!; this.prep.drop('lomax'); if (l.dead || s.cleared.includes('study')) { s.edge = true; return; }
    const beat = id === 'dace' ? ['nav_top', 'dace1', 'dace5', 'dace3', 'dace2'] : id === 'kell' ? ['kell1', 'kell5', 'kell4', 'kell3'] : ['nav_top', 'varney2', 'varney3', 'varney1']; s.search = { who: 'lomax', t: 0, for: id }; this.routes.set('lomax', { r: l.d.route, stop: 0 }); l.d.route = [...beat.map((p) => ({ p, wait: 2.6 }) as Stop), { p: 'lomax1', wait: 1, on: () => { this.log('lomax back'); s.search = null; const q = this.routes.get('lomax')!; l.d.route = q.r; l.stop = 0; } }]; l.stop = 0; const i = l as unknown as Inner; i.calmPose = false; l.state.pose = 'stand'; this.call(l, 'guard_investigate', 1.6); l.wary = 1;
  }
  private silence() { const g = this.g, d = [g.get('dace')!, g.get('kell')!].find((n) => n.alive); if (!d || this.prep.busy(d.id) || PAIRS.every((p) => p.men.every((m) => g.get(m)!.dead))) return; this.call(d, 'guard_notice', 2); this.log(d.id + ' goes up to the study'); this.sendUp(d); if (!this.s.up.includes(d.id)) this.s.up.push(d.id); d.stop = 0; (d as unknown as Inner).calmPose = false; }

  // ---- light
  lights() {
    const g = this.g, s = this.s, k = this.k;
    if (s.wind > 0) { s.wind -= DT; if (s.wind <= 0) { s.timer = s.set * 30; g.sound('timer_wind', TIMER, 0.5); this.tick(0.35); } }
    if (s.timer > 0) { const t = s.timer; s.timer -= DT; if (t > 10 && s.timer <= 10) this.tickSnd?.gain(0.8, 1); if (t > 3 && s.timer <= 3) this.tickSnd?.gain(1.6, 0.5); if (s.timer <= 0) this.blackout('timer'); }
    if (s.dark > 0) { s.dark -= DT; if (s.dark <= 0) this.redLight(); }
    void k;
  }
  blackout(how: 'timer' | 'shot') {
    const g = this.g, s = this.s; if (s.dark > 0 || s.red) return; s.timer = 0; s.wind = 0; this.tickSnd?.stop(); this.tickSnd = null; s.dark = this.k.dark; g.level.setLight('mains', false); g.sound('power_down', TIMER, how === 'timer' ? 1.2 : 1); this.log('dark'); g.emit('lamp', 'mains'); this.hum?.gain(0, 0.3);
    for (const id of GUNMEN) { const n = g.get(id)!; if (n.dead || (id === 'varney' && !this.varneyUp)) continue; n.wary = 1; g.after(0.5 + Math.random() * 1.6, () => { if (n.alive && !this.counts.has(id)) this.call(n, Math.random() < 0.5 ? 'guard_notice' : 'guard_investigate', 1.2); }); if (n.d.torch || id === 'mercer' || n.mode !== 'routine') continue; this.hold(n, n.stop); }
    for (const h of HOSTAGES) { const o = g.get(h)!; if (o.alive && !o.d.route[0].on) o.state.pose = 'cower'; } g.sound('crowd_gasp', [4, 1, 17], 0.6);
  }
  hum: ReturnType<Game['loop']> | null = null;
  private redLight() { const g = this.g, s = this.s; s.dark = 0; s.red = true; g.level.setLight('red', true); g.sound('breaker_down', [15.5, 3, 15], 0.7); this.log('red'); for (const [id, q] of this.routes) { const n = g.get(id)!; if (id === 'lomax' || n.dead) continue; n.d.route = q.r; n.stop = q.stop; (n as unknown as Inner).calmPose = false; this.routes.delete(id); } s.halt = {}; for (const h of HOSTAGES) { const o = g.get(h)!; if (o.alive) o.state.pose = o.d.route[0].pose ?? 'kneel'; } }

  // ---- the helicopter: ~8 s coming, ~12 s overhead, ~8 s going
  heliNear = 0;
  private heli() {
    const s = this.s; s.heli -= DT; if (s.heli < -28) s.heli = 68 + (this.n % 17); const t = -s.heli, e = t <= 0 ? 0 : t < 8 ? t / 8 : t < 20 ? 1 : Math.max(0, 1 - (t - 20) / 8); this.heliNear = e; if ((this.n & 15) === 0) { this.heliSnd?.gain(0.0001 + e * e * 0.5, 0.15); this.heliChop?.gain(0.0001 + e * e * 0.05, 0.15); }
    const x = (t - 14) / 4.2, f = t > 5 && t < 23 ? Math.exp(-x * x) * (0.75 + 0.25 * Math.sin(t * 31)) : 0; const q = g0(this.g.time * 7.1) * 0.05 + g0(this.g.time * 6.3 + 1.4) * 0.05; G.uFlash.value.setRGB(f * 0.9 + q * 0.15, f * 0.95 + q * 0.4, f + q * 1.6);
  }
  mask = (p: THREE.Vector3) => { const e = this.heliNear; return Math.max(e > 0.85 ? 0.85 : e * 0.6, this.prep.mask(p)); };

  // ---- the chandelier
  dropChandelier() {
    const g = this.g, s = this.s; if (s.chandelier || this.fall) return; const l = g.level.lamps.find((q) => q.d.id === 'chandelier')!; g.sound('hoist_release', [4.6, 7.8, 14.6], 1); g.sound('chain_snap', [4.6, 7.5, 14.6], 1); this.log('chandelier'); const o = l.onObj?.visible ? l.onObj : l.offObj; if (!o) return; this.fall = { t: 0, o, y: o.position.y };
  }
  private falling() {
    const f = this.fall; if (!f) return; const g = this.g; f.t += DT; const d = 0.5 * 9.8 * Math.max(0, f.t - 0.12) ** 2; f.o.position.y = f.y - d; f.o.rotation.z = Math.min(0.35, f.t * 0.4); f.o.updateMatrixWorld(true); if (d < 4.7) return;
    this.fall = null; this.s.chandelier = true; const at = new THREE.Vector3(4.6, 0.4, 14.6); g.sound('chandelier_crash', at, 1.6); g.noise(at, 26, 'break'); this.wreck();
    for (const n of g.npcs) if (n.alive && Math.abs(n.pos.y) < 1 && Math.hypot(n.pos.x - at.x, n.pos.z - at.z) < 1.55) { n.die('fall', 0); g.emit('takedown', n); }
    if (Math.hypot(g.player.pos.x - at.x, g.player.pos.z - at.z) < 1.4 && g.player.pos.y < 2) { g.player.dead = true; g.fail('The chandelier fell on you.'); }
    const c = g.get('crewe')!, t = g.get('tull')!; for (const n of [c, t]) if (n.alive) { this.counts.delete(n.id); this.puzzled.delete(n.id); if (c.dead !== t.dead) { this.begin(n, 'saw', 2.2); } else n.investigate(at, 'hear', true); }
  }
  private wreck() { const g = this.g, l = g.level.lamps.find((q) => q.d.id === 'chandelier')!; g.level.setLight('chandelier', false, true); l.broken = true; if (l.onObj) l.onObj.visible = false; if (l.offObj) l.offObj.visible = false; if (!g.level.dyn.wreck) g.level.addDyn('wreck', 'm3_wreck', [4.6, 0, 14.6], 20); for (const i of g.interacts) if (i.id === 'winch') i.done = true; }

  // ---- the mirror
  /** Called on every shot of the player's: did the bullet cross the glass? */
  shot(o: THREE.Vector3) { if (this.s.mirror) return; const { dir } = this.g.view.boreWorld(this.g.cam), h = this.g.level.physics.ray('bullet', o, dir, 40); if (h?.box?.tag === 'mirror') this.g.after(0, () => this.breakMirror(true)); }
  breakMirror(loud: boolean) { const g = this.g; if (this.s.mirror && loud) return; this.s.mirror = true; g.level.removeDyn('mirror'); if (!g.level.dyn.mirror2) g.level.addDyn('mirror2', 'm3_mirror_broken', [23.8, F + 1.1, 13.6], 0, { floor: -1.09 }, false); if (loud) { g.sound('glass_break', [23.8, F + 1.6, 13.6], 1.2); } }

  // ---- the end
  private allDown() { const g = this.g; this.s.free = true; this.s.timer = 0; this.tickSnd?.stop(); this.log('all down'); g.objective('out', 'Lead them out by the front door.', { hidden: false }); this.gather(); }
  gather() { const g = this.g; let i = 0; for (const h of HOSTAGES) { const o = g.get(h)!; if (!o.alive) continue; const k = i++; const p: V3 = [14.2 + (k % 4) * 0.8, 0, 19.0 + ((k / 4) | 0) * 0.75]; g.after(2.5 + k * 0.9, () => { o.d.route = [{ p, wait: 999, yaw: 180 }]; o.stop = 0; (o as unknown as Inner).calmPose = false; o.state.pose = 'stand'; }); } }
  openFront() {
    const g = this.g; if (this.s.out) return; this.s.out = 1; for (const id of ['front_a', 'front_b']) { const d = g.door(id); d.locked = false; g.openDoor(d, true); } g.level.setLight('white', true); g.sound('door_heavy_wood_open', [15.5, 1.2, 21.8], 1); g.sound('police_crowd_far', [15.5, 2, 30], 1.4); g.complete('out'); let i = 0;
    for (const h of HOSTAGES) { const o = g.get(h)!; if (!o.alive) continue; const k = i++; g.after(1 + k * 0.7, () => { o.d.route = [{ p: [15.1 + (k % 2) * 0.8, 0, 21.2] as V3 }, { p: [13.5 + k * 0.5, -0.06, 24.2] as V3, wait: 999, yaw: 180 }]; o.d.loop = false; o.stop = 0; (o as unknown as Inner).calmPose = false; o.state.pose = 'stand'; }); }
    g.after(8, () => g.win(this.s.lost ? `Ten came out. ${this.s.lostNames[0]} did not.` : 'Eleven went in. Eleven came out.'));
  }

  private step() {
    const g = this.g, s = this.s; this.n++; if (g.over && !g.over.won) { G.uFlash.value.setRGB(0, 0, 0); return; } this.lights(); this.prep.step(); this.heli(); this.falling(); this.lifts(); if (g.over) return;
    for (const [id, c] of [...this.counts]) this.count(g.get(id)!, c); this.pairs(); if (!s.free) this.rolls(); if (s.search && g.get(s.search.who)!.alive) { s.search.t += DT; }
    if (s.search && (g.get(s.search.who)!.dead || s.search.t > 75)) { const q = s.search; s.search = null; if (g.get(q.who)!.alive) { const n = g.get(q.who)!; const r = this.routes.get('lomax'); if (r) { n.d.route = r.r; n.stop = 0; } } else s.late = 60 - Math.min(40, q.t); }
    if (s.late > 0 && (s.late -= DT) <= 0 && g.get('mercer')!.alive) this.order('Lomax went to look and did not come back. Mercer gave the order.');
    for (const [id, t] of this.alarmT) { const n = g.get(id)!; if (n.dead) { this.alarmT.delete(id); continue; } if (n.mode !== 'alert') { continue; } this.alarmT.set(id, t + DT); if (t + DT > this.k.seen) this.order(n.bodyReason ?? `${n.d.name} saw you and shouted up the stairs.`); }
    if (!this.prep.line) this.telexT -= DT; if (this.telexT <= 0) { this.telexT = 46; if (g.get('pike')!.alive && s.dark <= 0 && !s.red) { g.sound('telex', [24, 0.9, 20.9], 1.2); g.after(6, () => g.sound('telex', [24, 0.9, 20.9], 1)); g.after(2.2, () => (this.telexCall = true)); g.after(4, () => (this.telexCall = false)); } }
  }

  // ---- dumb waiter
  private carY = -99; private liftSnd: ReturnType<Game['sound']> | null = null;
  static stops = [B + 0.8, 0.8, F + 0.8];
  inCar() { const p = this.g.player.pos; return p.x > 16.15 && p.x < 17.25 && p.z < 1.0 && Math.abs(p.y - this.carY) < 0.5; }
  private lifts() {
    const g = this.g, car = g.level.dyn.lift; if (!car) return; const want = Siege.stops[this.s.lift]; if (this.carY < -50) { this.carY = want; this.place(car); return; } if (Math.abs(want - this.carY) < 1e-3) { if (this.liftSnd) { this.liftSnd.stop(0.15); this.liftSnd = null; } return; }
    if (!this.liftSnd) this.liftSnd = g.sound('chain_hoist', [16.7, this.carY, 0.5], 0.3, { loop: true, rate: 0.8 }); const inside = this.inCar(), d = Math.max(-0.85 * DT, Math.min(0.85 * DT, want - this.carY)); this.carY += d; if (inside) { g.player.pos.y += d; } this.place(car); if ((this.n % 90) === 0) g.noise(new THREE.Vector3(16.7, this.carY, 0.5), 3.2, 'odd');
  }
  private place(car: THREE.Object3D) { const d = this.carY - car.position.y; car.position.y = this.carY; car.updateMatrixWorld(true); for (const q of this.g.level.dynBoxes.lift) { const e = q.m.elements; e[13] += d; q.inv.copy(q.m).invert(); } }
}
export const TIMER: V3 = [21.1, B + 1.25, 4.72];
