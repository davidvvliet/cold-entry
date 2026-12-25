/** The pistol, gloves and sleeves in the player's hands: fine meshes that follow the classic ones (src/weapon/hdWeapon.ts), written into the same G-buffer as everything else. */
import * as THREE from 'three/webgpu';
import { HdHeld } from '../../weapon/hdGuns';
import { HdWeapon, type HdMaps, type SheetName } from '../../weapon/hdWeapon';
import { HandMesh } from '../../weapon/hands';
import type { ViewModel } from '../../weapon/viewmodel';
import { url } from '../assets';
import { common } from './wgsl';
import { smp, T, tex } from './gpu';
import { lastPlace, surface, type Shared } from './materials';
import { KIND, type TextureLibrary } from './textures';

const pieceFn = T.wgslFn(/* wgsl */`fn piece(F: texture_2d<f32>, mA: texture_2d<f32>, mN: texture_2d<f32>, mO: texture_2d<f32>, s: sampler, C: texture_2d<f32>, D: texture_2d<f32>, Ls: sampler, uv: vec2f, P: vec3f, Ng: vec3f, front: f32, touched: f32, b: vec4f, cur: vec4f, prv: vec4f) -> vec4f {
  // b: normal map (1 xyz, 2 two channels), sheen, kind, how much darker than painted
  let bias = fr(F, MISC).x; let dx = dpdx(uv) * bias; let dy = dpdy(uv) * bias; let A = textureSampleGrad(mA, s, uv, dx, dy).rgb; let o = textureSampleGrad(mO, s, uv, dx, dy).rgb;
  let n0 = normalize(Ng) * select(-1., 1., front > .5); let fm = frame(n0, P, uv); let m = bumps(textureSampleGrad(mN, s, uv, dx, dy), b.x); let n = normalize(fm * vec3f(m.xy, max(m.z, .1)));
  let nx = dpdx(n); let ny = dpdy(n); let rough = clamp(sqrt(o.g * o.g + min((dot(nx, nx) + dot(ny, ny)) * .35, .12)), .045, 1.);
  gN = vec4f(n, 0.); gM = vec4f(rough, o.b, b.z / 8., b.y); gL = vec4f(volIrr(volume(F, C, D, Ls, P + n0 * .02), n), 1.);
  gV = vec4f(cur.xy / cur.w - prv.xy / prv.w, 0., 0.); return vec4f(sqrt(clamp(A * (1. - b.w), vec3f(0.), vec3f(.92))), o.r * touched);
}`, [common, surface]);

function material(sh: Shared, sheet: SheetName, maps: HdMaps, skinned: boolean): THREE.NodeMaterial {
  const m = new THREE.NodeMaterial(); m.name = 'gun ' + sheet; m.lights = m.fog = m.toneMapped = false; m.blending = THREE.NoBlending;
  const F = tex(sh.F), mA = tex(maps.map), clip = T.wgslFn('fn clipGun(F: texture_2d<f32>, p: vec3f, i: i32) -> vec4f { return frm(F, i) * vec4f(p, 1.); }', [common]), W = T.positionWorld;
  const out = ['gN', 'gM', 'gL', 'gV'].map((k) => T.expression(k, 'vec4')), b = T.uniform(new THREE.Vector4((maps as { normalXY?: boolean }).normalXY ? 2 : 1, sheet === 's' ? 0.09 : sheet === 'g' ? 0.02 : 0, sheet === 's' ? KIND.cloth : KIND.plain, sheet === 'g' ? 0.5 : 0)); // gloves: a choice of look. The hands are often a metre under a lamp and get several times the floor's light; as painted they turn pale there and pass for skin
  m.fragmentNode = T.outputStruct(pieceFn({ F, mA, mN: tex(maps.normal), mO: tex(maps.orm), s: smp(mA), C: sh.lit, D: sh.dir, Ls: smp(sh.lit), uv: T.uv(), P: W, Ng: T.normalWorldGeometry ?? T.normalWorld, front: T.select(T.frontFacing, T.float(1), T.float(0)), touched: skinned ? T.attribute('contact', 'float').toVarying() : T.float(1), b,
    cur: clip({ F, p: W, i: T.int(16) }).toVarying(), prv: clip({ F, p: lastPlace().mul(T.vec4(T.positionPrevious, 1)).xyz, i: T.int(20) }).toVarying() }), ...out); return m;
}

export class HdGun {
  private w: HdWeapon | null = null; private held = new HdHeld((f, c) => this.lib.load(f, c), (maps) => material(this.sh, 'a', maps, false) as never);
  constructor(private lib: TextureLibrary, private sh: Shared) {}
  async load() {
    if (this.w) return; try { this.w = await HdWeapon.load(this.lib.ktx, url('hd/weapon/'), (sheet, maps, skinned) => { for (const t of [maps.map, maps.normal, maps.orm]) this.lib.weigh(t); return material(this.sh, sheet, maps, skinned) as never; }); } catch (e) { console.warn('realistic pistol missing, using the classic one', e); return; } this.w.wanted = (g) => { void this.held.into(this.w!, g); };
  }
  /** The guns the guards of this mission carry, in the version for his own hands: fetched one after the other while he plays. */
  async fetch(names: Iterable<string>) { if (this.w) for (const n of new Set(names)) await this.held.into(this.w, n); }
  /** Follow the classic gun and hands; returns what to draw. The classic scene itself is not changed, apart from marks that only this picture reads. */
  follow(view: THREE.Scene): THREE.Object3D[] { const vm = view.userData.vm as ViewModel | undefined; if (!this.w || !vm) return []; this.w.sync(view as never, vm.right, vm.left); HandMesh.asleep = true; return this.w.group.children.filter((o) => o.visible) as unknown as THREE.Object3D[]; }
}
