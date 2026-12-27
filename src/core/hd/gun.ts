/** The pistol, gloves and sleeves in the player's hands: fine meshes that follow the classic ones (src/weapon/hdWeapon.ts), written into the same G-buffer as everything else. */
import * as THREE from 'three/webgpu';
import { HdHeld } from '../../weapon/hdGuns';
import { HdWeapon, type HdMaps, type SheetName } from '../../weapon/hdWeapon';
import { HandMesh, type Dress } from '../../weapon/hands';
import type { ViewModel } from '../../weapon/viewmodel';
import { url } from '../assets';
import { common } from './wgsl';
import { smp, T, tex } from './gpu';
import { slotOf } from './stream';
import { lastPlace, surface, type Shared } from './materials';
import { KIND, type TextureLibrary } from './textures';

const pieceFn = T.wgslFn(/* wgsl */`fn piece(F: texture_2d<f32>, mA: texture_2d<f32>, mN: texture_2d<f32>, mO: texture_2d<f32>, s: sampler, C: texture_2d<f32>, D: texture_2d<f32>, Ls: sampler, uv: vec2f, P: vec3f, Ng: vec3f, front: f32, touched: f32, b: vec4f, dye: vec4f, wear: vec4f, G: vec3f, ga: vec4f, gk: vec4f, gd: vec4f, cur: vec4f, prv: vec4f, sl: f32) -> vec4f {
  // b: normal map (1 xyz, 2 two channels), sheen, kind, how much darker than painted; dye: other clothes, colour and how much of it; wear: how much of the painted light and dark stays, of the relief, roughness of it, how far a white shirt cuff shows; G: place in the resting hand
  let bias = fr(F, MISC).x; let dx = dpdx(uv) * bias; let dy = dpdy(uv) * bias; let p = fineOf(F, sl); var A = finer(mA, s, uv, dx, dy, p).rgb; var o = finer(mO, s, uv, dx, dy, p).rgb;
  let n0 = normalize(Ng) * select(-1., 1., front > .5); let fm = frame(n0, P, uv); var cut = b.w; var m = bumps(finer(mN, s, uv, dx, dy, p), b.x);
  if (dye.a > 0.) { let l = clamp(dot(A, vec3f(.3, .5, .2)) / select(.0395, .0162, b.w > 0.), .25, 2.2); let shirt = step(G.z, wear.w); A = mix(mix(A, dye.rgb * mix(1., l, wear.x), dye.a), vec3f(.68, .67, .64) * mix(1., l, .12), shirt); o.g = mix(o.g, mix(wear.z, .8, shirt), .75); o.b = 0.; cut = 0.; m = vec3f(m.xy * mix(wear.y, .4, shirt), m.z); }
  let n = normalize(fm * vec3f(m.xy, max(m.z, .1)));
  let nx = dpdx(n); let ny = dpdy(n); let rough = clamp(sqrt(o.g * o.g + min((dot(nx, nx) + dot(ny, ny)) * .35, .12)), .045, 1.);
  gN = vec4f(n, 0.); gM = vec4f(rough, o.b, b.z / 8., b.y); let least = pow(max(ga.rgb * (.72 + .28 * n.y) + gk.rgb * pow(dot(n, gd.xyz) * .5 + .5, 1.8), vec3f(0.)), vec3f(2.2)); gL = vec4f(max(volIrr(volume(F, C, D, Ls, P + n0 * .02), n), mix(vec3f(lum(least)), least, .35) * .5), 1.); /* never less than half of what the game reckons his hands get, or they are lost in rooms where classic shows them */ var painted = 1. - abs(cut) * select(smoothstep(.006, .09, lum(gL.rgb)), smoothstep(.05, .4, lum(gL.rgb)), cut < 0.); /* below nought: bright metal, only close under a strong lamp; and where it is turned to the eye it mirrors him who looks, not the lamps behind him */ if (cut < 0.) { let eye = fr(F, CAM).xyz - P; let sighted = (1. - smoothstep(.026, .045, abs(dot(eye, fr(F, RIGHT).xyz)))) * o.b; /* only what lies in the line of sight: from the hip nothing changes */ let own = smoothstep(.5, .9, dot(n0, normalize(eye))) * sighted; painted *= 1. - .45 * own; gM.x = mix(gM.x, max(gM.x, .5), own); /* its flat top along the line of sight would mirror the lamps at the far end as one white sheet */ let along = (1. - smoothstep(.16, .34, dot(n0, normalize(eye)))) * smoothstep(.6, .85, n0.y) * sighted; gM.x = mix(gM.x, max(gM.x, .7), along); o.r *= 1. - .6 * along; painted *= 1. - .4 * along * smoothstep(.1, .5, lum(gL.rgb)); if (A.r > .6 && A.r - A.b > .35 && o.b < .5) { gL = vec4f(max(gL.rgb, vec3f(.45)), 1.); painted = 1.; } /* the bead of the front sight has a little light of its own */ }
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
  const F = tex(sh.F), mA = tex(maps.map), mN = tex(maps.normal), mO = tex(maps.orm), clip = T.wgslFn('fn clipGun(F: texture_2d<f32>, p: vec3f, i: i32) -> vec4f { return frm(F, i) * vec4f(p, 1.); }', [common]), W = T.positionWorld;
  const sl = T.uniform(slotOf(maps.map)), out = ['gN', 'gM', 'gL', 'gV'].map((k) => T.expression(k, 'vec4')), b = T.uniform(new THREE.Vector4((maps as { normalXY?: boolean }).normalXY ? 2 : 1, sheet === 's' ? 0.09 : sheet === 'g' ? 0.02 : 0, sheet === 's' ? KIND.cloth : KIND.plain, sheet === 'g' ? 0.5 : 0)); // gloves: a choice of look. The hands are often a metre under a lamp and get several times the floor's light; as painted they turn pale there and pass for skin. In a dark room they would be lost against it, so there they keep their painted tone
  m.fragmentNode = T.outputStruct(pieceFn({ F, mA, mN, mO, s: smp(mA), C: sh.lit, D: sh.dir, Ls: smp(sh.lit), uv: T.uv(), P: W, Ng: T.normalWorldGeometry ?? T.normalWorld, front: T.select(T.frontFacing, T.float(1), T.float(0)), touched: skinned ? T.attribute('contact', 'float').toVarying() : T.float(1), b, dye: (sheet === 'g' || sheet === 's' ? worn[sheet] : PLAIN)[0], wear: (sheet === 'g' || sheet === 's' ? worn[sheet] : PLAIN)[1], G: T.varying(T.positionGeometry),
    ga: HIS.amb, gk: HIS.key, gd: HIS.dir, cur: clip({ F, p: W, i: T.int(16) }).toVarying(), prv: clip({ F, p: lastPlace().mul(T.vec4(T.positionPrevious, 1)).xyz, i: T.int(20) }).toVarying(), sl }), ...out); m.userData.maps = [mA, mN, mO, sl]; m.userData.b = b; return m;
}
/** Three corners in one point, with the same attributes as the parts of a captured gun (tools/hd-guns/held.py): whatever is drawn with it once needs nothing new later. */
function speck(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n).fill(k === 'normal' ? 1 : 0), n)); g.setIndex(new THREE.BufferAttribute(new Uint16Array([0, 1, 2]), 1)); return g; }

export class HdGun {
  private w: HdWeapon | null = null; private pistol: HdMaps | null = null; private vm: ViewModel | null = null;
  /** One material for every captured gun, made while loading with the pistol's pictures in it and drawn once on a speck; when the gun arrives only the pictures change, so nothing has to be compiled in play. */
  private slots = new Map<string, THREE.Mesh>(); private jobs: (THREE.Texture | THREE.Mesh)[] = [];
  /** While a mission is made ready everything is shown for a moment, guns he does not have too: nothing may be fetched for that. */ asleep = false;
  private held = new HdHeld((f, c) => this.lib.load(f, c, this.lib.stream.lasting(f, 0.5, 0.6)), (maps, gun) => { const m = this.fill(this.slot(gun), maps); (m.userData.b as { value: THREE.Vector4 }).value.w = gun === 'ferrant' ? -0.56 : 0; /* bright metal close under a lamp would burn out to white */ return m as never; }, (meshes, maps) => { this.jobs.push(...maps, ...meshes as unknown as THREE.Mesh[]); });
  constructor(private lib: TextureLibrary, private sh: Shared, private upload: (t: THREE.Texture) => void) {}
  private slot(gun: string): THREE.Mesh { let q = this.slots.get(gun); if (!q) { q = new THREE.Mesh(speck(), material(this.sh, 'a', { ...this.pistol!, normalXY: true } as HdMaps, false)); q.name = 'hd_slot_' + gun; q.matrixAutoUpdate = q.matrixWorldAutoUpdate = q.frustumCulled = false; this.slots.set(gun, q); } return q; }
  private fill(q: THREE.Mesh, maps: HdMaps) { const m = q.material as THREE.NodeMaterial, [a, n, o, sl] = m.userData.maps as { value: unknown }[]; sl.value = slotOf(maps.map); a.value = maps.map; n.value = maps.normal; o.value = maps.orm; return m; }
  async load() {
    if (this.w) return; try { this.w = await HdWeapon.load({ loadAsync: (u) => { const f = u.slice(url('').length), k = f.split('/').pop()![0] === 'k'; /* the knife is mostly in its sheath */ return this.lib.raw(f, this.lib.stream.lasting(f, k ? 0.2 : 0.4, k ? 30 : 0.6)); } }, url('hd/weapon/'), (sheet, maps, skinned) => { for (const t of [maps.map, maps.normal, maps.orm]) this.lib.weigh(t); if (sheet === 'a') this.pistol = maps; return material(this.sh, sheet, maps, skinned) as never; }); } catch (e) { console.warn('realistic pistol missing, using the classic one', e); return; } this.w.wanted = (g) => this.soon(g);
  }
  /** Before the mission starts: `names` are the guns its guards carry. Only those he already has with him are fetched, the shotgun on his back and a captured one after a saved game; the others take 3 to 4 MB each and most are never picked up. */
  async fetch(names: Iterable<string>, view: THREE.Scene) {
    if (!this.w || !this.pistol) return; const vm = view.userData.vm as ViewModel | undefined, his = new Set<string>(vm ? [...(vm.long ? [vm.long.name] : []), ...vm.kit] : []);
    if (vm !== this.vm) { this.vm = vm ?? null; this.jobs.length = 0; this.held.only(this.w, his); for (const [n, q] of this.slots) if (!his.has(n)) this.fill(q, this.pistol); }
    const all = await this.held.names(); for (const n of new Set([...names, ...his])) if (all.includes(n)) this.slot(n); await Promise.all([...his].map((n) => this.held.into(this.w!, n)));
  }
  /** Its owner is dead, or it lies about: he may pick it up in a moment. */
  soon(gun: string) { if (this.w && !this.asleep) void this.held.into(this.w, gun); }
  /** Follow the classic gun and hands; returns what to draw. The classic scene itself is not changed, apart from marks that only this picture reads. */
  follow(view: THREE.Scene): THREE.Object3D[] { const vm = view.userData.vm as ViewModel | undefined; if (!this.w || !vm) return []; const his = vm.smokeMat.uniforms; { const a = his.uAmb.value as THREE.Color, k = his.uKeyCol.value as THREE.Color, d = his.uKeyDir.value as THREE.Vector3; HIS.amb.value.set(a.r, a.g, a.b, 1); HIS.key.value.set(k.r, k.g, k.b, 1); HIS.dir.value.set(d.x, d.y, d.z, 0); } this.w.sync(view as never, vm.right, vm.left); wear(vm.clothes); HandMesh.asleep = true; const out = this.w.group.children.filter((o) => o.visible) as unknown as THREE.Object3D[];
    if (this.asleep) for (const q of this.slots.values()) { q.matrixWorld.makeScale(0, 0, 0); out.push(q); }
    // what has just arrived goes to the graphics card one piece in a frame, the pictures first, then every part once at no size
    else { const j = this.jobs.shift(); if (j && !('matrixWorld' in j)) this.upload(j); else if (j?.parent && !j.visible) { j.matrixWorld.makeScale(0, 0, 0); j.visible = true; out.push(j); } } return out; }
}
