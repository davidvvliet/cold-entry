/** Everybody aboard but the two of the escort who walk the bay (men.ts): four on the flight deck, three in the crew rest, the loadmaster, the sick man at the rear door, the doctor in the cabin. */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Npc, Stop } from '../../actors/npc';
import type { CharacterLook } from '../../actors/characterModel';
import type { Air, Crewstate } from './air';
import { even } from './air';
import type { Load, Sand } from './load';
import type { Man } from './men';
import { ASLEEP, CALL, DECK, DON, LEVER, MASK, MD, NOD, PAWL, PILOT, RD, READ, RESTING, SEATS, SICK, SIT, SOCKETS, STATION, TAPS, THIN, TIRED, WINCH, phase, section } from './plan';

const Y = DECK.y, L = -1.6, R = 1.6, AFT = -90, FORE = 90;
export type Hand = 'arvay' | 'ulven' | 'paszek' | 'ekdal' | 'tessin' | 'jansa' | 'nygaard' | 'yelin' | 'wirth';
/** Those who fly her. Whoever kills one of them has killed himself. */ const FLY: Hand[] = ['arvay', 'ulven', 'paszek'];
const ROUND: Record<string, Stop[]> = {
  arvay: [{ p: [4.35, Y, PILOT], wait: 9999, pose: 'fly', yaw: FORE }], ulven: [{ p: [4.35, Y, -PILOT], wait: 9999, pose: 'fly', yaw: FORE }],
  paszek: [{ p: [5.65, Y, 1.12], wait: 9999, pose: 'panel', yaw: 180 }], ekdal: [{ p: [6.2, Y, -0.98], wait: 9999, pose: 'sit_desk', yaw: 0 }],
  /* he writes with his face to the door of the stair; when he telephones he looks at the wall */ tessin: [{ p: [10.42, Y, -0.6], wait: 32, pose: 'sit_desk', yaw: FORE }, { p: [10.5, Y, -0.3], wait: 18, pose: 'phone', yaw: 0 }],
  /* never the same length as his superior's round: the gaps have to meet */ jansa: [{ p: [11.0, Y, 1.02], wait: 46, pose: 'warm_hands', yaw: 180 }, { p: [9.1, Y, 0.9], wait: 12, pose: 'smoke', yaw: AFT }],
  /* a list at the front, now and then a round to the crate */ nygaard: [{ p: [12.4, 0, R], wait: 34, pose: 'clipboard', yaw: FORE }, { p: [16.8, 0, R], wait: 5, yaw: 0 }, { p: [24.95, 0, 1.0], wait: 7, yaw: 180, pose: 'warm_hands' }, { p: [16.8, 0, R], wait: 3, yaw: FORE }],
  yelin: [{ p: [SEATS.f[0], 0, SEATS.f[1]], wait: 9999, pose: 'sit', yaw: 180 }], wirth: [{ p: [19.3, 0, -0.45], wait: 9999, pose: 'sleep_chair', yaw: FORE }],
};
const UP: Stop[] = [{ p: [10.1, Y, 0.95], wait: 9999, pose: 'stand', yaw: AFT }];
/** As far as he gets when the middle door is down. */ const GATE: Stop[] = [{ p: [20.4, 0, L], wait: 9999, yaw: AFT }];
/** He takes mask and bottle from the locker beside the galley first. */ const LOCKER: Stop = { p: [11.0, Y, 1.02], wait: 12, pose: 'operate', yaw: 180 };
const GO: Record<string, Stop[]> = { /* along the walk on which Hadek is not */ valve: [LOCKER, { p: [21.9, 0, L], wait: 0.3, yaw: AFT }, { p: [32.5, 0, R], wait: 9999, yaw: AFT, pose: 'operate' }], ramp: [LOCKER, { p: [32.0, 0, 0.6], wait: 5, yaw: AFT }], trim: [LOCKER, { p: [27.4, 0, R], wait: 4, yaw: AFT }, { p: [32.0, 0, 0.6], wait: 5, yaw: AFT }], close: [LOCKER, { p: [21.9, 0, L], wait: 0.3, yaw: AFT }, { p: [34.75, 0, 1.5], wait: 9, yaw: 180, pose: 'operate' }, { p: [32.4, 0, -1.5], wait: 5, yaw: AFT, pose: 'operate' }, { p: [32.5, 0, R], wait: 9999, yaw: AFT, pose: 'operate' }], call: [LOCKER, { p: [12.7, 0, L], wait: 4, yaw: AFT }, { p: [23.4, 0, R], wait: 6, yaw: AFT }] };
const s0 = (r: Stop[]) => r[0] === LOCKER;
const LOOK: Record<Hand, [string, CharacterLook]> = {
  /* airmen, no fighters: in shirt-sleeves, with faces one can see. The co-pilot has the throttles at his left */ arvay: ['Arvay', { outfit: 'hostage_m', head: 'm2', wear: 'airman#0', face: 2, hat: false, weapon: 'none' }], ulven: ['Ulven', { outfit: 'hostage_m', head: 'm0', wear: 'airman#1', face: 0, left: true, hat: false, weapon: 'none' }], paszek: ['Paszek', { outfit: 'engineer', head: 'm1', wear: 'airman#3', face: 1, hat: false, weapon: 'none' }], ekdal: ['Ekdal', { outfit: 'hostage_m', head: 'm3', wear: 'airman#2', face: 1, hat: false, weapon: 'none' }],
  tessin: ['Lieutenant Tessin', { outfit: 'officer', face: 0, weapon: 'p1' }], jansa: ['Jansa', { outfit: 'engineer', face: 7, weapon: 'p1' }], nygaard: ['Nygaard', { outfit: 'winter', face: 8, weapon: 'p1' }], yelin: ['Yelin', { outfit: 'office_guard', face: 9, weapon: 'p1' }], wirth: ['Dr Wirth', { outfit: 'guest_f', face: 1, weapon: 'none' }],
};
/** the lamps on the engineer's panel */ export type Lamp = 'height' | 'ramp' | 'trim' | 'door';
export class Crew {
  n = {} as Record<Hand, Npc>; /** the engineer puts both halves back from his panel, and says so */ level: (say: string) => void = () => { /* set later */ };
  /** the sick man looks up */ looks = false; private t = 0; private sickT = 6; private rung0 = false; private rang = false; private doorT = 0; private tieT = 0; private goneT = 0; private spy: Partial<Record<Hand, number>> = {}; private callT = 0; private jam = 0;
  constructor(private g: Game, private air: Air, private load: Load, private sand: Sand, private men: Man[]) {
    LOCKER.wait = DON(g.skill); for (const id of Object.keys(ROUND) as Hand[]) {
      const [name, look] = LOOK[id], calm = !['tessin', 'jansa', 'nygaard', 'yelin'].includes(id); const n = this.n[id] = g.npc({ id, name, look, route: this.route(id), armed: !calm, passive: calm, radio: id === 'tessin' || id === 'nygaard', torch: id === 'nygaard', tag: calm ? 'ignore' : undefined, onDeath: FLY.includes(id) ? () => g.after(1.2, () => { if (!g.done) g.fail(`${name} was one of the three who fly her. Nobody holds her any more.`); }) : undefined }); n.model.group.rotation.order = 'YXZ';
    }
    g.on('shot', () => { this.awake = true; }); g.on('alarm', () => { this.awake = true; });
  }
  private awake = false;
  /** The sand stands in the crate's place, as high and under the same sheet: from the walkway nobody sees a difference. */ private get filled() { return this.c.sand.at === 'rail' && !this.c.sand.to; }
  get c() { return this.air.c; } get s(): Crewstate { return this.c.crew; }
  private route(id: Hand): Stop[] { const s = this.s; if (id === 'jansa' && s.sent) { const n = this.n.jansa; return this.c.mdT < 0.98 && n && n.pos.x < MD.x && (n.pos.y < 1.5 || n.d.route === GATE || (n.d.route === GO[s.sent] && n.stop > 0)) ? GATE : GO[s.sent]; } if (id === 'nygaard' && s.up) return UP; return ROUND[id]; }
  private send(id: Hand) { const n = this.n[id], r = this.route(id); if (n.d.route === r || n.dead) return; /* he has waited at the middle door: from there he goes on, mask and bottle he has */ const on = n.d.route === GATE && s0(r); n.d.route = r; n.stop = on ? 1 : 0; const q = n as unknown as { path: THREE.Vector3[]; calmPose: boolean }; q.path = []; q.calmPose = false; n.state.pose = 'stand'; }
  /** seconds until he looks up */ get lookIn() { const q = this.sickT; return phase(this.c.fly) === 'rough' || this.s.yelin > NOD || this.c.show ? Math.max(3, q) : Math.max(0, q); }
  asleep(id: Hand) { return this.s.asleep.includes(id); }
  /** He takes a bottle and goes down. False when there is nobody to send. */
  errand(what: Crewstate['sent'], say: string): boolean { const s = this.s, n = this.n.jansa; if (n.dead || s.sent || n.mode !== 'routine') return !!s.sent && !n.dead; s.sent = what; s.bottle = true; this.g.tell(say); this.send('jansa'); return true; }
  /** The engineer cannot bring the aft half down and knows why: the rear door stands open. That happens. Somebody goes with a bottle, puts the ramp up and shuts it. */
  close(): boolean {
    const g = this.g, s = this.s, n = this.n.jansa; if (s.sent === 'close') return !n.dead; if (n.dead || n.mode !== 'routine') return false; if (!s.sent) return this.errand('close', 'The aft half does not come down. The engineer: "Rear door is open. Jansa, bottle and mask: ramp up, door shut."'); s.sent = 'close'; this.callT = 0; this.jam = 0; g.tell('The telephone. The aft half does not come down: Jansa is to put the ramp up and shut the rear door.'); this.send('jansa'); return true;
  }
  step(dt: number) {
    const g = this.g, c = this.c, s = this.s; this.t += dt; const wild = this.awake || g.alarmed;
    this.sick(dt, wild); this.loadmaster(dt); this.mechanic(dt); this.rung(dt); this.phone(dt); if (!wild) this.lamps(dt);
    /* the flight deck has its work before it: whoever stands beside them or in their way they see */ for (const id of ['arvay', 'ulven', 'paszek', 'ekdal'] as Hand[]) { const n = this.n[id], p = g.player.head(new THREE.Vector3()); if (n.dead || g.alarmed || p.x > 7.5 || p.y < Y) { this.spy[id] = 0; continue; } const e = n.head(new THREE.Vector3()), v = p.clone().sub(e).setY(0), d = v.length(); v.normalize(); if (n.face(new THREE.Vector3()).dot(v) > 0.42 && g.level.physics.clear('sight', e, p) && (this.spy[id] = (this.spy[id] ?? 0) + dt * (d < 1.5 ? 2 : 1)) > 1.1) g.alarm(`${n.d.name} saw you on the flight deck`, g.player.pos.clone(), true); }
    /* the hatch over the crew rest stands open and the air runs out up there */ if (c.top > MASK.hadek && !this.rang) { this.rang = true; this.level('The masks fall out of the ceiling of the crew rest. The engineer sets both halves back to 2,400 m.'); } if (c.top < TIRED) this.rang = false;
  }
  /** Yelin at the rear door: his head between his knees, a cough, a look up, and down again. */
  private sick(dt: number, wild: boolean) {
    const g = this.g, c = this.c, s = this.s, n = this.n.yelin; if (n.dead) return; const [down, up] = SICK(g.skill), h = c.aft, air = h < THIN || c.cocks.f, was = this.looks;
    s.yelin = air ? Math.max(0, s.yelin - dt * 3) : Math.min(ASLEEP, s.yelin + dt * RESTING * 2 /* he has breathed badly all night */); if (s.yelin >= ASLEEP && !this.asleep('yelin')) { s.asleep.push('yelin'); n.mode = 'routine'; n.sus = 0; } if (this.asleep('yelin') && s.yelin < SIT) s.asleep = s.asleep.filter((q) => q !== 'yelin');
    const off = this.asleep('yelin'), low = phase(c.fly) === 'rough' || !!c.show || s.yelin > NOD; if (low) this.sickT = Math.max(this.sickT, 3); /* the first bell has worn him out: whoever watches Hadek out of the hole across from him gets a whole rest before he looks up for the first time */ if (c.show) this.rung0 = true; else if (this.rung0) { this.rung0 = false; this.sickT = down; } const old = this.sickT; this.sickT -= dt; if (old > 1.3 && this.sickT <= 1.3 && !off) g.sound('cough', n.head(new THREE.Vector3()), 0.9, { rate: 0.85, max: 16 }); if (this.sickT < -up) this.sickT = down;
    this.looks = !off && !low && this.sickT <= 0; const free = wild || n.mode !== 'routine'; n.d.passive = off || (!free && !this.looks); n.d.sight = off ? 0 : free ? 1 : 0.75; n.d.hearing = 0.35;
    /* the door beside him stands open; when they have telephoned about it he knows */ if (this.looks && !was) this.doorT = 0; if (this.looks && !c.show && s.sent !== 'close' && c.rdT > 0.25 && !g.alarmed && (this.doorT += dt) > 1.4) { n.d.passive = false; n.why = 'Yelin looked up and saw that the rear pressure door stood open'; n.goAlert(false); }
  }
  /** Nygaard ties what has come loose, and goes up when the air gets thin. */
  private loadmaster(dt: number) {
    const g = this.g, c = this.c, s = this.s, n = this.n.nygaard; if (n.dead) return; const h = c[section(n.pos)], above = n.pos.y > 1.5; s.nygaard = h < THIN ? Math.max(0, s.nygaard - dt * 3) : Math.min(ASLEEP, s.nygaard + dt); if (s.nygaard >= ASLEEP && !this.asleep('nygaard')) { s.asleep.push('nygaard'); n.mode = 'routine'; n.sus = 0; n.d.route = [{ p: n.pos.toArray() as [number, number, number], wait: 9999, pose: 'sleep_chair' }]; n.stop = 0; g.tell('Nygaard did not get to the stair. He sits down against the load.'); } if (this.asleep('nygaard') && s.nygaard < SIT) s.asleep = s.asleep.filter((q) => q !== 'nygaard');
    const off = this.asleep('nygaard'); n.d.passive = off; if (off) return; n.d.sight = s.nygaard > NOD || h > TIRED ? 0.5 : 0.9; n.d.speed = h > TIRED ? 1.7 : 1.15; const f = c.fore; if (!s.up && (c.show ? c.horn : f > (s.ring ? THIN : TIRED) /* he answers the call first, as long as the air lets him: his way to the stair leads round the cabin, past the middle door */)) s.up = true; else if (s.up && !c.show && f < TIRED - 400 && c.set.fore < 2) s.up = false; if (n.mode === 'routine') this.send('nygaard'); if (above || n.mode === 'alert' || g.alarmed || c.show) return;
    const e = n.head(new THREE.Vector3()), [x, z] = this.load.at(), d = Math.hypot(n.pos.x - x, n.pos.z - z), q = c.load; const sees = !this.load.out && d < 3.2 && g.level.physics.clear('sight', e, new THREE.Vector3(x, 1.2, z), 'crate');
    if (sees && !q.chains && !q.to && this.load.working === 0 && n.state.speed < 0.2) { if ((this.tieT += dt) > 4) { q.chains = true; this.tieT = 0; g.sound('chain_link', [x, 0.6, z], 1); g.tell('Nygaard finds the chains loose and tightens them again.'); } } else this.tieT = Math.max(0, this.tieT - dt);
    if (n.pos.x > 21.5 && x > RD.x - 1 && !this.filled && n.face(new THREE.Vector3()).x > -0.2 && (this.goneT += dt) > 1.4) { n.why = 'Nygaard found the place of the crate empty'; n.goAlert(false); }
  }
  /** Jansa on an errand, a bottle under his arm. */
  private mechanic(dt: number) {
    const g = this.g, c = this.c, s = this.s, n = this.n.jansa; if (n.dead) { if (s.sent) { this.callT += dt; if (this.callT > 40) { this.callT = 0; s.sent = ''; this.level('Jansa does not come back. The engineer sets both halves back to 2,400 m from his panel.'); } } return; }
    n.d.speed = s.sent ? 1.7 : 1.15; n.d.sight = s.sent ? 0.85 : 0.8; if (n.mode === 'routine') this.send('jansa'); if (!s.sent || n.mode !== 'routine') return; const still = (n as unknown as { calmPose: boolean }).calmPose, x = n.pos.x, low = n.pos.y < 1;
    /* the middle door is down before him */ if (low && x > 19.4 && x < MD.x && c.mdT < 0.98) { /* it is on its way up: he waits, a second pull would send it down again */ if (c.md) return; /* let down from above, the pawl on its drum holds it: somebody has to crawl up there and knock it out */ if (c.pawl) { if (!this.jam) g.tell('Jansa pulls at the middle door. The catch on the drum has dropped in. The engineer sends Ekdal into the crawl over the bay.'); /* whoever is aft of the door hears him at it, and knows that there is not much time left */ if (Math.floor((this.jam + dt) / 5) !== Math.floor(this.jam / 5) || !this.jam) g.sound('door_locked', [MD.x, 1.3, -1.4], 1, { max: 30 }); if ((this.jam += dt) > PAWL) { this.jam = 0; c.pawl = false; g.sound('chain_link', WINCH, 1); } return; } if (even(c, 'md')) this.air.door('md', true); else if (s.sent === 'close') { /* the fore half goes up to the height of the aft one, or nobody gets through: the bell, and everybody forward on his hose */ if (c.set.fore < 3) { this.air.turn('fore', 3); g.tell('Jansa stands before the middle door. The engineer lets the fore half climb until it moves. Masks on.'); } } else if ((this.jam += dt) > 18) /* he knocks, he shouts, he goes to the telephone */ { this.jam = 0; s.sent = ''; this.level('Jansa stands before the middle door and it does not move. The engineer sets both halves back to 2,400 m.'); return; } } else this.jam = 0;
    /* somebody has shut it meanwhile, and the engineer sees his needle move */ if (s.sent === 'close' && !c.rd && c.rdT === 0 && x < MD.x) { s.sent = ''; this.level('The rear door is shut after all. The engineer brings both halves down to 2,400 m, and Jansa goes back.'); return; }
    /* after the drop an open door is a thing to shut. Before it nobody has a reason to have opened it */ if (low && x > 24 && c.rdT > 0.3 && s.sent !== 'close' && c.out) { this.close(); return; }
    if (low && x > 24 && c.rdT > 0.3 && s.sent !== 'close' && g.level.physics.clear('sight', n.head(new THREE.Vector3()), new THREE.Vector3(RD.x, 1.5, 0.9), 'crate')) { n.why = 'Jansa found the rear pressure door standing open'; s.sent = ''; n.goAlert(false); return; }
    if (low && x > 24.5 && (this.load.at()[0] > RD.x - 1 || this.load.out) && !this.filled) { n.why = 'Jansa found the place of the crate empty'; s.sent = ''; n.goAlert(false); return; }
    if (!still || n.d.route === GATE) { if (s.sent === 'close') this.callT = 0; return; }
    if (s.sent === 'close') { this.callT += dt; if (n.stop === 2) { if (this.callT > 1.6 && c.rampDown) { c.rampDown = false; g.sound('hoist_release', LEVER, 0.8, { rate: 0.6 }); g.tell('Jansa puts the ramp up.'); } } else if (n.stop === 3) { if (c.rd && c.ramp === 0 && n.wait < 3) this.air.door('rd', true); } else if (n.stop === 4) { if (c.rd) { n.stop = 3; n.wait = 5; return; } if (this.callT < 3) return; s.sent = ''; this.callT = 0; this.air.turn('aft', 1); this.air.turn('fore', 1); c.high = 0; g.tell('Rear door shut, ramp up. Both halves go down to 2,400 m.'); } if (n.stop !== 2 && n.stop !== 4) this.callT = 0; return; }
    if (s.sent === 'valve') { if (n.stop < GO.valve.length - 1) return; if ((this.callT += dt) < 4) return; this.callT = 0; s.sent = ''; const again = c.opened > 1; this.air.turn('aft', 1); this.air.turn('fore', 1); if (again) { n.why = 'Jansa found the valve open for the second time'; n.goAlert(false); } else g.note('Both halves are set to 2,400 m again. They will not believe in ice a second time.'); }
    else if (n.stop === GO[s.sent].length - 1 && n.wait < 1) s.sent = '';
  }
  /** Tessin calls the bay. If nobody there can answer, somebody goes and looks. */
  /** The forward station: it rings until somebody is there, and when nobody speaks they hang up and go back. */
  private rung(dt: number) {
    const g = this.g, s = this.s; if (!((s.ring ?? 0) > 0)) return; const was = s.ring!, there = this.men.some((m) => !m.n.dead && !m.inside && m.n.pos.x < 15 && m.n.mode === 'routine'); s.ring = Math.max(0, was - dt); if (g.alarmed) s.ring = 0; if (!there && Math.floor(was / 3) !== Math.floor(s.ring / 3)) { g.sound('phone_ring', STATION, 0.9, { max: 60 }); /* and small in the button itself, so that he knows down there that it rings */ g.sound('phone_ring', CALL, 0.16, { max: 7, rate: 1.25 }); }
    /* the loadmaster too, whose list hangs beside it: he goes there, or stays there, and begins no round to the crate while it lasts */ const n = this.n.nygaard, q = n as unknown as { calmPose: boolean; path: unknown[]; wait: number }; if (s.ring && !n.dead && n.mode === 'routine' && !this.asleep('nygaard') && n.pos.y < 1.5 && (n.d.route[0]?.p as number[] | undefined)?.[0] === 12.4) { if (n.stop !== 0) { n.stop = 0; q.path = []; q.calmPose = false; } else if (q.calmPose) q.wait = Math.max(q.wait, s.ring + 2); }
    if (!s.ring) { g.sound('radio_squelch', STATION, 0.8, { max: 40 }); }
  }
  private phoneT = 0; private phone(dt: number) {
    const g = this.g, n = this.n.tessin; if (n.dead || n.mode !== 'routine' || this.c.show || g.alarmed || n.stop !== 1 || !(n as unknown as { calmPose: boolean }).calmPose) { this.phoneT = 0; return; } const was = this.phoneT; this.phoneT += dt; if (was < 1 && this.phoneT >= 1) g.sound('phone_ring', [11.6, 1.4, -1.0], 0.5, { max: 40 }); if (was < 9 && this.phoneT >= 9 && !this.men.some((m) => !m.n.dead && !m.inside && m.stage !== 'asleep' && m.stage !== 'going') && (this.n.nygaard.dead || this.n.nygaard.pos.y > 1.5 || this.asleep('nygaard'))) this.errand('call', 'Nobody in the bay answers the telephone. Tessin sends Jansa down.');
  }
  /** Three lamps on the engineer's panel. He reads them when he has the time. */
  private lit0: Record<'ramp' | 'trim', number> = { ramp: 0, trim: 0 };
  private lamps(dt: number) {
    const g = this.g, c = this.c, s = this.s; if (c.show || this.n.paszek.dead) return; const on = this.lit(); s.lamps = s.lamps.filter((q) => (on as string[]).includes(q)); /* a lamp that has only just come on he taps with his finger first: ramp and crate take half a minute at best, and nobody shall lose that to a throw of the dice */ for (const q of ['ramp', 'trim'] as const) { if (!on.includes(q)) this.lit0[q] = 0; else if (!this.lit0[q]) { this.lit0[q] = 1; s.read = Math.max(s.read, TAPS); } } if ((s.read -= dt) > 0) return; s.read = READ(g.skill); for (const q of on) if (!s.lamps.includes(q) && q !== 'height' && q !== 'door') { if (this.errand(q as 'ramp' | 'trim', q === 'ramp' ? 'RAMP UNLOCKED. Paszek reads the lamp and sends Jansa down to look.' : 'TRIM. The weight is in the wrong place. Paszek sends Jansa down to look.')) s.lamps.push(q); }
  }
  lit(): Lamp[] { const c = this.c, r: Lamp[] = []; /* a hatch to the night stands open: he sees it burn, and as long as the air holds he sends nobody for it */ if (c.hatch || c.h.lo || c.h.ro) r.push('door'); if (c.horn) r.push('height'); if (c.ramp > 0.02 && !c.fuse) r.push('ramp'); /* the crate behind the wing, or gone and no sand in its place */ if ((c.out ? c.sand.at !== 'rail' : c.load.at === 'tail' || c.load.to === 'tail')) r.push('trim'); return r; }
  pose() { const n = this.n.yelin, t = this.g.time; if (!n.dead && n.mode === 'routine') n.state.lookPitch = this.asleep('yelin') ? -0.95 : this.looks ? 0.05 : -0.85 + Math.sin(t * 1.3) * 0.05; if (this.asleep('nygaard')) this.n.nygaard.state.lookPitch = -0.9; }
}
