/** THE CHECK-IN: people and rules. State lives in g.vars so the checkpoint can keep it. */
import { nextRound } from './end';
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Npc, Stop } from '../../actors/npc';
import type { V3 } from '../../core/mesh';
import { rng } from '../../core/rng';
import { dynBox } from '../../world/physics';
import { holdStill } from '../../core/psmaterial';
import { MAINS } from './light';
import { LIFT, GY, ROOF } from './shell';
import { goalLight, goalMarks } from './goal';
import { PLANT } from './plant';
import { dutySheet, floorSign } from './signs';

export const MEN = ['weiss', 'kessler', 'dorn', 'ruhl', 'adler'] as const; export type Man = (typeof MEN)[number];
export const NAME: Record<string, string> = { weiss: 'Weiss', kessler: 'Kessler', dorn: 'Dorn', ruhl: 'Ruhl', adler: 'Adler', brandt: 'Brandt', hoff: 'Hoff', lenz: 'Lenz', maurer: 'Maurer', falk: 'Falk' };
/** What the five tunes sound like, note by note: up, down, same. */
const SHAPE = ['', '/ / / /  climbs', '\\ \\ \\ \\  falls', '/ \\ / \\  see-saws', '– \\ – \\  steps down', '– – / /  knocks, then climbs'];

export interface Vars {
  order: Man[]; /** Normal: men control has stopped calling, after a search for them */ given?: Man[]; tune: Record<Man, number>; /** whose radio the player carries */ radio: Man | null; mistakes: number; sheet: boolean; combo: boolean; dials: number;
  ledger: 'safe' | 'hand' | 'desk' | 'done' | 'back'; pages: number; key: boolean; round: number; missed: number; sent: string | null; down: boolean; /** which checkpoints he has had, a bit each: ledger 1, film 2, key 4 */ saved: number; blind: boolean; /** the player has stopped the fan of the air plant */ still?: boolean; /** Normal: what he has been told about the radio, once each */ said?: string[];
}
export interface Radio { /** time the current round began */ t0: number; next: number; i: number; phase: 'quiet' | 'call' | 'wait' | 'repeat'; man: Man | null; at: number; /** the player may answer until */ open: number; answered: boolean; period: number; coffee: boolean }
export interface Lift { state: 'away' | 'coming' | 'open' | 'closing' | 'ride' | 'below'; t: number; gap: number; gapG: number }
export interface M1 { v: Vars; r: Radio; lift: Lift; /** calls made on the house telephone */ phone: { calls: number }; /** Something is wrong on the floor and Brandt hears of it: he stays at his set and calls his round at once. Whoever wants to tell him (a man who runs to the control room or to a telephone) calls this. */ report(): void; /** the third blind of the control room is down */ blind: { down: boolean }; /** the bell has brought Ruhl and he is searching */ bell: { on: boolean }; car: { x: number; z: number; yaw: number; stage: number; lights: boolean; speed: number } }
/** Live mission objects, for the bot and for debugging. */
export const live: { m: M1 | null } = { m: null };

export function rules(g: Game) {
  const X = g.skill.expert, first = g.vars.order === undefined;
  if (first) {
    const order = [...MEN], tunes = [1, 2, 3, 4, 5], mix = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } };
    if (X) { mix(order); mix(tunes); }
    Object.assign(g.vars, { order, tune: Object.fromEntries(MEN.map((q, i) => [q, tunes[i]])) as Record<Man, number>, radio: null, mistakes: 0, sheet: false, combo: false, dials: 0, ledger: 'safe', pages: 0, key: false, round: 0, missed: 0, sent: null, down: false, saved: 0, blind: false } satisfies Vars);
  }
  const r: Radio = { t0: 0, next: g.time + 22, i: 0, phase: 'quiet', man: null, at: 0, open: 0, answered: false, period: X ? 60 : 80, coffee: false };
  const lift: Lift = { state: 'away', t: 0, gap: 0, gapG: 0 }, car = { x: -12.4, z: 30, yaw: 0, stage: 0, lights: false, speed: 0 };
  const m: M1 = { get v() { return g.vars as unknown as Vars; }, r, lift, car, phone: { calls: 0 }, report: () => reportToBrandt(), blind: { down: false }, bell: { on: false } }; live.m = m;
  const L = g.level, pl = g.player, P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), tmp = new THREE.Vector3();
  const alive = (id: string) => { const n = g.get(id); return !!n && n.alive; };

  // ---- notebook ---------------------------------------------------------------------------------
  g.objective('ledger', 'Photograph three pages of the ledger. It is in the director\'s safe, north-west corner.');
  g.objective('out', 'Leave through the garage. The goods lift needs a key: one hangs in the control room in the south, the guard Adler has another, in the lobby on the east side.');
  g.objective('quiet', 'No alarm. Control must hear every man, every round.');
  const notes = (rustle = true) => {
    const v = m.v, n: string[] = [];
    if (v.radio) n.push(`I carry ${NAME[v.radio]}'s radio. When HIS tune plays: {use}.${v.sheet ? ` It ${SHAPE[v.tune[v.radio]].split('  ')[1]}.` : ''}`); if (v.combo && v.ledger === 'safe') n.push('Behind the photograph: 14 - 62 - 31'); if (v.mistakes) n.push('I answered the wrong tune. Once more and it is the alarm.');
    /* what is done with goes: down in the garage nobody calls, and with the key in his pocket the control room is no longer his business */
    if (v.down) n.length = 0; else if (v.sheet) n.push(v.order.map((q, i) => `${i + 1}\u00a0${NAME[q]}\u00a0${SHAPE[v.tune[q]].split('  ')[0].replace(/ /g, '')}`).join('   '), 'Two calls without an answer: alarm.', ...(v.key ? [] : ['Coffee for control: Hoff, after every round.', 'House telephone: store to control. Whoever sits idle there walks to the wall set.']), ...(v.ledger === 'safe' && !v.combo ? ['Under the sheet, in a secretary\'s hand: "The director cannot remember numbers. He writes them down. Please do not tidy his desk."'] : [])); else n.push('Control calls five men by tune. Two calls without an answer: alarm.', ...(v.pages >= 3 ? [] : ['A duty sheet with the tunes hangs in the staff room.']));
    if (v.ledger === 'safe' && !v.combo) n.push('Another way in: window cleaners\' cradle, north edge of the roof. The ledge below runs west to the suite. One window stands open. {jump} climbs.');
    if (v.key && !v.down) n.push('Lift key: got it.', 'The lift bell carries. If the guard Ruhl is in the goods lobby he looks into the cabin, finds it empty, and then searches the corners.'); else if (!v.key) n.push('Lift key: on the board in the control room (south, where the duct ends), or on the belt of the guard Adler (lobby, east side).');
    g.notebook.notes = n.reverse(); /* the page puts the last one on top */ g.notebook.dirty = true; if (rustle && !g.restoring && g.time > 0) g.sound('paper', undefined, 0.5);
  }; notes(false);

  // Dorn at the washbasin: while the tap runs he hears very little
  let tap = 0; const TAP: V3 = [18.75, 0.95, 14.9], wash = () => { tap = g.time + 9; const h = g.sound('amb_rain_heavy', TAP, 0.75, { loop: true, rate: 1.35, ref: 1.6 }); g.every(0.2, () => { if (tap > 0 && (g.time > tap || !alive('dorn'))) { tap = 0; h.stop(0.15); } }); };

  // ---- people -----------------------------------------------------------------------------------
  const S = (p: string, wait = 0, o: Partial<Stop> = {}): Stop => ({ p, wait, ...o });
  // Ruhl looks for the key while he stands in the goods lobby: whoever is in the control room hears it at the door, five seconds before it opens
  const keys = () => { g.after(5.5, () => { const n = g.get('ruhl')!; if (n.alive && n.mode === 'routine') g.sound('key_jingle', [32.4, 1.1, 28.2], 0.8); }); };
  const guard = (id: string, route: Stop[], o: Record<string, unknown> = {}, look: Record<string, unknown> = {}) => g.npc({ id, name: NAME[id], look: { outfit: 'office_guard', weapon: 'p1', seed: id.length * 97 + id.charCodeAt(0), ...look }, route, ...o } as never);
  guard('dorn', [S('d_table', 20, { pose: 'sit_desk' }), S('d_coffee', 7, { pose: 'drink' }), S('d_urinal', 10, { pose: 'piss' }), S('d_basin', 9, { on: () => wash() })], {}, { face: 1, build: 1.08 });
  guard('kessler', [S('k_window', 14, { pose: 'smoke' }), S('k_listen', 5), S('k_glass', 6), S('k_east', 5), S('k_glass', 4), S('k_west', 6), S('k_window', 12, { pose: 'smoke' }), S('k_suite', 5), S('k_glass', 5), S('k_east', 5), S('k_west', 5)], { start: 3 }, { face: 2 });
  guard('weiss', [S('w_south', 9), S('w_east', 6), S('w_mid', 3), S('w_shelf', 7, { pose: 'read' }), S('w_arch', 3), S('w_mid', 2)], { torch: true, start: 1 }, { face: 3, torch: true, build: 0.96 });
  guard('ruhl', [S('r_tapes', 13, { pose: 'clipboard' }), S('r_racks', 6), S('r_goods', 8, { on: () => keys() }), S('r_west', 6)], { torch: true, start: 0 }, { face: 4, torch: true });
  guard('adler', [S('a_desk', 26, { pose: 'sit_desk' }), S('a_lifts', 6), S('a_north', 8), S('a_desk', 20, { pose: 'sit_desk' }), S('a_south', 7)], { start: 0 }, { face: 5, hat: true, build: 1.05 });
  guard('brandt', [S('c_brandt', 9999, { pose: 'radio' })], { radio: true }, { outfit: 'officer', face: 0, weapon: 'mp5' });
  guard('hoff', [S('c_hoff', 9999, { pose: 'sit_desk', until: () => r.coffee }), S('h_coffee', 12, { pose: 'drink', on: () => { r.coffee = false; } })], { leaves: true }, { face: 3, weapon: 'mp5' });
  guard('lenz', [S('g_booth', 9999, { pose: 'sit_desk' })], { radio: true }, { face: 1, hat: true });
  guard('maurer', [S('g_m1', 7), S('g_m2', 9, { pose: 'smoke' }), S('g_m3', 5), S('g_m4', 6)], { torch: true, start: 1 }, { face: 2, torch: true });
  const post = Object.fromEntries(g.npcs.map((n) => [n.id, n.d.route]));
  const send = (n: Npc, route: Stop[]) => { n.d.route = route; n.stop = 0; const w = n.wary; n.resume(); n.wary = w; }, back = (n: Npc) => send(n, post[n.id]);
  const seat = (n: Npc) => n.alive && n.mode === 'routine' && n.pos.x > 24 && n.pos.x < 32.5 && n.pos.z > 22.2 && n.pos.z < 29.5 && n.pos.y > -1;

  // ---- sound of the place -----------------------------------------------------------------------
  const inBox = (p: THREE.Vector3, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1 && p.z > z0 && p.z < z1;
  g.masking = (p) => (tap > g.time && inBox(p, 12.4, -1, 12.2, 19, 3.9, 19.8) ? 0.75 : !m.v.still && (inBox(p, 24.4, 2.85, 3, 37, 4.6, 4.2) || inBox(p, 33.2, -1, 0.3, 39.7, 2.8, 9.8)) ? 0.4 : inBox(p, 19.2, -1, 12.2, 30, 2.9, 19.8) ? 0.75 : inBox(p, 24, -1, 22.2, 32.5, 2.9, 29.5) ? 0.25 : p.z < 0.1 || p.y > ROOF - 0.2 ? 0.55 : p.y < GY + 3.4 && p.y > GY - 1 ? 0.15 : 0);
  g.loop('amb_server', [25, 1.4, 16], 0.9, { r: 15 }); g.loop('amb_city', [20, 5, -10], 0.6, { r: 34 }); g.loop('amb_rain_heavy', [33, 5.6, 6], 0.55, { r: 16 }); g.loop('amb_rain_heavy', [18, 5.2, 3], 0.55, { r: 14 });
  for (const q of [[4, 1.6, 0.6], [12.6, 1.6, 0.6], [19.7, 1.6, 0.6], [29.4, 1.6, 0.6], [5.6, 1.6, 32.4], [15.4, 1.6, 32.4]]) g.loop('amb_rain_window', q as V3, 0.5, { r: 9 });
  for (const q of [[14.6, 2.4, 11], [28.6, 2.4, 11], [15.6, 2.4, 21], [18, 2.4, 14.9], [19.4, 2.6, 28.6]]) g.loop('amb_fluorescent', q as V3, 0.25, { r: 7 });
  const draught = [g.loop('amb_vent', [36, 3.3, 4], 0.5, { r: 10 }), g.loop('amb_vent', [18, 3.3, 13.6], 0.4, { r: 10 }), g.loop('amb_vent', [36, 5.3, 2.7], 0.6, { r: 9 })]; g.loop('amb_office', [12, 1.5, 27], 0.4, { r: 16 }); g.loop('amb_garage', [20, GY + 1.5, 20], 0.7, { r: 24 }); g.loop('amb_radar_hum', [25, 1.5, 25.4], 0.2, { r: 8 });

  // ---- the radio round --------------------------------------------------------------------------
  const sets: V3[] = [[32.7, 1.15, 3.4], [32.3, 1.0, 15.2], [22.3, 0.85, 29.0], [26.3, 1.0, 25.2]];
  const onAir = (name: string, gain: number, skip = false) => { for (const s of sets) if (tmp.set(...s).distanceTo(pl.pos) < 30) g.sound(name, s, gain, { bus: 'voice' }); if (m.v.radio && !skip) g.sound(name, undefined, gain * 0.5, { bus: 'voice' }); };
  const controller = (): Npc | null => ['brandt', 'hoff', m.v.sent ?? ''].map((id) => g.get(id)).find((n) => n && seat(n)) ?? null;
  const call = (man: Man) => {
    r.man = man; r.at = g.time; r.answered = false; r.open = g.time + 4; const n = g.get(man)!, tune = `selcall_${m.v.tune[man]}`; onAir(tune, 0.8);
    if (!(n.dead && m.v.radio === man)) { g.sound(tune, n.head(new THREE.Vector3()), 0.9); if (n.dead) g.noise(n.pos, 5, 'odd'); }
    if (n.alive && n.mode !== 'alert') g.after(1.5, () => { if (n.dead || n.mode === 'alert' || n.mode === 'held' || g.over) return; const p = n.head(new THREE.Vector3()); r.answered = true; g.sound('radio_squelch', p, 0.8); g.sound('radio_chatter', p, 0.7, { delay: 0.2 }); onAir('radio_squelch', 0.5); if (n.mode === 'routine' && n.state.speed < 0.1 && n.state.pose === 'stand') { n.state.pose = 'radio'; g.after(2.2, () => { if (n.alive && n.state.pose === 'radio') n.state.pose = 'stand'; }); } });
  };
  /** He reports to Brandt. The first call comes seven seconds later and never sooner, so there is time to take a dead man's radio. */
  let heard = -99; const reportToBrandt = () => { const b = g.get('brandt'); if (!b || !seat(b) || r.phase !== 'quiet' || g.alarmed || m.v.down) return; b.wary = 1; if (g.time - heard < 10) return; heard = g.time; r.next = g.time + 6; };
  /* where they run when men have fallen in a doorway (src/actors/stand.ts): to Brandt, as long as he sits at his set */ g.every(0.5, () => { const b = g.get('brandt'); g.report = b && seat(b) ? { at: 'c_look', then: () => m.report() } : null; });
  // a shout from elsewhere does not get him out of his chair: he sits at the pictures and the radio, and asks who does not answer. In his own room he fights like everybody
  { const b = g.get('brandt')!, own = b.hear.bind(b); b.hear = (p, d, q, kind, from) => { if (kind === 'shout' && from && seat(b) && !seat(from) && !(from.pos.x > 24 && from.pos.x < 32.5 && from.pos.z > 22.2 && from.pos.z < 29.5)) { reportToBrandt(); return; } own(p, d, q, kind, from); }; }
  let gone = '';
  g.every(0.1, () => {
    if (g.done || g.alarmed || m.v.down) return; const v = m.v;
    // the man who went to look has only just sat down there: it takes the others a while to miss him too
    if (v.sent && v.sent !== gone && !alive(v.sent)) { gone = v.sent; r.next = Math.max(r.next, g.time + 40); }
    if (r.phase === 'quiet') {
      if (g.time < r.next) return; { const h = g.get('hoff')!; if (!controller() && h.alive && h.mode === 'routine') { r.next = g.time + 6; return; } /* he is only fetching coffee: they wait for him */ } r.t0 = g.time; r.next = g.time + r.period; const c = controller();
      if (!c) { v.missed++; missed(); return; } v.missed = 0; v.round++; r.i = 0; r.phase = 'call'; g.sound('radio_squelch', c.head(new THREE.Vector3()), 0.8); onAir('radio_squelch', 0.6); r.at = g.time - 6; return;
    }
    if (r.phase === 'call') {
      if (g.time < r.at + 7) return; const c = controller(); if (!c && !g.npcs.some((n) => (n.id === 'brandt' || n.id === 'hoff') && n.alive && n.pos.z > 22 && n.pos.x > 24)) { r.phase = 'quiet'; return; }
      while (r.i < 5 && (v.order[r.i] === v.sent || v.given?.includes(v.order[r.i]))) r.i++; if (r.i >= 5) { r.phase = 'quiet'; if (alive('hoff')) g.after(3, () => { r.coffee = true; }); return; }
      call(v.order[r.i++]); r.phase = 'wait'; return;
    }
    if (r.answered) { if (g.time > r.at + 2.5) { r.phase = 'call'; r.man = null; } return; }
    if (r.phase === 'wait' && g.time > r.at + 5) { if (!controller()) { r.phase = 'quiet'; return; } call(r.man!); r.phase = 'repeat'; return; }
    if (r.phase === 'repeat' && g.time > r.at + 9) { if (!controller()) { r.phase = 'quiet'; return; } g.alarm(`Control called ${NAME[r.man!]} twice and got no answer.`, g.get(r.man!)!.pos.clone()); if (!g.alarmed) { (v.given ??= []).push(r.man!); r.phase = 'call'; r.man = null; } }
  });
  // Normal: what the tunes mean, each said once, at the moment it can be heard
  let silent = false; const said = (id: string) => (m.v.said ??= []).includes(id), once = (id: string, text: string) => { m.v.said!.push(id); g.tell(text); };
  /** seconds until control calls this man */ const until = (id: Man) => { const v = m.v, l = v.order.filter((q) => q !== v.sent && !v.given?.includes(q)), k = l.indexOf(id), now = r.phase !== 'quiet' && r.man ? l.indexOf(r.man) : r.phase === 'quiet' ? -1 : l.indexOf(v.order[r.i]) - 1; if (k < 0) return Infinity; if (r.phase !== 'quiet' && k > now) return Math.max(0, r.at + 7 * (k - now) - g.time); return Math.max(0, r.next - g.time) + 1 + 7 * k; };
  if (g.skill.easy) g.every(0.2, () => {
    if (g.done || g.alarmed || m.v.down || g.time < 3) return; const v = m.v, dead = MEN.map((id) => g.get(id)!).filter((n) => n.dead && !n.hidden && v.radio !== n.id && !v.given?.includes(n.id as Man) && n.pos.distanceTo(pl.pos) < 9), n = g.lastNote;
    // this one cannot wait: he has four seconds, and then the second call
    if (r.phase === 'wait' && r.man && !r.answered && !said('his')) { const d = dead.find((q) => q.id === r.man); if (d) { once('his', `${NAME[d.id]}'s tune, from his belt. Control calls once more, then they come looking. Take the radio, then {use} answers.`); return; } }
    if (n && g.time - n.at < 3 + n.text.length * 0.045 || g.input.held.has('notebook')) return;
    /** a number only where nothing can move the round: Brandt at his set, everybody on his feet at peace, and no dead man before this one whom he calls twice */ const when = (id: Man, s: number) => { const b = g.get('brandt')!, l = v.order, k = l.indexOf(id); return s < 9 ? 'any moment now' : seat(b) && !g.npcs.some((q) => q.alive && q.hostile && q.mode !== 'routine') && !l.some((q, i) => q !== id && !alive(q) && v.radio !== q && !v.given?.includes(q) && (r.phase === 'quiet' ? i < k : true)) ? `in about ${Math.round(s / 5) * 5} seconds` : 'soon'; };
    { const d = v.radio && controller() && !g.npcs.some((q) => q.mode === 'alert' && q.seesPlayer) ? dead.find((q) => !said('dead_' + q.id)) : null, s = d ? until(d.id as Man) : Infinity; if (d && s < Infinity) { once('dead_' + d.id, `${NAME[d.id]} had a radio too, and control calls him ${when(d.id as Man, s)}. You can answer for one man only: the one whose radio you carry.`); return; } }
    if (dead.length && !v.radio && !said('dead') && controller() && !g.npcs.some((q) => q.mode === 'alert' && q.seesPlayer)) { const d = dead.sort((a, b) => until(a.id as Man) - until(b.id as Man))[0], s = until(d.id as Man); if (s < Infinity) { once('dead', `${NAME[d.id]} has a radio. Control calls him ${when(d.id as Man, s)}. Take it, and answer for him when his tune plays.`); return; } }
    if (silent && !said('silent')) { once('silent', 'No more tunes: nobody sits at the radio in the control room. Somebody will go and look.'); return; }
    if (r.man && r.answered && !said('tune') && pl.pos.y < ROOF - 0.5 && !g.hunted() && sets.some((q) => tmp.set(...q).distanceTo(pl.pos) < 14)) once('tune', 'That tune is control calling one man by radio. He answers. A dead man cannot, unless you have his radio.');
  });
  // nobody at the desk: after one missed round the others know something is wrong, and one of them goes to look
  const missed = () => {
    const v = m.v, c = ['adler', 'ruhl', 'kessler', 'weiss', 'dorn'].map((id) => g.get(id)!).filter((n) => n.alive); for (const n of c) n.wary = 1; const w = c.find((n) => n.mode === 'routine'); if (!w || v.sent && alive(v.sent)) return; v.sent = w.id; if (v.round > 0) silent = true; g.say(w, 'guard_notice', 0.7);
    send(w, [S('c_door', 2), S('c_look', 6), S('c_brandt', 9999, { pose: 'radio', on: () => { r.next = Math.min(r.next, g.time + 14); r.phase = 'quiet'; } })]);
  };
  // the house telephone in the store: the man who sits idle in control walks to the wall set, back to the room. The third call is one too many.
  const RING: V3 = [28.5, 1.25, 29.3], SET: V3 = [28.2, 1.3, 29.86]; let ringing = false;
  const picks = () => ['hoff', m.v.sent ?? '', 'brandt'].map((id) => g.get(id)).find((n) => n && seat(n) && n.state.speed < 0.1) ?? null;
  g.interact({ id: 'housephone', word: 'ring the control room', pos: SET, r: 0.35, once: false, hold: 0.8, when: () => !ringing && !m.v.down, sound: 'phone_pickup', noise: 1.5, use: () => {
    const n = picks(); ringing = true; g.sound('phone_ring', RING, 0.8, { delay: 0.6 }); if (!n) { g.after(4, () => { ringing = false; }); return; }
    m.phone.calls++; const id = n.id, home: Stop[] = id === 'hoff' ? post.hoff : [S('c_brandt', 9999, { pose: 'radio' })];
    g.after(2.2, () => { if (!n.alive || n.mode !== 'routine') { ringing = false; return; } if (m.phone.calls > 2) { n.wary = 1; n.investigate(P(SET[0], 0, 30.6), 'odd', true); ringing = false; return; }
      send(n, [S('c_phone', 9, { yaw: 155, pose: 'phone', on: () => g.sound('phone_pickup', RING, 0.8) }), S(home[0].p as string, 0.1, { on: () => { ringing = false; send(n, home); } })]); });
    g.after(40, () => { ringing = false; });
  } });
  // answering for a dead man
  const answer = (right: boolean) => { const v = m.v; if (!v.radio || !r.man || r.answered) return; g.sound('radio_squelch', undefined, 0.9); g.noise(pl.pos, 2.2, 'odd'); onAir('radio_squelch', 0.5, true);
    if (right) { r.answered = true; return; } r.open = 0; v.mistakes++; g.after(1.2, () => onAir('radio_chatter', 0.9)); if (v.mistakes >= 2) g.after(3, () => g.alarm(`Control heard ${NAME[v.radio!]}'s radio answer the wrong call, twice.`)); else g.after(2, () => notes()); };
  const mine = () => m.v.radio !== null && r.man === m.v.radio && g.time < r.open && g.time > r.at + 0.3 && !r.answered && !g.input.held.has('notebook') && !g.get(r.man)!.alive;
  const other = () => m.v.radio !== null && r.man !== null && r.man !== m.v.radio && g.time < Math.min(r.open, r.at + 2.5) && g.time > r.at + 0.3 && !g.input.held.has('notebook');
  const ansA = g.interact({ id: 'answer', word: 'answer the radio', pos: P(0, -99, 0), r: 0.6, once: false, when: mine, use: () => answer(true) }), ansB = g.interact({ id: 'answerWrong', word: () => `answer (this is not ${NAME[m.v.radio!]}'s tune)`, pos: P(0, -99, 0), once: false, los: false, when: other, use: () => answer(false) });
  // radios on belts
  const belts = MEN.map((id) => ({ id, i: g.interact({ id: 'radio_' + id, word: () => `take ${NAME[id]}'s radio${m.v.radio ? `, leave ${NAME[m.v.radio]}'s` : ''}`, onBody: true, pos: P(0, -99, 0), r: 0.7, once: false, when: () => { const n = g.get(id)!; return n.dead && !n.hidden && m.v.radio !== id && !g.drag; }, use: () => { const was = m.v.radio; m.v.radio = id; g.sound('pickup', undefined, 0.8); g.sound('radio_squelch', undefined, 0.5, { delay: 0.35 }); notes(); if (g.skill.easy) g.tell(`You have ${NAME[id]}'s radio now. When his tune plays, answer with {use}.${was ? ` ${NAME[was]}'s stays here${m.v.given?.includes(was) ? '.' : `, and nobody answers for ${NAME[was]} any more.`}` : m.v.sheet ? '' : ' The duty sheet in the staff room says which tune is his.'}`); } }) }));
  g.bodySays = (n) => ((MEN as readonly string[]).includes(n.id) ? m.v.radio === n.id ? ', you have his radio' : ', the radio is on his chest' : ', no radio on him');
  const adlerKey = g.interact({ id: 'adlerKey', word: 'take the lift key', pos: P(0, -99, 0), r: 0.32, hold: 0.7, when: () => { const n = g.get('adler')!; if (m.v.key || n.hidden) return false; if (n.dead) return m.v.radio === 'adler'; if (n.mode !== 'routine') return false; const dx = pl.pos.x - n.pos.x, dz = pl.pos.z - n.pos.z; return Math.sin(n.yaw) * dx + Math.cos(n.yaw) * dz > 0.25; }, sound: 'key_jingle', noise: 1.2, use: () => gotKey() });
  const gotKey = () => { m.v.key = true; notes(); keep(4); };

  // ---- staff room: duty sheet -------------------------------------------------------------------
  g.interact({ id: 'sheet', word: 'read the duty sheet', pos: [30, 1.47, 6.64], r: 0.4, when: () => !m.v.sheet, use: () => { m.v.sheet = true; notes(); g.read((q, w, h) => dutySheet(q, w, h, m.v)); } });

  // ---- the safe ---------------------------------------------------------------------------------
  const SAFE = P(1.0, 0.5, 9.08), DESK = P(3.3, 0.78, 4.42); const gSafe = L.addDyn('safedoor', 'safe_door', [1.27, 0.08, 9.14], 180, {}, false); let safeOpen = 0, safeGoal = 0; const setSafe = () => { gSafe.rotation.y = Math.PI - safeOpen * 1.9; gSafe.updateMatrixWorld(true); };
  const dials: ReturnType<Game['interact']>[] = []; for (let k = 0; k < 3; k++) { let t = 0; dials.push(g.interact({ id: 'dial' + k, word: () => (m.v.combo ? `set number ${k + 1} of 3` : `feel for number ${k + 1} of 3, slow and loud`), pos: SAFE, r: 0.35, hold: 8.3, holdSound: 'safe_dial', sound: 'lock_pick', when: () => m.v.dials === k, tick: () => { if (g.time - t > 0.7) { t = g.time; g.noise(SAFE, 4, 'odd'); } }, use: () => { m.v.dials = k + 1; if (k === 2) { safeGoal = 1; g.sound('safe_open', SAFE); g.noise(SAFE, 4.5, 'odd'); g.oddity(P(1, 0.6, 8.9), 9, 'safe'); } } })); }
  g.interact({ id: 'photo', word: 'look behind the photograph', pos: [3.72, 0.88, 4.42], r: 0.22, when: () => !m.v.combo && m.v.ledger === 'safe', sound: 'paper', use: () => { m.v.combo = true; notes(); } });
  const book = (k: 'safe' | 'desk' | 'shut' | null) => { for (const [id, on] of [['ledgerS', k === 'safe'], ['ledgerD', k === 'desk'], ['ledgerC', k === 'shut']] as const) L.dyn[id].visible = on; };
  L.addDyn('ledgerS', 'm1_ledger', [1.0, 0.4915, 9.44], 5, { shut: true }, false); L.addDyn('ledgerD', 'm1_ledger', [DESK.x, 0.771, DESK.z], -90, {}, false); L.addDyn('ledgerC', 'm1_ledger', [DESK.x, 0.771, DESK.z], -80, { shut: true }, false); L.addDyn('photo', 'photo_frame', [3.72, 0.771, 4.42], -84, { pic: 'painting_e', w: 0.17, h: 0.22 }, false); for (const id of ['ledgerS', 'ledgerD', 'ledgerC', 'photo']) holdStill(L.dyn[id]);
  g.interact({ id: 'takeLedger', word: 'take the ledger', pos: [1.0, 0.5, 9.2], r: 0.4, when: () => m.v.dials === 3 && m.v.ledger === 'safe', sound: 'pickup', use: () => { m.v.ledger = 'hand'; book(null); notes(false); keep(1); } });
  /** wherever on the desk he looks: with the ledger in his hand nothing else is to be done there */ const lay = DESK.clone(); g.every(1 / 60, () => { if (m.v.ledger !== 'hand') return; const h = pl.head(), y = Math.sin(pl.pitch), t = y < -0.1 ? Math.min(1.7, (0.78 - h.y) / y) : 1.2, k = Math.cos(pl.pitch) * t; lay.set(Math.max(3.1, Math.min(3.95, h.x - Math.sin(pl.yaw) * k)), 0.8, Math.max(3.55, Math.min(5.25, h.z - Math.cos(pl.yaw) * k))); });
  g.interact({ id: 'layLedger', word: 'lay the ledger down', pos: lay, r: 0.4, when: () => m.v.ledger === 'hand', sound: 'paper', use: () => { m.v.ledger = 'desk'; book('desk'); } });
  const lit = () => L.lamps.some((l) => (l.d.id === 'desk' || l.d.id === 'suite1') && l.on);
  const shot = g.interact({ id: 'page', word: () => `photograph page ${m.v.pages + 1} of 3`, pos: DESK, r: 0.4, hold: 1.1, once: false, when: () => m.v.ledger === 'desk', sound: 'camera_shutter', noise: 2.2, use: () => { if (++m.v.pages < 3) { g.sound('paper', DESK, 0.6, { delay: 0.4 }); return; } m.v.ledger = 'done'; book('shut'); g.complete('ledger'); g.objective('back', 'Put the ledger back and shut the safe.', { optional: true }); notes(false); keep(2); } });
  g.interact({ id: 'closeBook', word: 'take the ledger back', pos: DESK, r: 0.4, when: () => m.v.ledger === 'done' && L.dyn.ledgerC.visible, sound: 'pickup', use: () => { book(null); } });
  g.interact({ id: 'shutSafe', word: 'ledger in, shut the safe', pos: SAFE, r: 0.5, when: () => m.v.ledger === 'done' && !L.dyn.ledgerC.visible, sound: 'safe_open', noise: 3, use: () => { m.v.ledger = 'back'; safeGoal = 0; book('safe'); g.odd = g.odd.filter((o) => o.ignore !== 'safe'); g.complete('back'); } });
  g.interact({ id: 'desklamp', word: () => (L.lamps.find((l) => l.d.id === 'desk')!.on ? 'lamp off' : 'lamp on'), pos: [3.35, 1.05, 3.75], r: 0.2, lamp: true, once: false, when: () => m.v.ledger !== 'hand' && !(m.v.ledger === 'desk' && L.lamps.find((l) => l.d.id === 'desk')!.on) /* nobody wants it dark over the open book */, sound: 'light_switch', noise: 1.2, use: () => L.setLight('desk', !L.lamps.find((l) => l.d.id === 'desk')!.on) });
  // checkpoint: only when nobody looks for him, in the suite only when the anteroom is quiet and never with Kessler about to walk in. Hard has the one with the film; Normal also with the ledger and with the key
  const near = () => g.npcs.some((n) => n.alive && !n.frozen && n.pos.distanceTo(pl.pos) < 9 && L.physics.clear('sight', n.head(tmp), pl.head()));
  const keep = (k: 1 | 2 | 4) => { if (m.v.saved & k || X || k !== 2 && !g.skill.easy) return; if (k === 4 ? lift.state !== 'away' || m.v.down : k === 1 && m.v.pages >= 3) return; if (k === 4 ? r.phase !== 'quiet' || g.drag || !pl.grounded || g.npcs.some((n) => n.mode !== 'routine' && n.mode !== 'dead') || near() : !still()) { g.after(1, () => keep(k)); return; } m.v.saved |= k; g.saveCheckpoint(); };
  const still = () => { const k = g.get('kessler')!; return !(k.alive && (k.pos.x < 15.2 && k.pos.z < 10 || k.d.route[k.stop].p === 'k_suite' || k.d.route[k.stop].p === 'k_listen') || g.npcs.some((n) => n.mode !== 'routine' && n.mode !== 'dead') || r.phase !== 'quiet' || pl.pos.x > 10.2 || pl.pos.z > 11); };

  // Normal: one step at a time
  let waits = false; g.guide(() => {
    const v = m.v, p = pl.pos, suite = p.x < 10 && p.z < 10 && p.y > -1 && p.y < 2.5, over = lift.state;
    if (over === 'ride') return 'The doors down there open by themselves, on a lit lift. The guard Maurer walks up and down outside: kneel behind the crate until his back is turned.';
    if (v.down) return 'Out of the lift and across the garage to the ramp, then up into the street. A grille in the north wall leads into a duct that comes out by the ramp, past the guard\'s booth.';
    if (v.ledger === 'hand') {
      const k = g.get('kessler')!, s = k.stop % 11; if (!k.alive || k.mode !== 'routine') return 'Lay the ledger on the desk, under the lamp.';
      if (s >= 4 && s < 8) { waits = true; return 'The guard Kessler looks in here every three minutes, and he is due. Wait in the low duct beside the safe until he has been and gone, then take the pictures.'; }
      if (s < 2) { waits = true; return 'The guard Kessler stands outside that door, and he would see the lamp under it. Wait in the low duct beside the safe until he has walked on.'; }
      return waits ? 'Kessler has walked on. Lay the ledger on the desk, under the lamp.' : 'The guard Kessler looks in here every three minutes, but not just now. Lay the ledger on the desk, under the lamp.';
    }
    if (v.ledger === 'desk') return `Here you take the pictures. Hold {use} on the open ledger: page ${v.pages + 1} of 3.${lit() ? '' : ' Switch the desk lamp on first, in the dark it takes far longer.'}`;
    if (v.ledger === 'done' && L.dyn.ledgerC.visible) return 'All three pages are on film. Take the ledger from the desk again.';
    if (v.ledger === 'done' && suite) return 'Put the ledger back in the safe and shut it.';
    if (v.pages >= 3) return !v.key ? 'The key for the goods lift hangs in the control room, in the south: the duct over the archive ends right above it. The guard Adler has another, in the lobby on the east side.' : over === 'open' ? 'Into the lift, and press the button inside.' : over === 'coming' ? 'The lift is coming, and its bell carries. Wait in the dark.' : over === 'away' ? 'To the goods lift in the south-east corner. Hold {use} at the button by its doors.' : null;
    if (v.dials === 3) return 'The safe is open. Take the ledger out.';
    if (v.combo) return `The safe stands low in the south-west corner of the director\'s suite. Hold {use} on it, once for each number: ${v.dials + 1} of 3.`;
    if (suite) return 'This is the director\'s suite. The numbers of the safe are written behind the framed photograph on the desk.';
    if (p.y > 3.8) return 'In the north-east corner of the roof stands the ventilation unit, a long grey metal cabinet as tall as you. The lit grille in its south end opens into the duct.';
    if (p.x < 10 && p.z > 9.8 && p.z < 11.2 && p.y < 2.5) return 'This low duct comes out in the director\'s suite.';
    if (p.x < 10 && p.z >= 11.2 && p.z < 18 && p.y < 2.5) return 'The archive. A low grille in the north wall leads into the director\'s suite, next door.';
    if (p.x > 24.4 && p.x < 33 && p.z > 0.3 && p.z < 9.8 && p.y < 2.5 && v.sheet) return 'To the director\'s suite: from the kitchen counter through the grille back into the duct, the wall at your back, {jump}. Then south, and west to the archive.';
    if (p.z < 0 && p.y > -1) return 'The ledge runs west along the wall to the director\'s suite. One window there stands open.';
    return v.sheet ? 'To the director\'s suite in the north-west corner. The duct leads to the archive, right beside it: south just before the grille of the staff room, then west.' : (pl.inVent ? 'Follow the duct. ' : '') + 'The duty sheet in the staff room, under the last grille, tells you which tune is whose. The way to the director\'s suite: south just before that grille, then west to the archive.';
  });

  // ---- keys, switches, breakers -----------------------------------------------------------------
  L.addDyn('key', 'm1_key', [32.47, 1.35 + 0.24, 26.95], -90, {}, false); holdStill(L.dyn.key); g.interact({ id: 'boardKey', word: 'take the lift key', pos: [32.42, 1.53, 26.95], r: 0.3, when: () => !m.v.key, sound: 'key_jingle', noise: 1.5, use: () => { L.dyn.key.visible = false; gotKey(); } });
  g.interact({ id: 'ctldesk', word: 'desk lamp', pos: [30.83, 1.05, 23.05], r: 0.25, lamp: true, once: false, sound: 'light_switch', noise: 1.2, use: () => L.setLight('ctl1', !L.lamps.find((l) => l.d.id === 'ctl1')!.on) }); g.lightSwitch('swSuite', [9.96, 1.25, 5.8], 'suite'); g.lightSwitch('swMeet', [23.95, 1.25, 9.76], 'meet'); g.lightSwitch('swStaff', [27.85, 1.25, 9.76], 'staff'); g.lightSwitch('swWc', [16.5, 1.25, 12.24], 'wc'); g.lightSwitch('swArch', [9.96, 1.25, 17.75], 'arch'); g.lightSwitch('swSrv', [21.35, 1.25, 12.24], 'srv'); g.lightSwitch('swCtl', [25.7, 1.25, 22.24], 'ctl'); g.lightSwitch('swStore', [24.04, 1.25, 30.5], 'store'); g.lightSwitch('swPool', [22.3, 1.25, 22.24], 'pool');
  const fuse = g.fuseBox('breaker', [39.6, 1.4, 5.6], MAINS, { hold: 1.2, onCut: (how) => { g.after(0.7, () => L.setLight('emerg', true)); g.after(X ? 5 : 8, () => { const n = ['ruhl', 'adler', 'weiss', 'dorn'].map((id) => g.get(id)!).find((q) => q.alive && q.mode === 'routine' && q.id !== m.v.sent); if (!n) return; n.wary = 1; send(n, [S('r_break', 4, { yaw: -90, on: () => { g.after(2.5, () => { if (n.dead || n.mode !== 'routine') return; if (how === 'hand') { fuse.restore(); L.setLight('emerg', false); } g.after(1.5, () => { if (n.alive && n.mode === 'routine') back(n); }); }); } }), S('r_break', 9999)]); }); } });
  // the fan of the air plant: stopped, the ducts fall silent on the whole floor, and somebody comes to start it again
  L.addDyn('fanOn', 'm1_pilot', [PLANT.box[0] - 0.057, PLANT.box[1] + 0.08, PLANT.box[2]], -90, { on: true }, false); L.addDyn('fanOff', 'm1_pilot', [PLANT.box[0] - 0.057, PLANT.box[1] + 0.08, PLANT.box[2]], -90, {}, false);
  const fan = (on: boolean, sound = true) => { m.v.still = !on; L.dyn.fanOn.visible = on; L.dyn.fanOff.visible = !on; draught.forEach((l, i) => l.gain(on ? [0.5, 0.4, 0.6][i] : 0, 2.5)); if (sound) g.sound('light_switch', PLANT.box, 0.9); }; if (m.v.still) fan(false, false);
  const mechanic = () => { if (!m.v.still) return; const n = ['ruhl', 'dorn', 'weiss', 'adler'].map((id) => g.get(id)!).find((q) => q.alive && q.mode === 'routine' && q.id !== m.v.sent); if (!n) { g.after(10, mechanic); return; } n.wary = 1; send(n, [S('r_plant', 7, { yaw: -60, on: () => { g.after(4, () => { if (n.dead || n.mode !== 'routine') return; if (m.v.still) fan(true); g.after(2.5, () => { if (n.alive && n.mode === 'routine') back(n); }); }); } }), S('r_plant', 9999)]); };
  g.interact({ id: 'fan', word: () => (m.v.still ? 'start the fan' : 'stop the fan'), pos: PLANT.box, r: 0.3, once: false, noise: 2, use: () => { fan(!!m.v.still); if (m.v.still) g.after(X ? 14 : 22, mechanic); } }); if (m.v.still) g.after(12, mechanic);
  for (const [x, z, sx, sz] of [[28.9, 31.8, 28.9, 32.2], [25.35, 28.6, 24.6, 28.6]]) g.hides.push({ p: P(x, 0, z), r: 0.95, fn: (n) => { n.pos.y -= 90; g.sound('door_metal_close', [sx, 1, sz], 0.6); } });
  // light under the director's door
  g.every(0.4, () => { const k = g.get('kessler')!; if (k.alive && k.mode === 'routine' && k.pos.x > 10.2 && k.pos.x < 14.5 && k.pos.z < 9.8 && k.state.speed < 0.2 && Math.sin(k.yaw) > 0.7 && lit()) k.investigate(P(4.6, 0, 6.2), 'odd', true); });

  // his eye gets used to the dark in the suite as it does in a duct, so that his own shadow does not cover what he looks at. And the last stretch of the garage duct has the street lamp at its end
  g.every(0.2, () => { const p = pl.pos; g.unlit = p.y > -1 && p.y < 2.5 && p.x < 10.1 && p.z < 9.8 && !lit(); const real = g.pipe.drawn === 'real', w = real ? 0.55 : 1.15; g.eyeLight = g.unlit && real ? [0.62, 0.62, 0.63, 9] : [0.31, 0.32, 0.335, 9]; /* as bright in both looks */ g.still = goalLight(g); }); goalMarks(g);

  // ---- goods lift -------------------------------------------------------------------------------
  const cx = (LIFT.x0 + LIFT.x1) / 2; for (const [f, y] of [['', 0], ['G', GY]] as const) for (const s of [-1, 1]) L.addDyn(`lift${f}${s}`, 'm1_liftdoor', [cx + s * 0.482, y, 29.9], 0, {}, true);
  const place = (id: string, x: number, y: number, z: number, yaw?: number) => { const q = L.dyn[id]; q.position.set(x, y, z); if (yaw !== undefined) q.rotation.y = yaw; q.updateMatrixWorld(true); const loc = locals.get(id)!; L.dynBoxes[id].forEach((b, i) => { b.m.multiplyMatrices(q.matrixWorld, loc[i]); b.inv.copy(b.m).invert(); }); };
  const locals = new Map<string, THREE.Matrix4[]>(); const track = (id: string) => { const inv = L.dyn[id].matrixWorld.clone().invert(); locals.set(id, L.dynBoxes[id].map((b) => new THREE.Matrix4().multiplyMatrices(inv, b.m))); }; for (const f of ['', 'G']) for (const s of [-1, 1]) track(`lift${f}${s}`);
  // the third blind of the control room: with it down the corridor sees nothing, and only the man who walks through counts
  L.addDyn('blind', 'venetian_blind', [27.05, 0.98, 22.32], 0, { w: 1.64, h: 1.26, tilt: 1.1, up: 0 }, false); /* slats stop looks, not bullets or bodies */ const slats = dynBox([0.88, 0.63, 0.015], 'metal', { bullet: false, move: false, on: false }); slats.m.makeTranslation(27.05, 1.6, 22.27); slats.inv.copy(slats.m).invert(); L.physics.boxes.push(slats);
  const setBlind = (down: boolean) => { m.blind.down = m.v.blind = down; L.dyn.blind.visible = down; slats.on = down; }; setBlind(m.v.blind);
  g.interact({ id: 'blind', word: () => (m.blind.down ? 'blind up' : 'blind down'), pos: [27.75, 1.3, 22.4], r: 0.3, once: false, sound: 'cloth', noise: 2, use: () => setBlind(!m.blind.down) });
  const doors = (f: '' | 'G', gap: number) => { for (const s of [-1, 1]) place(`lift${f}${s}`, cx + s * (0.482 + gap * 0.94), f ? GY : 0, 29.9); };
  const LP = P(37.6, 1.15, 29.7), inCar = () => pl.pos.x > LIFT.x0 && pl.pos.x < LIFT.x1 && pl.pos.z > LIFT.z0 + 0.12 && pl.pos.z < LIFT.z1;
  g.interact({ id: 'liftcall', word: () => (m.v.key ? 'turn the key, call the lift' : 'call the lift'), pos: LP, r: 0.3, hold: 0.9, once: false, when: () => lift.state === 'away', use: () => { if (!m.v.key) { g.sound('door_locked', LP, 0.7); g.noise(LP, 2.5, 'odd'); g.objective('out', 'Leave through the garage. The goods lift needs a key: one hangs in the control room in the south, the guard Adler has another, in the lobby on the east side.'); g.refuse('it needs a key'); return; } g.sound('key_jingle', LP, 0.7); g.sound('switch', LP, 0.8, { delay: 0.4 }); lift.state = 'coming'; lift.t = WAIT; } });
  g.interact({ id: 'liftgo', word: 'down to the garage', pos: [LIFT.x1 - 0.06, 1.25, 31], r: 0.3, once: false, when: () => lift.state === 'open' && inCar(), sound: 'switch', use: () => { if (m.v.pages < 3) { g.objective('ledger', 'Not without the ledger. Three pages, from the director\'s safe.'); return; } lift.state = 'closing'; lift.t = 0; g.sound('elevator_doors', [cx, 1.2, 29.9], 0.8); } });
  let hum: { stop(f?: number): void } | null = null;
  // while he waits: the number over the doors counts the floors up, and the car is heard coming up the shaft
  const WAIT = X ? 16 : 13, number = floorSign(g, [cx, 2.29, 29.72]), car0 = P(cx, -7, 31.2); let winch: ReturnType<Game['sound']> | null = null, shown = -9;
  const shaft = () => { const s = lift.state, k = s === 'coming' ? 1 - lift.t / WAIT : s === 'away' ? 0 : 1, f = s === 'ride' || s === 'below' ? -1 : Math.min(14, Math.floor(k * 16) - 1); if (f !== shown) number(shown = f, s === 'coming'); if (s === 'coming') { winch ??= g.sound('crane', car0, 0.5, { loop: true, ref: 2.5 }); car0.y = -7 * (1 - k) + 1; winch?.setPos(car0); } else if (winch) { winch.stop(0.5); winch = null; } }; g.every(0.1, shaft); shaft();
  g.every(1 / 60, () => {
    const dt = 1 / 60;
    if (safeOpen !== safeGoal) { safeOpen += Math.sign(safeGoal - safeOpen) * Math.min(Math.abs(safeGoal - safeOpen), dt * 0.9); setSafe(); }
    for (const q of belts) { const n = g.get(q.id)!; if (n.dead && !n.hidden && n.pos.distanceTo(pl.pos) < 3) { n.model.chestPos(q.i.pos); q.i.pos.addScaledVector(tmp.copy(pl.head()).sub(q.i.pos).normalize(), 0.3); } }
    { const a = g.get('adler')!; if (a.dead) { a.model.chestPos(adlerKey.pos); adlerKey.pos.addScaledVector(tmp.copy(pl.head()).sub(adlerKey.pos).normalize(), 0.32); } else adlerKey.pos.set(a.pos.x + Math.sin(a.yaw) * 0.14 + Math.cos(a.yaw) * 0.16, a.pos.y + (a.state.pose === 'sit_desk' ? 0.72 : 1.0), a.pos.z + Math.cos(a.yaw) * 0.14 - Math.sin(a.yaw) * 0.16); }
    if (m.v.radio) { const h = pl.head(), d = tmp.set(-Math.sin(pl.yaw) * Math.cos(pl.pitch), Math.sin(pl.pitch), -Math.cos(pl.yaw) * Math.cos(pl.pitch)); ansA.pos.copy(h).addScaledVector(d, 0.45); ansB.pos.copy(h); }
    for (const [k, i] of dials.entries()) { i.hold = m.v.combo ? 2.3 : 8.3; void k; } shot.hold = lit() ? 1.1 : 6;
    liftStep(dt); carStep(dt);
  });
  // called by the bell he looks into the cabin, back to the door, and then into the corner by the button; then his round goes on. Always the same, so it can be learned.
  let round: Stop[] | null = null;
  g.every(0.1, () => { const n = g.get('ruhl')!; if (!n.alive || n.mode === 'alert' || n.mode === 'search' || m.bell.on && n.d.route !== round) { m.bell.on = false; round = null; return; } if (m.bell.on || n.mode !== 'investigate' || lift.state !== 'open' || n.pos.y < -1 || n.pos.x < LIFT.x0 || n.pos.x > LIFT.x1 || n.pos.z < 30.3) return;
    m.bell.on = true; send(n, [S([36.5, 0, 32] as never, 6, { yaw: 180 }), S([37.55, 0, 28.9] as never, 3, { yaw: -80, on: () => g.say(n, 'guard_lost', 0.6) }), S('r_goods', 0.5, { on: () => { m.bell.on = false; keys(); send(n, post.ruhl); n.stop = 3; } })]); round = n.d.route; });
  let shutG = false; g.interact({ id: 'liftshut', word: () => (shutG ? 'open the doors' : 'shut the doors'), pos: [LIFT.x1 - 0.06, GY + 1.25, 31], r: 0.3, once: false, when: () => lift.state === 'below' && inCar(), sound: 'switch', use: () => { shutG = !shutG; g.sound('elevator_doors', [cx, GY + 1.2, 29.9], 0.6); g.noise(P(cx, GY + 1.2, 29.6), 4, 'odd'); } });
  const liftStep = (dt: number) => {
    const s = lift; if (s.state === 'coming') { if ((s.t -= dt) <= 0) { s.state = 'open'; L.setLight('car', true); g.sound('elevator_ding', [cx, 2.2, 29.7], 0.9); g.sound('elevator_doors', [cx, 1.2, 29.9], 0.8); g.noise(P(cx, 1.2, 31.3), 7, 'odd'); /* whoever hears the bell looks into the cabin, not round the lobby */ } }
    else if (s.state === 'open' && s.gap < 1) doors('', (s.gap = Math.min(1, s.gap + dt * 0.55)));
    else if (s.state === 'closing') { if (!inCar() || pl.pos.z < 30.3 && s.gap < 0.7) { s.state = 'open'; return; } doors('', (s.gap = Math.max(0, s.gap - dt * 0.5))); if (s.gap === 0) { s.state = 'ride'; s.t = 0; hum = g.sound('crane', undefined, 0.25, { loop: true }); } }
    else if (s.state === 'ride') { const o = s.t; s.t += dt; if (o < 5 && s.t >= 5) descend(); if (s.t > 11) { s.state = 'below'; hum?.stop(0.4); g.sound('elevator_ding', undefined, 0.6); g.sound('elevator_doors', [cx, GY + 1.2, 29.9], 0.8); g.noise(P(cx, GY + 1.2, 29.6), 6, 'odd'); arrive(); } }
    else if (s.state === 'below') {
      if (shutG ? s.gapG > 0 : s.gapG < 1) doors('G', (s.gapG = shutG ? Math.max(0, s.gapG - dt * 0.7) : Math.min(1, s.gapG + dt * 0.55)));
      // nobody walks through closed doors
      if (s.gapG < 0.4) for (const n of g.npcs) if (n.alive && n.pos.y < GY + 1 && n.pos.y > GY - 1 && n.pos.z > 29.3 && n.pos.x > LIFT.x0 - 0.3 && n.pos.x < LIFT.x1 + 0.3) n.pos.z = 29.3;
    }
  };
  /** The two cars are identical, so nobody notices the step from one to the other. */
  const descend = () => { m.v.down = true; notes(false); /* the doors open while he walks away from them: nobody can know from inside a lift where he is. On Expert he is where his round has him */ const ma = g.get('maurer')!; if (!X && ma.alive && ma.mode === 'routine') { ma.pos.copy(g.where('g_m1')); ma.prev.copy(ma.pos); ma.stop = 1; const w = ma.wary; ma.resume(); ma.wary = w; } const dark = L.lamps.find((l) => l.d.id === 'car')!.broken; L.setLight('carG', !dark, dark); pl.pos.y += GY; pl.prev.y += GY; if (g.drag) { g.drag.pos.y += GY; g.drag.prev.y += GY; } g.objective('out', 'Up the ramp and into the street.'); };

  // ---- garage: the late car ---------------------------------------------------------------------
  L.addDyn('car', 'parked_car', [car.x, GY + 3, car.z], car.yaw, { color: 'blue', lights: true }, true); track('car'); L.dyn.car.visible = false; /* he is still on his way */ for (const i of [0, 1]) { L.addDyn('lens' + i, 'm1_lens', [car.x, GY + 3, car.z], 0, {}, false); Object.assign(L.dyn['lens' + i], { visible: false }).userData.classicOnly = true; } L.addDyn('arm', 'm1_arm', [4.9, GY + 0.95, 20.45], 0, {}, false);
  const ground = (x: number) => (x > 4.1 ? GY : GY + Math.min(2.5, (4.1 - x) * 2.5 / 12.6)), slope = (x: number) => (x > 4.1 || x < -8.5 ? 0 : 0.196); let arm = 0, armGoal = 0, engine: { stop(f?: number): void; setPos(p: THREE.Vector3): void } | null = null; const heads = [new THREE.Vector3(), new THREE.Vector3()], hd = new THREE.Vector3();
  /** Both headlamps can be shot out, one by one: less light on whoever stands in front, but it is heard, and Falk goes to look at the damage when he gets out. */
  const out = [false, false], lampT = heads.map((h, i) => { const t = { pos: h, r: 0.12, on: false, hit: (q: THREE.Vector3) => { t.on = false; out[i] = true; const at = h.clone(); g.sound('light_break', at, 0.9); g.noise(at, 7.5, 'break'); for (let k = 0; k < 6; k++) g.fx.puff('spark', q, new THREE.Vector3((Math.random() - 0.5) * 2, Math.random(), (Math.random() - 0.5) * 2), 0.04, 0.35, { add: true, glow: 1, op: 1, g: 9, grow: 0 }); showLamps(); } }; g.targets.push(t); return t; });
  /** The glass is dark when it is broken or the driver has switched off. The realistic car reads its own option, the classic one gets a dark pane in front. */
  const showLamps = () => { const on = out.map((o) => car.lights && !o), o = L.dyn.car.userData.prop?.o as { lights?: boolean[] } | undefined; if (o) o.lights = [on[1], on[0]]; /* left of the car first: -x, +x */ for (const i of [0, 1]) { const d = L.dyn['lens' + i]; d.visible = !on[i] && car.stage > 0; d.rotation.copy(L.dyn.car.rotation); d.position.set(i ? -0.532 : 0.532, 0, 0).applyEuler(L.dyn.car.rotation).add(L.dyn.car.position); d.updateMatrixWorld(true); } };
  const falk = g.npc({ id: 'falk', name: NAME.falk, look: { outfit: 'suit', face: 4, seed: 9, weapon: 'p1' }, route: [S('g_wait', 9999)], radio: false } as never); falk.frozen = true; falk.model.group.visible = false; falk.pos.y -= 60; falk.prev.copy(falk.pos);
  const arrive = () => { g.after(X ? 11 : 17, () => { if (car.stage === 0) { car.stage = 1; car.lights = true; L.dyn.car.visible = true; for (const t of lampT) t.on = true; engine = g.sound('amb_generator', P(car.x, GY + 3, car.z), 0.35, { loop: true, rate: 1.5, ref: 3 }); } }); };
  const PATH: [number, number][] = [[-11, 18.1], [1.6, 18.1], [14, 18.9], [23.6, 20.2], [26.0, 22.4], [26.3, 26.9]];
  /** Along the street, then into the ramp. */ const IN: [number, number][] = [[-12.4, 21.6], [-9.2, 18.1], [-6, 18.1]]; let inS = 0;
  const steer = (t: [number, number], dt: number) => { const c = car, dx = t[0] - c.x, dz = t[1] - c.z, d = Math.hypot(dx, dz), goal = Math.atan2(-dx, -dz) * 180 / Math.PI, turn = ((goal - c.yaw + 540) % 360) - 180; c.yaw += Math.max(-48 * dt, Math.min(48 * dt, turn)) * Math.min(1, c.speed); const y = c.yaw * Math.PI / 180; c.x += -Math.sin(y) * c.speed * dt; c.z += -Math.cos(y) * c.speed * dt; return d; };
  let seg = 0, stopT = 0;
  const carStep = (dt: number) => {
    if (arm !== armGoal) { arm += Math.sign(armGoal - arm) * Math.min(Math.abs(armGoal - arm), dt * 0.5); L.dyn.arm.rotation.x = arm * 1.3; L.dyn.arm.updateMatrixWorld(true); }
    const c = car; if (c.stage < 1 || c.stage > 4) { g.extraSpots.length = 0; return; }
    const ahead = () => { const dx = pl.pos.x - c.x, dz = pl.pos.z - c.z, f = dx * -Math.sin(c.yaw * Math.PI / 180) + dz * -Math.cos(c.yaw * Math.PI / 180), s = Math.abs(dx * Math.cos(c.yaw * Math.PI / 180) - dz * Math.sin(c.yaw * Math.PI / 180)); return Math.abs(pl.pos.y - ground(c.x)) < 2 && f > 0 && f < 5.2 && s < 1.5; };
    let want = 0; if (c.stage === 1) want = 3.2; else if (c.stage === 3) want = seg >= 3 ? 1.9 : 3.4; if (ahead()) want = 0;
    if (c.stage === 1 && c.x > 0.2) { want = Math.max(0, (1.7 - c.x) * 2); if (c.x > 1.35) { c.stage = 2; stopT = 0; c.speed = 0; const n = g.get('lenz')!; if (n.alive && n.mode === 'routine') send(n, [S('g_bar', 9, { yaw: 60, pose: 'clipboard', on: () => { stopT = 0.01; } }), S('g_booth', 9999, { pose: 'sit_desk' })]); else stopT = 4; } }
    if (c.stage === 2) { if (stopT > 0) stopT += dt; if (stopT > 8) { armGoal = 1; } if (stopT > 10.5 || !alive('lenz') && stopT > 0) { armGoal = 1; if (arm > 0.9) { c.stage = 3; seg = 1; } } }
    c.speed += (want - c.speed) * Math.min(1, dt * 1.6);
    if (c.stage === 1) { if (inS < IN.length) { if (steer(IN[inS], dt) < 1) inS++; } else { c.x += c.speed * dt; const k = Math.min(1, dt * 2); c.z += (18.1 - c.z) * k; c.yaw += (-90 - c.yaw) * k; } }
    if (c.stage === 3) { const t = PATH[seg + 1]; if (!t) { c.stage = 4; stopT = 0; armGoal = 0; } else { const d = steer(t, dt); if (d < 1.0 || seg === 4 && c.z > 26.6) seg++; if (c.x > 9) armGoal = 0; } }
    if (c.stage === 4) { stopT += dt; c.speed = 0; if (c.lights && stopT > 1.2) { c.lights = false; engine?.stop(0.6); } if (stopT > 2.4 && falk.frozen) { falk.frozen = false; falk.pos.set(28.3, GY, 26.2); falk.prev.copy(falk.pos); falk.model.group.visible = true; g.sound('door_metal_close', falk.pos, 0.7); c.stage = 5; if (out[0] || out[1]) g.after(0.8, () => g.noise(heads[out[0] ? 0 : 1].clone(), 5, 'odd')); } }
    const y = c.yaw * Math.PI / 180, gy = ground(c.x); L.dyn.car.rotation.order = 'YXZ'; L.dyn.car.rotation.x = slope(c.x) * (c.yaw < -45 ? -1 : 0); place('car', c.x, gy, c.z, y + Math.PI); engine?.setPos(tmp.set(c.x, gy + 0.6, c.z));
    hd.set(-Math.sin(y), slope(c.x) ? -0.24 : -0.05, -Math.cos(y)).normalize(); for (const s of [0, 1]) { const k = s ? 0.6 : -0.6; heads[s].set(c.x - Math.sin(y) * 2.45 + Math.cos(y) * k, gy + 0.66, c.z - Math.cos(y) * 2.45 - Math.sin(y) * k); }
    showLamps(); g.extraSpots.length = 0; if (!c.lights) return; for (const s of [0, 1]) if (!out[s]) g.extraSpots.push({ pos: heads[s].clone(), dir: hd.clone(), color: new THREE.Color(2.1, 1.95, 1.5), angle: 0.42, range: 30 });
    // headlights count as light on the player
    const ch = pl.chest(new THREE.Vector3()); for (const h of heads) { if (out[heads.indexOf(h)]) continue; tmp.copy(ch).sub(h); const d = tmp.length(); if (d < 26 && tmp.normalize().dot(hd) > 0.9 && L.physics.clear('sight', ch, h, 'car')) g.playerLight = Math.max(g.playerLight, 1.0 - d * 0.02); }
  };
  g.zone([-8.4, GY, 15.9], [-5.6, GY + 6, 20.5], () => { if (g.alarmed) return; g.complete('out'); g.complete('quiet'); nextRound(g, m, controller(), g.stats.kills === 0 ? 'Nobody was hurt, and nobody knows. The morning shift finds nothing.' : 'By the time the morning shift finds them, the film is developed.'); }, { once: false, when: () => m.v.pages >= 3 });

  // ---- the end of the quiet ---------------------------------------------------------------------
  g.on('alarm', (why) => { g.loop('alarm_bell', [31, 3.2, 16], 0.9, { r: 60 }); g.loop('alarm_bell', [30, GY + 2.5, 21], 0.8, { r: 45 }); const o = g.objectives.find((q) => q.id === 'quiet'); if (o) { o.failed = true; g.notebook.dirty = true; } g.after(5, () => g.fail(`${why} The building was sealed.`)); });

  // after a checkpoint: put things back where they were
  { const v = m.v; safeGoal = safeOpen = v.dials === 3 && v.ledger !== 'back' ? 1 : 0; setSafe(); L.dyn.key.visible = !v.key; book(v.ledger === 'safe' || v.ledger === 'back' ? 'safe' : v.ledger === 'desk' ? 'desk' : v.ledger === 'done' ? 'shut' : null); }
}
