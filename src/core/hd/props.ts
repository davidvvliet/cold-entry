/** Realistic props made in Blender (tools/hd-props): loaded once, drawn as instances per part of the map, three sizes by distance. Format: "$about" in public/hd/props/index.json. */
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { url } from '../assets';
import { matInfo } from '../mesh';
import { G } from '../psmaterial';
import { left, surface, type Shared, type Twin, type Twins, type Way } from './materials';
import { common } from './wgsl';
import { bent, curve, lastBend, straight } from './bend';
import { smp, T, tex, type N } from './gpu';
import { paneOf, type Pane } from './glass';
import { recordable } from './still';
import { best, choose, type Piece } from './pieces';
import type { Unit } from './stream';
import { burning, flames, shine, type Fire } from './fire';
import { bumpOf, FLAT, guessLook, KIND, type TextureLibrary } from './textures';

export interface Variant { opts: Record<string, unknown>; /** versions that look the same share a file */ file: string; bytes: number; node: string; mats?: string[]; lo: number[]; hi: number[]; tris: number[]; /** body colour of a shape that several colours share */ paint?: string; /** moves the writing to another field of its sheet */ shift?: [number, number]; /** one material of the shape gives way to another, see repaint() */ swap?: [string, string]; /** single colours of its plain parts and labels that become others */ dye?: Record<string, string>; /** metres from which the middle and the coarse size are enough, instead of the rule by size */ far?: [number, number]; /** places where it burns while it is on */ fires?: Fire[] }
interface Entry { on: string; variants: Variant[] }
interface Cls { class: string; map?: string; /** other pictures for single missions: writing in the language of the place */ by?: Record<string, string>; /** soft shine of cloth */ sheen?: number; /** no dirt or scratches from the grunge picture */ even?: boolean; normal?: string; /** two channels, as in materials.json */ normalXY?: boolean; orm?: string; metal?: number; amt?: number; k?: number; grain?: number; /** on top of the prop's own tint, sRGB: a scan brought to the brightness of the classic thing */ tint?: number[]; wear?: { mix?: number; color: number[]; metal: number; rough: number } }
interface Prim { mat: string; geo: THREE.BufferGeometry }
/** One placed prop: where, which one, and the room box its light may be read from. */
export interface Placed { name: string; variant: Variant; on: boolean; m: THREE.Matrix4; lo: number[]; hi: number[]; shadow: boolean; /** number of the car it belongs to: a whole car goes together */ one?: number; /** finer sizes it will never be seen in, so that they are not made */ skip?: number; /** a point in the room whose light it takes, if that is not the one round its middle */ from?: THREE.Vector3 }
export interface PropGroup { lods: { mesh: THREE.InstancedMesh; way: Way }[][]; c: THREE.Vector3; r: number; size: number; box: THREE.Box3; /** each of them for itself */ parts: THREE.Box3[]; /** see Variant.far */ far?: [number, number]; /** several of a kind: middle and radius of each, or a whole row of them stayed in its finest size for as long as he stood within the circle round the row */ each?: Float32Array }

/** Painted parts, cut out to wear one of the map's own chipped paints, whose picture brings the colour: all of them, or with a yellow one only what is yellow. */
function chipped(p: Prim, to: string): Prim[] {
  const a = p.geo.attributes, x = new Uint8Array(a.ptint.array as Uint8Array), ix = p.geo.index!, parts: number[][] = [[], []], gold = (i: number) => to !== 'painted_metal_yellow' || x[i * 4] > 2 * x[i * 4 + 2] && x[i * 4] > x[i * 4 + 1]; for (let k = 0; k < ix.count; k += 3) parts[gold(ix.getX(k)) ? 1 : 0].push(ix.getX(k), ix.getX(k + 1), ix.getX(k + 2));
  for (let i = 0; i < x.length; i += 4) if (gold(i / 4)) x[i] = x[i + 1] = x[i + 2] = 255;
  return parts.flatMap((l, n) => { if (!l.length) return []; const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(a.position.count < 65536 ? new Uint16Array(l) : new Uint32Array(l), 1)); g.boundingSphere = p.geo.boundingSphere; g.boundingBox = p.geo.boundingBox; for (const [k, b] of Object.entries(a)) g.setAttribute(k, b); if (n) g.setAttribute('ptint', new THREE.BufferAttribute(x, 4, true)); return [{ mat: n ? to : p.mat, geo: g }]; });
}
/** The green glass of a bankers' lamp, cut out of the plain parts: it lets the light through, most over the tube and at its lower rim. Its own name, since what is called `glow` throws no shadow and this shade does. */
function shade(p: Prim): Prim[] {
  const a = p.geo.attributes, x = new Uint8Array(a.ptint.array as Uint8Array), at = a.position, ix = p.geo.index!, parts: number[][] = [[], []], green = (i: number) => Math.abs(x[i * 4] - 15) < 3 && Math.abs(x[i * 4 + 1] - 74) < 3; for (let k = 0; k < ix.count; k += 3) parts[green(ix.getX(k)) ? 1 : 0].push(ix.getX(k), ix.getX(k + 1), ix.getX(k + 2)); if (!parts[1].length) return [p];
  for (let i = 0; i < at.count; i++) if (green(i)) { const end = Math.min(1, Math.abs(at.getX(i)) / 0.131), up = Math.min(1, Math.max(0, (at.getY(i) - 0.32) / 0.08)), k = (1 - 0.6 * end ** 4) * (1.2 - 0.65 * up); x[i * 4] = 10 * k; x[i * 4 + 1] = 50 * k; x[i * 4 + 2] = 28 * k; }
  return parts.map((l, n) => { const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(at.count < 65536 ? new Uint16Array(l) : new Uint32Array(l), 1)); g.boundingSphere = p.geo.boundingSphere; g.boundingBox = p.geo.boundingBox; for (const [k, b] of Object.entries(a)) g.setAttribute(k, b); if (n) g.setAttribute('ptint', new THREE.BufferAttribute(x, 4, true)); return { mat: n ? 'lamp_glass' : p.mat, geo: g }; });
}
/** The same part with some of its colours changed. */
function dyed(p: Prim, dye: Record<string, string>): Prim {
  const rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)), to = Object.entries(dye).map(([a, b]) => [rgb(a), rgb(b)]), x = new Uint8Array(p.geo.attributes.ptint.array as Uint8Array), g = new THREE.BufferGeometry(); g.setIndex(p.geo.index); g.boundingSphere = p.geo.boundingSphere; g.boundingBox = p.geo.boundingBox; for (const [k, a] of Object.entries(p.geo.attributes)) g.setAttribute(k, a);
  for (let i = 0; i < x.length; i += 4) { const q = to.find(([a]) => a.every((c, j) => Math.abs(c - x[i + j]) < 3)); if (q) for (let j = 0; j < 3; j++) x[i + j] = q[1][j]; } g.setAttribute('ptint', new THREE.BufferAttribute(x, 4, true)); return { mat: p.mat, geo: g };
}
/** Shapes that wear another paint than the one they were built with. Done here, so that a new run of the builder does not lose it. */
function repaint(props: Record<string, { variants: Variant[] }>, mats: Record<string, unknown>) {
  const dip = (from: string, to: string, more: Partial<Cls>) => { if (mats[from]) mats[to] = { ...(mats[from] as Cls), ...more }; return (v: Variant): Variant => ({ ...v, swap: [from, to], mats: v.mats?.map((m) => (m === from ? to : m)) }); };
  /* the classic drum comes in green, red and blue; ours were blue, red and bright orange */ const drum = props.oil_drum?.variants, blue = drum?.find((v) => !Object.keys(v.opts).length); if (blue && drum) drum.push({ ...dip('ph_barrel_03', 'barrel_green', { tint: [1.45, 1.1, 0.68] })(blue), opts: { color: 0 } });
  /* a door of old steel shows its rust: the finish with the b is the rusty one, and both came out as clean enamel */ const leaf = props.leaf_metal?.variants; if (leaf) leaf.push(...leaf.map((v): Variant => ({ ...v, opts: { ...v.opts, worn: true }, swap: ['paint', 'painted_metal_grey_b'], mats: v.mats?.map((m) => (m === 'paint' ? 'painted_metal_grey_b' : m)) })));
  mats.lamp_glass = { class: 'glow' }; if (props.lamp_green_banker) props.lamp_green_banker.variants = props.lamp_green_banker.variants.map((v) => ({ ...v, swap: ['plain', 'lamp_glass'], mats: [...(v.mats ?? []), 'lamp_glass'] }));
  /* the carved chimneypiece is of pale marble in the classic look; ours came out nearly black */ if (props.fireplace_marble) props.fireplace_marble.variants = props.fireplace_marble.variants.map((v) => ({ ...v, swap: ['marble_wall_b', 'marble_wall_c'], mats: v.mats?.map((m) => (m === 'marble_wall_b' ? 'marble_wall_c' : m)) }));
  /* patch cords come in five colours, and the player goes by them; the plug was built in red */ const plug = props.m7_plug?.variants; if (plug?.length === 1) plug.push(...[['painted_metal_yellow', '#c29a2c'], ['painted_metal_green', '#2f6a44'], ['painted_metal_blue', '#2c5078'], ['plastic_white', '#c9c4b2']].map(([k, h]): Variant => ({ ...plug[0], opts: { c: k }, dye: { '#8c2219': h } })));
  /* binders in the archive: nearly black with white labels, so that only the labels showed in the dark. Green, red and blue as in the classic look, on yellowed labels */ if (props.m1_compact) props.m1_compact.variants = props.m1_compact.variants.map((v) => ({ ...v, dye: { '#23272c': '#46607a', '#2b3138': '#4d7a5e', '#4a2220': '#8a3c34', '#2e4034': '#5c8a68', '#6a6a66': '#8b8b86', '#ffffff': '#b9af96' } }));
  /* the same on the shelves of studies and offices */ for (const k of ['bookshelf', 'binders']) if (props[k]) props[k].variants = props[k].variants.map((v) => ({ ...v, dye: { '#2b2c2e': '#46607a', '#33363a': '#4d7a5e', '#5a2320': '#8a3c34', '#2a3d33': '#5c8a68', '#3a3a3a': '#5a6d80', '#6d6a5c': '#8b8b86', '#ffffff': '#b9af96' } }));
  /* the practice head of a torpedo: chipped and rusty as in the classic look, not fresh from the shop */ if (props.torpedo) props.torpedo.variants = props.torpedo.variants.map((v) => ({ ...v, swap: ['paint', 'painted_metal_yellow'], mats: [...(v.mats ?? []), 'painted_metal_yellow'] }));
}

const emberLib = T.wgsl(/* wgsl */`fn surfNoise(p: vec3f) -> f32 { let c = floor(p); var f = p - c; f = f * f * (3. - 2. * f); return mix(mix(mix(hash13(c), hash13(c + vec3f(1., 0., 0.)), f.x), mix(hash13(c + vec3f(0., 1., 0.)), hash13(c + vec3f(1., 1., 0.)), f.x), f.y), mix(mix(hash13(c + vec3f(0., 0., 1.)), hash13(c + vec3f(1., 0., 1.)), f.x), mix(hash13(c + vec3f(0., 1., 1.)), hash13(c + vec3f(1., 1., 1.)), f.x), f.y), f.z); }`);
const propSrc = /* wgsl */`fn prop(F: texture_2d<f32>, mA: texture_2d<f32>, mN: texture_2d<f32>, mO: texture_2d<f32>, mG: texture_2d<f32>, mD: texture_2d<f32>, s: sampler, C: texture_2d<f32>, D: texture_2d<f32>, Ls: sampler, R: texture_2d<f32>, uv: vec2f, P: vec3f, Ng: vec3f, lit: vec3f, mask: vec4f, tint: vec4f, front: f32, a: vec4f, b: vec4f, c: vec4f, d: vec4f, e: vec4f, cur: vec4f, prv: vec4f, sl: f32) -> vec4f {
  // a: metal, dirt in tone, dirt in gloss, grain   b: worn colour, how far to it   c: worn metal, worn rough, has normal map, has ORM   d: metres per uv, sheen, coat, kind   e: glow, grunge repeats per metre, wears at all, bump strength
  let bias = fr(F, MISC).x; let dx = dpdx(uv) * bias; let dy = dpdy(uv) * bias; let p = fineOf(F, sl); let A = finer(mA, s, uv, dx, dy, p);
  let tc = gammaIn(tint.rgb); var base = A.rgb * tc; var rough = tint.a; var metal = a.x; var ao = mask.r;
  if (c.w > .5) { let o = finer(mO, s, uv, dx, dy, p).rgb; ao *= o.r; rough = clamp(o.g * rough * 2., 0., 1.); metal = o.b; }
  let gk = d.x * e.y; let g = textureSampleGrad(mG, s, uv * gk, dx * gk, dy * gk);
  base *= (1. - a.y * .5 + a.y * g.r) * (.93 + .14 * mask.a); rough += a.z * (g.b - .5) + .1 * g.g;
  let w = sat((mask.g + g.a - 1.) * 6.) * e.z; base = mix(base, mix(base, b.rgb, b.w), w); rough = mix(rough, c.y, w); metal = mix(metal, c.x, w);
  let gm = sat(mask.b * (.45 + 1.1 * g.r)); base = mix(base, mix(base * vec3f(.3, .26, .21), vec3f(.055, .046, .036), .22), gm); rough = mix(rough, .82, gm); metal *= 1. - .7 * gm;
  let n0 = normalize(Ng) * select(-1., 1., front > .5); let fm = frame(n0, P, uv); var m = vec3f(0., 0., 1.);
  if (c.z > .5) { m = bumps(finer(mN, s, uv, dx, dy, p), c.z); m = vec3f(m.xy * e.w, max(m.z, .1)); } else if (a.w > 0.) { let k = d.x / .12; let q = textureSampleGrad(mD, s, uv * k, dx * k, dy * k).xyz * 2. - 1.; m = vec3f(q.xy * a.w, 1.); }
  // paint that has come off lies lower than paint that has not
  let hw = -w * .0003 - g.g * .00008; let hx = dpdx(hw); let hy = dpdy(hw); let px = dpdx(P); let py = dpdy(P); let r1 = cross(py, n0); let r2 = cross(n0, px); let det = dot(px, r1); let gr = (r1 * hx + r2 * hy) * sign(det) / max(abs(det), 1e-9);
  var n = normalize(fm * m); n = normalize(n - clamp(gr * .5, vec3f(-.5), vec3f(.5))); let V = normalize(fr(F, CAM).xyz - P); if (dot(n, V) < .02) { n = normalize(n + V * (.02 - dot(n, V))); }
  let q = rained(R, F, P, n0, n, rough, metal, 0.); base *= q.alb; rough = q.rough;
  let nx = dpdx(n); let ny = dpdy(n); rough = clamp(sqrt(rough * rough + min((dot(nx, nx) + dot(ny, ny)) * .35, .12)), .045, 1.);
  gN = vec4f(n, select(d.z, -q.film, q.film > .01)); gM = vec4f(rough, metal, d.w / 8., d.y); let p1 = cur.xy / cur.w; let p0 = prv.xy / prv.w; gV = vec4f(p1 - p0, 0., 0.);
  if (e.x > 199.) { // embers: the tint says how hot a place is on the whole; the draught runs over them, ash dulls them. b.x: time, b.y: how strong the fire burns
    let k1 = surfNoise(vec3f(P.xz * 9., b.x * .33)); let k2 = surfNoise(vec3f(P.xz * 34., b.x * .9 + 5.)); let h = clamp(tc.r * (.30 + 1.05 * k1) * (.55 + .8 * k2) * (1.15 - .8 * g.r) * b.y * 1.5, 0., 1.35);
    gL = vec4f(vec3f(1., .10 + .34 * h, .008 + .11 * h * h) * h * h * (e.x - 200.), -1.); base = vec3f(.035, .031, .028); rough = .95; }
  else if (e.x > 99.) { // radar tube: the picture holds echoes (r), rings and scale (g) and the dust of the phosphor (b); the turning beam lights them and they fade behind it. b.x: where the beam points
    let r = uv - .5; let old = fract((atan2(r.y, r.x) - b.x) / 6.2831853); let q = length(r) * 2.; let px = max(fwidth(r.x) + fwidth(r.y), 1e-5) / max(length(r), .004) / 6.2831853; let lead = saturate((1. - old) / px - .5); /* the beam's front edge is one screen pixel soft */
    let after = mix(1., .38 * exp(-old * 2.4) + .34 * exp(-old * 11.) + .28 * exp(-old * 34.), lead); let beam = max(exp(-old * 240.), 1. - lead) * (1. - smoothstep(.90, .955, q));
    let v = A.r * (after * 2.6 + .07) + A.g * (.34 + .5 * after) + A.b * (.016 + .24 * after) * (1. - smoothstep(.89, .965, q)) + beam * 1.1;
    gL = vec4f((vec3f(.07, 1., .30) * v + vec3f(.55, .5, .45) * max(v - .9, 0.)) * (e.x - 100.), -1.); base = vec3f(.012, .022, .015); rough = .07; }
  else if (e.x > .5) { gL = vec4f(A.rgb * tc * e.x, -1.); } else { gL = vec4f(volIrr(volume(F, C, D, Ls, lit), n), 1.); }
  return vec4f(sqrt(clamp(base, vec3f(0.), vec3f(.92))), ao);
}`;
const propFn = T.wgslFn(propSrc, [common, surface, emberLib]);
/** Boughs of the trees (tools/hd-land/fir): cut out along their needles; a bough met from behind shows its picture from below, which lies half a sheet lower. Small sizes of the picture lose fine needles, so the further away, the less is cut off. Snow hides the sky from what is under it: `mask` holds how much light gets in. */
const leafFn = T.wgslFn(propSrc.replace('uv: vec2f, P', 'uv0: vec2f, P').replace('let bias =', 'var uv = uv0; let bias =').replace('let A = finer(mA, s, uv, dx, dy, p);', `if (front < .5 && uv.y > .5) { uv.y -= .5; } let B_ = textureSampleGrad(mA, s, uv, dx, dy); let mip = log2(max(max(length(dx), length(dy)) * 2048., 1.)); if (B_.a < mix(.5, .22, sat(mip / 4.))) { discard; } var A = B_; { // snow lies on what looks up, in clumps, more towards the tips; the rest is needles, nearly black at night
    let up = normalize(Ng).y * select(-1., 1., front > .5); let clump = surfNoise(vec3f(uv0 * 23., mask.a * 57.)) * .6 + surfNoise(vec3f(uv0 * 61., mask.a * 91.)) * .4; let white = smoothstep(.12, .42, lum(A.rgb)); let lies = smoothstep(.60, .70, clump + .12 * up);
    A = vec4f(mix(A.rgb * .55, mix(vec3f(.016, .024, .015) * (.6 + clump), A.rgb, lies), white), A.a); }`), [common, surface, emberLib]);
const labelFn = T.wgslFn(/* wgsl */`fn label(F: texture_2d<f32>, sl: f32, mA: texture_2d<f32>, mG: texture_2d<f32>, s: sampler, uv: vec2f, Ng: vec3f, front: f32, tint: vec4f) -> vec4f {
  let A = finer(mA, s, uv, dpdx(uv), dpdy(uv), fineOf(F, sl)); let g = textureSample(mG, s, uv * 3.); let k = A.a; if (k < .004) { discard; } gN = vec4f(normalize(Ng) * select(-1., 1., front > .5), k * .6); gM = vec4f(clamp(tint.a + .08 * (g.b - .5), .05, 1.), 0., 0., k); gL = vec4f(0.); gV = vec4f(0.);
  return vec4f(sqrt(A.rgb * gammaIn(tint.rgb) * (.95 + .1 * g.r)), k);
}`, [common, surface]);

const FAR = 1e6;
/** The colour of a thing's own glass, bottle green or lamp red, in the one number per corner that the map's glass already reads: below nought it means a colour, five bits each; seeThrough() in materials.ts takes it apart. One more set of numbers would be one too many, see `pane` in group(). */
const glassOf = (paint: THREE.BufferAttribute | undefined, own: boolean) => { const n = paint?.count ?? 0, out = new Float32Array(n).fill(1); if (own && paint) for (let i = 0; i < n; i++) { const q = (k: number) => Math.round((paint.array[i * 4 + k] / 255) * 31); out[i] = -1 - (q(0) * 1024 + q(1) * 32 + q(2)); } return out; };
export class HdProps {
  private props: Record<string, Entry> = {}; private mats: Record<string, Cls> = {}; private gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); private files = new Map<string, Promise<void>>(); /** shapes by node name */ private ready = new Map<string, Prim[]>(); /** versions asked for since the last fetch: [version, how often] by prop */ private asked = new Map<string, { n: number; files: Set<string> }>(); private twins = new Map<string, Twin>(); private grunge: N; private grain: N; private waiting: Promise<unknown>[] = [];
  bytes = 0; /** id of the mission being built: picks the language of labels */ mission = '';
  constructor(private lib: TextureLibrary, private sh: Shared, private base: Twins) { this.grunge = tex(FLAT.map); this.grain = tex(FLAT.normal); }
  async open() {
    let noise: Record<string, string> = {}; try { const q = await fetch(url('hd/props/index.json')); if (!q.ok || !(q.headers.get('content-type') ?? '').includes('json')) return; const j = await q.json(); this.props = j.props ?? {}; this.mats = j.materials ?? {}; repaint(this.props, this.mats); noise = j.materials?.$noise ?? {}; } catch { return; }
    if (noise.grunge) this.wait(noise.grunge, false, (t) => { this.grunge.value = t; }); if (noise.grain) this.wait(noise.grain, false, (t) => { this.grain.value = t; });
  }
  private wait(f: string, srgb: boolean, put: (t: THREE.Texture) => void, unit?: Unit, of?: string[]) { this.waiting.push(this.lib.shared('hd/props/' + f, srgb, unit, of).then(put, (e) => console.warn('realistic prop picture missing', f, e))); }
  /** files that would not load; what needs them is drawn as in classic */ private failed = new Set<string>();
  has(name: string) { return name in this.props; }
  /** The pieces that stand for a prop, or null: then the classic one is drawn, because there is no realistic one or because it does not fill the classic outline. */
  place(name: string, o: Record<string, unknown> | undefined): Piece<Variant>[] | null {
    if (name === 'fireplace_marble' && this.mission.startsWith('m5') && o?.on === undefined) o = { ...o, on: true }; // the castle's one burns: a fire lamp stands in it
    const c = choose(name, o ?? {}, (n) => this.props[n]?.variants); if (!c) return null;
    if (c.off.length) { const { seed, ...r } = o ?? {}, k = `${name} ${JSON.stringify(r)}`; if (!this.told.has(k)) { this.told.add(k); console.info(`drawn as in classic, the realistic one does not fit: ${k}: ${c.off.join(', ')}`); } return null; }
    for (const p of c.pieces) if (p.name === 'number_plate') { // no two cars of a mission with the same plate
      const k = p.o.look as number, own = k >> 1; if (!(k & 1)) { const n = this.plates.get(own) ?? 0; this.plates.set(own, n + 1); if (n) this.plates.set(-1, (this.plates.get(-1) ?? 0) + 1); this.slot = n ? 11 + ((this.plates.get(-1)! - 1) % 5) : own; } p.variant = this.props.number_plate.variants[this.slot * 2 + (k & 1)] ?? p.variant;
    }
    for (const p of c.pieces) this.note(p.name, p.variant); return c.pieces;
  }
  private plates = new Map<number, number>(); private slot = 0; private told = new Set<string>(); private note(name: string, v: Variant) { let a = this.asked.get(name); if (!a) this.asked.set(name, (a = { n: 0, files: new Set() })); a.n++; a.files.add(v.file); return v; }
  /** One half (side 1 or -1) of the built frame of a doorway, or null if there is none for exactly this finish and these sizes: then the boxes of the classic one stay. */
  frame(mat: string, leaf: string, w: number, h: number, t: number, side: number): { name: string; variant: Variant } | null {
    const name = mat === 'castle_beam' ? 'frame_oak' : /^painted_metal|^hull/.test(mat) || /steel|metal/.test(leaf) ? 'frame_steel' : 'frame_timber', o = { mat, w, h, t: +t.toFixed(3), side };
    return this.props[name]?.variants.some((v) => Object.entries(o).every(([k, x]) => v.opts[k] === x)) ? { name, variant: this.note(name, best(this.props[name].variants, o)) } : null;
  }
  /** Fetch the shapes a level needs: the versions picked since the last call. A name that comes more often than it was picked also stands somewhere as a loose thing whose version is not known yet, so all its versions are loaded. False if one of them is missing: those names are forgotten, and the level has to be put together again without them. */
  async fetch(names: Iterable<string>): Promise<boolean> {
    const count = new Map<string, number>(), want = new Map<string, number>(); for (const n of names) if (this.has(n)) count.set(n, (count.get(n) ?? 0) + 1);
    for (const [n, k] of count) { const a = this.asked.get(n), all = !a || k > a.n; for (const v of this.props[n].variants) if (all || a.files.has(v.file)) want.set(v.file, v.bytes); } this.asked.clear();
    await Promise.all([...want].map(([f, bytes]) => { let q = this.files.get(f); if (!q) this.files.set(f, (q = this.file(f, bytes).catch((e) => { console.warn('realistic prop missing, drawn as in classic', f, e); this.failed.add(f); }))); return q; }));
    let whole = true; for (const f of want.keys()) if (this.failed.has(f)) for (const [n, p] of Object.entries(this.props)) if (p.variants.some((v) => v.file === f)) { delete this.props[n]; whole = false; } return whole;
  }
  /** The files are gzipped by the packer, whatever the server does; a server that unpacks them on the way is fine too. */
  private async unpack(file: string): Promise<ArrayBuffer> {
    const r = await fetch(url('hd/props/' + file)); if (!r.ok) throw new Error(`${r.status} ${file}`); const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2);
    return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b;
  }
  private async file(file: string, bytes: number) {
    const out = this.ready, shared = new Map<unknown, THREE.BufferGeometry>(), g = await this.gltf.parseAsync(await this.unpack(file), ''); this.bytes += bytes; g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => {
      const m = o as unknown as THREE.Mesh; if (!m.isMesh) return; let id = o.name; for (let q: typeof o | null = o; q; q = q.parent) { const w = (g.parser.associations.get(q as never) as { nodes?: number } | undefined)?.nodes; if (w !== undefined) { id = g.parser.json.nodes[w].name; break; } } // the loader strips dots from names
      const s = m.geometry, tw = s.attributes._twin as THREE.BufferAttribute | undefined, n0 = s.attributes.position.count, n = n0 + (tw?.count ?? 0) /* backs of thin parts: corners stored once and repeated here with the normal turned round, see _TWIN in tools/hd-props/pack.mjs */, src = (i: number) => (i < n0 ? i : tw!.getX(i - n0)), q = new THREE.BufferGeometry(), had = shared.get(s.attributes.position), ix = s.index!; q.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(ix.array) : new Uint32Array(ix.array), 1));
      if (had) for (const [k, x] of Object.entries(had.attributes)) q.setAttribute(k, x); // the coarser sizes use the vertices of the finest
      else { const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { const j = src(i); v.fromBufferAttribute(s.attributes.position, j).applyMatrix4(m.matrixWorld).toArray(pos, i * 3); v.fromBufferAttribute(s.attributes.normal, j).normalize().multiplyScalar(i < n0 ? 1 : -1).toArray(nor, i * 3); uv[i * 2] = s.attributes.uv.getX(j); uv[i * 2 + 1] = s.attributes.uv.getY(j); }
      const four = (a: THREE.BufferAttribute | undefined, d: number) => { const x = new Uint8Array(n * 4).fill(d); if (a) for (let i = 0; i < n; i++) { const j = src(i); x[i * 4] = a.getX(j) * 255 + 0.5; x[i * 4 + 1] = a.getY(j) * 255 + 0.5; x[i * 4 + 2] = a.getZ(j) * 255 + 0.5; x[i * 4 + 3] = a.getW(j) * 255 + 0.5; } return new THREE.BufferAttribute(x, 4, true); };
      q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const mask = four(s.attributes.color as THREE.BufferAttribute, 255); for (let i = n0; i < n; i++) { const y = tw!.getY(i - n0); mask.array[i * 4] = y & 255; mask.array[i * 4 + 2] = y >> 8; } q.setAttribute('mask', mask); q.setAttribute('ptint', four(s.attributes.color_1 as THREE.BufferAttribute, 128)); shared.set(s.attributes.position, q); }
      if (/^(glass|car_glass)$/.test((m.material as THREE.Material).name)) q.setAttribute('tint', new THREE.BufferAttribute(glassOf(q.attributes.ptint as THREE.BufferAttribute | undefined, (m.material as THREE.Material).name === 'glass'), 1)); /* panes are drawn with the map's glass, which asks for it */ q.computeBoundingSphere(); q.computeBoundingBox(); const p = { mat: (m.material as THREE.Material).name, geo: q }, l = out.get(id); if (l) l.push(p); else out.set(id, [p]); s.dispose();
    });
  }
  private lods(p: { name: string; variant: Variant }) { const out: Prim[][] = []; for (let i = 0; i < 3; i++) { const q = this.ready.get(`${p.variant.node}.lod${i}`); if (q) out.push(/^(fir_wood|pine_tree)$/.test(p.name) ? q.filter((x) => x.mat !== 'snow') /* flat plates on the boughs, like cardboard; the picture of the bough carries snow itself */ : p.variant.paint || p.variant.shift || p.variant.swap || p.variant.dye ? this.own(p.variant, i, q) : q); } return out; }
  /** The same shape in another colour, or with other writing. Dust that lies on the paint is told by its roughness, which the builder sets with it: DUST and lacquer in tools/hd-props/sets/cars.py. */
  private own(v: Variant, i: number, from: Prim[]): Prim[] {
    const id = `${v.node}|${v.paint ?? ''}|${v.shift ?? ''}|${v.swap?.[1] ?? ''}|${v.dye ? JSON.stringify(v.dye) : ''}`, key = `${id}.lod${i}`; let out = this.ready.get(key); if (out) return out;
    const c = [1, 3, 5].map((k) => parseInt((v.paint ?? '#000000').slice(k, k + 2), 16)), dust = [77, 73, 66], first = i ? this.ready.get(`${id}.lod0`) : undefined;
    out = from.flatMap((p): Prim | Prim[] => {
      if (v.swap?.[0] === p.mat) return v.swap[1] === 'lamp_glass' ? shade(p) : v.swap[1].startsWith('painted_') ? chipped(p, v.swap[1]) : { mat: v.swap[1], geo: p.geo }; if (v.dye && /^(plain|decal)$/.test(p.mat)) return dyed(p, v.dye); const tint = p.mat === 'lacquer' && v.paint, move = p.mat === 'plates' && v.shift; if (!tint && !move) return p; const g = new THREE.BufferGeometry(), a = p.geo.attributes, had = first?.find((q) => q.mat === p.mat && q.geo.attributes.position === a.position); g.setIndex(p.geo.index); g.boundingSphere = p.geo.boundingSphere; g.boundingBox = p.geo.boundingBox; for (const [k, x] of Object.entries(had?.geo.attributes ?? a)) g.setAttribute(k, x); if (had) return { mat: p.mat, geo: g };
      if (tint) { const x = new Uint8Array(a.ptint.array as Uint8Array); for (let k = 0; k < x.length; k += 4) { const d = Math.min(1, Math.max(0, (x[k + 3] - 31) / 168)); for (let j = 0; j < 3; j++) x[k + j] = c[j] + (dust[j] - c[j]) * d; } g.setAttribute('ptint', new THREE.BufferAttribute(x, 4, true)); }
      if (move) { const x = new Float32Array(a.uv.array as Float32Array); for (let k = 0; k < x.length; k += 2) { x[k] += move[0]; x[k + 1] += move[1]; } g.setAttribute('uv', new THREE.BufferAttribute(x, 2)); } return { mat: p.mat, geo: g };
    }); this.ready.set(key, out); return out;
  }
  /** Triangles that block light, in world space. */
  /** What of a thing throws a shadow: a plainer version of it, without its glass. */
  private solid(p: Placed) { const l = this.lods(p), leafy = p.variant.mats?.some((m) => this.mats[m]?.class === 'leaf'); return (l[Math.min(leafy && p.name !== 'fir_wood' /* its last size is a flat picture */ ? 2 : 1, l.length - 1)] ?? []).filter((q) => !/^(glass|car_glass|glow|ember|decal|chain_link)$/.test(q.mat)); }
  /** Its triangles. */
  blocks(p: Placed) { let n = 0; for (const q of this.solid(p)) n += q.geo.index!.count / 3; return n; }
  block(p: Placed, pos: number[], idx: number[]) { const v = new THREE.Vector3(); for (const q of this.solid(p)) { const a = q.geo.attributes.position, ix = q.geo.index!, was = new Map<number, number>(); for (let i = 0; i < ix.count; i++) { const k = ix.getX(i); let j = was.get(k); if (j === undefined) { was.set(k, (j = pos.length / 3)); v.fromBufferAttribute(a, k).applyMatrix4(p.m); pos.push(v.x, v.y, v.z); } idx.push(j); } } }
  /** Props of one kind standing near each other, drawn together. */
  /** the looking-glasses of a prop that is one, where they hang */
  panes(name: string, node: string, m: THREE.Matrix4): Pane[] { return /mirror|makeup|washstand/.test(name) ? (this.ready.get(`${node}.lod0`) ?? []).filter((q) => q.mat === 'mirror').flatMap((q) => paneOf(q.geo, m) ?? []) : []; }
  group(ps: Placed[]): PropGroup {
    const n = ps.length, a = ps[0], box = new THREE.Box3(), one = new THREE.Box3(), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3), parts: THREE.Box3[] = []; ps.forEach((p, i) => { one.min.fromArray(p.variant.lo); one.max.fromArray(p.variant.hi); box.union(one.applyMatrix4(p.m)); parts.push(one.clone()); lo.set(p.lo, i * 3); hi.set(p.hi, i * 3); });
    const s = box.getBoundingSphere(new THREE.Sphere()), size = Math.hypot(...a.variant.hi.map((x, i) => x - a.variant.lo[i])), La = new THREE.InstancedBufferAttribute(lo, 3), Ha = new THREE.InstancedBufferAttribute(hi, 3);
    const fire = a.variant.fires && a.on ? flames(ps.map((p) => ({ m: p.m, fires: p.variant.fires! })), this.sh, this.mission, a.name) : null, light = a.variant.fires && a.on ? shine(ps.map((p) => ({ m: p.m, fires: p.variant.fires! })), this.sh, this.mission, a.name) : null;
    const each = n > 1 ? new Float32Array(n * 4) : undefined, ball = new THREE.Sphere(); if (each) parts.forEach((b, i) => { b.getBoundingSphere(ball); each.set([ball.center.x, ball.center.y, ball.center.z, ball.radius], i * 4); });
    return { c: s.center.clone(), r: s.radius, size, box, parts, each, far: a.skip && a.variant.far ? [a.variant.far[1], a.variant.far[1]] : a.variant.far, lods: this.lods(a).slice(a.skip ?? 0).map((L) => [...L.map((q) => {
      const g = new THREE.BufferGeometry(); const pane = /^(glass|car_glass)$/.test(q.mat); /* With more than eight sets of numbers per corner, the places of the copies counted, three.js writes the shader anew for every single thing. Panes read neither dirt nor paint nor the room */ for (const [k, x] of Object.entries(q.geo.attributes)) if (!pane || !/^(mask|ptint)$/.test(k)) g.setAttribute(k, x); g.setIndex(q.geo.index); if (!pane) { g.setAttribute('roomLo', La); g.setAttribute('roomHi', Ha); } g.boundingSphere = q.geo.boundingSphere; g.boundingBox = q.geo.boundingBox;
      const t = this.twin(q.mat, a.on), m = new THREE.InstancedMesh(g, t.mat, n); ps.forEach((p, i) => m.setMatrixAt(i, p.m)); m.boundingSphere = s.clone(); m.matrixAutoUpdate = false; m.name = `${a.name} ${q.mat}`; m.userData.hdWay = t.way; return { mesh: m, way: t.way };
    }), ...(light ? [light] : []), ...(fire ? [fire] : [])]) };
  }
  /** All versions of a kind that are loaded. */
  versions(name: string) { return (this.props[name]?.variants ?? []).filter((v) => this.ready.has(`${v.node}.lod0`)); }
  /** The pieces of a thing drawn by the hundred, or null if it is drawn as in classic. */
  whole(name: string, o: Record<string, unknown> | undefined) { const ps = this.place(name, o); return !ps || ps.some((p) => !this.ready.has(`${p.variant.node}.lod0`)) ? null : ps; }
  /** Something the mission can move or switch: the same shapes, one instance, following the classic object. */
  loose(name: string, o: Record<string, unknown> | undefined): PropGroup | null {
    const ps = this.place(name, o); if (!ps || ps.some((p) => !this.ready.has(`${p.variant.node}.lod0`))) return null;
    const gs = ps.map((p) => this.group([{ name: p.name, variant: p.variant, on: (p.o.on ?? o?.on) !== false, m: p.m, lo: [-FAR, -FAR, -FAR], hi: [FAR, FAR, FAR], shadow: true }])); if (gs.length === 1) return gs[0];
    // a mission switches the lamps of a car by its option: true, or [lamp at -x, lamp at +x], a new array whenever it likes; the tail glows with either
    ps.forEach((p, i) => { if (p.name !== 'car_lamps' || !o) return; const part = p.o.part, get = () => { const l = o.lights as boolean | boolean[]; return Array.isArray(l) ? (part === 'left' ? l[0] : part === 'right' ? l[1] : l[0] || l[1]) : l !== false; }; for (const l of gs[i].lods) for (const q of l) Object.defineProperty(q.mesh, 'visible', { get, set: () => {} }); });
    const box = gs.reduce((b, g) => b.union(g.box), new THREE.Box3()), s = box.getBoundingSphere(new THREE.Sphere()), n = Math.max(...gs.map((g) => g.lods.length)); return { box, parts: gs.flatMap((g) => g.parts), c: s.center, r: s.radius, size: Math.max(...gs.map((g) => g.size)), far: gs.find((g) => g.far)?.far, lods: Array.from({ length: n }, (_, i) => gs.flatMap((g) => g.lods[Math.min(i, g.lods.length - 1)])) };
  }
  /** A loose thing whose model was not fetched with the level: fetch it now, and say so, for it belongs into later.json. `then` runs when it is there. */
  late(name: string, o: Record<string, unknown> | undefined, then: () => void) {
    const ps = this.place(name, o), want = (ps ?? []).filter((p) => !this.ready.has(`${p.variant.node}.lod0`)); if (!want.length || want.some((p) => this.failed.has(p.variant.file))) return;
    if (!this.told.has('late ' + name)) { this.told.add('late ' + name); console.warn(`realistic model fetched late, add it to src/core/hd/later.json: ${name}`); }
    void Promise.all(want.map((p) => { const f = p.variant.file; let q = this.files.get(f); if (!q) this.files.set(f, (q = this.file(f, p.variant.bytes).catch((e) => { console.warn('realistic prop missing, drawn as in classic', f, e); this.failed.add(f); }))); return q; })).then(() => { if (!want.some((p) => this.failed.has(p.variant.file))) then(); });
  }
  private twin(mat: string, on: boolean): Twin {
    const c = this.mats[mat] as Cls | undefined, lamp = c?.class === 'glow', radar = lamp && on && mat === 'radar', ember = lamp && on && mat === 'ember', map = lamp && !on ? undefined : c?.by?.[this.mission] ?? c?.map, id = mat + (lamp ? (on ? '|on' : '|off') : '') + (c?.by ? '|' + map : '') + (c || this.lib.real(mat) === mat ? '' : '|' + this.lib.real(mat)) + (curve.on ? '|bent' : ''); let t = this.twins.get(id); if (t) { t.used = Math.max(t.used, this.lib.stream.turn); for (const q of t.sets) this.lib.again(q); (t.mat.userData.unit as Unit | undefined)?.wanted(this.lib.stream.turn); return t; }
    if (mat === 'glass' || c?.class === 'glass' && c.map) { // panes with a picture of their own (tint, dust, wiper arcs) are glass under another name; its alpha says how much the film covers
      const own = mat !== 'glass' && c?.map, tex = own ? 'glass_' + mat : 'glass'; if (own) (this.lib.table as Record<string, unknown>)[tex] ??= { map: '../props/' + c!.map };
      t = this.base.get({ tex, blend: true, opacity: own ? 1 : 0.22, double: true, key: tex + '#blend', cut: false }, false); if (own) for (const q of t.sets) this.waiting.push(q.ready); this.twins.set(id, t); return t; }
    const cls = c?.class ?? 'tex', scan = cls === 'scan' || cls === 'leaf', set = c ? null : this.lib.get(mat, true), unit = !c ? set!.unit : cls !== 'leaf' ? this.lib.stream.unit('props ' + id, 1, 6) : undefined, look = c ? null : guessLook(mat), metalSet = !c && matInfo(mat).surface === 'metal', m = radar || ember ? new THREE.NodeMaterial() /* the beam turns and the embers breathe, so their numbers change all the time */ : recordable(new THREE.NodeMaterial()); m.name = 'prop ' + id; /* never asks where a corner was last frame: rigid, so the matrix of then is enough (`old`) */ m.userData.noPast = true; m.lights = m.fog = m.toneMapped = false;
    const mA = tex(FLAT.white), mN = tex(FLAT.normal), mO = tex(FLAT.orm), s = smp(set || map ? mA : this.grunge) /* the stand-in picture does not repeat, and dirt and wear would be one flat value */, Ls = smp(this.sh.lit), u = (...x: number[]) => T.uniform(new THREE.Vector4(...x)), F = tex(this.sh.F), uv = T.uv(), still = curve.on ? T.step(T.float(-1e5), T.attribute('roomLo', 'vec3').x) : undefined, W = straight(F, T.positionWorld, still?.toVarying()), Ng = T.normalWorldGeometry ?? T.normalWorld, front = T.select(T.frontFacing, T.float(1), T.float(0)), mask = T.attribute('mask', 'vec4').toVarying(), ptint = T.attribute('ptint', 'vec4'), tint = (c?.tint ? ptint.mul(T.vec4(c.tint[0], c.tint[1], c.tint[2], 1)) : ptint).toVarying();
    const wear = c?.wear ?? (metalSet ? { color: [0.32, 0.31, 0.3], metal: 1, rough: 0.4 } : { mix: 0.32, color: [0.55, 0.5, 0.43], metal: 0, rough: 0.55 });
    const A = u(c?.metal ?? 0, c?.amt ?? (scan ? 0 : 0.16), c?.k ?? 0.08, scan ? 0 : c?.grain ?? 0.08), B = u(wear.color[0], wear.color[1], wear.color[2], wear.mix ?? 1), Cc = u(wear.metal, wear.rough, 0, 0), D = u(set ? set.size : 1, c?.sheen ?? look?.sheen ?? 0, /^(desk_wood|parquet|bone_china|enamel_white)/.test(mat) ? 0.35 : /^painting_|^m7_leatherette$/.test(mat) ? look?.coat ?? 0 : 0, cls === 'leaf' ? KIND.leaf : look?.kind ?? KIND.plain), E = u(radar ? 102.2 : ember ? 245 : cls === 'glow' && on ? 6 : /^crt_/.test(mat) ? 2 /* a lit tube; one that is off is made of another material */ : 0, scan ? 2 : c?.even ? 0 /* one value all over: smooth paint */ : 1 / 0.45, scan ? 0 : 1, 1), sets = set ? [set] : [];
    bent(m, F, undefined, still); if (radar) B.onObjectUpdate((_: unknown, self: N) => { self.value.x = -((G.uTime.value * 0.72) % (Math.PI * 2)); });
    if (ember) { const id5 = this.mission; B.onObjectUpdate((_: unknown, self: N) => { self.value.x = G.uTime.value; self.value.y = burning(id5); }); }
    if (set) { const put = () => { mA.value = set.map; if (set.normal) { mN.value = set.normal; Cc.value.z = set.normalXY ? 2 : 1; } if (set.orm) { mO.value = set.orm; Cc.value.w = 1; } E.value.w = set.hd ? bumpOf(set) : look!.bump; }; put(); this.waiting.push(set.ready.then(put)); }
    const files: string[] = [], used = this.lib.stream.turn; if (map) this.wait(map, !radar, (x) => { mA.value = x; }, unit, files); if (c?.normal) this.wait(c.normal, false, (x) => { mN.value = x; Cc.value.z = c.normalXY ? 2 : 1; }, unit, files); if (c?.orm) this.wait(c.orm, false, (x) => { mO.value = x; Cc.value.w = 1; }, unit, files);
    const out = ['gN', 'gM', 'gL', 'gV'].map((k) => T.expression(k, 'vec4'));
    if (cls === 'decal') {
      m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; m.fragmentNode = T.outputStruct(labelFn({ F, sl: T.uniform(unit?.slot ?? 0), mA, mG: this.grunge, s, uv, Ng, front, tint }), ...out); t = { mat: m, way: 'decal', name: id, sets, used, files };
    } else {
      const old = T.uniform(new THREE.Matrix4()).onObjectUpdate(({ object }: { object: THREE.Object3D }, self: N) => { self.value.copy((object.userData.was as THREE.Matrix4) ?? object.matrixWorld); });
      const clip = T.wgslFn('fn clipAt(F: texture_2d<f32>, p: vec3f, i: i32) -> vec4f { return frm(F, i) * vec4f(p, 1.); }', [common]), cur = clip({ F, p: T.positionWorld, i: T.int(0) }).toVarying(), prv = clip({ F, p: lastBend(F, old.mul(T.vec4(T.positionLocal, 1)).xyz, true, still), i: T.int(4) }).toVarying();
      const lit = T.min(T.max(W.add(Ng.mul(0.12)), T.attribute('roomLo', 'vec3').toVarying()), T.attribute('roomHi', 'vec3').toVarying());
      if (cls === 'leaf') m.side = THREE.DoubleSide; m.fragmentNode = T.outputStruct((cls === 'leaf' ? leafFn : propFn)({ F, mA, mN, mO, mG: this.grunge, mD: this.grain, s, C: this.sh.lit, D: this.sh.dir, Ls, R: this.sh.roof, [cls === 'leaf' ? 'uv0' : 'uv']: uv, P: W, Ng, lit, mask, tint, front, a: A, b: B, c: Cc, d: D, e: E, cur, prv, sl: T.uniform(unit?.slot ?? 0) }), ...out); m.userData.unit = unit; m.blending = THREE.NoBlending; t = { mat: m, way: 'solid', name: id, sets, used, files };
    }
    this.twins.set(id, t); return t;
  }
  /** As Twins.sweep. */
  sweep(drawn: Set<THREE.Material>) { return left(this.twins, this.lib.stream.turn, drawn); }
  async settle() { while (this.waiting.length) await Promise.all(this.waiting.splice(0)); }
}
