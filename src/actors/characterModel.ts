/** One person: body, clothes, weapon, animation, death. See docs/DESIGN.md. Everything is procedural and driven by `CharacterState`. */
import * as THREE from 'three';
import { materialFromKey, psMaterial, type PsMaterial } from '../core/psmaterial';
import { B, BONES, NB, PARENT, Rig, Springs, basisQ, clamp, eq, limbFrom, mix, reach, sstep, twistOf, type Limb } from './charRig';
import { bodyFor, type Body } from './charGeo';
import { gear, gearAtlas, type GearName } from './charGear';
import { GUN, GUN_MAT, gunGeometry, type GunName, type GunSpec } from '../weapon/guns';
import { C, CAPTIVE, NC, PROP, SEATS, poseTargets } from './charPoses';
import { R, RN, Ragdoll } from './charRagdoll';
import { WOUNDS } from './charWounds';

export type Outfit = 'office_guard' | 'soldier' | 'winter' | 'castle' | 'officer' | 'suit' | 'suit_grey' | 'king' | 'waiter' | 'gunman' | 'engineer' | 'hostage_m' | 'hostage_f' | 'guest_m' | 'guest_f' | 'priest' | /** helmet, goggles, life vest */ 'naval';
export const OUTFITS: Outfit[] = ['office_guard', 'soldier', 'winter', 'castle', 'officer', 'suit', 'suit_grey', 'king', 'waiter', 'gunman', 'engineer', 'hostage_m', 'hostage_f', 'guest_m', 'guest_f', 'priest', 'naval'];
export interface CharacterLook { outfit: Outfit; face?: number; /** see charGeo.ts BodyLook */ head?: string; hair?: number; build?: number; hat?: boolean; weapon?: 'smg' | 'pistol' | 'none' | 'mp5' | 'akms' | 'aks74u' | 'skorpion' | 'uzi' | 'p1'; torch?: boolean; seed?: number; /** left-handed: every movement the other way round, the clothes as on anybody */ left?: boolean; /** clothes of the realistic picture by name, whatever the outfit says */ wear?: string }
export type Pose = 'stand' | 'sit' | 'sit_desk' | 'type' | 'eat' | 'drink' | 'smoke' | 'lean' | 'phone' | 'radio' | 'read' | 'kneel' | 'pray' | 'cuffed' | 'cower' | 'warm_hands' | 'piss' | 'clipboard' | 'binoculars' | 'sleep_chair' | 'operate' | /** both hands on the yoke of an aircraft */ 'fly' | /** before a wall of switches */ 'panel' | /** over a glass at a laid table */ 'table' | /** arms open, to the last row */ 'sing';
export const POSES: Pose[] = ['stand', 'sit', 'sit_desk', 'type', 'eat', 'drink', 'smoke', 'lean', 'phone', 'radio', 'read', 'kneel', 'pray', 'cuffed', 'cower', 'warm_hands', 'piss', 'clipboard', 'binoculars', 'sleep_chair', 'operate', 'fly', 'panel', 'table', 'sing'];
export interface CharacterState { /** the torch held out in the left hand and turned so far from where he faces, left positive */ torchYaw?: number; /** what he has hold of, left and right, in the group's space: the rungs of a ladder */ holds?: (OwnHand | null)[]; /** forward, m/s */ speed: number; /** sideways, m/s, right positive */ strafe?: number; turnRate?: number; pose: Pose; /** head, relative to the body; left and up positive */ lookYaw: number; lookPitch: number; /** 0 relaxed .. 1 weapon shouldered */ alert: number; aimPitch: number; searching?: boolean; hurt?: number; torchOn?: boolean; /** the player's own body in a looking-glass, and nobody else: src/core/hd/self.ts */ own?: Own }
/** What a guard never does: crouch down to the floor, lean round a corner, and hold his hands exactly where the player sees his. All in the group's space, metres. */
export interface Own { /** 0 upright .. 1 down on one heel */ low: number; /** hips lower and to the side by this much more */ down: number; side: number; /** upper body bent sideways, radians, right positive */ tilt: number; hands: (OwnHand | null)[] /* left, right */; /** which gun's finger angles */ gun: GunName | null; /** the long gun on his back, on the strap across his chest */ strap: Strapped | null }
export interface Strapped { gun: GunName; position: THREE.Vector3; quaternion: THREE.Quaternion }
export interface OwnHand { /** 0..1: how much of it counts */ k: number; at: THREE.Vector3; fwd: THREE.Vector3; palm: THREE.Vector3; curl: number; /** closed round the gun */ grip: number }
export { charactersReady } from './charGeo';

// ---- springs that are not part of a pose
const M = { alert: 0, speed: 1, strafe: 2, pose: 3, wx: 4, wy: 5, wz: 6, wp: 7, wyaw: 8, wr: 9, aim: 10, gripR: 11, gripL: 12, lookYaw: 13, lookPitch: 14, bodyYaw: 15, blade: 16, crouch: 17, lx: 18, ly: 19, lz: 20, ltorch: 21, hold: 22, aimP: 23, hurt: 24, slow: 25, prone: 26 } as const;
const NM = 27;
const TAU = Math.PI * 2, wrap = (a: number) => a - TAU * Math.round(a / TAU);
/** what must not come to lie on a dropped gun, and how far from its axis */ const UNDER: [number, number][] = [[R.neck, 0.17], [R.shL, 0.19], [R.shR, 0.19], [R.hipL, 0.21], [R.hipR, 0.21], [R.knL, 0.13], [R.knR, 0.13], [R.elL, 0.1], [R.elR, 0.1]];
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), a7 = V(), pole = V(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), invG = Q();

interface Foot { /** where the flat foot stands: world */ x: number; y: number; z: number; yaw: number; sw: boolean; s: number; dur: number; fx: number; fy: number; fz: number; fyaw: number; /** heel up positive */ pitch: number; lift: number; auto: boolean; /** no two steps land alike: sideways, forward, turned */ jx: number; jz: number; ja: number; /** heel height it left the ground with */ fp: number }
interface Kick { x: number; v: number }
/** when he heaves, in seconds after the sound starts, and how hard. The recordings have one burst each, between 0.03 and 0.2 s */ const COUGH = [[0.12, 1], [0.42, 0.8], [0.74, 0.6]] as const;
/** each bone's counterpart on the other side */ const OTHER = BONES.map((n) => { const k = n.slice(0, -1) + (n.endsWith('L') ? 'R' : 'L'); return k in B ? B[k as keyof typeof B] : B[n]; });
const flipP = (p: THREE.Vector3) => { p.x = -p.x; }, flipQ = (q: THREE.Quaternion) => { q.set(q.x, -q.y, -q.z, q.w); };

export class CharacterModel {
  group = new THREE.Group(); mats: PsMaterial[] = []; /** a foot has come down; whoever makes the sound takes it back */ footstep = false; /** stains on his clothes, on the resting body: kept by src/blood.ts, read by both pictures */ readonly wounds = Array.from({ length: WOUNDS }, () => new THREE.Vector4(0, 0, 0, 0));
  /** Optional: keep a falling or dragged body out of walls. Move `p` (world, radius `r`) to a free place. */
  collide?: (p: THREE.Vector3, r: number) => void;
  /** Height of what lies under a point, and how far one gets from a towards b before a wall (0 to 1): for the gun he lets go of. */ ground?: (p: THREE.Vector3) => number | null; free?: (a: THREE.Vector3, b: THREE.Vector3) => number;
  private rig: Rig; private body: Body; private sk: THREE.Skeleton; private meshes: THREE.SkinnedMesh[] = []; private bs = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.35);
  private P = Array.from({ length: NB }, V); private O = Array.from({ length: NB }, Q);
  private gun: THREE.Mesh | null = null; private torch: THREE.Mesh | null = null; private lens: THREE.Mesh | null = null; private prop: THREE.Mesh | null = null; private propName: GearName | null = null; private gearMat: PsMaterial | null = null;
  private pt = new Springs(NC, 7); private m = new Springs(NM, 9);
  private time = 0; private dtNow = 0; /** what the free hand does on patrol: 0 swings, 1 stays on the gun, 2 thumb in the belt */ private habit = 0; private phase = 0; private moving = false; private first = true; private stepWait = 0; private feet: Foot[] = []; private prev = V(); private prevYaw = 0; private vel = V(); private accel = V();
  private bob = 0; private ease = 0; private hipLag = 0; private shift = 0; private shiftT = 0; private shiftGoal = 0; private glance = [0, 0]; private glanceT = 0; private sweep = 0;
  private recoil: Kick = { x: 0, v: 0 }; private hit: Kick = { x: 0, v: 0 }; private hitDir = 0;
  private W = V(); private WQ = Q(); private TQ = Q(); private wrist: number | undefined; private headQ = Q(); private groupYaw = 0;
  readonly seed: number; private rnd: () => number; /** how he holds his head at ease (turn, nod, tilt) and the leg he favours */ private carry: number[]; private leg0: number; dead = false; deathTime = 0;
  private doll: Ragdoll | null = null; private kind: 'head' | 'chest' | 'choke' | 'fall' = 'chest'; private deathDir = 0; private pre = 0; private blendQ: THREE.Quaternion[] = []; private rootOff = V(); private hinge = Array.from({ length: 4 }, V); private anchor: THREE.Vector3 | null = null; private lastG = V(); private lastGY = 0; /** where he stands. A left-handed man is worked out as a right-handed one in a looking-glass world (x turned round), then his joints alone are turned back: no mirrored mesh, so sash, buttons and lapels stay on their side */ private at: THREE.Object3D = this.group; private readonly left: boolean; private drop = { p: V(), v: V(), q: Q(), w: V(), rest: false, on: false };

  constructor(public look: CharacterLook) {
    this.left = !!look.left; if (this.left) this.at = new THREE.Object3D();
    const wn = look.weapon ?? 'none'; if (wn !== 'none') { this.gun_ = wn === 'smg' ? 'mp5' : wn === 'pistol' ? 'p1' : wn; this.spec = GUN[this.gun_]; this.wk = this.spec.hands === 1 ? 'pistol' : 'smg'; }
    let s = (look.seed ?? 1 + Math.floor(Math.random() * 1e6)) >>> 0 || 1; this.seed = s; this.habit = s % 3; s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) >>> 0; s = Math.imul(s ^ (s >>> 12), 0x297a2d39) >>> 0 || 1; /* neighbours in number are not alike */ this.rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; this.rnd();
    this.time = this.rnd() * 60; const r = this.rnd; this.carry = [(r() - 0.5) * 0.24, (r() - 0.55) * 0.13, (r() - 0.5) * 0.10]; this.leg0 = r() < 0.5 ? -1 : 1; this.shiftGoal = this.shift = this.leg0 * (0.45 + r() * 0.5); this.shiftT = r() * 7;
    const w = look.build ?? 1, tall = (r() - 0.5) * 0.036, h = 1 + (w - 1) * 0.35 + (look.build === undefined ? tall : 0); // up to 1.8 cm taller or shorter, less than the builds missions give
    this.body = bodyFor({ outfit: look.outfit, hat: look.hat, head: look.head, face: look.face ?? this.seed % 97 }); this.rig = new Rig(this.body.rig, w, h); this.group.name = 'person:' + look.outfit; this.group.userData.person = this; this.group.userData.joints = this.P; // the realistic picture darkens the floor under boots and knees
    const bones = BONES.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; });
    this.sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); this.sk.update = () => { }; // matrices are written directly
    this.attachBody(); this.body.ready?.then((b) => { if (!this.gone && b !== this.body) { this.body = b; this.rig = new Rig(b.rig, w, h); this.attachBody(); if (this.dead) this.limpT = 0; else this.first = true; } });
    if (this.gun_) this.makeGun(this.gun_);
    if (look.torch) this.giveTorch();
    for (let i = 0; i < 2; i++) this.feet.push({ x: 0, y: 0, z: 0, yaw: 0, sw: false, s: 0, dur: 0.3, fx: 0, fy: 0, fz: 0, fyaw: 0, pitch: 0, lift: 0, auto: false, jx: 0, jz: 0, ja: 0, fp: 0 });
    const mw = this.m.w; mw[M.alert] = 9; mw[M.speed] = 14; mw[M.pose] = 5.5; for (const k of [M.wx, M.wy, M.wz, M.wp, M.wyaw, M.wr]) mw[k] = 11; mw[M.gripR] = 9; mw[M.gripL] = 9; mw[M.lookYaw] = 11; mw[M.lookPitch] = 11; mw[M.bodyYaw] = 4; mw[M.blade] = 8; mw[M.aim] = 10; mw[M.crouch] = 7;
    this.bs.radius = 1.35 * h; this.hinge.forEach((n) => n.set(-1, 0, 0));
  }
  /** real gun, its measurements, and how it is handled: 'smg' long, two hands; 'pistol' */
  private gun_: GunName | null = null; private spec: GunSpec | null = null; private wk: 'smg' | 'pistol' | 'none' = 'none'; private gunMat: PsMaterial | null = null;
  /** the gun hangs on a sling and moves after the man */ private slingX: Kick = { x: 0, v: 0 }; private slingY: Kick = { x: 0, v: 0 }; private slingR: Kick = { x: 0, v: 0 }; private gait1 = 1; private gait2 = 1; private calm = 0; private wasC = V();
  private gone = false;
  private gm() { if (!this.gearMat) { this.gearMat = psMaterial({ tex: gearAtlas(), spec: 0.35 }); this.mats.push(this.gearMat); } return this.gearMat; }
  private attachBody() {
    for (const o of this.meshes) { this.group.remove(o); } this.mats.length = 0; if (this.gearMat) this.mats.push(this.gearMat); if (this.gunMat) this.mats.push(this.gunMat); this.meshes.length = 0;
    for (const p of this.body.parts) {
      const m = psMaterial({ tex: p.tex, cut: p.cut, double: p.double, spec: p.spec, wounds: this.wounds }), o = new THREE.SkinnedMesh(p.geo, m); o.bindMode = 'detached'; o.bind(this.sk, new THREE.Matrix4()); o.boundingSphere = this.bs; this.mats.push(m); this.meshes.push(o); this.group.add(o);
    }
  }

  /** For the realistic clothes (hdPeople.ts), read only: joints in the group's space, how far each hand (left, right) is closed and how firmly it holds the gun. */
  private holds: CharacterState['holds']; private own: Own | null = null; /** how far he is down on his right heel: not while he goes along crouched */ private heel = 0; /** how much he does that: short steps, both feet before him, knees up */ private duck = 0;
  /** the player, as a looking-glass shows him */ get mirrored() { return !!this.own; }
  get joints() { const x = this.m.x, me = this.own; if (me) return { P: this.P, O: this.O, scale: this.rig.scale, rest: this.rig.rest, grip: me.hands.map((h) => (h ? h.grip * h.k : 0)), curl: this.curls, left: false, gun: me.gun, mesh: this.gun, dropped: false, strap: me.strap }; return { P: this.P, O: this.O, scale: this.rig.scale, rest: this.rig.rest, grip: [this.dead ? 0 : x[this.left ? M.gripR : M.gripL], this.dead ? 0 : x[this.left ? M.gripL : M.gripR]], curl: this.curls, left: this.left, gun: this.wk === 'none' ? null : this.gun_, mesh: this.gun, dropped: this.dead, strap: null as Strapped | null }; }
  get bounds() { return this.bs; }
  get clock() { return this.time; }
  private curls = [0.42, 0.42];

  // ---- queries (world space, from the last update) --------------------------------------------
  private toWorld(out: THREE.Vector3) { return out.applyQuaternion(this.group.quaternion).add(this.group.position); }
  headPos(out = V()) { return this.toWorld(out.copy(this.rig.crown).lerp(this.rig.face, 0.4).sub(this.rig.rest[B.head]).applyQuaternion(this.O[B.head]).add(this.P[B.head])); }
  eyeForward(out = V()) { return out.set(0, 0, -1).applyQuaternion(this.O[B.head]).applyQuaternion(this.group.quaternion); }
  chestPos(out = V()) { return this.toWorld(out.set(0, 0.16, -0.02).applyQuaternion(this.O[B.chest]).add(this.P[B.chest])); }
  jointPos(b: number, out = V()) { return this.toWorld(out.copy(this.P[b])); }
  handPosL(out = V()) { return this.toWorld(out.copy(this.P[B.handL])); }
  handPos(out = V()) { return this.toWorld(out.copy(this.rig.handR.fwd).multiplyScalar(0.08).applyQuaternion(this.O[B.handR]).add(this.P[B.handR])); }
  /** his gun once he is dead: on the floor, on his chest or at his belt */ get loose() { return this.dead ? this.gun : null; }
  private makeGun(n: GunName) { this.gunMat = materialFromKey(GUN_MAT, 'dynamic'); this.mats.push(this.gunMat); this.gun = new THREE.Mesh(gunGeometry(n), this.gunMat); this.gun.name = 'gun:' + n; this.group.add(this.gun); }
  /** An actor's pistol. It is only seen: he counts as unarmed as before, looks as before, and nobody can take it from him. Not there until `stageGun`. */
  actor(n: GunName) { if (this.gun_) return; this.gun_ = n; this.spec = GUN[n]; this.wk = 'none'; this.makeGun(n); this.gun!.visible = false; }
  stageGun(on: boolean) { if (!this.gun || this.wk === 'smg') return; this.gun.visible = on; this.wk = on ? 'pistol' : 'none'; }
  /** Somebody has taken it. */ takeGun() { this.gun?.removeFromParent(); this.gun = null; }
  muzzle(out = V()) { if (!this.gun) return this.handPos(out); return this.toWorld(out.fromArray(this.spec!.muzzle).applyQuaternion(this.gun.quaternion).add(this.gun.position)); }
  /** He carries one: from the start, or he takes it out of his pocket when he needs it. */
  giveTorch() { if (this.torch) return; this.torch = new THREE.Mesh(gear('torch'), this.gm()); this.torch.visible = false; this.group.add(this.torch); const lm = psMaterial({ tex: gearAtlas(), glow: 1, color: 0xfff4d0 }); const lg = new THREE.CircleGeometry(0.024, 8).rotateY(Math.PI).translate(0, 0, -0.1185), uv = lg.getAttribute('uv'); /* the cell of the glass, not the whole sheet */ for (let i = 0; i < uv.count; i++) uv.setXY(i, (1.06 + 0.88 * uv.getX(i)) / 4, (0.06 + 0.88 * uv.getY(i)) / 3); this.lens = new THREE.Mesh(lg, lm); this.lens.visible = false; this.torch.add(this.lens); }
  /** Who looks into the torch at a door's edge is dazzled: its glass grows with the distance, as a lamp in the night does, the more it points at him. */
  dazzle(eye: THREE.Vector3) { const l = this.lens; if (!l) return; let k = 1; if (this.wrist !== undefined && this.shines) { this.torchPose(a1, a2); a3.copy(eye).sub(a1); const d = a3.length(), c = a3.dot(a2) / (d || 1); if (c > 0) k = Math.max(1, d * 0.011 * c ** 10 / 0.024); } l.scale.set(k, k, 1); }
  /** He holds it out at a door's edge. */ get offers() { return this.wrist !== undefined && this.shines; }
  /** The torch is in his hand and burns. */ get shines() { return !!this.torch?.visible && !!this.lens?.visible; }
  torchPose(p: THREE.Vector3, d: THREE.Vector3) {
    if (!this.torch) { this.chestPos(p); this.eyeForward(d); return; }
    this.toWorld(p.set(0, 0, -0.13).applyQuaternion(this.torch.quaternion).add(this.torch.position)); d.set(0, 0, -1).applyQuaternion(this.torch.quaternion).applyQuaternion(this.group.quaternion);
  }
  /** Nearest hit against capsules round the bones in the current pose. */
  raycast(origin: THREE.Vector3, dir: THREE.Vector3, maxDist: number, /** as if he had neither arms nor legs: what is behind them */ trunk = false): { t: number; part: 'head' | 'torso' | 'limb'; point: THREE.Vector3 } | null {
    invG.copy(this.group.quaternion).invert(); const o = a1.copy(origin).sub(this.group.position).applyQuaternion(invG), d = a2.copy(dir).normalize().applyQuaternion(invG);
    let best = maxDist, part: 'head' | 'torso' | 'limb' | null = null; const { P, O, rig } = this, s = rig.scale.x;
    const cap = (a: THREE.Vector3, b: THREE.Vector3, r: number, k: 'head' | 'torso' | 'limb') => { const t = rayCapsule(o, d, a, b, r * s); if (t >= 0 && t < best) { best = t; part = k; } };
    const pt = (i: number, x: number, y: number, z: number, out: THREE.Vector3) => out.set(x, y, z).applyQuaternion(O[i]).add(P[i]);
    cap(pt(B.head, 0, 0.055, -0.035, a3), pt(B.head, 0, 0.12, -0.005, a4), 0.108, 'head');
    cap(P[B.neck], P[B.head], 0.062, 'head');
    cap(pt(B.chest, -0.09, 0.17, 0, a3), pt(B.chest, 0.09, 0.17, 0, a4), 0.135, 'torso'); cap(pt(B.hips, 0, -0.02, 0, a3), P[B.chest], 0.155, 'torso'); cap(P[B.chest], pt(B.chest, 0, 0.2, 0, a4), 0.15, 'torso');
    if (!trunk) for (const l of [rig.armL, rig.armR]) { cap(P[l.a], P[l.b], 0.06, 'limb'); cap(P[l.b], P[l.c], 0.05, 'limb'); cap(P[l.c], P[l.c + 1], 0.045, 'limb'); }
    if (!trunk) for (const l of [rig.legL, rig.legR]) { cap(P[l.a], P[l.b], 0.088, 'limb'); cap(P[l.b], P[l.c], 0.065, 'limb'); cap(P[l.c], P[l.c + 1], 0.05, 'limb'); }
    return part ? { t: best, part, point: V().copy(origin).addScaledVector(a2.copy(dir).normalize(), best) } : null;
  }

  // ---- events ---------------------------------------------------------------------------------
  fire() { this.recoil.v += 9; this.recoil.x = Math.min(this.recoil.x, 0.8); }
  flinch(dirLocal: number) { this.hitDir = this.left ? -dirLocal : dirLocal; this.hit.v += 13; }
  /** A cough, for the eye: starts with the sound. Chest and head jerk forward three times, weaker each time, shoulders up, head down for a moment. Hips, feet and hands stay out of it: that sets it apart from a hit, and it does not tell which hand he uses. */
  cough() { if (!this.dead && this.coughT > 0.9) this.coughT = 0; }
  private coughT = 9;
  die(kind: 'head' | 'chest' | 'choke' | 'fall', dirLocal: number) {
    if (this.dead) return; if (this.first) this.update(1 / 60, { speed: 0, pose: 'stand', lookYaw: 0, lookPitch: 0, alert: 0, aimPitch: 0 });
    this.dead = true; this.deathTime = 0; this.kind = kind; this.deathDir = dirLocal + (Math.random() - 0.5) * 0.7; const seated = this.m.x[M.pose] > 0.5 && this.pt.x[C.py] < this.rig.hipH * 0.75; this.sat = seated && SEATS.has(this.posed);
    this.pre = seated ? 0 : kind === 'chest' ? (this.hitDir = this.left ? -dirLocal : dirLocal, this.hit.v += 17, 0.09 + Math.random() * 0.1) : kind === 'choke' ? 0.42 : 0; if (this.lens) this.lens.visible = false; this.footstep = false;
    this.lastG.copy(this.group.position); this.lastGY = this.group.rotation.y; if (this.pre === 0) this.goLimp();
  }
  /** He died in his bed, flat on his back and under a blanket. `side`: which way (+x or -x of his own) the bed is open. His head has rolled off the pillow and an arm hangs out: asleep nobody lies like that. */
  diedInBed(side: number) {
    this.dead = true; this.deathTime = 9; const { P, O, rig } = this, R = P[B.uarmR].x * side > P[B.uarmL].x * side, l = R ? rig.armR : rig.armL, way = (i: number, to: number, x: number, y: number, z: number) => { a1.copy(P[to]).sub(P[i]).normalize(); q1.setFromUnitVectors(a1, a2.set(x, y, z).normalize()); return q1; };
    q1.setFromAxisAngle(a1.set(0, 1, 0), -side * 1.15); O[B.head].premultiply(q1); q1.setFromAxisAngle(a1.set(0, 0, 1), -side * 0.42); O[B.head].premultiply(q1);
    const fore = P[l.c].clone().sub(P[l.b]), hand = P[l.c + 1].clone().sub(P[l.c]), up = P[l.b].clone().sub(P[l.a]); const u = way(l.a, l.b, side, -0.35, 0.12).clone(); O[l.a].premultiply(u); P[l.b].copy(P[l.a]).add(up.applyQuaternion(u)); const f = q1.setFromUnitVectors(a1.copy(fore).normalize(), a2.set(side * 0.16, -0.1, 1).normalize()).clone(); O[l.b].premultiply(f); P[l.c].copy(P[l.b]).add(fore.applyQuaternion(f)); O[l.c].premultiply(f); O[l.c + 1].premultiply(f); P[l.c + 1].copy(P[l.c]).add(hand.applyQuaternion(f)); this.write();
  }
  /** He died on a chair: he goes over the table in front of him, or, where there is none, off the chair to the side. */ private sat = false; /** the way he goes over from a chair, in the world (x, z), where a mission needs him to be seen; else by chance */ over: [number, number] | null = null; private posed: Pose = 'stand';
  /** Height of whatever stands in front of a seated man between his lap and his chin, or 0. */
  private table(fx: number, fz: number): number {
    if (!this.collide) return 0; const g = this.group.position, p = a7; for (let y = 1.02; y > 0.5; y -= 0.03) for (const far of [0.42, 0.56]) { p.set(g.x + fx * far, g.y + y, g.z + fz * far); const x = p.x, z = p.z; this.collide(p, 0.03); if (Math.hypot(p.x - x, p.z - z) > 0.004 || Math.abs(p.y - g.y - y) > 0.004) return y + 0.03; } return 0;
  }
  private hand = new THREE.Vector3();
  /** The hand that holds him, or null. Copied: the caller's vector is anybody's a moment later. */
  setDragged(at: THREE.Vector3 | null) { const anchor = at && this.hand.copy(at); this.anchor = anchor; if (this.doll) { this.doll.pin = anchor; this.doll.wake(); if (!anchor) this.doll.t = Math.min(this.doll.t, 0.55); } }
  /** what others made for him alone and want to give back when he goes: the realistic picture's clothes */ readonly heirs: (() => void)[] = [];
  dispose() { this.gone = true; this.group.removeFromParent(); for (const f of this.heirs.splice(0)) f(); for (const m of this.mats) m.dispose(); if (this.lens) { this.lens.geometry.dispose(); (this.lens.material as THREE.Material).dispose(); } this.sk.dispose(); }

  // ---- update ---------------------------------------------------------------------------------
  /** what his hands are at, once they are there */ doing: Pose = 'stand';
  update(dt: number, s: CharacterState) {
    dt = clamp(dt, 0, 0.1); this.dtNow = dt; if (dt === 0 && !this.first) return; this.time += dt;
    if (this.dead) { this.deathTime += dt; if (this.pre > 0) { this.pre -= dt; this.dying(dt); if (this.pre <= 0) this.goLimp(); } else this.limp(dt); return; }
    this.alive(dt, s, 0);
  }

  private alive(dt: number, s: CharacterState, dying: number) { this.holds = s.holds; const me = (this.own = s.own ?? null), low = me ? me.low : 0;
    if (this.left) { const g = this.group, r = g.rotation; this.at.position.set(-g.position.x, g.position.y, g.position.z); this.at.rotation.set(r.x, -r.y, -r.z, r.order); s = { ...s, lookYaw: -s.lookYaw, strafe: -(s.strafe ?? 0) }; }
    const m = this.m, T = m.t, x = m.x, g = this.at, rig = this.rig, first = this.first, H = rig.hipH; let yaw = g.rotation.y;
    const captive = CAPTIVE.has(s.pose), posing = s.pose !== 'stand' && (captive || s.alert < 0.35) && s.speed < 0.25 ? 1 : 0, wpn = this.wk;
    if (posing && !dying) this.posed = s.pose; if (posing && !dying) poseTargets(s.pose, this.pt.t, this.time, H, this.coughT < 1.5 ? 1 : 0);
    if (posing && (first || x[M.pose] < 0.02)) this.pt.snap(); this.pt.step(dt);
    // ---- motion of the body through the world
    if (first) { this.prev.copy(g.position); this.prevYaw = yaw; }
    const mvx = g.position.x - this.prev.x, mvz = g.position.z - this.prev.z, md = Math.hypot(mvx, mvz), jump = md > 1.2 || Math.abs(g.position.y - this.prev.y) > 1;
    const str = s.strafe ?? 0, want = Math.hypot(s.speed, str), cy = Math.cos(yaw), sy = Math.sin(yaw);
    // direction of travel: where the game really moved him, else where he says he is going
    let dx = -sy * s.speed + cy * str, dz = -cy * s.speed - sy * str; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl; let slip = 0;
    if (md > want * dt * 0.05 && md > 1e-5 && !jump) { dx = mvx / md; dz = mvz / md; } else if (want > 0.05 && md < 1e-5 && !jump) slip = want * dt; // walking on the spot
    if (jump || first) this.plantAll(yaw); else if (slip) for (const f of this.feet) { f.x -= dx * slip; f.z -= dz * slip; f.fx -= dx * slip; f.fz -= dz * slip; }
    this.prev.copy(g.position); const turned = wrap(yaw - this.prevYaw); this.prevYaw = yaw; if (jump) { this.vel.set(0, 0, 0); }
    T[M.alert] = dying ? x[M.alert] : s.alert; T[M.speed] = want; T[M.pose] = posing; T[M.hurt] = s.hurt ?? 0;
    const k = 1 - Math.exp(-dt * 9); a1.set(dx * want, 0, dz * want); this.accel.lerp(a2.copy(a1).sub(this.vel).multiplyScalar(9), k); this.vel.lerp(a1, k);
    const al = x[M.alert], sp = x[M.speed], pw = x[M.pose], stand = 1 - pw;
    const run = sstep(2.1, 2.9, sp), walk = sstep(0.12, 0.7, sp), ready = sstep(0.2, 0.5, al), shoulder = wpn === 'none' ? 0 : sstep(0.72, 0.97, al) * (1 - run * 0.85);
    T[M.blade] = wpn === 'none' ? 0 : shoulder * (1 - walk * 0.6); T[M.crouch] = (ready * 0.45 + shoulder * 0.55) * stand + sstep(0.3, 1, x[M.hurt]) * 0.3; T[M.aim] = shoulder; T[M.aimP] = s.aimPitch;
    // ---- attention: the eyes go first, the shoulders follow, the feet last
    this.idle(dt, s, al, sp, posing);
    T[M.lookYaw] = clamp(s.lookYaw + (s.searching ? this.sweep * 0.5 : 0) + this.glance[0], -1.5, 1.5); T[M.lookPitch] = clamp(s.lookPitch + this.glance[1], -0.9, 0.8); T[M.bodyYaw] = T[M.lookYaw] * 0.34 * stand;
    // ---- weapon
    this.wrist = s.torchYaw; this.weaponTargets(T, wpn, al, ready, shoulder, walk, run, posing, !!s.torchOn, s.torchYaw !== undefined);
    if (first) m.snap(); m.step(dt);
    this.kick(this.recoil, dt, 26, 0.55); this.kick(this.hit, dt, 11, 0.42);
    // ---- gait
    this.gait(dt, yaw, want, sp, dx, dz, run, x[M.blade], x[M.crouch], pw, turned);
    const ph = this.phase * TAU, wb = walk * stand, fl = Math.min(1, sp / 1.4), br = Math.sin(this.time * mix(1.5, 2.9, Math.max(al, run))), fwd = -(dx * sy + dz * cy), lat = dx * cy - dz * sy;
    const p = this.pt.x, { P, O } = this, e = this.hit.x, hx = -Math.sin(this.hitDir) * e, hz = -Math.cos(this.hitDir) * e;
    // ---- hips
    const acc = a1.copy(this.accel).applyQuaternion(invG.copy(g.quaternion).invert()), idleS = this.shift * (1 - walk) * stand;
    this.duck = low * Math.min(1, wb * 1.4); this.heel = low - this.duck; const cal = wb * (1 - ready) * (1 - run); this.calm = cal; this.gait1 += (this.gait2 - this.gait1) * (1 - Math.exp(-dt * 2)); const own = this.gait1; // a tired man's weight: how far he sways is his own and never quite the same
    let bx = p[C.px] * pw + (-Math.sin(ph + 0.22 * cal) * mix(0.026 + 0.008 * cal * own, 0.012, run)) * wb + idleS * 0.05 + hx * 0.05;
    let bz = p[C.pz] * pw + Math.sin(2 * ph + 0.6) * 0.011 * cal * fwd + hz * 0.05 + x[M.blade] * 0.02 * stand; const crouch = x[M.crouch] * mix(0.05, 0.08, wb) + run * 0.05;
    const bounce = wb * mix(-0.011 * Math.cos(2 * ph - 0.75) - 0.003 * Math.cos(4 * ph - 1.7), 0.034 * Math.cos(2 * ph - 2.3), run) * fl; // drops onto the heel quickly, rises slowly
    this.ease = stand * (1 - walk) * (1 - ready) * (1 - x[M.hurt]); // at ease a man hangs on one nearly straight leg
    let by = mix(H - 0.008 + 0.016 * this.ease + 0.017 * wb * (1 - run) - Math.abs(idleS) * 0.012 - crouch, p[C.py] * rig.scale.y, pw) + bounce - e * 0.03;
    const lean = p[C.lean] * pw - wb * mix(0.035, 0.13, run) * fwd - x[M.crouch] * 0.07 * stand + clamp(acc.z * 0.012, -0.1, 0.1) * stand + hz * -0.1;
    const hy = p[C.yaw] * pw + (-Math.cos(ph) * mix(0.10, 0.13, run) * fl) * wb * fwd - x[M.blade] * 0.42 * stand + x[M.bodyYaw] * 0.25 + this.hipLag * stand, hr = p[C.roll] * pw - (Math.sin(ph + 0.12) + 0.22 * Math.sin(3 * ph + 0.2)) * mix(0.055 + 0.022 * cal * own, 0.07, run) * wb * fl + idleS * -0.06 - lat * wb * 0.03;
    // legs can only reach so far: let the pelvis ride on them
    eq(lean * 0.5 - low * 0.3, hy, hr - (me ? me.tilt * 0.35 : 0), O[0]); by = this.support(by, bx, bz, pw, O[0]); this.bob = by; if (me) { by = Math.max(0.24, by - me.down); bx += me.side; bz += low * 0.05; } P[0].set(bx, by, bz);
    // ---- spine
    let heave = 0, stoop = 0; if (this.coughT < 2) { const t = (this.coughT += dt), quiet = 1 - x[M.aim]; for (const [at, k] of COUGH) heave += (t < at ? sstep(at - 0.07, at, t) : Math.exp((at - t) * 11)) * k * quiet; stoop = sstep(0, 0.14, t) * (1 - sstep(0.95, 1.7, t)) * quiet; heave *= 1 - sstep(1.5, 2, t); }
    const breath = br * (1 + al * 0.6 + run) * 0.008, aimP = x[M.aimP], counter = Math.cos(ph - 0.42 * cal) * mix(0.17 + 0.03 * cal * own, 0.3, run) * fl * wb * fwd * (1 - x[M.aim] * 0.8) * (1 - ready * 0.4);
    const bend = p[C.bend] * pw + breath - x[M.crouch] * 0.11 * stand + aimP * 0.45 * x[M.aim] - this.recoil.x * -0.02 + hz * -0.32 - heave * 0.23 - stoop * 0.03 + lean * 0.5 - 0.02 - cal * (0.035 + 0.012 * Math.cos(2 * ph - 1.5)) - low * 0.5, tw = p[C.twist] * pw + counter + x[M.blade] * 0.24 * stand + x[M.bodyYaw] * 0.75 - hx * 0.35 + (s.searching ? this.sweep * 0.35 : 0) * (1 - pw), sd = p[C.side] * pw - hr * (0.85 + 0.55 * cal) + idleS * 0.05 + hx * 0.3 - (me ? me.tilt * 0.65 : 0);
    this.child(B.spine, eq(bend * 0.45, tw * 0.45, sd * 0.45, q1)); this.child(B.chest, eq(bend * 0.55, tw * 0.55, sd * 0.55, q1));
    // ---- head: aims in body space whatever the chest does
    this.child(B.neck, q1.identity()); const hyaw = x[M.lookYaw] + p[C.hYaw] * pw, hp = x[M.lookPitch] * (1 - x[M.aim]) + aimP * x[M.aim] + p[C.hPitch] * pw + (1 - pw) * -0.03 - run * 0.02 - cal * (0.05 - 0.014 * Math.cos(2 * ph - 1.9)) + e * 0.12 * Math.cos(this.hitDir) - heave * 0.34 - stoop * 0.24, hroll = p[C.hRoll] * pw + Math.sin(ph - 0.3) * 0.02 * cal - x[M.aim] * 0.13 + hx * 0.4 - hyaw * 0.06;
    this.headQ.copy(eq(hp + this.carry[1] * this.ease, hyaw + this.carry[0] * this.ease, hroll + this.carry[2] * this.ease, q1)); q2.copy(O[B.chest]).invert().multiply(this.headQ); // how far the head is turned on the shoulders
    q3.identity().slerp(q2, 0.42); if (pw > 0.01 && (s.pose === 'cower' || s.pose === 'cuffed' || s.pose === 'pray' || s.pose === 'sleep_chair')) { eq(p[C.hPitch] * pw * 0.45 - heave * 0.15 - stoop * 0.09, p[C.hYaw] * 0.5, p[C.hRoll] * 0.5, q4); q3.slerp(q4, pw); }
    this.child(B.neck, q3); O[B.head].copy(O[B.chest]).multiply(q3).multiply(q3); if (q3.w < 1) { q4.copy(O[B.chest]).multiply(q2); if (pw < 0.5 || !captive) O[B.head].slerp(q4, 1 - pw * (s.pose === 'pray' || s.pose === 'sleep_chair' ? 1 : 0)); } this.joint(B.head);
    // ---- arms
    const lift = breath * 1.4 - 0.07 + x[M.aim] * 0.12 + run * 0.04 + heave * 0.09 + stoop * 0.09; this.child(B.clavL, eq(0, x[M.blade] * -0.16, -lift, q1)); this.child(B.clavR, eq(0, x[M.aim] * 0.12, lift, q1)); this.joint(B.uarmL); this.joint(B.uarmR);
    this.placeWeapon(x, shoulder, wpn, wb, ph, run, fl);
    this.arm(0, x, p, pw, ph, wb, run, fl, fwd, wpn); this.arm(1, x, p, pw, ph, wb, run, fl, fwd, wpn);
    // ---- legs
    this.leg(0, pw, yaw, x[M.crouch]); this.leg(1, pw, yaw, x[M.crouch]);
    this.held(s, pw, wpn);
    if (this.left) this.turnBack(); this.write(); this.first = false;
  }
  /** Out of the looking-glass: what the right hand did there, the left does here. */
  private turnBack() {
    const { P, O } = this; for (let i = 0; i < NB; i++) { const k = OTHER[i]; if (k > i) { a1.copy(P[i]); P[i].copy(P[k]); P[k].copy(a1); q1.copy(O[i]); O[i].copy(O[k]); O[k].copy(q1); } }
    P.forEach(flipP); O.forEach(flipQ); this.curls.reverse(); flipP(this.W); flipQ(this.WQ); for (const o of [this.gun, this.torch, this.prop]) if (o) { flipP(o.position); flipQ(o.quaternion); }
  }

  private kick(k: Kick, dt: number, w: number, z: number) { for (let t = dt; t > 0; t -= 0.008) { const h = Math.min(t, 0.008); k.v += (-w * w * k.x - 2 * z * w * k.v) * h; k.x += k.v * h; } }
  /** Joint position from its parent. */
  private joint(i: number) { const p = PARENT[i]; this.P[i].copy(this.rig.off[i]).applyQuaternion(this.O[p]).add(this.P[p]); }
  private child(i: number, local: THREE.Quaternion) { this.O[i].copy(this.O[PARENT[i]]).multiply(local); this.joint(i); }

  /** Weight shifts, glances and the search sweep. */
  private idle(dt: number, s: CharacterState, al: number, sp: number, posing: number) {
    this.shiftT -= dt; if (this.shiftT <= 0) { const own = this.shiftGoal * this.leg0 <= 0; this.shiftT = (own ? 6 : 2.5) + this.rnd() * 6; this.shiftGoal = al > 0.6 ? 0 : (own ? this.leg0 : -this.leg0) * (0.5 + this.rnd() * 0.5); /* everyone has a leg he likes to stand on */ }
    this.shift += (this.shiftGoal - this.shift) * (1 - Math.exp(-dt * 1.8));
    this.glanceT -= dt; if (this.glanceT <= 0) { const calm = al < 0.25 && !posing && Math.abs(s.lookYaw) < 0.15; this.glanceT = 1.2 + this.rnd() * 3.6; const on = calm && this.rnd() < (sp > 0.2 ? 0.4 : 0.6); this.glance[0] = on ? (this.rnd() - 0.5) * (sp > 0.2 ? 0.7 : 1.3) : 0; this.glance[1] = on ? (this.rnd() - 0.6) * 0.2 : 0; }
    const goal = s.searching && al > 0.3 ? Math.sin(this.time * 1.25 + this.seed) * 0.75 : 0; this.sweep += (goal - this.sweep) * (1 - Math.exp(-dt * 5));
  }

  private weaponTargets(T: Float64Array, wpn: string | undefined, al: number, ready: number, shoulder: number, walk: number, run: number, posing: number, torchOn: boolean, out = false) {
    const set = (x: number, y: number, z: number, p: number, yw: number, r: number) => { T[M.wx] = x; T[M.wy] = y; T[M.wz] = z; T[M.wp] = p; T[M.wyaw] = yw; T[M.wr] = r; };
    const lerp = (x: number, y: number, z: number, p: number, yw: number, r: number, k: number) => { T[M.wx] = mix(T[M.wx], x, k); T[M.wy] = mix(T[M.wy], y, k); T[M.wz] = mix(T[M.wz], z, k); T[M.wp] = mix(T[M.wp], p, k); T[M.wyaw] = mix(T[M.wyaw], yw, k); T[M.wr] = mix(T[M.wr], r, k); };
    let gr = 0, gl = 0, hold = 0; const g = this.spec, sy = g ? g.sight[1] : 0.11, fold = !!g && g.hands === 2 && g.stock === 'in', back = g?.shoulder && !fold ? g.shoulder[2] : 0;
    if (wpn === 'smg') {
      if (posing) { set(0.13, 1.2, 0.185, -1.5, 0.35, 0); } // on its sling, down the back
      else { set(0.112, 1.082, -0.155, -0.7, 0.7, 0.12); lerp(0.13, 1.23, -0.235, -0.62, 0.34, 0.05, ready); lerp(0.12, 1.27, -0.23, -0.2, 0.75, 0.3, run * ready); lerp(fold ? 0.05 : 0.105, 1.565 - sy, fold ? (this.gun_ === 'uzi' ? -0.36 : -0.43) : -0.012 - back, 0, 0, fold ? -0.02 : -0.06, shoulder); /* butt in the shoulder, or pushed out at eye height when the stock is folded */ gr = 1; hold = 1; gl = Math.max(ready, (this.habit === 1 ? 1 : 1 - walk) * (torchOn ? 0 : 1)); }
    } else if (wpn === 'pistol') {
      set(0.215, 0.94, 0.0, -1.5, 0, 0); // holster
      if (!posing) { lerp(0.05, 1.16, -0.33, -0.75, 0.06, 0, ready); lerp(0.03, 1.565 - sy, -0.50, 0, 0, -0.03, shoulder); } gr = posing ? 0 : sstep(0.15, 0.4, al); gl = torchOn ? 0 : gr; hold = gr;
    }
    if (out && torchOn) gl = 0; T[M.gripR] = gr; T[M.gripL] = gl; T[M.hold] = hold;
    T[M.ltorch] = this.torch && torchOn && !posing ? (1 - (wpn === 'smg' && !out ? ready : 0)) : 0;
  }

  private placeWeapon(x: Float64Array, shoulder: number, wpn: string | undefined, wb: number, ph: number, run: number, fl: number) {
    if (wpn === 'none') return; const { P, O, rig } = this, s = rig.scale, aim = x[M.aim], rc = this.recoil.x;
    // carried: rides on the chest. aimed: steady in front of the eyes, swung about the shoulders
    const holster = wpn === 'pistol' ? 1 - x[M.hold] : 0, wv = wb * (1 - aim * 0.75) * fl;
    a1.set(x[M.wx] * s.x + Math.sin(ph) * 0.012 * wv, x[M.wy] * s.y - Math.cos(2 * ph) * 0.01 * wv, x[M.wz] * s.z); eq(x[M.wp] + Math.sin(2 * ph) * 0.02 * wv, x[M.wyaw] + Math.sin(ph) * mix(0.05, 0.12, run) * wv, x[M.wr], q1);
    a2.copy(a1).sub(rig.rest[B.chest]).applyQuaternion(O[B.chest]).add(P[B.chest]); q2.copy(O[B.chest]).multiply(q1);
    if (wpn === 'smg') { // weight on a strap: it swings on after the chest has turned back, and drops a moment after the man does
      const free = (1 - aim) * (1 - x[M.pose]) * (1 - x[M.gripL] * 0.75), c = P[B.chest], h = Math.max(1 / 240, this.dtNow); if (this.first || this.wasC.lengthSq() === 0) this.wasC.set(c.x, c.y, 0); const yawC = Math.atan2(2 * (O[B.chest].w * O[B.chest].y + O[B.chest].x * O[B.chest].z), 1 - 2 * (O[B.chest].x ** 2 + O[B.chest].y ** 2)), vx = (c.x - this.wasC.x) / h, vy = (c.y - this.wasC.y) / h, vr = clamp((yawC - this.wasC.z) / h, -6, 6); this.wasC.set(c.x, c.y, yawC);
      this.slingX.x -= vx * h; this.slingY.x -= vy * h; this.slingR.x -= vr * h; this.kick(this.slingX, h, 7.5, 0.3); this.kick(this.slingY, h, 15, 0.35); this.kick(this.slingR, h, 6.5, 0.28); for (const [k, m] of [[this.slingX, 0.05], [this.slingY, 0.03], [this.slingR, 0.22]] as const) k.x = clamp(k.x, -m, m);
      a2.x += this.slingX.x * free; a2.y += this.slingY.x * free; q2.premultiply(eq(this.slingY.x * 1.4 * free, this.slingR.x * 0.9 * free, this.slingX.x * 1.6 * free, q3));
    }
    if (aim > 0.001) {
      const ap = x[M.aimP], bx = P[B.neck].x, bz = P[B.neck].z; a3.set(a1.x, (a1.y - 1.42 * s.y), a1.z - rig.rest[B.neck].z + rc * 0.022); eq(ap + rc * 0.035, 0, 0, q3); a3.applyQuaternion(q3); a3.x += bx; a3.z += bz; a3.y += P[B.neck].y - (rig.rest[B.neck].y - 1.42 * s.y) + 0.0;
      const br = Math.sin(this.time * 1.9) * 0.004; a3.y += br; q3.multiply(q1); a2.lerp(a3, aim); q2.slerp(q3, aim);
    } else if (rc > 0.001) q2.multiply(eq(rc * 0.04, 0, 0, q3));
    if (holster > 0.001) { a4.copy(a1).sub(rig.rest[0]).applyQuaternion(O[0]).add(P[0]); q4.copy(O[0]).multiply(q1); a2.lerp(a4, holster); q2.slerp(q4, holster); }
    this.W.copy(a2); this.WQ.copy(q2); void shoulder;
  }

  private arm(side: 0 | 1, x: Float64Array, p: Float64Array, pw: number, ph: number, wb: number, run: number, fl: number, fwd: number, wpn: string | undefined) {
    const { P, O, rig } = this, l: Limb = side ? rig.armR : rig.armL, sg = side ? 1 : -1, hand = side ? rig.handR : rig.handL, k = side ? C.rw - C.lw : 0, S = P[l.a], ch = O[B.chest];
    // hanging and swinging
    const sw = (side ? 1 : -1) * Math.cos(ph) * fwd, th = 0.06 + sw * mix(0.36, 0.62, run) * wb * fl - run * 0.1, el = mix(0.24 + Math.max(0, sw) * 0.3 * wb, 1.5, run) + 0.05, wide = this.look.outfit === 'guest_f' ? 0.34 : 0 /* a gown is as wide as a hand hangs far: her arms fall outside it, a little before it */, out = mix(0.085, 0.2, run) + wide;
    a1.set(sg * Math.sin(out) * l.l1 - sg * run * 0.03, -Math.cos(th) * l.l1, -Math.sin(th) * l.l1); a1.x += sg * 0.01 - sg * Math.max(0, sw) * 0.08 * l.l2 * wb; a1.y -= Math.cos(th + el) * l.l2; a1.z -= Math.sin(th + el) * l.l2;
    q1.copy(ch).slerp(O[0], 0.45); a1.applyQuaternion(q1).add(S); pole.set(sg * (0.12 + wide * 2), -0.1, 1).applyQuaternion(ch);
    let flex = 0.1, dev = 0, roll = 0.0, curl = 0.42 + run * 0.45;
    // posed
    if (pw > 0.001) {
      const w = pw * clamp(p[C.lw + k], 0, 1), sc = rig.scale; a2.set(p[C.lx + k] * sc.x, p[C.ly + k] * sc.y, p[C.lz + k] * sc.z); a3.copy(a2).sub(rig.rest[B.chest]).applyQuaternion(ch).add(P[B.chest]); a3.lerp(a2, clamp(p[C.lSpace + k], 0, 1));
      a1.lerp(a3, w); a4.set(p[C.lex + k], p[C.ley + k], p[C.lez + k]).applyQuaternion(ch); pole.lerp(a4, w); flex = mix(flex, p[C.lFlex + k], w); dev = p[C.lDev + k] * w; roll = p[C.lRoll + k] * w; curl = mix(curl, p[C.lCurl + k], w);
    }
    // a lady who waits folds her hands before her waist
    const fw = wide ? (1 - pw) * clamp(1 - wb * 2.5, 0, 1) : 0; if (fw > 0.001) { a3.set(sg * 0.035, side ? 1.045 : 1.03, side ? -0.235 : -0.262).multiply(rig.scale).sub(rig.rest[B.chest]).applyQuaternion(q1).add(P[B.chest]); a1.lerp(a3, fw); a4.set(sg * 0.9, -0.5, 0.35).applyQuaternion(ch); pole.lerp(a4, fw); curl = mix(curl, 0.5, fw); flex = mix(flex, 0.05, fw); roll = mix(roll, 0.75, fw); }
    // torch held low in the left hand
    const tw = side ? 0 : x[M.ltorch]; if (tw > 0.001) { a3.set(-0.2, 1.17 + Math.cos(2 * ph) * 0.008 * wb, -0.3).multiply(rig.scale).sub(rig.rest[B.chest]).applyQuaternion(q1).add(P[B.chest]); a1.lerp(a3, tw); a4.set(-0.5, -0.8, 0.5).applyQuaternion(ch); pole.lerp(a4, tw); curl = mix(curl, 0.85, tw); }
    // or a thumb hooked in the belt
    const bw = side || this.habit !== 2 || this.wk !== 'smg' ? 0 : this.calm * (1 - tw); if (bw > 0.001) { a3.set(-0.165, 1.0, -0.135).multiply(rig.scale).sub(rig.rest[0]).applyQuaternion(O[0]).add(P[0]); a1.lerp(a3, bw); a4.set(-1, -0.25, 0.45).applyQuaternion(ch); pole.lerp(a4, bw); curl = mix(curl, 0.55, bw); flex = mix(flex, 0.45, bw); }
    // on the weapon
    const gw = side ? x[M.gripR] : x[M.gripL], q = q4;
    if (gw > 0.001 && wpn !== 'none') {
      const pist = wpn === 'pistol';
      if (side) { /* the wrist right behind the grip, so the thumb reaches round it */ a4.set(0.08, -0.22, -1).normalize(); a5.set(-1, 0.05, -0.08); a6.set(0, -0.018, this.gun_ === 'uzi' ? 0.027 : 0.016); } else if (pist) { a4.set(0.45, -0.1, -0.9).normalize(); a5.set(0.9, 0.12, 0.4); a6.fromArray(this.spec!.fore); } else { a4.set(0.42, 0.12, -0.9).normalize(); a5.set(0.35, 1, 0.1); a6.fromArray(this.spec!.fore); if (this.gun_ === 'skorpion') { a4.set(0.55, 0.05, -0.8).normalize(); a5.set(0.9, 0.1, 0.45); } }
      a5.addScaledVector(a4, -a5.dot(a4)).normalize(); basisQ(a4, a5, q).multiply(hand.q); q.premultiply(this.WQ);
      a6.addScaledVector(a4, -0.078).addScaledVector(a5, side ? -0.034 : -0.017); a6.applyQuaternion(this.WQ).add(this.W);
      if (side) { const up = pist ? 1 : Math.min(1, x[M.alert] * 2.5); a5.set(mix(0.4, 0.75, up), mix(-0.4, -0.75, up), mix(1, 0.25, up) - 0.1 * x[M.aim]); /* at ease the elbow rests against the ribs */ } else a5.set(-0.35, -1, 0.1); a5.applyQuaternion(ch); a1.lerp(a6, gw); pole.lerp(a5, gw); curl = mix(curl, side ? 0.85 : pist ? 0.8 : 0.72, gw);
    }
    const mine = (this.own?.hands ?? this.holds)?.[side]; if (mine && mine.k > 0.001) { a1.lerp(mine.at, mine.k); a5.set(sg * 0.55, -0.85, 0.3).applyQuaternion(ch); pole.lerp(a5, mine.k); curl = mix(curl, mine.curl, mine.k); }
    reach(l, S, a1, pole, O[l.a], O[l.b], P[l.b], P[l.c]);
    // hand: follows the forearm, turned by the wrist
    q2.setFromAxisAngle(l.dir2, -sg * roll); q3.setFromAxisAngle(hand.across, flex); q2.multiply(q3); if (dev) q2.multiply(q3.setFromAxisAngle(hand.palm, dev * sg)); q2.premultiply(O[l.b]);
    if (tw > 0.001) { eq(-0.13 + x[M.lookPitch] * 0.5, this.wrist ?? x[M.lookYaw] * 0.7, 0, this.TQ); a4.set(0.25, 0.15, -1).normalize(); a5.set(0.95, 0.1, 0.24); a5.addScaledVector(a4, -a5.dot(a4)).normalize(); basisQ(a4, a5, q3).multiply(hand.q); q3.premultiply(this.TQ); q2.slerp(q3, tw); }
    if (gw > 0.001 && wpn !== 'none') q2.slerp(q, gw);
    if (mine && mine.k > 0.001) q2.slerp(basisQ(mine.fwd, mine.palm, q3).multiply(hand.q), mine.k);
    O[l.c].copy(q2); // share the twist with the forearm, so the wrist does not wring
    q3.copy(O[l.b]).invert().multiply(q2); twistOf(q3, l.dir2, 0.45, q1); O[l.b].multiply(q1);
    this.child(l.c + 1, q3.setFromAxisAngle(hand.across, curl * 1.25)); this.curls[side ? 1 : 0] = curl;
  }

  // ---- feet -----------------------------------------------------------------------------------
  /** Where a foot belongs when standing, in the world. */
  private rest(i: number, yaw: number, blade: number, wide: number, out: THREE.Vector3) {
    const s = i ? 1 : -1, r = this.rig, w = 0.105 + wide * 0.05; out.set(s * w * r.scale.x, 0, r.rest[B.footL].z + (i ? 0.17 : -0.17) * blade + (i ? 0.02 : -0.03) * (1 - blade)); return out.applyAxisAngle(Y, yaw).add(this.at.position);
  }
  private footYaw(i: number, yaw: number, blade: number) { return yaw + (i ? -1 : 1) * 0.13 - (i ? 0.5 : 0.05) * blade; }
  private plantAll(yaw: number) { this.feet.forEach((f, i) => { this.rest(i, yaw, this.m.x[M.blade], 0, a1); f.x = a1.x; f.y = a1.y; f.z = a1.z; f.yaw = this.footYaw(i, yaw, 0); f.sw = false; f.pitch = f.lift = 0; }); }

  private gait(dt: number, yaw: number, want: number, sp: number, dx: number, dz: number, run: number, blade: number, crouch: number, pw: number, turned: number) {
    const g = this.at, fs = this.feet, scale = this.rig.scale.y, moving = want > 0.14 || (this.moving && want > 0.08);
    // stride length grows with speed, as people's does
    const side = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) * (1 - run); // sideways: short steps on a wide base, so the legs never cross
    const stride = (1 - 0.52 * side * side) * mix(0.97 + 0.32 * Math.min(sp, 2.6), 1.15 + 0.4 * sp, run) * mix(1, 0.86, crouch * (1 - run)) * scale * (sp < 0.7 ? 0.55 + 0.64 * sp : 1), rate = Math.max(sp, want * 0.6, 0.2) / stride, duty = mix(0.62, 0.38, run);
    if (moving && !this.moving) { // set off on the foot that is behind, or already in the air
      const back = (f: Foot) => (f.x - g.position.x) * dx + (f.z - g.position.z) * dz, i = fs[0].sw ? 0 : fs[1].sw ? 1 : back(fs[0]) < back(fs[1]) - 0.01 ? 0 : back(fs[1]) < back(fs[0]) - 0.01 ? 1 : this.rnd() < 0.5 ? 0 : 1; this.phase = (duty + (fs[i].sw ? fs[i].s : 0) * (1 - duty) + (i ? 0.5 : 0)) % 1;
    }
    this.moving = moving; this.hipLag += (clamp(-turned / Math.max(dt, 1e-3) * 0.05, -0.18, 0.18) - this.hipLag) * (1 - Math.exp(-dt * 8));
    if (moving) this.phase = (this.phase + rate * dt) % 1; this.stepWait -= dt;
    for (let i = 0; i < 2; i++) {
      const f = fs[i], ph = (this.phase + (i ? 0.5 : 0)) % 1;
      if (moving) {
        if (ph >= duty) { const s = (ph - duty) / (1 - duty); if (!f.sw) this.liftOff(f); f.auto = false; f.s = Math.max(f.s, s); f.dur = (1 - duty) / rate; }
        else if (f.sw) { if (f.auto && f.s < 0.9) f.s = Math.min(1, f.s + dt / 0.24); else this.land(f); }
        else if (ph < duty) { const q = ph / duty; f.pitch = mix(f.pitch, q < 0.14 ? -0.3 * (1 - run * 0.8) * (1 - q / 0.14) * Math.min(1, sp / 1.2) : Math.pow(clamp((q - mix(0.55, 0.46, run)) / mix(0.45, 0.54, run), 0, 1), mix(2.8, 1.55, run)) * mix(1, 0.95, run) * Math.min(1, sp / 1.1), 1 - Math.exp(-dt * 40)); f.lift = 0; }
        if (f.sw) { // aim for where the body will be, half a stance ahead
          const left = Math.max(0, 1 - f.s) * f.dur, ahead = sp * (duty / rate) * mix(0.405, 0.36, run) * (sp < 0.6 ? 0.8 : 1); this.rest(i, yaw + turned / Math.max(dt, 1e-3) * left * 0.6, 0, crouch * 0.4 - 0.35 - run * 0.7 + side * side * 2.5, a1); { const jk = (1 - run) * (1 - side); a1.x += (-dz * f.jx + dx * f.jz) * jk; a1.z += (dx * f.jx + dz * f.jz) * jk; }
          a1.x += dx * (sp * left + ahead); a1.z += dz * (sp * left + ahead); this.swing(f, a1, this.footYaw(i, yaw, 0) + (i ? 0.05 : -0.05) + f.ja * (1 - run), mix(0.05, 0.16, run) * Math.min(1, 0.5 + sp * 0.5), mix(0.6, 1.1, run) * Math.min(1, sp / 1.2), mix(-0.3, -0.1, run) * Math.min(1, sp / 1.2));
        }
      } else {
        this.rest(i, yaw, blade, crouch * 0.5, a1); const ty = this.footYaw(i, yaw, blade);
        if (f.sw) { f.auto = true; f.s = Math.min(1, f.s + dt / f.dur); this.swing(f, a1, ty, 0.05, 0.3, -0.05); if (f.s >= 1) this.land(f); }
        else { f.pitch *= Math.exp(-dt * 16); f.lift = 0; const o = fs[1 - i], err = Math.hypot(f.x - a1.x, f.z - a1.z) + Math.abs(wrap(f.yaw - ty)) * 0.2, oe = Math.hypot(o.x - g.position.x, o.z - g.position.z);
          if (!o.sw && this.stepWait <= 0 && err > (pw > 0.6 ? 0.3 : 0.11) && (i === 0 ? true : err >= 0.11) && oe < 3) { const other = this.err(1 - i, yaw, blade, crouch); if (err >= other - 1e-6) { this.liftOff(f); f.dur = clamp(0.24 + err * 0.3, 0.26, 0.42) * (Math.abs(turned) > dt * 2.5 ? 0.75 : 1); f.auto = true; } }
        }
      }
      f.y += (g.position.y - f.y) * (f.sw ? 1 - Math.exp(-dt * 12) : 1 - Math.exp(-dt * 3));
    }
  }
  private err(i: number, yaw: number, blade: number, crouch: number) { const f = this.feet[i]; this.rest(i, yaw, blade, crouch * 0.5, a2); return Math.hypot(f.x - a2.x, f.z - a2.z) + Math.abs(wrap(f.yaw - this.footYaw(i, yaw, blade))) * 0.2; }
  private liftOff(f: Foot) { const c = this.calm, r = () => this.rnd() - 0.5; f.jx = r() * 0.03 * c; f.jz = r() * 0.05 * c - (this.rnd() < 0.06 ? 0.07 * c : 0); f.ja = r() * 0.12 * c; this.gait2 = 0.7 + this.rnd() * 0.6; f.sw = true; f.s = 0; f.fx = f.x; f.fy = f.y; f.fz = f.z; f.fyaw = f.yaw; f.fp = f.pitch; }
  private land(f: Foot) { f.sw = false; f.s = 0; f.auto = false; f.lift = 0; this.footstep = true; this.stepWait = 0.05; }
  private swing(f: Foot, to: THREE.Vector3, yaw: number, lift: number, off: number, toe: number) {
    const s = f.s, e = s * s * (3 - 2 * s) * 0.55 + s * 0.45; // leaves and arrives at body speed, roughly
    f.x = mix(f.fx, to.x, e); f.z = mix(f.fz, to.z, e); f.yaw = f.fyaw + wrap(yaw - f.fyaw) * sstep(0, 0.9, s); f.lift = lift * (Math.sin(Math.PI * Math.pow(s, 0.62)) * 1.15 + 0.3 * s * Math.sin(Math.PI * s)) + 0.012 * Math.sin(Math.PI * s);
    off = Math.max(off, f.fp); f.pitch = s < 0.6 ? mix(off, 0, sstep(0.04, 0.6, s)) : mix(0, toe, sstep(0.6, 1, s));
  }
  /** Ankle position and foot rotation in model space for foot `i`. */
  private ankle(i: number, pw: number, yaw: number, out: THREE.Vector3, q: THREE.Quaternion): number {
    const f = this.feet[i], r = this.rig, g = this.at, k = i ? C.rfx - C.lfx : 0, p = this.pt.x, fw = pw * clamp(p[C.feet], 0, 1), foot = i ? B.footR : B.footL, toe = foot + 1;
    out.set(f.x - g.position.x, f.y - g.position.y + f.lift, f.z - g.position.z).applyAxisAngle(Y, -yaw); let fy = wrap(f.yaw - yaw), pit = f.pitch;
    if (fw > 0.001) { a6.set(p[C.lfx + k] * r.scale.x, p[C.lfy + k], p[C.lfz + k] * r.scale.z); out.lerp(a6, fw); fy = mix(fy, p[C.lfYaw + k], fw); pit = mix(pit, -p[C.lfPitch + k], fw); }
    if (this.duck > 0) out.z += (-0.17 - out.z * 0.55) * this.duck; if (this.heel > 0) { const w = this.heel; out.z += (i ? 0.2 : -0.16) * w; if (i) pit += (1.05 - pit) * w; } // down on the right heel, the left foot flat before him
    // roll over the ball of the foot or on the heel
    const h = r.rest[foot].y, ball = r.rest[toe].z - r.rest[foot].z, heel = 0.05; const pv = pit > 0 ? ball : heel; eq(-pit, fy, 0, q); a6.set(0, h, -pv).applyQuaternion(q); a5.set(0, 0, pv).applyAxisAngle(Y, fy); out.add(a5).add(a6);
    return pit;
  }
  private support(by: number, bx: number, bz: number, pw: number, hq: THREE.Quaternion) {
    let y = by; const l = this.rig.legL, L = (l.l1 + l.l2) * mix(0.992, 0.9972, Math.max(this.calm, this.ease));
    for (let i = 0; i < 2; i++) { const f = this.feet[i]; if (f.sw && pw < 0.5) continue; const pit = this.ankle(i, pw, this.at.rotation.y, a1, q1); void pit; a2.copy(this.rig.off[i ? B.thighR : B.thighL]).applyQuaternion(hq); const h = Math.hypot(bx + a2.x - a1.x, bz + a2.z - a1.z), m = a1.y + Math.sqrt(Math.max(0.01, L * L - h * h)) - a2.y; if (m < y) y = m; }
    // ease into the limit instead of hitting it
    const prev = this.bob || y; return this.first ? y : Math.min(by, prev + (y - prev) * 0.5 + (y < prev ? (y - prev) * 0.2 : 0));
  }
  private leg(i: 0 | 1, pw: number, yaw: number, crouch: number) {
    const { P, O, rig } = this, l = i ? rig.legR : rig.legL, k = i ? C.rKnee - C.lKnee : 0, sg = i ? 1 : -1; this.joint(l.a); const pit = this.ankle(i, pw, yaw, a1, q3);
    pole.set(0, 0, -1).applyQuaternion(q3); pole.y = Math.max(pole.y, -0.2); a2.set(sg * (0.06 + crouch * 0.12 + this.pt.x[C.lKnee + k] * pw), 0.1, -1).applyQuaternion(O[0]); pole.multiplyScalar(0.6).add(a2); if (pw > 0.3 && this.pt.x[C.py] < 0.75 * rig.hipH) pole.y += pw * 0.8;
    if (i) pole.y -= this.heel * 1.1; for (let k = 0; ; k++) { a4.copy(pole); reach(l, P[l.a], a1, a4, O[l.a], O[l.b], P[l.b], P[l.c]); if (!this.own || k > 5 || P[l.b].y > 0.07) break; pole.y += 0.35; } /* a knee stays above the floor */ O[l.c].copy(q3);
    this.child(l.c + 1, eq(this.feet[i].sw ? pit * 0.35 : Math.max(0, pit) * 0.92, 0, 0, q2));
  }

  /** Gun, torch and small props follow the hands. */
  private held(s: CharacterState, pw: number, wpn: string | undefined) {
    const { P, O, rig } = this, x = this.m.x;
    if (this.gun) { this.gun.position.copy(this.W); this.gun.quaternion.copy(this.WQ); }
    if (this.torch) {
      const tw = x[M.ltorch], gl = wpn === 'smg' ? x[M.gripL] : 0, h = rig.handL; this.torch.visible = tw > 0.4 || (gl > 0.6 && !!s.torchOn); this.lens!.visible = this.torch.visible && !!s.torchOn;
      if (this.torch.visible) { a1.copy(h.fwd).multiplyScalar(0.075).addScaledVector(h.palm, 0.03).applyQuaternion(O[B.handL]).add(P[B.handL]); q1.copy(this.TQ); if (gl > 0.001) { a2.fromArray(this.spec!.fore).add(a3.set(0.036, 0.03, -0.02)).applyQuaternion(this.WQ).add(this.W); a1.lerp(a2, sstep(0.3, 0.9, gl)); q1.slerp(this.WQ, sstep(0.3, 0.9, gl)); } this.torch.position.copy(a1); this.torch.quaternion.copy(q1); }
    }
    this.doing = pw > 0.55 ? s.pose : 'stand'; const pr = pw > 0.55 && s.pose !== 'stand' ? PROP[s.pose] : undefined;
    if (pr?.[0] !== this.propName) { this.propName = pr?.[0] ?? null; if (this.prop) { this.group.remove(this.prop); this.prop = null; } if (pr) { this.prop = new THREE.Mesh(gear(pr[0]), this.gm()); this.group.add(this.prop); } }
    if (this.prop && pr) {
      const L = pr[1] === 'L', h = L ? rig.handL : rig.handR, hb = L ? B.handL : B.handR, o = this.prop; o.position.copy(h.fwd).multiplyScalar(0.085).addScaledVector(h.palm, 0.034).applyQuaternion(O[hb]).add(P[hb]);
      const chest = O[B.chest], head = O[B.head];
      switch (pr[0]) {
        case 'glass': o.quaternion.copy(chest).slerp(eq(0, 0, 0, q1), 0.8); o.quaternion.multiply(eq(clamp((o.position.y - 1.42) * 5, 0, 0.8), 0, 0, q1)); break;
        case 'cig': o.position.addScaledVector(a1.copy(h.fwd).applyQuaternion(O[hb]), 0.055); o.quaternion.copy(head).multiply(eq(0.1, 0.25, 0, q1)); break;
        case 'phone': a1.set(0.082, 0.035, -0.035).applyQuaternion(head).add(P[B.head]); o.position.lerp(a1, 0.8); o.quaternion.copy(head).multiply(eq(-1.15, 0, 0, q1)).multiply(eq(0, 0, Math.PI / 2, q2)); break;
        case 'radio': o.quaternion.copy(chest).multiply(eq(0.25, 0.25, -0.1, q1)); break;
        case 'paper': { a1.copy(rig.handR.fwd).multiplyScalar(0.085).addScaledVector(rig.handR.palm, 0.034).applyQuaternion(O[B.handR]).add(P[B.handR]); o.position.lerp(a1, 0.5); o.position.y += 0.07; o.quaternion.copy(chest).multiply(eq(-0.35, 0, 0, q1)); break; }
        case 'board': o.position.y += 0.03; o.position.x += 0.07; o.position.z -= 0.05; o.quaternion.copy(chest).multiply(eq(-1.0, 0.1, 0, q1)); break;
        case 'fork': o.quaternion.copy(O[0]).multiply(eq(-0.2, 0.9 - clamp((o.position.y - 0.85) * 2.2, 0, 0.6), 0, q1)); break;
        case 'binoc': a1.set(0, 0.075, -0.17).applyQuaternion(head).add(P[B.head]); o.position.copy(a1); o.quaternion.copy(head); break;
      }
    }
  }

  private write() {
    const { P, O, rig } = this, e = this.sk.boneMatrices as Float32Array, s = rig.scale;
    for (let i = 0; i < NB; i++) {
      const q = O[i], p = P[i], r = rig.rest[i], o = i * 16, x2 = q.x + q.x, y2 = q.y + q.y, z2 = q.z + q.z, xx = q.x * x2, xy = q.x * y2, xz = q.x * z2, yy = q.y * y2, yz = q.y * z2, zz = q.z * z2, wx = q.w * x2, wy = q.w * y2, wz = q.w * z2;
      const m0 = 1 - yy - zz, m1 = xy + wz, m2 = xz - wy, m4 = xy - wz, m5 = 1 - xx - zz, m6 = yz + wx, m8 = xz + wy, m9 = yz - wx, m10 = 1 - xx - yy;
      e[o] = m0 * s.x; e[o + 1] = m1 * s.x; e[o + 2] = m2 * s.x; e[o + 3] = 0; e[o + 4] = m4 * s.y; e[o + 5] = m5 * s.y; e[o + 6] = m6 * s.y; e[o + 7] = 0; e[o + 8] = m8 * s.z; e[o + 9] = m9 * s.z; e[o + 10] = m10 * s.z; e[o + 11] = 0;
      e[o + 12] = p.x - (m0 * r.x + m4 * r.y + m8 * r.z); e[o + 13] = p.y - (m1 * r.x + m5 * r.y + m9 * r.z); e[o + 14] = p.z - (m2 * r.x + m6 * r.y + m10 * r.z); e[o + 15] = 1;
    }
    if (this.sk.boneTexture) this.sk.boneTexture.needsUpdate = true;
    this.bs.center.copy(P[B.spine]);
  }

  // ---- death ----------------------------------------------------------------------------------
  /** The moment between the hit and the fall: still on his feet, already gone. */
  private dying(dt: number) {
    const m = this.m, T = m.t, choke = this.kind === 'choke'; if (!choke && this.hit.x < 0.5) { this.hitDir = this.left ? -this.deathDir : this.deathDir; this.hit.v += dt * 90; }
    this.alive(dt, { speed: 0, pose: 'stand', lookYaw: m.x[M.lookYaw] * (this.left ? -0.9 : 0.9), lookPitch: choke ? 0.45 : -0.35, alert: m.x[M.alert] * 0.6, aimPitch: 0 }, 1);
    T[M.gripR] = 0; T[M.gripL] = 0; m.x[M.crouch] += dt * (choke ? 4.5 : 3); void T;
  }
  private goLimp() {
    const { P, O, rig } = this, g = this.group, w: THREE.Vector3[] = [], W = (v: THREE.Vector3) => this.toWorld(v.clone());
    const on = (i: number, x: number, y: number, z: number) => W(a1.set(x, y, z).applyQuaternion(O[i]).add(P[i]));
    w[R.head] = on(B.head, 0, 0.1, -0.02); w[R.face] = on(B.head, 0, 0.06, -0.12); w[R.neck] = W(P[B.neck]);
    w[R.shL] = W(P[B.uarmL]); w[R.shR] = W(P[B.uarmR]); w[R.elL] = W(P[B.farmL]); w[R.elR] = W(P[B.farmR]); w[R.wrL] = W(P[B.handL]); w[R.wrR] = W(P[B.handR]);
    w[R.hipL] = W(P[B.thighL]); w[R.hipR] = W(P[B.thighR]); w[R.knL] = W(P[B.shinL]); w[R.knR] = W(P[B.shinR]); w[R.anL] = W(P[B.footL]); w[R.anR] = W(P[B.footR]); w[R.toeL] = W(P[B.toeL]); w[R.toeR] = W(P[B.toeR]);
    const d = (this.doll = new Ragdoll()); d.floor = g.position.y; d.collide = this.collide && ((p, r) => this.collide!(p, r)); const rnd = () => Math.random() * 2 - 1, k = this.kind, a = this.deathDir + g.rotation.y, fx = -Math.sin(a), fz = -Math.cos(a), yaw = g.rotation.y, fwx = -Math.sin(yaw), fwz = -Math.cos(yaw);
    // force of the hit, by height; knees give way; a twist so that no two fall alike
    const F = { head: 1.0, chest: 1.5, choke: 0.35, fall: 2.3 }[k] * (0.8 + Math.random() * 0.4), tw = rnd() * { head: 1.6, chest: 2.6, choke: 0.8, fall: 1.2 }[k], buckle = { head: 1.7, chest: 1.2, choke: 1.1, fall: 0.2 }[k], lead = Math.random() < 0.5 ? 0 : 1, hy = P[0].y + g.position.y, spin = rnd() * 0.5, vx = this.vel.x * (this.left ? -0.8 : 0.8), vz = this.vel.z * 0.8, sag = { head: -0.8, chest: -0.3, choke: -0.6, fall: 0 }[k];
    d.init(w, (i, v) => {
      const p = w[i], h = clamp((p.y - hy + 0.25) / 0.8, 0, 1), top = i === R.head || i === R.face ? (k === 'head' ? 3.2 : 1.2) : 1, rx = p.x - g.position.x, rz = p.z - g.position.z;
      v.set(vx + fx * F * h * top + tw * rz, sag * clamp((p.y - g.position.y) / 0.9, 0, 1), vz + fz * F * h * top - tw * rx);
      if (i === R.knL || i === R.knR) { const b = buckle * ((i === R.knR ? 1 : 0) === lead ? 1.25 : 0.7); v.x += fwx * b; v.z += fwz * b; v.y -= 0.3; } if (i === R.elL || i === R.elR || i === R.wrL || i === R.wrR) { v.x += rnd() * 0.5; v.y += rnd() * 0.4; v.z += rnd() * 0.5; } if (i < 3) { v.x += spin * fwz; v.z -= spin * fwx; }
    });
    const D = (i: number, j: number, lo = 1, hi = 1, s = 1) => { const L = w[i].distanceTo(w[j]); d.dist(i, j, L * lo, L * hi, s); };
    const rd = (i: number, j: number) => rig.rest[i].distanceTo(rig.rest[j]);
    D(R.head, R.neck); D(R.head, R.face); D(R.neck, R.face, 1, 1, 0.9); { // the head lolls but never folds into the chest: limits come from this body's own proportions
      const hd = rig.rest[B.head], sh = rig.rest[B.uarmL], far = (y: number, z: number) => Math.hypot(sh.x, hd.y + y - sh.y, hd.z + z - sh.z), h = far(0.1, -0.02), c = far(0.06, -0.12); for (const q of [R.shL, R.shR]) { d.dist(R.face, q, c * 0.7, c * 1.07, 0.6); d.dist(R.head, q, h * 0.74, h * 1.06, 0.7); }
      const up = w[R.head].distanceTo(w[R.neck]), low = rd(B.neck, B.thighL), back = Math.sqrt(up * up + low * low + 2 * up * low * Math.cos(1.13)); d.dist(R.head, R.hipL, back, 9, 0.9); d.dist(R.head, R.hipR, back, 9, 0.9); // a limp neck gives 65 degrees, no more
    }
    D(R.shL, R.shR); D(R.neck, R.shL); D(R.neck, R.shR); D(R.hipL, R.hipR); const tor = rd(B.uarmL, B.thighL), torX = Math.hypot(tor, rig.rest[B.uarmL].x - rig.rest[B.thighR].x), nh = rd(B.neck, B.thighL);
    d.dist(R.shL, R.hipL, tor * 0.84, tor * 1.02, 0.9); d.dist(R.shR, R.hipR, tor * 0.84, tor * 1.02, 0.9); d.dist(R.shL, R.hipR, torX * 0.88, torX * 1.02, 0.9); d.dist(R.shR, R.hipL, torX * 0.88, torX * 1.02, 0.9); d.dist(R.neck, R.hipL, nh * 0.86, nh * 1.01); d.dist(R.neck, R.hipR, nh * 0.86, nh * 1.01);
    for (const [sh, el, wr, l, osh] of [[R.shL, R.elL, R.wrL, rig.armL, R.shR], [R.shR, R.elR, R.wrR, rig.armR, R.shL]] as const) { d.dist(sh, el, l.l1, l.l1); d.dist(el, wr, l.l2, l.l2); d.dist(sh, wr, 0.2, (l.l1 + l.l2) * 0.985); d.dist(el, osh, 0.34, 9, 0.5); }
    for (const [hp, kn, an, to, l, okn, ohp] of [[R.hipL, R.knL, R.anL, R.toeL, rig.legL, R.knR, R.hipR], [R.hipR, R.knR, R.anR, R.toeR, rig.legR, R.knL, R.hipL]] as const) { d.dist(hp, kn, l.l1, l.l1); d.dist(kn, an, l.l2, l.l2); { const L = d.dist(hp, an, 0.36, (l.l1 + l.l2) * 0.99, 1, 0.5 + Math.random() * 0.3); L.push(L[3]); if (this.sat) L[5] = 0.38; d.legs.push(L); } d.dist(kn, okn, 0.13, 0.62, 0.5); d.dist(kn, ohp, 0.3, 9, 0.6); D(an, to); d.dist(kn, to, l.l2 * 0.98, l.l2 * 1.13, 0.7); const sh = hp === R.hipL ? R.shL : R.shR; d.dist(sh, kn, this.sat ? 0.26 : 0.45, 9, 0.6, this.sat ? 0.3 : 0.7 + Math.random() * 0.13); }
    { const to = k === 'choke' ? a + rnd() * 1.4 : a + rnd() * 0.5; d.topple = [-Math.sin(to), -Math.cos(to)];
      if (this.sat) { // a chair holds the hips: only the trunk goes, and it goes where there is something to lie on, or nothing at all
        const free = (side: number) => { a7.set(g.position.x - fwz * side * 0.5, g.position.y + 0.3, g.position.z + fwx * side * 0.5); const x = a7.x, z = a7.z; this.collide?.(a7, 0.15); return Math.hypot(a7.x - x, a7.z - z) < 0.02; }, side = free(lead ? 1 : -1) ? (lead ? 1 : -1) : lead ? -1 : 1, high = this.table(fwx, fwz), desk = high > 0, bar = high > 0.92 /* a counter as high as his chest only catches his chin: he goes over sideways and hangs there, where one still sees him from outside */; d.seat = desk;
        d.topple = bar ? [fwx * 0.45 - fwz * side, fwz * 0.45 + fwx * side] : desk ? [fwx - fwz * side * 0.5, fwz + fwx * side * 0.5] /* a little askew: nobody sits like that, from behind either */ : [fwx * 0.35 - fwz * side, fwz * 0.35 + fwx * side]; if (this.over) d.topple = this.over; } }
    d.dist(R.anL, R.anR, 0.12, 9, 0.6); if (k === 'choke') d.damp = 2.2;
    this.blendQ = O.map((q) => g.quaternion.clone().multiply(q)); this.rootOff.copy(P[0]); this.toWorld(this.rootOff); d.get(R.hipL, a1); d.get(R.hipR, a2); this.rootOff.sub(a1.add(a2).multiplyScalar(0.5)); this.deathTime = Math.max(this.deathTime, 1e-4); this.limpT = 0; d.pin = this.anchor;
    // hinge axes as posed, in the world
    [B.uarmL, B.uarmR, B.thighL, B.thighR].forEach((b, i) => { const l = [rig.armL, rig.armR, rig.legL, rig.legR][i]; this.hinge[i].set(0, 1, 0).applyQuaternion(q1.copy(O[b]).multiply(q2.copy(l.r1).conjugate())).applyQuaternion(g.quaternion); });
    // the gun leaves his hands
    if (this.gun) { const o = this.drop, held = this.m.x[M.hold] > 0.5; o.on = held || this.wk === 'smg'; if (o.on) { o.p.copy(this.W); this.toWorld(o.p); o.q.copy(g.quaternion).multiply(this.WQ); o.v.set(vx + fx * F * 0.5 + rnd() * 0.5, 0.2, vz + fz * F * 0.5 + rnd() * 0.5); o.w.set(rnd() * 4, rnd() * 3, rnd() * 4); o.rest = false;
      if (!held) { const s = (o.p.x - g.position.x) * fz - (o.p.z - g.position.z) * fx >= 0 ? 1 : -1; o.v.x += fz * s * 0.9; o.v.z -= fx * s * 0.9; o.w.multiplyScalar(0.5); } } } // slung: the strap slips off his shoulder, to the side he does not fall to
    if (this.prop) { this.group.remove(this.prop); this.prop = null; this.propName = null; } if (this.torch) this.torch.visible = false;
  }
  private limpT = 0;
  private limp(dt: number) {
    const d = this.doll!, g = this.group; const jump = a1.copy(g.position).sub(this.lastG); if (!d.pin && jump.length() > 1.5) { d.shift(jump); this.drop.p.add(jump); }
    const same = jump.lengthSq() < 1e-10 && Math.abs(g.rotation.y - this.lastGY) < 1e-6; if (d.asleep && !d.pin && same && this.limpT > 0.3) return; // lying still costs nothing
    this.lastG.copy(g.position); this.lastGY = g.rotation.y; d.floor = g.position.y; this.limpT += dt; d.update(dt);
    const { P, O, rig } = this, gp = (i: number, o: THREE.Vector3) => d.get(i, o); invG.copy(g.quaternion).invert();
    // pelvis from the hips, chest from the shoulders
    gp(R.hipL, a1); gp(R.hipR, a2); const hip = a3.copy(a1).add(a2).multiplyScalar(0.5); a4.subVectors(a2, a1); gp(R.neck, a5); const up = a6.subVectors(a5, hip); basisQ(a4, up, O[0]); // rest basis is x right, y up
    gp(R.shL, a1); gp(R.shR, a2); a4.subVectors(a2, a1); basisQ(a4, up, O[B.chest]); const f = sstep(0, 0.16, this.limpT), bl = (i: number) => { if (f < 1) O[i].slerp(q4.copy(this.blendQ[i]), 1 - f); };
    // hips bend against the thighs
    gp(R.knL, a1); gp(R.knR, a2); a1.add(a2).multiplyScalar(0.5).sub(hip).normalize(); const fw = a4.set(0, 0, -1).applyQuaternion(O[0]), sit = clamp(fw.dot(a1), -0.2, 1); O[0].multiply(eq(sit * 0.32, 0, 0, q1)); O[B.chest].multiply(eq(-sit * 0.22, 0, 0, q1));
    bl(0); bl(B.chest); O[B.spine].copy(O[0]).slerp(O[B.chest], 0.5); P[0].copy(this.rootOff).multiplyScalar(1 - f).add(hip); if (f > 0) P[0].addScaledVector(a4.copy(rig.off[B.thighL]).add(rig.off[B.thighR]).multiplyScalar(-0.5).applyQuaternion(O[0]), f);
    this.joint(B.spine); this.joint(B.chest); this.joint(B.neck);
    gp(R.neck, a1); gp(R.head, a2); gp(R.face, a3); a4.subVectors(a2, a1); a5.subVectors(a3, a2); a6.crossVectors(a5, a4); basisQ(a6, a4, O[B.head]); O[B.head].multiply(eq(-0.12, 0, 0, q1)); bl(B.head); O[B.neck].copy(O[B.chest]).slerp(O[B.head], 0.5); this.joint(B.neck); this.joint(B.head); a2.sub(a1.set(0, 0.1, -0.02).applyQuaternion(O[B.head])); P[B.head].lerp(a2, f); // the skull goes where its mass went
    for (const c of [B.clavL, B.clavR]) { O[c].copy(O[B.chest]); bl(c); this.joint(c); }
    const limbs = [[rig.armL, R.shL, R.elL, R.wrL], [rig.armR, R.shR, R.elR, R.wrR], [rig.legL, R.hipL, R.knL, R.anL], [rig.legR, R.hipR, R.knR, R.anR]] as const;
    limbs.forEach(([l, a, b, c], i) => {
      this.joint(l.a); gp(a, a1); gp(b, a2); gp(c, a3); a4.subVectors(a2, a1).normalize(); a5.subVectors(a3, a2).normalize(); const n = this.hinge[i]; a6.crossVectors(a4, a5); const s = a6.length();
      // a straight limb keeps the hinge it had; a bent one shows it
      const ref = pole.set(i < 2 ? 1 : -1, 0, 0).applyQuaternion(O[i < 2 ? B.chest : 0]); if (i < 2) ref.set(-1, 0, 0).applyQuaternion(O[B.chest]).multiplyScalar(-1); if (s > 0.05) { a6.multiplyScalar(1 / s); if (i >= 2 && a6.dot(ref) < 0) a6.multiplyScalar(-1); n.lerp(a6, Math.min(1, s * 1.5) * 0.4); } else n.lerp(ref, 0.05); n.addScaledVector(a4, -n.dot(a4)); if (n.lengthSq() < 0.05) n.copy(ref).addScaledVector(a4, -ref.dot(a4)); n.normalize();
      limbFrom(l, a4, a5, n, O[l.a], O[l.b]); bl(l.a); bl(l.b); this.joint(l.b); this.joint(l.c);
      if (i < 2) { const h = i ? rig.handR : rig.handL; O[l.c].copy(O[l.b]).multiply(q1.setFromAxisAngle(h.across, 0.15)); bl(l.c); this.child(l.c + 1, q1.setFromAxisAngle(h.across, 0.5)); }
      else { gp(i === 2 ? R.toeL : R.toeR, a1); a1.sub(a3); a2.copy(rig.off[l.c + 1]).normalize(); /* toe direction at rest */ q1.copy(O[l.b]); a4.copy(a2).applyQuaternion(q1); q2.setFromUnitVectors(a4, a1.normalize()); O[l.c].copy(q2).multiply(q1); bl(l.c); this.child(l.c + 1, q1.identity()); }
    });
    // back to model space
    for (let i = 0; i < NB; i++) { P[i].sub(g.position).applyQuaternion(invG); O[i].premultiply(invG); }
    // the skin has thickness the points do not know about: never sink into the floor
    this.dropGun(dt); this.write();
  }
  /** He does not lie on his gun, and it does not lie in a wall: the gun gives way, sideways, while he is still falling. */
  private clearGun(h: number) {
    const o = this.drop, d = this.doll; a2.set(0, 0, -1).applyQuaternion(o.q); if (d) for (const [i, r] of UNDER) {
      d.get(i, a3); a4.copy(a3).sub(o.p); const at = clamp(a4.dot(a2), -0.3, 0.42); a5.copy(o.p).addScaledVector(a2, at).sub(a3); if (Math.abs(a5.y) > 0.4) continue; a5.y = 0; let L = a5.length(); if (L > r) continue; if (L < 0.01) { a5.set(-a2.z, 0, a2.x); L = a5.length() || 1; }
      o.p.addScaledVector(a5, Math.min(r - a5.length(), 0.9 * h) / L); }
    if (this.collide) for (const at of [-0.26, 0.4]) { a3.copy(o.p).addScaledVector(a2, at); a4.copy(a3); this.collide(a4, 0.05); o.p.x += a4.x - a3.x; o.p.z += a4.z - a3.z; }
  }
  /** Nothing of the gun gets through a wall, a desk or a railing: first the grip, seen from his chest, then the barrel and the stock, seen from the grip. */
  private keepGun() {
    const o = this.drop, d = this.doll; if (!this.free || !d) return; d.get(R.neck, a3); let k = this.free(a3, o.p); if (k < 1) o.p.lerpVectors(a3, o.p, Math.max(0, k - 0.06));
    a2.set(0, 0, -1).applyQuaternion(o.q); for (const at of [-0.26, Math.max(0.2, -this.spec!.muzzle[2])]) { a4.copy(o.p).addScaledVector(a2, at); a4.y = Math.max(a4.y, o.p.y) + 0.04; a5.copy(o.p).setY(o.p.y + 0.04); k = this.free(a5, a4); if (k < 1) { a5.subVectors(a4, a5).multiplyScalar(k - 1).setY(0); const L = a5.length(); o.p.add(a5.multiplyScalar(L > 0.001 ? 1 + 0.02 / L : 1)); } }
  }
  private dropGun(dt: number) {
    if (!this.gun) return; const o = this.drop, g = this.group;
    if (!o.on) { const b = this.wk === 'pistol' ? 0 : B.chest, x = this.m.x, r = this.rig, sg = this.left ? -1 : 1; a1.set(x[M.wx] * sg, x[M.wy], x[M.wz]).multiply(r.scale).sub(r.rest[b]).applyQuaternion(this.O[b]).add(this.P[b]); this.gun.position.copy(a1); this.gun.quaternion.copy(this.O[b]).multiply(eq(x[M.wp], x[M.wyaw] * sg, x[M.wr] * sg, q1)); return; }
    if (!o.rest) this.keepGun(); const y0 = (o.rest ? null : this.ground?.(o.p)) ?? g.position.y;
    if (!o.rest) for (let t = Math.min(dt, 0.1); t > 0; t -= 0.01) {
      const h = Math.min(t, 0.01); o.v.y -= 9.81 * h; o.p.addScaledVector(o.v, h); q1.set(o.w.x * h / 2, o.w.y * h / 2, o.w.z * h / 2, 1).normalize(); o.q.premultiply(q1).normalize(); this.clearGun(h);
      if (o.p.y < y0 + 0.024) { o.p.y = y0 + 0.024; o.v.y = Math.abs(o.v.y) > 0.8 ? -o.v.y * 0.25 : 0; o.v.x *= 0.8; o.v.z *= 0.8; o.w.multiplyScalar(0.7);
        // tip over on to its side
        a1.set(1, 0, 0).applyQuaternion(o.q); a2.set(0, a1.y >= 0 ? 1 : -1, 0); q2.setFromUnitVectors(a1, a2); q1.identity().slerp(q2, 1 - Math.exp(-h * 22)); o.q.premultiply(q1); if (o.v.lengthSq() < 0.01 && Math.abs(a1.y) > 0.998 && this.deathTime > 3) { o.rest = true; break; } }
    }
    invG.copy(g.quaternion).invert(); this.gun.position.copy(o.p).sub(g.position).applyQuaternion(invG); this.gun.quaternion.copy(invG).multiply(o.q);
  }
}

function rayCapsule(o: THREE.Vector3, d: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, r: number): number {
  const bax = b.x - a.x, bay = b.y - a.y, baz = b.z - a.z, ox = o.x - a.x, oy = o.y - a.y, oz = o.z - a.z, baba = bax * bax + bay * bay + baz * baz, bard = bax * d.x + bay * d.y + baz * d.z, baoa = bax * ox + bay * oy + baz * oz, rdoa = d.x * ox + d.y * oy + d.z * oz, oaoa = ox * ox + oy * oy + oz * oz;
  const A = baba - bard * bard; let B2 = baba * rdoa - baoa * bard, C2 = baba * oaoa - baoa * baoa - r * r * baba, h = B2 * B2 - A * C2;
  if (h >= 0) { let y = baoa; if (A > 1e-9) { const t = (-B2 - Math.sqrt(h)) / A; y = baoa + t * bard; if (y > 0 && y < baba) return t; } const cx = y <= 0 ? ox : o.x - b.x, cy = y <= 0 ? oy : o.y - b.y, cz = y <= 0 ? oz : o.z - b.z; B2 = d.x * cx + d.y * cy + d.z * cz; C2 = cx * cx + cy * cy + cz * cz - r * r; h = B2 * B2 - C2; if (h > 0) return -B2 - Math.sqrt(h); }
  return -1;
}
void RN; void X; void Z;
