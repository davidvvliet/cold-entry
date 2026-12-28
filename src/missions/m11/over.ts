/** Once, when the crate stands on the mat: the bay does not answer, the middle door does not move, and somebody comes the only way that is left, over the bay. One hears him over one's head from front to back, his lamp falls through the grilles one after the other, he climbs down the rungs at the rear door, looks round, chains the crate again and climbs back. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { MeshBuilder } from '../../core/mesh';
import { psMaterial } from '../../core/psmaterial';
import { toDynamic } from '../../core/toMesh';
import type { Npc, Stop } from '../../actors/npc';
import type { Air } from './air';
import type { Crew } from './crew';
import type { End } from './end';
import type { Load } from './load';
import type { Man } from './men';
import { LOUVRES, MD, RD, SPINE, STATION, TIRED } from './plan';

export type Who = 'jansa' | 'ekdal';
export interface Overhead { who: Who; at: 'ring' | 'crawl' | 'down' | 'look' | 'up' | 'back' | 'gone'; /** seconds in this part */ t: number; /** what he has said and done down here */ said: number; tied: boolean; /** his ladder still hangs there */ left?: boolean; /** he is on his way to an open grille */ loose?: boolean }
const RUNGS = 32.42, FROM = SPINE.x0 + 0.4, TO = LOUVRES[3][1], AFT = -90, FORE = 90, NAME = { jansa: 'Jansa', ekdal: 'Ekdal' };
/** Down here: first with his face to the bulkhead, as he came off the rungs, then he turns round; the chain; the handset; back to the rungs. */
export const LOOK: Stop[] = [{ p: [32.3, 0, 0], wait: 2.2, yaw: AFT }, { p: [32.3, 0, 0], wait: 3, yaw: FORE }, /* at the corner of the crate, a boot's length from the grille by the wheel: whoever sits under it sees his boots and his lamp */ { p: [31.62, 0, 0.93], wait: 4.2, yaw: FORE, pose: 'operate' }, { p: [31.75, 0, -0.5], wait: 4, yaw: FORE, pose: 'radio' }, { p: [32.3, 0, 0], wait: 9999, yaw: AFT }];
/** The grille by the wheel stands open: he cannot get to the corner past the hole, so he goes to its edge first and lays it back. */
export const LOOSE: Stop[] = LOOK.map((s, i) => (i === 2 ? { p: [32.2, 0, 0.85] as [number, number, number], wait: 2.4, yaw: 140, pose: 'operate' as const } : s));
/** From the first knee on the plate to the last grille, seconds; and how much longer he looks about than on Normal. */ const CRAWL = (g: Game) => (g.skill.easy ? 21 : g.skill.expert ? 11 : 16), SLOW = (g: Game) => (g.skill.easy ? 1 : g.skill.expert ? 1.7 : 1.35);
type Inner = { path: THREE.Vector3[]; calmPose: boolean };
/** The wire ladder he lets down out of the last grille and pulls up behind him: under the two irons over the door there is nothing to climb on. */ const LADDER = 32.82, STEP = 0.3, LOW = 0.36, TOP = 3.36;
const A = new THREE.Vector3(), B = new THREE.Vector3(), F = new THREE.Vector3();
export class Over {
  private due = 0; private step = 0; private flap: { p: THREE.Vector3; q: THREE.Quaternion } | null = null; private aft: { p: THREE.Vector3; q: THREE.Quaternion } | null = null; private spot = { /** light.ts lets it stand before the moon */ guest: true, pos: new THREE.Vector3(), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(2.2, 2.0, 1.5), angle: 0.5, range: 9 };
  private ladder: THREE.Object3D; private hands = [0, 1].map((i) => ({ k: 1, at: new THREE.Vector3(i ? 0.13 : -0.13, 1.5, -0.3), fwd: new THREE.Vector3(0, 0.55, -0.84).normalize(), palm: new THREE.Vector3(0, -0.84, -0.55).normalize(), curl: 0.95, grip: 0 }));
  /** the shaft of it in the dust under the grille, seen from the far end of the bay: a picture of light, nobody is seen better by it */ private shaft: THREE.Mesh[] = [];
  constructor(private g: Game, private air: Air, private crew: Crew, private men: Man[], private load: Load, private end: End) {
    const q = g.level.grates.find((o) => o.d.id === 's_door'); if (q) this.flap = { p: q.group.position.clone(), q: q.group.quaternion.clone() }; const a = g.level.grates.find((o) => o.d.id === 'g_aft'); if (a) this.aft = { p: a.group.position.clone(), q: a.group.quaternion.clone() };
    /* after a checkpoint he goes on where he was; people are put on their places by the game itself */ const s = this.s; if (s && s.at !== 'gone') { const n = this.n; n.d.torch = true; if (s.at === 'look') { n.d.route = s.loose ? LOOSE : LOOK; this.loose(n, false); } }
    { const make = (b: MeshBuilder) => { for (const z of [-0.17, 0.17]) /* light rope and bare metal: it has to stand out from a dark door in red light */ b.tube('bed_linen', [[0, LOW - 0.12, z], [0, TOP + 0.4, z]], 0.013, { seg: 6, tint: 2.4 }); for (let y = LOW; y <= TOP + 0.01; y += STEP) b.tube('galvanised', [[0, y, -0.19], [0, y, 0.19]], 0.017, { seg: 6, tint: 2.4 }); }, b = new MeshBuilder(); make(b); const o = this.ladder = toDynamic(b, make); o.position.set(LADDER, 0, 0); o.visible = false; g.level.scene.add(o); o.updateMatrixWorld(true); g.level.lightObj(o, new THREE.Vector3(32.0, 2.6, 0.9)); }
    for (const [w, h] of [[1.0, 6.4], [1.0, 6.4], [0.9, 0.9]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), psMaterial({ tex: 'light_glow', add: true, light: 'dynamic', glow: 1, depthWrite: false, double: true, color: '#ffd294', opacity: h > 2 ? 0.34 : 0.5 })); m.renderOrder = 4; m.visible = false; g.level.scene.add(m); this.shaft.push(m); }
    g.every(1 / 30, () => this.tick(1 / 30));
  }
  get s() { return this.crew.s.over; }
  /** somebody is on his way, down here, or on his way back */ get on() { const s = this.s; return !!s && s.at !== 'gone'; }
  private get n(): Npc { return this.crew.n[this.s!.who]; }
  /** He is out of everybody's sight up there, and led by hand. */ private loose(n: Npc, up: boolean) { n.frozen = up; n.d.passive = up; n.d.speed = 0.95; n.d.sight = 0.85; }
  private stage(at: Overhead['at']) { const s = this.s!; s.at = at; s.t = 0; }
  /** The bay is cut off, both of the escort could have telephoned, and nobody sits on the rungs or in the crawl. */
  private wanted(): Who | '' {
    const g = this.g, c = this.air.c, p = g.player.pos, { jansa, ekdal } = this.crew.n; /* with the rear door open already nobody could be warned in time */ if (this.s || c.show || c.out || c.rd || c.rdT > 0.02 || c.rampDown || g.alarmed || g.done || c.load.at !== 'mat' || c.load.to || c.mdT > 0.02 || c.aft < TIRED || Math.abs(c.fore - c.aft) < 700) return '';
    /* asleep or taken from behind: nobody misses an answer from the bay */ if (this.men.some((m) => m.s.asleep || m.n.deathBy === 'choke') || this.men.every((m) => m.n.dead)) return ''; if (p.y > 0.6 || p.x < MD.x || g.player.hang || g.player.mantle || this.crew.s.sent || g.npcs.some((n) => n.mode === 'alert')) return '';
    return !jansa.dead && jansa.mode === 'routine' && jansa.pos.y > 1.5 ? 'jansa' : jansa.dead && !ekdal.dead && ekdal.mode === 'routine' ? 'ekdal' : '';
  }
  private tick(dt: number) {
    const g = this.g; { const s = this.s, c = this.air.c; /* it hangs as long as he is down, and also when he does not come back for it; the rear door takes it up with it */ this.ladder.visible = !!s && (s.at === 'down' || s.at === 'look' || s.at === 'up' || (s.at === 'gone' && s.left === true)) && c.rdT < 0.02 && !c.rd; } if (!this.s) { const w = this.wanted(); if (!w) { this.due = 0; return; } if ((this.due += dt) < 1.2) return; this.crew.s.over = { who: w, at: 'ring', t: 0, said: 0, tied: false }; const n = this.n; n.d.torch = true; g.tell('The telephone in the bay, and nobody answers. Somebody comes over the bay: the last grille has rungs, down to the rear door. He will see an open door, and whoever lies in the open.'); return; }
    const s = this.s; if (s.at === 'gone') return; const n = this.n, was = s.t, c = this.air.c; if (n.dead || n.mode === 'held' || g.alarmed || n.mode === 'alert' || n.mode === 'flee') return this.over(n);
    /* nobody climbs up to him: he would hear it, and there is no room for two */ if ((s.at === 'ring' || s.at === 'crawl' || s.at === 'down' || s.at === 'back') && g.player.hang && g.player.pos.y > 0.8 && g.player.pos.x > 31) { g.player.hang = null; g.refuse('not now: somebody is up there'); }
    s.t += dt; const at = (t: number) => was < t && s.t >= t; if (s.at === 'look') return this.looks(n, s, c, dt); if (s.at === 'ring') {
      for (const t of [0.1, 2.1]) if (at(t)) g.sound('phone_ring', STATION, 0.9, { max: 60 }); if (at(3.6)) { g.sound('door_metal_open', [FROM, 4.2, 0], 0.9, { max: 60, rate: 1.25 }); this.loose(n, true); } if (s.t > 4) this.stage('crawl'); return; }
    if (s.at === 'crawl' || s.at === 'back') {
      const k = s.at === 'crawl' ? s.t / CRAWL(g) : 1 - s.t / (CRAWL(g) * 0.7), x = FROM + (TO - FROM) * Math.max(0, Math.min(1, k)); this.loose(n, true); this.put(n, x, SPINE.y, s.at === 'crawl' ? AFT : FORE); n.model.group.visible = false;
      if ((this.step -= dt) <= 0) { this.step = 0.62 + (Math.floor(s.t * 7) % 3) * 0.07; const p: [number, number, number] = [x, SPINE.y, 0]; g.sound('crawl_vent', p, 1.1, { max: 34, rate: 0.8 }); if (Math.floor(s.t / 0.62) % 3 === 0) g.sound('chain_link', p, 0.5, { max: 26, rate: 0.55 }); if (Math.floor(s.t / 0.62) % 4 === 1) g.sound('rope_slide', p, 0.9, { max: 26, rate: 0.6 }); }
      this.lamp(x, s.at === 'crawl' ? 1 : -1, s.t); if (s.at === 'crawl' ? k >= 1 : k <= 0) { if (s.at === 'crawl') { this.shine(false); this.lid(true); this.stage('down'); } else this.home(n); } else if (s.at === 'back' && at(2.5)) this.end.wait(); return; }
    /* on the rungs, with his face to the bulkhead */ const k = Math.min(1, s.t / 2.4), y = 3 * (s.at === 'down' ? 1 - k : k); this.loose(n, true); n.model.group.visible = true; this.put(n, RUNGS, y, AFT); n.state.pose = 'stand'; /* hand over hand, each on every other rung */ this.hands.forEach((h, i) => { const w = y + 1.52, q = LOW + STEP * i + STEP * 2 * Math.round((w - LOW - STEP * i) / (STEP * 2)); h.at.set(i ? 0.12 : -0.12, Math.min(TOP + 0.3, q) - y, -(LADDER - RUNGS) + 0.03); }); n.state.holds = k < 1 ? this.hands : undefined; if (Math.floor(was / 0.5) !== Math.floor(s.t / 0.5)) g.sound('step_metal', [RUNGS, y, 0], 0.7, { max: 20 }); if (k < 1) return;
    if (s.at === 'down') { this.stage('look'); n.d.route = LOOK; n.stop = 0; const q = n as unknown as Inner; q.path = []; q.calmPose = false; n.state.pose = 'stand'; this.loose(n, false); } else { this.lid(false); this.stage('back'); g.tell(`${NAME[s.who]} pulls the ladder up after him and crawls back.${s.tied ? ' He has chained the crate again.' : ''}`); }
  }
  /** seconds on the way to his next place */ private walk = 0;
  /** He goes on to the place `stop` of his round. */ private go(n: Npc, stop: number) { const q = n as unknown as Inner; n.d.route = this.s!.loose ? LOOSE : LOOK; n.stop = stop; q.path = []; q.calmPose = false; n.state.pose = 'stand'; this.walk = 0; }
  private grille(n: Npc, s: Overhead, still: boolean, dt: number) {
    const g = this.g, q = g.level.grates.find((o) => o.d.id === 'g_aft'), p = g.player; if (!q) return;
    if (n.stop === 2 && q.open && !s.loose && !still) { s.loose = true; this.go(n, 2); }
    else if (s.loose && n.stop === 2 && (!q.open || (still && n.wait < 1))) {
      if (q.open) { if (p.pos.y < -0.4 && p.crouchT < 0.5 && Math.hypot(p.pos.x - q.d.pos[0], p.pos.z - q.d.pos[2]) < 0.6) { n.why = `${NAME[s.who]} bent down to the open grille and saw you in the hole`; n.lastSeen.copy(p.pos); n.goAlert(true); return this.over(n); } this.lay(q, this.aft!); g.sound('vent_grate_on', q.d.pos, 1.1, { max: 30 }); g.tell(`${NAME[s.who]} lays the open grille back with his boot: "Loose as well. Everything works loose tonight."`); }
      s.loose = false; this.go(n, 2);
    }
    /* whatever lies in his way: he does not stand there for ever */ this.walk = still ? 0 : this.walk + dt; if (this.walk > 9 && n.stop < 4) { s.loose = false; this.go(n, n.stop + 1); }
  }
  private looks(n: Npc, s: Overhead, c: Air['c'], dt: number) {
    const g = this.g, who = NAME[s.who], still = (n as unknown as Inner).calmPose, talk = (i: number, t: string) => { if (s.said >= i) return; s.said = i; g.tell(t); if (i === 3) g.sound('radio_squelch', n.pos, 0.5, { max: 14 }); }; if (n.mode !== 'routine') return;
    /* the lamp round his neck burns on, over his hands and his boots */ n.face(F); this.shine(true); for (const m of this.shaft) m.visible = false; this.spot.pos.copy(n.pos).addScaledVector(F, 0.22).setY(n.pos.y + 1.32); this.spot.dir.copy(F).multiplyScalar(n.stop === 2 ? 0.25 : 0.75).setY(-1).normalize();
    n.head(A); n.face(F); /* what he cannot miss */ if (c.rdT > 0.3) return this.found(n, `${who} climbed down and found the rear pressure door standing open`);
    if (n.stop >= 1) for (const o of g.npcs) { if (!o.dead || o.hidden || o.pos.y < -0.3 || o.pos.x < MD.x) continue; /* the crate may cover his chest and leave his legs in the open: any part of him will do */ const seen = [(v: THREE.Vector3) => o.model.chestPos(v), (v: THREE.Vector3) => o.model.headPos(v), (v: THREE.Vector3) => v.copy(o.pos), (v: THREE.Vector3) => o.model.chestPos(v).lerp(o.pos, 0.5)].some((f) => { f(B); B.y = Math.max(B.y, 0.12) + 0.12; const L = Math.hypot(B.x - A.x, B.z - A.z); return L < 12 && ((B.x - A.x) * F.x + (B.z - A.z) * F.z) / Math.max(L, 0.01) > 0.1 && g.level.physics.clear('sight', A, B); }); if (!seen) continue; return this.found(n, `${who} climbed down and saw ${o.d.name} lying in the bay`); }
    this.grille(n, s, still, dt); if (this.s!.at !== 'look' || n.mode !== 'routine' || !(n as unknown as Inner).calmPose || s.loose) return; if (n.stop === 1) { const y = this.crew.n.yelin; talk(1, y.dead ? `${who}: "Yelin? He has crept off to somewhere warm."` : this.crew.asleep('yelin') ? `${who}: "Yelin sleeps like a stone. Door is shut."` : `${who}: "Sit still, Yelin. Door is shut."`); }
    if (n.stop === 2) { const mat = c.load.at === 'mat' && !c.load.to; talk(2, mat ? `${who}: "The crate has slipped. A chain on it, and nobody needs to know."` : `${who}: "The crate stands where it stood."`); if (mat && !s.tied && this.load.working === 0 && n.wait < 2.4) { s.tied = true; c.load.chains = true; for (const t of [0, 0.5, 1.1]) g.after(t, () => g.sound('chain_link', n.pos, 1.1)); } }
    if (n.stop === 3) talk(3, `${who} into his handset: "Nobody here. It is the cold, everything works loose. I am coming up."`);
    /* on the higher levels he takes longer over everything */ if (n.wait > 0 && n.wait < 100) n.wait += dt * (1 - 1 / SLOW(g)); if (n.stop === 4 && s.t > 5) { this.shine(false); this.stage('up'); }
  }
  private found(n: Npc, why: string) { const g = this.g; n.why = why; n.goAlert(false); this.over(n); /* he has the handset round his neck: as long as he has not spoken into it he can still be stopped */ g.after(1.8, () => { if (!n.dead && n.mode !== 'held') g.alarm(why, n.pos.clone(), true); }); }
  /** From here on he is a man like the others, or a dead one. */ private over(n: Npc) { const s = this.s!; this.shine(false); n.state.holds = undefined; if (s.at === 'down' || s.at === 'look' || s.at === 'up') s.left = true; s.at = 'gone'; n.frozen = false; n.model.group.visible = true; if (n.dead || n.mode === 'held') { if (n.pos.y > 0.05 && n.pos.y < 3.2) n.prev.y = n.pos.y = 0; return; } if (n.pos.y > 1) this.home(n); n.d.passive = false; }
  private home(n: Npc) { const s = this.s!; s.at = 'gone'; this.shine(false); this.crew.back(s.who); n.d.torch = n.state.torchOn = false; n.frozen = false; n.model.group.visible = true; }
  private put(n: Npc, x: number, y: number, yaw: number) { n.pos.set(x, y, 0); n.prev.copy(n.pos); n.yaw = n.prevYaw = yaw * Math.PI / 180; n.state.speed = 0; n.state.torchOn = false; }
  private lay(q: Game['level']['grates'][number], at: { p: THREE.Vector3; q: THREE.Quaternion }) { q.open = false; q.box.on = true; q.group.position.copy(at.p); q.group.quaternion.copy(at.q); q.group.updateMatrixWorld(true); }
  /** The last grille: he lifts it aside, and lays it back over the hole when he goes. */
  private lid(open: boolean) { const q = this.g.level.grates.find((o) => o.d.id === 's_door'); if (!q || !this.flap) return; this.g.sound(open ? 'vent_grate_off' : 'vent_grate_on', [TO, 3.6, 0], 1.2, { max: 30 }); if (open && !q.open) q.setOpen(); else if (!open && q.open) { q.open = false; q.box.on = true; q.group.position.copy(this.flap.p); q.group.quaternion.copy(this.flap.q); q.group.updateMatrixWorld(true); } }
  private shine(on: boolean) { if (!on) for (const m of this.shaft) m.visible = false; const X = this.g.extraSpots, i = X.indexOf(this.spot); if (on && i < 0) X.push(this.spot); else if (!on && i >= 0) X.splice(i, 1); }
  /** His lamp hangs from his neck: it swings, and falls through every grille he comes over. */
  private lamp(x: number, way: number, t: number) { const near = LOUVRES.some(([, u]) => Math.abs(u - x) < 1.0); this.shine(near); this.spot.pos.set(x + way * 0.2, 4.35, 0); this.spot.dir.set(way * 0.34 + 0.12 * Math.sin(t * 3.1), -1, 0.1 * Math.sin(t * 2.3)).normalize();
    const u = LOUVRES.find(([, q]) => Math.abs(q - x) < 1.0); if (!u) return; /* the nearer he is to the grille the more of it falls through */ const k = 1 - Math.abs(u[1] - x); this.shaft.forEach((m, i) => { m.visible = true; if (i < 2) { /* its middle, the brightest of it, lies in the grille; the upper half is over the ceiling, where nobody looks */ m.position.set(u[1], 3.72, 0); m.rotation.set(0, i * Math.PI / 2, 0); m.rotation.z = i ? 0 : Math.atan2(this.spot.dir.x, 1) * 0.8; } else { m.position.set(u[1], 3.7, 0); m.rotation.set(-Math.PI / 2, 0, 0); } m.scale.set(0.55 + 0.45 * k, i < 2 ? 0.75 + 0.25 * k : 0.55 + 0.45 * k, 1); m.updateMatrixWorld(true); }); }
}
