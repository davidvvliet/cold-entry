/** NIGHT EXPRESS: what can be done on the train. State that must survive a checkpoint lives in g.vars. */
import * as THREE from 'three';
import { DT, type Game } from '../../game';
import type { Npc, Stop } from '../../actors/npc';
import type { V3 } from '../../core/mesh';
import { dynBox } from '../../world/physics';
import { DOORS, type Room } from './build';
import { BODY, BORDER, BORES, GAP, GROUND, KM0, LIST, NAVZ, NOSE, P, PART, RAMPS, STATIONS, STEP, SUPPER, TAIL, X, clock, where } from './plan';
import type { People } from './people';
import { World, onBridge } from './world';
import { busy } from './chance';

export interface Vars {
  late: number; /** what is in the notebook, oldest first */ facts: string[]; key: boolean; /** the courier's case */ mine: boolean; /** its double */ twin: 'hold' | 'mine' | 'laid' | 'gone'; chainkey: boolean; chain: 'on' | 'off'; /** the ring in the bed frame was loosened while he was at supper */ ring?: boolean;
  /** they know it is gone */ missed: boolean; walked: boolean; c: { a: boolean; b: boolean; hose: boolean; screw: boolean }; loose: { s: number; v: number } | null; rang: boolean; brakes: boolean; border: number; /** when supper ended because the lights went */ early?: number;
}
/** Doors that a key opens. Everything else on the train slides. */
export const LOCKED = ['s6wn', 's6ws', 's6en', 's6es', 's7wn', 's7ws', 'rear', 'd2c', 'd3a', 'd3c'];
const LOOSE_CUT = X(6, BODY) - 0.001;

export function rules(g: Game, w: World, pp: People) {
  const v = g.vars as unknown as Vars, L = g.level, pl = g.player, hard = !g.skill.easy, dyn = (id: string, on: boolean) => { const q = L.dyn[id]; if (q) q.visible = on; };
  v.facts ??= []; v.c ??= { a: false, b: false, hose: false, screw: false }; v.twin ??= 'hold'; v.chain ??= 'on';
  g.objective('case', 'Take the courier\'s case. Forty of our people are in it.'); g.objective('off', 'Leave the train with it before the border, 02:30.');

  // ---- the page: watch, the next tunnels, what has been learnt -------------------------------------------------
  /** Hard and Expert read what was printed. Normal has somebody who corrects it. */
  const shift = () => (g.skill.expert ? 0 : w.late), sec = (n: number) => `${Math.round(n)} s`;
  const page = () => {
    const now = g.time, out: string[] = [], t = now - shift(), km = (d: number) => (KM0 + d / 1000).toFixed(1);
    out.push(`Watch  ${clock(now)}`); if (!w.loose) { const l = LIST.map((q, i) => ({ q, i })).filter(({ q }) => q.at + q.dur > t - 8).slice(0, 5); for (const { q, i } of l) out.push(`${clock(q.at + shift())}   ${sec(q.dur)}   ${q.name}${g.skill.expert ? `  km ${km(BORES[i].d0)}` : ''}`); const r = RAMPS.find((q) => q.at + q.dur > t); if (r) out.push(`${clock(r.at + shift())}   ${sec(r.dur)}   on the ramp, walking pace`); const s = STATIONS.find((q) => q.at + q.dur > t); if (s) out.push(`${clock(s.at + shift())}   ${sec(s.dur)}   ${s.name} station, a man on the platform`); }
    out.push(...v.facts.slice(-4).reverse()); g.notebook.notes = out.reverse(); g.notebook.dirty = true;
  };
  g.notebook.addNote = (t: string) => { if (!v.facts.includes(t)) v.facts.push(t); page(); };
  if (!v.facts.length) v.facts.push('Outside in a tunnel: only the bellows, lying low, or the pocket beside them. Never the roof, never the footboard. 30 cm.', 'These are the engine\'s times. The last coach goes in 7 seconds later.', 'Crouched and still, with this page open, the minutes go by.');
  let was = -1; g.every(0.1, () => { const s = Math.floor(g.time); if (s !== was && (g.input.held.has('notebook') || was < 0)) { was = s; page(); } }); page();

  let seenOne = false; w.onBoard = (km, now, book) => { const t = `${now}  km ${km}. By the book ${book}.`; if (!seenOne) { seenOne = true; g.note(t); } else g.notebook.addNote(t); v.facts = v.facts.filter((f) => f === t || !/By the book/.test(f)); page(); };

  w.onSeen = (name) => { g.note(`The stationmaster at ${name} looked straight at me. He has a telephone.`); g.after(11, () => { if (!g.over && !w.loose) g.alarm(`${name} rang the train: somebody is outside.`, pl.pos.clone(), true); }); };

  // ---- the first tunnel takes the lantern ---------------------------------------------------------------------
  const lx = X(0, 2.45), hit = BORES[0].d0 - NOSE + lx; if (w.s > hit) L.removeDyn('lantern'); else {
    const it = g.every(DT, () => { if (w.s < hit) { const q = L.dyn.lantern; if (q) q.rotation.z = Math.sin(g.time * 5.3) * 0.1 - 0.16; return; } it.dead = true; L.removeDyn('lantern'); const p = new THREE.Vector3(lx, 1.55, 1.75); g.sound('glass_break', p, 1.2, { ref: 3 }); g.sound('spark_burst', p, 1.2, { ref: 3 }); for (let k = 0; k < 26; k++) g.fx.puff('spark', p, new THREE.Vector3(6 + Math.random() * 9, (Math.random() - 0.3) * 4, -Math.random() * 1.5), 0.06, 0.6, { add: true, glow: 1, op: 1, g: 6, grow: 0 }); g.after(1.2, () => g.note('The tunnel wall took the lantern off its hook. That is how much room there is outside: none.')); });
  }

  // ---- up and down between the coaches ------------------------------------------------------------------------
  const lift = (to: V3, dur: number) => { if (to[1] < pl.pos.y - 0.5) { /* down: out over the edge first, then down the rungs */ const y = pl.pos.y; pl.mantle = { from: pl.pos.clone(), to: new THREE.Vector3(to[0], y, to[2]), t: 0, dur: dur * 0.45 }; pl.vel.set(0, 0, 0); const it = g.every(DT, () => { if (pl.mantle) return; it.dead = true; if (pl.dead) return; pl.pos.set(to[0], y, to[2]); pl.mantle = { from: pl.pos.clone(), to: new THREE.Vector3(...to), t: 0, dur: dur * 0.75 }; }); g.sound('metal_step_above', pl.pos, 0.35); return; } pl.mantle = { from: pl.pos.clone(), to: new THREE.Vector3(...to), t: 0, dur }; pl.vel.set(0, 0, 0); g.sound('metal_step_above', pl.pos, 0.35); };
  const ladder = (id: string, x: number, z: number, low: V3, high: V3) => {
    g.interact({ id: id + 'u', pos: [x, low[1] + 1.35, z], r: 0.42, once: false, word: 'climb up', when: () => pl.pos.y < low[1] + 0.8 && Math.abs(pl.pos.x - x) < 1.4, use: () => { lift(high, 1.5); g.noise(pl.pos.clone(), 3, 'step'); } });
    g.interact({ id: id + 'd', pos: [x, high[1] + 0.15, z], r: 0.4, once: false, word: 'climb down', when: () => pl.pos.y > high[1] - 0.4 && Math.abs(pl.pos.x - x) < 1.6, use: () => { lift(low, 1.4); g.noise(pl.pos.clone(), 3, 'step'); } });
  };
  for (let i = 0; i < 7; i++) for (const z of [-1, 1]) ladder(`lad${i}${z}`, X(i, BODY) + 0.12, z * 1.05, [X(i, BODY + 0.72), STEP + 0.02, z * 1.2], [X(i, BODY + 0.72), 2.32, z * 0.3]);
  ladder('ladt', X(7, 13.42), 1.1, [X(7, 13.85), 0.02, 1.0], [X(7, 12.9), 3.26, 0.9]);

  // steps on a roof come through the ceiling: sheet iron is a drum, and the train masks less inside than out in the wind
  const noise = g.noise.bind(g), QUIET = [1, 1, 1.1, 1.3, 0.6, 1.3, 1.7, 1.7]; g.noise = (p, r, kind, from) => { noise(p, r, kind, from); const c = where(p.x); if (from || p.y < 2.9 || p.y > 4 || c.gap || c.i < 1 || c.i > 7) return; noise(new THREE.Vector3(p.x, 1.7, c.i === 1 || c.i === 5 ? 0 : -0.96), r * QUIET[c.i], kind, from); };

  for (const q of L.grates) if (q.d.id.startsWith('flap')) q.box.sight = true; // canvas, not a grille

  const kolb0 = pp.kolb; // somebody of theirs, so that a door falling shut is nobody's news

  // ---- keys and doors -------------------------------------------------------------------------------------------
  if (!v.key && v.rang === undefined) for (const id of LOCKED) { const d = g.door(id); if (d) d.locked = true; } v.rang ??= false;
  const gotKey = (how: string) => { if (v.key) return; v.key = true; dyn('squarekey', false); dyn('stewardkey', false); g.sound('key_jingle', undefined, 0.8); g.note(`${how} It opens the outer doors, and it bolts a compartment from inside. Nobody opens a door that is bolted.`); };
  g.interact({ id: 'key0', word: 'take the square key', pos: [X(0, 12.52), 1.45, 0.75], r: 0.35, when: () => !v.key, use: () => gotKey('A conductor\'s square key.') }); g.interact({ id: 'key3', word: 'take the square key', pos: [X(3, 13.92), 1.4, 0.9], r: 0.35, when: () => !v.key, use: () => gotKey('The steward\'s square key.') });
  if (v.key) { dyn('squarekey', false); dyn('stewardkey', false); }
  g.on('takedown', (x) => { if ((x as Npc).id === 'wenzel') g.after(1.2, () => gotKey('The conductor\'s square key, from his belt.')); });
  const inTunnel = (x: number) => !!w.bore && Math.abs(x - pl.pos.x) < 20;
  for (const id of LOCKED) {
    const d = g.door(id); if (!d) continue; const out = d.d.axis === 'x' ? d.d.pos[2] : 0, at = d.center.clone(); at.y = 1.32;
    if (id.startsWith('d')) continue; // somebody is asleep behind those
    g.interact({ id: 'lock' + id, pos: at, r: 0.42, once: false, los: true, word: () => (v.key ? 'unlock' : 'force the lock' + (inTunnel(at.x) ? '' : ', loud')), hold: v.key ? 0.7 : 2.6, when: () => d.locked, use: () => { const q = v.key; d.locked = false; g.sound(q ? 'square_key' : 'metal_groan', at, 1); if (!q) g.sound('door_metal_open', at, 1); g.noise(at, q ? 2.5 : 17, 'odd'); } }).holdSound = 'lock_pick'; void out;
  }
  g.on('door', (x) => { const d = x as { locked?: boolean; d?: { id: string } }; if (d.locked && d.d && !v.key && !d.d.id.startsWith('d')) g.note('Locked. A square key opens it: the van office has one, the steward has one, the conductor wears one. Or force it. Inside the train and on the tail platform only a tunnel covers that. On the footboard the wind covers some of it.'); });
  // the doors at the ends of the coaches are on springs: they fall shut behind everybody, and an open one means nothing to anybody
  const sprung = L.doors.filter((d) => /^(p\d|e\d)/.test(d.d.id)).map((d) => ({ d, t: 0 })); g.every(0.25, () => { for (const q of sprung) { if (q.d.target < 0.5) { q.t = 0; continue; } g.odd = g.odd.filter((o) => o.ignore !== q.d); const p = q.d.d.pos, near = (o: THREE.Vector3) => Math.abs(o.x - p[0]) < 0.95 && Math.abs(o.z - p[2]) < 0.95 && Math.abs(o.y - p[1]) < 1.2; q.t = near(pl.pos) || g.npcs.some((n) => near(n.pos)) ? 0 : q.t + 0.25; if (q.t > 1.4) { g.closeDoor(q.d, kolb0); q.t = 0; } } });
  // bolts, from the inside
  const bolt = (id: string, i: number, u: number) => { const d = g.door(id); g.interact({ id: 'bolt' + id, pos: [X(i, u) - 0.5, 1.1, PART + 0.06], r: 0.24, once: false, word: () => (d.locked ? 'unbolt' : 'bolt the door'), when: () => v.key && d.target < 0.5 && pl.pos.z > PART + 0.1 && where(pl.pos.x).i === i, use: () => { d.locked = !d.locked; g.sound('square_key', d.center, 0.8); g.noise(d.center, 1.6, 'door'); } }); };
  for (const i of [2, 3, 6]) for (const r of ['wc', 'a', 'b', 'c', 'd', 'e'] as Room[]) bolt(`d${i}${r}`, i, DOORS[r]); bolt('d7bath', 7, 2.45);

  // ---- bells, light ----------------------------------------------------------------------------------------------
  for (const r of ['a', 'b', 'c', 'd'] as const) g.interact({ id: 'bell' + r, pos: [X(3, DOORS[r] + 0.62), 1.3, PART + 0.05], r: 0.26, once: false, word: 'ring for the steward', when: () => pl.pos.z > PART, use: () => { v.rang = true; pp.bell(r); } });
  g.lightSwitch('dinelight', [X(4, 7.95), 1.5, PART + 0.04], 'dining', { min: P(5, 0, 0, -1.5), max: P(5, 12.4, 3, 1.5) });

  // ---- the case ---------------------------------------------------------------------------------------------------
  type Spot = 'cloak' | 'hand' | 'desk' | 'bed'; const spotNow = (): Spot => { if (w.loose) return v.missed ? 'bed' : 'bed'; if (pp.part === 'supper') return 'cloak'; if (pp.part === 'home') return pp.rehm.pos.distanceTo(g.where('r_desk')) < 0.8 ? 'desk' : 'hand'; return 'bed'; };
  /** Something that looks like the case stands where he left it. */
  const looksThere = () => !v.mine || v.twin === 'laid', view = () => { const s = spotNow(), on = looksThere() && !v.missed; dyn('casecloak', on && s === 'cloak'); dyn('casedesk', on && s === 'desk'); dyn('casebed', on && s === 'bed'); dyn('double', v.twin === 'hold'); dyn('chainkey', !v.chainkey && (s === 'bed')); }; g.every(0.1, view, 0.02);
  g.interact({ id: 'twin', word: 'take the empty case', pos: [X(0, 5.25), 0.5, 1.08], r: 0.4, when: () => v.twin === 'hold', use: () => { v.twin = 'mine'; g.sound('pickup', undefined, 0.8); g.note('A black case like his, empty, addressed to nobody. Left in its place it will pass for his until he opens it.'); } });
  const took = (swap: boolean, s: Spot) => { v.mine = true; if (swap) v.twin = 'laid'; view(); g.sound('pickup', undefined, 1); g.complete('case'); g.note(swap ? 'I have his case and he has mine. He will not know until he opens it at his desk.' : 'I have the case. It will be missed.'); if (s === 'cloak' && !swap) g.after(26, () => { if (!v.missed && pp.kolb.alive && !w.loose) pp.fetch(() => miss('Kolb went to fetch the case and it was gone.')); }); };
  const take = (id: string, s: Spot, pos: V3, o: { hold?: number; sound?: string; noise?: number; word?: string; when?: () => boolean } = {}) => g.interact({ id: 'take' + id, pos, r: 0.4, once: false, word: () => (v.twin === 'mine' ? 'swap the cases' : 'take the case'), when: () => !v.mine && spotNow() === s && (o.when?.() ?? true), use: () => took(v.twin === 'mine', s), hold: o.hold ?? 0.5 });
  take('cloak', 'cloak', [X(5, 13.35), 0.56, 1.1]); take('desk', 'desk', [X(7, 10.9), 0.86, 1.0]); take('bed', 'bed', [X(7, 5.02), 0.14, 1.1], { when: () => v.chain === 'off' });
  g.interact({ id: 'ck', word: 'take the small key', pos: [X(7, 6.05), 0.8, 1.2], r: 0.3, when: () => !v.chainkey && spotNow() === 'bed', use: () => { v.chainkey = true; g.sound('key_jingle', undefined, 0.35); g.noise(pl.pos.clone(), 1.2, 'clink'); view(); } });
  const chainI = g.interact({ id: 'chain', pos: [X(7, 4.85), 0.16, 1.05], r: 0.42, once: false, word: () => (v.ring ? 'lift the chain out' : v.chainkey ? 'unlock the chain' : 'break the chain' + (inTunnel(X(7, 5)) ? '' : ', loud')), hold: 1.5, when: () => !v.mine && v.chain === 'on' && spotNow() === 'bed', tick: () => { chainI.holdSound = 'lock_pick'; }, use: () => { v.chain = 'off'; const soft = v.ring || v.chainkey; g.sound(soft ? 'chain_link' : 'chain_snap', chainI.pos, v.ring ? 0.35 : 1); g.noise(chainI.pos, v.ring ? 1.4 : soft ? 3.6 : 15, soft ? 'clink' : 'break'); } });

  // What one can do while the saloon is empty: the chain runs through a ring in the bed frame. Loosened beforehand it comes away in the hand, without key, noise or tunnel.
  g.interact({ id: 'ring', word: 'loosen the ring under the bed', pos: [X(7, 4.85), 0.2, 0.98], r: 0.45, once: false, hold: 5, when: () => !v.ring && !v.mine && v.chain === 'on' && spotNow() !== 'bed', use: () => { v.ring = true; g.sound('screw_turn', undefined, 0.6); g.noise(pl.pos.clone(), 2, 'clink'); g.note('There is a ring in the bed frame, with a rubbed place where a chain goes through. It hangs by one thread now. He will not see that in the dark.'); } }).holdSound = 'screw_turn';

  // ---- it is missed ------------------------------------------------------------------------------------------------
  const miss = (reason: string) => { if (v.missed || g.over || w.loose) return; v.missed = true; v.twin = v.twin === 'laid' ? 'gone' : v.twin; g.note(`${reason} They are searching the train, coach by coach, from the tail towards the engine. Three men with torches. They cannot open a bolted door. Between the coaches one of them unlaces the canvas and looks out, over the bellows and into the pocket on that side. Nobody puts his head out in a tunnel.`); g.vars.alarmReason = reason; g.sound('radio_squelch', undefined, 0.5); pp.search(reason); };
  // ---- the dining car's light: thirty seconds of candles, and Rehm has had enough of the evening -------------------
  if (v.early) pp.early = v.early;
  const panel = g.fuseBox('panel', [X(4, 1.24), 1.5, 0.84], 'dining', { hold: 0.9, onCut: (how) => {
    if (how === 'hand') pp.relight(() => panel.restore());
    if (v.early || pp.part !== 'supper' || w.time() > SUPPER[0][1] - 30) { g.note(how === 'hand' ? 'The dining car is on its candles. The waiter comes through the kitchen to put it right.' : 'The panel is finished. The dining car stays on its candles.'); return; }
    v.early = pp.early = w.time() + 24; g.note(`The dining car is on its candles. ${how === 'hand' ? 'The waiter will come through the kitchen to this panel, and ' : ''}Rehm will not sit in the dark for long. He takes his case and goes to bed.`);
  } });
  pp.onHome = () => { g.after(62, () => { if (v.twin === 'laid' && pp.rehm.alive) miss('Rehm opened the case at his desk and found it empty.'); else if (v.mine && !v.missed && v.twin !== 'laid') miss('Rehm came for his case and it was gone.'); }); };
  pp.onLook = () => { if (v.mine && v.twin !== 'laid') miss('Kolb looked in on Rehm. The chain hung open.'); };
  pp.onHuntEnd = () => { v.walked = true; g.note('They have walked the whole train and found nobody. Now they think it went out of a window.'); };
  if (v.missed && !v.walked && !w.loose) g.after(1, () => pp.search('again'));
  g.on('alarm', () => { if (pp.rehm.alive && !w.loose) g.after(3, () => { if (v.mine && v.twin !== 'laid') miss('Kolb looked for the case.'); }); });
  // an alarm ends when nobody has anything left to go after
  let calm = 0; g.every(0.5, () => { if (!g.alarmed) { calm = 0; return; } calm = g.npcs.some((n) => n.alive && n.hostile && (n.mode === 'alert' || n.mode === 'search' || n.mode === 'investigate')) ? 0 : calm + 0.5; if (calm > 12) { g.alarmed = false; calm = 0; g.note('It is quiet again. They have gone back to their places, and they look twice now.'); for (const n of g.npcs) if (n.alive && n.mode === 'flee') n.resume(); } });

  // ---- the coupling between 6 and 7 ----------------------------------------------------------------------------------
  const cm = X(6, BODY + GAP / 2), redo = (id: string, prop: string, p: V3, yaw: number, o: Record<string, unknown>) => { L.removeDyn(id); L.addDyn(id, prop, p, yaw, o, false); }, c = v.c;
  const show = () => { redo('cock6', 'air_cock', P(6, BODY, -0.12, 0.8), 90, { shut: c.a }); redo('cock7', 'air_cock', P(7, 0, -0.12, 0.8), -90, { shut: c.b }); redo('hose', 'air_hose', [cm, -0.12, 0.8], 0, { parted: c.hose }); redo('coupler', 'screw_coupling', [cm, -0.72, 0.3], 0, { slack: c.screw ? 1 : 0, off: !!v.loose }); }; if (c.a || c.b || c.hose || c.screw) show();
  const pocket = () => Math.abs(pl.pos.x - cm) < 0.8 && pl.pos.y < 1 && pl.pos.z > 0.6 && !v.loose, note1 = () => g.note('Coupling: shut the cock on each side, then the hose, then the screw, then the hook. A hose that parts with a cock open puts the brakes on, and then everybody comes.');
  g.zone([cm - 0.7, STEP - 0.2, 0.7], [cm + 0.7, 1, 1.9], note1, { when: () => !v.loose });
  for (const [id, k, x] of [['cock6', 'a', X(6, BODY) + 0.14], ['cock7', 'b', X(7) - 0.14]] as const) g.interact({ id: 'i' + id, pos: [x, -0.1, 0.82], r: 0.26, los: false, once: false, hold: 0.8, word: () => (c[k] ? 'open the air cock' : 'shut the air cock'), when: () => pocket() && !c.hose && aim(x, 0.32), use: () => { c[k] = !c[k]; show(); g.sound('valve_turn', [x, -0.1, 0.8], 0.8); g.noise(pl.pos.clone(), 3, 'odd'); } });
  /** looking down at that part of it */
  const aim = (x: number, r: number) => { const d = g.cam.getWorldDirection(tv), o = g.cam.position; if (d.y > -0.25) return false; const k = (-0.35 - o.y) / d.y; return Math.abs(o.x + d.x * k - x) < r; };
  const middle = () => pocket() && aim(cm, 0.36);
  g.interact({ id: 'hose', pos: [cm, -0.1, 0.8], r: 0.4, los: false, hold: 1.6, word: () => 'part the hose' + (c.a && c.b ? (inTunnel(cm) ? '' : ', loud') : ', a cock is open'), when: () => middle() && !c.hose, use: () => { c.hose = true; show(); g.sound('steam_burst', [cm, -0.2, 0.8], 1.2); g.sound('coupling', [cm, -0.2, 0.8], 0.9); g.noise(pl.pos.clone(), 14, 'break'); if (c.a && c.b) return; v.brakes = true; w.brakes = g.time; c.hose = false; g.after(1.4, () => { c.a = c.b = false; show(); }); g.sound('train_brake', undefined, 1); g.after(2.2, () => { g.alarm('The brakes went on. Somebody is at the coupling.', pl.pos.clone(), true); g.note('The hose parted with a cock open and the brakes went on. The driver has reset them. The timetable is late now by half a minute.'); }); } });
  let ratchet = 0; g.interact({ id: 'screw', pos: [cm, -0.4, 0.8], r: 0.4, los: false, hold: 5, word: () => 'slacken the screw' + (inTunnel(cm) ? '' : ', it squeals'), when: () => middle() && c.hose && !c.screw, tick: (f) => { const q = Math.floor(f * 6); if (q !== ratchet) { ratchet = q; g.sound('metal_groan', [cm, -0.7, 0.3], 0.55, { rate: 1.5 + q * 0.06 }); g.noise(pl.pos.clone(), 9, 'odd'); } }, use: () => { c.screw = true; show(); } });
  g.interact({ id: 'hook', pos: [cm, -0.4, 0.8], r: 0.4, los: false, hold: 1.2, once: false, word: 'lift the hook', when: () => middle() && c.screw, use: () => { if (where(pp.rehm.pos.x).i !== 7 && pp.rehm.alive) { g.note('Not yet. Rehm is not in his coach, and the case is where he is.'); return; } uncouple(); } });

  // ---- alone in the snow ---------------------------------------------------------------------------------------------
  const away: { o: THREE.Object3D; x: number; stat: boolean }[] = []; let quiet = -1, stage = 0;
  const cut = () => { if (away.length) return; for (const o of L.scene.children) { if (o === w.root || (o as THREE.InstancedMesh).isInstancedMesh || o.name.startsWith('line')) continue; const m = o as THREE.Mesh; let x = o.position.x; if (m.isMesh && !o.matrixAutoUpdate && m.geometry) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox!; x = (bb.min.x + bb.max.x) / 2 + o.position.x; if (bb.max.x - bb.min.x > 60) continue; } if (x < LOOSE_CUT && x > NOSE - 2) away.push({ o, x: o.position.x, stat: !o.matrixAutoUpdate }); } for (const n of g.npcs) if (n.pos.x < LOOSE_CUT) { n.d.passive = true; n.frozen = true; n.d.armed = false; } L.physics.boxes.push(wall); };
  /** where the train was: nobody steps off the end of the gangway by accident */
  const wall = dynBox([0.05, 3, 2.4], 'metal', { sight: false, bullet: false, tag: 'cut' }); wall.m.makeTranslation(LOOSE_CUT - 0.1, 1.2, 0); wall.inv.copy(wall.m).invert();
  const uncouple = () => { v.loose = { s: w.s, v: w.v }; show(); g.sound('coupling', [cm, -0.6, 0.4], 1.2); g.sound('metal_groan', [cm, -0.6, 0.4], 1); g.noise(pl.pos.clone(), 8, 'odd'); w.letGo(); cut(); g.note('Coach 7 is loose. It will roll on for a while.'); g.vars.looseT = g.time; };
  if (v.loose) { w.letGo(v.loose); w.loose!.v = 0; w.loose!.s += v.loose.v * v.loose.v / (2 * w.loose!.a); w.gone = 400; g.after(0, cut); }
  g.every(DT, () => { if (!w.loose || !away.length) return; const vis = w.gone < 130; for (const q of away) { q.o.position.x = q.x - w.gone; q.o.visible = vis && q.o.visible; if (q.stat) { q.o.updateMatrix(); q.o.updateMatrixWorld(true); } } for (const n of g.npcs) if (n.d.passive && n.pos.x < LOOSE_CUT && n.id !== 'madame') { n.model.group.visible = vis; n.model.group.position.x = n.pos.x - w.gone; } if (quiet < 0 && w.loose.v < 0.05) { quiet = g.time; stage = 0; } });
  // the silence: every sound has a reason and a place, and they come closer together only when he comes closer
  const kolb = pp.kolb, rehm = pp.rehm, S = (p: string | V3, wait = 0, o: Partial<Stop> = {}): Stop => ({ p, wait, ...o }); let round = 0, crunch = 0;
  const outside = () => { if (!kolb.alive || kolb.mode !== 'routine') { if (kolb.alive) g.after(3, outside); return; } const dn = g.door('s7wn'); dn.locked = false; g.openDoor(dn, true, kolb); g.after(1.6, () => { if (kolb.alive) g.closeDoor(dn, kolb); }); kolb.frozen = true; const from = kolb.pos.clone(), to = new THREE.Vector3(X(7, 0.7), GROUND, -2.7), t0 = g.time; const it = g.every(DT, () => { const k = Math.min(1, (g.time - t0) / 1.1); kolb.prev.copy(kolb.pos); kolb.pos.lerpVectors(from, to, k); kolb.pos.y = from.y + (to.y - from.y) * k * k; if (k < 1) return; it.dead = true; kolb.frozen = false; g.sound('step_snow', kolb.pos, 1.4); walk(); }); };
  /** down the corridor side, round the tail, back under the windows of the rooms, and once more */
  const walk = () => { const z = -3.0; pp.send(kolb, [S([X(7, 4), GROUND, z], 3), S([X(7, 8.5), GROUND, z], 2), S([TAIL + 1.5, GROUND, z], 4), S([TAIL + 1.8, GROUND, 0], 5, { yaw: 90 }), S([TAIL + 1.5, GROUND, -z], 2), S([X(7, 6), GROUND, -z], 5), S([X(7, 0.7), GROUND, -z], 7, { yaw: 60 }), S([X(7, 6), GROUND, -z], 2), S([TAIL + 1.8, GROUND, 0], 9, { yaw: 90 })]); kolb.d.torch = true; round++; };
  g.every(0.25, () => {
    if (quiet < 0 || g.over) return; const t = g.time - quiet, at = (n: number) => stage === n && ((stage++), true);
    if (t > 3 && at(0)) { g.sound('metal_groan', P(7, 6, -0.8, 0), 0.7); if (kolb.alive) g.say(kolb, 'guard_notice', 1); if (rehm.alive && pp.lying) pp.rouse(); }
    if (t > 8 && at(1) && kolb.alive && kolb.mode === 'routine') { pp.send(kolb, [S(P(7, 6.65, 0, NAVZ), 5, { yaw: 180 }), S('k_vest', 999)]); if (rehm.alive) { g.say(rehm, 'guard_notice', 1); pp.send(rehm, [S('r_night', 999)]); } }
    if (t > 24 && at(2)) outside(); if (t > 38 && at(3) && rehm.alive && rehm.mode === 'routine') { pp.send(rehm, [S(P(7, 0.7, 0, 0), 26, { yaw: 90 }), S('r_parl', 14), S(P(7, 0.7, 0, 0), 18, { yaw: 180 }), S('r_desk', 40, { pose: 'sit_desk' })]); }
    if (t > 44 && at(4) && rehm.alive) g.say(rehm, 'guard_lost', 1);
    if (rehm.alive && t > 60 && Math.floor(t / 17) !== Math.floor((t - 0.25) / 17)) g.say(rehm, 'guard_lost', 0.8); if (Math.random() < 0.05) g.sound(Math.random() < 0.6 ? 'clockwork_tick' : 'metal_groan', P(7, 2 + Math.random() * 11, -0.7, 0), 0.35, { rate: 1.4 + Math.random() * 0.6 });
    if (kolb.alive && kolb.pos.y < -1 && kolb.state.speed > 0.2 && (crunch += 0.25) >= 0.5) { crunch = 0; g.sound('step_snow', kolb.pos, 1.5, { ref: 3 }); } void round;
  });

  // ---- waiting ------------------------------------------------------------------------------------------------------------
  // Lying still in a safe place with the watch in his hand, the minutes go by. It stops by itself: well before every tunnel, wherever he lies,
  // so that he hears the whistle and feels the pressure in his own time; before a ramp, once he has the case; and when anybody moves within a coach's length.
  let still = 0, fast = 1; const at0 = new THREE.Vector3();
  g.every(0.1, () => {
    const p = pl.pos; if (p.distanceTo(at0) > 0.06 || !g.input.held.has('notebook') || pl.crouchT < 0.5) { at0.copy(p); still = 0; } else still += 0.1;
    const next = RAMPS.find((r) => r.at > w.time()), near = g.npcs.some((n) => n.alive && !n.d.passive && Math.abs(n.pos.y - p.y) < 3 && Math.abs(n.pos.x - p.x) < (w.outside(p) ? 3 : n.state.speed > 0.1 ? 13 : 7) && (n.state.speed > 0.1 || n.mode !== 'routine')), low = World.safe(p, pl.height);
    const ok = still > 1.6 && g.time > busy.until && !g.over && !g.alarmed && !pp.hunt && !w.loose && !near && (w.bore ? low : w.until(p.x) > (low ? 8 : 16)) && (!v.mine || (w.v > 9 && !(next && next.at - w.time() < 18)));
    fast = ok ? Math.min(6, fast + 0.8) : 1; if (g.timeScale !== fast && (ok || g.timeScale > 1)) g.timeScale = fast;
  });

  // ---- off the train ---------------------------------------------------------------------------------------------------
  const outNow = () => { const p = pl.pos; return !pl.mantle && w.outside(p) && p.y < 1.2 && !(Math.abs(p.z) < 1.4 && p.x < X(7, 13)) ; };
  const over = () => { const d = g.cam.getWorldDirection(tv), p = pl.pos; return p.x > X(7, 13.3) && Math.abs(p.z) < 1.5 ? d.x > 0.4 || Math.abs(d.z) > 0.6 : d.z * Math.sign(p.z) > 0.35; };
  const jump = g.interact({ id: 'jump', pos: [0, 0, 0], r: 0.9, los: false, once: false, hold: 0.45, word: () => (w.v < 1 ? 'step off into the snow' : w.v < 9 ? 'jump into the snow' : 'too fast to jump'), when: () => v.mine && outNow() && over() && !w.bore, use: () => {
    const x = pl.pos.x; if (w.v >= 9) { const r = RAMPS.find((q) => q.at > w.time()); g.note(`Seventy kilometres an hour. That is death. On the ramps she climbs at walking pace${r ? `: ${clock(r.at + shift())}` : ''}.`); return; } if (onBridge(x, w.s)) { g.note('A bridge. Nothing down there but air.'); return; }
    g.complete('off'); g.sound('step_snow', undefined, 1.4); g.win(w.loose ? 'Off the coach and up into the trees. In an hour somebody will ask the border why the last coach is missing.' : v.missed ? 'Into the snow on the ramp, with their torches in the windows behind you.' : 'Into the snow on the ramp. The red lamp goes round the bend, and nobody on that train has missed a thing.');
  } });
  g.every(DT, () => { const d = g.cam.getWorldDirection(tv); jump.pos.copy(g.cam.position).addScaledVector(d, 0.6); });

  // ---- the border --------------------------------------------------------------------------------------------------------
  if (hard) { g.every(1, () => { const t = w.time(); if (w.loose) return; if (t > BORDER - 420 && !v.border) { v.border = 1; g.note(`The border is at 02:30. ${v.mine ? 'One' : 'Two'} more ramp${v.mine ? '' : 's'} before it.`); } if (t > BORDER) g.fail('The border. Forty names have gone over it.'); }); }
  else g.every(DT, () => { const t = w.time(); if (!w.loose && w.bore && t > 2880 + 62 && t < 2880 + 63) { w.late += 1440; g.vars.late = w.late; } });
  return { miss, uncouple, spot: spotNow, page };
}
const tv = new THREE.Vector3();
