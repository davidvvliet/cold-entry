/**
 * What is heard at Drosk, in the aircraft and on the way down. Sounds that no recording here has (propellers, tyres on joints, the pump) are worked out once, while the mission loads; everything else is from public/snd.
 * Nothing here decides anything: what the men hear is g.masking and g.noise. Whatever fails to load stays silent.
 */
import * as THREE from 'three';
import { audio, type Handle, type PlayOpts } from '../../audio/audio';
import type { Game } from '../../game';
import { ENGINE } from '../../props/drayman';
import { section } from './plan';

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
type V3 = [number, number, number];

// ---------------------------------------------------------------- sounds from numbers
/* Everything is written round in a circle, so that a loop has no seam. */
const dice = (s: number) => () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return s / 2147483648; };
/** noise between two frequencies; the filters go round twice, so they are settled when they write */
const hiss = (n: number, r: number, lo: number, hi: number, seed: number) => { const w = dice(seed), x = new Float32Array(n), y = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = w(); const a = 1 - Math.exp(-2 * Math.PI * hi / r), b = 1 - Math.exp(-2 * Math.PI * lo / r); let p = 0, q = 0, u = 0, v = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { p += (x[i] - p) * a; q += (p - q) * a; u += (q - u) * b; const h = q - u; v += (h - v) * b; y[i] = h - v; } return level(y, 0.1); };
const level = (x: Float32Array, to: number) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; const k = to / Math.sqrt(s / x.length || 1); for (let i = 0; i < x.length; i++) x[i] *= k; return x; };
/** a hollow around 1,400 Hz, where breath, steps and voices are: the engines leave it to them */ const hollow = (x: Float32Array, r: number, db: number) => { const A = 10 ** (-db / 40), w = 2 * Math.PI * 1400 / r, al = Math.sin(w) / (2 * 0.5), c = -2 * Math.cos(w), a0 = 1 + al / A, b0 = (1 + al * A) / a0, b2 = (1 - al * A) / a0, a2 = (1 - al / A) / a0, k = c / a0, n = x.length, y = new Float32Array(n); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) { const v = b0 * x[i] + k * x1 + b2 * x2 - k * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } x.set(y); };
/** brings the loudness to 0.1 and keeps the tips under 1 */ const done = (x: Float32Array) => { level(x, 0.1); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i]); };

/**
 * One propeller, four blades. Each blade is a short push of air with all its overtones, never quite in time, never quite as strong as the last, and it tears a little noise with it. The speed wanders by half a percent.
 * `beats` whole passes fit into the loop.
 */
function propeller(x: Float32Array, r: number) {
  const n = x.length, beats = Math.round(60 * n / r), P = n / beats, w = dice(11), tear = hiss(n, r, 200, 1100, 5), roar = hiss(n, r, 50, 520, 6), gust = hiss(n, r, 1, 7, 7), blade = [0.05, -0.09, 0.08, -0.03], at = 2 * Math.PI / beats;
  for (let k = 0; k < beats; k++) {
    const t = (k + 0.13 * Math.sin(at * 3 * k) + 0.05 * Math.sin(at * 8 * k + 1) + w() * 0.045) * P, a = 1 + blade[k % 4] + w() * 0.3 + 0.12 * Math.sin(at * 5 * k + 2), T = a * (0.7 + 0.5 * Math.abs(w())), i0 = Math.floor(t - 0.009 * r), i1 = Math.floor(t + 0.014 * r);
    for (let i = i0; i < i1; i++) { const s = (i - t) / r, j = ((i % n) + n) % n, g = (c: number) => -s / c * Math.exp(0.5 - s * s / (2 * c * c)); x[j] += a * (0.5 * g(0.0008) + 0.62 * g(0.0026)) + (s > 0 ? T * 4.6 * tear[j] * Math.exp(-s / 0.006) : 0); }
  }
  for (let i = 0; i < n; i++) x[i] += roar[i] * 7 * (1 + 3 * gust[i]); hollow(x, r, 33); done(x);
}
/** the burning part of the engine: a thin wind with a wandering whistle in it, over the range in which one hears steps */
function turbine(x: Float32Array, r: number) { const n = x.length, a = hiss(n, r, 3000, 6500, 21), b = hiss(n, r, 40, 330, 22), m = hiss(n, r, 3, 14, 23), at = 2 * Math.PI / n, c = Math.round(3350 * n / r), d = Math.round(4700 * n / r); for (let i = 0; i < n; i++) { const f = at * i, u = 9 * Math.sin(3 * f) + 5 * Math.sin(7 * f + 1); x[i] = a[i] * (1 + m[i] * 2.5) * 0.5 + b[i] * 0.9 + (0.024 * Math.sin(c * f + u) + 0.014 * Math.sin(d * f + u * 1.4)) * (1 + m[i] * 4); } hollow(x, r, 24); done(x); }
/** tyres on rough concrete */
function tyres(x: Float32Array, r: number) { const n = x.length, a = hiss(n, r, 32, 120, 31), b = hiss(n, r, 160, 620, 32), m = hiss(n, r, 4, 22, 33); for (let i = 0; i < n; i++) x[i] = a[i] * (1 + m[i] * 4) + b[i] * 0.45 * (1 + m[i] * 5); done(x); }
/** one axle over one joint: the blow, the edge of the slab, the leg that rattles after it */
function knock(x: Float32Array, r: number) { const n = x.length, e = hiss(n, r, 250, 1500, 41), l = hiss(n, r, 120, 360, 42); let p = 0; for (let i = 0; i < n; i++) { const s = i / r; p += 2 * Math.PI * (46 + 62 * Math.exp(-s / 0.018)) / r; x[i] = Math.min(1, s / 0.0012) * Math.min(1, (n - i) / (0.02 * r)) * (0.9 * Math.sin(p) * Math.exp(-s / 0.036) + 4.2 * e[i] * Math.exp(-s / 0.007) + 2.2 * l[i] * Math.exp(-s / 0.05)); } let t = 0; for (const v of x) t = Math.max(t, Math.abs(v)); for (let i = 0; i < n; i++) x[i] *= 0.9 / t; }
/** the pump that moves legs and doors: teeth that mesh, 170 a second, under load */
function pump(x: Float32Array, r: number) { const n = x.length, beats = Math.round(170 * n / r), P = n / beats, w = dice(51), h = hiss(n, r, 500, 1700, 52), at = 2 * Math.PI / beats; for (let k = 0; k < beats; k++) { const t = (k + 0.5 * Math.sin(at * 2 * k) + 0.16 * Math.sin(at * 9 * k) + w() * 0.05) * P, a = 1 + 0.3 * (k % 11 === 0 ? 1 : 0) + w() * 0.25; for (let i = Math.floor(t - 0.004 * r); i < t + 0.004 * r; i++) { const s = (i - t) / r, j = ((i % n) + n) % n; x[j] -= a * s / 0.0006 * Math.exp(-s * s / (2 * 0.0006 * 0.0006)); } } for (let i = 0; i < n; i++) x[i] += h[i] * 2.4 * (1 + 0.5 * Math.sin(2 * Math.PI * 5 * i / n)); done(x); }

/** the canopy opens: the cloth snaps taut in a few milliseconds, the air under it gives a dull blow, and the edge beats itself quiet */
function crack(x: Float32Array, r: number) { const n = x.length, e = hiss(n, r, 700, 5200, 61), l = hiss(n, r, 150, 900, 62), w = dice(63), slaps: [number, number][] = [[0, 1], [0.021, 0.55]]; for (let t = 0.09, k = 0.34; t < 1.1; t += 0.052 + 0.02 * Math.abs(w()), k *= 0.86) slaps.push([t, k]); let p = 0; for (let i = 0; i < n; i++) { const s = i / r; let v = 0; for (const [t, k] of slaps) { const q = s - t; if (q < 0 || q > 0.12) continue; v += k * Math.min(1, q / 0.0008) * (e[i] * 5.5 * Math.exp(-q / 0.006) + l[i] * 5 * Math.exp(-q / 0.022)); } p += 2 * Math.PI * (38 + 50 * Math.exp(-s / 0.03)) / r; x[i] = (v + 0.75 * Math.sin(p) * Math.min(1, s / 0.002) * Math.exp(-s / 0.07)) * Math.min(1, (n - i) / (0.05 * r)); } let t = 0; for (const v of x) t = Math.max(t, Math.abs(v)); for (let i = 0; i < n; i++) x[i] *= 0.9 / t; }

const MADE: [string, number, (x: Float32Array, r: number) => void, { gain: number; bus: 'amb' | 'sfx'; ref: number; max: number; loop?: boolean; poly?: number; pv?: number; gv?: number }][] = [
  ['m11_prop', 8, propeller, { gain: 1, bus: 'amb', ref: 8, max: 260, loop: true }], ['m11_turbine', 6, turbine, { gain: 1, bus: 'amb', ref: 7, max: 160, loop: true }], ['m11_tyres', 5, tyres, { gain: 1, bus: 'amb', ref: 3, max: 60, loop: true }],
  ['m11_knock', 0.24, knock, { gain: 1, bus: 'sfx', ref: 3, max: 60, poly: 14, pv: 0.05, gv: 1.6 }], ['m11_crack', 1.25, crack, { gain: 1, bus: 'sfx', ref: 3, max: 60 }], ['m11_pump', 3, pump, { gain: 1, bus: 'sfx', ref: 3, max: 40, loop: true }],
];
/** How long the last making took, and what it holds: for tools. */ export const made: { ms: number; bytes: number; for: unknown } = { ms: 0, bytes: 0, for: null };
let broken = false;
/** Works the sounds out, once a page. Without a sound device (nobody has clicked yet) it waits. */
export function make() { if (broken || !audio.ctx || audio.has('m11_pump') && made.for === audio.ctx) return; try { const t = performance.now(); made.bytes = 0; for (const [name, sec, fill, def] of MADE) { audio.make(name, def, sec, fill); made.bytes += Math.ceil(sec * 24000) * 4; } made.ms = performance.now() - t; made.for = audio.ctx; } catch { broken = true; } }

/** A sound that goes on and is told every step how loud and how fast. It starts when it is first wanted and goes when it has been silent for a while. */
class Layer {
  private h: Handle | null = null; private g = 0; private r = 0; private wait = 0; private still = 0; /** a file that is not there is asked for a few times, then never again */ private tries = 0;
  constructor(private game: Game, private name: string, private at: V3 | null, private o: PlayOpts = {}) {}
  set(gain: number, rate = 1, dt = 1 / 60) {
    this.wait -= dt; if (gain < 4e-4) { gain = 0; if (!this.h) return; if ((this.still += dt) > 1.5) { this.h.stop(0.2); this.h = null; return; } } else this.still = 0;
    if (!this.h || this.h.ended) { if (!gain || this.wait > 0 || !audio.ctx || this.tries > 7) return; this.wait = 2; this.tries++; make(); this.h = this.game.sound(this.name, this.at ? new THREE.Vector3(...this.at) : undefined, gain, { loop: true, occlude: false, fadeIn: 0.12, rate, ...this.o }); this.g = gain; this.r = rate; return; }
    if (Math.abs(gain - this.g) > 0.01 * Math.max(this.g, 1e-3)) this.h.setGain((this.g = gain), 0.05); if (Math.abs(rate - this.r) > 2e-4) this.h.setRate((this.r = rate), 0.05);
  }
  move(at: V3) { this.at = at; this.h?.setPos({ x: at[0], y: at[1], z: at[2] }); }
  end(fade = 1.2) { this.h?.stop(fade); this.h = null; }
}

/** Four engines that nobody has tuned to each other: each drifts in speed and strength over several seconds, so they fall in and out of step. */
class Engines {
  private prop: Layer[]; private fire: Layer[]; private t = 0; private z: number;
  constructor(g: Game, z: number) { this.z = z; this.prop = this.places().map((p) => new Layer(g, 'm11_prop', p)); this.fire = this.places().slice(0, 2).map((p) => new Layer(g, 'm11_turbine', p)); }
  private places(): V3[] { return [-ENGINE.z[0], ENGINE.z[0], -ENGINE.z[1], ENGINE.z[1]].map((z) => [ENGINE.prop, ENGINE.y, z + this.z]); }
  /** `speed` 1 = cruise. `loud` for the blades, `fire` for the turbines. */
  set(dt: number, speed: number, loud: number, fire: number) {
    const t = (this.t += dt); this.prop.forEach((l, i) => { const a = 0.0042 * Math.sin(t / (1.9 + i * 0.7) + i * 2) + 0.0035 * Math.sin(t / (4.3 + i * 1.1) + i), b = 1 + 0.13 * Math.sin(t / (2.7 + i * 0.9) + i * 1.7); l.set(loud * b * (i < 2 ? 1 : 0.85), speed * (1 + a + [0, 0.006, -0.005, 0.0025][i]), dt); }); this.fire.forEach((l, i) => l.set(fire, speed * (0.9 + 0.012 * i) + 0.004 * Math.sin(t / 3.1 + i), dt));
  }
  /** into the real aircraft: he goes the same way in the same step */ move(z: number) { this.z = z; const p = this.places(); this.prop.forEach((l, i) => l.move(p[i])); this.fire.forEach((l, i) => l.move(p[i])); }
  end(fade: number) { for (const l of [...this.prop, ...this.fire]) l.end(fade); }
}

/** What the opening tells its sound in every step. */
export interface AtDrosk { dt: number; /** since the beginning */ t: number; /** since he climbed in, below 0 before */ a: number; /** metres rolled, metres a second */ run: number; v: number; /** 0 to 1: up into the cloud */ up: number; /** 0 to 1: ramp up */ ramp: number; /** the crate moves on the ramp */ push: boolean; crate: number; /** 0 to 1: a lamp has found him */ eye: number }
export interface Times { roll: number; lift: number; white: number; clunk: number; fold: number; folded: number; shut: number; dark: number; end: number }
/** the levers go forward in steps: idle, then four pushes */ const LEVERS: [number, number][] = [[0.8, 0.45], [2.4, 0.65], [4.2, 0.85], [6.4, 1]];
const lever = (a: number) => { let p = 0.22; for (const [t, to] of LEVERS) p += (to - p) * ease((a - t) / 0.9); return p; };
const JOINT = 8, FIRST = 756, AXLES = [19, 21];

export class DroskSound {
  private eng: Engines; private snow: Layer; private high: Layer; private roll: Layer; private motor: Layer; private pump: Layer; private hum: Layer; /** how far the clock of the sound is ahead of the game's: a slow frame does two steps at once, and the beat of the joints must not limp */ private ahead = -1e9; private last = { run: 0, a: -1, t: 0, eye: 0, ramp: 0, drag: 0, breath: 0 };
  constructor(private g: Game, private z: number, private T: Times) {
    this.eng = new Engines(g, z); const L = (n: string, at: V3 | null, o: PlayOpts = {}) => new Layer(g, n, at && [at[0], at[1], at[2] + z], o);
    this.snow = L('amb_wind_snow', null, { bus: 'amb' }); this.high = L('amb_wind_mountain', null, { bus: 'amb' }); this.roll = L('m11_tyres', [20, -1.4, -2.9]); this.motor = L('crane', [36, 0.4, -1.4], { ref: 4, max: 60 }); this.pump = L('m11_pump', [20, -0.5, -2.4]); this.hum = L('searchlight_hum', null, { bus: 'sfx' });
  }
  private hit(name: string, at: V3, gain: number, o: PlayOpts = {}) { /* the ones worked out here are there only once somebody has clicked: before that nothing can be heard, and nothing is asked for */ if (name.startsWith('m11_')) { make(); if (!audio.has(name)) return; } this.g.sound(name, [at[0], at[1], at[2] + this.z], gain, { occlude: false, ...o }); }
  /** boots: on the plates of the ramp or in the snow */ step(x: number, y: number, z: number, plate: boolean) { this.hit(plate ? 'step_metal' : 'step_snow', [x, y, z], plate ? 1.5 : 1.3); }
  tick(s: AtDrosk) {
    const { dt, a, t, v } = s, T = this.T, q = this.last, is = (at: number) => q.a < at && a >= at, in_ = a >= 0, shut = ease((a - T.shut) / (T.dark - T.shut)), p = a < 0 ? 0.22 * ease((t - 25) / 6) * 0.5 : lever(a), away = ease((a - T.lift) / 2.5);
    /* at the stand the blades turn slowly; the levers bring speed first, then load. In the climb they are drawn back a little */
    const speed = 0.74 + 0.36 * p - 0.07 * away - 0.08 * shut, load = 0.2 + 0.62 * p * p - 0.12 * away; this.eng.set(dt, speed, load * (1 - 0.62 * shut), (0.05 + 0.07 * p) * (1 - 0.9 * shut));
    this.snow.set(0.5 * (1 - 0.35 * clamp(v / 50)) * (1 - ease((a - T.lift) / 4)), 1, dt); /* the wind of her own flight: hardly there while the tyres speak, and all there when they fall silent */ this.high.set((0.3 * clamp(v / 66) ** 2 + 0.95 * away) * (1 - 0.86 * shut), 0.85 + 0.35 * clamp(v / 66) + 0.12 * Math.sin(t * 0.7) * away, dt);
    /* on the concrete */ const down = a < T.lift; this.roll.set(down ? 0.62 * clamp(v / 66) ** 0.8 : 0.1 * Math.exp(-(a - T.lift) / 3) * (1 - shut), 0.4 + 0.75 * clamp(v / 66) * (down ? 1 : Math.exp(-(a - T.lift) / 7)), dt);
    const now = audio.ctx?.currentTime ?? 0; this.ahead = Math.max(now - t, this.ahead - 0.05 * dt); if (down && v > 0.2) for (const x of AXLES) { const m = (run: number) => Math.floor((run - x - FIRST) / JOINT); if (m(s.run) > m(q.run)) { /* the joint lay a little way back: the next step is late by the same for all, so the beat stays even */ const over = (((s.run - x - FIRST) % JOINT) + JOINT) % JOINT, k = clamp(v / 66); this.hit('m11_knock', [x, -1.7, -2.9], 0.3 + 0.62 * k, { delay: clamp(t - over / v + dt + this.ahead - now, 0, 0.06), rate: 0.86 + 0.2 * k }); } }
    /* the ramp */ const lift = s.ramp > 0.002 && s.ramp < 0.995; this.motor.set(lift ? 0.5 : 0, 0.62 + 0.1 * s.ramp, dt); if (q.ramp < 0.01 && s.ramp >= 0.01) this.hit('hoist_release', [36, 0.5, 0], 0.5, { rate: 0.7 }); if (q.ramp < 0.99 && s.ramp >= 0.99) { this.hit('door_metal_close', [36, 1.5, 0], 1.7, { rate: 0.62 }); this.hit('metal_groan', [36, 1.5, 0], 0.35, { rate: 0.7 }); }
    if (s.push && !in_ && (q.drag -= dt) <= 0) { q.drag = 0.62; this.hit('body_drag', [s.crate, -0.8, 0], 1.3, { rate: 0.62 }); }
    /* seen */ this.hum.set(1.4 * s.eye, 1, dt); if (q.eye <= 0 && s.eye > 0) this.g.sound('breaker_down', undefined, 0.5, { rate: 1.2 });
    if (in_) {
      /* the lock lets go, the pump groans, and the clunk calls for his legs; the tyres still turn and scrape */ if (is(T.clunk - 1.5)) this.hit('hoist_release', [20, -0.4, -2.9], 0.9, { rate: 0.8 }); const work = ease((a - T.clunk + 1.3) / 0.4) * (1 - ease((a - T.folded) / 0.3)) + ease((a - T.shut) / 0.4) * (1 - ease((a - T.dark) / 0.3)); this.pump.set(0.24 * work, 0.86 + 0.1 * ease((a - T.fold) / 3) - 0.12 * ease((a - T.shut) / 2), dt);
      if (is(T.clunk)) { this.hit('torpedo_crash', [20, -0.6, -2.9], 0.4, { rate: 0.7 }); this.hit('m11_knock', [20, -0.6, -2.9], 1.3, { rate: 0.7 }); this.hit('metal_groan', [20, -0.6, -2.9], 0.9); } if (is(T.fold + 0.9)) this.hit('stone_grind', [20.6, -0.8, -2.8], 0.55, { rate: 1.5 }); if (is(T.fold + 2.4)) this.hit('stone_grind', [20.6, -0.8, -2.8], 0.4, { rate: 1.05 }); if (is(T.folded)) this.hit('door_metal_close', [20, -0.4, -2.9], 1.1, { rate: 0.75 }); if (is(T.dark - 0.3)) { this.hit('door_metal_close', [21, -1.3, -3.2], 1.6, { rate: 0.6 }); this.hit('m11_knock', [21, -1.3, -3.2], 0.9, { rate: 0.8 }); }
      /* everything goes dull behind the doors, but not his own breath */ audio.setWorld(0.55 * shut); if (a > T.dark - 1 && (q.breath -= dt) <= 0) { const hard = a < T.dark + 1.2; q.breath = hard ? 1.7 : 3.1; this.g.sound(hard ? 'breath_strain' : 'breath_calm', undefined, hard ? 0.8 : 1.3, { bus: 'ui' }); }
    }
    q.run = s.run; q.a = a; q.t = t; q.eye = s.eye; q.ramp = s.ramp;
  }
  /** Out of the opening. `on`: the aircraft goes on with the same engines, which only move with him; otherwise all of it fades. */
  end() { for (const l of [this.snow, this.high, this.roll, this.motor, this.pump, this.hum]) l.end(0.8); const go = keep.get(this.g); if (go) { this.eng.move(0); go(this.eng, 0.55 * ease((this.last.a - this.T.shut) / (this.T.dark - this.T.shut))); } else this.eng.end(2.5); }
}

// ---------------------------------------------------------------- aboard
const keep = new WeakMap<Game, (e: Engines, dull: number) => void>();
/** Rooms of the aircraft: how loud the blades and the turbines come through. */ const ROOMS = { well: [0.245, 0.011], hold: [0.25, 0.015], crawl: [0.14, 0.004], deck: [0.1, 0.02], tail: [0.27, 0.03] } as const;
export type Room = keyof typeof ROOMS;
/** how thin the air is at so many metres, 0 to 1 */ export const thinness = (metres: number) => clamp((metres - 2600) / 4600);
/**
 * The engines for as long as he is on board. Called once when the mission proper begins, in place of its two loops. `metres`: how high the air around him is as he breathes it (2,400 as at home, 7,600 outside); null when he is no longer on board.
 */
export function aboard(g: Game, metres: () => number | null) { drone(g, () => { const m = metres(), p = g.player.pos; if (m === null) return null; const s = section(p); return { room: s === 'well' ? 'well' : s === 'top' || s === 'lock' ? 'deck' : s === 'cl' || s === 'cr' || p.y < -0.3 ? 'crawl' : s === 'tail' ? 'tail' : 'hold', thin: thinness(m) }; }); }
/** The same for a room named by the caller. An ear gets used to a drone: after a minute in one place it is a good 5 dB lower than on the first step into it. Thin air carries less, and dulls all but his own breath. */
export function drone(g: Game, room: () => { room: Room; thin: number } | null) {
  if (g.silent) return; let dull = 0, eng: Engines | null = null, was: Room | null = null, here = 0, b = ROOMS.well[0] as number, f = ROOMS.well[1] as number, /** seconds since the opening handed its engines over: then all goes over slowly */ since = 1e9; keep.set(g, (e, d) => { eng = e; dull = d; b = 0.266; f = 0.012; since = 0; });
  g.every(1 / 30, () => {
    const dt = 1 / 30, s = room(); if (!s) { eng?.end(0.25); eng = null; return; }
    const [B, F] = ROOMS[s.room]; eng ??= new Engines(g, 0); if (s.room !== was) { was = s.room; here = Math.min(here, 12); } here += dt; since += dt;
    const used = 1 - 0.45 * ease((here - 8) / 52), air = 1 - 0.55 * s.thin, k = 1 - Math.exp(-dt / (since < 12 ? 2.2 : 0.35)); b += (B * used * air - b) * k; f += (F * used * air * (1 - 0.6 * s.thin) - f) * k; eng.set(dt, 0.95, b, f);
    dull += (0.5 * s.thin - dull) * (1 - Math.exp(-dt / 2.5)); audio.setWorld(dull < 0.01 ? 0 : dull);
  });
}

// ---------------------------------------------------------------- the fall
/** From the edge of the ramp to the ice. */
export class FallSound {
  private t = 0; private open = -1; private rush: Layer; private low: Layer; private prop: Layer; private fire: Layer; private breath = 1.2; private slap = 0; private dog = 0.6;
  constructor(private g: Game) { this.rush = new Layer(g, 'amb_wind_mountain', null, { bus: 'amb' }); this.low = new Layer(g, 'm11_tyres', null); this.prop = new Layer(g, 'm11_prop', null); this.fire = new Layer(g, 'amb_fire', null, { bus: 'amb' }); }
  /** every step of the fall: his height in metres */
  tick(dt: number, h: number) {
    const t = (this.t += dt), v = 1 - Math.exp(-t / 2.6), white = ease((4300 - h) / 350) * ease((h - 3040) / 250), k = this.open < 0 ? 0 : (this.open += dt), held = this.open < 0 ? 1 : Math.exp(-k / 0.35);
    /* her four engines are torn away upward: in a second they are gone */ this.prop.set(2.6 * Math.exp(-t / 0.34), 1 - 0.22 * ease(t / 1.2), dt);
    /* the air in his ears; in the cloud it goes dull and close, and comes back below it */ this.rush.set((0.35 + 0.95 * v) * (1 - 0.5 * white) * (0.13 + 0.87 * held), 0.85 + 0.75 * v * held + 0.04 * Math.sin(t * 5.1) * v, dt); this.low.set((0.06 + 0.26 * v) * (1 - 0.3 * white) * held, 0.7 + 0.5 * v, dt); audio.setWorld(this.open < 0 ? 0.5 * white : 0);
    if ((this.breath -= dt) <= 0 && this.open !== 0) { const calm = k > 2; /* never like a clock: short and hard at first, then he gets hold of it */ const u = Math.random(); this.breath = calm ? 2.7 + 0.8 * u : 1.35 + 0.9 * u + 0.6 * ease(t / 14); this.g.sound(calm ? 'breath_calm' : 'breath_strain', undefined, calm ? 1.6 : 1.15 - 0.45 * u, { bus: 'ui', rate: 0.93 + 0.12 * Math.random() }); } if (k > 0.8 && (this.slap -= dt) <= 0) { this.slap = 0.7 + Math.random() * 1.1; this.g.sound('cloth', undefined, 1.1, { rate: 0.5 }); }
  }
  /** he pulls */ pull() { if (this.open >= 0) return; this.open = 1e-3; this.breath = 0.5; this.g.sound('cloth', undefined, 1.4, { rate: 0.7 }); this.g.sound('rope_slide', undefined, 1); this.g.sound('m11_crack', undefined, 2, { delay: 0.28 }); }
  /** under the canopy, down to the ice: `low` 0 to 1 how near it is. First the fires, then the dog that has heard him */
  ice(dt: number, low: number) { this.tick(dt, 100); this.fire.set(0.05 + 0.5 * low * low, 1, dt); if (low > 0.35 && (this.dog -= dt) <= 0) { this.dog = 3.4; this.g.sound('dog_bark_far', undefined, 0.5 + 0.7 * low); } if (low >= 1) this.down(); }
  private landed = false; private down() { if (this.landed) return; this.landed = true; this.rush.end(0.3); this.low.end(0.2); this.rush.set = this.low.set = () => {}; this.slap = 1e9; }
  end() { for (const l of [this.rush, this.low, this.prop, this.fire]) l.end(0.4); }
}
