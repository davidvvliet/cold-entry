/** What the player can do in the tower, and how it ends. */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';
import { Cctv, type Pic } from './cctv';
import { JACK, VT } from './kit';
import { SIX, Six } from './six';
import { pulls, rim } from '../rim';
import { SIDES } from './lamps';
import { busy, errand } from './people';
import { AIR, BAY, CAMS, D_LAND, DS, DT_, K, MAIN, P, R, RESERVE, ROPE, S, SET, T, T0, TAPE, TIMER, VTR } from './plan';

type Climb = { pts: THREE.Vector3[]; i: number; pause: number; crawl: boolean };
/** Who goes to the fuses, in this order. */ const MEN = ['kubat', 'hron', 'marek'];
export interface Goals { main?: boolean; reserve?: boolean; cage?: boolean; tape?: boolean; timer?: boolean; early?: number; goal?: string; plate?: boolean; pit?: boolean; text?: boolean; shot?: boolean; missed?: boolean; wall?: number; wallOff?: number }
/** World position of a socket, and of a key on recorder v (0-2). */
export const jackPos = (j: string): V3 => [BAY[0] + 0.09, BAY[1] + JACK[j][1], BAY[2] - JACK[j][0]];
export const keyPos = (v: number, k: 'play' | 'rec'): V3 => [VTR[v][0] - VT[k][2] - 0.03, VT[k][1], VTR[v][2] + VT[k][0]];
export const slotPos: V3 = [VTR[2][0] - 0.12, 1.1, VTR[2][2]];

/** The rules of a running game, for its robot. */
export const RULES = new WeakMap<Game, Rules>();
export class Rules {
  tv: Cctv; v: Goals; private climbing: Climb | null = null;
  constructor(public g: Game) {
    RULES.set(g, this); this.tv = new Cctv(g); this.v = (g.vars.goals ??= {}) as Goals; this.ways(); this.bay(); this.wall(); this.goals(); this.power(); this.end();
    g.every(1 / 120, () => { if (this.climbing) this.climb(); }, 0);
    g.every(0.55, () => { if (this.tap()) g.sound('water_drip', [-8.6, S + 0.95, 2.05], 0.55); });
    g.masking = (p) => { const o = g.level.volAt(p)?.o; return o?.sky ? (p.y > P - 1 ? 0.62 : 0.5) : o?.porch ? 0.35 : o?.name === 'plant' || o?.name === 'transmitter hall' ? 0.3 : o?.name === 'washroom' && this.tap() ? 0.55 : 0; };
  }
  get done() { return !!this.v.goal; }
  /** What the station sends in the last shot; before that it is the test card. */ show: Pic | null = null;

  /** The announcer lets the water run while he stands at the basin. */
  tap() { const n = this.g.get('hala'); return !!n?.alive && n.mode === 'routine' && n.d.route[n.stop]?.p === 'v_wash' && n.state.speed < 0.1 && n.pos.distanceTo(this.g.where('v_wash')) < 0.8; }

  // ---- ladders, falls, the plate in the cage --------------------------------------------------------------------
  private climb() {
    const c = this.climbing!, p = this.g.player; if (p.dead) { this.climbing = null; return; } if (p.mantle) return; if (c.pause > 0) { c.pause--; p.vel.set(0, 0, 0); p.mantle = { from: p.pos.clone(), to: p.pos.clone(), t: 0, dur: 0.02 }; return; }
    if (c.i >= c.pts.length) { this.climbing = null; return; } const q = c.pts[c.i++], last = c.i === c.pts.length; if (last) this.g.input.crouchOn = c.crawl; p.mantle = { from: p.pos.clone(), to: q.clone(), t: 0, dur: last ? 0.6 : 0.34 }; this.g.sound('step_metal', undefined, 0.3, { bus: 'foley' }); this.g.noise(p.pos, 1.8, 'step'); c.pause = 3;
  }
  private ways() {
    const g = this.g;
    /** Climb along a ladder: where he hangs on it, from height to height, and where he steps off. */
    const go = (x: number, z: number, y0: number, y1: number, off: V3, crawl: boolean) => { const pts: THREE.Vector3[] = [], n = Math.max(2, Math.round(Math.abs(y1 - y0) / 0.42)); for (let i = 0; i <= n; i++) pts.push(new THREE.Vector3(x, y0 + (y1 - y0) * i / n, z)); pts.push(new THREE.Vector3(...off)); this.climbing = { pts, i: 0, pause: 0, crawl }; g.input.crouchOn = crawl && y1 < y0 ? g.input.crouchOn : false; };
    const at = (id: string, pos: V3, y: number, word: string, use: () => void) => g.interact({ id, word, pos, r: 0.34, once: false, when: () => !this.climbing && Math.abs(g.player.pos.y - y) < 0.7, use });
    at('l_up', [3.4, D_LAND + 1.3, 2.9], D_LAND, 'climb', () => go(3.08, 2.9, D_LAND, K, [4.0, K, 2.9], true)); at('l_down', [3.4, K + 0.25, 2.9], K, 'climb down', () => go(3.08, 2.9, K, D_LAND, [2.4, D_LAND, 2.75], false));
    const X = -2.9, Z = -2.56, st: { y: number; off: V3 }[] = [{ y: K, off: [X, K, -3.1] }, { y: DT_, off: [X, DT_, -3.95] }, { y: DS, off: [X, DS, -3.95] }, { y: R, off: [-3.95, R, -2.95] }];
    for (let i = 0; i < 4; i++) { const h = st[i], l: V3 = i === 3 ? [-3.2, 0, -2.5] : [X, 0, -2.3]; if (i < 3) at('r_up' + i, [l[0], h.y + 1.0, l[2]], h.y, 'climb', () => go(X, Z, h.y, st[i + 1].y, st[i + 1].off, true)); if (i > 0) at('r_down' + i, [l[0], h.y + 0.12, l[2]], h.y, 'climb down', () => go(X, Z, h.y, st[i - 1].y, st[i - 1].off, true)); }
    // up again by what stands under the two hatches: the tape trolley, the shelf in the washroom
    const hop = (id: string, hatch: string, y: number, from: V3, steps: V3[]) => g.interact({ id, word: 'climb up', pos: from, r: 0.36, once: false, when: () => !this.climbing && Math.abs(g.player.pos.y - y) < 0.6 && !!g.level.grates.find((q) => q.d.id === hatch)?.open, use: () => { this.climbing = { pts: steps.map((q) => new THREE.Vector3(...q)), i: 0, pause: 0, crawl: true }; } });
    hop('w_up', 'g_west', T, [-4.75, 1.15, 1.35], [[-4.75, 0.62, 1.7], [-4.8, 1.2, 1.7], [-5.2, 1.95, 1.8], [-5.25, 2.55, 1.75], [-5.25, DT_ + 0.02, 0.95]]); hop('s_up', 'g_wash', S, [-7.6, S + 1.0, 3.25], [[-7.6, S + 0.55, 3.75], [-7.6, S + 1.05, 3.6], [-7.6, S + 1.95, 4.0], [-7.6, S + 2.55, 4.1], [-6.75, DS + 0.02, 4.1]]);
    // out of the tower is out of the world
    const fall = () => { if (g.over) return; g.player.dead = true; g.sound('amb_wind_snow', undefined, 1); g.fail('You fell from the tower.'); }; g.zone([-3.6, -13, -3.6], [3.6, -10.6, 3.6], fall); g.zone([-9, -12.4, 6.9], [11, -8.3, 18], fall); g.zone([-18, -6, -18], [18, -2.3, -3.7], fall); g.zone([-18, -6, 3.7], [18, -2.3, 18], fall); g.zone([-18, -6, -18], [-3.7, -2.3, 18], fall); g.zone([3.7, -6, -18], [18, -2.3, 18], fall);
    // the plate in the cage and the pit in the transmitter hall are bolted from above: from below there is only their underside
    for (const [id, x, z] of [['plate', 7.4, 7.6], ['pit', -1.4, -7.45]] as const) { const q = g.level.grates.find((e) => e.d.id === id); if (!q) continue; g.level.grates.splice(g.level.grates.indexOf(q), 1); const open = () => { if (!q.open) q.setOpen(); g.level.sound.closed.set(id, 0); }; if (this.v[id]) open();
      g.interact({ id, word: 'unbolt the floor plate', pos: [x, 0.02, z], r: 0.4, hold: 1.8, noise: 3, when: () => g.player.pos.y > -0.5, use: () => { this.v[id] = true; open(); g.sound('vent_grate_off', [x, 0, z], 0.8); } }); g.interact({ id: id + '_under', word: 'push the floor plate', pos: [x, -0.1, z], r: 0.4, once: false, when: () => g.player.pos.y < -0.5 && !this.v[id], use: () => g.tell('Bolted from above.') }); }
  }

  // ---- patch bay and recorders ----------------------------------------------------------------------------------
  private bay() {
    const g = this.g, tv = this.tv, s = tv.s, W = { C: 'camera ', V: 'recorder ', I: 'recorder ', D: 'guard monitor ' } as Record<string, string>, say = (j: string) => (j === 'TX' ? 'the transmitter' : W[j[0]] + j[1]);
    for (const j of Object.keys(JACK)) { const out = j[0] === 'C' || j[0] === 'V'; g.interact({ id: 'jack_' + j, pos: jackPos(j), r: 0.075, once: false, when: () => (out ? true : s.hand !== null || !!s.cords[j]), word: () => (out ? (s.hand === j ? 'put the cord back' : 'cord from ' + say(j)) : s.hand ? 'plug into ' + say(j) : 'pull the cord'), use: () => {
      if (out) s.hand = s.hand === j ? null : j; else if (s.hand) { tv.plug(j, s.hand); s.hand = null; } else tv.pull(j); g.sound('switch', jackPos(j), 0.55); this.check(); } }); }
    for (const v of [0, 1, 2]) {
      g.interact({ id: 'rec' + v, pos: keyPos(v, 'rec'), r: 0.1, once: false, when: () => s.vtr[v].mode === 'rec' || tv.canRecord(v), word: () => (s.vtr[v].mode === 'rec' ? 'stop recording' : 'record'), use: () => { g.sound('switch', keyPos(v, 'rec'), 0.7); if (s.vtr[v].mode === 'rec') tv.stop(v); else tv.record(v); } });
      g.interact({ id: 'play' + v, pos: keyPos(v, 'play'), r: 0.1, once: false, when: () => !s.vtr[v].air && s.vtr[v].frames.length > 0, word: () => (s.vtr[v].mode === 'play' ? 'stop' : 'play, over and over'), use: () => { g.sound('switch', keyPos(v, 'play'), 0.7); if (s.vtr[v].mode === 'play') tv.stop(v); else tv.play(v); } });
    }
  }

  /** The breaker of the monitor wall, under the floor: the engineer has to go to the fuses in the plant. Reset twice he looks no further; on Expert he does it once. */
  private wall() {
    const g = this.g, v = this.v, at: V3 = [12.42, K + 0.55, 2.55], home = () => { const e = g.get('kubat'); return !!e?.alive && e.mode === 'routine' && e.pos.y > -0.5 && e.pos.y < 2 && e.pos.x > 6.6 && e.pos.z < 4.5; };
    // Somebody always goes, as long as the wall is dark: another errand may come in between (a doubt about a tape sends him to the patch bay first), then he goes after it. If he is dead or stays away, the watchman hears that the machines have stopped, and goes.
    let idle = 0; const off = () => !g.over && (v.wallOff ?? 0) > g.time, going = (id: string) => { const n = g.get(id); return !!n?.alive && n.mode !== 'flee' && n.d.route.some((r) => r.p === 'k_fuse'); };
    const fuse = (id: string) => errand(g, id, [...(id === 'kubat' ? [{ p: 'k_mid' }] : []), { p: 'k_fuse', wait: 9, pose: 'operate' as const, on: () => { v.wallOff = 0; g.sound('switch', g.where('k_fuse'), 0.8); } }]);
    const go = () => {
      if (!off()) return; g.after(1, go); if (MEN.some(going)) return; idle++; if (home() && !busy(g.get('kubat')!)) { if (idle > 1) g.say(g.get('kubat')!, 'guard_lost', 0.9); if (fuse('kubat')) idle = 0; return; }
      const e = g.get('kubat'); if (e?.alive && idle < 25) return; const m = MEN.slice(1).map((id) => g.get(id)).find((n) => n?.alive && n.mode === 'routine' && !busy(n)); if (m && idle > 8) { g.say(m, 'guard_notice', 1); g.after(1.4, () => { if (m.alive && !g.over) g.say(m, 'guard_lost', 0.9); }); if (fuse(m.id)) idle = 0; }
    };
    g.interact({ id: 'wall', word: 'switch off the monitor wall above', pos: at, r: 0.34, hold: 0.4, once: false, when: () => (v.wallOff ?? 0) < g.time && (v.wall ?? 0) < (g.skill.expert ? 1 : 3), use: () => {
      v.wall = (v.wall ?? 0) + 1; v.wallOff = g.time + 150; g.sound('switch', at, 0.8); g.sound('power_down', [10.1, 1.4, -6], 0.45); idle = 0; g.after(0.7, () => { const e = g.get('kubat'); if (home() && e) { g.say(e, 'guard_notice', 1); g.after(1.4, () => { if (e.alive && !g.over) g.say(e, 'guard_lost', 0.9); }); } }); /* he groans, then he sighs and goes */
      g.after(3, go);
    } });
  }
  // ---- four ways to keep it off the air -------------------------------------------------------------------------
  private reach(id: string, note: string) { const g = this.g, v = this.v; if (v.goal) return; v.goal = id; g.complete('stop'); g.objective('out', 'Go up to the aerial platform and leave by the window cleaners\' rope.'); g.note(note); g.after(1.5, () => { if (!g.alarmed) g.saveCheckpoint(); }); }
  check() { const s = this.tv.s, v = this.v; if (s.vtr[2].air && s.cords.TX === 'V3' && v.timer) { this.g.complete('o_tape'); this.reach('tape', 'At six the tower will send last night\'s rehearsal, with every mistake. Nobody will take them seriously after that.'); } }
  /** Dead is not enough: somebody else would read it. */
  private general() { const v = this.v, g = this.g; if (!v.shot || !v.text) return; g.complete('o_kill'); this.reach('general', 'Straka is dead and the only copy is in your pocket. Nobody in the tower knows what to say at six.'); }
  private goals() {
    const g = this.g, v = this.v, tv = this.tv; if (v.shot) g.door('balcony').locked = false;
    g.interact({ id: 'text', word: 'take the proclamation', pos: [-11.9, S + 0.8, -3.98], r: 0.34, use: () => { v.text = true; g.level.removeDyn('text'); g.sound('cloth', undefined, 0.6); if (!v.shot) g.note('Four typed pages, corrected by hand. There is no copy. He will want them when he sits down.'); this.general(); } }); if (v.text) g.level.removeDyn('text');
    // he sits down and the red folder is gone
    g.every(1, () => { const n = g.get('straka'); if (v.missed || !v.text || !n?.alive || n.mode !== 'routine' || n.d.route[n.stop]?.p !== 'g_desk' || n.state.pose !== 'sit_desk') return; v.missed = true; g.after(4, () => { if (g.over || !n.alive || n.mode !== 'routine') return; n.investigate(new THREE.Vector3(-8.6, S, -2.4), 'odd', true); const l = g.get('lisec'); if (l?.alive && l.mode === 'routine') l.investigate(g.where('g_desk'), 'odd', true); }); });
    g.objective('stop', 'The announcement at six must not go out.'); g.objective('o_kill', 'The general and the proclamation on his desk', { optional: true }); g.objective('o_tx', 'Both transmitters: the cooling valve of the main one, the crystal of the reserve', { optional: true }); g.objective('o_tape', 'Another tape at six: the rehearsal is locked in the archive', { optional: true });
    const cage = g.door('cage'); if (v.cage) cage.locked = false; g.on('door', (x) => { const d = x as { d: { id: string }; locked: boolean }; if (d.locked && d.d.id === 'balcony' && Math.hypot(g.player.pos.x + 13.6, g.player.pos.y - S, g.player.pos.z + 1.87) < 2.6 /* the general goes through it himself all night, and that is reported too */) g.tell('The balcony door is locked. Only the general has the key.'); });
    g.interact({ id: 'cage', word: 'pick the lock', pos: [5.02, 1.05, 9.16], r: 0.34, hold: g.skill.expert ? 6 : 4.5, holdSound: 'lock_pick', noise: 2, when: () => cage.locked, use: () => { cage.locked = false; v.cage = true; g.sound('square_key', cage.center, 0.7); g.openDoor(cage, true, null, true); } });
    g.interact({ id: 'tape', word: 'take the rehearsal tape', pos: TAPE, r: 0.35, use: () => { v.tape = true; g.level.removeDyn('cassette'); g.sound('cloth', undefined, 0.6); g.note('Rehearsal of 04:20: he reads the whole thing, stumbles twice, and the general swears at him. "Not for broadcast."'); if (!g.alarmed) g.after(0.4, () => g.saveCheckpoint()); } }); if (v.tape) g.level.removeDyn('cassette');
    g.interact({ id: 'load', word: 'put the rehearsal tape on', pos: slotPos, r: 0.32, hold: 1.6, when: () => !!v.tape && !tv.s.vtr[2].air, use: () => { const m = tv.s.vtr[2]; m.mode = 'stop'; m.frames = []; m.air = true; box(); g.sound('clockwork_tick', slotPos, 0.7); tv.onTape(2); this.check(); } }); /* its empty box stays on the machine */ const box = () => g.level.addDyn('tape_box', 'm7_cassette', [VTR[2][0] + 0.24, T + 1.762, VTR[2][2] - 0.34], -72, undefined, false); if (tv.s.vtr[2].air) box();
    g.interact({ id: 'timer', word: 'set recorder 3 to start at 06:00', pos: [TIMER[0] + 0.06, TIMER[1], TIMER[2]], r: 0.2, hold: 1.2, when: () => tv.s.vtr[2].air === true, use: () => { v.timer = true; pin(); g.sound('switch', TIMER, 0.8); this.check(); } }); /* the red rider on its ring, at ten o'clock until he moves it to six */ const pin = () => { const o = g.level.dyn.pin; if (!o) return; const a = v.timer ? Math.PI : Math.PI * 5 / 3, r = 0.073; o.position.set(TIMER[0] + 0.0415, TIMER[1] + 0.07 + Math.cos(a) * r, TIMER[2] - Math.sin(a) * r); o.rotation.set(0, Math.PI / 2, Math.PI - a, 'YXZ'); o.updateMatrixWorld(true); }; pin();
    /* snow on the guests' set: the man at the windows sees it when he comes past */ const snow = () => { const n = g.get('pichler'); let left = 90; const look = () => { if (g.over || !n?.alive || left-- < 0) return; if (n.mode === 'routine' && n.d.route[n.stop]?.p === 'p1' && Math.hypot(n.pos.x - SET[0], n.pos.z - SET[2]) < 2.6) { g.say(n, 'guard_notice', 0.8); g.after(1.6, () => { if (n.alive && n.mode === 'routine') g.say(n, 'guard_lost', 0.7); }); return; } g.after(1, look); }; g.after(4, look); };
    const both = () => { if (v.main && v.reserve) { g.complete('o_tx'); snow(); this.reach('transmitter', 'The main transmitter has tripped and the reserve has lost its crystal. Nothing will leave this tower today.'); } };
    /* the wheel under his hand: four pulls, clockwise */ const wheel = (k: number) => { const o = g.level.dyn.cooling; now = k; if (!o) return; o.rotation.set(0, Math.PI, -k * Math.PI * 1.8, 'YXZ'); o.updateMatrixWorld(true); }; let pull = pulls(0, 4), from = 0, last = 1, now = 0; wheel(v.main ? 1 : 0);
    g.interact({ id: 'main', word: 'close the cooling valve', pos: [MAIN[0], 0.35, MAIN[2] - 0.06], r: 0.3, hold: 3.2, noise: 4, tick: (q) => { if (q < last) from = now; /* let go half way it stays there */ last = q; pull = pulls(q, 4); wheel(from + (1 - from) * pull.done); }, grip: (at) => { const o = g.level.dyn.cooling; if (o) rim(o.position, Math.PI, 0.13, -1, Math.PI * 0.45, pull.hand, at); return pull.shut; }, use: () => { v.main = true; wheel(1); g.sound('valve_turn', MAIN, 0.8); both(); /* it takes a while to overheat; then it trips, and he looks */ g.after(22, () => this.trip()); } }); if (v.main) this.trip(true);
    g.interact({ id: 'reserve', word: 'take the crystal', pos: [RESERVE[0], RESERVE[1], RESERVE[2] + 0.2], r: 0.28, hold: 2.2, noise: 2, use: () => { v.reserve = true; g.level.removeDyn('crystal'); g.sound('switch', RESERVE, 0.7); both(); } }); if (v.reserve) g.level.removeDyn('crystal');
    g.on('kill', (x) => { const n = x as { id: string }; if (g.restoring) return; if (n.id === 'straka') { v.shot = true; g.door('balcony').locked = false; if (!v.text) g.note('Straka is dead. But his proclamation lies on the desk behind the balcony door, and any officer can read it out.'); this.general(); } if (n.id === 'hala') { g.complete('o_kill'); this.reach('announcer', 'The announcer will not read anything at six. Nobody else in the tower has a voice the country knows.'); } });
    // the announcer is wanted in the studio
    g.on('kill', (x) => { if ((x as { id: string }).id !== 'hala' || g.restoring) return; g.after(g.skill.expert ? 60 : g.skill.easy ? 100 : 75, () => { /* a minute late is late, half a minute is not */ const n = [g.get('lisec'), g.get('sova')].find((q) => q?.alive && q.mode === 'routine'); if (!g.over && n) { n.investigate(g.where('v_wash'), 'odd', true); n.lead = g.where('v_makeup').clone(); /* not at the basin: then she will be at her make-up table. Left to himself he picked a spot near by at random, and two evenings in six that was behind the cubicles, the one good place for her */ } }); });
    // somebody who does not come where he is expected is looked for
    g.on('kill', (x) => { const n = x as { id: string }; if (n.id !== 'straka' || g.restoring) return; g.after(70, () => { const l = g.get('lisec'); if (!g.over && l?.alive && l.mode === 'routine') l.investigate(g.where('g_desk'), 'odd', true); }); });
  }
  private trip(quiet = false) { const g = this.g; if (g.over) return; g.level.setLight('hall1', false); if (quiet) return; g.sound('power_down', MAIN, 1); const m = g.get('marek'); if (m?.alive && m.mode === 'routine') m.investigate(new THREE.Vector3(2.2, T, -9.4), 'hear', true); }

  // ---- light ----------------------------------------------------------------------------------------------------
  private power() {
    const g = this.g; for (const [id, x, f] of [['fuseT', -9.7, 'T'], ['fuseS', -9.0, 'S']] as const) { const box = g.fuseBox(id, [x, 1.25, -5.5], /* the plant itself hangs on the fuse of its floor: who is held in here makes it dark for those at the door too */ f === 'T' ? [...SIDES.T, 'plant1', 'plant2'] : SIDES.S, { hold: 1.4, onCut: () => { const k = g.get('hron'); if (k?.alive && k.mode === 'routine') g.after(12, () => { if (k.alive && k.mode === 'routine' && !g.alarmed) k.investigate(new THREE.Vector3(x, T, -4.7), 'odd', true); }); } });
      g.every(1, () => { const k = g.get('hron'); if (box.cut && !box.dead && k?.alive && k.mode !== 'alert' && Math.hypot(k.pos.x - x, k.pos.z + 4.7) < 1.4) box.restore(); }); }
    g.lightSwitch('sw_zgr', [6.5, 1.25, 3.1], 'zgr', { min: [6.45, 0, -6.2], max: [13, 3, 4.5] }); g.lightSwitch('sw_arch', [-2.55, 1.25, 6.5], 'archive', { min: [-6, 0, 6.5], max: [9, 3, 13] }); g.lightSwitch('sw_cup', [4.3, 1.25, 6.95], 'cup');
  }

  // ---- how it ends ----------------------------------------------------------------------------------------------
  private end() {
    const g = this.g, v = this.v; g.interact({ id: 'rope', word: 'down the rope', pos: [ROPE[0] - 0.55, P + 1.15, ROPE[2] - 0.08], r: 0.5, hold: 1.2, los: false, when: () => !!v.goal, use: () => { g.sound('rope_slide', undefined, 0.9); g.complete('out'); g.after(0.8, () => { const said = { tape: 'At six the country watched a general lose his temper.', transmitter: 'At six there was snow on every screen.', general: 'At six the studio waited for an order that did not come.', announcer: 'At six the camera showed an empty chair.' }[v.goal!] ?? '', six = new Six(g, this); six.start(); g.last(SIX, (t, dt, s) => six.run(t, dt, s), said); }); } });
    const early = () => { const left = (v.early ?? 0) - g.time; g.after(Math.max(0.1, left), () => { if (!g.over && !v.goal) g.fail(`${(g.vars.alarmReason as string | undefined) ?? ''} After the alarm they did not wait for six. The announcement went out early.`.trim()); }); };
    g.on('alarm', () => { g.sound('alarm_bell', [0, S + 2.4, -8], 0.7); if (!v.goal && !v.early) { v.early = g.time + (g.skill.easy ? 150 : g.skill.expert ? 75 : 100); g.tell(`They are going on the air early. You have ${g.skill.easy ? 'two and a half minutes' : g.skill.expert ? 'seventy-five seconds' : 'a hundred seconds'} to stop it.`); early(); } }); if (v.early) early();
    g.after(Math.max(1, AIR - T0 - g.time), () => { if (!v.goal && !g.over) g.fail('Six o\'clock. Nothing had been done to stop it, and the announcement went out.'); });
    // checkpoints: in the crawl, in the apparatus room, on the stair outside
    const safe = (a: V3, b: V3) => g.zone(a, b, () => g.after(0.4, () => { if (!g.alarmed && !this.climbing) g.saveCheckpoint(); })); safe([7.2, K - 0.2, -5.4], [12.6, -0.4, 3.7]); safe([-8, R - 0.2, -3.5], [-4.6, R + 2, 3.5]); safe([-17.2, S - 0.3, -2.6], [-14.4, S + 2, -1.1]);
    void CAMS;
  }
}
