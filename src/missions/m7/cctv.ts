/**
 * Cameras, recorders, patch bay, and the men who look at the pictures. This is the rule of the mission, and it does not know how anything is drawn:
 * a picture is a list of who is in it and when it was taken. screens.ts draws the same pictures.
 *
 * Sockets: C1-C6 cameras, V1-V3 recorders (out); I1-I3 recorders, D1-D6 the guards' desks, TX the transmitter (in). Without a cord camera n goes to desk n.
 * A recorder that does not play passes its own input on, so one can plug everything first and then press the keys.
 *
 * What the player can read without a word: the officer's large tube goes from camera to camera, and the camera he looks at has its small red lamp lit. When a picture bothers him
 * he stays on it: the lamp stays on, he gets up and bends to the tube. Then he telephones, and one man goes to look. Only after that has happened too often is it the alarm.
 */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Npc } from '../../actors/npc';
import { CAMS, S, T, type Cam } from './plan';
import { errand } from './people';

export const FPS = 2, MAXF = 96;
export interface Frame { t: number; c: number; who: string[]; me: number; /** the corridor was dark */ dim?: boolean; /** which drawn picture belongs to it */ i?: number }
export interface Vtr { mode: 'stop' | 'rec' | 'play'; at: number; frames: Frame[]; used: number; air?: boolean }
export type Pic = { k: 'live'; c: number } | { k: 'tape'; v: number; i: number; f: Frame; round: number } | { k: 'black' } | { k: 'studio' } | { k: 'air' } | { k: 'snow' };
export type Slip = 'clock' | 'mate' | 'twice' | 'splice' | 'black' | 'wrong' | 'dark' | 'you';
export interface State { cords: Record<string, string>; vtr: Vtr[]; hand: string | null; slips: number; quiet: number; /** shot out */ dead: number[]; /** pictures they know to be dark or gone, and no longer wonder about */ known: number[] }
interface Doubt { clock: number; shape: number; mate: number; me: number; warned: number; round: number }
const WHY: Record<Slip, string> = { clock: 'the clock in the picture was wrong', mate: 'the rover turned his key in front of it and was not in the picture', twice: 'the same man walked by twice', splice: 'the picture jumped again and again', black: 'the picture was gone', wrong: 'it showed the wrong corridor', dark: 'the corridor was dark', you: 'somebody was there' };

export class Cctv {
  s: State; /** camera on the officer's large tube, 1-6, or 0 */ sel = 0; private turn = 0; private doubt = new Map<string, Doubt>(); private keys: { n: number; t: number; /** the officer has just had him on the telephone about this camera */ told?: boolean }[] = []; private tick = 0;
  /** last thing the men found wrong, for the guide */ last: { kind: Slip; n: number; t: number } | null = null; onSlip: (kind: Slip, n: number, final: boolean) => void = () => {};
  readonly watchers: { id: string; mark: string; desks: number[]; big?: boolean }[] = [{ id: 'dusek', mark: 'd_desk', desks: [1, 2, 3, 4, 5, 6], big: true }, { id: 'marek', mark: 'h_desk', desks: [1, 2, 3] }, { id: 'kord', mark: 'm_regie', desks: [4, 5] }];
  private dirs = CAMS.map((c) => { const f = new THREE.Vector3(c.at[0] - c.pos[0], c.at[1] - c.pos[1], c.at[2] - c.pos[2]).normalize(), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f), t = Math.tan(c.fov * Math.PI / 360); return { p: new THREE.Vector3(...c.pos), f, r, u, t }; });
  constructor(private g: Game) {
    this.s = (g.vars.m7 ??= { cords: {}, vtr: [0, 1, 2].map(() => ({ mode: 'stop', at: 0, frames: [], used: 0 })), hand: null, slips: 0, quiet: 0, dead: [], known: [] }) as State;
    for (const c of CAMS) { const st = this; g.targets.push({ pos: new THREE.Vector3(...c.pos), r: 0.2, on: !this.s.dead.includes(c.id), hit(p) { this.on = false; st.smash(c.id, p); } }); }
    g.every(0.25, () => this.step(0.25), 0);
  }
  get limitClock() { return this.g.skill.easy ? 300 : this.g.skill.expert ? 150 : 180; }
  get limitSlips() { return this.g.skill.easy ? 4 : this.g.skill.expert ? 2 : 3; }
  private smash(n: number, p: THREE.Vector3) { const g = this.g; this.s.dead.push(n); this.s.known = this.s.known.filter((q) => q !== n); g.sound('spark_burst', p, 0.8); g.sound('glass_break', p, 0.4); g.noise(p, 7, 'break'); }

  // ---- what is plugged where ------------------------------------------------------------------------------------
  /** What a recorder or desk socket receives. */
  into(jack: string, depth = 0): Pic { const o = this.s.cords[jack] ?? (jack[0] === 'D' ? 'C' + jack[1] : jack === 'TX' ? 'studio' : null); return o ? this.out(o, depth) : { k: 'black' }; }
  out(o: string, depth = 0): Pic {
    if (o === 'studio') return { k: 'studio' }; if (o[0] === 'C') return this.s.dead.includes(+o[1]) ? { k: 'black' } : { k: 'live', c: +o[1] }; const v = +o[1] - 1, m = this.s.vtr[v]; if (m.air) return { k: 'air' };
    if (m.mode === 'play' && m.frames.length) { const q = Math.max(0, Math.floor((this.g.time - m.at) * FPS)); return { k: 'tape', v, i: q % m.frames.length, f: m.frames[q % m.frames.length], round: Math.floor(q / m.frames.length) }; }
    return depth > 3 ? { k: 'black' } : this.into('I' + (v + 1), depth + 1);
  }
  plug(input: string, output: string) { this.s.cords[input] = output; this.calm(input); }
  pull(input: string) { delete this.s.cords[input]; this.calm(input); }
  /** A picture that changes flickers for a moment: nobody holds the first second against it. */
  private calm(input: string) { if (input[0] === 'D' || input[0] === 'I') this.s.quiet = Math.max(this.s.quiet, this.g.time + 2.5); if (input[0] === 'D') this.s.known = this.s.known.filter((q) => q !== +input[1]); }
  canRecord(v: number) { const m = this.s.vtr[v]; return !m.air && (!this.g.skill.expert || m.used < 1); }
  record(v: number, engineer = false) { const m = this.s.vtr[v]; if (m.air || (!engineer && !this.canRecord(v))) return false; m.mode = 'rec'; m.at = this.g.time; m.frames = []; if (!engineer) m.used++; this.onTape(v); return true; }
  play(v: number) { const m = this.s.vtr[v]; if (m.air || !m.frames.length) return false; m.mode = 'play'; m.at = this.g.time + 0.6; this.s.quiet = Math.max(this.s.quiet, this.g.time + 2.5); this.onTape(v); return true; }
  stop(v: number) { this.s.vtr[v].mode = 'stop'; this.s.quiet = Math.max(this.s.quiet, this.g.time + 2.5); this.onTape(v); }
  onTape: (v: number) => void = () => {}; seconds(v: number) { return this.s.vtr[v].frames.length / FPS; }
  /** Desks that show this recorder's tape: the red lamp over the machine. */
  onAir(v: number) { return this.s.vtr[v].mode === 'play' ? [1, 2, 3, 4, 5, 6].filter((d) => { const p = this.into('D' + d); return p.k === 'tape' && p.v === v; }) : []; }

  // ---- the engineer does it himself -----------------------------------------------------------------------------
  trick(what: 'record' | 'patch' | 'back') {
    const s = this.s, g = this.g; if (g.restoring) return;
    if (what === 'record') { s.cords.I1 = 'C2'; this.record(0, true); g.sound('switch', [8.9, 1, -4.9], 0.8); }
    else if (what === 'patch') { const m = s.vtr[0], q = m.frames.filter((f) => !f.who.length); if (q.length > 6) m.frames = q; /* he cuts it */ s.cords.D2 = 'V1'; this.play(0); g.sound('switch', [6.7, 1.3, -0.35], 0.7); }
    else { if (s.cords.D2 === 'V1') delete s.cords.D2; if (s.cords.I1 === 'C2') delete s.cords.I1; this.stop(0); g.sound('switch', [6.7, 1.3, -0.35], 0.7); }
  }

  // ---- what a camera sees ---------------------------------------------------------------------------------------
  private inView(i: number, p: THREE.Vector3, far = 13.5): number { const d = this.dirs[i], v = q1.subVectors(p, d.p), z = v.dot(d.f); if (z < 0.4 || z > far) return 0; const x = Math.abs(v.dot(d.r)) / z / (d.t * 4 / 3), y = Math.abs(v.dot(d.u)) / z / d.t; return x < 0.98 && y < 0.98 ? z : 0; }
  private floor(i: number) { return i < 3 ? T : S; }
  /** 0..1 how well the player can be made out in the picture of camera i (0-5) now. */
  me(i: number): number {
    const g = this.g, p = g.player, d = this.dirs[i]; if (p.dead || this.s.dead.includes(i + 1) || Math.abs(p.pos.y - this.floor(i)) > 1.6) return 0; let open = 0, z = 0;
    for (const [q, w] of [[p.head(q2), 0.4], [p.chest(q3), 0.4], [q4.set(p.pos.x, p.pos.y + 0.25, p.pos.z), 0.2]] as const) { const k = this.inView(i, q); if (k && g.level.physics.clear('sight', d.p, q)) { open += w; z = k; } }
    if (!open) return 0; const L = Math.min(1, 0.12 + g.playerLight * 1.7); return open * L * (1.15 - z / 18) * (p.still > 0.5 ? 0.55 : p.speed > 2.6 ? 1.3 : 1) * (p.crouchT > 0.5 ? 0.8 : 1);
  }
  private who(i: number) { const l: string[] = []; for (const n of this.g.npcs) if (Math.abs(n.pos.y - this.floor(i)) < 1.2) { q2.set(n.pos.x, n.pos.y + 1.1, n.pos.z); if (n.dead) { if (n.hidden) continue; n.model.chestPos(q2).setY(q2.y + 0.15); } if (this.inView(i, q2, 16) && this.g.level.physics.clear('sight', this.dirs[i].p, q2)) l.push(n.dead ? '+' + n.id : n.id); } return l; }
  private dim(i: number) { const c = CAMS[i], y = this.floor(i) + 1.2; return Math.max(...[0.35, 0.65, 1].map((k) => this.g.level.brightness(q2.set(c.pos[0] + (c.at[0] - c.pos[0]) * k, y, c.pos[2] + (c.at[2] - c.pos[2]) * k)))) < 0.09; }
  seen: { who: string[]; me: number; dim: boolean }[] = CAMS.map(() => ({ who: [], me: 0, dim: false }));

  /** The rover turns his key under camera n: a lamp comes on at the officer's desk. */
  key(n: number) { if (this.g.restoring) return; const l = this.last; /* sent to look at his own camera, he takes up his round there and turns the key once more: that one proves nothing, the officer knows where he is */ this.keys.push({ n, t: this.g.time, told: l?.kind === 'mate' && l.n === n && this.g.time - l.t < 40 }); if (this.keys.length > 6) this.keys.shift(); this.g.sound('key_jingle', CAMS[n - 1].key, 0.5); }
  lamp(n: number) { return this.keys.some((k) => k.n === n && this.g.time - k.t < 7); }

  /** He sits at his tubes, or has got up and bends to them. */
  watching(w: { id: string; mark: string }): Npc | null { const n = this.g.get(w.id); return n && n.alive && n.mode === 'routine' && n.d.route[n.stop]?.p === w.mark && n.state.speed < 0.1 && (n.state.pose === 'sit_desk' || this.up === n.id) ? n : null; }
  private up: string | null = null;
  worry(d: number) { const q = this.doubt.get('dusek' + d); return q ? Math.max(q.clock, q.shape, q.mate, q.me) : 0; }
  private step(dt: number) {
    const g = this.g; if (g.over) return; this.tick++; const now = g.time;
    for (let i = 0; i < 6; i++) this.seen[i].me = this.me(i); if (this.tick % 2 === 0) for (let i = 0; i < 6; i++) { this.seen[i].who = this.who(i); this.seen[i].dim = this.dim(i); }
    // recorders
    if (this.tick % 2 === 0) for (const [v, m] of this.s.vtr.entries()) if (m.mode === 'rec') { const p = this.into('I' + (v + 1)); const i = m.frames.length; m.frames.push(p.k === 'live' ? { i, t: now, c: p.c, ...this.seen[p.c - 1], who: [...this.seen[p.c - 1].who] } : p.k === 'tape' ? { ...p.f, i } : { i, t: now, c: 0, who: [], me: 0 }); if (m.frames.length >= MAXF) { this.stop(v); g.sound('switch', undefined, 0.3); } }
    const big = this.watching(this.watchers[0]); let hot = 0; for (let d = 1; d <= 6; d++) if (this.worry(d) > 0.45 && (!hot || this.worry(d) > this.worry(hot))) hot = d;
    if (!big) { this.sel = 0; this.up = null; } else if (hot) { this.sel = hot; this.turn = now; if (this.up !== big.id && this.worry(hot) > 0.55) { this.up = big.id; big.state.pose = 'stand'; } } else { if (this.up) { this.up = null; big.state.pose = 'sit_desk'; } if (now - this.turn > 2.5 || !this.sel) { this.turn = now; this.sel = 1 + this.sel % 6; } }
    if (g.alarmed) return; for (const w of this.watchers) { const n = this.watching(w); if (!n) continue; for (const d of w.desks) if (this.look(n, w, d, dt)) return; }
  }
  /** True when he has had enough. */
  private look(n: Npc, w: { id: string; desks: number[]; big?: boolean }, d: number, dt: number): boolean {
    const g = this.g, now = g.time, id = w.id + d; let q = this.doubt.get(id); if (!q) this.doubt.set(id, (q = { clock: 0, shape: 0, mate: 0, me: 0, warned: -99, round: 0 })); const eye = w.big ? (this.sel === d ? 1 : 0.28) : 0.45, p = this.into('D' + d), cam: Cam = CAMS[d - 1], sk = g.skill, slip = (k: Slip) => { this.slip(k, d, n, q!); return true; };
    // the player himself, live or on the tape
    const me = p.k === 'live' ? this.seen[p.c - 1].me : p.k === 'tape' ? p.f.me : 0;
    if (me > 0.05 && now > this.s.quiet - 6 /* they have just sent a man: for a moment they wait for him, not for the next picture */) { q.me += me * eye * dt * 0.62 * sk.react * sk.sight; if (q.me > 0.38 && now - q.warned > 9) { q.warned = now; g.sound('radio_squelch', cam.pos, 1); g.stats.noticed++; g.emit('notice', n); } if (q.me >= 1) return slip('you'); } else q.me = Math.max(0, q.me - dt * 0.16);
    if (now < this.s.quiet) return false; const live = p.k === 'live' ? this.seen[p.c - 1] : null, who = live?.who ?? (p.k === 'tape' ? p.f.who : []);
    if (live && who.some((x) => x[0] === '+')) { q.shape += eye * dt * 0.8; if (q.shape > 1) { q.shape = 0; const b = g.get(who.find((x) => x[0] === '+')!.slice(1)); g.alarm(`${n.d.name} saw a body on camera ${d}.`, b?.pos.clone() ?? new THREE.Vector3(...cam.at)); return true; } return false; }
    const odd: Slip | null = p.k === 'black' || p.k === 'air' || p.k === 'studio' || p.k === 'snow' ? 'black' : (p.k === 'live' ? p.c : p.f.c) !== d ? 'wrong' : (live ? live.dim : (p as { f: Frame }).f.dim) ? 'dark' : null;
    if (odd) { if (this.s.known.includes(d)) return false; q.shape += eye * dt * (odd === 'black' ? 0.45 : 0.32); return q.shape > 1 ? slip(odd) : false; }
    if (this.s.known.includes(d)) this.s.known = this.s.known.filter((k) => k !== d);
    if (p.k === 'live') { q.shape = Math.max(0, q.shape - dt * 0.2); q.clock = q.mate = 0; q.round = 0; return false; }
    // a tape. The clock:
    if (p.k !== 'tape') return false; if (cam.clock && now - p.f.t > this.limitClock) { q.clock += eye * dt * 0.4; if (q.clock > 1) return slip('clock'); }
    // the colleague who is there and not in the picture:
    const key = this.keys.find((k) => k.n === d && !k.told && now - k.t > 1 && now - k.t < 6); if (key && w.big && !who.length) { q.mate += dt * (this.sel === d ? 0.55 : 0.4); if (q.mate > 1) return slip('mate'); } else if (!key) q.mate = Math.max(0, q.mate - dt * 0.1);
    // the man who comes by a second time, and the seam
    if (p.round > q.round) { q.round = p.round; const m = this.s.vtr[p.v]; if (p.round >= 2 && m.frames.some((f) => f.who.length)) return slip('twice'); if (m.frames.length < 10 * FPS && !(d === 2 && p.v === 0) /* the engineer's own trick: they have never noticed */) { q.shape += 0.3; if (q.shape > 1) return slip('splice'); } }
    return false;
  }
  /** Something does not fit. At first they put it down to the old machines and send one man. */
  private slip(kind: Slip, d: number, n: Npc, q: Doubt) {
    const g = this.g, s = this.s, cam = CAMS[d - 1], at = new THREE.Vector3(cam.at[0], this.floor(d - 1), cam.at[2]); q.shape = q.mate = q.clock = q.me = 0; for (const [k, v] of this.doubt) if (k.endsWith(String(d))) v.me = v.shape = v.clock = v.mate = 0;
    s.slips++; this.last = { kind, n: d, t: g.time }; const final = s.slips >= this.limitSlips; this.onSlip(kind, d, final);
    if (final) { g.alarm(kind === 'you' ? `${n.d.name} saw you on camera ${d}.` : `${n.d.name} no longer believed camera ${d}: ${WHY[kind]}.`, kind === 'you' ? g.player.pos.clone() : at); return; }
    s.quiet = g.time + 14; if (['dark', 'black', 'wrong'].includes(kind)) s.known.push(d); if (kind === 'dark') for (let i = d <= 3 ? 1 : 4; i <= (d <= 3 ? 3 : 6); i++) if (i !== d && this.seen[i - 1].dim) s.known.push(i); /* one switch, one telephone call */ g.sound('phone_pickup', n.pos, 0.9); g.sound('radio_squelch', cam.pos, 0.9); g.say(n, 'guard_notice', 0.8);
    g.get(d <= 3 ? 'hron' : 'sova')?.investigate(kind === 'you' ? g.player.pos.clone() : at, 'odd', true); if (kind === 'you' || kind === 'dark') return;
    const mend = () => { for (const k of Object.keys(s.cords)) if (k !== 'TX') delete s.cords[k]; for (const v of [0, 1, 2]) if (s.vtr[v].mode !== 'stop') this.stop(v); g.sound('switch', [6.7, 1.3, -0.35], 0.8); };
    if (!s.dead.includes(d)) errand(g, 'kubat', [{ p: 'k_bay', wait: 6, pose: 'operate', run: true, on: mend }]);
  }
}
const q1 = new THREE.Vector3(), q2 = new THREE.Vector3(), q3 = new THREE.Vector3(), q4 = new THREE.Vector3();
