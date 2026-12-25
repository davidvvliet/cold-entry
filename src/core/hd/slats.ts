/**
 * Light that falls through a grille: bars of light in the dust. The lamps of a room seldom shine through its grille themselves, the lit room behind it does, so each
 * grille carries a soft light of its own on the brighter side, as bright as the game's baked light says it is there. Picture only. The shape is worked out, no shadow map is
 * needed: every point in the air asks how much of that light it sees between the blades.
 */
import * as THREE from 'three/webgpu';
import type { Grate, Level } from '../../world/level';
import { code } from 'three/tsl';
import type { Probe } from '../psmaterial';
import type { Arch, Grille } from './arch';
import { FR } from './wgsl';

type V = [number, number, number];
/** One grille. `through`: the way the light goes. `along`: the way the blades run; they stand side by side along through x along, the first half a pitch from the edge. `size`: half extents along and across. `tilt`: radians out of the grille's plane, towards `through`. `light`: the point the bars come from, with `color` as bright as it is one metre away. */
export interface Slats { at: V; through: V; along: V; size: [number, number]; pitch: number; blade: number; tilt: number; light: V; radius: number; color: V; range: number; open: boolean }

const pr: Probe = { amb: new THREE.Color(), key: new THREE.Color(), dir: new THREE.Vector3(), flash: 0 }, v = new THREE.Vector3(), PITCH = 0.06, BLADE = 0.045, TILT = 0.7, NEAR = 11, RANGE = 2.6, RIM = 0.0225;
const axis = (i: number, k = 1): V => [i === 0 ? k : 0, i === 1 ? k : 0, i === 2 ? k : 0];
/** Grilles whose blades are modelled (arch.ts): the bars in the air must fit the bars on the metal, so everything is taken from there. */
function built(g: Grille): Slats {
  const t = new THREE.Vector3(...g.into), u = new THREE.Vector3(...axis(g.blades.run)); if (t.clone().cross(u).getComponent(g.blades.across) < 0) u.negate();
  return { at: g.pos, through: g.into, along: [u.x, u.y, u.z], size: [g.size[0] / 2 - RIM, g.size[1] / 2 - RIM], pitch: g.blades.pitch, blade: g.blades.width, tilt: g.blades.tilt * Math.PI / 180, light: g.key.pos, radius: g.key.size, color: [0, 0, 0], range: RANGE, open: false };
}
export class SlatLight {
  private list: { g: Grate | null; a: Grille | null; s: Slats; d: number }[] = []; private level: Level | null = null; private next = 0;
  private start(L: Level, arch: Arch | null) {
    this.level = L; this.list = []; this.next = 0; if (arch) { for (const a of arch.grilles) this.list.push({ g: null, a, d: 0, s: built(a) }); return; }
    for (const g of L.grates) {
      const n = new THREE.Vector3(...g.d.n), c = new THREE.Vector3(...g.d.pos); if (![-0.35, -0.1, 0.1, 0.35].some((k) => L.volAt(v.copy(c).addScaledVector(n, k))?.o.space === 'vent')) continue;
      const along = Math.abs(n.y) > 0.5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(n.z, 0, -n.x).normalize(), [w, h] = g.d.size;
      this.list.push({ g, a: null, d: 0, s: { at: [...g.d.pos] as V, through: [n.x, n.y, n.z], along: [along.x, along.y, along.z], size: [w / 2 - RIM, h / 2 - RIM], pitch: PITCH, blade: BLADE, tilt: TILT, light: [0, 0, 0], radius: 0.3, color: [0, 0, 0], range: RANGE, open: false } });
    }
  }
  /** Which side is the bright one, and how bright: asked again a few times a second, since lamps are shot out. */
  private look(L: Level, s: Slats, g: Grate) {
    const n = new THREE.Vector3(...g.d.n), c = new THREE.Vector3(...s.at), side = [-1, 1].map((k) => { const a = [0, 0, 0]; for (const d of [0.45, 0.9]) { const p = v.copy(c).addScaledVector(n, k * d); if (!L.volAt(p)) continue; const { amb, key } = L.probe(p, pr), l = [amb.r * 1.25 + key.r * 0.65, amb.g * 1.25 + key.g * 0.65, amb.b * 1.25 + key.b * 0.65]; /* these two together are the baked light, however it is shared out between them */ for (let i = 0; i < 3; i++) a[i] = Math.max(a[i], (l[i] / 1.475) ** 2.2); } return a; }), sum = side.map((a) => a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11);
    const k = sum[0] > sum[1] ? 0 : 1, from = k ? 1 : -1, gain = Math.max(0, 1 - sum[1 - k] / Math.max(sum[k], 1e-6)); /* two sides alike: no bars */
    const p = c.clone().addScaledVector(n, from * 1.5), key = L.probe(p, pr).dir.clone(); key.addScaledVector(n, -key.dot(n)); p.addScaledVector(key, 0.7); s.light = [p.x, p.y, p.z]; s.through = [-from * n.x, -from * n.y, -from * n.z];
    s.color = side[k].map((x) => x * gain * p.distanceToSquared(c)) as V;
  }
  /** Once a frame: the nearest grilles go into the frame's numbers. */
  put(L: Level | null, arch: Arch | null, eye: THREE.Vector3, d: Float32Array, now: number) {
    for (let i = 0; i < FR.SLATS_MAX; i++) d[(FR.SLATS + i * FR.SLAT_STRIDE + 5) * 4 + 3] = 0; if (!L) return; if (L !== this.level) this.start(L, arch); if (!this.list.length) return;
    const again = now > this.next || now < this.next - 1000; if (again) this.next = now + 250;
    for (const q of this.list) { const s = q.s; q.d = v.set(...s.at).distanceTo(eye); if (q.a) { const { light, key, open } = q.a; s.color = [light.r * key.power, light.g * key.power, light.b * key.power]; s.open = open; } else if (again && q.d < NEAR + 2) { this.look(L, s, q.g!); s.open = q.g!.open; } }
    let i = 0; for (const { s, d: far } of this.list.sort((a, b) => a.d - b.d)) { if (i === FR.SLATS_MAX || far > NEAR) break; if (Math.max(...s.color) < 1e-4) continue; const f = Math.min(1, (NEAR - far) / 2), o = (FR.SLATS + i++ * FR.SLAT_STRIDE) * 4;
      d.set([...s.at, s.size[0], ...s.through, s.size[1], ...s.along, s.pitch, ...s.light, s.radius, s.color[0] * f, s.color[1] * f, s.color[2] * f, 0, s.blade, s.tilt, s.open ? 1 : 0, s.range], o); }
  }
}

export const slatLib = code(/* wgsl */`
struct Slat { c: vec3f, w: f32, t: vec3f, h: f32, u: vec3f, pitch: f32, l: vec3f, r: f32, col: vec3f, blade: f32, tilt: f32, open: f32, range: f32 }
fn slatOf(F: texture_2d<f32>, i: i32) -> Slat { let k = SLATS + i * SLAT_STRIDE; let a = fr(F, k); let b = fr(F, k + 1); let c = fr(F, k + 2); let d = fr(F, k + 3); let e = fr(F, k + 4); let f = fr(F, k + 5); return Slat(a.xyz, a.w, b.xyz, b.w, c.xyz, c.w, d.xyz, d.w, e.rgb, f.x, f.y, f.z, f.w); }
fn covered(x: f32, w: f32) -> f32 { return floor(x) * w + min(fract(x), w); }
// light at a point behind the grille: the lamp's disk, seen from there, is a blur of this width on the grille
fn slatAt(s: Slat, P: vec3f) -> vec3f {
  let h = dot(P - s.c, s.t); if (h <= 0. || h >= s.range) { return vec3f(0.); }
  let H = max(-dot(s.l - s.c, s.t), .05); let k = h / (h + H); let X = mix(P, s.l, k) - s.c; let U = s.u; let V = cross(s.t, U); let x = dot(X, U); let y = dot(X, V); let blur = s.r * .4 * k + .003; /* a smaller lamp than the metal sees: in thin dust the bars would otherwise run into one another within half a metre */
  let edge = sat((s.w - abs(x)) / (2. * blur) + .5) * sat((s.h - abs(y)) / (2. * blur) + .5); if (edge <= 0.) { return vec3f(0.); }
  var lit = 1.; if (s.open < .5) {
    let D = s.l - P; let sl = dot(D, V) / dot(D, s.t); let bl = min(s.blade * abs(cos(s.tilt) - sin(s.tilt) * sl) / s.pitch, .96); let w = 2. * blur / s.pitch; let q = (y + s.h) / s.pitch - .5 + .5 * bl;
    lit = 1. - (covered(q + w * .5, bl) - covered(q - w * .5, bl)) / w; lit = sat(lit); }
  let E = s.l - P; return s.col * (edge * lit * sqrt(lit) / max(dot(E, E), .05) * sat((s.range - h) * 1.5));
}
// what the dust in those bars sends to the eye along a ray
fn slatAir(F: texture_2d<f32>, cam: vec3f, ray: vec3f, far: f32, noise: f32, time: f32) -> vec3f {
  var o = vec3f(0.); for (var i = 0; i < SLATS_MAX; i++) {
    let s = slatOf(F, i); if (s.range <= 0.) { break; }
    // the stretch of the ray inside a ball round the bars, and on their side of the grille
    let m = s.c + s.t * s.range * .5 - cam; let b = dot(m, ray); let R = s.range * .5 + max(s.w, s.h); let q = R * R - dot(m, m) + b * b; if (q <= 0.) { continue; } let sq = sqrt(q); var a0 = max(b - sq, 0.); var a1 = min(b + sq, far);
    let h0 = dot(cam - s.c, s.t); let dh = dot(ray, s.t); if (abs(dh) > 1e-4) { let c = -h0 / dh; if (dh > 0.) { a0 = max(a0, c); } else { a1 = min(a1, c); } } else if (h0 <= 0.) { continue; } if (a1 <= a0) { continue; }
    // each gap throws a sheet of light; along the sheets one sees bars, across them only a grey veil over what is dark behind, so that is held back
    let cr = dot(ray, normalize(cross(s.u, s.l - s.c))); let show = select(.06 + 2.6 / (1. + 45. * cr * cr), .5, s.open > .5);
    let dt = (a1 - a0) / 8.; for (var j = 0; j < 8; j++) { let t = a0 + (f32(j) + noise) * dt; let near = smoothstep(.35, 1.3, t); if (near <= 0.) { continue; } /* right before the eye a sheet of lit dust would stand there like a strip of glass */ let P = cam + ray * t; let e = slatAt(s, P) * near; if (max(e.r, max(e.g, e.b)) <= 0.) { continue; } let c = dot(ray, normalize(P - s.l)); let dust = .1 + 2.6 * vnoise(P * 5. + vec3f(time * .05, -time * .03, time * .04)) * vnoise(P * 1.7 - vec3f(time * .03, time * .02, 0.)); o += e * (show * dust * dt * (.45 + .5 * pow(sat(.5 - .5 * c), 4.))); }
  }
  return o;
}`);
