/** The pistol, gloves and sleeves in the player's hands: fine meshes that follow the classic ones (src/weapon/hdWeapon.ts), written into the same G-buffer as everything else. */
import * as THREE from 'three/webgpu';
import { HdHeld } from '../../weapon/hdGuns';
import { HdWeapon, type HdMaps, type SheetName } from '../../weapon/hdWeapon';
import { HandMesh, type Dress } from '../../weapon/hands';
import type { ViewModel } from '../../weapon/viewmodel';
import { url } from '../assets';
import { common } from './wgsl';
import { smp, T, tex } from './gpu';
import { lastPlace, surface, type Shared } from './materials';
import { KIND, type TextureLibrary } from './textures';

const pieceFn = T.wgslFn(/* wgsl */`fn piece(F: texture_2d<f32>, mA: texture_2d<f32>, mN: texture_2d<f32>, mO: texture_2d<f32>, s: sampler, C: texture_2d<f32>, D: texture_2d<f32>, Ls: sampler, uv: vec2f, P: vec3f, Ng: vec3f, front: f32, touched: f32, b: vec4f, dye: vec4f, wear: vec4f, G: vec3f, ga: vec4f, gk: vec4f, gd: vec4f, cur: vec4f, prv: vec4f) -> vec4f {
  // b: normal map (1 xyz, 2 two channels), sheen, kind, how much darker than painted; dye: other clothes, colour and how much of it; wear: how much of the painted light and dark stays, of the relief, roughness of it, how far a white shirt cuff shows; G: place in the resting hand
  let bias = fr(F, MISC).x; let dx = dpdx(uv) * bias; let dy = dpdy(uv) * bias; var A = textureSampleGrad(mA, s, uv, dx, dy).rgb; var o = textureSampleGrad(mO, s, uv, dx, dy).rgb;
  let n0 = normalize(Ng) * select(-1., 1., front > .5); let fm = frame(n0, P, uv); var cut = b.w; var m = bumps(textureSampleGrad(mN, s, uv, dx, dy), b.x);
  if (dye.a > 0.) { let l = clamp(dot(A, vec3f(.3, .5, .2)) / select(.0395, .0162, b.w > 0.), .25, 2.2); let shirt = step(G.z, wear.w); A = mix(mix(A, dye.rgb * mix(1., l, wear.x), dye.a), vec3f(.68, .67, .64) * mix(1., l, .12), shirt); o.g = mix(o.g, mix(wear.z, .8, shirt), .75); o.b = 0.; cut = 0.; m = vec3f(m.xy * mix(wear.y, .4, shirt), m.z); }
  let n = normalize(fm * vec3f(m.xy, max(m.z, .1)));
  let nx = dpdx(n); let ny = dpdy(n); let rough = clamp(sqrt(o.g * o.g + min((dot(nx, nx) + dot(ny, ny)) * .35, .12)), .045, 1.);
  gN = vec4f(n, 0.); gM = vec4f(rough, o.b, b.z / 8., b.y); let least = pow(max(ga.rgb * (.72 + .28 * n.y) + gk.rgb * pow(dot(n, gd.xyz) * .5 + .5, 1.8), vec3f(0.)), vec3f(2.2)); gL = vec4f(max(volIrr(volume(F, C, D, Ls, P + n0 * .02), n), mix(vec3f(lum(least)), least, .35) * .5), 1.); /* never less than half of what the game reckons his hands get, or they are lost in rooms where classic shows them */ let painted = 1. - cut * smoothstep(.006, .09, lum(gL.rgb));
  gV = vec4f(cur.xy / cur.w - prv.xy / prv.w, 0., 0.); return vec4f(sqrt(clamp(A * painted, vec3f(0.), vec3f(.92))), o.r * touched);
}`, [common, surface]);

/** The clothes of `Dress` (src/weapon/hands.ts): linear colour and how much of it, then light and dark kept, relief kept, roughness, and up to where along the arm (metres) a white shirt cuff shows. */
type Cloth = [number[], number[]]; const SKIN: Cloth = [[0.36, 0.2, 0.135, 1], [0.35, 0.25, 0.52, -9]];
const CLOTHES: Record<Dress, { g: Cloth; s: Cloth } | null> = {
  kit: null, overall: { g: SKIN, s: [[0.022, 0.042, 0.105, 1], [0.85, 1, 0.86, -9]] }, tails: { g: SKIN, s: [[0.0075, 0.0075, 0.0088, 1], [0.8, 0.75, 0.82, 0.043]] },
  waiter: { g: [[0.6, 0.59, 0.55, 1], [0.35, 0.5, 0.85, -9]], s: [[0.55, 0.535, 0.49, 1], [0.4, 0.7, 0.8, 0.036]] }, cloak: { g: [[0.0085, 0.008, 0.008, 1], [0.8, 1, 0.5, -9]], s: [[0.0065, 0.0065, 0.0078, 1], [0.9, 1, 0.92, -9]] },
};
const worn = { g: [T.uniform(new THREE.Vector4(0, 0, 0, 0)), T.uniform(new THREE.Vector4(0, 0, 0, 0))], s: [T.uniform(new THREE.Vector4(0, 0, 0, 0)), T.uniform(new THREE.Vector4(0, 0, 0, 0))] }; let wearing: Dress = 'kit';
function wear(d: Dress) { if (d === wearing) return; wearing = d; const c = CLOTHES[d]; for (const k of ['g', 's'] as const) if (c) worn[k].forEach((u, i) => u.value.fromArray(c[k][i])); else worn[k][0].value.w = 0; }
const PLAIN = [T.uniform(new THREE.Vector4(0, 0, 0, 0)), T.uniform(new THREE.Vector4(0, 0, 0, 0))];

/** The light the game reckons his hands stand in. */
const HIS = { amb: T.uniform(new THREE.Vector4()), key: T.uniform(new THREE.Vector4()), dir: T.uniform(new THREE.Vector4(0, 1, 0, 0)) };

function material(sh: Shared, sheet: SheetName, maps: HdMaps, skinned: boolean): THREE.NodeMaterial {
  const m = new THREE.NodeMaterial(); m.name = 'gun ' + sheet; m.lights = m.fog = m.toneMapped = false; m.blending = THREE.NoBlending;
  const F = tex(sh.F), mA = tex(maps.map), clip = T.wgslFn('fn clipGun(F: texture_2d<f32>, p: vec3f, i: i32) -> vec4f { return frm(F, i) * vec4f(p, 1.); }', [common]), W = T.positionWorld;
  const out = ['gN', 'gM', 'gL', 'gV'].map((k) => T.expression(k, 'vec4')), b = T.uniform(new THREE.Vector4((maps as { normalXY?: boolean }).normalXY ? 2 : 1, sheet === 's' ? 0.09 : sheet === 'g' ? 0.02 : 0, sheet === 's' ? KIND.cloth : KIND.plain, sheet === 'g' ? 0.5 : 0)); // gloves: a choice of look. The hands are often a metre under a lamp and get several times the floor's light; as painted they turn pale there and pass for skin. In a dark room they would be lost against it, so there they keep their painted tone
  m.fragmentNode = T.outputStruct(pieceFn({ F, mA, mN: tex(maps.normal), mO: tex(maps.orm), s: smp(mA), C: sh.lit, D: sh.dir, Ls: smp(sh.lit), uv: T.uv(), P: W, Ng: T.normalWorldGeometry ?? T.normalWorld, front: T.select(T.frontFacing, T.float(1), T.float(0)), touched: skinned ? T.attribute('contact', 'float').toVarying() : T.float(1), b, dye: (sheet === 'g' || sheet === 's' ? worn[sheet] : PLAIN)[0], wear: (sheet === 'g' || sheet === 's' ? worn[sheet] : PLAIN)[1], G: T.varying(T.positionGeometry),
    ga: HIS.amb, gk: HIS.key, gd: HIS.dir, cur: clip({ F, p: W, i: T.int(16) }).toVarying(), prv: clip({ F, p: lastPlace().mul(T.vec4(T.positionPrevious, 1)).xyz, i: T.int(20) }).toVarying() }), ...out); return m;
}

export class HdGun {
  private w: HdWeapon | null = null; private held = new HdHeld((f, c) => this.lib.load(f, c), (maps) => material(this.sh, 'a', maps, false) as never);
  constructor(private lib: TextureLibrary, private sh: Shared) {}
  async load() {
    if (this.w) return; try { this.w = await HdWeapon.load(this.lib.ktx, url('hd/weapon/'), (sheet, maps, skinned) => { for (const t of [maps.map, maps.normal, maps.orm]) this.lib.weigh(t); return material(this.sh, sheet, maps, skinned) as never; }); } catch (e) { console.warn('realistic pistol missing, using the classic one', e); return; } this.w.wanted = (g) => { void this.held.into(this.w!, g); };
  }
  /** The guns the guards of this mission carry, in the version for his own hands. */
  async fetch(names: Iterable<string>) { if (this.w) await Promise.all([...new Set(names)].map((n) => this.held.into(this.w!, n))); }
  /** Follow the classic gun and hands; returns what to draw. The classic scene itself is not changed, apart from marks that only this picture reads. */
  follow(view: THREE.Scene): THREE.Object3D[] { const vm = view.userData.vm as ViewModel | undefined; if (!this.w || !vm) return []; const his = vm.smokeMat.uniforms; { const a = his.uAmb.value as THREE.Color, k = his.uKeyCol.value as THREE.Color, d = his.uKeyDir.value as THREE.Vector3; HIS.amb.value.set(a.r, a.g, a.b, 1); HIS.key.value.set(k.r, k.g, k.b, 1); HIS.dir.value.set(d.x, d.y, d.z, 0); } this.w.sync(view as never, vm.right, vm.left); wear(vm.clothes); HandMesh.asleep = true; return this.w.group.children.filter((o) => o.visible) as unknown as THREE.Object3D[]; }
}
