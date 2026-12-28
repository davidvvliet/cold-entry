import * as THREE from 'three';
import type { Game } from '../game';
import type { Npc } from './npc';
import type { Door } from '../world/level';
import { rng } from '../core/rng';
import { audio } from '../audio/audio';

/**
 * Nobody walks into a doorway full of dead men. When a second man falls near the first while others are after the player, or a comrade falls before the eyes of one who is,
 * they know the place, and from where the shot came: as of that shot, not where the player is now. From then on it is a careful place: ground that can be seen from there.
 * While it is hot (`on`):
 * - whoever stands on it backs out, and one shouts it to the others;
 * - two hold the edge from cover, on the dark side if there is one, and one of them so that his muzzle shows from where the shots came. They swing their weapons, shift their feet and call: he must be able to tell that they are there; the rest stay back;
 * - where the mission has somebody to report to (Game.report: a telephone, the man at the radio), one of them says a word and runs there, and the player can stop him; elsewhere one radios, on every level;
 * - after 35 / 50 / 70 s (Normal, Hard, Expert) without a sign of him they give it up and look for him elsewhere. A new shot from there starts it again. A door that is not locked is no cover to them;
 * - two men on Normal and one on Hard still make the mistake and run in, before the others have understood; on Normal one loses his nerve once and fires through the opening, unless hostages or staff are in there;
 * - where it is dark in there, the one at the edge now and then takes a torch, leans out with one eye and the hand that holds it, and lets the light go slowly through the room: cloth, a click, and the cone starts beside the door and travels at SWEEP. He sees whoever is in it; it can be shot out, and so can he be hit;
 * - a coin that falls somewhere else fetches one of them away, once.
 * Afterwards, for the rest of the evening (Normal: four minutes): who knows of it goes round it. Where it is his only way he stops at its edge, weapon up, looks in for some seconds and hurries through, at most once a minute (`mayPass`, Npc.routine);
 * in between, and for good once a man has fallen who went through, his round is cut to the stops on his side.
 * Until such a death nothing here runs, and no dice are thrown: an evening on which nobody sees a man fall stays as it was.
 */
export interface Part { role: 'back' | 'hold' | 'wait' | 'look' | 'run'; /** what he watches */ face: THREE.Vector3; until: number }
export interface Place { /** where the last one fell */ at: THREE.Vector3; /** from where they were shot */ src: THREE.Vector3[]; /** the last sign of him */ t: number; /** cells that can be seen from there */ bad: Map<number, boolean>; knows: Set<Npc>; /** they run in all the same, until then */ rash: Map<Npc, number>; called: boolean; callT: number; taken: Map<Npc, number>; talk: number; loud?: boolean; /** the next boot or sling that is heard from the edge */ stir: number; fetched: boolean; radio: boolean; /** a man who hurried through has fallen: nobody does it again */ closed: boolean; /** there was light where he shot from, when they last looked, and so many lamps burned */ lit?: boolean; lamps?: number; /** the light has just gone out: until then only one of them stands at the edge */ thin?: number; /** one has fallen with the torch in his hand: nobody leans out again */ blackout: boolean; /** the torch: who, his bearing at the door, how far he turns, and since when it burns; `next`: the earliest time for another look */ beam: { n: Npc; /** out from behind the edge */ side: THREE.Vector3; from: number; dir: number; turn: number; go: number; lean: number; out: number; t: number; lit: boolean; first: number; seen: number; /** he has stepped in with it, or is on his way */ in?: boolean; walks?: boolean } | null; next: number }
interface Fall { at: THREE.Vector3; src: THREE.Vector3; t: number }
/** Degrees per second: whoever is not right beside the door has more than a second, on Normal and Hard, from the first light on the frame until it reaches him. */ const SWEEP = [18, 26, 36], DARK = 0.3, RUN = 7;
const NEAR = 5, LATE = 45, EARS = 30, FAR = 24, FADE = 240, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();

export class Stand {
  places: Place[] = []; on: Place | null = null; private falls: Fall[] = []; private shot: { p: THREE.Vector3; t: number } | null = null; private think = 0; private slips: number; private nerve: boolean;
  constructor(private g: Game) {
    this.slips = g.skill.easy ? 2 : g.skill.expert ? 0 : 1; this.nerve = !!g.skill.easy;
    g.on('shot', () => { this.shot = { p: g.player.head(new THREE.Vector3()), t: g.time }; const o = this.on; if (o && o.src.some((s) => s.distanceTo(this.shot!.p) < 4)) o.t = g.time; });
    g.on('kill', (x) => this.fell(x as Npc)); g.on('door', (d) => { if ((d as Door).d.locked) for (const p of this.places) p.bad.clear(); });
    g.on('body', (x) => { const q = x as { by: Npc; body: Npc }, p = this.of(q.body.pos); if (p) { if (q.body.passing) p.closed = true; if (!this.on && !p.knows.has(q.by)) this.hot(p, q.by); return; } const l = this.falls.filter((f) => g.time - f.t < LATE && f.at.distanceTo(q.body.pos) < NEAR); if (l.length > 1) this.open(l[l.length - 1], q.by); });
  }
  /** One who knows of it has got through by radio or telephone: he says where, and everybody keeps off. If all who saw it are dead, nobody else knows. */
  radioed(by: Npc) { for (const p of this.places) if (p.knows.has(by)) for (const n of this.g.npcs) if (n.alive && n.hostile) p.knows.add(n); }
  private of(p: THREE.Vector3) { return this.places.find((q) => q.at.distanceTo(p) < NEAR) ?? null; }
  /** Everybody who is after him and free to choose where he stands. */
  private men() { return this.g.npcs.filter((n) => n.alive && n.hostile && !n.d.passive && !n.frozen && !n.holds && !n.ordered && (n.mode === 'alert' || n.mode === 'search')); }
  private fell(n: Npc) {
    const g = this.g, s = this.shot; if (g.restoring || g.done || !n.hostile || n.d.passive || !s || g.time - s.t > 0.6) return;
    const f: Fall = { at: n.pos.clone(), src: s.p.clone(), t: g.time }; this.falls = this.falls.filter((q) => g.time - q.t < LATE); const near = this.falls.some((q) => q.at.distanceTo(f.at) < NEAR || q.src.distanceTo(f.src) < 2 && q.at.distanceTo(f.at) < 18); this.falls.push(f);
    const l = this.men(), chest = a.copy(n.pos).setY(n.pos.y + 1.2), saw = l.filter((m) => m.pos.distanceTo(n.pos) < 15 && g.level.physics.clear('sight', m.head(b), chest)).sort((x, y) => x.pos.distanceTo(n.pos) - y.pos.distanceTo(n.pos))[0] ?? null, p = this.on ?? this.of(f.at);
    if (p) { p.t = g.time; if (p.beam?.n === n) p.blackout = true; if (saw && n.passing) p.closed = true; p.at.copy(f.at); if (!p.src.some((q) => q.distanceTo(f.src) < 1)) { p.src.push(f.src); if (p.src.length > 4) p.src.shift(); p.bad.clear(); p.taken.clear(); } if (!this.on) this.hot(p, saw); return; }
    if (saw || (near && l.some((m) => m.pos.distanceTo(n.pos) < EARS))) this.open(f, saw);
  }
  private open(f: Fall, by: Npc | null) { const p: Place = { at: f.at.clone(), src: [f.src.clone()], t: 0, bad: new Map(), knows: new Set(), rash: new Map(), called: false, callT: 0, taken: new Map(), talk: 0, stir: 0, fetched: false, radio: false, closed: false, blackout: false, beam: null, next: 0 }; this.places.push(p); this.hot(p, by); }
  private hot(p: Place, by: Npc | null) { const t = this.g.time; this.on = p; p.t = t; p.called = false; p.callT = by ? t + 0.45 : 1e9; p.taken.clear(); p.rash.clear(); p.talk = t + 5; p.stir = t + 3; p.radio = false; p.beam = null; p.next = 0; if (by) this.knows(by); }
  /** Can a man who stands on this cell be seen, or hit, from where they were shot? His chest and head, and his shoulders. A door that is not locked covers nobody: it may open at any moment, he may even open it himself. */
  private bad(p: Place, n: number): boolean {
    const k = p.bad.get(n); if (k !== undefined) return k; const ph = this.g.level.physics, shut = this.g.level.doors.filter((d) => !d.locked && d.box.on); let r = false; for (const d of shut) d.box.on = false; for (const s of p.src) {
      this.g.level.nav.pos(n, c); const dx = c.x - s.x, dz = c.z - s.z, L = Math.hypot(dx, dz); if (L > FAR || Math.abs(c.y - s.y) > 6) continue; const x = c.x, y = c.y, z = c.z, ox = L > 0.1 ? -dz / L * 0.24 : 0, oz = L > 0.1 ? dx / L * 0.24 : 0;
      r = ph.clear('bullet', s, c.set(x, y + 1.25, z)) || ph.clear('bullet', s, c.set(x, y + 1.62, z)) || ph.clear('bullet', s, c.set(x + ox, y + 1.3, z + oz)) || ph.clear('bullet', s, c.set(x - ox, y + 1.3, z - oz)) || ph.clear('sight', s, c.set(x, y + 1.5, z)); if (r) break; } for (const d of shut) d.box.on = true; p.bad.set(n, r); return r;
  }
  private hotBad = (n: number) => !!this.on && this.bad(this.on, n);
  /** The ground this man keeps off, if there is any. */
  shun(n: Npc): ((cell: number) => boolean) | undefined {
    if (!this.places.length || n.ordered || n.passing && n.mode === 'routine') return undefined; const l = this.places.filter((p) => p.knows.has(n) && !p.rash.has(n)); return l.length ? (i: number) => l.some((p) => this.bad(p, i)) : undefined;
  }
  /** He stands on it already: the nearest place off it, by the way he can walk. On open ground with none near: away from where the shots come from. */
  leave(n: Npc, shun: (cell: number) => boolean): THREE.Vector3 | null {
    const N = this.g.level.nav, from = this.cell(n); if (from < 0 || !shun(from)) return null; const seen = new Set([from]), l = [from], src = this.places.filter((p) => p.knows.has(n)).flatMap((p) => p.src); let far = from, best = -1;
    for (let k = 0; k < l.length && l.length < 1500; k++) for (const m of N.links[l[k]]) if (!seen.has(m)) { const w = Math.min(...src.map((s) => Math.hypot(N.x[m] - s.x, N.z[m] - s.z))); if (w > best && N.room[m] >= 1) { best = w; far = m; } if (!shun(m) && N.room[m] >= 1) return N.pos(m, new THREE.Vector3()); seen.add(m); l.push(m); } return far === from ? null : N.pos(far, new THREE.Vector3());
  }
  /** He stands on ground that he keeps off. */ off(n: Npc) { const s = this.shun(n), c = this.cell(n); return !!s && c >= 0 && s(c); }
  /** May he hurry through what bars his way to `to`? Not while they hold it, not twice within a minute, not where one has fallen who did, and not over open ground: more than RUN metres of it nobody runs. */
  mayPass(n: Npc, to: THREE.Vector3) {
    const l = this.places.filter((p) => p.knows.has(n)); if (this.g.time - n.passT < 60 || l.some((p) => p === this.on || p.closed)) return false; const N = this.g.level.nav, w = N.path(n.pos, to); if (!w) return false; let s = 0;
    for (let i = 1; i < w.length; i++) { const d = w[i].distanceTo(w[i - 1]), k = Math.max(1, Math.ceil(d / 0.4)); for (let j = 1; j <= k; j++) { const q = N.nearest(a.lerpVectors(w[i - 1], w[i], j / k), 0.8); if (q >= 0 && l.some((p) => this.bad(p, q))) s += d / k; } } return s < RUN;
  }
  /** Has he got through: is neither he nor the rest of his way on such ground? */
  passed(n: Npc) {
    const l = this.places.filter((p) => p.knows.has(n)); if (!l.length) return true; const N = this.g.level.nav, w = [n.pos, ...n.way]; if (w.length < 2) return true;
    for (let i = 1; i < w.length; i++) { const k = Math.max(1, Math.ceil(w[i].distanceTo(w[i - 1]) / 0.5)); for (let j = 0; j <= k; j++) { const c0 = N.nearest(a.lerpVectors(w[i - 1], w[i], j / k), 0.8); if (c0 >= 0 && l.some((p) => this.bad(p, c0))) return false; } } return true;
  }
  /** He can go to none of his stops: somewhere else on his side, some steps from the place and from any door, never twice the same. So he walks to and fro there and does not stand like a post. */
  aside(n: Npc): THREE.Vector3 | null {
    const g = this.g, N = g.level.nav, shun = this.shun(n), from = this.cell(n); if (from < 0) return null; const seen = new Set([from]), l = [from], at = this.places.filter((p) => p.knows.has(n)).map((p) => p.at); for (let k = 0; k < l.length && l.length < 900; k++) for (const m of N.links[l[k]]) if (!seen.has(m) && !shun?.(m)) { seen.add(m); l.push(m); }
    let best = -1, top = -1e9; for (let k = 0; k < 40; k++) { const i = l[rng.int(0, l.length - 1)], x = N.x[i], z = N.z[i], v = Math.min(4, Math.hypot(x - n.pos.x, z - n.pos.z)) + Math.min(5, ...at.map((q) => Math.hypot(x - q.x, z - q.z))) + Math.min(2, N.room[i]) - (g.level.doors.some((d) => Math.hypot(d.d.pos[0] - x, d.d.pos[2] - z) < 1.1 && Math.abs(d.d.pos[1] - N.y[i]) < 1) ? 4 : 0); if (v > top) { top = v; best = i; } } return best < 0 ? null : N.pos(best, new THREE.Vector3());
  }
  /** The nearest of these places, for a man who has stopped at its edge. */
  look(n: Npc) { let r: Place | null = null; for (const p of this.places) if (p.knows.has(n) && (!r || p.at.distanceTo(n.pos) < r.at.distanceTo(n.pos))) r = p; return r?.at ?? null; }
  private cell(n: Npc) { return this.g.level.nav.nearest(n.pos, 1.5); }
  private knows(n: Npc) {
    const o = this.on!; if (n.mode === 'search') n.goAlert(false); if (o.knows.has(n)) return; o.knows.add(n);
    if (this.slips > 0 && !n.seesPlayer) { this.slips--; o.rash.set(n, this.g.time + 8); }
  }
  /** Somebody stands at the edge and waits for him, for some seconds now. */ held() { const o = this.on; return !!o && o.called && this.g.time - o.callT > 3 && [...o.taken.keys()].some((n) => n.alive && n.part?.role === 'hold' && n.arrived); }
  step(dt: number) {
    this.lean(dt); if (this.back.length) this.recover(dt);
    if (this.on) for (const [n, t] of this.on.rash) if (this.g.time > t && !n.seesPlayer) { this.on.rash.delete(n); if (n.alive && n.mode === 'alert') n.goTo(n.pos); }
    if (!this.places.length) return; if (this.g.skill.easy && !this.on) this.places = this.places.filter((p) => this.g.time - p.t < FADE);
    const o = this.on; if (!o || (this.think -= dt) > 0) return; this.think = 0.1; const g = this.g, l = this.men(), ph = g.level.physics; if (g.done || g.player.dead) return;
    if (g.time - o.t > (g.skill.easy ? 35 : g.skill.expert ? 70 : 50)) return this.end(true);
    // one of them sees him somewhere else: it is no longer about this place
    for (const n of l) if (n.seesPlayer && !n.peek) { if (!o.src.some((s) => g.player.pos.distanceTo(a.copy(s).setY(g.player.pos.y)) < 6)) return this.end(false); o.t = g.time; }
    // who sees the dead lie there understands it by himself; who hears the shout or comes to one of them is told
    if (!o.called && g.time >= o.callT) { const m = l.filter((n) => o.knows.has(n))[0]; if (m) { o.called = true; g.say(m, 'guard_alert', 1.2); const ears = g.npcs.filter((n) => n.alive && n.hostile && g.level.sound.distance(m.pos, c.copy(n.pos).setY(n.pos.y + 1.5), 17) < 15); g.noise(m.pos, 15, 'shout', m); const now = this.men(); for (const n of ears) if (now.includes(n)) this.knows(n); g.after(0.8, () => { const q = this.on === o && this.men().find((x) => x !== m && o.knows.has(x)); if (q) g.say(q, 'guard_alert', 0.9); }); /* and one answers: there are several, and they are close */ } else o.callT = 1e9; }
    for (const n of l) { if (o.knows.has(n) && n.mode === 'alert') continue; const d = n.pos.distanceTo(o.at), met = o.called && l.some((m) => m !== n && o.knows.has(m) && !o.rash.has(m) && m.pos.distanceTo(n.pos) < 6 && Math.abs(m.pos.y - n.pos.y) < 1.5); if (met || d < 12 && ph.clear('sight', n.head(a), b.copy(o.at).setY(o.at.y + 0.4))) { this.knows(n); if (!o.called) o.callT = Math.min(o.callT, g.time + 0.45); } }
    let holds = 0; const most = g.time < (o.thin ?? 0) ? 1 : 2; for (const n of o.taken.keys()) { if (!n.alive || !l.includes(n)) o.taken.delete(n); else if (n.part?.role === 'hold' || n.part?.role === 'look') holds++; }
    const free = l.filter((n) => o.knows.has(n) && !o.rash.has(n)).sort((x, y) => x.pos.distanceTo(o.at) - y.pos.distanceTo(o.at));
    let sent = false; for (const n of free) {
      if (n.part?.role === 'run') { if (!n.arrived) continue; if (!n.part.until) n.part.until = g.time + 1.2; if (g.time < n.part.until) continue; n.part = null; o.taken.delete(n); this.radioed(n); if (g.alarmed) continue; if (g.report) g.report.then(n); else o.radio = false; /* nobody there any more: then by radio */ continue; }
      if (n.part && n.part.role === 'look') { if (g.time > n.part.until) { n.part = null; o.taken.delete(n); } else continue; }
      const here = this.cell(n), open = here >= 0 && this.hotBad(here);
      if (!n.part || !o.taken.has(n) || (n.part.role === 'wait' && holds < most)) { if (open) { this.out(n); continue; } if (sent) continue; sent = true; const h = holds < most; if (this.place(n, here, h)) holds += +h; }
      else if (n.part.role === 'back' && n.arrived) { n.part = null; }
    }
    if (!o.radio && !g.alarmed && o.called && g.report && g.time - o.callT > 1.5) this.runner(free, o);
    if (!o.radio && !g.alarmed && (!g.report || g.time - o.callT > 6) && g.time - o.t > 0.5) { const n = free.find((q) => q.d.radio !== false); if (n) { o.radio = true; if (n.radioT < 0) n.radioT = g.skill.radio; } }
    this.shine(o, free);
    // they must be heard and seen to be there: a boot, a sling, a word, the barrel that moves at the edge
    if (g.time > o.stir) { o.stir = g.time + rng.range(2.2, 4.5); const h = free.filter((q) => q.part?.role === 'hold' && q.arrived), n = h[rng.int(0, h.length - 1)]; if (n) { if (rng.chance(0.65)) g.npcStep(n); else audio.play('cloth', { pos: n.pos, gain: 0.9, ref: 1.6, bus: 'foley' }); if (o.beam?.n !== n) this.swing(n, o); } }
    if (g.time > o.talk) { o.talk = g.time + rng.range(6, 10); const n = free.find((q) => q.part?.role === 'hold' && q.arrived); if (n) { if (o.loud = !o.loud) g.say(n, 'guard_alert', 0.55); else g.say(n, 'guard_investigate', 1.2); if (this.nerve && !this.others(o)) { this.nerve = false; n.panicFire(o.at); } } }
  }
  /** One runs to where one can report; not from the edge, unless there are only two. */
  private runner(free: Npc[], o: Place) {
    const g = this.g, to = g.where(g.report!.at), l = free.filter((n) => !n.seesPlayer && n.part?.role !== 'back' && (free.length < 3 || n.part?.role !== 'hold')).sort((x, y) => x.pos.distanceTo(to) - y.pos.distanceTo(to)); if (free.length < 2) return;
    for (const n of l) { const was = n.part; n.part = { role: 'run', face: to.clone(), until: 0 }; if (n.goTo(to) && !n.edge) { o.radio = true; o.taken.set(n, -1); g.say(n, 'guard_notice', 1.2); return; } n.part = was; if (was) n.goTo(o.taken.has(n) && o.taken.get(n)! >= 0 ? g.level.nav.pos(o.taken.get(n)!, new THREE.Vector3()) : n.pos); }
  }
  /** Somebody in there who has nothing to do with it: a hostage, staff. */
  private others(p: Place) { const s = p.src[p.src.length - 1]; return this.g.npcs.some((n) => n.alive && !n.hostile && n.pos.distanceTo(s) < 12 && this.g.level.physics.clear('sight', s, n.head(a))); }
  /** Off that ground by the shortest way, whatever it costs. */
  private out(n: Npc) { const o = this.on!, to = this.leave(n, this.hotBad) ?? n.pos.clone(); n.part = { role: 'back', face: o.at, until: 0 }; o.taken.set(n, this.g.level.nav.nearest(to)); n.goTo(to); }
  /** A place behind the edge: near the ground that is seen, but not on it; dark if there is a choice; an arm's length from the next man. The others a few steps further back. */
  private place(n: Npc, from: number, hold: boolean): boolean {
    const g = this.g, N = g.level.nav, o = this.on!, l: { i: number; v: number }[] = []; if (from < 0) return false; const lead = hold && ![...o.taken].some(([q, t]) => q !== n && q.part?.role === 'hold' && this.shows(t) > 0);
    for (let i = 0; i < N.x.length; i++) {
      const w = Math.hypot(N.x[i] - o.at.x, N.z[i] - o.at.z); if (w > 9 || Math.abs(N.y[i] - o.at.y) > 1.5 || N.room[i] < 1 || this.hotBad(i)) continue; N.pos(i, a); let near = false; for (const [q, t] of o.taken) if (q !== n && t >= 0 && N.pos(t, b).distanceTo(a) < 1.1) near = true; if (near) continue;
      const edge = N.links[i].some(this.hotBad), close = edge || N.links[i].some((m) => N.links[m].some(this.hotBad)); if (hold !== close) continue; let v = a.distanceTo(n.pos) * 0.15 + w * (hold ? 0.7 : 0.25); if (g.level.brightness(b.copy(a).setY(a.y + 1.3)) > 0.25) v += 2; if (hold) { if (edge) v += lead ? -2 - this.shows(i) : 0.8; /* one of them so close that his barrel shows */ if (!g.level.physics.clear('sight', b, c.copy(o.at).setY(o.at.y + 1))) v += lead ? 1.5 : 5; } else if (w < 3) v += 3; l.push({ i, v });
    }
    l.sort((x, y) => x.v - y.v); let ok = -1; const p = new THREE.Vector3(); for (let k = 0; k < l.length && k < 40; k += 8) if (n.goTo(N.pos(l[k].i, p)) && !n.edge) { ok = l[k].i; break; }
    o.taken.set(n, ok >= 0 ? ok : from); n.part = { role: hold && ok >= 0 ? 'hold' : 'wait', face: (hold && ok >= 0 && this.across(ok)) || o.at, until: 0 }; if (ok < 0) n.goTo(N.pos(from, p)); return hold && ok >= 0;
  }
  /** The torch at the edge. He leans out so far that one eye, his shoulder and the hand with the torch are beyond it, and lets the light go once through the room. He begins beside the door: nobody has told him where the player is. */
  private shine(o: Place, free: Npc[]) {
    const g = this.g, w = o.beam, s = o.src[o.src.length - 1], black = g.level.brightness(s) <= DARK; /* who carries a burning torch puts it out at the edge of a dark place, between two looks */ for (const n of free) if (n.d.torch && n !== w?.n) n.lamp = black && n.part?.role === 'hold' ? false : null;
    if (w) {
      const n = w.n; if (!n.alive || n.part?.role !== 'hold' || !n.hasTorch || n.seesPlayer && !w.lit) { this.dark(o); return; } const t = g.time - w.t; if (t < 0) return;
      if (!w.lit) { w.lit = true; n.model.giveTorch(); n.lamp = true; g.sound('light_switch', n.pos, 0.8); n.peek = { side: w.side, yaw: w.from, from: g.time + (g.skill.easy ? 1.2 : g.skill.expert ? 0.4 : 0.8) }; if (g.skill.easy && g.time < (o.thin ?? 0) && !this.others(o)) { const q = this.inside(n, w.side, s); if (q) o.rash.set(n, g.time + 13); if (q && !n.goTo(q)) o.rash.delete(n); else if (q) { w.in = true; w.walks = true; /* his light goes to where the shots came from, and from there on away from the door: who has moved in the dark is behind it */ const y = (p: THREE.Vector3) => Math.atan2(-(p.x - q.x), -(p.z - q.z)), src = y(s), door = y(o.at); w.dir = Math.sign(Math.sin(src - door)) || 1; w.from = src - w.dir * 0.3; w.turn = 1.3; n.peek.yaw = w.from; } } }
      if (w.walks) { if (!n.arrived) return; w.walks = false; w.t = g.time; }
      /* there he is: the light stays on him for some seconds, no longer: he has no better shot from there than his two bursts, and he can be hit himself */ if (n.seesPlayer) { w.seen = g.time; w.first ||= g.time; o.next = g.time + 30; /* they know now that he is there */ if (g.time - w.first < 5) return; } if (w.seen ? g.time - w.seen > 1 || g.time - w.first > 5 : t > 0.6 + w.turn / w.go + 0.5) { g.sound('light_switch', n.pos, 0.6); this.dark(o); } return;
    }
    /* the light went out in front of them: a moment until a torch burns, and that moment is his */ const lamps = g.level.lamps.reduce((k, l) => k + +l.on, 0); if (o.lit && black && lamps < o.lamps! && !o.blackout) { o.next = g.time + (g.skill.easy ? 3.1 : g.skill.expert ? 1.1 : 2.1); o.beam = null; if (!g.skill.expert) this.startle(o, free); } o.lit = !black; o.lamps = lamps;
    if (!o.next) o.next = g.time + (g.skill.expert ? rng.range(7, 20) : rng.range(4, 6)); if (g.time < o.next || !o.called) return; o.next = g.time + 2; if (!black || o.blackout) return;
    for (const n of free) {
      if (n.part?.role !== 'hold' || !n.arrived || !n.hasTorch) continue; const f = this.across(o.taken.get(n) ?? -1); if (!f) continue; const side = f.clone().sub(n.pos).setY(0).normalize(), ph = g.level.physics; let lean = -1;
      for (let k = 0; k <= 0.7; k += 0.05) { n.head(a).addScaledVector(side, k + 0.13); if (ph.clear('sight', s, a)) { lean = Math.min(0.7, k + 0.05); break; } } if (lean < 0 || !ph.clear('move', n.head(a), b.copy(a).addScaledVector(side, lean + 0.2))) continue;
      const from = Math.atan2(-side.x, -side.z), to = Math.atan2(-(s.x - n.pos.x), -(s.z - n.pos.z)), dir = Math.sign(Math.sin(to - from)), far = Math.abs(Math.atan2(Math.sin(to - from), Math.cos(to - from))) + 0.35;
      o.beam = { n, side, from: from - dir * 0.35, dir, turn: far + 0.35, go: SWEEP[g.skill.easy ? 0 : g.skill.expert ? 2 : 1] * Math.PI / 180, lean, out: 0, t: g.time + 0.9, lit: false, first: 0, seen: 0 }; n.part.face = f; o.next = g.time + 0.9 + rng.range(14, 22); audio.play('cloth', { pos: n.pos, gain: 1, ref: 1.6, bus: 'foley' }); return;
    }
  }
  /** Dark all of a sudden. On Expert they stay where they are. Else one of the two at the edge steps back and covers the hall behind them, so that for some seconds one side of the opening is free; and on Normal the other steps in with his torch (`shine`). */
  private startle(o: Place, free: Npc[]) {
    const g = this.g, h = free.filter((n) => n.part?.role === 'hold').sort((x, y) => +y.hasTorch - +x.hasTorch), n = h[1]; o.thin = g.time + (g.skill.easy ? 14 : 8); const away = (m: Npc) => { if (m.part) m.part.face = m.pos.clone().multiplyScalar(2).sub(o.at).setY(o.at.y); }; if (g.skill.easy) for (const m of free) if (m.part?.role === 'wait') away(m); if (!n) return;
    g.after(g.skill.easy ? 1.2 : 1.8, () => { if (this.on !== o || !n.alive || n.seesPlayer || n.part?.role !== 'hold') return; g.say(n, 'guard_investigate', 1); this.place(n, this.cell(n), false); away(n); });
  }
  /** Where he steps to: through the opening, and then to his own side of it. */
  private inside(n: Npc, side: THREE.Vector3, s: THREE.Vector3) {
    const N = this.g.level.nav, w = N.path(n.pos, s); if (!w) return null; let left = 2.5; for (let i = 1; i < w.length; i++) { const d = w[i].distanceTo(w[i - 1]); if (d < left) { left -= d; continue; } const c = N.nearest(a.lerpVectors(w[i - 1], w[i], left / d).addScaledVector(side, -0.7), 0.6); return c < 0 ? null : N.pos(c, new THREE.Vector3()); } return null;
  }
  /** Every frame: he leans out before the light comes on, and back when it is off; the light turns evenly. */
  private lean(dt: number) {
    const w = this.on?.beam; if (!w) return; const n = w.n, t = this.g.time - w.t; if (!n.alive) return; const d = Math.min(dt * 0.9, w.lean - w.out); if (t > -0.8 && d > 0) { w.out += d; n.pos.addScaledVector(w.side, d); }
    if (n.peek && !w.in && !w.first && w.lean < 0.7 && !this.g.level.physics.clear('sight', this.on!.src[this.on!.src.length - 1], n.head(a).addScaledVector(w.side, 0.13))) w.lean += dt * 0.3; /* he turns, and his head with him */
    if (n.peek && n.seesPlayer) n.peek.yaw = Math.atan2(-(this.g.player.pos.x - n.pos.x), -(this.g.player.pos.z - n.pos.z)); else if (n.peek && !w.seen) n.peek.yaw = w.from + w.dir * Math.min(w.turn, w.walks ? 0 : Math.max(0, (t - 0.6) * w.go));
  }
  private dark(o: Place) { const w = o.beam, n = w?.n; o.beam = null; if (!w || !n) return; n.lamp = null; n.peek = null; if (w.in) { o.rash.delete(n); w.out = 0; if (n.alive) { if (!n.d.torch) n.state.torchOn = false; o.taken.delete(n); n.part = null; return; } } if (!n.d.torch) n.state.torchOn = false; if (n.alive && !n.seesPlayer && w.out > 0) this.back.push({ n, side: w.side, left: w.out }); if (n.part?.role === 'hold') n.part.face = this.across(o.taken.get(n) ?? -1) ?? o.at; }
  /** They step back behind the edge. */ private back: { n: Npc; side: THREE.Vector3; left: number }[] = [];
  private recover(dt: number) { for (const b of this.back) { const d = Math.min(b.left, dt * 0.9); b.left -= d; if (b.n.alive && b.n.arrived) b.n.pos.addScaledVector(b.side, -d); } this.back = this.back.filter((b) => b.left > 0 && b.n.alive); }
  /** He swings his weapon to one side and back: in the dark one sees only what moves. */
  private swing(n: Npc, o: Place) {
    const f = this.across(o.taken.get(n) ?? -1) ?? o.at.clone(), s = o.src[o.src.length - 1], L = Math.hypot(s.x - n.pos.x, s.z - n.pos.z) || 1, k = rng.range(0.7, 1.3) * (rng.chance(0.5) ? 1 : -1), part = n.part!;
    part.face = f.clone().add(c.set((s.x - n.pos.x) / L * k, 0, (s.z - n.pos.z) / L * k)); this.g.after(rng.range(0.5, 0.9), () => { if (n.part === part) part.face = f; });
  }
  /** From this cell straight over to the ground that is seen, square to the line of the shots: there he points his weapon, and its muzzle stands out at the edge. */
  private across(from: number): THREE.Vector3 | null {
    const N = this.g.level.nav, o = this.on; if (from < 0 || !o) return null; const l = [from], seen = new Set(l), x = N.x[from], z = N.z[from], s = o.src[o.src.length - 1]; let sx = 0, sz = 0;
    for (let k = 0; k < l.length; k++) for (const m of N.links[l[k]]) { const d = Math.hypot(N.x[m] - x, N.z[m] - z); if (seen.has(m) || d > 1.1) continue; seen.add(m); l.push(m); if (this.hotBad(m)) { sx += (N.x[m] - x) / (d * d); sz += (N.z[m] - z) / (d * d); } }
    if (Math.hypot(sx, sz) < 0.01) return null; const px = -(z - s.z), pz = x - s.x, L = Math.hypot(px, pz) || 1, k = (px * sx + pz * sz < 0 ? -2 : 2) / L; return new THREE.Vector3(x + px * k, N.y[from], z + pz * k);
  }
  /** Would the muzzle of a man who stands there be seen from where the shots came? 2: well out; 1: just the tip, with a long weapon. */
  private shows(from: number) { const t = this.across(from), o = this.on!; if (!t) return 0; const N = this.g.level.nav, x = N.x[from], z = N.z[from], dx = t.x - x, dz = t.z - z; for (const [k, v] of [[0.26, 2], [0.34, 1]]) if (this.g.level.physics.clear('sight', o.src[o.src.length - 1], t.set(x + dx * k, N.y[from] + 1, z + dz * k))) return v; return 0; }
  /** Something fell somewhere else: one of those at the edge goes to look, once. */
  heard(n: Npc, p: THREE.Vector3) {
    const o = this.on, g = this.g; if (!o || o.fetched || n.part?.role !== 'hold' || p.distanceTo(o.at) < 4 || p.distanceTo(n.pos) > 14) return; const at = g.level.nav.nearest(p, 2); if (at < 0 || this.hotBad(at)) return;
    const was = n.part; n.part = { role: 'look', face: p.clone(), until: g.time + 9 }; if (!n.goTo(p)) { n.part = was; n.goTo(g.level.nav.pos(o.taken.get(n)!, new THREE.Vector3())); return; } o.fetched = true; g.say(n, 'guard_notice', 0.9);
  }
  /** `tired`: nothing happened any more; they look for him elsewhere. Else somebody has seen him, and they are after him again. */
  private end(tired: boolean) { const o = this.on!, g = this.g; let first = true; this.dark(o); for (const n of g.npcs) n.lamp = n.peek = null; o.rash.clear(); o.called = true; this.on = null; for (const d of g.npcs) if (d.dead && d.pos.distanceTo(o.at) < NEAR) for (const n of o.knows) n.knowsOf(d); /* the dead who lie there are no news to them any more */ for (const n of g.npcs) { if (!n.part) continue; n.part = null; if (!tired || !n.alive || n.mode !== 'alert') continue; if (first) g.say(n, 'guard_lost', 1); first = false; n.giveUp(); } }
}
