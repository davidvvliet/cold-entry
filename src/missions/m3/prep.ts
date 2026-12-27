/**
 * What a patient man can arrange before the first shot. Nothing here is needed; each thing makes one plan safer.
 *   THE HOUSE TELEPHONE  tap a number, wait: it rings in the telex room, the study, the front hall or beside the man who sleeps.
 *                        Whoever answers stands with his back to the room, and nobody hears much while it rings.
 *   THE SUPPER TRAY      send it up in the dumb waiter: one man of the pair whose turn it is comes to the pantry for it.
 *   THE NIGHT MAN        Varney does not always sleep by the mains board.
 * What is where is drawn once per attempt and kept in the save.
 */
import * as THREE from 'three';
import { DT, type Game } from '../../game';
import type { Npc, Stop } from '../../actors/npc';
import type { V3 } from '../../core/mesh';
import type { Siege } from './siege';
import { F, B } from './house';

export type Bed = 'boiler' | 'kitchen' | 'dining'; export type Line = 'telex' | 'study' | 'hall' | 'night'; type Turn = 'ball' | 'telex' | 'study';
interface Errand { who: string; stop: number }
export interface PrepState {
  bed: Bed; lines: Line[]; card: number; turn: Turn; tray: 0 | 1 | 2 | 3 | 4; card_read: boolean; list_read: boolean;
  dial: number; dialT: number; call: ({ to: Line; t: number; talk: number } & Partial<Errand>) | null; called: Line[]; fetch: (Errand & { t: number }) | null; /** he went for the tray and will not come back */ late: string;
}
const pick = <T>(l: readonly T[]) => l[(Math.random() * l.length) | 0];
export function draw(expert: boolean): PrepState {
  const l: Line[] = ['telex', 'study', 'hall', 'night'], lines: Line[] = []; while (l.length) lines.push(l.splice((Math.random() * l.length) | 0, 1)[0]);
  return { bed: pick(expert ? ['boiler', 'kitchen', 'dining'] as const : ['boiler', 'dining'] as const), lines, card: expert ? (Math.random() * 4) | 0 : (Math.random() * 2) | 0, turn: pick(expert ? ['ball', 'telex', 'study'] as const : ['ball', 'telex'] as const), tray: 0, card_read: false, list_read: false, dial: 0, dialT: 0, call: null, called: [], fetch: null, late: '' };
}
/** Where Varney sleeps and where he stands to answer the call. */
export const BEDS: Record<Bed, { at: V3; yaw: number; up: V3 | string; upYaw: number; name: string }> = {
  boiler: { at: [20.65, B, 7.85], yaw: -70, up: 'varney2', upYaw: 0, name: 'the boiler room' }, kitchen: { at: [16.6, B, 9.85], yaw: 0, up: 'varney4', upYaw: 0, name: 'the kitchen' }, dining: { at: [11.55, 0, 6.95], yaw: 0, up: [13.0, 0, 10.0], upYaw: 180, name: 'the dining room' },
};
/** Where the number card may lie, on whatever stands there. Hard uses the first two. */
export const CARDS: { p: V3; room: string; yaw?: number }[] = [{ p: [15.8, 1.3, 5.56], room: 'pantry', yaw: 82 }, { p: [16.45, F + 1.3, 6.75], room: 'linen room' }, { p: [10.45, F + 0.9, 4.1], room: 'bedroom' }, { p: [16.6, B + 1.2, 4.96], room: 'kitchen', yaw: 82 }];
export const PHONES: Record<string, V3> = { closet: [25.12, F + 0.9, 12.4], kitchen: [14.42, B + 1.3, 3.1], pantry: [14.78, 1.3, 5.55] };
export const RING: Record<Exclude<Line, 'night'>, V3> = { telex: [21.88, 0.78, 15.85], study: [25.1, F + 0.82, 17.9], hall: [12.24, 0.9, 18.55] };
const ANSWER: Record<Exclude<Line, 'night'>, { p: V3; yaw: number; who: string[] }> = { telex: { p: [22.3, 0, 16.5], yaw: 110, who: ['stroud', 'pike'] }, study: { p: [24.42, F, 18.0], yaw: -90, who: ['lomax'] }, hall: { p: [12.95, 0, 18.5], yaw: 90, who: ['dace'] } };
const FETCH: Record<Turn, string> = { ball: 'tull', telex: 'pike', study: 'lomax' }, HATCH: V3 = [16.7, 0, 2.05], WHERE: Record<Exclude<Line, 'night'>, string> = { telex: 'telex room', study: 'study', hall: 'front hall' };
/** Seconds from the last tap to the first ring, from the first ring to the man getting up, how long he listens. */
const CONNECT = 2, NOTICE = 4, TALK = 13;

export class Prep {
  st: PrepState; private bell: ReturnType<Game['loop']> | null = null; private routes = new Map<string, { r: Stop[]; stop: number }>(); trayAt: V3 = [15.58, B + 0.79, 4.94];
  constructor(private g: Game, private s: Siege) { this.st = s.s.prep; }

  // ---- a man sent somewhere, and back to where he was in his round
  private send(id: string, stops: Stop[], done: () => void, from?: number) {
    const n = this.g.get(id)!, i = n as unknown as { calmPose: boolean }; if (this.routes.has(id)) this.back(id); const r = n.d.route, stop = from ?? n.stop % r.length; this.routes.set(id, { r, stop });
    n.d.route = [...stops, { p: r[stop].p, wait: 0.05, on: () => { this.back(id); done(); } }]; n.stop = 0; i.calmPose = false; if (n.mode === 'routine') n.state.pose = 'stand'; return stop;
  }
  private back(id: string) { const q = this.routes.get(id); if (!q) return; this.routes.delete(id); const n = this.g.get(id)!; if (n.dead) return; n.d.route = q.r; n.stop = q.stop; (n as unknown as { calmPose: boolean }).calmPose = false; }
  /** Something more important: he drops the telephone or forgets the tray. */
  drop(id: string) { if (this.st.call?.who === id) { this.st.call = null; this.quiet(); } if (this.st.fetch?.who === id) this.st.fetch = null; this.back(id); }
  busy(id: string) { return this.routes.has(id); }
  /** The printer and the telephone share one line: it does not chatter while somebody rings the telex room. */
  get line() { const p = this.st; return p.dialT > 0 || p.call?.to === 'telex'; }
  get idle() { const p = this.st; return !p.call && !p.fetch && !p.dialT && !p.late; }

  // ---- the telephone
  tap() { const p = this.st; if (p.call) return; p.dial = Math.min(4, p.dial + 1); p.dialT = CONNECT; this.g.sound('safe_dial', undefined, 0.7, { rate: 1 + p.dial * 0.05 }); }
  private where(to: Line): V3 { return to === 'night' ? [BEDS[this.st.bed].at[0] + 0.6, BEDS[this.st.bed].at[1] + 0.5, BEDS[this.st.bed].at[2]] : RING[to]; }
  private ring() { this.bell?.stop(); this.bell = this.g.loop('phone_ring', this.where(this.st.call!.to), 1, { r: 30, bus: 'sfx' }); }
  private quiet() { this.bell?.stop(); this.bell = null; }
  private free(id: string) { const n = this.g.get(id)!, m = this.s.mate(id); return n.alive && n.mode === 'routine' && !n.frozen && !this.s.counts.has(id) && this.s.s.dark <= 0 && !this.s.s.order && this.s.s.search?.who !== id && !this.routes.has(id) && (!m || m.alive); }
  private phone(dt: number) {
    const g = this.g, p = this.st; if (p.dialT > 0) { p.dialT -= dt; if (p.dialT <= 0) { p.dialT = 0; p.call = { to: p.lines[p.dial - 1], t: 0, talk: 0 }; p.dial = 0; this.s.log(`telephone rings: ${p.call.to}`); this.ring(); } }
    const c = p.call; if (!c) return; const t0 = c.t; c.t += dt;
    if (c.who) { const n = g.get(c.who)!; if (n.dead || n.mode === 'alert' || this.s.counts.has(c.who)) { this.drop(c.who); return; } if (c.t > 45) this.drop(c.who); return; }
    if (t0 <= NOTICE && c.t > NOTICE && !p.called.includes(c.to)) {
      if (c.to === 'night') { p.called.push('night'); this.s.varneyUp = true; const v = g.get('varney')!; if (v.alive) { this.s.call(v, 'guard_notice', 1.2); v.wary = 1; } g.after(3, () => this.quiet()); g.after(40, () => { if (!this.s.calling) this.s.varneyUp = false; }); p.call = null; return; }
      const id = ANSWER[c.to].who.find((q) => this.free(q)); if (id) { p.called.push(c.to); c.who = id; c.stop = this.answer(id, c.to); }
    }
    if (c.t > 12 && !c.who) { this.quiet(); p.call = null; } // nobody picks it up twice
  }
  private answer(id: string, to: Exclude<Line, 'night'>, from?: number) {
    const g = this.g, a = ANSWER[to], n = g.get(id)!, m = this.s.mate(id);
    return this.send(id, [{ p: a.p, yaw: a.yaw, wait: TALK, pose: 'phone', on: () => { this.quiet(); this.s.log(`${id} answers`); const c = this.st.call; if (c) c.talk = 1; this.s.call(n, 'guard_idle', 1.1); g.after(4, () => { if (this.st.call?.who === id) this.s.call(n, 'guard_notice', 1.1); }); if (m?.alive) (m as unknown as { turnLook(q: THREE.Vector3): void }).turnLook(new THREE.Vector3(...RING[to])); } }], () => { this.st.call = null; n.wary = Math.max(n.wary, 0.6); this.s.log(`${id} hangs up`); }, from);
  }

  // ---- the tray
  private supper(dt: number) {
    const g = this.g, p = this.st, s = this.s; if (p.tray === 2 && s.s.lift === 1 && s.at(1)) { p.tray = 3; g.sound('elevator_ding', [16.7, 1.5, 1.3], 1.3, { rate: 1.25 }); this.s.log('the pantry bell'); g.after(2.5, () => this.come()); }
    const f = p.fetch; if (!f) return; f.t += dt; const n = g.get(f.who)!; if (n.dead) { this.back(f.who); p.fetch = null; const m = s.mate(f.who); if (m?.alive) p.late = f.who; return; } if (n.mode === 'alert' || f.t > 150) { this.drop(f.who); }
  }
  private come() { const id = FETCH[this.st.turn]; if (this.st.tray !== 3 || !this.free(id)) return; this.st.fetch = { who: id, stop: 0, t: 0 }; this.st.fetch.stop = this.fetch(id); this.s.call(this.g.get(id)!, 'guard_idle', 1.3); this.s.log(`${id} goes for the tray`); }
  private fetch(id: string, from?: number) { return this.send(id, [{ p: HATCH, yaw: 0, wait: 8, pose: 'operate', on: () => { if (this.st.tray === 3) { this.st.tray = 4; this.g.level.removeDyn('tray'); this.g.sound('glass_clink', HATCH, 0.8); } this.s.log(`${id} at the hatch`); } }], () => { this.st.fetch = null; this.s.log(`${id} is back`); }, from); }

  /** 0..1: how much the bell or the talk on the line covers noises made near it. */
  mask(at: THREE.Vector3) { const c = this.st.call; if (!c || c.to === 'night') return 0; const r = this.where(c.to); if (Math.abs(at.y - r[1]) > 3.4 || Math.hypot(at.x - r[0], at.z - r[2]) > 9) return 0; return c.talk ? 0.4 : 0.75; }
  /** From a save. */
  resume() { const p = this.st, c = p.call, f = p.fetch; if (c) { if (!c.talk) this.ring(); if (c.who && c.to !== 'night') this.answer(c.who, c.to, c.stop); } if (f) this.fetch(f.who, f.stop); if (p.tray === 3 && !f && !p.late) this.g.after(1, () => this.come()); }
  step() { this.phone(DT); this.supper(DT); }

  things() {
    const g = this.g, p = this.st, s = this.s, on = (id: string, prop: string, q: V3, yaw: number, o?: Record<string, unknown>): V3 => { const f = g.level.physics.floor(new THREE.Vector3(...q), 0.05, 1.4), at: V3 = [q[0], (f?.y ?? q[1]) + 0.004, q[2]]; g.level.addDyn(id, prop, at, yaw, o, false); return at; };
    for (const [k, q] of Object.entries(PHONES)) { const at = on('phone_' + k, 'telephone', q, k === 'closet' ? 200 : 20); PHONES[k] = at; g.interact({ id: 'phone_' + k, word: 'dial one digit', pos: [at[0], at[1] + 0.07, at[2]], r: 0.3, once: false, noise: 0.8, when: () => !p.call, use: () => this.tap() }); }
    g.level.addDyn('phone_telex', 'telephone', [RING.telex[0], 0.745, RING.telex[2]], 70, undefined, false);
    const bed = BEDS[p.bed]; if (p.bed !== 'boiler') g.level.addDyn('bed', 'm3_chair', bed.at, bed.yaw + 180, { nocol: true }, false); if (p.bed !== 'kitchen') on('phone_night', 'telephone', p.bed === 'boiler' ? [20.42, B + 1.0, 7.1] : [12.2, 0.4, 7.2], 70);
    if (!p.card_read) { const c = on('numbers', 'clipboard', CARDS[p.card].p, CARDS[p.card].yaw ?? 24); g.interact({ id: 'numbers', word: 'read the telephone card', pos: [c[0], c[1] + 0.03, c[2]], r: 0.35, sound: 'paper', use: () => { p.card_read = true; g.level.removeDyn('numbers'); g.note(`House telephone. ${p.lines.map((l, i) => `${i + 1}: ${l === 'night' ? bed.name.replace('the ', '') + ' (Varney)' : WHERE[l]}`).join('. ')}. Tap as often as the number says, then wait. Nobody answers twice.`); } }); }
    if (!p.list_read) { const c = on('list', 'clipboard', [16.3, B + 1.2, 1.42], -12); g.interact({ id: 'list', word: 'read the supper list', pos: [c[0], c[1] + 0.03, c[2]], r: 0.3, sound: 'paper', use: () => { p.list_read = true; g.level.removeDyn('list'); g.note(`Supper list. Next: ${p.turn === 'ball' ? 'ballroom, Tull' : p.turn === 'telex' ? 'telex room, Pike' : 'study, Lomax'} comes for it. Missed in under a minute. Varney sleeps in ${bed.name}.`); } }); }
    if (p.tray === 0) this.trayAt = on('tray', 'decanter_tray', [this.trayAt[0], B + 1.2, this.trayAt[2]], 0); else if (p.tray === 2 || p.tray === 3) g.level.addDyn('tray', 'decanter_tray', [16.7, 0.8, 0.5], 0, undefined, false);
    g.interact({ id: 'tray', word: 'take the tray', pos: [this.trayAt[0], this.trayAt[1] + 0.08, this.trayAt[2]], r: 0.35, sound: 'glass_clink', noise: 2, when: () => p.tray === 0, use: () => { p.tray = 1; g.level.removeDyn('tray'); } });
    g.interact({ id: 'load', word: () => (p.tray === 1 ? 'put the tray in' : 'send it up'), pos: [16.7, B + 1.2, 1.0], r: 0.45, once: false, noise: 1.5, when: () => s.s.lift === 0 && s.at(0) && (p.tray === 1 || p.tray === 2) && !s.inCar(), use: () => { if (p.tray === 1) { p.tray = 2; g.sound('glass_clink', [16.7, B + 1, 0.6], 0.8); g.level.addDyn('tray', 'decanter_tray', [16.7, B + 0.8, 0.5], 0, undefined, false); } else { g.sound('rope_slide', undefined, 0.8); s.s.lift = 1; } } });
    g.every(DT, () => { if (p.tray === 2 || p.tray === 3) { const t = g.level.dyn.tray, c = g.level.dyn.lift; if (t && c) { t.position.y = c.position.y + 0.01; t.updateMatrixWorld(true); } } }, 0);
    // he can be heard before he is seen
    g.every(3.7, () => { const v = g.get('varney')!; if (v.alive && v.state.pose === 'sleep_chair') g.sound('breath_calm', v.head(new THREE.Vector3()), 1.5, { rate: 0.62, bus: 'voice', ref: 2 }); });
  }
}
