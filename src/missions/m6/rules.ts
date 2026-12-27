/** NIGHT EXPRESS: what can be done on the train. State that must survive a checkpoint lives in g.vars. */
import * as THREE from 'three';
import { DT, type Game } from '../../game';
import type { Npc, Stop } from '../../actors/npc';
import type { V3 } from '../../core/mesh';
import { dynBox } from '../../world/physics';
import { DOORS, DUCTS, HATCHES, type Room } from './build';
import { BODY, BORDER, BORES, FAST, GAP, GROUND, KM0, LIST, LOOSE_CUT, NAVZ, NOSE, P, PART, PITCH, RAMPS, STATIONS, STEP, SUPPER, TAIL, X, afterValve, beside, clock, dist, where } from './plan';
import type { People } from './people';
import { World, onBridge } from './world';
import { short } from '../../cause';
import { ending } from './ending';
import { busy } from './chance';

export interface Vars {
  late: number; /** what is in the notebook, oldest first */ facts: string[]; key: boolean; /** the courier's case */ mine: boolean; /** its double */ twin: 'hold' | 'mine' | 'laid' | 'gone'; chainkey: boolean; chain: 'on' | 'open' | 'off'; /** the chain is unlocked and hangs over the bed frame: so many links still to lay down */ links?: number; /** the ring in the bed frame was loosened while he was at supper */ ring?: boolean;
  /** they know it is gone */ missed: boolean; /** there has been an alarm: weapons up to the end of the night */ uneasy?: boolean; walked: boolean; c: { a: boolean; b: boolean; hose: boolean; screw: boolean }; loose: { s: number; v: number } | null; /** where they sat when it came apart */ aboard?: Record<string, number>; rang: boolean; brakes: boolean; border: number; /** what he has overheard */ heard?: string[]; /** when supper ended before its time, the first and the second: the lights went, or the telephone rang */ early?: number; early2?: number;
}
/** Doors that a key opens. Everything else on the train slides. */
export const LOCKED = ['s6wn', 's6ws', 's6en', 's6es', 's7wn', 's7ws', 'rear', 'd2c', 'd3a', 'd3c'];

export function rules(g: Game, w: World, pp: People) {
  const v = g.vars as unknown as Vars, L = g.level, pl = g.player, hard = !g.skill.easy, dyn = (id: string, on: boolean) => { const q = L.dyn[id]; if (q) q.visible = on; };
  v.facts = (v.facts ?? []).filter((f) => !f.startsWith('These are the engine')); /* it stands under the list now */ v.c ??= { a: false, b: false, hose: false, screw: false }; v.twin ??= 'hold'; v.chain ??= 'on';
  g.objective('case', 'Take the courier\'s case. Forty of our people are in it.'); g.objective('off', 'Leave the train with it before the border, 02:30.');

  // ---- the page: watch, the next tunnels, what has been learnt -------------------------------------------------
  /** Everybody but Expert puts the list right when she runs late. Hard and Expert read the engine's times, as printed; on Normal it says from when to when it is beside the place where he stands. */
  const shift = () => (g.skill.expert ? 0 : w.late), sec = (n: number) => `${Math.round(n)} s`;
  const page = () => {
    const now = g.time, out: string[] = [], t = now - shift(), km = (d: number) => (KM0 + d / 1000).toFixed(1);
    out.push(`Watch  ${clock(now)}`); if (!w.loose) {
      const x = Math.max(0, pl.pos.x), line: [number, string][] = [], put = (at: number, dur: number, d0: number, what: string) => { if (hard) { line.push([at, `${clock(at + shift())}   ${sec(dur)}   ${what}`]); return; } const [a, e] = beside(d0, dist(at + dur), x); line.push([a, `${clock(a + shift())} to ${clock(e + shift())}   ${what}`]); }, gone = (at: number, dur: number) => at + dur < t - (hard ? 0 : (x + PITCH - NOSE) / FAST);
      LIST.map((q, i) => ({ q, i })).filter(({ q }) => !gone(q.at, q.dur + 8)).slice(0, hard ? 5 : 4).forEach(({ q, i }) => put(q.at, q.dur, BORES[i].d0, `${q.name}${g.skill.expert ? `  km ${km(BORES[i].d0)}` : ''}`));
      const r = RAMPS.find((q) => q.at + q.dur > t); if (r) line.push([r.at, hard ? `${clock(r.at + shift())}   ${sec(r.dur)}   ramp, walking pace` : `${clock(r.at + shift())} to ${clock(r.at + r.dur + shift())}   ramp, walking pace`]); // she slows down everywhere at once
      const s = STATIONS.find((q) => !gone(q.at, q.dur)); if (s) put(s.at, s.dur, dist(s.at), `${s.name}, man on the platform`);
      if (!hard) out.push('Tunnels, for the place where I stand:'); out.push(...line.sort((a, b) => a[0] - b[0]).map((q) => q[1])); if (hard) out.push('These are the engine\'s times. The last coach goes in 7 seconds later and comes out 7 seconds later.');
    }
    out.push(...v.facts.slice(-4).reverse()); g.notebook.notes = out.reverse(); g.notebook.dirty = true;
  };
  g.notebook.addNote = (t: string) => { if (!v.facts.includes(t)) v.facts.push(t); page(); };
  if (!v.facts.length) v.facts.push('Outside in a tunnel: only the bellows, lying low, or the pocket beside them. Never the roof, never the footboard. 30 cm.', 'Crouched and still, with this page open, the minutes go by six times as fast. Near a tunnel they do not.');
  let was = -1; g.every(0.1, () => { const s = Math.floor(g.time); if (s !== was && (g.input.held.has('notebook') || was < 0)) { was = s; page(); } }); page();

  let seenOne = false; w.onBoard = (km, now, book) => { const t = `${now}  km ${km}. By the book ${book}.`; if (!seenOne) { seenOne = true; g.note(t); } else g.notebook.addNote(t); v.facts = v.facts.filter((f) => f === t || !/By the book/.test(f)); page(); };

  w.onSeen = (name) => { g.tell(`The stationmaster at ${name} looked straight at me. He has a telephone.`); g.after(11, () => { if (!g.over && !w.loose) g.alarm(`${name} rang the train: somebody is outside.`, pl.pos.clone(), true); }); };

  // ---- the first tunnel takes the lantern ---------------------------------------------------------------------
  const lx = X(0, 2.45), hit = BORES[0].d0 - NOSE + lx; if (w.s > hit) L.removeDyn('lantern'); else {
    const it = g.every(DT, () => { if (w.s < hit) { const q = L.dyn.lantern; if (q) q.rotation.z = Math.sin(g.time * 5.3) * 0.1 - 0.16; return; } it.dead = true; L.removeDyn('lantern'); const p = new THREE.Vector3(lx, 1.55, 1.75); g.sound('glass_break', p, 1.2, { ref: 3 }); g.sound('spark_burst', p, 1.2, { ref: 3 }); for (let k = 0; k < 26; k++) g.fx.puff('spark', p, new THREE.Vector3(6 + Math.random() * 9, (Math.random() - 0.3) * 4, -Math.random() * 1.5), 0.06, 0.6, { add: true, glow: 1, op: 1, g: 6, grow: 0 }); g.after(1.2, () => g.tell('The tunnel wall took the lantern off its hook. That is how much room there is outside: none.')); });
  }

  // ---- up and down between the coaches ------------------------------------------------------------------------
  const lift = (to: V3, dur: number) => { if (to[1] < pl.pos.y - 0.5) { /* down: out over the edge first, then down the rungs */ const y = pl.pos.y; pl.mantle = { from: pl.pos.clone(), to: new THREE.Vector3(to[0], y, to[2]), t: 0, dur: dur * 0.45 }; pl.vel.set(0, 0, 0); const it = g.every(DT, () => { if (pl.mantle) return; it.dead = true; if (pl.dead) return; pl.pos.set(to[0], y, to[2]); pl.mantle = { from: pl.pos.clone(), to: new THREE.Vector3(...to), t: 0, dur: dur * 0.75 }; }); g.sound('metal_step_above', pl.pos, 0.35); return; } pl.mantle = { from: pl.pos.clone(), to: new THREE.Vector3(...to), t: 0, dur }; pl.vel.set(0, 0, 0); g.sound('metal_step_above', pl.pos, 0.35); };
  const ladder = (id: string, x: number, z: number, low: V3, high: V3) => {
    g.interact({ id: id + 'u', pos: [x, low[1] + 1.35, z], r: 0.42, once: false, word: 'climb up', when: () => pl.pos.y < low[1] + 0.8 && Math.abs(pl.pos.x - x) < 1.4, use: () => { lift(high, 1.5); g.noise(pl.pos.clone(), 3, 'step'); } });
    g.interact({ id: id + 'd', pos: [x, high[1] + 0.15, z], r: 0.4, once: false, word: 'climb down', when: () => pl.pos.y > high[1] - 0.4 && Math.abs(pl.pos.x - x) < 1.6, use: () => { lift(low, 1.4); g.noise(pl.pos.clone(), 3, 'step'); } });
  };
  for (let i = 0; i < 7; i++) for (const z of [-1, 1]) ladder(`lad${i}${z}`, X(i, BODY) + 0.12, z * 1.05, [X(i, BODY + 0.72), STEP + 0.02, z * 1.2], [X(i, BODY + 0.72), 2.32, z * 0.3]);
  ladder('ladt', X(7, 13.42), 1.1, [X(7, 13.85), 0.02, 1.0], [X(7, 12.9), 3.26, 0.9]);
  g.interact({ id: 'ladtw', pos: [X(7, 13.2), 3.9, 0], r: 0.4, los: false, once: false, word: 'climb down', when: () => pl.pos.y > 2.86 && pl.pos.x > X(7, 12.5) && !pl.mantle && g.cam.getWorldDirection(tv).x > 0.35, use: () => { lift([X(7, 13.85), 0.02, 1.0], 1.4); g.noise(pl.pos.clone(), 3, 'step'); } }); // along the whole edge: he feels his way to the ladder

  // ---- the ducts over the corridors: up from the floor and down again without a jump ---------------------------
  for (const i of DUCTS) for (const h of HATCHES) {
    const gr = L.grates.find((q) => q.d.id === `hatch${i}${h.id}`)!, x = X(i, h.u), at: V3 = [x + h.n[0] * 0.02, 2.4, h.z + h.n[2] * 0.02], away = (d: number, y: number): V3 => [x + h.n[0] * d, y, h.z + h.n[2] * d], near = () => Math.hypot(pl.pos.x - x, pl.pos.z - h.z);
    g.interact({ id: gr.d.id + 'u', pos: at, r: 0.5, once: false, word: () => (gr.open ? 'climb into the air duct' : 'fold up the grille'), when: () => !pl.mantle && pl.pos.y < 0.8 && near() < 1.3, use: () => { if (!gr.open) { gr.setOpen(); L.sound.closed.set(gr.d.id, 0); g.sound('vent_grate_off', at, 0.7); g.noise(new THREE.Vector3(...at), 3.4, 'odd'); return; } g.input.crouchOn = true; lift(away(-0.45, 2.11), 1.3); g.noise(pl.pos.clone(), 2.5, 'odd'); } });
    g.interact({ id: gr.d.id + 'd', pos: away(0.1, 2.35), r: 0.6, once: false, word: 'let yourself down', when: () => gr.open && !pl.mantle && pl.pos.y > 1.8 && near() < 1.2, use: () => { lift(away(0.52, 0.02), 1.5); g.noise(pl.pos.clone(), 2.5, 'odd'); } });
  }

  // steps on a roof come through the ceiling: sheet iron is a drum, and the train masks less inside than out in the wind
  const noise = g.noise.bind(g), QUIET = [1, 1, 1.1, 1.3, 0.6, 1.3, 1.7, 1.7]; g.noise = (p, r, kind, from) => { noise(p, r, kind, from); const c = where(p.x); if (from || p.y < 2.9 || p.y > 4 || c.gap || c.i < 1 || c.i > 7) return; noise(new THREE.Vector3(p.x, 1.7, c.i === 1 || c.i === 5 ? 0 : -0.96), r * QUIET[c.i], kind, from); };

  let drum = -1e9; g.on('notice', (x) => { const n = x as Npc; if (n.noticeKind !== 'hear' || pl.pos.y < 2.9 || g.time - drum < 25 || Math.abs(n.pos.x - pl.pos.x) > 14) return; drum = g.time; g.tell(`${short(n)} has heard a step on the roof over his head.${g.skill.easy ? ' With {walk} held down nobody hears one.' : ''}`); });

  for (const q of L.grates) if (q.d.id.startsWith('flap')) { q.box.sight = true; q.d.word = 'undo the canvas'; } // canvas, not a grille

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
    const it = g.interact({ id: 'lock' + id, pos: at, r: 0.5, once: false, los: true, word: () => (v.key ? 'unlock' : 'force the lock' + (inTunnel(at.x) ? '' : ', loud')), hold: v.key ? 0.7 : 2.6, when: () => { it.pos.y = pl.crouchT > 0.5 ? 0.9 : 1.32; /* whoever crouches looks at its lower half */ return d.locked; }, use: () => { const q = v.key; d.locked = false; g.sound(q ? 'square_key' : 'metal_groan', at, 1); if (!q) g.sound('door_metal_open', at, 1); g.noise(at, q ? 2.5 : 17, 'odd'); } }); it.holdSound = 'lock_pick'; void out;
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
  const chainI = g.interact({ id: 'chain', pos: [X(7, 4.85), 0.16, 1.05], r: 0.42, once: false, word: () => (v.ring ? 'lift the chain out' : v.chain === 'open' ? 'lay a link down' : v.chainkey ? 'unlock the chain' : 'break the chain' + (inTunnel(X(7, 5)) ? '' : ', loud')), hold: 1.5, when: () => !v.mine && v.chain !== 'off' && spotNow() === 'bed', tick: () => { chainI.holdSound = v.chain === 'open' ? undefined : 'lock_pick'; }, use: () => {
    // without a tunnel over it, a chain is laid down link by link, each while he breathes out
    const deaf = inTunnel(chainI.pos.x) || !pp.lying; if (!v.ring && v.chainkey && !deaf) {
      if (v.chain === 'on') { v.chain = 'open'; v.links = 5; chainI.hold = 0.9; g.sound('chain_link', chainI.pos, 0.2, { rate: 1.2 }); g.note('Unlocked. Five links lie over the frame of the bed. While he breathes out I can lay one down. When he is still, so am I.'); return; }
      const quiet = pp.snoring() > 0; g.sound('chain_link', chainI.pos, quiet ? 0.3 : 1); if (!quiet) g.noise(chainI.pos, 3.6, 'clink'); if (--v.links! > 0) return; v.chain = 'off'; return;
    }
    v.chain = 'off'; const soft = v.ring || v.chainkey; g.sound(soft ? 'chain_link' : 'chain_snap', chainI.pos, v.ring ? 0.35 : 1); g.noise(chainI.pos, v.ring ? 0.4 : soft ? 3.6 : 15, soft ? 'clink' : 'break'); } });

  // What one can do while the saloon is empty: the chain runs through a ring in the bed frame. Loosened beforehand it comes away in the hand, without key, noise or tunnel.
  g.interact({ id: 'ring', word: 'loosen the ring under the bed', pos: [X(7, 4.85), 0.2, 0.98], r: 0.45, once: false, hold: 5, when: () => !v.ring && !v.mine && v.chain === 'on' && spotNow() !== 'bed', use: () => { v.ring = true; g.sound('screw_turn', undefined, 0.6); g.noise(pl.pos.clone(), 2, 'clink'); g.note('There is a ring in the bed frame, with a rubbed place where a chain goes through. It hangs by one thread now. He will not see that in the dark. On the desk in the next room stands a telephone: it rings in the dining car.'); } }).holdSound = 'screw_turn';

  // ---- it is missed ------------------------------------------------------------------------------------------------
  const miss = (reason: string) => { if (v.missed || g.over || w.loose) return; v.missed = true; v.twin = v.twin === 'laid' ? 'gone' : v.twin; g.note(`${reason} They are searching the train, coach by coach, from the tail towards the engine. Three men with torches. They cannot open a bolted door. Between the coaches one of them unlaces the canvas and looks out, over the bellows and into the pocket on that side. Nobody puts his head out in a tunnel.`); g.vars.alarmReason = reason; g.sound('radio_squelch', undefined, 0.5); pp.search(reason); };
  // ---- the dining car's light: thirty seconds of candles, and Rehm has had enough of the evening -------------------
  if (v.early) pp.early = v.early; if (v.early2) pp.early2 = v.early2;
  const panel = g.fuseBox('panel', [X(4, 1.24), 1.5, 0.84], 'dining', { hold: 0.9, onCut: (how) => {
    if (how === 'hand') pp.relight(() => panel.restore());
    if (v.early || pp.part !== 'supper' || w.time() > SUPPER[0][1] - 30) { g.tell(how === 'hand' ? 'The dining car is on its candles. The waiter comes through the kitchen to put it right.' : 'The panel is finished. The dining car stays on its candles.'); return; }
    v.early = pp.early = w.time() + 24; g.note(`The dining car is on its candles. ${how === 'hand' ? 'The waiter will come through the kitchen to this panel, and ' : ''}Rehm will not sit in the dark for long. He takes his case and goes to bed.`);
  } });
  pp.onHome = () => { g.after(30, talk); g.after(62, () => { if (v.twin === 'laid' && pp.rehm.alive) miss('Rehm opened the case at his desk and found it empty.'); else if (v.mine && !v.missed && v.twin !== 'laid') miss('Rehm came for his case and it was gone.'); }); };
  // The telephone in his parlour rings in the dining car. Whoever has seen to the bed need not sit behind the curtain until the clock sends them home.
  let rang7 = false; g.interact({ id: 'phone7', pos: [X(7, 11.78), 0.86, 1.06], r: 0.36, once: false, word: 'ring the dining car', when: () => !rang7 && pp.part === 'supper' && !w.loose && !g.alarmed && pp.kolb.alive && pp.kolb.mode === 'routine', use: () => {
    rang7 = true; const second = w.time() > SUPPER[0][1], end = w.time() + 14; g.sound('phone_pickup', undefined, 0.8); for (const t of [0.9, 3.4]) g.after(t, () => g.sound('phone_ring', [X(7, 11.78), 0.9, 1.06], 0.22, { rate: 1.1 })); g.after(6, () => { g.sound('phone_pickup', undefined, 0.6); g.tell('It rings in the dining car. Kolb answers, twice, and then says to somebody: "Nobody there. It is our own coach." They are coming. Behind the curtain in the bedroom, now.'); }); g.noise(pl.pos.clone(), 2, 'odd');
    if (second) v.early2 = pp.early2 = Math.min(pp.early2, end); else v.early = pp.early = Math.min(pp.early, end); g.after(70, () => { rang7 = false; });
  } });
  // He goes through the bedroom first. The curtain hides whoever keeps still.
  // Between its two halves is a slit of six centimetres. On his way to the parlour Kolb waits for the door forty centimetres from it, and a point on a line through a slit is a whole man to him. So the cloth is shut to a passing look, for whoever crouches behind it and does not move; a man who is looking for somebody has the slit.
  const cloth = dynBox([0.015, 1.05, 0.37], 'fabric', { bullet: false, move: false, on: false, tag: 'curtain7' }); cloth.m.makeTranslation(X(7, 7.92), 1.05, -0.09); cloth.inv.copy(cloth.m).invert(); L.physics.boxes.push(cloth);
  g.every(0.05, () => { cloth.on = pl.pos.x > X(7, 7.93) && pl.pos.x < X(7, 8.6) && pl.pos.z < 0.3 && pl.pos.z > PART && pl.crouchT > 0.5 && pl.still > 0.3 && [pp.kolb, pp.rehm].every((n) => n.dead || n.mode === 'routine' || n.mode === 'notice'); });
  pp.onRound = () => { const k = pp.kolb, c = new THREE.Vector3(X(7, 7.97), 1.2, -0.1), hid = () => pl.pos.x > X(7, 7.9) && pl.pos.x < X(7, 8.7) && pl.pos.z < 0.35 && pl.pos.z > -0.5; if (!hid()) return; g.sound('guard_notice', k.pos, 0.35, { bus: 'voice', ref: 2 });
    const from = pl.pos.clone(), t0 = g.time, it = g.every(0.1, () => { const e = g.time - t0; if (e > 4 || !k.alive || k.mode !== 'routine' || !hid()) { it.dead = true; return; } if (e > 0.8 && (pl.pos.distanceTo(from) > (g.skill.easy ? 0.4 : 0.12) || (pl.crouchT < 0.5 && !g.skill.easy))) { it.dead = true; k.lastSeen.copy(pl.pos); k.poi.copy(pl.pos); k.goAlert(false); g.tell(pl.crouchT < 0.5 ? 'Kolb felt a shoulder behind the cloth.' : 'The curtain moved, and Kolb was standing in front of it.'); } }); g.after(1.4, () => { if (k.mode === 'routine') g.sound('cloth', c, 0.9); }); g.after(3, () => { if (k.mode === 'routine') g.sound('cloth', c, 0.5); }); };
  // What one hears through a wooden wall while one waits: it is also the second way out of this.
  const near7 = () => !w.outside(pl.pos) && pl.pos.x > X(7, 1.4) && pp.rehm.alive && pp.kolb.alive && pp.kolb.mode === 'routine' && !w.loose, hear = (id: string, text: string) => { const h = (v.heard ??= []); if (h.includes(id) || !near7()) return; h.push(id); g.sound('guard_idle', pp.rehm.pos, 0.5, { bus: 'voice', ref: 2 }); g.after(1.6, () => g.sound('guard_idle', pp.kolb.pos, 0.4, { bus: 'voice', ref: 2, rate: 0.94 })); g.after(2.4, () => g.note(text)); };
  const talk = () => { if (v.early || v.early2) hear('line', 'Through the wall. Kolb: "A dead line. The snow has the wires again." Rehm: "Then look behind the doors all the same."'); g.after(13, () => hear('hook', 'Through the wall. Rehm: "And if they come from outside?" Kolb: "Then they need not come in at all. Two cocks, a hose, a screw and a hook, and this coach stays behind on the mountain. That is why I sleep at the front end."')); };
  pp.onLook = () => { if (v.mine && v.twin !== 'laid') miss('Kolb looked in on Rehm. The chain hung open.'); };
  pp.onHuntEnd = () => { v.walked = true; g.tell('They have walked the whole train and found nobody. Now they think it went out of a window.'); };
  if (v.missed && !v.walked && !w.loose) g.after(1, () => pp.search('again'));
  g.on('alarm', () => { if (pp.rehm.alive && !w.loose) g.after(3, () => { if (v.mine && v.twin !== 'laid') miss('Kolb looked for the case.'); }); });
  // an alarm ends when nobody has anything left to go after
  const uneasy = () => { for (const n of g.npcs) if (n.alive && n.hostile && !n.d.passive) n.ready = true; }; if (v.uneasy) g.after(0.1, () => { /* from a checkpoint: the crew are in their hiding places again */ uneasy(); const dens = Object.entries(L.b.marks).filter(([k]) => k.startsWith('flee')).map(([k, m]) => ({ k, p: new THREE.Vector3(...m.pos) }));
    for (const n of g.npcs) if (n.alive && n.d.civilian && !n.d.passive && n !== pp.rehm) { const den = dens.sort((a, b) => a.p.distanceTo(n.pos) - b.p.distanceTo(n.pos))[0]; n.d.route = [{ p: den.k, wait: 9999, pose: 'cower' }]; n.stop = 0; n.pos.copy(den.p); n.prev.copy(den.p); n.resume(); } });
  let calm = 0; g.every(0.5, () => { if (!g.alarmed) { calm = 0; return; } calm = g.npcs.some((n) => n.alive && n.hostile && (n.mode === 'alert' || n.mode === 'search' || n.mode === 'investigate')) ? 0 : calm + 0.5; if (calm > 12) { g.alarmed = false; calm = 0; g.tell('It is quiet again, but nobody believes it. The guards walk with their weapons up, and the crew have shut themselves in.'); v.uneasy = true; uneasy(); for (const n of g.npcs) if (n.alive && n.mode === 'flee') { if (n === pp.rehm) { n.resume(); continue; } /* the others stay where they have hidden, behind a shut door */ const d = L.doors.filter((q) => q.target > 0.5).sort((a, b) => a.center.distanceTo(n.pos) - b.center.distanceTo(n.pos))[0]; if (d && d.center.distanceTo(n.pos) < 2.4) g.closeDoor(d, n); } } });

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
  g.interact({ id: 'hook', pos: [cm, -0.4, 0.8], r: 0.4, los: false, hold: 1.2, once: false, word: 'lift the hook', when: () => middle() && c.screw, use: () => { if (where(pp.rehm.pos.x).i !== 7 && pp.rehm.alive) { g.tell('Not yet. Rehm is not in his coach, and the case is where he is.' + (pp.part === 'supper' ? ' The telephone in his parlour rings in the dining car.' : '')); return; } uncouple(); } });

  // an open flap works both ways
  { const it = g.every(0.5, () => { const q = where(pl.pos.x); if (!q.gap || !w.outside(pl.pos) || pl.pos.y > 1 || !L.grates.some((x) => x.d.id === 'flap' + q.i && x.open)) return; it.dead = true; g.after(1.5, () => g.note('The canvas hangs open behind me now. Whoever walks through can see out here. Not a place to wait.')); }); }

  // ---- alone in the snow ---------------------------------------------------------------------------------------------
  const away: { o: THREE.Object3D; x: number; stat: boolean; was?: boolean }[] = [], /** who sits in the coaches that go away, and where */ aboard = new Map<Npc, number>(); let quiet = -1, stage = 0;
  const cut = () => { if (away.length) return; for (const o of L.scene.children) { if (o === w.root || (o as THREE.InstancedMesh).isInstancedMesh || o.name.startsWith('line')) continue; const m = o as THREE.Mesh; let x = o.position.x; if (m.isMesh && !o.matrixAutoUpdate && m.geometry) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox!; x = (bb.min.x + bb.max.x) / 2 + o.position.x; if (bb.max.x - bb.min.x > 60) continue; } if (x < LOOSE_CUT && x > NOSE - 2) away.push({ o, x: o.position.x, stat: !o.matrixAutoUpdate }); } for (const n of g.npcs) if (n.pos.x < LOOSE_CUT) { n.d.passive = true; n.frozen = true; n.d.armed = false; aboard.set(n, ((v.aboard ??= {})[n.id] ??= n.pos.x)); } L.physics.boxes.push(wall); };
  /** where the train was: nobody steps off the end of the gangway by accident */
  const wall = dynBox([0.05, 3, 2.4], 'metal', { sight: false, bullet: false, tag: 'cut' }); wall.m.makeTranslation(LOOSE_CUT - 0.1, 1.2, 0); wall.inv.copy(wall.m).invert();
  const uncouple = () => { v.loose = { s: w.s, v: w.v }; show(); g.sound('coupling', [cm, -0.6, 0.4], 1.2); g.sound('metal_groan', [cm, -0.6, 0.4], 1); g.noise(pl.pos.clone(), 8, 'odd'); w.letGo(); cut(); g.tell('Coach 7 is loose. It will roll on for a while.'); g.vars.looseT = g.time; };
  if (v.loose) { w.letGo(v.loose); w.loose!.v = 0; w.loose!.s += v.loose.v * v.loose.v / (2 * w.loose!.a); w.gone = 400; g.after(0, cut); }
  let glows = false; g.every(DT, () => { if (!w.loose || !away.length) return; const vis = w.gone < (w.curl === null ? 130 : 200); L.scene.userData.apart = { x: LOOSE_CUT, gone: w.gone, seen: vis }; /* for the realistic picture, which draws coaches of its own */ if (vis && w.curl !== null && !glows) { glows = true; for (const q of (L.scene as THREE.Scene & { coaches?: { m: THREE.Object3D }[] }).coaches ?? []) q.m.visible = true; } /* in the last look their lit rooms are what one sees of them */ for (const q of away) { q.o.position.x = q.x - w.gone; if (!vis) { if (q.o.visible) q.was = true; q.o.visible = false; } else if (q.was) { q.was = false; q.o.visible = true; } if (q.stat) { q.o.updateMatrix(); q.o.updateMatrixWorld(true); } } for (const [n, x] of aboard) { n.model.group.visible = vis; n.pos.x = n.prev.x = x - w.gone; } if (quiet < 0 && w.loose.v < 0.05) { quiet = g.time; stage = 0; } });
  // the silence: every sound has a reason and a place, and they come closer together only when he comes closer
  const kolb = pp.kolb, rehm = pp.rehm, S = (p: string | V3, wait = 0, o: Partial<Stop> = {}): Stop => ({ p, wait, ...o }); let round = 0, crunch = 0;
  const outside = () => { if (!kolb.alive || kolb.mode !== 'routine') { if (kolb.alive) g.after(3, outside); return; } const dn = g.door('s7wn'); dn.locked = false; g.openDoor(dn, true, kolb); g.after(1.6, () => { if (kolb.alive) g.closeDoor(dn, kolb); }); kolb.frozen = true; const from = kolb.pos.clone(), to = new THREE.Vector3(X(7, 0.7), GROUND, -2.7), t0 = g.time; const it = g.every(DT, () => { const k = Math.min(1, (g.time - t0) / 1.1); kolb.prev.copy(kolb.pos); kolb.pos.lerpVectors(from, to, k); kolb.pos.y = from.y + (to.y - from.y) * k * k; if (k < 1) return; it.dead = true; kolb.frozen = false; g.sound('step_snow', kolb.pos, 1.4); walk(); }); };
  /** down the corridor side, round the tail, back under the windows of the rooms, and once more */
  const walk = () => { const z = -3.0; pp.send(kolb, [S([X(7, 4), GROUND, z], 3), S([X(7, 8.5), GROUND, z], 2), S([TAIL + 1.5, GROUND, z], 4), S([TAIL + 1.8, GROUND, 0], 5, { yaw: 90 }), S([TAIL + 1.5, GROUND, -z], 2), S([X(7, 6), GROUND, -z], 5), S([X(7, 0.7), GROUND, -z], 7, { yaw: 60 }), S([X(7, 6), GROUND, -z], 2), S([TAIL + 1.8, GROUND, 0], 9, { yaw: 90 })]); kolb.d.torch = true; round++; };
  // while it rolls out he hears them find out, and what they are going to do about it
  const said = new Set<string>(), aloud = (id: string, text: string) => { if (said.has(id) || !kolb.alive || kolb.mode !== 'routine' || pl.pos.distanceTo(kolb.pos) > 14) return; said.add(id); g.say(kolb, 'guard_idle', 0.8); g.after(1.2, () => { if (!g.over) g.tell(text); }); };
  g.every(0.25, () => {
    if (w.loose && !g.over && !w.bore && quiet < 0) { if (g.time - w.loose.t > 9 && w.loose.v < 15) aloud('slow', 'Through the wall. Kolb: "She is losing way. There is no station here."'); if (w.loose.v < 5) aloud('lamp', 'Kolb, at the front door: "No lamp ahead. No engine. There is no train."'); }
    if (quiet > 0 && g.time - quiet > 10 && g.time - quiet < 24 && rehm.alive) aloud('plan', 'Rehm: "Then where is it?" Kolb: "Gone. I climb down and go round once with the torch. You stand at the front door and shout if you see anybody."');
    if (quiet < 0 || g.over) return; const t = g.time - quiet, at = (n: number) => stage === n && ((stage++), true);
    if (t > 3 && at(0)) { g.sound('metal_groan', P(7, 6, -0.8, 0), 0.7); if (kolb.alive) g.say(kolb, 'guard_notice', 1); if (rehm.alive && pp.lying) pp.rouse(); }
    if (t > 8 && at(1) && kolb.alive && kolb.mode === 'routine') { pp.send(kolb, [S(P(7, 6.65, 0, NAVZ), 5, { yaw: 180 }), S('k_vest', 999)]); if (rehm.alive) { g.say(rehm, 'guard_notice', 1); pp.send(rehm, [S('r_night', 999)]); } }
    if (t > 24 && at(2)) outside(); if (t > 38 && at(3) && rehm.alive && rehm.mode === 'routine') { pp.send(rehm, [S(P(7, 0.7, 0, 0), 26, { yaw: 90 }), S('r_parl', 14), S(P(7, 0.7, 0, 0), 18, { yaw: 180 }), S('r_desk', 40, { pose: 'sit_desk' })]); }
    if (t > 44 && at(4) && rehm.alive) g.say(rehm, 'guard_lost', 1);
    if (rehm.alive && t > 60 && Math.floor(t / 17) !== Math.floor((t - 0.25) / 17)) g.say(rehm, 'guard_lost', 0.8); if (Math.random() < 0.05) g.sound(Math.random() < 0.6 ? 'clockwork_tick' : 'metal_groan', P(7, 2 + Math.random() * 11, -0.7, 0), 0.35, { rate: 1.4 + Math.random() * 0.6 });
    if (kolb.alive && kolb.pos.y < -1 && kolb.state.speed > 0.2 && (crunch += 0.25) >= 0.5) { crunch = 0; g.sound('step_snow', kolb.pos, 1.5, { ref: 3 }); } void round;
  });

  // ---- waiting ------------------------------------------------------------------------------------------------------------
  // Lying still in a safe place with the watch in his hand, the minutes go by. It stops by itself: well before every tunnel, wherever he lies, and for nine seconds after it,
  // so that he hears the whistle and feels the pressure in his own time; before a ramp, once he has the case; and when anybody moves within a coach's length.
  let still = 0, fast = 1, bored = false; const at0 = new THREE.Vector3();
  // whoever sits it out without it is told, once, on every difficulty
  { const q = pl.pos.clone(); let idle = 0; const it = g.every(0.5, () => { if (g.input.held.has('notebook') && pl.crouchT > 0.5 && fast > 1) { it.dead = true; return; } if (pl.pos.distanceTo(q) > 0.3) { q.copy(pl.pos); idle = 0; return; } if (g.over || g.alarmed || w.bore || w.loose || !where(pl.pos.x).gap || !w.outside(pl.pos) || !World.safe(pl.pos, pl.height)) return; if ((idle += 0.5) < 18) return; it.dead = true; g.note(where(pl.pos.x).i === 6 && pp.part === 'supper' ? 'Nobody is at home in the last coach until they have eaten. His telephone there rings in the dining car. Or I wait here, crouched, still, the notebook open: the minutes go by six times as fast.' : 'A long wait on a cold step. Crouch, keep still and hold the notebook open: the minutes go by six times as fast, and I hear the whistle in good time.'); }); }
  g.every(0.1, () => {
    const p = pl.pos; if (p.distanceTo(at0) > 0.06 || !g.input.held.has('notebook') || pl.crouchT < 0.5) { at0.copy(p); still = 0; } else still += 0.1;
    const next = RAMPS.find((r) => r.at > w.time()), near = g.npcs.some((n) => n.alive && !n.d.passive && Math.abs(n.pos.y - p.y) < 3 && Math.abs(n.pos.x - p.x) < (w.outside(p) ? 3 : n.state.speed > 0.1 ? 13 : 7) && (n.state.speed > 0.1 || n.mode !== 'routine')), low = World.safe(p, pl.height);
    if (bored && !w.bore) busy.until = Math.max(busy.until, g.time + 9); bored = !!w.bore; /* out of a tunnel: this is the moment most people have waited for */
    const ok = still > 1.6 && g.time > busy.until && !g.over && !g.alarmed && !pp.hunt && !w.loose && !near && (w.bore ? low : w.until(p.x) > (low ? 8 : 16)) && (!v.mine || (w.v > 9 && !(next && next.at - w.time() < 18)));
    fast = ok ? Math.min(6, fast + 0.8) : 1; if (g.timeScale !== fast && (ok || g.timeScale > 1)) g.timeScale = fast;
  });

  // ---- off the train ---------------------------------------------------------------------------------------------------
  const outNow = () => { const p = pl.pos; return !pl.mantle && w.outside(p) && p.y < 1.2 && !(Math.abs(p.z) < 1.4 && p.x < X(7, 13)) ; };
  const over = () => { const d = g.cam.getWorldDirection(tv), p = pl.pos; return p.x > X(7, 13.3) && Math.abs(p.z) < 1.5 ? d.x > 0.4 || Math.abs(d.z) > 0.6 : d.z * Math.sign(p.z) > 0.35; };
  const jump = g.interact({ id: 'jump', pos: [0, 0, 0], r: 0.9, los: false, once: false, hold: 0.45, word: () => (w.v < 1 ? 'step off into the snow' : w.v < 9 ? 'jump into the snow' : 'too fast to jump'), when: () => v.mine && outNow() && over() && !w.bore, use: () => {
    const x = pl.pos.x; if (w.v >= 9) { const r = RAMPS.find((q) => q.at > w.time()); g.note(`Seventy kilometres an hour. That is death. On the ramps she climbs at walking pace${r ? `: ${clock(r.at + shift())}` : ''}.`); return; } if (onBridge(x, w.s)) { g.tell('A bridge. Nothing down there but air.'); return; }
    const off = g.time - w.slow < 45 ? ' while she crawls past the signal' : g.time - w.valve < 45 ? ' with the brakes still smoking' : ' on the ramp';
    g.complete('off'); g.sound('step_snow', undefined, 1.4); ending(g, w, w.loose ? 'Off the coach and up into the trees. In an hour somebody will ask the border why the last coach is missing.' : v.missed ? `Into the snow${off}, with their torches in the windows behind you.` : `Into the snow${off}. The red lamp goes round the bend, and nobody on that train has missed a thing.`);
  } });
  g.every(DT, () => { const d = g.cam.getWorldDirection(tv); jump.pos.copy(g.cam.position).addScaledVector(d, 0.6); });

  // ---- or now: the guard's valve on the tail platform ------------------------------------------------------------------
  { const at: V3 = [X(7, 13.42), 1.16, -0.72], up = () => pl.pos.x > X(7, 13.3) && Math.abs(pl.pos.z) < 1.5 && pl.pos.y < 1 && pl.pos.y > -0.3, set = (open: boolean) => { L.removeDyn('tailvalve'); L.addDyn('tailvalve', 'guard_valve', [X(7, 13.31), 1.12, -0.72], 90, { open }, false); };
    g.interact({ id: 'valve', pos: at, r: 0.34, once: false, hold: 0.8, word: () => { const q = w.bore ? null : afterValve(pl.pos.x, w.s, w.v); return w.bore ? 'brake valve: not in a tunnel' : q ? `brake valve: not yet, a ${q} is coming` : 'pull the brake valve, they will come'; }, when: () => up() && !w.loose && w.v > 9 && g.time - w.valve > 60, use: () => {
      if (w.bore) { g.tell('Not in here. She would stand in the tunnel, and so would I.'); return; } const q = afterValve(pl.pos.x, w.s, w.v); if (q) { g.tell(q === 'bridge' ? 'Not yet. She would slow down on a bridge, with nothing below but air. Wait until we are over it.' : 'Not yet. She would slow down in a tunnel. Wait until we are through.'); return; } w.valve = g.time; set(true); g.sound('valve_turn', at, 1); g.sound('steam_burst', at, 1.1); g.after(1.2, () => g.sound('train_brake', undefined, 1)); g.noise(pl.pos.clone(), 7, 'odd'); g.tell('The air goes out of the pipe. In ten seconds she is slow enough to jump, for a quarter of a minute. And Kolb has felt it too.'); const k = pp.kolb, d = g.door('rear');
      /* she is slow enough after 9 s; with 5 s here he could shoot after 8, and nobody could have jumped */ g.after(7.5, () => { if (!k.alive || g.over) return; if (k.mode === 'routine') k.investigate(new THREE.Vector3(X(7, 14.1), 0, 0), 'hear', true); const t0 = g.time, it = g.every(0.1, () => { if (g.time - t0 > 40 || !k.alive || d.target > 0.5) { it.dead = true; return; } if (k.pos.x > X(7, 12.2) && k.pos.x < X(7, 13.2) && Math.abs(k.pos.z) < 0.7) { it.dead = true; d.locked = false; g.openDoor(d, true, k); } }); });
      g.after(30, () => { set(false); if (g.over) return; g.alarm('Somebody pulled the brake valve at the tail.', pl.pos.clone(), true); });
    } });
  }

  // ---- the border --------------------------------------------------------------------------------------------------------
  if (hard) { g.every(1, () => { const t = w.time(); if (w.loose) return; if (t > BORDER - 420 && !v.border) { v.border = 1; g.note(`The border is at 02:30. ${v.mine ? 'One' : 'Two'} more ramp${v.mine ? '' : 's'} before it.`); } if (t > BORDER) g.fail(`02:30, the border. ${v.mine ? 'You had the case, but you were still on the train' : 'The case was still on the train'}. Forty names have gone over.`); }); }
  else g.every(DT, () => { const t = w.time(); if (!w.loose && w.bore && t > 2880 + 62 && t < 2880 + 63) { w.late += 1440; g.vars.late = w.late; } });
  return { miss, uncouple, spot: spotNow, page };
}
const tv = new THREE.Vector3();
