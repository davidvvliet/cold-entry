/** The two of the escort, and what height does to them: a hose of four metres from one of five sockets, a walk without air from one to the next, a bottle on an errand, sleep without any of these. */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Npc, Stop } from '../../actors/npc';
import type { Air, ManState } from './air';
import type { Load } from './load';
import { even } from './air';
import { ASLEEP, CABIN, CRATE, DUTY, HOSE, MASK, MD, NOD, PLACES, RD, RESTING, SEATS, SIT, SOCKETS, STAY, THIN, TIRED, section, type Sock, type Who } from './plan';

const L = -1.6, R = 1.6, AFT = -90, FORE = 90;
/** Rounds with air. At the front he keeps a step away from the stair: right before its door he would open it. */
const FREE: Record<Who, Stop[]> = {
  hadek: [{ p: [12.6, 0, L], wait: 5, yaw: AFT }, { p: [19.4, 0, L], wait: 4, yaw: AFT }, { p: [23.0, 0, L], wait: 8, pose: 'warm_hands', yaw: 180 }, { p: [28.4, 0, L], wait: 6, yaw: AFT }, { p: [23.0, 0, L], wait: 2, yaw: FORE }],
  orban: [{ p: [27.7, 0, R], wait: 26, pose: 'sit', yaw: 0 }, { p: [25.2, 0, R], wait: 7, yaw: FORE }, { p: [19.2, 0, R], wait: 14, pose: 'sit', yaw: 0 }, { p: [25.2, 0, R], wait: 4, yaw: AFT }],
};
/** Half way up, 3,500 m and more, still without a mask: tired. They sit longer than they walk. */
const TIREDLY: Record<Who, Stop[]> = {
  hadek: [{ p: [16.6, 0, L], wait: 20, pose: 'sit', yaw: 180 }, { p: [23.0, 0, L], wait: 4, yaw: AFT }, { p: [29.2, 0, L], wait: 14, pose: 'sit', yaw: 180 }, { p: [23.0, 0, L], wait: 3, yaw: FORE }],
  orban: [{ p: [27.7, 0, R], wait: 34, pose: 'sit', yaw: 0 }, { p: [25.2, 0, R], wait: 4, yaw: FORE }, { p: [19.2, 0, R], wait: 24, pose: 'sit', yaw: 0 }, { p: [25.2, 0, R], wait: 4, yaw: AFT }],
};
/** What he does on each socket. The first stop is the socket itself. */
export const POST: Record<Sock, Stop[]> = {
  a: [{ p: [14.6, 0, L], wait: 2, yaw: 0 }, { p: [18.0, 0, L], wait: 9, yaw: AFT }, { p: [12.6, 0, L], wait: 7, yaw: FORE }],
  b: [{ p: [17.4, 0, R], wait: 2, yaw: 180 }, { p: [20.5, 0, R], wait: 9, yaw: AFT }, { p: [19.2, 0, R], wait: 12, pose: 'sit', yaw: 0 }, { p: [20.5, 0, R], wait: 7, yaw: AFT }],
  c: [{ p: [23.0, 0, L], wait: 2, yaw: 0 }, { p: [26.0, 0, L], wait: 7, yaw: AFT }, { p: [23.0, 0, L], wait: 6, pose: 'warm_hands', yaw: 180 }],
  d: [{ p: [26.25, 0, R], wait: 2, yaw: 180 }, { p: [27.7, 0, R], wait: 13, pose: 'sit', yaw: 0 }, { p: [24.2, 0, R], wait: 7, yaw: FORE }],
  e: [{ p: [30.6, 0, L], wait: 2, yaw: 0 }, { p: [31.4, 0, -1.0], wait: 6, yaw: AFT }, { p: [28.2, 0, L], wait: 8, yaw: FORE }], f: [],
};
/** What the player sees first, from the open hole beside the sand: Hadek at the end of the crate with his list, his back turned; the bell; he runs to the socket on the right wall and plugs in. Then he comes aft to look at the bell's valve, straight towards the hole, and a metre and a half before it the hose stops him. */
const FIRST: { free: Stop[]; hose: Stop[] } = { free: [{ p: [28.25, 0, 0.95], wait: 999, yaw: FORE, pose: 'clipboard' }], hose: [{ p: [26.25, 0, R], wait: 1.4, yaw: 180 }, { p: [31.2, 0, 1.3], wait: 60, yaw: 40, pose: 'radio' /* he turns to what holds him, a hand at the mask */ }] };
const ERRAND: Stop[] = [{ p: [32.5, 0, 1.6], wait: 9999, yaw: AFT, pose: 'operate' }];
const CABIN_SEAT: Stop[] = [{ p: [18.4, 0, 0.35], wait: 9999, pose: 'sit', yaw: 0 }];
/** At the middle door when it is down: he tries the handle and looks through the window. */
const AT_DOOR = { fore: { p: [20.75, 0, -0.95], wait: 7, yaw: AFT } as Stop, aft: { p: [21.8, 0, -0.95], wait: 7, yaw: FORE } as Stop };
/** When Orban leaves the cabin. Until then there is one man, one valve and one hose. */
export const OUT = (g: Game) => (g.skill.easy ? 180 : g.skill.expert ? 60 : 120);
const at = (s: Sock) => SOCKETS[s], side = (x: number) => (x < MD.x ? 'fore' : 'aft'), sleep = (s: Sock): Stop[] => [{ p: [SEATS[s][0], 0, SEATS[s][1]], wait: 9999, pose: 'sleep_chair', yaw: at(s)[2] < 0 ? 180 : 0 }];

type Inner = { path: THREE.Vector3[]; calmPose: boolean };
export class Man {
  n: Npc; mate: Man | null = null; private key = ''; private alertT = 0; private gone = 0; private noise: Stop[] | null = null; private was = ''; private found = 0;
  constructor(readonly g: Game, private air: Air, private load: Load, private id0: Who, name: string, face: number) {
    const s = air.c.men[id0], [key, r] = this.pick(s, 0, true); this.key = key; this.n = g.npc({ id: id0, name, look: { outfit: 'office_guard', wear: 'escort' /* as dark in the realistic look as in the classic one */, face, weapon: 'p1' }, route: r }); this.n.d.radio = true; this.n.model.group.rotation.order = 'YXZ'; /* he can sway */
    /* the end of the hose: he goes as far as it lets him */ const n = this.n, go = n.goTo.bind(n); n.goTo = (p) => { if (this.s.mask !== 'hose' || !this.s.sock) return go(p); const q = at(this.s.sock), dx = p.x - q[0], dz = p.z - q[2], d = Math.hypot(dx, dz); return go(d <= HOSE ? p : new THREE.Vector3(q[0] + dx / d * HOSE, p.y, q[2] + dz / d * HOSE)); };
  }
  get id() { return this.id0; }
  get s(): ManState { return this.air.c.men[this.id0]; }
  /** in the cabin, which keeps its own height and whose door the difference holds shut */ get inside() { return this.id0 === 'orban' && !this.s.out; }
  get height() { return this.inside ? CABIN : this.air.c[section(this.n.pos)]; }
  get fed() { const s = this.s; return this.height < THIN || (s.mask === 'hose' && !!s.sock && this.air.c.cocks[s.sock]) || (s.mask === 'bottle' && s.bottle > 0); }
  /** awake .. going .. asleep, as one sees it */ get stage(): 'awake' | 'going' | 'asleep' | 'waking' { const s = this.s; return s.asleep ? 'asleep' : s.waking > 0 ? 'waking' : s.lack > NOD ? 'going' : 'awake'; }
  /** The forward station rings and he can get there. */
  private get called() { const s = this.s; return (this.air.c.crew.ring ?? 0) > 0 && !this.inside && !s.asleep && !s.errand && (!this.shut || this.n.pos.x < MD.x); }
  private get shut() { return this.air.c.mdT < 0.98; }
  /** Which round, and a name for it, so that he begins a new one only when it is another. */
  private pick(s: ManState, x: number, first = false): [string, Stop[]] {
    if (this.id0 === 'orban' && !s.out) return ['cabin', CABIN_SEAT]; if ((s.asleep || s.lack > SIT) && s.sock) return ['sleep' + s.sock, sleep(s.sock)]; if (s.errand === 'noise') return ['noise', (this.noise ??= [{ p: s.to!, wait: 6, yaw: AFT }, { p: s.to!, wait: 1 }])]; if (s.errand) return ['valve', ERRAND];
    if (this.air.c.show && this.id0 === 'hadek') { if (s.mask === 'none' && this.air.c.show !== 2) return ['first', FIRST.free]; if (s.mask === 'hose' && s.sock === 'd') return ['firsthose', FIRST.hose]; }
    /* both stand at the forward station with their backs to the bay, each on his own walk */ if (this.called && s.mask !== 'fetch' && s.mask !== 'walk') return ['station', [{ p: [this.id0 === 'hadek' ? 13.4 : 14.3, 0, this.id0 === 'hadek' ? L : R], wait: 9999, yaw: FORE, pose: 'radio' }]];
    if (s.sock && s.mask === 'hose') return ['post' + s.sock, POST[s.sock]]; if (s.sock && (s.mask === 'fetch' || s.mask === 'walk')) return ['to' + s.sock, [{ ...POST[s.sock][0], wait: 9999 }]];
    const tired = !first && this.height > TIRED, r = (tired ? TIREDLY : FREE)[this.id0], k = tired ? 'tired' : 'free'; if (first || !this.shut) return [k, r]; const h = side(x); return [k + h, [...r.filter((q) => side((q.p as number[])[0]) === h), AT_DOOR[h]]];
  }
  /** A new round, begun where it makes sense: nothing jumps. */
  private send() { const n = this.n, [key, r] = this.pick(this.s, n.pos.x), seen = this.key === 'firsthose'; if (key === this.key || n.dead) return; this.key = key; n.d.route = r; let best = 0; if (key.startsWith('free') || key.startsWith('tired')) r.forEach((q, i) => { if (Math.abs((q.p as number[])[0] - n.pos.x) < Math.abs((r[best].p as number[])[0] - n.pos.x)) best = i; }); if (seen && r === FREE.hadek) { best = r.length - 1; this.leaving = this.g.time; } /* after the first bell straight forward */ n.stop = best; const q = n as unknown as Inner; q.path = []; q.calmPose = false; n.state.pose = 'stand'; }
  private free(k: Sock) { const m = this.mate; return !this.s.dead?.includes(k) && !(m && !m.n.dead && m.s.sock === k) && (!this.shut || side(at(k)[0]) === side(this.n.pos.x)); }
  /** The nearest one that is free, when the air gets thin: whoever chooses the moment chooses the socket. */
  nearest(x = this.n.pos.x, z = this.n.pos.z): Sock | '' { let b: Sock | '' = '', d = 1e9; for (const k of (this.s.dead?.length ? DUTY[this.id0] : Object.keys(SOCKETS).filter((q) => q !== 'f')) as Sock[]) { const e = Math.abs(at(k)[0] - x) + (Math.sign(at(k)[2]) === Math.sign(z) ? 0 : 3); if (this.free(k) && e < d) { d = e; b = k; } } return b; }
  /** From this socket to the next of his duties: out with the plug, and without air to the next. */
  next(): number { const s = this.s, D = DUTY[this.id0]; for (let i = 1; i <= D.length; i++) { const j = (s.duty + i) % D.length; if (D[j] !== s.sock && this.free(D[j])) return j; } return -1; }
  /** Where he may go when his time on this one is up, the socket that gave no air a while ago included. */ may(): number { const j = this.next(), s = this.s; if (j >= 0 || this.shut || !s.dead?.length || this.again < 3) return j; const D = DUTY[this.id0]; return D.findIndex((k) => k !== s.sock && s.dead!.includes(k)); }
  private again = 0;
  private change() { const s = this.s; let j = this.next(); /* nowhere else to go, and one socket that gave no air a while ago: he tries it once more */ if (j < 0 && !this.shut && s.dead?.length && (this.again += 1) > 3) { this.again = 0; s.dead = []; j = this.next(); if (j >= 0) this.g.tell(`${this.n.d.name} tries the other socket once more.`); } if (j >= 0) { s.duty = j; s.sock = DUTY[this.id0][j]; s.mask = 'walk'; return; } s.stay = 15; if (this.shut) this.air.c.tried = true; }
  step(dt: number) {
    const g = this.g, n = this.n, s = this.s, c = this.air.c; if (n.dead) return;
    /* what lies about behind a shut door is not for him to look at */ { const q = n as unknown as { noticeKind: string; resume(): void }; if (this.shut && (n.mode === 'notice' || n.mode === 'investigate') && q.noticeKind === 'odd' && side(n.poi.x) !== side(n.pos.x)) q.resume(); }
    if (this.inside) { if (g.time > OUT(g) && Math.abs(c.fore - CABIN) < 1100 && n.mode !== 'alert') s.out = true; else { n.d.passive = true; this.send(); return; } n.d.passive = false; }
    const h = this.height, dull = s.lack > NOD || !!s.waking;
    if ((c.show ? c.horn && c.show === 1 : h > MASK[this.id0]) && s.mask === 'none' && !s.asleep) { const k = c.show ? 'd' : this.nearest(); if (k) { s.mask = 'fetch'; s.sock = k; s.duty = Math.max(0, DUTY[this.id0].indexOf(k)); } }
    if ((s.mask === 'fetch' || s.mask === 'walk') && s.sock) { const q = at(s.sock); if (!this.free(s.sock)) { s.mask = 'none'; s.sock = ''; } else if (Math.hypot(n.pos.x - q[0], n.pos.z - q[2]) < 0.75) { /* no air here: he turns the tap to and fro and goes back to where there was some. A second dead socket, and he takes a walking bottle and goes his old round with it */ if (c.cocks[s.sock]) { s.mask = 'hose'; s.stay = STAY[s.sock]; s.tries = 0; } else if ((s.tries = (s.tries ?? 0) + dt) > 3) { s.tries = 0; (s.dead ??= []).push(s.sock); g.sound('valve_turn', q, 0.5); if (s.dead.length > 1) { s.dead = []; s.mask = 'bottle'; s.bottle = 480; s.sock = ''; g.tell(`${n.d.name} finds the second socket without air. He takes a walking bottle.`); } else { g.tell(`${n.d.name} finds no air on this socket and turns back.`); const k = s.sock; s.sock = this.nearest(); if (!s.sock) { s.sock = k; c.cocks[k] = true; } s.duty = Math.max(0, DUTY[this.id0].indexOf(s.sock)); } } } }
    /* called forward: off this hose and on to his own one beside the station */ else if (this.called && s.mask === 'hose' && n.mode === 'routine' && !dull) { const k: Sock = this.id0 === 'hadek' ? 'a' : 'b'; if (s.sock === k || !c.cocks[k]) s.stay = Math.max(s.stay, c.crew.ring!); else { s.mask = 'walk'; s.sock = k; s.duty = Math.max(0, DUTY[this.id0].indexOf(k)); } }
    else if (s.mask === 'hose' && n.mode === 'routine' && !s.asleep && !dull && !c.show && (s.stay -= dt) <= 0) this.change();
    if (h < TIRED && s.mask !== 'none' && !s.asleep && !s.errand) { s.mask = 'none'; s.sock = ''; s.bottle = 0; }
    if (s.mask === 'bottle') s.bottle = Math.max(0, s.bottle - dt);
    // he has listened at the end of his hose. The first time on Normal that is all; else he takes a bottle and comes
    if (n.mode === 'investigate' && this.was !== 'investigate' && s.mask === 'hose') { s.heard = (s.heard ?? 0) + 1; s.to = [Math.min(32, Math.max(10.6, n.poi.x)), 0, this.id0 === 'hadek' ? L : R]; }
    if (n.mode === 'routine' && this.was === 'investigate' && s.mask === 'hose' && s.to && (s.heard ?? 0) >= (g.skill.easy ? 2 : 1)) { s.errand = 'noise'; s.mask = 'bottle'; s.bottle = 480; this.noise = null; g.tell(`${n.d.name} has heard something. He comes to look.`); }
    if (s.errand === 'noise' && (n.stop === 1 || n.mode === 'alert')) { s.errand = ''; s.mask = 'none'; s.sock = ''; s.bottle = 0; s.to = undefined; } this.was = n.mode;
    // in a fight he pulls the hose and takes a bottle, and that takes him some seconds
    this.alertT = n.mode === 'alert' && s.mask === 'hose' ? this.alertT + dt : 0; if (this.alertT > 8) { s.mask = 'bottle'; s.bottle = 480; }
    // without air
    const sits = n.state.pose === 'sit' || n.state.pose === 'sleep_chair'; s.lack = this.fed ? Math.max(0, s.lack - dt * 3) : Math.min(ASLEEP, s.lack + dt * (sits ? RESTING : 1));
    if (!s.asleep && s.lack >= ASLEEP) { s.asleep = true; n.mode = 'routine'; n.sus = 0; } if (s.asleep && s.lack < SIT) { s.asleep = false; s.waking = 14; } s.waking = Math.max(0, s.waking - dt);
    /* the end of the hose: it is as long as it is */ const k0 = s.sock ? at(s.sock) : null, far = !!k0 && s.mask === 'hose' && Math.hypot(n.pos.x - k0[0], n.pos.z - k0[2]) > HOSE - 0.22; if (far && !this.taut) { this.jerk = g.time; this.air.caught = Math.min(this.air.caught, g.time); g.sound('cloth', n.pos, 6, { max: 14 }); g.sound('rope_slide', n.pos, 1.6, { rate: 1.5 }); g.sound('chain_link', n.pos, 1.2); } this.taut = far;
    const tired = s.mask === 'none' && h > TIRED; n.d.passive = s.asleep; n.d.sight = s.asleep ? 0 : c.show || (g.time - this.leaving < 9 && n.pos.x > 25.5) ? /* the bell, the mask, the hose: he has his hands full, and on his way off his mind is on his breath */ 0.1 : dull ? 0.5 : tired ? 0.6 : s.mask !== 'none' ? 0.8 : 1; n.d.hearing = c.show ? 0.1 : dull ? 0.4 : tired ? 0.6 : h > TIRED ? 0.75 : h < CABIN - 400 ? 1.25 : 1; n.d.speed = dull ? 0.7 : tired ? 0.85 : s.mask === 'fetch' && c.show ? 2.3 : s.mask === 'fetch' || s.mask === 'walk' ? 1.7 : h > TIRED ? 1.05 : 1.25;
    if (n.mode === 'routine' && !s.waking) this.send(); if (s.errand === 'valve') this.look(); if (n.mode === 'routine') { this.atDoor(); this.help(dt); }
    this.sees(dt); this.hear(dt);
  }
  /** He stands at the middle door and it is down. If the air lets it, he raises it. */
  private atDoor() { const n = this.n, c = this.air.c, q = AT_DOOR[side(n.pos.x)].p as number[]; if (c.md || !this.shut || Math.hypot(n.pos.x - q[0], n.pos.z - q[2]) > 0.45 || n.state.speed > 0.1) return; if (even(c, 'md')) this.air.door('md', true); else if (!c.tried) { c.tried = true; this.g.tell(`${n.d.name} tries the middle door. It does not move.`); } }
  /** His comrade sits there with his chin on his chest and no air: he opens it for him, and thinks no more about it. */
  private help(dt: number) { const m = this.mate; if (!m || m.n.dead || this.s.asleep || this.stage === 'going' || (m.stage !== 'going' && m.stage !== 'asleep') || !m.s.sock) { this.found = 0; return; } const d = this.n.pos.distanceTo(m.n.pos); if (d < 3.2 && this.g.level.physics.clear('sight', this.n.head(new THREE.Vector3()), m.n.head(new THREE.Vector3()))) this.found += dt; if (this.found > 2) { this.found = 0; const c = this.air.c; if (!c.cocks[m.s.sock]) { c.cocks[m.s.sock] = true; this.g.sound('valve_turn', at(m.s.sock), 0.5); this.g.tell(`${this.n.d.name} finds ${m.n.d.name} without air, opens the tap and shakes his shoulder.`); } } }
  /** The valve has been frozen for long enough: somebody goes and looks. */
  errand() { const s = this.s; if (this.n.dead || s.asleep || this.inside || s.lack > NOD || (this.shut && this.n.pos.x < MD.x)) return false; s.errand = 'valve'; s.mask = 'bottle'; s.sock = ''; s.bottle = 480; this.g.tell(`The telephone. ${this.n.d.name} goes aft to look at the valve.`); return true; }
  private look() {
    const g = this.g, n = this.n, s = this.s, c = this.air.c; if (n.mode !== 'routine' || n.pos.x < 31.6) return;
    if (c.rd) { n.why = `${n.d.name} found the rear pressure door standing open`; s.errand = ''; n.goAlert(false); return; }
    if (n.state.pose !== 'operate') return; if ((this.gone += 0.1) < 4) return; this.gone = 0; const again = c.opened > 1; this.air.turn('aft', 1); this.air.turn('fore', 1); s.errand = ''; s.mask = 'none'; if (again) { n.why = `${n.d.name} found the valve open for the second time`; n.goAlert(false); } else g.note('Both halves are set to 2,400 m again. They will not believe in ice a second time.');
  }
  private missT = 0; private slipT = 0;
  /** The crate is what they are here for. On the mat it has slipped, once, and they leave it to the loadmaster; anywhere else it is an alarm. */
  private sees(dt: number) {
    const n = this.n, s = this.s, g = this.g; const bags = this.air.c.sand; if (!this.load.gone || (bags.at === 'rail' && !bags.to) /* the sand under the same sheet: nothing is missing */ || (this.shut && n.pos.x < MD.x) /* through the small window he sees a strip of the aft half, and not that place */ || s.asleep || s.lack > NOD || n.mode === 'alert' || g.alarmed) { this.missT = 0; return; } const e = n.head(new THREE.Vector3()), f = n.face(), eye = (p: THREE.Vector3, far: number) => p.distanceTo(e) < far && f.dot(p.clone().sub(e).setY(0).normalize()) > 0.45 && g.level.physics.clear('sight', e, p, 'crate'), [x, z] = this.load.at();
    if (!eye(new THREE.Vector3(PLACES.rail[0], 1, 0), 6.5)) { this.missT = Math.max(0, this.missT - dt); return; }
    if (x + CRATE.l / 2 < RD.x - 0.3) { const q = new THREE.Vector3(x - CRATE.l / 2, 1.2, z); if (!s.slip && q.distanceTo(e) < 9 && g.level.physics.clear('sight', e, q, 'crate') && (this.slipT += dt) > 1.5) { s.slip = true; g.tell(`${n.d.name} thinks the crate has slipped, and leaves it to the loadmaster.`); } if (s.slip || this.slipT > 0) return; } if ((this.missT += dt) > 1.2) { n.why = `${n.d.name} saw that the crate was not in its place`; n.goAlert(false); }
  }
  /** Head and body, after his own brain has had its turn: who is going stoops and sways on his feet, wide enough to be seen across the hold. */
  pose() { const n = this.n, s = this.s, t = this.g.time; if (n.dead || this.inside) return; /* the hand goes to the mask, with nothing in it */ if (this.key === 'firsthose') { const o = (n.model as unknown as { prop: THREE.Object3D | null }).prop; if (o) o.visible = false; } const st = this.stage, on = st === 'going' && n.state.pose !== 'sleep_chair' && n.state.pose !== 'sit' ? 1 : 0, q = n.model.group.rotation; this.tilt += (on - this.tilt) * 0.04; const j = (t - this.jerk) / 0.9; q.x = -0.17 * this.tilt + (j < 1 ? 0.34 * Math.sin(Math.PI * Math.sqrt(j)) : 0); q.z = Math.sin(t * 2.1) * 0.13 * this.tilt; if (j < 1) n.state.lookPitch = 0.75 * Math.sin(Math.PI * Math.sqrt(j)); else if (st === 'asleep') n.state.lookPitch = -0.9; else if (st === 'going') { const k = (t * 0.55) % 1; n.state.lookPitch = k < 0.82 ? -0.9 * Math.min(1, k / 0.45) : -0.1; } else if (s.waking) n.state.lookPitch = -0.9 * (s.waking / 14); else if (s.mask === 'none' && this.height > TIRED) { /* tired: he yawns, and his head goes down with it */ const k = (t * 0.14 + (this.id0 === 'orban' ? 0.4 : 0)) % 1; if (k < 0.3) n.state.lookPitch = -0.5 * Math.sin(k / 0.3 * Math.PI); } }
  /** What one hears of him before one sees him: every breath through the valve of the mask, and the hose that drags over the plate. */
  private hear(dt: number) {
    const g = this.g, n = this.n, s = this.s; if (n.dead || this.inside || (s.mask !== 'hose' && s.mask !== 'bottle')) return; const st = this.stage;
    if ((this.airT -= dt) <= 0) { this.airT = st === 'asleep' ? 6 : st === 'going' ? 1.2 : 3.4; const p = n.head(new THREE.Vector3()); g.sound('breath_strain', p, 5, { rate: 0.62, ref: 1.8, max: 13 }); g.sound('steam_burst', p, 0.05, { rate: 1.9, ref: 1.4, max: 11 }); }
    if (s.mask === 'hose' && n.state.speed > 0.25 && (this.dragT -= dt) <= 0) { this.dragT = 0.85; g.sound('rope_slide', n.pos, 1.3, { rate: 0.75, max: 15 }); }
  }
  private leaving = -99; private airT = 0; private dragT = 0; /** seconds since the hose last caught him */ get caught() { return this.g.time - this.jerk; }
  private tilt = 0; private taut = false; private jerk = -9;
  /** How full the bag on his chest is, 0..1: large and slow, small and quick, or very large and very slow. */
  bag() { const t = this.g.time, st = this.stage, w = (T: number) => 0.5 - 0.5 * Math.cos(t / T * Math.PI * 2); return st === 'asleep' ? 0.2 + 0.95 * w(8) : st === 'going' ? 0.05 + 0.2 * w(0.9) : 0.45 + 0.4 * w(4); }
}
