import * as THREE from 'three';
import { CharacterModel, type CharacterLook, type Pose, type CharacterState } from './characterModel';
import type { Game } from '../game';
import type { V3 } from '../core/mesh';
import { rng } from '../core/rng';
import { because, place, saw as sawYou, short } from '../cause';
import type { Door } from '../world/level';
import type { Part } from './stand';

export interface Stop { /** marker name or position */ p: string | V3; wait?: number; pose?: Pose; /** a seat the floor grid ends short of: from this far off he slides onto it (0.4 without) */ near?: number; /** degrees; default keeps walking direction */ yaw?: number; run?: boolean; /** called on arrival */ on?: () => void; /** leave early when this returns true */ until?: () => boolean }
export interface NpcDef {
  id: string; name?: string; look: CharacterLook; route: Stop[]; loop?: boolean; /** start index in the route */ start?: number;
  armed?: boolean; radio?: boolean; torch?: boolean; /** flees and cowers instead of fighting */ civilian?: boolean; /** ignores everything */ passive?: boolean;
  speed?: number; sight?: number; hearing?: number; hp?: number; /** cannot be choked from behind */ tough?: boolean; onDeath?: (how: string) => void; tag?: string; /** wears a plate: rounds in the body hurt him a quarter as much */ plate?: boolean; /** he has a post (one place, or a stay of a minute and more) and leaves it all the same when somebody shouts */ leaves?: boolean;
}
export type Mode = 'routine' | 'notice' | 'investigate' | 'alert' | 'search' | 'flee' | 'dead' | 'held';
const D = Math.PI / 180, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const spot = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), eye = new THREE.Vector3(), fwd = new THREE.Vector3();

/** How the real weapons are used: cyclic rate, rounds in a burst, pause between bursts. The P1 is semi-automatic. */
/** at his head alone he hits this much less often than at his chest */ const HEAD = 0.4; /** bursts at a place where nothing of him is free */ const BLIND = 2; /** a hunter who has not seen him for so many seconds lets his weapon sink; when he finds him again he needs so long to his first shot (times the level's `trigger`) */ const LOST = 1, AGAIN = 0.5; /** who stays at one place for so many seconds has a post there; and so long he keeps his weapon up at it after a shout */ const POST = 60, STAY = 20;
const FIRE: Record<string, { rpm: number; burst: [number, number]; pause: [number, number] }> = {
  mp5: { rpm: 800, burst: [3, 5], pause: [0.42, 0.85] }, akms: { rpm: 600, burst: [2, 4], pause: [0.5, 0.95] }, aks74u: { rpm: 700, burst: [3, 5], pause: [0.45, 0.9] },
  skorpion: { rpm: 850, burst: [4, 7], pause: [0.45, 0.9] }, uzi: { rpm: 600, burst: [3, 5], pause: [0.42, 0.85] }, p1: { rpm: 190, burst: [2, 3], pause: [0.5, 0.9] },
};
/** `at`: where the shot fell. `first`: he looks, the other one covers him. */
export interface Hunt { at: THREE.Vector3; until: number; len: number; mate: Npc | null; first: boolean; gone?: boolean }
/** How much louder than its clip a footfall is. How far one hears a man was tuned while two clips lay on top of each other at 60 pictures a second: that is +3 dB, measured on every floor. */ const FALL = 1.41;
export class Npc {
  model: CharacterModel; pos = new THREE.Vector3(); prev = new THREE.Vector3(); yaw = 0; prevYaw = 0; mode: Mode = 'routine'; id: string;
  sus = 0; /** how sure he is of the player, 0..1 */ aware = 0; hp: number; state: CharacterState = { speed: 0, pose: 'stand', lookYaw: 0, lookPitch: 0, alert: 0, aimPitch: 0 };
  stop = 0; /** seconds left at this stop; a mission may stretch it */ wait = 0; private path: THREE.Vector3[] = []; private pi = 0; private repath = 0; private stuck = 0; private doorWait = 0; private shut: Door | null = null; private shutSide = 0;
  poi = new THREE.Vector3(); /** last known player position */ lastSeen = new THREE.Vector3(); lastSeenT = -99; private t = 0; private modeT = 0; private lookT = 0; private lookYaw = 0; private lookGoal = 0;
  private react = 0; private shotT = 0; private burst = 0; radioT = -1; seesPlayer = false; private seenBodies = new Set<string>(); private searches = 0; wary = 0; hidden = false; /** died asleep under his blanket: only somebody close by, with light, sees that he is not sleeping */ inBed = false; dragged = false; private calmPose = false; private think = 0;
  /** a loud shot has fallen in this house (hunt.ts): he goes with another man and looks for whoever fired it */ hunt: Hunt | null = null; /** and for the rest of the night his weapon is up and he is surer sooner */ ready = false; private rest = 0;
  frozen = false; bodyFound = false; spin = 0; deathBy = ''; shove = new THREE.Vector3(); overridePose: Pose | null = null; private fleeing = false; noticeKind: 'see' | 'hear' | 'odd' = 'see'; aimAt: Npc | null = null;

  constructor(public g: Game, public d: NpcDef) {
    this.id = d.id; this.hp = d.hp ?? 3; this.model = new CharacterModel({ weapon: d.armed === false ? 'none' : 'smg', torch: d.torch, seed: [...d.id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261), ...d.look }); /* the same man looks and stands the same every time */ const feet = new THREE.Vector3(); this.model.collide = (p, r) => { feet.set(p.x, p.y - r, p.z); g.level.physics.resolve(feet, r, r * 2, undefined, 2); p.set(feet.x, feet.y + r, feet.z); }; const way = new THREE.Vector3(); this.model.ground = (p) => g.level.physics.floor(p, 0.1, 14)?.y ?? null; this.model.free = (a, b) => { const L = way.subVectors(b, a).length(); if (L < 0.01) return 1; const h = g.level.physics.ray('move', a, way.divideScalar(L), L); return h ? h.t / L : 1; }; this.stop = d.start ?? 0;
    const s = d.route[this.stop], p = g.where(s.p); this.pos.copy(p); this.prev.copy(p); this.yaw = this.prevYaw = s.yaw !== undefined ? s.yaw * D : typeof s.p === 'string' ? g.level.b.marks[s.p]?.yaw ?? 0 : 0; this.wait = (s.wait ?? 0) * (0.4 + rng.next() * 0.6); this.think = rng.next() * 0.1;
    if (s.pose) this.state.pose = s.pose; g.level.scene.add(this.model.group); this.sync(1);
  }
  /** rounds he has fired; had his weapon ready at some time; somebody has taken it from him */ fired = 0; readied = false; taken = false;
  get weapon() { const w = (this.d.look?.weapon ?? 'mp5') as string; return w === 'smg' ? 'mp5' : w === 'pistol' ? 'p1' : w; }
  private get fire() { return FIRE[this.weapon] ?? FIRE.mp5; }
  get dead() { return this.mode === 'dead'; }
  get alive() { return this.mode !== 'dead'; }
  get hostile() { return this.d.armed !== false && !this.d.civilian; }
  head(out = new THREE.Vector3()) { return this.model.headPos(out); }
  face(out = new THREE.Vector3()) { return out.set(-Math.sin(this.yaw + this.lookYaw), 0, -Math.cos(this.yaw + this.lookYaw)); }

  // ---- senses --------------------------------------------------------------------------------
  /** How fast suspicion grows from sight right now, per second. */
  private sight(): number {
    const g = this.g, pl = g.player; this.seesPlayer = false; if (pl.dead || g.done || this.d.passive) return 0;
    this.head(eye); const pk = this.peek; if (pk) eye.addScaledVector(pk.side, 0.13); /* one eye beyond the edge: what sees there can be hit there */ const h = pl.head(v1), dist = eye.distanceTo(h); if (dist > 45) return 0;
    this.face(fwd); if (pk) fwd.set(-Math.sin(pk.yaw), 0, -Math.cos(pk.yaw)); v2.subVectors(h, eye); const dy = v2.y; v2.y = 0; const flat = v2.length(); v2.normalize(); const ang = Math.acos(Math.max(-1, Math.min(1, fwd.dot(v2)))) / D; if (pk && (ang > 20.6 || g.time < pk.from)) return 0; /* round the edge he sees only what his torch shows him */ const alertish = this.mode === 'alert' || this.mode === 'search';
    const cone = ang < 32 ? 1 : ang < 58 ? 0.5 : ang < (alertish ? 100 : 84) ? 0.16 : 0; if (!cone && dist > 1.1) return 0; if (Math.abs(Math.atan2(dy, flat)) > 58 * D && dist > 1.6) return 0;
    // three body points: what is actually uncovered
    let open = 0; const ph = g.level.physics; if (ph.clear('sight', eye, h)) open += 0.4; if (ph.clear('sight', eye, pl.chest(v3))) open += 0.4; if (ph.clear('sight', eye, v3.set(pl.pos.x, pl.pos.y + 0.25, pl.pos.z))) open += 0.2; if (!open) return 0;
    let L = g.playerLight; if (this.state.torchOn && ang < 20 && dist < 17) L = Math.max(L, 0.75 - dist * 0.02);
    const move = pl.still > 0.4 ? 0.72 : pl.speed > 2.6 ? 1.3 : 1, stance = pl.crouchT > 0.5 ? 0.74 : 1;
    const range = (2.6 + 27 * Math.pow(Math.min(1, L * 1.15), 1.5)) * move * stance * (this.d.sight ?? 1) * g.skill.sight * (alertish ? 1.35 : this.ready ? 1.22 : 1 + this.wary * 0.15);
    if (dist > range && dist > 1.0) return 0;
    this.seesPlayer = open >= 0.4 && ang < 84; const near = 1 - dist / range; return (0.3 + 2.7 * near * near) * (0.6 + 0.4 * stance * move) * cone * open * g.skill.react * (dist < 1.4 ? 3 : 1) * (this.ready ? 1.25 : 1);
  }
  /** A sound reached this man. `d` is the distance it travelled, `r` how far it carries. */
  hear(p: THREE.Vector3, d: number, r: number, kind: string, from?: Npc) {
    if (this.dead || this.d.passive || this.mode === 'held') return; if (kind === 'friendly') return; const k = 1 - d / (r * (this.d.hearing ?? 1)); if (k <= 0) return;
    if (this.mode === 'alert') { if (this.part && (kind === 'odd' || kind === 'clink' || kind === 'break')) this.g.stand.heard(this, p); if (kind === 'shot' || kind === 'step') { this.poi.copy(p); if (!this.seesPlayer) this.lastSeen.copy(p); } return; }
    if (kind === 'shot' && k > 0.15) { this.wary = 1; if (this.d.civilian) { if (!this.g.alarmed) this.why ??= `${short(this)} heard a shot${place(this.g, p)}`; return this.panic(p); } this.draw(kind); this.investigate(p, 'hear', true); return; }
    if (kind === 'shout' || kind === 'alarm') { this.wary = 1; if (kind === 'shout') this.tell(from); if (this.d.civilian) return this.panic(p); const at = from?.holds ? from.lastSeen : p; /* he passes it on from his post: where he looks, not where he stands */ this.lastSeen.copy(at); this.poi.copy(at); if (kind === 'shout') { const post = this.atPost; this.goAlert(false); this.holds = post && (this.mode as Mode) === 'alert'; } return; }
    if (this.mode === 'search') { this.poi.copy(p); this.goTo(p); this.modeT = Math.min(this.modeT, 6); return; }
    this.sus = Math.min(0.95, this.sus + 0.22 + k * 0.6); if (this.sus > 0.4) { this.draw(kind); this.investigate(p, 'hear', k > 0.6); } else { this.turnLook(p); }
  }
  private turnLook(p: THREE.Vector3) { this.lookGoal = Math.max(-1.25, Math.min(1.25, wrap(Math.atan2(-(p.x - this.pos.x), -(p.z - this.pos.z)) - this.yaw))); this.lookT = 1.6; }
  investigate(p: THREE.Vector3, kind: 'see' | 'hear' | 'odd', sure = false) {
    if (this.dead || this.mode === 'alert' || this.mode === 'flee' || this.mode === 'held' || this.d.passive) return; if (this.d.civilian) { this.turnLook(p); this.mode = 'notice'; this.modeT = 0; this.poi.copy(p); return; }
    const fresh = this.mode === 'routine'; this.poi.copy(p); this.noticeKind = kind; if (this.mode === 'search') { this.goTo(p); return; }
    if (this.mode === 'investigate') { if (this.t - this.modeT > 0.5) this.goTo(p); return; }
    this.mode = 'notice'; this.modeT = 0; this.react = sure ? 0.45 : 0.95; this.path = []; if (fresh) { this.g.say(this, 'guard_notice', 0.75); this.g.stats.noticed++; this.g.emit('notice', this); }
  }
  /** He stands at a radio, a door, a desk: a shout somewhere else does not fetch him away from it. */
  private get atPost() { const r = this.d.route, s = r[this.stop % r.length]; return !this.d.leaves && this.mode === 'routine' && this.calmPose && (r.length === 1 || (s.wait ?? 0) >= POST); }
  /** He has heard a shout and stays: weapon up, turned to where it came from. Ends when he sees the player, is hit, at the alarm, or after a while. */ holds = false;
  goAlert(saw: boolean) {
    if (this.dead || this.mode === 'alert' || this.d.passive || this.mode === 'held') return; if (saw && !this.why && !this.g.alarmed) this.why = sawYou(this.g, this); if (this.d.civilian) return this.panic(this.g.player.pos);
    this.hunt = null; this.holds = false; this.part = null; this.readied = true; this.mode = 'alert'; this.modeT = 0; this.sus = 1; this.wary = 1; this.path = []; this.react = (saw ? 0.62 : 0.85) * this.g.skill.trigger; this.shotT = this.react; this.burst = 0; this.stand();
    if (saw) { this.lastSeen.copy(this.g.player.pos); this.lastSeenT = this.g.time; this.g.spotted(this); }
    this.radioT = this.d.radio === false ? -1 : saw || (!this.g.alarmed && !this.g.skill.easy) ? this.g.skill.radio + rng.next() * 0.35 : -1; if (this.g.alarmed) this.radioT = -1;
  }
  panic(p: THREE.Vector3) { if (this.dead || this.mode === 'flee' || this.d.passive) return; this.mode = 'flee'; this.modeT = 0; this.stand(); this.poi.copy(p); this.path = []; this.g.emit('panic', this); this.g.say(this, 'guard_alert', 0.6); }
  private stand() { this.state.pose = 'stand'; }

  // ---- movement ------------------------------------------------------------------------------
  private sideOf(d: Door) { return Math.sign(d.d.axis === 'x' ? this.pos.z - d.d.pos[2] : this.pos.x - d.d.pos[0]); }
  goTo(p: THREE.Vector3): boolean { const nav = this.g.level.nav, shun = this.g.stand.shun(this), off = shun ? this.g.stand.leave(this, shun) : null; let r = off ? nav.path(this.pos, off) : nav.path(this.pos, p, shun); this.edge = !!off; if (!r && shun && !off) { r = nav.path(this.pos, p, shun, true); this.edge = !!r; } this.path = r ?? []; const o = this.path.length === 1 ? this.path[0] : null; this.pi = o && (Math.abs(o.y - this.pos.y) > 0.3 || Math.hypot(o.x - this.pos.x, o.z - this.pos.z) > 0.6) ? 0 : 1; /* one point: he is there already, unless he stands off the net (on a table): then it is his way back */ this.stuck = 0; this.repath = 0; return !!r; }
  /** Does the leaf open towards him? Then it stops at him. */
  private inSweep(d: Door) { const s = this.sideOf(d), lo = d.d.hinge === 'lo'; return !d.d.slide && (d.d.axis === 'x' ? (lo ? s : -s) : (lo ? -s : s)) !== d.d.swing; }
  /** Two who come to a door from both sides at once: the leaf stops at one of them and both would wait for it for ever. He takes a step back, up to 1.3 m from it, and stays there until it stands open and the other is through, but no longer than three seconds. */
  private room: Door | null = null; private roomT = 0;
  private makeRoom(d: Door, dt: number): boolean { if ((this.roomT += dt) > 3 || d.target < 1 || (d.angle > 0.95 && this.roomT > 1.6)) return false; const s = this.sideOf(d), far = Math.abs(d.d.axis === 'x' ? this.pos.z - d.d.pos[2] : this.pos.x - d.d.pos[0]); this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 10); if (far < 1.3) { v1.copy(this.pos); if (d.d.axis === 'x') v1.z += s * 0.7 * dt; else v1.x += s * 0.7 * dt; if (this.g.level.nav.nearest(v1, 0.4) >= 0) { this.pos.copy(v1); this.state.speed = -0.7; } } return true; }
  private crowd = 0; /** 0 a whole man .. 1 turned sideways against the wall: missions with narrow passages let people pass each other so */ slim = 0;
  private follow(dt: number, speed: number): boolean {
    if (this.pi >= this.path.length) { this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 9); return true; }
    const q = this.path[this.pi], dx = q.x - this.pos.x, dz = q.z - this.pos.z, L = Math.hypot(dx, dz);
    // two people who meet at the same waypoint would push each other round it for ever: after a moment, take it as passed
    if (L < 0.14 || (this.crowd > 0.8 && L < 0.65 && this.pi < this.path.length - 1)) { this.crowd = 0; this.pi++; return this.pi >= this.path.length; }
    if (this.room) { if (this.makeRoom(this.room, dt)) return false; this.room = null; }
    // doors in the way
    const door = this.g.doorBetween(this.pos, dx / L, dz / L);
    if (door && door.angle < 0.75) { if (door.target < 1) { this.doorWait += dt; if (this.doorWait > 0.28) { this.g.openDoor(door, true, this); this.doorWait = 0; } } else if (this.inSweep(door) && (this.doorWait += dt) > 0.9) { this.room = door; this.roomT = 0; this.doorWait = 0; } this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 10); this.turnTo(Math.atan2(-dx, -dz), dt, 5); if (door.d.shut !== false && this.shut !== door) { this.shut = door; this.shutSide = this.sideOf(door); } return false; }
    const goal = Math.atan2(-dx, -dz), off = Math.abs(wrap(goal - this.yaw)); this.turnTo(goal, dt, speed > 2.5 ? 7.5 : 4.6);
    const want = speed * Math.max(0, 1 - off / 1.5) * (L < 0.5 && this.pi === this.path.length - 1 ? 0.55 + L * 0.9 : 1); this.state.speed += (want - this.state.speed) * Math.min(1, dt * 6);
    const s = Math.min(L, this.state.speed * dt); this.pos.x += dx / L * s; this.pos.z += dz / L * s;
    // people do not walk through each other
    this.crowd = Math.max(0, this.crowd - dt * 0.5);
    for (const o of this.g.npcs) { if (o === this || o.dead) continue; const ex = this.pos.x - o.pos.x, ez = this.pos.z - o.pos.z, e = Math.hypot(ex, ez); const R = 0.62 - 0.46 * Math.max(this.slim, o.slim); if (e < R && e > 0.01 && Math.abs(o.pos.y - this.pos.y) < 1) { this.crowd += dt * 1.5; const k = (R - e) * Math.min(1, dt * 6); v1.set(this.pos.x + ex / e * k - ez / e * k * 0.6, this.pos.y, this.pos.z + ez / e * k + ex / e * k * 0.6); if (this.g.level.nav.nearest(v1, 0.4) >= 0) { this.pos.x = v1.x; this.pos.z = v1.z; } } }
    let f = this.g.level.physics.floor(this.pos, 0.5, 2.6); if (f && f.y > this.pos.y + 0.3 && f.y > q.y + 0.3) f = this.g.level.physics.floor(this.pos, 0.1, 2.6); /* a desk he brushes past on the way from his chair is no step: his way stays below it */ if (f && f.y > Math.min(this.pos.y, q.y) - 0.8) this.pos.y += (f.y - this.pos.y) * Math.min(1, dt * 16);
    if (this.shut && this.shut.target > 0 && Math.hypot(this.shut.d.pos[0] - this.pos.x, this.shut.d.pos[2] - this.pos.z) > 1.05 && (this.sideOf(this.shut) !== this.shutSide || this.shut !== this.g.doorBetween(this.pos, dx / L, dz / L)) && this.mode !== 'alert') { if (this.mode === 'routine') this.g.closeDoor(this.shut, this); this.shut = null; }
    this.stuck = s < speed * dt * 0.2 ? this.stuck + dt : 0; if (this.stuck > 1.2) { const last = this.path[this.path.length - 1]; this.stuck = 0; this.goTo(last); } return false;
  }
  private turnTo(a: number, dt: number, rate: number) { const d = wrap(a - this.yaw), s = Math.max(-rate * dt, Math.min(rate * dt, d * Math.min(1, dt * 9))); this.yaw = wrap(this.yaw + s); this.state.turnRate = s / dt; return Math.abs(d); }
  private facePoint(p: THREE.Vector3, dt: number, rate = 5) { return this.turnTo(Math.atan2(-(p.x - this.pos.x), -(p.z - this.pos.z)), dt, rate); }

  // ---- brain ---------------------------------------------------------------------------------
  step(dt: number) {
    this.t += dt; this.prev.copy(this.pos); this.prevYaw = this.yaw; const g = this.g, st = this.state; st.turnRate = 0;
    if (this.dead || this.frozen) { return; }
    if (this.mode === 'held') { st.speed = 0; return; }
    this.think -= dt; let rate = this.aware;
    if (this.think <= 0) { this.think = 0.066; rate = this.aware = this.sight(); this.lookAround(); }
    if (rate > 0) { this.sus = Math.min(1, this.sus + rate * dt); if (this.seesPlayer) { this.poi.copy(g.player.pos); } } else this.sus = Math.max(0, this.sus - dt * (this.mode === 'routine' ? 0.22 : 0.06));
    this.modeT += dt;
    if (this.mode !== 'alert' && this.mode !== 'flee') {
      if (this.sus >= 1) this.goAlert(true);
      else if (this.sus > 0.36 && rate > 0 && this.mode === 'routine') this.investigate(g.player.pos.clone(), 'see');
    }
    switch (this.mode) { case 'routine': this.routine(dt); break; case 'notice': this.notice(dt); break; case 'investigate': this.investigating(dt); break; case 'alert': this.fight(dt); break; case 'search': this.searching(dt); break; case 'flee': this.flee(dt); break; }
    // head
    if (this.lookT > 0) this.lookT -= dt; else if (this.mode === 'routine' || (this.mode === 'investigate' && this.path.length)) this.lookGoal = 0; /* on the way to a noise or a wheel too: else he walks the whole way with his head turned to where he first looked */
    this.lookYaw += (this.lookGoal - this.lookYaw) * Math.min(1, dt * (this.mode === 'routine' ? 3.4 : 6)); st.lookYaw = this.lookYaw;
    const seeing = this.seesPlayer || this.mode === 'alert'; st.lookPitch += ((seeing ? this.pitchTo(this.mode === 'alert' ? this.lastSeen : this.poi) : 0) - st.lookPitch) * Math.min(1, dt * 5);
    const al = this.mode === 'alert' ? (this.lost && this.modeT > 1 ? 0.72 : 1) : this.mode === 'search' ? 0.72 : this.mode === 'investigate' ? 0.5 : this.mode === 'notice' ? 0.28 : this.edge && this.arrived || this.passing ? 0.72 : this.aimAtStage ? 1 : this.ready && st.pose === 'stand' ? 0.4 : this.wary > 0.5 ? 0.12 : 0; if (this.aimAtStage && this.mode === 'routine') { st.aimPitch = this.pitchTo(v1.copy(this.aimAtStage).setY(this.aimAtStage.y - 1.1)); if (st.speed < 0.3) this.facePoint(this.aimAtStage, dt, 4); } st.alert += (al - st.alert) * Math.min(1, dt * (al > st.alert ? 7 : 2)); st.searching = this.mode === 'search' || this.mode === 'investigate';
    st.torchYaw = this.peek ? wrap(this.peek.yaw - this.yaw) : undefined; if (this.peek) st.lookYaw = Math.max(-1.1, Math.min(1.1, st.torchYaw!));
    if (this.torchBroken) st.torchOn = false; else if (this.lamp !== null) st.torchOn = this.lamp; else if (this.d.torch) st.torchOn = this.mode !== 'routine' || g.level.brightness(v1.copy(this.pos).setY(this.pos.y + 1.4)) < 0.5;
    if (this.model.footstep) { this.model.footstep = false; /* one sound for one footfall, whatever the picture rate */ if (st.speed > 0.2) g.npcStep(this, FALL); }
  }
  /** An actor in his part raises the pistol at this point (model.actor, model.stageGun). It is no alarm and nobody is hurt by it. */ aimAtStage: THREE.Vector3 | null = null;
  private pitchTo(p: THREE.Vector3) { return Math.atan2(p.y + 1.1 - (this.pos.y + 1.55), Math.max(0.5, Math.hypot(p.x - this.pos.x, p.z - this.pos.z))); }
  /** His chest is behind the bed's frame or the bunk above: does his face or a hand show? */
  private limb(o: Npc) { const m = o.model, on = () => this.g.level.physics.clear('sight', eye, v1); m.headPos(v1).y += 0.12; if (on()) return true; m.handPos(v1); if (on()) return true; m.handPosL(v1); return on(); }
  /** Bodies, dead lamps and doors left open. */
  private lookAround() {
    if (this.mode === 'alert' || this.mode === 'flee' || this.d.passive) return; const g = this.g; this.head(eye); this.face(fwd);
    for (const o of g.npcs) {
      if (!o.dead || o.hidden && !o.inBed || this.seenBodies.has(o.id)) continue; o.model.chestPos(v1); const d = v1.distanceTo(eye); const L = Math.max(g.level.brightness(v2.copy(v1).setY(v1.y + 0.4)), this.state.torchOn ? 0.55 : 0); if (o.inBed ? d > 2.3 || L < 0.45 : d > 3 + 15 * L) continue;
      v2.subVectors(v1, eye).setY(0).normalize(); if (fwd.dot(v2) < (d < 3 ? 0.1 : 0.42)) continue; v1.y += 0.25; if (!g.level.physics.clear('sight', eye, v1) && !(o.inBed && this.limb(o))) continue;
      this.seenBodies.add(o.id); if (o.d.tag === 'ignore') continue; o.bodyFound = true; g.bodySeen(this, o); if (this.d.civilian) { this.panic(o.pos); return; } this.lastSeen.copy(o.pos); this.wary = 1; this.goAlert(false); this.radioT = g.alarmed ? -1 : g.skill.radio * (o.taken ? 1 : 1.45); /* his weapon is gone: that cannot wait */ return;
    }
    // a shadow that should not be there
    if (!this.seesPlayer && !g.player.dead) for (const q of g.shadowSpots) { const d = q.distanceTo(eye); if (d > 12) continue; v2.subVectors(q, eye).setY(0).normalize(); if (fwd.dot(v2) < 0.62 || !g.level.physics.clear('sight', eye, q)) continue; this.sus = Math.min(0.9, this.sus + (g.player.still > 0.4 ? 0.02 : 0.075) * (1 - d / 14) * g.skill.react); if (this.sus > 0.42 && this.mode === 'routine') { this.draw('shadow'); this.investigate(q.clone(), 'odd'); this.lead = g.player.pos.clone(); } break; }
    // prints in the snow lead somewhere
    if (this.mode !== 'search' && g.prints.length > 3) for (let i = g.prints.length - 1; i >= 0; i--) { const q = g.prints[i]; if (g.time - q.t < 4 || this.followed >= q.t || q.p.distanceTo(this.pos) > 4.5 + (this.state.torchOn ? 3 : 0)) continue; v2.subVectors(q.p, eye).setY(0).normalize(); if (fwd.dot(v2) < 0.5 || !g.level.physics.clear('sight', eye, v3.copy(q.p).setY(q.p.y + 0.1))) continue; this.followed = q.t; const nx = g.prints[Math.min(g.prints.length - 1, i + 14)]; this.wary = Math.max(this.wary, 0.6); this.draw('tracks'); this.investigate(nx.p.clone(), 'odd', true); break; }
    for (const q of g.odd) { if (q.seen.has(this.id) || q.pos.distanceTo(this.pos) > q.r) continue; v2.subVectors(q.pos, eye).setY(0).normalize(); if (fwd.dot(v2) < 0.3 || !g.level.physics.clear('sight', eye, q.pos, q.ignore)) continue; q.seen.add(this.id); this.wary = Math.max(this.wary, 0.6); if (this.mode === 'routine') { this.draw('trace'); this.investigate(q.pos.clone(), 'odd'); } }
  }
  private routine(dt: number) {
    const stand = this.g.stand;
    if (this.edge) { // the edge of a careful place: he looks in, weapon up; then he hurries through
      if (!this.follow(dt, (this.d.speed ?? 1.25) * 1.12)) return; const q = stand.look(this); this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 8); if (q) { this.facePoint(q, dt, 4); this.wary = 1; } if ((this.edgeT += dt) < this.gaze) return;
      this.edgeT = 0; this.edge = false; this.path = []; if (!this.backed && stand.mayPass(this, this.g.where(this.d.route[this.stop % this.d.route.length].p, spot).clone())) this.passing = true; return;
    }
    if (this.passing) { this.wary = 1; if (this.calmPose || (this.pi < this.path.length && stand.passed(this))) { this.passing = false; this.passT = this.g.time; } }
    const r = this.d.route, s = r[this.stop % r.length], at = this.g.where(s.p, spot), d = Math.hypot(at.x - this.pos.x, at.z - this.pos.z);
    if (d > (s.near ?? 0.4) || Math.abs(at.y - this.pos.y) > 1) { if (!this.path.length || this.pi >= this.path.length) { if ((this.repath -= dt) > 0) { if (this.repath > 1) this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 8); return; } if (!this.goTo(at.clone())) { this.repath = 1; if (++this.noWay > 5 && this.d.loop !== false && !s.on) this.stay(); return; } this.noWay = 0; if (this.edge) { this.backed = stand.off(this); if (!this.backed && !stand.mayPass(this, at.clone())) return this.stay(); this.edgeT = 0; this.gaze = this.backed ? 2 : rng.range(4, 8); return; } } this.stand(); this.follow(dt, this.passing ? 2.6 : (this.d.speed ?? 1.25) * (s.run ? 2 : 1) * (this.wary > 0.5 ? 1.12 : 1)); this.calmPose = false; return; }
    if (this.path.length) this.path = []; this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 8);
    const yaw = s.yaw !== undefined ? s.yaw * D : typeof s.p === 'string' && (s.wait ?? 0) > 0 ? this.g.level.b.marks[s.p]?.yaw : undefined; const facing = yaw === undefined ? 0 : this.turnTo(yaw, dt, 3.2);
    if (!this.calmPose && facing < 0.2) { this.calmPose = true; this.state.pose = this.overridePose ?? s.pose ?? 'stand'; this.wait = (s.wait ?? 0) * (0.9 + rng.next() * 0.2); s.on?.(); if (!s.near && d > 0.02 && s.pose && s.pose !== 'stand') { this.pos.x = at.x; this.pos.z = at.z; } }
    if (s.near && this.calmPose && d > 0.005) { const k = Math.min(1, dt * 6); this.pos.x += (at.x - this.pos.x) * k; this.pos.z += (at.z - this.pos.z) * k; } // slides into the chair
    if (this.calmPose) { this.wait -= dt; if ((s.pose ?? 'stand') === 'stand' && this.lookT <= -1.5 && rng.chance(dt * (this.ready ? 0.8 : 0.35))) { this.lookGoal = rng.range(-0.9, 0.9); this.lookT = rng.range(1, 2.4); } this.lookT = Math.max(this.lookT, -5) - (this.lookT <= 0 ? dt : 0);
      if ((this.wait <= 0 || s.until?.()) && (r.length > 1) && (this.d.loop !== false || this.stop < r.length - 1)) { this.stop = (this.stop + 1) % r.length; this.calmPose = false; this.stand(); } }
  }
  /** Seconds without any way to his next stop: the water has risen, a door is locked. */ private noWay = 0;
  /** His way is barred, by a careful place he will not go through now or because there is none any more: his round is cut to the stops he can reach. If there is none, he walks to and fro where he is. */
  private stay() {
    const r = this.d.route, nav = this.g.level.nav, shun = this.g.stand.shun(this); this.edge = false; this.path = []; for (let k = 1; k < r.length; k++) { const i = (this.stop + k) % r.length, at = this.g.where(r[i].p, spot); if ((this.d.loop !== false || i > this.stop) && Math.hypot(at.x - this.pos.x, at.z - this.pos.z) > 0.4 && nav.path(this.pos, at, shun)) { this.stop = i; this.goTo(at.clone()); return; } }
    const p = this.g.stand.aside(this); if (p) { this.goTo(p); this.edge = false; } this.repath = rng.range(9, 14); this.lookGoal = rng.range(-0.9, 0.9); this.lookT = 3;
  }
  private notice(dt: number) {
    this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 9); if (this.modeT > 0.12) this.turnLook(this.poi); if (this.modeT > 0.3) { this.stand(); this.facePoint(this.poi, dt, 3.6); }
    if (this.modeT > this.react) { if (this.d.civilian) { if (this.modeT > 3) this.resume(); return; }
      if (this.noticeKind === 'see' && this.sus < 0.5 && rng.chance(0.25)) { if (this.modeT > 2.4) this.resume(); return; }
      this.mode = 'investigate'; this.modeT = 0; this.searches = 0; this.goTo(this.poi); if (rng.chance(0.6)) this.g.say(this, 'guard_investigate', 0.7); }
  }
  private investigating(dt: number) {
    const g = this.g;
    if (this.pi < this.path.length) { if (this.follow(dt, 1.55)) this.modeT = 0; if (this.modeT > 25) this.resume(); return; }
    this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 9); this.scan(dt);
    const sw = g.switches.find((q) => q.off && q.pos.distanceTo(this.poi) < 14); if (sw && this.modeT > 1.1) { const near = Math.hypot(sw.pos.x - this.pos.x, sw.pos.z - this.pos.z) < 0.9; if (near) { sw.off = false; g.level.setLight(sw.group, true); g.sound('light_switch', sw.pos, 0.8); g.odd = g.odd.filter((o) => o.ignore !== sw); } else if (this.goTo(sw.pos)) { this.modeT = 0; return; } }
    if (this.lead && this.modeT > 0.9) { const l = this.lead; this.lead = null; if (this.goTo(l)) { this.poi.copy(l); this.modeT = 0; return; } }
    if (this.modeT > 3.4 + this.wary * 1.6) { if (this.searches < (this.noticeKind === 'see' || this.wary > 0.5 ? 2 : 1)) { this.searches++; const p = this.g.level.nav.near(this.poi, 5, () => rng.next()); if (p && this.goTo(p)) { this.modeT = 0; return; } } this.g.say(this, 'guard_lost', 0.6); this.resume(); }
  }
  private scan(dt: number) { this.spin -= dt; if (this.spin <= 0) { this.spin = rng.range(0.9, 1.7); this.lookGoal = rng.range(-1.1, 1.1); this.lookT = 3; if (rng.chance(0.55)) this.scanYaw = this.yaw + rng.range(-1.7, 1.7); } this.turnTo(this.scanYaw, dt, 2.4); }
  private scanYaw = 0;
  /** his way leads over ground where men have been shot (stand.ts): it ends at the edge, and there he looks in */ edge = false; private edgeT = 0; /** so long he looks in */ private gaze = 7; /** he stood on it and has only backed out: now he looks for another way */ private backed = false; /** he hurries through it, weapon up */ passing = false; /** when he last did */ passT = -99;
  /** On or off, while he holds a dark place; null: as he does otherwise. */ lamp: boolean | null = null; private torchBroken = false;
  /** He leans round the edge with the torch in his hand (stand.ts): the way out from his place, how far he leans, where the light points, and when his eyes have got used to it. */ peek: { side: THREE.Vector3; yaw: number; from: number } | null = null;
  /** A bullet has put it out. */ torchOut() { this.torchBroken = true; this.state.torchOn = false; }
  get hasTorch() { return !this.torchBroken; }
  /** corners of the way still before him */ get way(): THREE.Vector3[] { return this.path.slice(this.pi); }
  /** What he does while they hold a place he will not walk into. */ part: Part | null = null;
  /** the mission tells him where to go when he is on his guard: the others do not reckon with him (stand.ts) */ ordered = false;
  /** He has been told of this dead man. */ knowsOf(d: Npc) { this.seenBodies.add(d.id); }
  get arrived() { return this.pi >= this.path.length; }
  /** They have waited long enough: he looks for him somewhere else. */
  giveUp() { if (this.dead) return; this.mode = 'search'; this.modeT = 0; this.searches = this.g.alarmed ? 6 : 2; this.poi.copy(this.pos); this.path = []; this.repath = 1; }
  /** One burst through the opening, at nobody. */
  panicFire(at: THREE.Vector3) { const w = this.fire; let n = w.burst[1]; const one = () => { if (this.dead || this.mode !== 'alert' || this.seesPlayer) return; this.model.fire(); this.fired++; this.model.muzzle(v1); this.g.enemyShot(this, v1); v3.copy(at).setY(at.y + 1.2).sub(v1).normalize(); v3.x += rng.range(-0.06, 0.06); v3.y += rng.range(-0.03, 0.06); v3.z += rng.range(-0.06, 0.06); this.g.missShot(v1.clone(), v3.clone().normalize()); if (--n > 0) this.g.after(60 / w.rpm, one); }; one(); }
  resume() { if (this.dead) return; this.passing = false; this.hunt = null; this.holds = false; this.part = null; this.why = this.drawn = null; this.told = false; this.mode = 'routine'; this.modeT = 0; this.sus = Math.min(this.sus, 0.2); this.path = []; this.lookGoal = 0; this.calmPose = false; this.stand(); this.wary = Math.max(this.wary, 0.5); }

  /** when he was last shot at, hit or not (game.ts) */ shotAt = -99; private get lost() { return this.g.time - this.lastSeenT > LOST; }
  private fight(dt: number) {
    const g = this.g, pl = g.player; const sees = this.seesPlayer && !pl.dead;
    /* he hunts, had lost him, and there he is again: the weapon comes up, he calls out, and one has a moment to act on it. Whoever has just shot at him gets no such moment */ if (sees && this.modeT > 1 && this.lost && g.time - this.shotAt > 1) { this.shotT = Math.max(this.shotT, g.again(this, AGAIN * g.skill.trigger)); }
    if (sees) { this.lastSeen.copy(pl.pos); this.lastSeenT = g.time; this.holds = false; }
    if (this.modeT > 0.16 && this.modeT - dt <= 0.16) { g.say(this, 'guard_alert', 1); g.noise(this.pos, 15, 'shout', this); }
    if (this.radioT > 0 && !g.alarmed) { this.radioT -= dt; if (this.radioT < g.skill.radio * 0.72 && this.radioT + dt >= g.skill.radio * 0.72) g.sound('radio_squelch', this.pos, 0.9); if (this.radioT <= 0) { g.stand.radioed(this); g.alarm(because(this, 'got to his radio'), this.lastSeen); } }
    if (pl.dead) { this.state.speed *= 0.9; return; }
    this.lookGoal = 0; const age = g.time - this.lastSeenT; if (this.blind && !sees && age > 8) this.blind = 0; const may = () => this.blind < BLIND || !!this.mark();
    if (sees && may()) {
      this.path = []; this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 8); const off = this.peek ? 0 : this.facePoint(pl.pos, dt, 7.5); /* leaning round the edge he stays as he stands, and only the hands go out */ this.state.aimPitch = this.pitchTo(this.at === 'head' ? pl.head(v3).setY(v3.y - 1.1) : pl.pos); this.shotT -= dt;
      if (this.shotT <= 0 && off < 0.16 && !g.ending && may()) this.shoot();
    } else if (this.part) { // the others and he hold the edge of ground on which men have fallen (stand.ts)
      this.shotT = Math.max(this.shotT, 0.3); this.state.aimPitch *= 0.95; if (this.pi < this.path.length) this.follow(dt, this.part.role === 'look' ? 2 : 3.3); else { this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 9); this.facePoint(this.part.face, dt, 5); }
    } else if (this.holds) {
      this.shotT = Math.max(this.shotT, 0.3); this.state.aimPitch *= 0.95; this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 8); this.facePoint(this.lastSeen, dt, 5); if (this.modeT > STAY) { g.say(this, 'guard_lost', 0.7); this.resume(); this.wary = 1; }
    } else {
      this.shotT = Math.max(this.shotT, 0.3); this.state.aimPitch *= 0.95;
      if (age > 0.7 || this.modeT < 3) { if ((!this.path.length || (this.repath -= dt) <= 0) && this.modeT > 0.6) { this.goTo(this.lastSeen); this.repath = 1.5; } this.follow(dt, 3.3); }
      /* he sees him and has no shot at him: he has gone as near as he can, holds the place and calls the others */ if (sees && this.pi >= this.path.length) { this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 8); this.facePoint(pl.pos, dt, 7.5); if (g.time > this.called) { this.called = g.time + 7; g.say(this, 'guard_alert', 1); g.noise(this.pos, 15, 'shout', this); } }
      if (this.modeT > 4 && age > 5 && this.pi >= this.path.length) { this.mode = 'search'; this.modeT = 0; this.searches = 0; this.poi.copy(this.lastSeen); this.path = []; }
    }
  }
  /** What he knows, for the note at the alarm and for the end: a sentence, "Sorley found the body of Dunne in the mess". A mission may write it, before goAlert(false). See cause.ts. */ why: string | null = null; /** he has it from another man's shout */ told = false; /** what had made him look before that */ drawn: string | null = null;
  private draw(k: string) { if (this.mode === 'routine') this.drawn = k; }
  private tell(from?: Npc) { if (this.why || this.g.alarmed || this.mode === 'alert' || this.mode === 'flee') return; this.why = from?.why ?? null; this.told = !!this.why; }
  private followed = -1; /** a second place he goes to when the first one shows him nothing */ lead: THREE.Vector3 | null = null;
  /** What he has a line to with his gun, and where the bullet starts. His eyes stand higher than his barrel and his chest, so he may see a head over an edge that covers the rest. */ private at: 'chest' | 'head' | null = 'chest'; private from = new THREE.Vector3(); /** bursts at a place where nothing of him was free. Only a shot with a free line clears it, or that he has not seen him for eight seconds: with a free line he may always shoot, so whoever runs past behind cover draws two bursts and no more */ private blind = 0; private called = 0;
  private mark() {
    const ph = this.g.level.physics, pl = this.g.player, o = this.from; this.model.muzzle(o); /* a barrel pushed through a wall or a pane: the bullet starts on his side of it. Chest and head both, for an open door may stand right against his chest */ this.model.chestPos(v3); if (!ph.clear('bullet', v3, o, this.id) && !ph.clear('bullet', this.head(v3), o, this.id)) o.copy(v3); if (this.peek) { this.head(o).addScaledVector(this.peek.side, 0.17).y -= 0.2; /* round the edge, beside the eye he looks with */ }
    return (this.at = ph.clear('bullet', o, pl.chest(v3), this.id) ? 'chest' : ph.clear('bullet', o, pl.head(v3), this.id) ? 'head' : null);
  }
  private shoot() {
    const g = this.g, pl = g.player, at = this.mark(); this.model.fire(); this.burst++; this.fired++; this.model.muzzle(v1); const d = v1.distanceTo(pl.pos); g.enemyShot(this, v1); v1.copy(this.from); if (at) this.blind = 0;
    const w = this.fire; if (this.burst >= w.burst[0] + (rng.next() * (w.burst[1] - w.burst[0] + 1) | 0)) { this.burst = 0; this.shotT = rng.range(w.pause[0], w.pause[1]); if (!at) this.blind++; } else this.shotT = 60 / w.rpm;
    const L = Math.max(0.25, g.playerLight), aimed = Math.min(0.85, (0.62 - d * 0.018) * (0.55 + L * 0.6) * (pl.speed > 3 ? 0.55 : pl.speed > 1 ? 0.8 : 1) * (pl.crouchT > 0.5 ? 0.8 : 1) * g.skill.aim * (this.burst > 1 ? 0.75 : 1));
    /* at arm's length nobody misses a man who stands still, on no level and hardly in the dark: all of it under 1.5 m, nothing from 2.5 m on */ const r = Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z), close = Math.abs(pl.pos.y - this.pos.y) < 2.2 ? Math.max(0, Math.min(1, 2.5 - r)) : 0, hit = aimed + Math.max(0, 0.85 * Math.min(1, 0.75 + 0.25 * L) * (pl.speed > 3 ? 0.55 : pl.speed > 1 ? 0.8 : 1) - aimed) * close;
    if (at === 'head') { // a head over an edge: harder to hit, and what misses strikes the edge
      if (rng.chance(Math.max(0.04, hit) * HEAD)) { g.hurtPlayer(this); return; } const lo = pl.chest(v2), hi = pl.head(new THREE.Vector3()), c = new THREE.Vector3(); for (let i = 0; i < 6; i++) { c.lerpVectors(lo, hi, 0.5); if (g.level.physics.clear('bullet', v1, c, this.id)) hi.copy(c); else lo.copy(c); }
      v3.subVectors(lo, v1).normalize(); v3.x += rng.range(-0.012, 0.012); v3.y -= rng.range(0, 0.012); v3.z += rng.range(-0.012, 0.012); g.missShot(v1, v3.normalize()); return; }
    pl.chest(v2); if (rng.chance(Math.max(0.04, hit)) && at) g.hurtPlayer(this); else { v3.subVectors(v2, v1).normalize(); v3.x += rng.range(-0.05, 0.05); v3.y += rng.range(-0.03, 0.05); v3.z += rng.range(-0.05, 0.05); g.missShot(v1, v3.normalize()); }
  }
  /** With another man, outward from where the shot fell. */
  search(h: Hunt) { if (this.dead || this.d.passive || this.mode === 'alert' || this.mode === 'held' || this.mode === 'flee') return; this.hunt = h; this.readied = true; this.mode = 'search'; this.modeT = 0; this.poi.copy(h.at); this.rest = 0; this.stand(); if (!this.goTo(h.at)) this.path = []; }
  private sweep(h: Hunt, dt: number) {
    const g = this.g, m = h.mate; if (g.time >= h.until) { if (h.first) g.say(this, 'guard_lost', 0.7); this.hunt = null; this.resume(); this.wary = 1; return; }
    // the other one does not answer any more: he goes to where he saw him last
    if (m?.dead && !h.gone) { h.gone = true; h.first = true; this.goTo(m.pos.clone()); }
    if (!h.first && m && !h.gone) {
      const d = this.pos.distanceTo(m.pos), far = this.path.length > this.pi; if (d > 4 && (this.repath -= dt) <= 0) { this.goTo(m.pos.clone()); this.repath = 1; } if (far && d > 2.6) { this.follow(dt, d > 9 ? 2.6 : 2); return; }
      this.path = []; this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 9); this.scan(dt); return;
    }
    if (this.pi < this.path.length) { this.follow(dt, this.modeT < 12 ? 2.4 : 1.7); this.rest = 0; return; }
    this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 9); this.scan(dt); this.rest += dt; if (this.rest < 2.6 || m && !m.dead && m.mode === 'search' && m.pos.distanceTo(this.pos) > 7 && this.rest < 7) return;
    // of six places the one farthest from where it fell and from the other pairs
    this.rest = 0; const r = 6 + 24 * Math.max(0, 1 - (h.until - g.time) / h.len), others = g.npcs.filter((n) => n !== this && n !== m && n.alive && n.hunt?.first); let best: THREE.Vector3 | null = null, most = -1;
    for (let i = 0; i < 6; i++) { const p = g.level.nav.near(i % 2 ? h.at : this.pos, r, () => rng.next()); if (!p) continue; const d = p.distanceTo(h.at); if (d > r + 2) continue; const q = d + others.reduce((x, n) => Math.min(x, n.pos.distanceTo(p)), 12) * 0.7; if (q > most) { most = q; best = p; } } if (best) this.goTo(best);
  }
  private searching(dt: number) {
    if (this.hunt) { this.sweep(this.hunt, dt); return; }
    if (this.pi < this.path.length) { this.follow(dt, this.modeT < 12 ? 2.4 : 1.6); if (this.modeT > 90) this.resume(); return; }
    this.state.speed += (0 - this.state.speed) * Math.min(1, dt * 9); this.scan(dt); this.repath -= dt; if (this.repath <= 0) { this.repath = rng.range(1.6, 3.2); this.searches++; if (this.searches > (this.g.alarmed ? 14 : 6)) { this.g.say(this, 'guard_lost', 0.7); this.resume(); this.wary = 1; return; } const p = this.g.level.nav.near(this.poi, 5 + this.searches * 1.6, () => rng.next()); if (p) this.goTo(p); }
  }
  private flee(dt: number) {
    if (!this.fleeing) { this.fleeing = true; const m = Object.entries(this.g.level.b.marks).filter(([k]) => k.startsWith('flee')).map(([, v]) => new THREE.Vector3(...v.pos)).sort((a, b) => b.distanceTo(this.poi) - b.distanceTo(this.pos) * 0.6 - (a.distanceTo(this.poi) - a.distanceTo(this.pos) * 0.6)); if (!m.length || !this.goTo(m[0])) this.path = []; }
    if (this.follow(dt, 3.4)) { this.state.pose = 'cower'; if (this.modeT > 2.5) this.g.emit('fled', this); }
  }

  // ---- harm ----------------------------------------------------------------------------------
  /** `harm`: hit points; left out, the pistol's. `force`: a cartridge against the pistol's. */
  hit(part: 'head' | 'torso' | 'limb', dir: THREE.Vector3, harm?: number, force = 1, /** seconds until he can shoot again */ stun = 0): boolean {
    if (this.dead) return false; const a = wrap(Math.atan2(-dir.x, -dir.z) - this.yaw); this.hp -= harm !== undefined ? harm : force * (part === 'head' ? 9 : part === 'torso' ? (this.mode === 'routine' || this.mode === 'notice' ? 1.6 : 1.1) * (this.d.plate && force > 1.3 ? 0.25 : 1) : 0.6);
    if (this.hp <= 0) { this.die(part === 'head' ? 'head' : 'chest', a); return true; }
    this.model.flinch(a); this.state.hurt = 1; this.g.say(this, 'guard_pain', 1); this.shotT = Math.max(this.shotT, 0.7); if (!this.why && !this.g.alarmed) this.why = `You wounded ${short(this)}${place(this.g, this.pos)}`; this.g.noise(this.pos, 8, 'shout', this); if (this.d.civilian) this.panic(this.g.player.pos); else { this.goAlert(false); this.holds = false; this.lastSeen.copy(this.g.player.pos); this.lastSeenT = this.g.time; this.radioT = Math.max(this.radioT, this.g.skill.radio * 1.25); this.shotT = Math.max(this.shotT, stun); } return false;
  }
  die(kind: 'head' | 'chest' | 'choke' | 'fall', dir = 0) {
    if (this.dead) return; this.mode = 'dead'; this.radioT = -1; this.state.speed = 0; this.state.torchOn = false; this.deathBy = kind; this.model.die(kind, dir); this.d.onDeath?.(kind); this.g.npcDied(this, kind);
  }
  /** Interpolated draw. */
  sync(a: number) { const m = this.model.group; m.position.lerpVectors(this.prev, this.pos, a); m.rotation.y = this.prevYaw + wrap(this.yaw - this.prevYaw) * a; }
}
