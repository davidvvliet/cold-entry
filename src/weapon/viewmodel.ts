import * as THREE from 'three';
import { setProbe, psMaterial, G, type Probe, type PsMaterial } from '../core/psmaterial';
import { DIM, PistolModel, gunMaterials, partMesh } from './pistolModel';
import { HandMesh, POSES, closeOn, dress, gloveMat, handCapsules, type Dress, pose, sleeveMat, type HandPose } from './hands';
import { T, type Pistol, type PistolContext } from './pistol';
import { Blend, FrameBlend, NOPOSE, Spring, alongFrames, axes, c01, curve, fr, inv, mixFr, mixN, mixPose, mul, sm, type Fr, type Key } from './motion';
import { EMPTY_MOVES, FREEPOSE, BARE, HALF, LOOSE, asKnife, KFREE, KGRIP, KIDLE, KNIFE, KNIFE_MOVES, KPOSE, PISTOL_MOVES, elbowAt, KELBOW, near, type Move, type Way } from './moves';
import { PISTOL_SHOWS } from './show';
import { knifeMaterials, knifeMesh } from './knifeModel';
import { knifeSdf } from './knifeDim';
import { LongView, SHOWS, type Show } from './longView';
import { longMat, roundScale } from './longModel';
import type { GunName, LongGun } from './longgun';

/**
 * The gun and hands as seen. Reads the simulated Pistol and never decides anything: the bore drawn here is the bore that fires.
 * All positions are in camera space (metres, -z ahead) inside `rig`, which `sync` carries to the player's camera so that
 * torches, shadows and muzzle light fall on the gun as they do on the room.
 */
export type ViewAction = 'takedown' | 'throw' | 'interact' | 'interactEnd' | 'holster' | 'draw' | 'drag' | 'dragEnd' | 'inspect' | 'inspectEnd' | 'slash' | 'stab' | 'knifeKill' | 'climb' | 'pick';
/** `long`: a gun taken from a guard, whichever it is */
export type WeaponName = 'pistol' | 'knife' | 'long'; /** or put away, both hands empty */ export type Held = WeaponName | 'none';
/** dur: seconds in all (climb; interact: the hand stays out and works until `interactEnd` or until then). over: through an opening and down the other side. rise: metres the body goes up. edge: where the edge is in the world, in front of the chest. */
export interface ActionOptions { dur?: number; over?: boolean; rise?: number; edge?: THREE.Vector3; /** inspecting: the rare movement, or which of them by name; false: the ordinary look; left out, chance decides */ trick?: boolean | string }
export { KNIFE };
export type ViewContext = PistolContext & { /** m/s, right positive; worked out from `sync` when missing */ strafe?: number };

const D = Math.PI / 180, V = THREE.Vector3, Q = THREE.Quaternion;
// ---------------------------------------------------------------- shapes the hands close on (gun frame, metres)
const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, r: number) => { const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };
const CR = Math.cos(DIM.rake), SR = Math.sin(DIM.rake);
function gunSdf(x: number, y: number, z: number) {
  const gy = y + 0.068, gz = z + 0.0205, u = gy * CR - gz * SR, v = gy * SR + gz * CR; // along and across the grip
  return Math.min(box(x, u, v, 0.0157, 0.047, 0.0252, 0.008), box(x, y + 0.0155, z + 0.072, 0.0112, 0.0088, 0.074, 0.003), box(x, y - 0.0024, z + 0.0725, 0.0113, 0.0098, 0.0725, 0.003), box(x, y + 0.005, z + 0.167, 0.0095, 0.0167, 0.0235, 0.004), box(x, y + 0.0504, z + 0.078, 0.0048, 0.0022, 0.022, 0.0015), box(x, y + 0.037, z + 0.1015, 0.0048, 0.014, 0.003, 0.002), box(x, y, z + 0.283, DIM.canR, DIM.canR, 0.089, DIM.canR - 0.0002));
}
const capSdf = (cs: { a: THREE.Vector3; b: THREE.Vector3; r: number }[], x: number, y: number, z: number) => { let m = 1; for (const { a, b, r } of cs) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, t = c01(((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / (dx * dx + dy * dy + dz * dz)); m = Math.min(m, Math.hypot(x - a.x - dx * t, y - a.y - dy * t, z - a.z - dz * t) - r); } return m; };

// ---------------------------------------------------------------- where the hands go
/** Right hand on the grip (gun frame), solved against the triangles of the frame and grips, not by eye (tools/solve-show.ts grip, trig, pull): web under the tang,
 *  thumb along the left side of the frame, three fingers closed round the front strap, every joint within 1.5 mm of the surface and none in it. Angles in degrees as in `pose`. */
const RIGHT: Fr = { p: new V(0.0041, -0.08552, 0.0603), q: new Q(0.15126, -0.08515, -0.52598, 0.83259).normalize() };
/** first finger: pad on the trigger, trigger home, straight along the frame above the guard */
const R_TRIGGER = [-14, -11.8, 83.3, 40.1].map((a) => a * D), R_PULL = [-13, -11.1, 84.8, 43.1].map((a) => a * D), R_STRAIGHT = [-9.6, -11.1, 44.1, 10.4].map((a) => a * D);
const GRIP = pose([-14, -11.8, 83.3, 40.1], [10.3, 56, 91, 40], [12.7, 58, 78, 40], [11.8, 54, 70, 35], [36.4, 18.9, -12.7, -12.6]);
/** the hand turned round the grip as far as his thumb needs to reach the slide stop (solve-show stop) */
const STOP: Fr = { p: new V(-0.0053, -0.07582, 0.05502), q: new Q(0.14983, -0.11268, -0.61433, 0.76325).normalize() }, STOPPOSE = pose([-8.3, -9.4, 44.1, 11.6], [4.9, 56, 99, 40], [5.2, 64, 90, 41], [4.8, 54, 80, 38], [30.2, 28.3, -17, -13]);
/** on the way there his fingers ease off the grip, the little one off the foot of the magazine */
const T1 = new V(), ACROSSBLADE = new V(0, 1, 0);
const turned = (p: HandPose, k: number, up: number): HandPose => { p[5] -= 7 * D * k; p[9] -= 7 * D * k; p[13] -= 26 * D * k; p[14] -= 26 * D * k; p[17] += D * 5 * k; return p; };
/** left hand wrapped round it (gun frame), its fingers over the other's, its thumb forward under the other one (solve-show support) */
const LEFT: Fr = { p: new V(-0.05921, -0.09302, 0.04553), q: new Q(-0.12311, -0.02347, 0.80854, 0.57494).normalize() };
const SUPPORT = pose([-4.1, 33, 21, 62], [2.7, 32, 48, 62], [9.8, 23, 63, 29], [11.8, 25, 48, 11], [28.2, 18.6, -5.7, -11.9]);
/** Palm over the back of the slide, behind the port, four fingers down its far side and the thumb down the near one (gun frame, slides with it). Solved like the grip, tools/solve-show.ts. */
const OVER: Fr = { p: new V(-0.08987, 0.02534, 0.00193), q: new Q(0.22397, -0.58751, 0.04941, 0.77603) }, OVERPOSE = pose([-12, 54.1, 75.6, 18], [-8.7, 52.9, 74.5, 18.4], [-12.1, 50, 64.8, 15.8], [-9.4, 55.1, 79.2, 29.7], [15.1, 36.4, -14.1, -10.7]);
/** the same hand just above it, fingers opened over the top: it comes down from there and leaves that way */
const ABOVE = mul(fr(-0.014, 0.03, 0.006), OVER), STRETCHED = pose([-5, 36, 34, 16], [-6, 33, 36, 16], [-8, 30, 36, 16], [-9, 30, 38, 18], [34, 20, -2, 6]);
/** and the way there from the grip: beside it, fingers ahead; up on the left, turning in */
/** the first centimetres off the support: forward, out and a little down, so that its fingertips clear the knuckles of the other hand before it goes anywhere */
const OFF: Fr = { p: LEFT.p.clone().add(new V(-0.028, -0.0168, -0.0335)), q: LEFT.q };
const SIDE = mul(fr(-0.08, 0.012, 0.004), LEFT), ACROSS: Fr = { p: new V(-0.135, 0.042, 0.05), q: LEFT.q.clone().slerp(OVER.q, 0.6) };
/** from below round the front of the frame, the slide between thumb and three fingertips ahead of the port, for easing it back a little (gun frame, slides with it) */
const UNDER = fr(-0.026, -0.03, 0.004), NOSE: Fr = { p: new V(-0.06987, -0.0622, -0.10101), q: new Q(-0.52879, 0.00142, 0.84651, 0.06173) }, NOSEPOSE = pose([12.3, 51, 57.9, 14.3], [12, 57.5, 63.4, 15.4], [12.2, 61.3, 59.9, 14.7], [1.6, 47.7, 44.9, 13.5], [50.3, 26.7, 41.4, 48.5]);
/** Magazine held as it is drawn from the pouch and as it is looked at (magazine frame), solved like the grip: base in the palm, first and middle finger
 *  up its front edge, the others on one flat, the thumb along the other, and the count holes at the back left clear. */
const MAGHOLD: Fr = { p: new V(-0.03291, -0.12784, 0.05073), q: new Q(-0.28736, -0.0304, 0.95551, 0.05917).normalize() }; // its foot in the palm, the first finger up its front, the thumb on the left, the others round the right side (solve-show carry)
const MAG = pose([-14.2, 88.5, 16.4, 3.8], [-14.1, 73.1, 46.2, 10.6], [12.4, 79.2, 50.6, 11.9], [18, 88, 51.7, 12.4], [55.4, 31.6, 57.6, 28.2]);
/** open palm under its base, which is how it is driven home: the fingers have to clear the other hand (magazine frame) */
const MAGPUSH = axes(new V(-0.028, -0.127, 0.042), [0.5, 0.06, -0.864], [0.05, -0.996, -0.04]);
const POUCH = fr(-0.13, -0.4, -0.2, -50, 25, 10);

interface Case { o: THREE.Group; p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; t: number; live: boolean }
interface Puff { m: THREE.Mesh; p: THREE.Vector3; v: THREE.Vector3; t: number; life: number; s: number; g: number; a: number }

export class ViewModel {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.012, 8);
  /** a case (or live round) has left the gun: position and velocity in the player camera's space */
  onCase: ((pos: THREE.Vector3, vel: THREE.Vector3, live: boolean, /** a shotgun's */ shell: boolean) => void) | null = null;
  /** something usable is in front of the player */ reach = false;
  /** where the empty hands lie on a rail before him, and how he stood when he laid them there (world) */ rail: { l: THREE.Vector3; r: THREE.Vector3; yaw: number; /** no rail: two palms against something upright that he pushes */ flat?: boolean; /** arms stretched out before him, mm more sleeve */ reach?: number } | null = null; private railAt: { l: THREE.Vector3; r: THREE.Vector3; yaw: number; flat?: boolean; reach?: number } | null = null; private railK = 0; /** the back of a man is within reach of empty hands */ grasp = false;
  /** 0..1 brightness of the muzzle flash this frame, for lighting the world */ flash = 0;
  /** muzzle in the player camera's space */ muzzle = new V(0, 0, -0.6);
  /** walk cycle, radians; a foot falls every PI */ footPhase = 0;
  model = new PistolModel();
  right = new HandMesh(false); left = new HandMesh(true); knife = knifeMesh();
  private rig = new THREE.Group(); private gun = this.model.root; private longs = new Map<GunName, LongView>(); /** the captured gun in the hand, once it is there */ private lv: LongView | null = null; private again = false;
  /** the captured gun, whether in the hand or on the sling; the game sets it */ long: LongGun | null = null; /** out of sight, between putting one weapon away and drawing this one */ onHand: (w: Held) => void = () => {};
  private poses: { grip: HandPose; support: HandPose; over: HandPose; nose: HandPose; mag: HandPose; slap: HandPose; reach: HandPose; book: HandPose; push: HandPose };
  private p: Pistol | null = null; private world: THREE.PerspectiveCamera | null = null; private worldLit = false;
  private time = 0; private act: Act | null = null; private hand: Held = 'pistol'; private want: Held = 'pistol'; /** what he put away */ private kept: WeaponName = 'pistol'; private away = new Spring(23); private backhand = false; private slashT = 9; private from = { x: 0, y: 0, z: 0, yaw: 0, eye: 1.65 }; private press = { l: new Spring(15), r: new Spring(15) }; private gunAt: number[] = STILL; private armed = true; private dragging = false;
  private readyK = new Spring(9); private strideK = new Spring(6); private bareK = [0, 0, 0]; private barePose: HandPose = LOOSE; private down = new Spring(13); private hide = new Spring(11); private wall = new Spring(16); private reachK = new Spring(9); private nb = new Spring(12); private crouch = new Spring(10); private lean = new Spring(12); private strafe = new Spring(9); private kick = new Spring(24); private roll = new Spring(20); private land = new Spring(13); private jolt = new Spring(26); private ix = new Spring(14); private iy = new Spring(14); private foot = new Spring(30); private trig = new Spring(28); private cant = new Spring(11);
  private gunB = new Blend(17); private rollB = new Blend(16, 900); private peekB = new Blend(40); private flyB = new Blend(20, 1500); private looks: Record<string, number> = {}; private lastShow = ''; /** something of a rare movement can be heard: which sound, how loud, how fast */ onShow: (name: string, gain: number, rate: number) => void = () => {};
  /** loose pieces of the gun in such a movement. `was`: as last shown, so that whatever breaks it off finds its way back from there */ private partsB = new Blend(26, 4000); private was: { mag: Fr | null; grip: Fr; less: number; round: Fr | null } = { mag: null, grip: fr(), less: 0, round: null }; private home: { rel: Fr; grip: Fr; pose: HandPose; t: number; far: boolean; less: number; fast: boolean } | null = null; private palm: { rel: Fr; t: number } | null = null; private roundB = new FrameBlend(22); private loose = partMesh('round'); /** seconds at which the knife leaves or meets the hand in the current move; the game makes it heard */ onToss: (caught: boolean) => void = () => {}; private slide = 0; private leftB = new FrameBlend(15); private weaponB = new FrameBlend(17); private rightB = new FrameBlend(17); private gripB = new Blend(20); private carried = true; private poseB = new Blend(17); private magB = new FrameBlend(24);
  private mode = ''; private shots = 0; private ejects = 0; private drops = 0; private wasAir = 0; private lastPos = new V(); private vel = new V(); private hasPos = false;
  private cases: Case[] = []; private freeCases: THREE.Group[] = []; private freeLive: THREE.Group[] = []; private fallMag = partMesh('mag'); private fall: { p: Fr; v: THREE.Vector3; t: number } | null = null;
  private puffs: Puff[] = []; readonly smokeMat: PsMaterial; private smokeT = 0; private breathT = 0; private flashMat: PsMaterial; private flashMesh: THREE.Mesh; private flashT = 9; private flashPow = 0;
  private book = new THREE.Group(); private page: PsMaterial; private bookOn = false; /** both hands on the rungs */ onRungs = false; /** a bar over his head that he hangs from: where each hand goes round it */ bar: { l: THREE.Vector3; r: THREE.Vector3 } | null = null; private barK = 0; /** an iron in the world that the hand on its side takes hold of */ iron: { at: THREE.Vector3; side: 1 | -1; held: boolean; /** something he works in front of him: the rim of a wheel, taken at its side with the thumb up, or the ball of a lever, from below, or a button under his forefinger */ kind?: 'rim' | 'ball' | 'push' } | null = null; private ironK = 0; private bookMats: PsMaterial[] = []; /** pictures made here, not fetched: only this one has them */ private pics: THREE.Texture[] = [];
  private aoL: Float32Array[] = []; private aoR: Record<Held, Float32Array[]>; private aoOn: Held | '' = ''; private near = -1; private mats: PsMaterial[];

  constructor() {
    this.scene.userData.vm = this; // the realistic picture follows gun and hands from here
    this.scene.add(this.rig); this.rig.add(this.gun, this.knife, this.left.group, this.right.group); this.knife.visible = false;
    // close both hands on the real shape, once
    const R = RIGHT, L = LEFT, tmp = new V(), at = (f: Fr, fn: (x: number, y: number, z: number) => number) => (x: number, y: number, z: number) => { tmp.set(x, y, z).applyQuaternion(f.q).add(f.p); return fn(tmp.x, tmp.y, tmp.z); };
    const grip = GRIP.slice();
    const rc = handCapsules(grip, false).map((c) => ({ a: c.a.applyQuaternion(R.q).add(R.p), b: c.b.applyQuaternion(R.q).add(R.p), r: c.r }));
    const held = (x: number, y: number, z: number) => Math.min(gunSdf(x, y, z), capSdf(rc, x, y, z));
    const support = SUPPORT;
    this.poses = { grip, support, over: OVERPOSE, nose: NOSEPOSE, mag: MAG, slap: pose([-4, 6, 8, 5], [0, 5, 9, 6], [4, 6, 11, 7], [10, 7, 14, 8], [58, 6, 8, 6]), reach: pose([-5, 14, 20, 12], [0, 20, 26, 14], [3, 26, 32, 16], [8, 32, 38, 18], [44, 16, 10, 8]), book: pose([-3, -4, 6, 4], [0, -4, 6, 4], [3, -4, 7, 4], [8, -2, 8, 4], [44, 34, 26, 14]), push: pose([-8, 6, 12, 8], [0, 6, 12, 8], [6, 8, 14, 8], [14, 12, 18, 10], [54, 14, 6, 6]) };
    this.right.group.position.copy(R.p); this.right.group.quaternion.copy(R.q); this.right.pose = grip.slice();
    // contact shade, worked out in the held position
    const lc = handCapsules(support, true).map((c) => ({ a: c.a.applyQuaternion(L.q).add(L.p), b: c.b.applyQuaternion(L.q).add(L.p), r: c.r }));
    const occ = (f: Fr, others: (x: number, y: number, z: number) => number) => (p: THREE.Vector3, n: THREE.Vector3) => { const a = p.clone().applyQuaternion(f.q).add(f.p), m = n.clone().applyQuaternion(f.q); let o = 0; for (const [d, w] of [[0.004, 0.5], [0.011, 0.35], [0.024, 0.28]] as const) o += w * c01(1 - others(a.x + m.x * d, a.y + m.y * d, a.z + m.z * d) / d); return Math.max(0.3, 1 - 0.8 * o); };
    this.right.update(true); this.right.shade(occ(R, (x, y, z) => Math.min(gunSdf(x, y, z), capSdf(lc, x, y, z)))); const shades = () => [this.right.mesh, this.right.sleeve].map((m) => (m.geometry.getAttribute('tint').array as Float32Array).slice()), onGun = shades();
    this.right.pose = KPOSE.slice(); this.right.update(true); this.right.shade(occ(KGRIP, knifeSdf)); this.aoR = { pistol: onGun, knife: shades(), long: onGun.map((a) => a.slice().fill(0.94)), none: onGun.map((a) => a.slice().fill(1)) }; this.right.pose = grip.slice(); this.right.update(true);
    this.left.pose = support.slice(); this.left.update(true); this.left.shade(occ(L, held));
    this.aoL = [this.left.mesh, this.left.sleeve].map((m) => (m.geometry.getAttribute('tint').array as Float32Array).slice());

    this.smokeMat = psMaterial({ tex: softDot(), blend: true, light: 'dynamic', opacity: 1, affine: 0 }); this.flashMat = psMaterial({ tex: star(), add: true, light: 'dynamic', glow: 1, affine: 0, double: true });
    const fg = new THREE.BufferGeometry(), fp: number[] = [], fu: number[] = [], fi: number[] = [];
    for (const [w, l, a] of [[0.05, 0.16, 0], [0.05, 0.16, Math.PI / 2]] as const) { const b = fp.length / 3, c = Math.cos(a), s = Math.sin(a); fp.push(-w * c, -w * s, 0.02, w * c, w * s, 0.02, w * c, w * s, -l, -w * c, -w * s, -l); fu.push(0, 0.35, 1, 0.35, 1, 1, 0, 1); fi.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    { const b = fp.length / 3, w = 0.075; fp.push(-w, -w, -0.01, w, -w, -0.01, w, w, -0.01, -w, w, -0.01); fu.push(0, 0, 1, 0, 1, 1, 0, 1); fi.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(fp.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); fg.setAttribute('tint', new THREE.Float32BufferAttribute(Array(fp.length / 3).fill(1), 1)); fg.setIndex(fi);
    this.flashMesh = new THREE.Mesh(fg, this.flashMat); this.flashMesh.visible = false; this.flashMesh.frustumCulled = false; this.gun.add(this.flashMesh);

    this.page = psMaterial({ tex: blank(), light: 'dynamic', affine: 0, glow: GLOW }) /* held close: it can be made out in the dark too */; this.buildBook();
    this.pics = [this.smokeMat, this.flashMat, this.page, this.bookMats[1]].map((m) => m.uniforms.map.value as THREE.Texture);
    this.fallMag.visible = false; this.loose.visible = false; this.rig.add(this.fallMag, this.loose);
    dress('kit');
    this.mats = [...gunMaterials(), ...knifeMaterials(), longMat(), longMat('ferrant'), gloveMat(), sleeveMat(), this.smokeMat, this.page, ...this.bookMats];
    this.setWorldLit(false);
  }

  /** Something strapped round his left forearm, over the sleeve, that he turns towards his eyes: `up` 0..1 how far the arm has come. `fall`: both arms ahead of him in the wind, `pull` 0..1 the right hand on its way to the handle at his side; `risers`: under the canopy, a hand on each side. */
  gauge: { up: number; way: 'read' | 'fall' | 'risers'; pull: number } | null = null; private strapped: THREE.Object3D | null = null; private riser: THREE.Mesh[] = []; /** the red handle in his right fist */ private grip0: THREE.Mesh | null = null;
  /** `o` lies on the arm with +y away from it, +x to the fingers and -z up as he reads it. */
  strap(o: THREE.Object3D, mats: PsMaterial[]) {
    this.strapped?.removeFromParent(); this.strapped = o; this.left.group.add(o); const web = psMaterial({ tex: 'webbing', light: 'dynamic', color: 0x8d927c }); const red = psMaterial({ tex: 'painted_metal_red', light: 'dynamic' }); this.mats.push(...mats, web, red);
    this.grip0?.removeFromParent(); { const g = new THREE.CylinderGeometry(0.009, 0.009, 0.125, 10); g.setAttribute('tint', new THREE.Float32BufferAttribute(Array(g.getAttribute('position').count).fill(1), 1)); const m = this.grip0 = new THREE.Mesh(g, red); m.rotation.z = Math.PI / 2; m.position.set(0, -0.027, -0.072); m.frustumCulled = false; m.visible = false; this.right.group.add(m); }
    this.riser.forEach((m) => m.removeFromParent()); this.riser = [0, 1, 2, 3].map(() => { const g = new THREE.BoxGeometry(0.04, 1, 0.004); g.setAttribute('tint', new THREE.Float32BufferAttribute(Array(g.getAttribute('position').count).fill(1), 1)); const m = new THREE.Mesh(g, web); m.frustumCulled = false; m.visible = false; this.rig.add(m); return m; }); this.setWorldLit(this.worldLit);
  }
  /** light on his hands where the map knows none, out in the air */ light: Probe | null = null;
  private gaugeHand(side: -1 | 1): { f: Fr; pose: HandPose; elbow: THREE.Vector3 } | null {
    const g = this.gauge; if (!g || g.up < 0.001 || (side > 0 && g.way === 'read')) return null; const t = this.time, w = g.way === 'fall' ? 0.004 : 0.0012, sx = Math.sin(t * (g.way === 'fall' ? 23 : 1.6) + side) * w, sy = Math.sin(t * (g.way === 'fall' ? 17 : 1.3)) * w;
    if (g.way === 'read') return { f: axes(new V(0.03 + sx, -0.012 + sy, -0.315), [0.95, 0.2, -0.24], [-0.04, 0.34, 0.94]), pose: LOOSE, elbow: new V(-0.32, -0.27, -0.13) };
    if (g.way === 'risers') return { f: axes(new V(side * (0.205 + sx), 0.045 + sy, -0.33), [side * -0.08, 0.3, -0.95], [side, 0.05, 0.05]), pose: KPOSE, elbow: new V(side * 0.3, -0.3, -0.12) };
    if (side < 0) return { f: axes(new V(-0.085 + sx, -0.058 + sy, -0.38), [0.76, 0.24, -0.6], [-0.02, 0.5, 0.86]), pose: LOOSE, elbow: new V(-0.42, -0.33, -0.12) };
    const out: Fr = axes(new V(0.25 + sx, -0.088 + sy, -0.41), [0.22, 0.16, -0.96], [0.12, 0.97, 0.18]), grab: Fr = axes(new V(0.155, -0.098, -0.3), [-0.78, -0.2, -0.6], [0.3, 0.75, -0.6]), k = sm(g.pull); return { f: mixFr(out, grab, k), pose: mixPose(POSES.open, KPOSE, k), elbow: new V(0.42, -0.3 - 0.04 * k, -0.08) };
  }
  /** The gauge on the sleeve, wherever the forearm goes; and the webbing that runs through his hands under the canopy. */
  private strapping() {
    const o = this.strapped; if (o) { const F = this.left.fore.clone().normalize(), z = new V().crossVectors(UP, F).normalize(), y = new V().crossVectors(F, z); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.clone().negate(), y, z)); o.position.copy(F).multiplyScalar(0.088).addScaledVector(y, 0.0405); }
    if (this.grip0) this.grip0.visible = !!this.gauge && this.gauge.way === 'fall' && this.gauge.pull > 0.6;
    const on = !!this.gauge && this.gauge.way === 'risers' && this.gauge.up > 0.5; this.riser.forEach((m, i) => { m.visible = on; if (!on) return; const left = i < 2, h = left ? this.left : this.right, s = left ? -1 : 1, at = new V(s * 0.002, -0.026, -0.074).applyQuaternion(h.group.quaternion).add(h.group.position), to = i % 2 ? new V(s * 0.3, 0.8, -0.42) : new V(s * 0.13, -0.6, -0.1), d = to.clone().sub(at), l = d.length(); m.scale.y = l; m.position.copy(at).addScaledVector(d, 0.5); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V().crossVectors(d.divideScalar(l), AHEAD).normalize(), d, new V().crossVectors(new V().crossVectors(d, AHEAD).normalize(), d).normalize())); });
  }

  /** Tie the gun to the player's camera for this frame. Call before `update`; lights in the world then light the gun too. */
  sync(cam: THREE.PerspectiveCamera) {
    cam.updateMatrixWorld(); this.world = cam; if (!this.worldLit) this.setWorldLit(true);
    cam.matrixWorld.decompose(this.camera.position, this.camera.quaternion, new V()); this.rig.position.copy(this.camera.position); this.rig.quaternion.copy(this.camera.quaternion);
  }
  private setWorldLit(on: boolean) {
    this.worldLit = on; const none = [0, 1, 2].map(() => new THREE.Color(0, 0, 0));
    for (const m of [...this.mats, this.flashMat]) { m.uniforms.uSpotCol = on ? G.uSpotCol : { value: none }; m.uniforms.uPointCol = on ? G.uPointCol : { value: none[0] }; }
  }

  /** What is in the hand, or being drawn. */
  get weapon(): WeaponName { return this.want === 'none' ? this.kept : this.want; }
  /** Both hands are empty, and up again. */
  get empty(): boolean { return this.hand === 'none' && this.want === 'none' && this.away.x < 0.25; }
  private worn: Dress = 'kit';
  /** What he wears on hands and arms. */
  dress(d: Dress | null) { dress((this.worn = d ?? 'kit')); }
  get clothes(): Dress { return this.worn; }
  /** Puts away whatever he has, or takes it out again; returns the seconds until that is done. */
  stow(on: boolean, instant = false): number { if (on === (this.want === 'none')) return 0; if (on) this.kept = this.weapon; return this.equip(on ? 'none' : this.kept, instant); }
  /** Puts one weapon away and draws the other; returns the seconds until it can be used. `another`: one captured gun for the next. */
  /** He has had the slow first look at his shotgun in this mission. */ shown = false; /** the long gun he is about to draw is the shotgun; the game says so */ heavy = false; private slingT = 0; /** it is laid on the floor, not put on his back */ laying = false;
  private takes(w: Held) { return w === 'long' && this.heavy ? 1 : DRAW[w]; }
  equip(w: Held, instant = false, another = false): number {
    if (!instant && w !== 'long' && this.hand === 'long' && this.want === 'long' && this.lv?.name === 'ferrant' && !this.laying) { const m = this.lv.moves('back'); this.want = w; this.slingT = m.dur; this.act = { k: 'sling', id: 'sling' + (this.actNo ^= 1), m, t: 0, dur: 9, held: 0, o: {} }; return m.dur + 0.1 + DRAW[w]; }
    this.slingT = 0; this.laying = false; if (this.act?.k === 'sling') this.act = null;
    if (instant) { this.again = false; this.want = this.hand = w; this.away.x = this.away.v = 0; this.act = null; for (const b of [this.weaponB, this.leftB, this.rightB]) b.forget(); this.gunB.forget(); this.gripB.forget(); this.poseB.forget(); return 0; }
    if (this.act?.k === 'inspect') this.act = null; if (w === 'long' && this.want === w && this.hand === w && another) { this.again = true; return (1 - this.away.x) * 0.15 + this.takes(w); } if (this.want === w) return this.hand === w ? this.away.x * 0.15 : this.takes(w);
    this.want = w; return this.hand === w ? 0.15 : (1 - this.away.x) * 0.15 + this.takes(w);
  }
  /** Have a captured gun ready, so that picking one up costs nothing. */
  /** guns of his own that he has with him from the start: their realistic shapes are fetched with the mission */ kit: GunName[] = [];
  prepare(n: GunName): LongView { let l = this.longs.get(n); if (!l) { this.longs.set(n, (l = new LongView(n))); l.model.root.visible = false; this.rig.add(l.model.root); } return l; }
  action(name: ViewAction, o: ActionOptions = {}) {
    const a = this.act;
    if (name === 'holster') { this.armed = false; if (a?.k === 'inspect') this.act = null; } else if (name === 'draw') { this.armed = true; if (this.time === 0) this.hide.x = 1; }
    else if (name === 'drag') this.dragging = true; else if (name === 'dragEnd') this.dragging = false;
    else if (name === 'inspectEnd') { if (a?.k === 'inspect') this.act = null; } else if (name === 'interactEnd') { if (a?.k === 'interact') a.held = 0; }
    else {
      let id: string = name, m: Move | null = null; const knife = this.hand === 'knife', none = this.hand === 'none'; const long = this.hand === 'long' ? this.lv : null; if (!knife && (name === 'slash' || name === 'stab' || name === 'knifeKill')) return;
      if (name === 'slash') { this.backhand = this.slashT < 0.95 && !this.backhand; this.slashT = 0; id = this.backhand ? 'slashB' : 'slashA'; m = KNIFE_MOVES[id]; } else if (name === 'inspect') { const rare = o.trick === undefined || o.trick === true ? (o.trick ?? this.trick(long ? long.name : this.hand)) : o.trick, show = !knife && !none && rare ? this.showFor(rare) : null; id = none ? 'inspectHands' : knife ? (rare ? 'trickKnife' : 'inspectKnife') : show ?? (long?.name === 'ferrant' ? 'calm' : long ? 'inspectLong' : 'inspectPistol'); m = none ? EMPTY_MOVES.look : knife ? KNIFE_MOVES[id] : long ? long.moves(show ?? 'inspect') : show ? PISTOL_SHOWS[show] : PISTOL_MOVES[id]; } else if (name === 'stab' || name === 'knifeKill') m = KNIFE_MOVES[name];
      if (name === 'climb') { const c = this.world ?? this.camera; e2.setFromQuaternion(c.quaternion, 'YXZ'); Object.assign(this.from, { x: c.position.x, y: c.position.y, z: c.position.z, yaw: e2.y, eye: mixN(1.65, 0.78, sm(this.crouch.x)) }); }
      this.act = { k: name, id: id + (this.actNo ^= 1), m, t: 0, dur: m?.dur ?? (name === 'climb' ? climbTimes(o).end : ACT[name as 'throw'].dur), held: name === 'interact' && o.dur ? Math.max(0, o.dur - 0.5) : 0, o, off: name === 'climb' && (this.act?.k === 'inspect' || this.hand === 'none' && this.left.group.position.y >= -0.36) && this.left.group.visible ? [{ p: this.left.group.position.clone(), q: this.left.group.quaternion.clone() }, this.left.pose.slice()] : name === 'climb' && this.hand === 'none' && this.left.group.position.y < -0.36 ? [{ p: new V(-0.16, -0.33, -0.29), q: this.left.group.quaternion.clone() }, LOOSE] /* from just below the picture, where nobody sees it get */ : undefined };
    }
  }
  /** One look at the knife in three is the throw, one at a gun in four something rare: by chance, but never twice running and never missing too long. Counted for each weapon. */
  private trick(w: string): boolean { const n = this.looks[w] ?? 0, k = w === 'knife'; this.looks[w] = n + 1; if (n > 0 && (n >= (k ? 4 : 5) || Math.random() < (k ? 0.42 : 0.29))) { this.looks[w] = 0; return true; } return false; }
  /** Which of the pistol's rare movements: not the same twice running where both are possible, and only what this gun, as it is now, allows. */
  private showFor(rare: true | string): string | null {
    const p = this.p, can = !!p && p.suppressor !== 'none', round = !!p && p.chamber === 'live' && !!p.magIn && !p.jam && !p.locked && !p.lockOn && p.slide === 0, may: string[] = this.hand === 'long' ? (this.lv && this.long ? this.lv.shows(this.long) : []) : [...(round ? ['catch'] : []), ...(can ? ['can'] : [])];
    const n = typeof rare === 'string' ? may.find((x) => x === rare) : may.find((x) => x !== this.lastShow && (may.length < 2 || this.lastShow || Math.random() < 0.5)) ?? may[0]; return n ? (this.lastShow = n) : null;
  }
  private actNo = 0;
  /** the realistic picture, whose film takes most of the glare away by itself */ film = false;
  /** Under a lamp or in the flash of a shot the page would burn white and the ink with it: the paper takes only as much light as one can read by. Works through its colour, so in both pictures alike. */
  private shade(p: Probe) {
    const n = this.camera.getWorldDirection(new V()).negate(), lum = (c: THREE.Color) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11, q = G.uPointCol.value as THREE.Color, d = (G.uPointPos.value as THREE.Vector3).clone().sub(this.camera.position), D = d.length(), f = 1 - Math.min(1, D / G.uPointRange.value);
    const L = lum(p.amb) * (0.72 + 0.28 * n.y) + lum(p.key) * Math.pow(n.dot(p.dir) * 0.5 + 0.5, 1.8) + lum(G.uFlash.value as THREE.Color) * p.flash * 0.7 + (this.worldLit ? lum(q) * f * f * (Math.max(0, n.dot(d) / Math.max(D, 0.01)) * 0.8 + 0.2) : 0); this.page.uniforms.uColor.value.setScalar(Math.pow(Math.min(1, READ / (L * (1 - GLOW) + GLOW)), this.film ? 0.35 : 1));
  }
  setNotebook(tex: THREE.Texture | null) { this.bookOn = !!tex; if (tex && this.page.uniforms.map.value !== tex) { this.page.uniforms.map.value = tex; (this.page.userData.ps as { tex: unknown }).tex = tex; /* the realistic picture goes by this one */ } }

  /** Where the gun visibly points, as a ray for the game's bullet. */
  boreWorld(playerCamera: THREE.Camera): { origin: THREE.Vector3; dir: THREE.Vector3 } {
    playerCamera.updateMatrixWorld(); const a = this.p?.aimOffset ?? { pitch: 0, yaw: 0 }, q = playerCamera.getWorldQuaternion(new Q());
    return { origin: playerCamera.getWorldPosition(new V()), dir: new V(-Math.sin(a.yaw) * Math.cos(a.pitch), Math.sin(a.pitch), -Math.cos(a.yaw) * Math.cos(a.pitch)).applyQuaternion(q).normalize() };
  }

  update(dt: number, pistol: Pistol, ctx: ViewContext, probe: Probe): void {
    const inLong = this.hand === 'long' ? this.long : null, p: Pistol = inLong ?? pistol, L0 = (this.lv = inLong ? this.prepare(inLong.name) : null);
    for (const l of this.longs.values()) if (l !== this.lv) l.model.root.visible = false;
    dt = Math.min(Math.max(dt, 0), 0.05); this.time += dt; const fresh = this.p !== p; this.p = p; this.slashT += dt;
    if (fresh) { this.shots = p.shots; this.ejects = p.ejects; this.drops = p.dropped; }
    // a checkpoint wound the gun back
    if (p.shots < this.shots) this.shots = p.shots; if (p.ejects < this.ejects) this.ejects = p.ejects; if (p.dropped < this.drops) this.drops = p.dropped;
    setProbe(this.mats, this.light ?? probe);
    if (this.nb.x > 0.01) this.shade(this.light ?? probe);
    const ads = p.ads, hip = 1 - ads;

    // The world camera is wider than this one: angles are redrawn so the gun covers the very pixel the bullet will hit.
    const vf = mixN(50, 30, ads); this.camera.fov = vf; this.camera.updateProjectionMatrix();
    const wf = this.world ? this.world.fov : 72 * (1 - 0.2 * ads), zoom = Math.tan(vf * D / 2) / Math.tan(wf * D / 2);
    const ao = p.aimOffset, aimAt = (yaw: number, pitch: number) => new V(-Math.tan(yaw) * zoom, Math.tan(pitch) / Math.cos(yaw) * zoom, -1).normalize(), dir = aimAt(ao.yaw, ao.pitch);

    // movement felt through the arms
    if (this.world && dt > 0) { const w = this.camera.position; if (this.hasPos && this.lastPos.distanceTo(w) < 1) this.vel.lerp(w.clone().sub(this.lastPos).divideScalar(dt).applyQuaternion(this.camera.quaternion.clone().invert()), 1 - Math.exp(-dt * 14)); else this.vel.set(0, 0, 0); this.lastPos.copy(w); this.hasPos = true; }
    const strafe = this.strafe.to(Math.max(-1, Math.min(1, (ctx.strafe ?? this.vel.x) / 4.5)), dt), f = this.footPhase = p.footPhase, mo = p.motion;
    if (this.wasAir > 0.35 && ctx.grounded) { this.land.v -= 0.75 * Math.min(1, this.wasAir); this.wasAir = 0; } if (!ctx.grounded) this.wasAir = Math.max(this.wasAir, p.air); 
    const land = this.land.to(0, dt), crouch = this.crouch.to(+ctx.crouched, dt), lean = this.lean.to(ctx.lean, dt), t = this.time;
    // one weapon goes down out of sight, the other comes up from there
    const climbing = this.onRungs || !!this.iron || !!this.bar || (this.act?.k === 'climb' && this.act.t < climbTimes(this.act.o).back); this.slingT = Math.max(0, this.slingT - dt); let away = this.away.to(this.slingT <= 0 && this.hand !== this.want || this.again || climbing ? 1 : 0, dt);
    if ((this.hand !== this.want || this.again) && away > 0.86 && (this.right.group.position.y < -0.24 || away > 0.97)) { this.hand = this.want; this.again = false; this.onHand(this.hand); if (this.act?.k !== 'climb') this.enter(); this.update(0, pistol, ctx, probe); return; }
    const none = this.hand === 'none', knife = none || this.hand === 'knife'; // empty hands move as the one with the knife and the free one beside it
    const down = this.down.to((ctx.busy && !knife && !this.act && !this.bookOn) || this.dragging ? 1 : 0, dt), hide = this.hide.to(this.armed && !this.bookOn ? 0 : 1, dt), wall = this.wall.to(ctx.busy || knife ? 0 : p.lower, dt), nb = this.nb.to(+this.bookOn, dt);

    // new shots
    while (this.shots < p.shots) { this.shots++; const lk = p.lockOn ? 0.6 : 1; this.kick.v += 0.95 * lk * (L0?.name === 'ferrant' ? 0 /* its own blow, see LongGun.struck */ : L0?.feel.kick ?? 1); this.roll.v += ((this.shots & 1 ? 1 : -1) * 1.5 + 0.9 * (Math.random() - 0.5)) * (L0?.feel.twist ?? 1); const bare = !p.suppressed; this.flashT = 0; this.flashPow = L0?.name === 'ferrant' ? L0.feel.flash : L0 ? L0.feel.flash * (0.8 + Math.random() * 0.4) : p.suppressor === 'none' ? 1 : bare ? 0.8 : p.lastPop ? 0.2 : 0; this.flashMesh.rotation.z = Math.random() * 6; this.puff(4 + (bare ? 4 : 0), bare ? 1.5 : 1); if (!p.lockOn) this.jolt.v += 0.35 * (L0?.feel.twist ?? 1); }
    const kick = this.kick.to(0, dt) + (L0 ? p.shove * L0.feel.kick * SHOVE : 0), roll = this.roll.to(0, dt), jolt = this.jolt.to(0, dt);
    const lx = this.ix.to(p.lagX, dt), ly = this.iy.to(p.lagY, dt);

    // something is wrong: he tips the port up to see it
    const cant = this.cant.to(!knife && !p.action && !this.act && (p.jam === 'stovepipe' || p.jam === 'ftf') ? 1 : !p.action && p.locked ? 0.4 : 0, dt) * (1 - 0.6 * ads);
    // -------- the action being performed
    const a = knife ? null : p.action; if (this.act?.k === 'inspect' && (a || p.ads > 0.15 && !knife || kick > 0.002)) this.act = null; // work comes first
    if (this.act?.k === 'drawn' && this.act.id.startsWith('first') && this.act.t > 0.8 && (a || p.ads > 0.15 || kick > 0.002 || ctx.speed > 2.4)) this.act = null; // nothing keeps him from what he has to do
    if (this.act) this.pace(this.act, dt); const va = this.act; away = this.away.x;
    const cur = va ? 'v' + va.id + (va.k === 'climb' && va.m ? '+' : '') : a ? (a.kind === 'reload' || a.kind === 'magcheck' ? 'mag' : a.kind) : this.dragging ? 'drag' : this.bookOn ? 'book' : this.iron ? 'iron' : '';
    const staged = inLong && (va?.k === 'inspect' || va?.k === 'drawn') && va.id.slice(0, -1) in SHOWS ? L0!.staged(inLong, va.id.slice(0, -1) as Show, va.t) : null; // a rare look at a long gun
    const vt = va ? va.k === 'climb' ? va.t - climbTimes(va.o).back : va.t : 0;
    const g = staged ? L0!.track(staged) : a && !va ? (inLong ? L0!.track(inLong) : gunTrack(p)) : va?.m?.gun ? curve(vt, va.m.gun) : va && !va.m && va.k !== 'climb' ? curve(va.t, knife && va.k === 'takedown' ? ASIDE : ACT[va.k as 'throw'].gun) : va?.k === 'climb' && !va.m && L0 ? this.gunAt /* it goes down from where it is, not back to the hip as well */ : STILL;
    const cut = cur !== this.mode; this.mode = cur; if (cut) this.gunB.cut(g); const o = (this.gunAt = this.gunB.run(g, dt));

    // -------- gun
    const bx = (Math.sin(f) * 0.9 * mo) * hip, by = (-Math.abs(Math.cos(f)) * 0.9 + 0.45) * mo * hip, breathe = Math.sin(t * 1.55) * 0.1 * hip;
    const HP = L0 ? L0.hip : HIP, pos = new V(
      HP.x + (o[0] + bx - strafe * 0.9 * hip - crouch * 0.9 * hip - cant * 2 * hip + wall * -1.5 + down * 1.5 + hide * 4) / 100 + lx * 0.32 * hip,
      HP.y + (o[1] + by + breathe - p.air * 0.8 * hip + cant * 1.3 * hip + wall * -1.6 - down * 7 - hide * 26) / 100 + land * 0.32 * (0.35 + 0.65 * hip) - ly * 0.25 * hip,
      HP.z + (o[2] + kick * 100 + wall * 8 + down * 1.5 + hide * 6 + mo * 0.8 * hip) / 100);
    const aimPt = dir.clone().multiplyScalar(14), look = lookQ(aimPt.clone().sub(pos)), hipF: Fr = { p: pos, q: look };
    // sights: the gun turns about the eye, so the notch and blade stay lined up wherever the bore goes
    const qA = lookQ(dir), eye = 0.262, adsF: Fr = L0 ? L0.aimed(qA, kick * 0.8 + o[2] / 100) : { p: new V(0, -DIM.sightY, -DIM.rearSightZ - eye + kick * 0.8 + o[2] / 100).applyQuaternion(qA), q: qA };
    const e = ads * (1 - c01(hide)) * (1 - c01(down)), base: Fr = { p: hipF.p.clone().lerp(adsF.p, e), q: hipF.q.clone().slerp(adsF.q, e) };
    base.p.y -= Math.sin(e * Math.PI) * 0.006; // the gun rises into the line of sight, never straight across
    const extra = new THREE.Euler((o[3] + wall * 34 - down * 26 - hide * 34) * D, (o[4] + down * 16 + cant * 7 + wall * 9 + hide * 10) * D, (o[5] + (L0 ? L0.feel.roll : -3.5) * hip * (1 - crouch * 0.4) - crouch * 7 * hip - lean * 7 * hip - strafe * 2.6 * hip + roll * 22 * (0.4 + 0.6 * hip) + jolt * 8 + cant * 21) * D, 'YXZ');
    base.q.multiply(new Q().setFromEuler(extra)); 
    // -------- the knife rests differently, but follows the same body
    if (none) { const k = this.act?.k, up = this.grasp || k === 'takedown' || this.dragging; this.bareK = [sm(c01(this.readyK.to(up ? 1 : 0, dt))), c01(this.strideK.to(up || ctx.crouched ? 0 : c01((ctx.speed - 2.8) / 1.2), dt)), Math.sin(f)]; this.barePose = mixPose(LOOSE, HALF, this.bareK[0]); }
    if (knife) { const REST = none ? asKnife(this.bare(0)) : KIDLE, mo = none ? p.motion * 0.35 : p.motion;
      const step = Math.sin(f) * mo, fall = -Math.abs(Math.cos(f)) * mo, run = c01((ctx.speed - 2.6) / 1.6) * mo;
      base.p.set(REST.p.x + (o[0] + step * 1.1 + run * 1.2 - strafe * 1.1 - crouch * 1.2 + down * 1.5 + hide * 4) / 100 + lx * 0.36, REST.p.y + (o[1] + fall * 1.3 + 0.55 * mo + breathe * 1.3 - p.air * 0.9 - run * 0.8 - crouch * 0.5 - down * 8 - hide * 26) / 100 + land * 0.34 - ly * 0.28, REST.p.z + (o[2] + mo * 0.9 + run * 1.6 * Math.cos(f) + down * 2 + hide * 6) / 100);
      base.q.copy(lookQ(dir)).multiply(E.setFromEuler(eul.set((o[3] + fall * 2.5 - run * 7 - down * 30 - hide * 34 - land * 60) * D, (o[4] + step * 2.2 + down * 12 + hide * 10) * D, (o[5] - lean * 8 - strafe * 4 - crouch * 9 + step * 1.5) * D, 'YXZ'))).multiply(REST.q);
    }
    if (away > 0) { base.p.y -= away * 0.3; base.p.z += away * 0.05; base.p.x += away * 0.03; base.q.premultiply(E.setFromEuler(eul.set(-away * 34 * D, away * 10 * D, 0, 'YXZ'))); }
    const rest0: Fr = { p: base.p.clone(), q: base.q.clone() }, weapon = this.weaponB, wt = va?.m?.weapon ? alongFrames(vt, va.m.weapon(base)).f : base; if (cut) weapon.cut(wt); const hold: Fr = weapon.run(wt, dt); base.p.copy(hold.p); base.q.copy(hold.q);
    const rollT = [va?.m?.roll ? curve(vt, va.m.roll)[0] : 0], still = !p.locked && !p.jam && !p.lockOn && !a && p.slide === 0, peekT = [va?.m?.peek && still ? curve(vt, va.m.peek)[0] : 0]; if (cut) { this.rollB.unwind().cut(rollT); this.peekB.cut(peekT); }
    const turn = this.rollB.run(rollT, dt)[0] * D, peek = this.peekB.run(peekT, dt)[0]; this.slide = Math.max(p.slide, c01(peek));
    const show = va?.m?.parts?.(vt, base, rest0) ?? null, pt = [show?.safety ?? 0, show?.can ?? 0]; if (cut) this.partsB.cut(pt); const [safety, canTurn] = this.partsB.run(pt, dt);
    if (va?.m?.sounds && dt > 0) for (const [at, name, gain, rate = 1] of va.m.sounds) if (vt >= at && vt - dt < at) this.onShow(name, gain, rate); if (turn) base.q.multiply(E.setFromAxisAngle(AHEAD, turn));
    const node = knife ? this.knife : L0 ? L0.model.root : this.gun; node.position.copy(base.p); node.quaternion.copy(base.q);
    { const air = va?.m?.fly?.find((q) => vt > q[0] && vt < q[1]), u = air ? (vt - air[0]) / (air[1] - air[0]) : 0, to = air ? [4 * air[2] * u * (1 - u), -360 * air[3] * u] : [0, 0]; if (cut) this.flyB.unwind().cut(to); const [up, over] = this.flyB.run(to, dt);
      if (va?.m?.fly && dt > 0) for (const q of va.m.fly) for (const k of [0, 1]) if (vt >= q[k] && vt - dt < q[k]) this.onToss(k === 1);
      if (knife && (up || over)) { /* about its balance, just behind the guard, tip first */ const mid = T1.set(0, 0, 0.01).applyQuaternion(node.quaternion); node.position.add(mid); node.quaternion.multiply(E.setFromAxisAngle(ACROSSBLADE, -over * D)); node.position.sub(mid.set(0, 0, 0.01).applyQuaternion(node.quaternion)); node.position.y += up; } }
    const seen = this.hide.x < 0.97 || this.armed; this.gun.visible = seen && !knife && !L0; this.knife.visible = seen && knife && !none && !(away > 0.9 && (this.iron || this.bar)) /* the long blade would still stand up into the picture */; if (L0) L0.model.root.visible = seen;

    // -------- moving parts
    if (inLong) { L0!.parts(staged ?? inLong, dt); if (L0!.name === 'ferrant') L0!.model.hang(dt, new V(0, -1, 0).applyQuaternion(E.copy(base.q).invert()), base.p); } const m = this.model; m.setSlide(this.slide); m.setHammer(p.hammer); m.setTrigger(p.trigger); m.setLock(p.lockOn ? 1 : 0); m.setSlideStop(p.locked ? 1 : 0); m.parts.can.visible = p.suppressor !== 'none';
    m.setSafety(c01(safety)); m.parts.can.rotation.z = canTurn * D; const less = show?.less ?? this.home?.less ?? 0; m.setMag(p.magIn !== null ? Math.max(0, p.magIn - less) : p.hand); m.setChamber(show?.round && this.slide > 0.6 ? null : p.chamber === 'live' || p.chamber === 'dud' ? 'live' : p.chamber === 'case' ? 'case' : null);
    const br = m.parts.round, bc = m.parts.case, sz = this.slide * DIM.slideTravel;
    if (p.jam === 'ftf') { const s = p.ftfStage; br.position.set(0.0014, -0.0085, -0.0655 + sz - 0.001); br.rotation.set((50 - s * 7) * D, 0.06, 0); }
    else { br.position.set(0, 0, -0.0668 + sz); br.rotation.set(0, 0, 0); }
    if (p.jam === 'stovepipe') { bc.position.set(0.0035, 0.0045, -0.0815); bc.rotation.set(1.22, 0.1, -0.42); } else { bc.position.set(0, 0, -0.066 + sz); bc.rotation.set(0, 0, 0); }

    // -------- magazine in the hand
    const seat: Fr = L0 ? { p: L0.model.mouth.clone(), q: new Q() } : { p: new V(...DIM.magTop), q: new Q().setFromAxisAngle(new V(1, 0, 0), -DIM.rake) }, drop = (d: number, tilt = 0): Fr => mul(base, mul(mul(seat, fr(0, -d, 0)), fr(0, 0, 0, tilt, 0, tilt * 0.4)));
    let magF = drop(0); const mt = a && (a.kind === 'reload' || a.kind === 'magcheck' || a.kind === 'reloadEmpty') ? this.magTrack(p, drop, base) : null; if (mt) magF = mt;
    if (inLong) magF = L0!.magazine(staged ?? inLong, base, this.time); const offGun: Fr | null = show?.mag ?? (staged && staged.magIn === null && inLong!.magIn !== null ? mul(inv(base), magF) : null);
    if (show?.mag) { magF = mul(base, show.mag); this.home = null; } else if (cut && this.was.mag && !mt && !staged) { // broken off with the magazine out: up under the grip and in, the hand still on it
      const rel = this.was.mag, d = rel.p.distanceTo(seat.p); if (d > 0.002) this.home = { rel, grip: this.was.grip, pose: this.left.pose.slice(), t: 0, far: d > 0.1, less: this.was.less, fast: va?.k === 'climb' }; } if (mt || staged || inLong && a && a.t > 0.3) this.home = null;
    if (this.home) { const h = this.home; h.t += dt; const q = h.fast && h.far ? 0.62 : 1, end = (h.far ? 0.26 : 0.12) * q; magF = mul(base, alongFrames(h.t, [[0, h.rel, NOPOSE], ...(h.far ? [[0.15 * q, L0 ? L0.below : mul(seat, fr(0, -0.108, 0)), NOPOSE]] as Key[] : []), [end, seat, NOPOSE]]).f); if (h.t > (h.fast ? 0.34 : end)) this.home = null; }
    if (cut && (cur === 'mag' || this.modeWas === 'mag')) this.magB.cut(magF); magF = this.magB.run(magF, dt); const rel = mul(inv(base), magF), mg = L0 ? L0.model.mag : m.parts.mag; mg.position.copy(rel.p); mg.quaternion.copy(rel.q); this.modeWas = cur;

    // -------- left hand
    const P = this.poses, rest: Fr = knife ? this.free(f, mo, breathe, lx, ly, land, hide, down) : mul(base, L0 ? L0.rest()[0] : LEFT), sup: Fr = rest, supP = none ? this.barePose : knife ? FREEPOSE : L0 ? L0.rest()[1] : P.support, keys = this.leftKeys(p, base, sup, supP, magF, knife); let n1 = m.parts.nextRound; n1.position.set(0, -0.004, 0.0145);
    const rk = this.reachK.to(this.reach && !none && !a && !this.act && !this.bookOn && !this.dragging ? 1 : 0, dt);
    let L: Fr, lp: HandPose;
    const way = staged ? L0!.solved(staged, base, magF) : a && L0 && !knife && !this.act && this.long ? L0.solved(this.long, base, magF) : null;
    if (way) { L = way.f; lp = way.pose; } else if (keys) { const r = alongFrames(keys.t, keys.k); L = r.f; lp = r.pose; } else {
      const k = sm(rk) * (1 - 0.35 * ads); L = sup; lp = supP;
      if (k > 0.001) { const w = axes(new V(-0.118, -0.128 + Math.sin(t * 2.1) * 0.0015, -0.335), [0.26, 0.34, -0.9], [-0.42, 0.78, 0.3]); L = { p: sup.p.clone().lerp(w.p, k), q: sup.q.clone().slerp(w.q, k) }; lp = mixPose(supP, P.reach, k); }
      if (hide > 0.001) { L = { p: L.p.clone(), q: L.q.clone() }; if (nb > 0.001) { const w = this.bookHand(nb); L.p.lerp(w.p, sm(nb)); L.q.slerp(w.q, sm(nb)); lp = mixPose(lp, P.book, sm(nb)); } }
    }
    if (a?.kind === 'slidelock' && !L0) { const k = Math.exp(-(((a.t - T.lock.flip) / 0.07) ** 2)); lp = lp.slice(); lp[16] -= 0.12 * k; lp[17] += 0.22 * k; lp[18] += 0.2 * k; }
    { this.ironK = this.iron ? Math.min(1, this.ironK + dt / 0.26) : 0; const h = this.iron?.side === -1 ? this.onIron(-1) : null; if (h) { L = h.f; lp = h.pose; } }
    this.barK = this.bar ? Math.min(1, this.barK + dt / 0.22) : 0; const barL = this.onBar(-1), barR = this.onBar(1); if (barL) { L = barL.f; lp = barL.pose; } const gl = this.gaugeHand(-1), gr = this.gaugeHand(1), gk0 = sm(this.gauge?.up ?? 0);
    if (none && this.rail && !va && !this.grasp && away < 0.05) { if (this.railK === 0 || this.railAt === this.rail) { this.railAt = this.rail; this.railK = Math.min(1, this.railK + dt / 0.62); } else this.railK = Math.max(0, this.railK - dt / 0.5); } else this.railK = none ? Math.max(0, this.railK - dt / 0.5) : 0; const railing = this.railK > 0 && !!this.railAt, onRail = railing ? sm(Math.min(1, this.railK / 0.7)) : 0, over = railing ? 1 - sm(Math.max(0, (this.railK - 0.45) / 0.55)) : 0, railPose = this.railAt?.flat ? EDGEOPEN : over > 0 ? mixPose(RAIL, RAILOPEN, Math.sqrt(over)) : RAIL, railL = onRail ? this.onRail(-1, over) : null, railR = onRail ? this.onRail(1, over) : null; if (railL) { L = mixFr(L, railL.f, onRail); lp = mixPose(lp, railPose, onRail); }
    if (cut && va?.k === 'climb' && va.t < 0.03 && va.off) { this.leftB.forget(); this.poseB.forget(); } else if (cut) { this.leftB.cut(L); this.poseB.cut(lp); } L = this.leftB.run(L, dt); lp = this.poseB.run(lp, dt);
    if (this.home) { const h = this.home, k = h.fast ? 1 - sm((h.t - 0.13) / 0.21) /* on to the ledge, evenly */ : sm((magF.p.distanceTo(mul(base, seat).p) - 0.004) / 0.05); if (k > 0) { L = mixFr(L, mul(magF, h.grip), k); lp = mixPose(lp, h.pose, k); } }
    if (this.was.mag || offGun) { this.was.mag = offGun; this.was.less = show?.less ?? 0; this.was.grip = mul(inv(magF), L); }
    // the round he has in his fingers; let go of in the middle of it, it stays in the closing hand and is seen no more once that is back at the grip
    const sr = show?.round, lr: Fr | null = sr ? sr.by === 'air' ? sr.f : mul(sr.by === 'hand' ? L : magF, sr.f) : null; if (lr) { this.palm = null; this.roundB.run(lr, dt); this.was.round = lr; if (sr!.by === 'mag') { const y = mul(inv(magF), lr).p.y; n1.position.y = Math.min(-0.004, y - 0.0085); n1.position.x = 0.0032 * c01((-0.004 - n1.position.y) / 0.0075); } }
    else if (this.was.round) { if (cut) { const rel = mul(inv(L), this.was.round); rel.p.clampLength(0, 0.11); this.palm = { rel, t: 0 }; this.roundB.cut(mul(L, rel)); } this.was.round = null; }
    let lf = lr; if (this.palm) { const q = this.palm; q.t += dt; lf = this.roundB.run(mul(L, q.rel), dt); if (q.t > 0.4 || q.t > 0.1 && L.p.distanceTo(sup.p) < 0.025) this.palm = lf = null; } this.loose.visible = !!lf && seen; if (lf) { this.loose.position.copy(lf.p); this.loose.quaternion.copy(lf.q); }
    if (gl) { L = mixFr(L, gl.f, gk0); lp = mixPose(lp, gl.pose, gk0); } this.left.reach = this.right.reach = onRail * (this.railAt?.reach ?? 0); this.left.group.position.copy(L.p); this.left.group.quaternion.copy(L.q); this.left.pose = lp;
    const wide = L0 && inLong ? L0.wide(staged ?? inLong) : 0, el = this.pressing(-1, dt), er = this.pressing(1, dt); this.arm(this.left, L, ((e: THREE.Vector3) => (gl ? e.clone().lerp(gl.elbow, gk0) : e))(barL ? barL.elbow : knife ? new V(-0.235 - 0.09 * el, -0.36 + 0.1 * el, -0.02 + 0.03 * el).lerp(railL?.elbow ?? T1, onRail) : this.iron?.kind && this.away.x >= 0.62 ? new V(-0.2, -0.72, -0.08) : new V(-0.29 - 0.035 * el - 0.17 * wide, -0.33 + 0.07 * el - 0.02 * wide, 0.1 - 0.09 * el - 0.13 * wide)), Math.max(gl ? gk0 : 0, el + (1 - el) * onRail), base); this.left.update(); this.strapping();
    // contact shade fades as the hand leaves the gun
    const n = knife || L0 ? 0 : Math.round(c01(1 - L.p.distanceTo(sup.p) / 0.05) * 12) / 12; if (n !== this.near) { this.near = n; [this.left.mesh, this.left.sleeve].forEach((h, i) => { const at = h.geometry.getAttribute('tint') as THREE.BufferAttribute, s = this.aoL[i]; for (let k = 0; k < s.length; k++) (at.array as Float32Array)[k] = 1 + (s[k] - 1) * n; at.needsUpdate = true; }); }

    // -------- right hand: finger off the trigger unless the gun is up
    const onT = this.trig.to(a && a.t < a.readyAt || va?.k === 'inspect' || va?.k === 'drawn' && staged || va?.k === 'sling' || down > 0.4 || hide > 0.4 || wall > 0.5 ? 0 : 1, dt), rp = P.grip.slice();
    for (let i = 0; i < 4; i++) rp[i] = mixN(R_STRAIGHT[i], mixN(R_TRIGGER[i], R_PULL[i], p.trigger), c01(onT)); { const k = c01(onT), out = 4 * k * (1 - k) * D; rp[1] -= 14 * out; rp[2] -= 14 * out; } // it lifts off the frame on its way between the two
    const hit = L0 || knife || none ? -1 : a?.kind === 'release' ? T.rel.hit : a?.kind === 'reloadEmpty' ? T.emp.slide : -1, stop = hit < 0 ? 0 : sm((a!.t - hit + 0.12) / 0.1) * (1 - sm((a!.t - hit - 0.03) / 0.16));
    const foot = this.foot.to(!L0 && !knife && !none && a && (a.kind === 'reload' || a.kind === 'reloadEmpty' || a.kind === 'magcheck') && a.t > 0.06 && a.t < (a.kind === 'reload' ? T.tac.magIn : a.kind === 'reloadEmpty' ? T.emp.magIn : a.backAt + T.chk.back) + 0.06 ? 1 : 0, dt); if (foot > 0.001) { rp[13] -= 26 * D * foot; rp[14] -= 30 * D * foot; rp[15] -= 14 * D * foot; } // the little finger makes way for the foot of the magazine
    const own: [Fr, HandPose] = none ? [KGRIP, this.barePose] : knife ? [KGRIP, KPOSE] : inLong ? L0!.hand(onT, p.trigger, staged ?? inLong) : stop > 0 ? [mixFr(RIGHT, STOP, stop), turned(mixPose(rp, STOPPOSE, stop), 4 * stop * (1 - stop), sm((a!.t - hit - 0.015) / 0.02) * stop)] : [RIGHT, rp], gk = va?.m?.grip ? alongFrames(va.t, va.m.grip(own)) : null, free = barR ?? (va?.k === 'climb' ? this.climbRight(va) : this.iron?.side === 1 ? this.onIron(1) : null);
    if (railR) own[1] = mixPose(own[1], railPose, onRail); if (cut) this.gripB.cut(gk?.pose ?? free?.pose ?? own[1]); const rq = this.gripB.run(gk?.pose ?? free?.pose ?? own[1], dt), held0 = gk?.f ?? own[0], rt0 = free?.f ?? mul(base, turn ? mul({ p: new V(), q: new Q().setFromAxisAngle(AHEAD, -turn) }, held0) : held0);
    const rt = railR ? mixFr(rt0, railR.f, onRail) : rt0; if (!!free === this.carried) { if (this.right.group.position.y < -0.24) this.rightB.forget(); else this.rightB.cut(rt); this.carried = !free; } else if (cut) this.rightB.cut(rt); const Rf0 = this.rightB.run(rt, dt), Rf = gr ? mixFr(Rf0, gr.f, gk0) : Rf0;
    const out = L0 || knife || none ? 0 : sm((2 * (base.q.x * base.q.z + base.q.w * base.q.y) - 0.2) / 0.65); // the gun turned inwards: his elbow goes out with it, or the wrist would have to
    this.right.group.position.copy(Rf.p); this.right.group.quaternion.copy(Rf.q); this.right.pose = gr ? mixPose(rq, gr.pose, gk0) : rq; this.arm(this.right, Rf, ((e: THREE.Vector3) => (gr ? e.clone().lerp(gr.elbow, gk0) : e))(barR ? barR.elbow : knife ? KELBOW.clone().lerp(new V(0.325, -0.26, 0.03), er).lerp(railR?.elbow ?? T1, onRail) : new V(0.255 + 0.07 * er + 0.075 * out, -0.31 + 0.05 * er + 0.03 * out, 0.17 - 0.14 * er - 0.14 * out)), Math.max(gr ? gk0 : 0, er + (1 - er) * onRail), base); this.right.update(); this.right.group.visible = seen;
    if (this.aoOn !== this.hand) { this.aoOn = this.hand; [this.right.mesh, this.right.sleeve].forEach((h, i) => { const t = h.geometry.getAttribute('tint') as THREE.BufferAttribute; (t.array as Float32Array).set(this.aoR[this.hand][i]); t.needsUpdate = true; }); }

    // -------- book, brass, smoke, flash
    this.book.visible = nb > 0.01; if (this.book.visible) { const w = this.bookFrame(nb); this.book.position.copy(w.p); this.book.quaternion.copy(w.q); }
    if (L0) this.muzzle.copy(L0.model.muzzle); else this.muzzle.set(0, 0, p.suppressor === 'none' ? DIM.bareMuzzleZ : DIM.muzzleZ); this.muzzle.applyQuaternion(base.q).add(base.p); const mz = this.muzzle.clone(); this.muzzle.x /= zoom; this.muzzle.y /= zoom;
    this.brass(dt, p, base, zoom); this.smoke(dt, p, ctx, base, mz);
    this.flashT += dt; const fl = this.flashT < 0.045 ? 1 - this.flashT / 0.045 : 0; const glow = fl * this.flashPow; this.flash = glow * (L0?.name === 'ferrant' ? 0.3 : 1); /* the light on the walls: the silencer keeps most of it in */ this.flashMesh.visible = glow > 0.02; if (this.flashMesh.parent !== node && !knife) node.add(this.flashMesh); if (L0) this.flashMesh.position.copy(L0.model.muzzle); else this.flashMesh.position.set(0, 0, p.suppressor === 'none' ? DIM.bareMuzzleZ : DIM.muzzleZ); this.flashMesh.scale.setScalar(0.55 + 0.6 * this.flashPow); this.flashMat.uniforms.uOpacity.value = glow;
  }
  private modeWas = '';

  /** A weapon comes up from below. */
  private enter() { this.away.x = this.away.v = 0; this.weaponB.forget(); this.gunB.forget(); if (this.carried) { this.gripB.forget(); this.rightB.forget(); } const k = this.hand === 'none' ? 'raise' : this.hand === 'knife' ? 'drawKnife' : this.hand === 'long' ? 'drawLong' : 'drawPistol', slow = this.hand === 'long' && this.long?.name === 'ferrant' && !this.shown, m = slow ? this.prepare('ferrant').moves('first') : this.drawn(); if (slow) this.shown = true; this.act = { k: 'drawn', id: (slow ? 'first' : k) + (this.actNo ^= 1), m, t: 0, dur: m.dur, held: 0, o: {} }; }
  private drawn(): Move { return this.hand === 'none' ? EMPTY_MOVES.raise : this.hand === 'knife' ? KNIFE_MOVES.drawKnife : this.hand === 'long' && this.long ? this.prepare(this.long.name).moves('draw') : PISTOL_MOVES.drawPistol; }
  private pace(a: Act, dt: number) {
    if (a.held > 0 && a.t + dt > REACHED) { a.held -= dt; a.t = Math.max(a.t, REACHED); } else a.t += dt;
    if (a.t > a.dur) this.act = null;
    if (a.k === 'climb' && !a.m && a.t >= climbTimes(a.o).back) { this.away.x = this.away.v = 0; this.weaponB.forget(); this.gunB.forget(); a.m = this.drawn(); } // the weapon comes up again while the body still settles
  }
  /** Where an empty hand is, 0 right, 1 left: hanging, swinging in quick steps, or up for a grip. */
  private bare(side: 0 | 1): Fr { const [up, go, swing] = this.bareK, u = (1 + (side ? -swing : swing)) / 2; let f = BARE.hang[side]; if (go > 0.001) f = mixFr(f, mixFr(BARE.behind[side], BARE.ahead[side], u), go); return up > 0.001 ? mixFr(f, BARE.ready[side], up) : f; }
  /** The free hand beside the knife: moves with the body, half a step behind the other one. */
  private free(f: number, mo: number, breathe: number, lx: number, ly: number, land: number, hide: number, down: number): Fr {
    const K = this.hand === 'none' ? this.bare(1) : KFREE; if (this.hand === 'none') mo *= 0.35; return { p: new V(K.p.x + (-Math.sin(f) * 0.9 * mo) / 100 + lx * 0.28 - hide * 0.04, K.p.y + (Math.abs(Math.cos(f)) * 1.1 * mo - 0.5 * mo + breathe * 1.6) / 100 + land * 0.3 - ly * 0.2 - hide * 0.24 - down * 0.06, K.p.z - Math.cos(f) * 0.012 * mo), q: K.q.clone() };
  }
  /** Where a hand is while the body goes up past it. As long as the edge itself is in the picture the hand lies on it, fixed in the world; below the picture it presses down at the lower rim instead, so that both arms are seen working. */
  private onEdge(a: Act, side: -1 | 1): Fr {
    const T = climbTimes(a.o), cam = this.camera, F = this.from, z = Math.tan(cam.fov * D / 2) / Math.tan((this.world?.fov ?? 72) * D / 2), on = side < 0 ? T.l : T.r, off = side < 0 ? T.letL : T.letR, s = c01((a.t - on) / (off - on)), e = sm(s), back = E.copy(cam.quaternion).invert();
    const pass = a.o.over && side < 0 ? sm((s - 0.55) / 0.45) : 0; // through a window the left hand stays on the sill and trails behind
    const p = new V(side * (0.142 + 0.05 * e + 0.05 * pass), -0.095 - 0.024 * sm(s / 0.22) - 0.062 * e + 0.02 * pass, -0.415 + 0.075 * e + 0.09 * pass);
    e2.setFromQuaternion(cam.quaternion, 'YXZ'); const q = E2.setFromAxisAngle(UP, F.yaw).premultiply(back).multiply(axes(new V(), [side * -0.2, -0.05 - 0.28 * e, -1], [side * -0.14, 1, -0.1 - 0.28 * e]).q).clone();
    if (this.world) { // the true place: a forearm's length ahead of where he stood, on the edge he climbs
      const w = new V(side * 0.25, 0, -0.43).applyAxisAngle(UP, F.yaw); if (a.o.edge) w.set(a.o.edge.x + side * 0.25 * Math.cos(F.yaw), a.o.edge.y, a.o.edge.z - side * 0.25 * Math.sin(F.yaw)); else { w.x += F.x; w.z += F.z; w.y = F.y - F.eye + (a.o.rise ?? 1); }
      w.y += 0.022; w.sub(cam.position).applyQuaternion(back); w.x *= z; w.y *= z; if (w.z < -0.16) { const k = sm((w.y / -w.z - p.y / -p.z) / 0.12 + 0.2) * sm((-w.z - 0.16) / 0.1); if (k > 0) { w.y = Math.min(w.y, 0.3 * -w.z); p.lerp(w, k); } }
    }
    return { p, q };
  }
  /** Round an iron in the wall beside him, fixed in the world while he swings past it. The weapon has to be down first. */
  private onIron(side: -1 | 1): { f: Fr; pose: HandPose } | null {
    const i = this.iron; if (!i || this.away.x < 0.62) return null; const cam = this.world ?? this.camera, z = Math.tan(this.camera.fov * D / 2) / Math.tan((this.world?.fov ?? 72) * D / 2), back = E.copy(cam.quaternion).invert(), w = i.at.clone().sub(cam.position).applyQuaternion(back).clampLength(0, 0.66); w.x *= z; w.y *= z;
    e2.setFromQuaternion(cam.quaternion, 'YXZ'); const q = E2.setFromAxisAngle(UP, e2.y).premultiply(back).multiply((i.kind === 'rim' ? axes(new V(), [-side * 0.3, 0.3, -0.9], [side * 0.9, 0.42, -0.1]) : i.kind === 'ball' ? axes(new V(), [-side * 0.1, 0.62, -0.78], [side * 0.45, 0.62, 0.6]) : i.kind === 'push' ? axes(new V(), [-side * 0.24, 0.1, -0.96], [side * 0.3, 0.94, 0.1]) : axes(new V(), [side * 0.86, 0.12, -0.5], [-side * 0.1, 0.97, 0.2])).q).clone(), k = sm(this.ironK), low = new V(side * 0.22, -0.36, -0.2), shut = i.held ? 1 : sm((this.ironK - 0.72) / 0.28); if (i.kind === 'push') { /* the tip of the finger on it, and a few millimetres further while he presses */ w.add(new V(side * 0.026, 0.004, 0.186 - (i.held ? 0.006 : 0)).applyQuaternion(q)); return { f: { p: low.lerp(w, k), q }, pose: POINTS }; } w.add(new V(0, 0.03, 0.055).applyQuaternion(q)); if (i.kind === 'ball') w.add(new V(side * 0.032, -0.036, 0.01));
    return { f: { p: low.lerp(w, k).add(new V(-side * 0.03, 0.035, 0.03).multiplyScalar(1 - shut)), q }, pose: mixPose(EDGEOPEN, HOLDIT, shut) };
  }
  /** Hanging from a bar: fists round it from behind, palms forward, the forearms straight down to him, all of it fixed in the world while he looks about. */
  private onBar(side: -1 | 1): { f: Fr; pose: HandPose; elbow: THREE.Vector3 } | null {
    const r = this.bar; if (!r || this.away.x < 0.62) return null; const cam = this.world ?? this.camera, z = Math.tan(this.camera.fov * D / 2) / Math.tan((this.world?.fov ?? 72) * D / 2), back = E.copy(cam.quaternion).invert(), along = r.r.clone().sub(r.l), turn = new Q().setFromAxisAngle(UP, Math.atan2(-along.z, along.x)), view = (w: THREE.Vector3) => { w.sub(cam.position).applyQuaternion(back); w.x *= z; w.y *= z; return w; };
    const k = sm(this.barK), shut = sm((this.barK - 0.6) / 0.4), q = turn.clone().multiply(axes(new V(), [-side * 0.1, 0.93, -0.35], [side * 0.06, 0.35, 0.93]).q), wrist = (side < 0 ? r.l : r.r).clone().add(new V(0, 0.034, 0.076).applyQuaternion(q)).add(new V(0, 0.02 * (1 - shut) - 0.3 * (1 - k), 0.05 * (1 - shut)).applyQuaternion(turn));
    return { elbow: view(wrist.clone().add(new V(side * 0.075, -0.23, 0.25).applyQuaternion(turn))), f: { p: view(wrist), q: q.premultiply(back) }, pose: mixPose(EDGEOPEN, HOLDIT, shut) };
  }
  /** On a rail before him, fixed in the world while he looks about: the ball of the hand on top, fingers round the far side, forearms coming from beside his body. */
  private onRail(side: -1 | 1, over: number): { f: Fr; elbow: THREE.Vector3 } {
    const r = this.railAt!, cam = this.world ?? this.camera, z = Math.tan(this.camera.fov * D / 2) / Math.tan((this.world?.fov ?? 72) * D / 2), back = E.copy(cam.quaternion).invert(), along = r.r.clone().sub(r.l), yaw = Math.atan2(-along.z, along.x), view = (w: THREE.Vector3) => { w.sub(cam.position).applyQuaternion(back); w.x *= z; w.y *= z; return w; };
    if (r.flat) { const to = new V(0, 0, -1).applyAxisAngle(UP, yaw), out = new V(side, 0, 0).applyAxisAngle(UP, yaw), at = side < 0 ? r.l : r.r, up = new V(0, 1, 0).addScaledVector(out, 0.22).addScaledVector(to, 0.1), f = axes(new V(), up.toArray(), to.clone().negate().toArray()), wrist = at.clone().addScaledVector(up.normalize(), -0.085).addScaledVector(to, -0.045 - 0.1 * over); /* the heel of the hand bears the load, the elbows low */ return { elbow: view(wrist.clone().addScaledVector(out, 0.07).addScaledVector(to, -0.26).add(new V(0, -0.1, 0))), f: { p: view(wrist), q: f.q.premultiply(back) } }; }
    const turn = new Q().setFromAxisAngle(UP, yaw), at = side < 0 ? r.l : r.r, q = turn.clone().multiply(new Q().setFromEuler(e2.set(-14.7 * D, side * 10.4 * D, 0, 'YXZ'))), wrist = at.clone().add(new V(0, 0.0381 + 0.075 * over, 0.0846 + 0.045 * over).applyQuaternion(turn)); // from tools/solve-rail.ts; on the way it comes down from above, not through the rail
    return { elbow: view(wrist.clone().add(new V(side * 0.09, 0.02, 0.24).applyQuaternion(turn))), f: { p: view(wrist), q: q.premultiply(back) } };
  }
  private climbLeft(a: Act, S: [Fr, HandPose]): Key[] {
    const T = climbTimes(a.o), e = this.onEdge(a, -1), above: Fr = { p: e.p.clone().add(new V(0.008, 0.034, 0.012)), q: e.q }, low: Fr = { p: new V(-0.26, -0.36, -0.16), q: e.q };
    const S0 = a.off ?? S; if (a.off) above.q = S0[0].q.clone().slerp(e.q, 0.62); /* straight from where it is, turning evenly all the way */ return [[0, ...S0], [T.l * 0.66, above, EDGEOPEN], [T.l, e, EDGE], [T.letL, e, EDGE], [T.letL + 0.13, low, POSES.relaxed], [Math.max(T.end, T.letL + 0.35), ...S]];
  }
  private climbRight(a: Act): { f: Fr; pose: HandPose } | null {
    const T = climbTimes(a.o); if (this.carried && this.away.x < 0.8 || a.t >= T.back) return null;
    const e = this.onEdge(a, 1), above: Fr = { p: e.p.clone().add(new V(-0.008, 0.036, 0.02)), q: e.q }, low: Fr = { p: new V(0.2, -0.33, -0.24), q: e.q };
    return alongFrames(a.t, [[T.r - 0.115, low, POSES.relaxed], [T.r - 0.035, above, EDGEOPEN], [T.r, e, EDGE], [T.letR, e, EDGE], [T.back, low, POSES.relaxed]]);
  }

  /** 0..1: how far the body has risen over this hand, which brings the elbow up beside him. */
  private pressing(side: -1 | 1, dt: number) { const a = this.act, T = a?.k === 'climb' ? climbTimes(a.o) : null, on = T && a!.t > (side < 0 ? T.l : T.r) && a!.t < (side < 0 ? T.letL : T.letR); return (side < 0 ? this.press.l : this.press.r).to(on ? 1 : 0, dt); }
  /** Aim the forearm from the wrist to a relaxed elbow. */
  private arm(h: HandMesh, f: Fr, elbow: THREE.Vector3, free = 0, gun: Fr | null = null) {
    h.fore.copy(elbowAt(f.p, elbow, free).sub(f.p).normalize().applyQuaternion(f.q.clone().invert())); if (!this.lv) return;
    // work on a long gun: the elbow comes along before the wrist would bend further than it can
    const v = h.fore, s = h.left ? -1 : 1, near = (x: number, lo: number, hi: number) => { const m = 8 * D; lo *= D; hi *= D; return x > hi - m ? hi - m + m * Math.tanh((x - hi + m) / m) : x < lo + m ? lo + m + m * Math.tanh((x - lo - m) / m) : x; };
    const bend = () => { const dev = near(Math.atan2(s * v.x, v.z), -19, 34), ext = near(Math.atan2(v.y, Math.hypot(v.x, v.z)), -44, 44); v.set(s * Math.sin(dev) * Math.cos(ext), Math.sin(ext), Math.cos(dev) * Math.cos(ext)); }; bend(); if (gun) { this.lv.clear(v, mul(inv(gun), f), h.left); bend(); }
  }

  private magTrack(p: Pistol, drop: (d: number, tilt?: number) => Fr, base: Fr): Fr {
    const a = p.action!, t = a.t, k: [number, Fr][] = []; void base;
    if (a.kind === 'reloadEmpty') k.push([0, drop(0)], [T.emp.drop, drop(0)], [T.emp.drop + 0.002, POUCH], [T.emp.fresh, POUCH], [0.77, drop(0.12, 4)], [0.885, drop(0.088)], [T.emp.magIn, drop(0)]);
    else if (a.kind === 'reload') k.push([0, drop(0)], [T.magOut - 0.03, drop(0)], [T.magOut + 0.16, drop(0.115)], [0.6, drop(0.14, 14)], [T.tac.stow, POUCH], [T.tac.fresh, POUCH], [1.21, drop(0.122, 6)], [1.32, drop(0.098)], [T.tac.magIn, drop(0)]);
    else {
      const w = Math.sin(this.time * 1.3) * 0.0012, look = { ...fr(-0.022, 0.062 + w, -0.232, 20, -16, 5) }, beside = mul(drop(0.135), fr(-0.05, 0, 0, 0, 0, 4)), out = fr(-0.125, -0.03, -0.27, 24, -14, 8); // out to the side first: beside the gun is the other hand
      k.push([0, drop(0)], [T.magOut - 0.03, drop(0)], [T.magOut + 0.14, drop(0.115)], [T.magOut + 0.25, beside], [T.magOut + 0.4, out], [T.magOut + 0.58, look]);
      if (a.backAt < Infinity) { const b = Math.max(T.magOut + 0.59, a.backAt); k.push([b, look], [b + 0.13, out], [a.backAt + T.chk.back - 0.24, beside], [a.backAt + T.chk.back - 0.15, drop(0.125, 3)], [a.backAt + T.chk.back - 0.09, drop(0.1)], [a.backAt + T.chk.back, drop(0)]); }
    }
    return alongFrames(t, k.map(([q, f]) => [q, f, NOPOSE])).f;
  }

  /** From the grip to the slide without a finger passing through the gun, and back the same way: off to the left, up beside it, across the top. */
  private way(base: Fr, S: [Fr, HandPose], slide: number): Way { const z = fr(0, 0, slide * DIM.slideTravel); return { off: [mul(base, OFF), mixPose(S[1], this.poses.reach, 0.5)], side: [mul(base, SIDE), mixPose(S[1], this.poses.reach, 0.85)], across: [mul(base, ACROSS), STRETCHED], above: [mul(base, mul(z, ABOVE)), STRETCHED] }; }
  /** What the left hand does in the current action, as frames in camera space. */
  private leftKeys(p: Pistol, base: Fr, sup: Fr, supP: HandPose, magF: Fr, knife: boolean): { t: number; k: Key[] } | null {
    const P = this.poses, a = knife ? null : p.action, S: [Fr, HandPose] = [sup, supP], seatD = ((d: THREE.Vector3) => d.length() + 2 * Math.abs(d.x))(magF.p.clone().sub(base.p).applyQuaternion(base.q.clone().invert()).sub(new V(...DIM.magTop))) /* beside the gun it is long out of it */, gone = sm((seatD - 0.066) / 0.034) /* near the grip only from below: further up is the other hand */, hold = mul(magF, { p: MAGPUSH.p.clone().lerp(MAGHOLD.p, gone), q: MAGPUSH.q.clone().slerp(MAGHOLD.q, gone) }), held = mixPose(P.slap, P.mag, sm((seatD - 0.072) / 0.03)), over = mul(base, mul(fr(0, 0, p.slide * DIM.slideTravel), OVER));
    if (this.act) {
      const t = this.act.t, k = this.act.k; if (k === 'climb') return { t, k: this.climbLeft(this.act, S) }; if (this.act.m) return this.act.m.left ? { t, k: this.act.m.left(S, base, { t, over: mul(base, mul(fr(0, 0, this.slide * DIM.slideTravel), OVER)), overAt: OVER, overPose: P.over, nose: [mul(base, mul(fr(0, 0, this.slide * DIM.slideTravel), NOSE)), P.nose], under: [mul(base, mul(UNDER, NOSE)), P.reach], way: this.way(base, S, this.slide), reach: P.reach, slap: P.slap, push: P.push, mag: magF }) } : null;
      if (k === 'takedown') return { t, k: [[0, ...S], [this.hand === 'long' ? 0.105 : 0.09, axes(new V(-0.15, -0.09, -0.26), [0.3, 0.3, -0.9], [-0.6, 0.6, 0.5]), P.push], [0.2, axes(new V(-0.07, 0.0, -0.42), [0.45, 0.35, -0.8], [-0.6, 0.35, -0.7]), P.push], [0.3, axes(new V(-0.05, 0.01, -0.36), [0.6, 0.3, -0.7], [-0.6, 0.35, -0.7]), POSES.relaxed], [0.62, axes(new V(-0.06, -0.03, -0.3), [0.7, 0.25, -0.65], [-0.6, 0.35, -0.7]), POSES.fist], [0.95, ...S]] };
      if (k === 'throw') return { t, k: [[0, ...S], [this.lv ? 0.11 : 0.08, axes(new V(-0.15, -0.1, -0.24), [0.1, 0.8, -0.4], [-0.3, 0.3, 0.9]), POSES.fist], [0.17, axes(new V(-0.11, -0.03, -0.4), [0.1, 0.25, -0.95], [-0.5, 0.85, 0.1]), P.push], [0.25, axes(new V(-0.1, -0.08, -0.42), [0.1, -0.2, -0.95], [-0.5, 0.85, 0.1]), POSES.relaxed], [0.45, ...S]] };
      if (k === 'pick') return { t, k: [[0, ...S], [0.12, axes(new V(-0.1, -0.12, -0.36), [0.2, -0.35, -0.9], [-0.35, 0.85, -0.2]), POSES.open], [0.21, axes(new V(-0.07, -0.21, -0.4), [0.2, -0.6, -0.75], [-0.35, 0.75, -0.55]), HOLDIT], [0.33, axes(new V(-0.06, -0.33, -0.32), [0.2, -0.5, -0.8], [-0.35, 0.8, -0.45]), HOLDIT], [0.5, ...S]] };
      // reach out ahead, close on it, turn it, let go
      const w = this.act.held > 0 ? this.time * 7 : 0, turn = Math.sin(w) * 0.16, q: Fr = { p: new V(-0.062 + Math.sin(w * 0.5) * 0.004, -0.05, -0.475 + Math.sin(w) * 0.004), q: axes(new V(), [0.22 + turn, 0.1, -0.97], [-0.5 + turn, 0.85, 0.05]).q }, r: Fr = { p: q.p.clone().add(new V(0.004, -0.008, 0.012)), q: q.q.clone().multiply(E.setFromAxisAngle(new V(0, 0, 1), -0.55)) };
      const ahead = axes(new V(-0.1, -0.085, -0.4), [0.2, 0.3, -0.93], [-0.5, 0.82, 0.2]); return { t, k: [[0, ...S], ...(this.hand === 'none' ? [[0.075, mixFr(S[0], ahead, 0.52), P.reach], [0.145, ahead, POSES.open]] : [[0.05, near(sup, -0.04, -0.012, 0), P.reach], [0.13, ahead, POSES.open]]) as Key[], [0.2, q, HOLDIT], [REACHED + 0.08, r, HOLDIT], [REACHED + 0.13, r, POSES.open], [0.41, axes(new V(-0.125, -0.125, -0.34), [0.2, 0.3, -0.93], [-0.6, 0.75, 0.1]), P.reach], [0.5, ...S]] };
    }
    if (a && this.lv && this.long) return this.lv.left(this.long, base, S, magF);
    if (a) {
      const t = a.t, wait: Fr = mul(base, axes(new V(-0.118, -0.15, 0.035), [0.3, 0.45, -0.85], [-0.8, 0.3, -0.3]));
      switch (a.kind) {
        case 'reload': return { t, k: [[0, ...S], [0.05, ...this.way(base, S, 0).off], [0.13, wait, P.push], [0.25, hold, held], [T.tac.magIn + 0.04, hold, held], [1.6, wait, P.push], [T.tac.dur - 0.14, ...this.way(base, S, 0).off], [T.tac.dur, ...S]] };
        case 'magcheck': { const b = a.backAt + T.chk.back; return { t, k: a.backAt < Infinity ? [[0, ...S], [0.05, ...this.way(base, S, 0).off], [0.13, wait, P.push], [0.25, hold, held], [b + 0.04, hold, held], [b + 0.15, wait, P.push], [a.dur - 0.14, ...this.way(base, S, 0).off], [a.dur, ...S]] : [[0, ...S], [0.05, ...this.way(base, S, 0).off], [0.13, wait, P.push], [0.25, hold, held], [1e6, hold, held]] }; }
        case 'reloadEmpty': return { t, k: [[0, ...S], [0.05, ...this.way(base, S, 0).off], [0.2, axes(new V(-0.14, -0.24, -0.26), [0.1, 0.2, -0.95], [-0.7, 0.6, 0.1]), POSES.relaxed], [0.44, hold, P.reach], [T.emp.fresh + 0.02, hold, held], [T.emp.magIn + 0.05, hold, held], [1.14, wait, P.push], [1.36, wait, P.push], [1.49, ...this.way(base, S, 0).off], [1.6, ...S]] };
        case 'rack': { const past = mul(base, mul(fr(-0.006, 0.016, 0.05), OVER)), eased = mixPose(P.over, STRETCHED, 0.4), by: [Fr, HandPose] = [mul(base, mul(fr(-0.008, 0.012, p.slide * DIM.slideTravel + 0.006), OVER)), eased]; // a round hung up on the ramp: after the first pull the hand comes back to the slide, not to the grip
          const w = this.way(base, S, p.slide), g = T.rack.grab, r = T.rack.rel, d = a.pull === 1 ? T.rack.again : T.rack.dur; return { t, k: [...(a.pull === 2 ? [[0, ...by]] : [[0, ...S], [g * 0.2, ...w.off], [g * 0.4, ...w.side], [g * 0.62, ...w.across], [g * 0.84, ...w.above]]) as Key[], [g, over, P.over], [r, over, P.over], [r + 0.05, past, eased], ...(a.pull === 1 ? [[d, ...by]] : [[r + 0.15, ...w.across], [r + 0.27, ...w.side], [r + 0.34, ...w.off], [d, ...S]]) as Key[]] }; }
        case 'presscheck': { const g = T.press.grab, c = T.press.close, off = this.way(base, S, 0).off, hold = mul(base, mul(fr(0, 0, p.slide * DIM.slideTravel), NOSE)), under: [Fr, HandPose] = [mul(base, mul(UNDER, NOSE)), P.reach]; /* from below, ahead of the port, so that he sees into it */ return { t, k: [[0, ...S], [g * 0.25, ...off], [g * 0.66, ...under], [g, hold, P.nose], [c + 0.02, hold, P.nose], [c + 0.12, ...under], [T.press.dur - 0.11, ...off], [T.press.dur, ...S]] }; }
        case 'release': { const o = this.way(base, S, 0).off, eased: [Fr, HandPose] = [mixFr(S[0], o[0], 0.4), mixPose(S[1], o[1], 0.5)]; return { t, k: [[0, ...S], [0.07, ...eased], [0.27, ...eased], [T.rel.dur, ...S]] }; }
        case 'slidelock': case 'slap': case 'turn': case 'feed': case 'port': case 'quit': return null;
      }
    }
    if (this.dragging) return { t: 0, k: [[0, axes(new V(-0.105 + Math.sin(this.footPhase) * 0.006, -0.115 + Math.cos(this.footPhase * 2) * 0.004, -0.34), [0.12, -0.55, -0.83], [-0.25, 0.85, -0.5]), POSES.fist]] };
    return null;
  }

  private brass(dt: number, p: Pistol, base: Fr, zoom: number) {
    while (this.ejects < p.ejects) {
      this.ejects++; const live = p.lastEjectLive, hand = !!p.action, pool = live ? this.freeLive : this.freeCases, shell = this.lv?.name === 'ferrant', o = shell ? this.lv!.model.cartridge(live) : pool.pop() ?? partMesh(live ? 'round' : 'case');
      const LV = this.lv, q = (LV ? LV.model.port.clone().add(new V(0.004, 0, 0)) : new V(0.012, 0.006, DIM.portZ + 0.012)).applyQuaternion(base.q).add(base.p), r = Math.random, v = (hand ? LV?.name === 'skorpion' ? new V(0.3, 1.3 + r() * 0.3, -0.35) /* its port is on top */ : new V((LV?.name === 'p1' ? -1 : 1) * (1.2 + r() * 0.35), 0.2 + r() * 0.2, -0.25) /* drawn by hand: out to the side at the height of the port, clear of the hand on top */ : LV ? new V(...LV.feel.brass).multiplyScalar(0.85 + r() * 0.3).add(new V((r() - 0.5) * 0.4, (r() - 0.5) * 0.5, (r() - 0.5) * 0.4)) : new V(1.5 + r() * 0.6, 1.5 + r() * 0.5, 0.75 + r() * 0.5)).applyQuaternion(base.q);
      const rs = LV ? roundScale(LV.name) : [1, 1]; o.scale.set(rs[1], rs[1], rs[0]); o.position.copy(q); o.quaternion.copy(base.q); this.rig.add(o); o.visible = true; this.cases.push({ o, p: q, v, w: new V(14 + r() * 16, (r() - 0.5) * 20, (r() - 0.3) * 18).multiplyScalar(hand ? 0.5 : 1), t: 0, live });
    }
    for (let i = this.cases.length - 1; i >= 0; i--) {
      const c = this.cases[i]; c.t += dt; c.v.y -= 9.81 * dt; c.p.addScaledVector(c.v, dt); c.o.position.copy(c.p); const s = c.w.length(); c.o.quaternion.multiply(new Q().setFromAxisAngle(c.w.clone().divideScalar(s), s * dt));
      if (c.t > (this.onCase ? 0.24 : 0.8)) { this.onCase?.(new V(c.p.x / zoom, c.p.y / zoom, c.p.z), new V(c.v.x / zoom, c.v.y / zoom, c.v.z), c.live, c.o.name === 'shell' || c.o.name === 'hull'); c.o.visible = false; if (c.o.name === 'shell' || c.o.name === 'hull') c.o.removeFromParent(); else (c.live ? this.freeLive : this.freeCases).push(c.o); this.cases.splice(i, 1); }
    }
    if (this.drops < p.dropped) { this.drops = p.dropped; const LV = this.lv; if (this.fallLong) { this.fallLong.removeFromParent(); this.fallLong = null; } if (LV) { this.fallLong = LV.model.mag.clone(); this.rig.add(this.fallLong); } const s = LV ? mul(base, { p: LV.model.mouth.clone(), q: new Q() }) : mul(base, { p: new V(...DIM.magTop), q: new Q().setFromAxisAngle(new V(1, 0, 0), -DIM.rake) }); this.fall = { p: s, v: new V(0, -1.1, 0.27).applyQuaternion(base.q), t: 0 }; }
    if (this.fall) { const f = this.fall, pull = this.fallLong && this.lv && p.action?.kind === 'reloadEmpty' ? this.lv.drawn(p.action.t - (p as unknown as LongGun).w.t.emp.drop) : null; f.t += dt; if (pull) { f.p = mul(base, pull.f); f.v = pull.v.applyQuaternion(base.q); } else { f.v.y -= 9.81 * dt; f.p.p.addScaledVector(f.v, dt); f.p.q.multiply(new Q().setFromAxisAngle(new V(1, 0, 0.3).normalize(), 1.8 * dt)); } const mg = this.fallLong ?? this.fallMag; mg.position.copy(f.p.p); mg.quaternion.copy(f.p.q); mg.visible = f.t < 0.6; if (this.fallLong) this.fallMag.visible = false; if (f.t > 0.6) this.fall = null; }
  }

  private fallLong: THREE.Object3D | null = null;
  private wanted: { n: number; s: number } = { n: 0, s: 1 };
  private puff(n: number, s: number) { this.wanted = { n: this.wanted.n + n, s }; }
  private emit(p: THREE.Vector3, v: THREE.Vector3, life: number, s: number, g: number, a: number, /** realistic picture: how much more of it than of a pistol's thin smoke */ thick = 1) {
    let q = this.puffs.find((x) => x.t >= x.life) ?? this.another(); if (!q) return;
    q.p.copy(p); q.v.copy(v); q.t = 0; q.life = life; q.s = s; q.g = g; q.a = a; q.m.userData.thick = thick; q.m.rotation.z = Math.random() * 6;
  }
  /** All the puffs there can be, made before play: the realistic renderer takes a while over every mesh it has not drawn before. */
  stock() { let q: Puff | null; while ((q = this.another())) { q.t = q.life; q.m.visible = false; } }
  private another(): Puff | null {
    if (this.puffs.length >= 26) return null; const m = new THREE.Mesh(quad(), this.smokeMat.clone()); const u = (m.material as PsMaterial).uniforms; for (const k of Object.keys(G)) u[k] = (this.smokeMat.uniforms as never)[k]; u.uAmb = this.smokeMat.uniforms.uAmb; u.uKeyCol = this.smokeMat.uniforms.uKeyCol; u.uKeyDir = this.smokeMat.uniforms.uKeyDir; u.uAmbFlash = this.smokeMat.uniforms.uAmbFlash; u.map = this.smokeMat.uniforms.map; m.frustumCulled = false; m.renderOrder = 5; this.rig.add(m); const q: Puff = { m, p: new V(), v: new V(), t: 0, life: 1, s: 1, g: 0, a: 1 }; this.puffs.push(q); return q;
  }
  private smoke(dt: number, p: Pistol, ctx: ViewContext, base: Fr, mz: THREE.Vector3) {
    const r = Math.random, fwd = new V(0, 0, -1).applyQuaternion(base.q), port = (this.lv ? this.lv.model.port.clone() : new V(0.004, 0.012, DIM.portZ)).applyQuaternion(base.q).add(base.p);
    if (this.wanted.n > 0 && this.lv?.name === 'ferrant') for (let i = 0; i < 6; i++) { const x = i & 1 ? 1 : -1, at = new V(x * 0.031, -0.012, 0.15 + 0.035 * (i >> 1)).applyQuaternion(base.q).add(mz), out = new V(x * (0.35 + r() * 0.35), 0.06 + r() * 0.12, -0.1 - r() * 0.2).applyQuaternion(base.q); this.emit(at, out, 0.55 + r() * 0.45, 0.018, 0.11, 0.42, 6); } // out of the slots of the silencer, to both sides
    for (; this.wanted.n > 0; this.wanted.n--) this.emit(mz.clone(), fwd.clone().multiplyScalar(0.25 + r() * 0.5).add(new V((r() - 0.5) * 0.09, 0.03 + r() * 0.06, 0)), 0.35 + r() * 0.35, 0.013 * this.wanted.s, 0.1 * this.wanted.s, 0.16);
    // a hot can keeps smoking, and the smoke climbs through the sight picture
    this.smokeT -= dt * p.heat; if (p.heat > 0.12 && this.smokeT < 0) { this.smokeT = 0.03; const a = r() < 0.72; this.emit(a ? mz.clone() : port, new V((r() - 0.5) * 0.02 - this.vel.x * 0.05, 0.07 + r() * 0.05, 0.03 + r() * 0.03), 0.7 + r() * 0.6, 0.0055, 0.028, 0.2 * p.heat); }
    // breath in cold air
    if (ctx.cold > 0.45) { const out = Math.sin(p.clock * 1.55 + 0.4); this.breathT -= dt; if (out > 0.55 && this.breathT < 0) { this.breathT = 0.09; this.emit(new V((r() - 0.5) * 0.03, -0.1, -0.2), new V((r() - 0.5) * 0.05, 0.05, -0.3), 1.1, 0.03, 0.09, 0.17 * ctx.cold); } }
    for (const q of this.puffs) { q.t += dt; const k = q.t / q.life; q.m.visible = k < 1; if (k >= 1) continue; q.v.multiplyScalar(Math.exp(-dt * 2.2)); q.v.y += dt * 0.035; q.p.addScaledVector(q.v, dt); q.m.position.copy(q.p); q.m.scale.setScalar(q.s + q.g * Math.sqrt(k)); q.m.rotation.z += dt * 0.4; (q.m.material as PsMaterial).uniforms.uOpacity.value = q.a * (1 - k) * Math.min(1, k * 7); }
  }

  /** What only this one has: the other shapes are shared by every mission. */
  dispose() { for (const q of this.puffs) { q.m.geometry.dispose(); (q.m.material as THREE.Material).dispose(); } this.book.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); for (const m of [...this.bookMats, this.page, this.smokeMat, this.flashMat]) m.dispose(); for (const h of [this.left, this.right]) h.dispose(); this.flashMesh.geometry.dispose(); this.model.dispose(); for (const l of this.longs.values()) l.model.dispose(); for (const t of this.pics) t.dispose(); }

  // ---------------------------------------------------------------- notebook
  private bookFrame(k: number): Fr { const e = sm(k); return fr(mixN(-0.12, -0.012, e) + this.ix.x * 0.1, mixN(-0.3, -0.008, e) + Math.sin(this.time * 1.55) * 0.0012, mixN(-0.2, -0.212, e), mixN(-70, -9, e), mixN(25, 4, e), mixN(20, 2, e)); }
  private bookHand(k: number): Fr { return mul(this.bookFrame(k), axes(new V(-0.03, -0.158, -0.03), [0.12, 0.99, 0.0], [-0.12, 0.0, -0.99])); }
  private buildBook() {
    const W = 0.11, H = 0.154, face = (w: number, h: number, z: number, m: PsMaterial, x = 0) => { const g = new THREE.PlaneGeometry(w, h); g.setAttribute('tint', new THREE.Float32BufferAttribute([1, 1, 1, 1], 1)); const q = new THREE.Mesh(g, m); q.position.set(x, 0, z); q.frustumCulled = false; this.book.add(q); return q; };
    const cover = psMaterial({ tex: 'leather_black', light: 'dynamic', double: true, color: 0x8a7a66 }), edge = psMaterial({ tex: blank(), light: 'dynamic', color: 0xb8b09a, double: true }); this.bookMats = [cover, edge];
    this.page.uniforms.uSnap = { value: new THREE.Vector2(0, 0) };
    face(W, H, 0, this.page); face(W + 0.008, H + 0.008, -0.007, cover); face(W, H, -0.003, edge, 0.0012);
    for (const [w, h, x, y, rx, ry] of [[0.007, H, W / 2, 0, 0, Math.PI / 2], [0.007, H, -W / 2, 0, 0, -Math.PI / 2], [W, 0.007, 0, -H / 2, Math.PI / 2, 0], [W, 0.007, 0, H / 2, -Math.PI / 2, 0]] as const) { const q = face(w, h, -0.0035, edge); q.position.x = x; q.position.y = y; q.rotation.set(rx, ry, 0); }
    this.book.visible = false; this.rig.add(this.book);
  }
}

interface Act { k: ViewAction | 'drawn' | 'sling'; id: string; m: Move | null; t: number; dur: number; /** seconds the hand still stays at work */ held: number; o: ActionOptions; /** where the left hand was when it had to let go of something else */ off?: [Fr, HandPose] }
/** Climbing, in seconds: left hand down, right hand down (it puts the weapon away first), both let go, the weapon starts up again, all done. */
const climbTimes = (o: ActionOptions) => { const d = Math.max(0.6, o.dur ?? 0.8), r = Math.max(0.235, 0.27 * d), letR = Math.max(r + 0.16, (o.over ? 0.55 : 0.6) * d), back = Math.max(letR + 0.1, d - 0.26); return { l: 0.1, r, letR, letL: (o.over ? 0.8 : 0.64) * d, back, end: back + 0.34 }; };
/** the page's own light, held close; and the most it ever takes */ const GLOW = 0.44, READ = 0.92;
const UP = new V(0, 1, 0), AHEAD = new V(0, 0, 1), E2 = new Q(), e2 = new THREE.Euler();
/** metres the shotgun goes back into the shoulder */ const SHOVE = 0.044;
const STILL = [0, 0, 0, 0, 0, 0], E = new Q(), eul = new THREE.Euler(), REACHED = 0.21, DRAW: Record<Held, number> = { none: 0.3, knife: 0.3, pistol: 0.4, long: 0.52 }, HIP = new V(0.079, -0.085, -0.305);
/** palm down on a ledge, fingers over the far side; fingers round a handle */
/** the forefinger out, the others closed, the thumb along them */ const POINTS = pose([0, 6, 10, 6], [1, 66, 84, 40], [2, 74, 88, 44], [4, 78, 88, 44], [24, 34, 36, 24]);
const EDGE = pose([-9, 8, 34, 26], [-1, 9, 38, 28], [6, 9, 36, 26], [14, 8, 32, 22], [50, 10, 8, 4]), EDGEOPEN = pose([-10, 2, 14, 8], [-1, 2, 14, 8], [7, 4, 14, 8], [16, 6, 14, 8], [54, 8, 6, 4]), RAIL = pose([-2.8, 10.2, 65.5, 24.2], [-2.5, 22.9, 69.9, 22.9], [4.8, 23.2, 62.2, 26.2], [5.1, 13.4, 44.3, 25.6], [51.5, -1.6, 7.3, 5.9]), RAILOPEN = pose([-4, 2, 18, 10], [-2, 3, 20, 11], [4, 4, 20, 11], [8, 3, 18, 10], [48, -4, 6, 5]), HOLDIT = pose([-4, 42, 52, 26], [0, 46, 54, 28], [3, 50, 56, 28], [6, 52, 56, 28], [34, 40, 22, 18]);
const lookQ = (d: THREE.Vector3) => { const l = Math.hypot(d.x, d.z), y = Math.atan2(-d.x, -d.z), x = Math.atan2(d.y, l); return new Q().setFromEuler(new THREE.Euler(x, y, 0, 'YXZ')); };

/** Magazine work happens up in view, a little further out. */
const lift = (o: number[]) => { const y = Math.max(0, o[1]); o[1] += y * 1.35; o[2] -= y * 1.5; return o; };
/** Gun offsets by time: [t, x, y, z cm, muzzle up, muzzle left, roll (top to the left) degrees]. */
function gunTrack(p: Pistol): number[] {
  const a = p.action!, t = a.t;
  switch (a.kind) {
    case 'reload': return lift(curve(t, [[0, 0, 0, 0, 0, 0, 0], [0.24, -3, 3.4, 1.5, 17, 12, -26], [0.34, -3.2, 3.9, 1.5, 19, 13, -29], [0.8, -2.6, 2.6, 2.2, 15, 11, -25], [1.3, -3.4, 3.2, 1.6, 19, 14, -30], [1.4, -3.4, 2.7, 1.8, 17, 14, -30], [1.46, -3.2, 4.3, 1.6, 23, 13, -27], [1.62, -0.8, 0.9, 0.5, 5, 4, -7], [1.86, 0, 0, 0, 0, 0, 0]]));
    case 'magcheck': { const k = [[0, 0, 0, 0, 0, 0, 0], [0.24, -3, 3.4, 1.5, 17, 12, -26], [0.34, -3.2, 3.9, 1.5, 19, 13, -29], [0.75, 0.8, -1.2, 2.5, 6, 16, -16]]; if (a.backAt < Infinity) { const b = Math.max(0.76, a.backAt); k.push([b, 0.8, -1.2, 2.5, 6, 16, -16], [b + 0.3, -3.2, 3, 1.6, 18, 14, -29], [b + 0.45, -3.1, 4.2, 1.6, 22, 13, -27], [b + 0.84, 0, 0, 0, 0, 0, 0]); } return lift(curve(t, k)); }
    case 'reloadEmpty': return lift(curve(t, [[0, 0, 0, 0, 0, 0, 0], [0.13, -2, 2.8, 1.2, 14, 8, -14], [0.45, -3, 3, 1.5, 15, 12, -26], [0.88, -3.4, 2.8, 1.7, 18, 14, -30], [0.96, -3.4, 2.6, 1.8, 17, 14, -30], [1.02, -3.2, 4.2, 1.6, 23, 13, -27], [1.24, -1.6, 2, 0.8, 9, 6, -10], [1.29, -1.4, 1.5, 0.2, 5, 5, -9], [1.45, -0.4, 0.4, 0.2, 2, 1, -2], [1.68, 0, 0, 0, 0, 0, 0]]));
    case 'rack': { const two = [-1.9, 0.4, -3.1, 7, 62, 34]; /* two pulls: the gun stays up in between */ return curve(t, [[0, ...(a.pull === 2 ? two : STILL)], ...(a.pull === 2 ? [] : [[0.07, -0.4, 0.2, -0.6, 1, 9, 6]]), [0.18, -1.9, 0.4, -3.2, 7, 58, 34], [0.3, -2.2, 0.5, -2.6, 9, 61, 36], [0.38, -2.2, 0.5, -2.8, 8, 61, 36], ...(a.pull === 1 ? [[0.45, -1.8, 0.3, -4, 4, 60, 32], [0.56, ...two]] : [[0.43, -1.8, 0.3, -4, 4, 56, 30], [0.56, -0.9, 0.2, -2, 2, 27, 14], [0.7, -0.1, 0, -0.2, 0, 3, 2], [0.8, ...STILL]])]); }
    case 'release': return curve(t, [[0, 0, 0, 0, 0, 0, 0], [0.12, -0.8, 1.2, 0.8, 4, 2, -6], [0.19, -0.6, 0.6, -0.2, -2, 2, -4], [0.42, 0, 0, 0, 0, 0, 0]]);
    case 'slap': case 'turn': case 'feed': case 'port': case 'quit': case 'first': case 'calm': return [0, 0, 0, 0, 0, 0]; // a long gun's
    case 'slidelock': return curve(t, [[0, 0, 0, 0, 0, 0, 0], [0.12, -1, 2, 0.5, 5, -9, -20], [0.2, -1, 1.8, 0.5, 4, -9, -21], [0.36, 0, 0, 0, 0, 0, 0]]);
    case 'presscheck': return curve(t, [[0, 0, 0, 0, 0, 0, 0], [0.24, -4.2, 3.2, 0.2, 7, 34, 36], [0.36, -4.6, 3.8, 0.8, 7, 38, 40], [0.84, -4.6, 3.8, 1, 7, 39, 41], [0.92, -3.4, 2.8, 0.4, 5, 26, 28], [1.16, 0, 0, 0, 0, 0, 0]]);
  }
}
/** the knife kept clear while the free hand takes hold */
const ASIDE = [[0, 0, 0, 0, 0, 0, 0], [0.2, 3, -2.4, 3, -8, -16, -8], [0.6, 2.6, -2, 2.4, -6, -13, -6], [0.95, 0, 0, 0, 0, 0, 0]];
const ACT = {
  takedown: { dur: 0.95, gun: [[0, 0, 0, 0, 0, 0, 0], [0.09, 1.5, -1, 5, 12, 6, 6], [0.2, -3, 3, -9, 20, 22, 14], [0.32, -3.4, 2, -6, 14, 26, 18], [0.6, -2, -1, -2, 4, 22, 12], [0.95, 0, 0, 0, 0, 0, 0]] },
  throw: { dur: 0.45, gun: [[0, 0, 0, 0, 0, 0, 0], [0.15, 0.8, -1.2, 1, -2, 3, 3], [0.45, 0, 0, 0, 0, 0, 0]] },
  pick: { dur: 0.5, gun: [[0, 0, 0, 0, 0, 0, 0], [0.25, 1.5, -1.5, 1.5, -8, -6, -4], [0.5, 0, 0, 0, 0, 0, 0]] },
  interact: { dur: 0.5, gun: [[0, 0, 0, 0, 0, 0, 0], [0.17, 2.2, -2.6, 2.6, -9, -9, -8], [0.32, 2.2, -2.6, 2.6, -9, -9, -8], [0.5, 0, 0, 0, 0, 0, 0]] },
};

function quad() { const g = new THREE.PlaneGeometry(1, 1); g.setAttribute('tint', new THREE.Float32BufferAttribute([1, 1, 1, 1], 1)); return g; }
function data(n: number, fn: (x: number, y: number) => [number, number, number, number]) { const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) fn((x + 0.5) / n * 2 - 1, (y + 0.5) / n * 2 - 1).forEach((v, k) => (d[(y * n + x) * 4 + k] = Math.round(c01(v) * 255))); const t = new THREE.DataTexture(d, n, n); t.needsUpdate = true; return t; }
const hsh = (x: number, y: number) => { const s = Math.sin(x * 12.99 + y * 78.23) * 43758.5; return s - Math.floor(s); };
const softDot = () => { const t = data(16, (x, y) => { const r = Math.hypot(x, y); return [0.8, 0.8, 0.82, c01(1 - r) ** 1.5 * (0.7 + 0.3 * hsh(x, y))]; }); t.name = 'smoke_dot'; /* the realistic picture draws it as smoke by its name */ return t; };
const star = () => data(32, (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), s = 0.45 + 0.35 * Math.abs(Math.cos(a * 2.5)) + 0.2 * hsh(Math.round(a * 3), 1), k = c01(1 - r / s); return [1, 0.55 + 0.45 * k, 0.2 + 0.7 * k * k, k ** 0.8]; });
const blank = () => data(4, () => [0.86, 0.83, 0.74, 1]);

/** For view.html: gun and hands in the gun's own frame. */
export function held(b: unknown, what: 'support' | 'over' | 'nose' | 'mag' = 'support', gun = true): THREE.Object3D {
  void b; const v = new ViewModel(), P = (v as unknown as { poses: Record<string, HandPose> }).poses, g = new THREE.Group(), f = what === 'support' ? LEFT : what === 'over' ? OVER : what === 'nose' ? NOSE : mul({ p: new V(...DIM.magTop), q: new Q().setFromAxisAngle(new V(1, 0, 0), -DIM.rake) }, MAGHOLD);
  v.model.root.position.set(0, 0, 0); v.model.root.quaternion.identity(); v.right.group.position.copy(RIGHT.p); v.right.group.quaternion.copy(RIGHT.q); v.left.group.position.copy(f.p); v.left.group.quaternion.copy(f.q); v.left.pose = P[what]; const e = (h: HandMesh, fr: Fr, to: THREE.Vector3) => { h.fore.copy(to.clone().sub(fr.p).normalize().applyQuaternion(fr.q.clone().invert())); h.update(true); };
  e(v.right, RIGHT, new V(0.13, -0.27, 0.33)); e(v.left, f, new V(-0.3, -0.27, 0.3)); g.add(v.model.root, v.right.group, v.left.group); if (!gun) for (const n in v.model.parts) v.model.parts[n as 'slide'].visible = false; return g;
}
