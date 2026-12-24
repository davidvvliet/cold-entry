import * as THREE from 'three';
import { setProbe, psMaterial, G, type Probe, type PsMaterial } from '../core/psmaterial';
import { DIM, PistolModel, gunMaterials, partMesh } from './pistolModel';
import { HandMesh, POSES, closeOn, wrapOn, gloveMat, handCapsules, pose, sleeveMat, type HandPose } from './hands';
import { T, type Pistol, type PistolContext } from './pistol';

/**
 * The gun and hands as seen. Reads the simulated Pistol and never decides anything: the bore drawn here is the bore that fires.
 * All positions are in camera space (metres, -z ahead) inside `rig`, which `sync` carries to the player's camera so that
 * torches, shadows and muzzle light fall on the gun as they do on the room.
 */
export type ViewAction = 'takedown' | 'throw' | 'interact' | 'holster' | 'draw' | 'drag' | 'dragEnd';
export type ViewContext = PistolContext & { /** m/s, right positive; worked out from `sync` when missing */ strafe?: number };

const D = Math.PI / 180, V = THREE.Vector3, Q = THREE.Quaternion;
interface Fr { p: THREE.Vector3; q: THREE.Quaternion }
const fr = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): Fr => ({ p: new V(x, y, z), q: new Q().setFromEuler(new THREE.Euler(rx * D, ry * D, rz * D, 'YXZ')) });
const mul = (a: Fr, b: Fr): Fr => ({ p: b.p.clone().applyQuaternion(a.q).add(a.p), q: a.q.clone().multiply(b.q) });
const inv = (a: Fr): Fr => { const q = a.q.clone().invert(); return { p: a.p.clone().negate().applyQuaternion(q), q }; };
/** Frame from hand axes: where the back of the hand and the fingers point. */
const axes = (p: THREE.Vector3, fingers: [number, number, number], back: [number, number, number]): Fr => { const z = new V(...fingers).normalize().negate(), y = new V(...back), x = new V().crossVectors(y, z).normalize(); y.crossVectors(z, x); return { p, q: new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) }; };
const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x), sm = (x: number) => { x = c01(x); return x * x * (3 - 2 * x); }, mixN = (a: number, b: number, k: number) => a + (b - a) * k;
const mixPose = (a: HandPose, b: HandPose, k: number): HandPose => a.map((x, i) => x + (b[i] - x) * k);

/** Smooth curve through keyed rows [t, ...values]; still at both ends. */
function curve(t: number, k: number[][]): number[] {
  const n = k.length; if (t <= k[0][0]) return k[0].slice(1); if (t >= k[n - 1][0]) return k[n - 1].slice(1);
  let i = 0; while (t > k[i + 1][0]) i++;
  const a = k[i], b = k[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u, out: number[] = [];
  for (let c = 1; c < a.length; c++) {
    const sl = (b[c] - a[c]) / h, t0 = i ? tang((a[c] - k[i - 1][c]) / (a[0] - k[i - 1][0]), sl) : 0, t1 = i + 2 < n ? tang(sl, (k[i + 2][c] - b[c]) / (k[i + 2][0] - b[0])) : 0;
    out.push((2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * t0 + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * h * t1);
  }
  return out;
}
/** Slope that never overshoots a key. */
const tang = (a: number, b: number) => (a * b <= 0 ? 0 : (2 * a * b) / (a + b));

/** Jump-free switching: whatever was shown keeps going and melts into the new motion. */
class Blend {
  private off: number[] = []; private vel: number[] = []; private last: number[] = []; private prev: number[] = [];
  constructor(private w: number) {}
  cut(target: number[]) { this.off = this.last.length ? this.last.map((x, i) => x - target[i]) : target.map(() => 0); this.vel = this.last.map((x, i) => Math.max(-60, Math.min(60, this.prev.length ? (x - this.prev[i]) * 60 : 0))); }
  run(target: number[], dt: number): number[] {
    const w = this.w, e = Math.exp(-w * dt); this.prev = this.last;
    this.last = target.map((x, i) => { const o = this.off[i] ?? 0, v = this.vel[i] ?? 0, k = v + w * o; this.off[i] = (o + k * dt) * e; this.vel[i] = (v - k * w * dt) * e; return x + this.off[i]; });
    return this.last;
  }
}
/** Same for a frame, with the turn kept as a rotation vector. */
class FrameBlend {
  private p = new V(); private pv = new V(); private r = new Q(); private a = 99; private last: Fr | null = null; private vel = new V();
  constructor(private w: number) {}
  cut(t: Fr) { if (!this.last) return; this.p.copy(this.last.p).sub(t.p); this.pv.copy(this.vel).clampLength(0, 2.5); this.r.copy(this.last.q).multiply(t.q.clone().invert()); this.a = 0; }
  run(t: Fr, dt: number): Fr {
    this.a += dt; const w = this.w, e = Math.exp(-w * this.a), k = (1 + w * this.a) * e, o = { p: t.p.clone().addScaledVector(this.p, k).addScaledVector(this.pv, this.a * e), q: ID.clone().slerp(this.r, k).multiply(t.q) };
    if (this.last && dt > 0) this.vel.copy(o.p).sub(this.last.p).divideScalar(dt); this.last = o; return o;
  }
}
const ID = new Q();
class Spring { x = 0; v = 0; constructor(private w: number) {} to(t: number, dt: number) { const e = Math.exp(-this.w * dt), o = this.x - t, k = this.v + this.w * o; this.x = t + (o + k * dt) * e; this.v = (this.v - k * this.w * dt) * e; return this.x; } }

// ---------------------------------------------------------------- shapes the hands close on (gun frame, metres)
const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, r: number) => { const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };
const CR = Math.cos(DIM.rake), SR = Math.sin(DIM.rake);
function gunSdf(x: number, y: number, z: number) {
  const gy = y + 0.068, gz = z + 0.0205, u = gy * CR - gz * SR, v = gy * SR + gz * CR; // along and across the grip
  return Math.min(box(x, u, v, 0.0157, 0.047, 0.0252, 0.008), box(x, y + 0.0155, z + 0.072, 0.0112, 0.0088, 0.074, 0.003), box(x, y - 0.0024, z + 0.0725, 0.0113, 0.0098, 0.0725, 0.003), box(x, y + 0.005, z + 0.167, 0.0095, 0.0167, 0.0235, 0.004), box(x, y + 0.0504, z + 0.078, 0.0048, 0.0022, 0.022, 0.0015), box(x, y + 0.037, z + 0.1015, 0.0048, 0.014, 0.003, 0.002), box(x, y, z + 0.283, DIM.canR, DIM.canR, 0.089, DIM.canR - 0.0002));
}
const capSdf = (cs: { a: THREE.Vector3; b: THREE.Vector3; r: number }[], x: number, y: number, z: number) => { let m = 1; for (const { a, b, r } of cs) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, t = c01(((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / (dx * dx + dy * dy + dz * dz)); m = Math.min(m, Math.hypot(x - a.x - dx * t, y - a.y - dy * t, z - a.z - dz * t) - r); } return m; };

// ---------------------------------------------------------------- where the hands go
/** Right hand on the grip (gun frame), solved against the triangles of the frame and grips, not by eye: web under the tang, thumb round the left side,
 *  three fingers across the front strap with their pads on the left panel, every joint within 2 mm of the surface. Angles in degrees as in `pose`. */
const RIGHT = axes(new V(0.0076, -0.0656, 0.0579), [0.284, -0.076, -0.956], [0.957, 0.077, 0.279]);
const GRIP = pose([-9.1, 3, 88.9, 14.3], [-10.5, 71.5, 86.7, 41.8], [-9.5, 69, 80.3, 49.7], [-14, 52.6, 68.6, 48.6], [23, 37, -14, -12]);
/** first finger: pad on the trigger, trigger home, straight along the frame above the guard */
const R_TRIGGER = [-9.1, 3, 88.9, 14.3].map((a) => a * D), R_PULL = [-9.3, 2.3, 95.2, 8].map((a) => a * D), R_STRAIGHT = [-21.5, 27.1, 2, 6.4].map((a) => a * D);
/** left hand wrapped round it (gun frame) */
const LEFT = axes(new V(-0.052, -0.094, 0.046), [0.02, -0.03, -0.99], [-0.99, -0.06, -0.02]);
const L_START = pose([0, 14, 20, 10], [0, 14, 20, 10], [0, 14, 20, 10], [2, 14, 20, 10], [24, 8, 8, 4]);
/** palm over the back of the slide (gun frame, slides with it) */
const OVER = axes(new V(-0.078, 0.021, 0.066), [0.84, 0.06, -0.55], [0.0, 0.93, 0.36]);
/** cupped under the nose of the slide, for easing it back a little (gun frame) */
const NOSE = axes(new V(-0.082, -0.05, -0.148), [0.93, 0.3, -0.12], [0.3, -0.93, 0.12]);
/** Magazine held as it is drawn from the pouch and as it is looked at (magazine frame), solved like the grip: base in the palm, first and middle finger
 *  up its front edge, the others on one flat, the thumb along the other, and the count holes at the back left clear. */
const MAGHOLD = axes(new V(-0.015, -0.1805, 0.0159), [0.177, 0.851, -0.495], [0.214, -0.524, -0.824]);
const MAG = pose([15.6, 42.3, 4, 2.5], [17.9, 34.7, 4, 7.7], [10.1, 42.7, 7.4, 25], [-13.8, 41.2, 4, 2.8], [-9.2, 26.9, -12, -2.1]);
/** open palm under its base, which is how it is driven home: the fingers have to clear the other hand (magazine frame) */
const MAGPUSH = axes(new V(-0.015, -0.126, 0.048), [0.3, 0, -0.954], [0.05, -0.998, 0.02]);
const POUCH = fr(-0.13, -0.4, -0.2, -50, 25, 10);

interface Case { o: THREE.Group; p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; t: number; live: boolean }
interface Puff { m: THREE.Mesh; p: THREE.Vector3; v: THREE.Vector3; t: number; life: number; s: number; g: number; a: number }

export class ViewModel {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.012, 8);
  /** a case (or live round) has left the gun: position and velocity in the player camera's space */
  onCase: ((pos: THREE.Vector3, vel: THREE.Vector3, live: boolean) => void) | null = null;
  /** something usable is in front of the player */ reach = false;
  /** 0..1 brightness of the muzzle flash this frame, for lighting the world */ flash = 0;
  /** muzzle in the player camera's space */ muzzle = new V(0, 0, -0.6);
  /** walk cycle, radians; a foot falls every PI */ footPhase = 0;
  model = new PistolModel();
  right = new HandMesh(false); left = new HandMesh(true);
  private rig = new THREE.Group(); private gun = this.model.root;
  private poses: { grip: HandPose; support: HandPose; over: HandPose; nose: HandPose; mag: HandPose; slap: HandPose; reach: HandPose; book: HandPose; push: HandPose };
  private p: Pistol | null = null; private world: THREE.PerspectiveCamera | null = null; private worldLit = false;
  private time = 0; private act: { k: ViewAction; t: number } | null = null; private armed = true; private dragging = false;
  private down = new Spring(13); private hide = new Spring(11); private wall = new Spring(16); private reachK = new Spring(9); private nb = new Spring(12); private crouch = new Spring(10); private lean = new Spring(12); private strafe = new Spring(9); private kick = new Spring(24); private roll = new Spring(20); private land = new Spring(13); private jolt = new Spring(26); private ix = new Spring(14); private iy = new Spring(14); private trig = new Spring(28); private cant = new Spring(11);
  private gunB = new Blend(17); private leftB = new FrameBlend(15); private poseB = new Blend(17); private magB = new FrameBlend(24);
  private mode = ''; private shots = 0; private ejects = 0; private drops = 0; private wasAir = 0; private lastPos = new V(); private vel = new V(); private hasPos = false;
  private cases: Case[] = []; private freeCases: THREE.Group[] = []; private freeLive: THREE.Group[] = []; private fallMag = partMesh('mag'); private fall: { p: Fr; v: THREE.Vector3; t: number } | null = null;
  private puffs: Puff[] = []; readonly smokeMat: PsMaterial; private smokeT = 0; private breathT = 0; private flashMat: PsMaterial; private flashMesh: THREE.Mesh; private flashT = 9; private flashPow = 0;
  private book = new THREE.Group(); private page: PsMaterial; private bookOn = false; private bookMats: PsMaterial[] = [];
  private aoL: Float32Array[] = []; private near = -1; private mats: PsMaterial[];

  constructor() {
    this.scene.userData.vm = this; // the realistic picture follows gun and hands from here
    this.scene.add(this.rig); this.rig.add(this.gun, this.left.group); this.gun.add(this.right.group);
    // close both hands on the real shape, once
    const R = RIGHT, L = LEFT, tmp = new V(), at = (f: Fr, fn: (x: number, y: number, z: number) => number) => (x: number, y: number, z: number) => { tmp.set(x, y, z).applyQuaternion(f.q).add(f.p); return fn(tmp.x, tmp.y, tmp.z); };
    const grip = GRIP.slice();
    const rc = handCapsules(grip, false).map((c) => ({ a: c.a.applyQuaternion(R.q).add(R.p), b: c.b.applyQuaternion(R.q).add(R.p), r: c.r }));
    const held = (x: number, y: number, z: number) => Math.min(gunSdf(x, y, z), capSdf(rc, x, y, z));
    const support = wrapOn(L_START, at(L, held), true, [0, 1, 2, 3, 4], 0.002);
    const over = closeOn(pose([2, 20, 10, 5], [0, 20, 10, 5], [0, 20, 10, 5], [0, 20, 10, 5], [38, 30, 4, 4]), at(OVER, gunSdf), true);
    const nose = closeOn(pose([0, 24, 12, 6], [0, 24, 12, 6], [0, 24, 12, 6], [0, 24, 12, 6], [44, 24, 4, 4]), at(NOSE, gunSdf), true);
    this.poses = { grip, support, over, nose, mag: MAG, slap: pose([-4, 6, 8, 5], [0, 5, 9, 6], [4, 6, 11, 7], [10, 7, 14, 8], [58, 6, 8, 6]), reach: pose([-5, 14, 20, 12], [0, 20, 26, 14], [3, 26, 32, 16], [8, 32, 38, 18], [44, 16, 10, 8]), book: pose([-3, -4, 6, 4], [0, -4, 6, 4], [3, -4, 7, 4], [8, -2, 8, 4], [44, 34, 26, 14]), push: pose([-8, 6, 12, 8], [0, 6, 12, 8], [6, 8, 14, 8], [14, 12, 18, 10], [54, 14, 6, 6]) };
    this.right.group.position.copy(R.p); this.right.group.quaternion.copy(R.q); this.right.pose = grip.slice();
    // contact shade, worked out in the held position
    const lc = handCapsules(support, true).map((c) => ({ a: c.a.applyQuaternion(L.q).add(L.p), b: c.b.applyQuaternion(L.q).add(L.p), r: c.r }));
    const occ = (f: Fr, others: (x: number, y: number, z: number) => number) => (p: THREE.Vector3, n: THREE.Vector3) => { const a = p.clone().applyQuaternion(f.q).add(f.p), m = n.clone().applyQuaternion(f.q); let o = 0; for (const [d, w] of [[0.004, 0.5], [0.011, 0.35], [0.024, 0.28]] as const) o += w * c01(1 - others(a.x + m.x * d, a.y + m.y * d, a.z + m.z * d) / d); return Math.max(0.3, 1 - 0.8 * o); };
    this.right.update(true); this.right.shade(occ(R, (x, y, z) => Math.min(gunSdf(x, y, z), capSdf(lc, x, y, z))));
    this.left.pose = support.slice(); this.left.update(true); this.left.shade(occ(L, held));
    this.aoL = [this.left.mesh, this.left.sleeve].map((m) => (m.geometry.getAttribute('tint').array as Float32Array).slice());

    this.smokeMat = psMaterial({ tex: softDot(), blend: true, light: 'dynamic', opacity: 1, affine: 0 }); this.flashMat = psMaterial({ tex: star(), add: true, light: 'dynamic', glow: 1, affine: 0, double: true });
    const fg = new THREE.BufferGeometry(), fp: number[] = [], fu: number[] = [], fi: number[] = [];
    for (const [w, l, a] of [[0.05, 0.16, 0], [0.05, 0.16, Math.PI / 2]] as const) { const b = fp.length / 3, c = Math.cos(a), s = Math.sin(a); fp.push(-w * c, -w * s, 0.02, w * c, w * s, 0.02, w * c, w * s, -l, -w * c, -w * s, -l); fu.push(0, 0.35, 1, 0.35, 1, 1, 0, 1); fi.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    { const b = fp.length / 3, w = 0.075; fp.push(-w, -w, -0.01, w, -w, -0.01, w, w, -0.01, -w, w, -0.01); fu.push(0, 0, 1, 0, 1, 1, 0, 1); fi.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(fp.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); fg.setAttribute('tint', new THREE.Float32BufferAttribute(Array(fp.length / 3).fill(1), 1)); fg.setIndex(fi);
    this.flashMesh = new THREE.Mesh(fg, this.flashMat); this.flashMesh.visible = false; this.flashMesh.frustumCulled = false; this.gun.add(this.flashMesh);

    this.page = psMaterial({ tex: blank(), light: 'dynamic', affine: 0 }); this.buildBook();
    this.fallMag.visible = false; this.rig.add(this.fallMag);
    this.mats = [...gunMaterials(), gloveMat(), sleeveMat(), this.smokeMat, this.page, ...this.bookMats];
    this.setWorldLit(false);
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

  action(name: ViewAction) {
    if (name === 'holster') this.armed = false; else if (name === 'draw') { this.armed = true; if (this.time === 0) this.hide.x = 1; }
    else if (name === 'drag') this.dragging = true; else if (name === 'dragEnd') this.dragging = false; else this.act = { k: name, t: 0 };
  }
  setNotebook(tex: THREE.Texture | null) { this.bookOn = !!tex; if (tex && this.page.uniforms.map.value !== tex) this.page.uniforms.map.value = tex; }

  /** Where the gun visibly points, as a ray for the game's bullet. */
  boreWorld(playerCamera: THREE.Camera): { origin: THREE.Vector3; dir: THREE.Vector3 } {
    playerCamera.updateMatrixWorld(); const a = this.p?.aimOffset ?? { pitch: 0, yaw: 0 }, q = playerCamera.getWorldQuaternion(new Q());
    return { origin: playerCamera.getWorldPosition(new V()), dir: new V(-Math.sin(a.yaw) * Math.cos(a.pitch), Math.sin(a.pitch), -Math.cos(a.yaw) * Math.cos(a.pitch)).applyQuaternion(q).normalize() };
  }

  update(dt: number, p: Pistol, ctx: ViewContext, probe: Probe): void {
    dt = Math.min(Math.max(dt, 0), 0.05); this.time += dt; const fresh = this.p !== p; this.p = p;
    if (fresh) { this.shots = p.shots; this.ejects = p.ejects; this.drops = p.dropped; }
    // a checkpoint wound the gun back
    if (p.shots < this.shots) this.shots = p.shots; if (p.ejects < this.ejects) this.ejects = p.ejects; if (p.dropped < this.drops) this.drops = p.dropped;
    setProbe(this.mats, probe);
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
    const down = this.down.to((ctx.busy && !this.act && !this.bookOn) || this.dragging ? 1 : 0, dt), hide = this.hide.to(this.armed && !this.bookOn ? 0 : 1, dt), wall = this.wall.to(ctx.busy ? 0 : p.lower, dt), nb = this.nb.to(+this.bookOn, dt);

    // new shots
    while (this.shots < p.shots) { this.shots++; const lk = p.lockOn ? 0.6 : 1; this.kick.v += 0.95 * lk; this.roll.v += (this.shots & 1 ? 1 : -1) * 1.5 + 0.9 * (Math.random() - 0.5); const bare = !p.suppressed; this.flashT = 0; this.flashPow = p.suppressor === 'none' ? 1 : bare ? 0.8 : p.lastPop ? 0.2 : 0; this.flashMesh.rotation.z = Math.random() * 6; this.puff(4 + (bare ? 4 : 0), bare ? 1.5 : 1); if (!p.lockOn) this.jolt.v += 0.35; }
    const kick = this.kick.to(0, dt), roll = this.roll.to(0, dt), jolt = this.jolt.to(0, dt);
    const lx = this.ix.to(p.lagX, dt), ly = this.iy.to(p.lagY, dt);

    // something is wrong: he tips the port up to see it
    const cant = this.cant.to(!p.action && !this.act && (p.jam === 'stovepipe' || p.jam === 'ftf') ? 1 : !p.action && p.locked ? 0.4 : 0, dt) * (1 - 0.6 * ads);
    // -------- the action being performed
    const a = p.action, va = this.act; if (va) { va.t += dt; if (va.t > ACT[va.k as 'takedown'].dur) this.act = null; }
    const cur = this.act ? 'v' + this.act.k : a ? (a.kind === 'reload' || a.kind === 'magcheck' ? 'mag' : a.kind) : this.dragging ? 'drag' : this.bookOn ? 'book' : '';
    const g = a && !this.act ? gunTrack(p) : this.act ? curve(this.act.t, ACT[this.act.k as 'takedown'].gun) : [0, 0, 0, 0, 0, 0];
    const cut = cur !== this.mode; this.mode = cur; if (cut) this.gunB.cut(g); const o = this.gunB.run(g, dt);

    // -------- gun
    const bx = (Math.sin(f) * 0.9 * mo) * hip, by = (-Math.abs(Math.cos(f)) * 0.9 + 0.45) * mo * hip, breathe = Math.sin(t * 1.55) * 0.1 * hip;
    const pos = new V(
      0.079 + (o[0] + bx - strafe * 0.9 * hip - crouch * 0.9 * hip - cant * 2 * hip + wall * -1.5 + down * 1.5 + hide * 4) / 100 + lx * 0.32 * hip,
      -0.085 + (o[1] + by + breathe - p.air * 0.8 * hip + cant * 1.3 * hip + wall * -1.6 - down * 7 - hide * 26) / 100 + land * 0.32 * (0.35 + 0.65 * hip) - ly * 0.25 * hip,
      -0.305 + (o[2] + kick * 100 + wall * 8 + down * 1.5 + hide * 6 + mo * 0.8 * hip) / 100);
    const aimPt = dir.clone().multiplyScalar(14), look = lookQ(aimPt.clone().sub(pos)), hipF: Fr = { p: pos, q: look };
    // sights: the gun turns about the eye, so the notch and blade stay lined up wherever the bore goes
    const qA = lookQ(dir), eye = 0.262, adsF: Fr = { p: new V(0, -DIM.sightY, -DIM.rearSightZ - eye + kick * 0.8 + o[2] / 100).applyQuaternion(qA), q: qA };
    const e = ads * (1 - c01(hide)) * (1 - c01(down)), base: Fr = { p: hipF.p.clone().lerp(adsF.p, e), q: hipF.q.clone().slerp(adsF.q, e) };
    base.p.y -= Math.sin(e * Math.PI) * 0.006; // the gun rises into the line of sight, never straight across
    const extra = new THREE.Euler((o[3] + wall * 34 - down * 26 - hide * 34) * D, (o[4] + down * 16 + cant * 7 + wall * 9 + hide * 10) * D, (o[5] - 3.5 * hip * (1 - crouch * 0.4) - crouch * 7 * hip - lean * 7 * hip - strafe * 2.6 * hip + roll * 22 * (0.4 + 0.6 * hip) + jolt * 8 + cant * 21) * D, 'YXZ');
    base.q.multiply(new Q().setFromEuler(extra)); this.gun.position.copy(base.p); this.gun.quaternion.copy(base.q);
    this.gun.visible = this.hide.x < 0.97 || this.armed;

    // -------- moving parts
    const m = this.model; m.setSlide(p.slide); m.setHammer(p.hammer); m.setTrigger(p.trigger); m.setLock(p.lockOn ? 1 : 0); m.setSlideStop(p.locked ? 1 : 0); m.parts.can.visible = p.suppressor !== 'none';
    m.setMag(p.magIn ?? p.hand); m.setChamber(p.chamber === 'live' || p.chamber === 'dud' ? 'live' : p.chamber === 'case' ? 'case' : null);
    const br = m.parts.round, bc = m.parts.case, sz = p.slide * DIM.slideTravel;
    if (p.jam === 'ftf') { const s = p.ftfStage; br.position.set(0.0014, -0.0085, -0.0655 + sz - 0.001); br.rotation.set((50 - s * 7) * D, 0.06, 0); }
    else { br.position.set(0, 0, -0.0668 + sz); br.rotation.set(0, 0, 0); }
    if (p.jam === 'stovepipe') { bc.position.set(0.0035, 0.0045, -0.0815); bc.rotation.set(1.22, 0.1, -0.42); } else { bc.position.set(0, 0, -0.066 + sz); bc.rotation.set(0, 0, 0); }

    // -------- magazine in the hand
    const seat: Fr = { p: new V(...DIM.magTop), q: new Q().setFromAxisAngle(new V(1, 0, 0), -DIM.rake) }, drop = (d: number, tilt = 0): Fr => mul(base, mul(mul(seat, fr(0, -d, 0)), fr(0, 0, 0, tilt, 0, tilt * 0.4)));
    let magF = drop(0); const mt = a && (a.kind === 'reload' || a.kind === 'magcheck' || a.kind === 'reloadEmpty') ? this.magTrack(p, drop, base) : null; if (mt) magF = mt;
    if (cut && (cur === 'mag' || this.modeWas === 'mag')) this.magB.cut(magF); magF = this.magB.run(magF, dt); const rel = mul(inv(base), magF); m.parts.mag.position.copy(rel.p); m.parts.mag.quaternion.copy(rel.q); this.modeWas = cur;

    // -------- left hand
    const sup: Fr = mul(base, LEFT), P = this.poses, keys = this.leftKeys(p, base, sup, magF);
    const rk = this.reachK.to(this.reach && !a && !this.act && !this.bookOn && !this.dragging ? 1 : 0, dt);
    let L: Fr, lp: HandPose;
    if (keys) { const r = alongFrames(keys.t, keys.k); L = r.f; lp = r.pose; } else {
      const k = sm(rk) * (1 - 0.35 * ads); L = sup; lp = P.support;
      if (k > 0.001) { const w = axes(new V(-0.118, -0.128 + Math.sin(t * 2.1) * 0.0015, -0.335), [0.26, 0.34, -0.9], [-0.42, 0.78, 0.3]); L = { p: sup.p.clone().lerp(w.p, k), q: sup.q.clone().slerp(w.q, k) }; lp = mixPose(P.support, P.reach, k); }
      if (hide > 0.001) { L = { p: L.p.clone(), q: L.q.clone() }; if (nb > 0.001) { const w = this.bookHand(nb); L.p.lerp(w.p, sm(nb)); L.q.slerp(w.q, sm(nb)); lp = mixPose(lp, P.book, sm(nb)); } }
    }
    if (a?.kind === 'slidelock') { const k = Math.exp(-(((a.t - T.lock.flip) / 0.07) ** 2)); lp = lp.slice(); lp[16] -= 0.12 * k; lp[17] += 0.22 * k; lp[18] += 0.2 * k; }
    if (cut) { this.leftB.cut(L); this.poseB.cut(lp); } L = this.leftB.run(L, dt); lp = this.poseB.run(lp, dt);
    this.left.group.position.copy(L.p); this.left.group.quaternion.copy(L.q); this.left.pose = lp;
    this.arm(this.left, L, new V(-0.235, -0.36, -0.02)); this.left.update();
    // contact shade fades as the hand leaves the gun
    const n = Math.round(c01(1 - L.p.distanceTo(sup.p) / 0.05) * 12) / 12; if (n !== this.near) { this.near = n; [this.left.mesh, this.left.sleeve].forEach((h, i) => { const at = h.geometry.getAttribute('tint') as THREE.BufferAttribute, s = this.aoL[i]; for (let k = 0; k < s.length; k++) (at.array as Float32Array)[k] = 1 + (s[k] - 1) * n; at.needsUpdate = true; }); }

    // -------- right hand: finger off the trigger unless the gun is up
    const onT = this.trig.to(a && a.t < a.readyAt || down > 0.4 || hide > 0.4 || wall > 0.5 ? 0 : 1, dt), rp = P.grip.slice();
    for (let i = 0; i < 4; i++) rp[i] = mixN(R_STRAIGHT[i], mixN(R_TRIGGER[i], R_PULL[i], p.trigger), c01(onT));
    if (a?.kind === 'release' || a?.kind === 'reloadEmpty') { const k = Math.exp(-(((a.t - (a.kind === 'release' ? T.rel.hit : T.emp.slide)) / 0.07) ** 2)); rp[17] += 0.25 * k; rp[18] += 0.35 * k; }
    this.right.pose = rp; this.arm(this.right, mul(base, RIGHT), new V(0.215, -0.37, 0.0)); this.right.update();

    // -------- book, brass, smoke, flash
    this.book.visible = nb > 0.01; if (this.book.visible) { const w = this.bookFrame(nb); this.book.position.copy(w.p); this.book.quaternion.copy(w.q); }
    this.muzzle.set(0, 0, p.suppressor === 'none' ? DIM.bareMuzzleZ : DIM.muzzleZ).applyQuaternion(base.q).add(base.p); const mz = this.muzzle.clone(); this.muzzle.x /= zoom; this.muzzle.y /= zoom;
    this.brass(dt, p, base, zoom); this.smoke(dt, p, ctx, base, mz);
    this.flashT += dt; const fl = this.flashT < 0.045 ? 1 - this.flashT / 0.045 : 0; this.flash = fl * this.flashPow; this.flashMesh.visible = this.flash > 0.02; this.flashMesh.position.z = p.suppressor === 'none' ? DIM.bareMuzzleZ : DIM.muzzleZ; this.flashMesh.scale.setScalar(0.55 + 0.6 * this.flashPow); this.flashMat.uniforms.uOpacity.value = this.flash;
  }
  private modeWas = '';

  /** Aim the forearm from the wrist to a relaxed elbow. */
  private arm(h: HandMesh, f: Fr, elbow: THREE.Vector3) {
    const e = elbow.clone(); e.x += f.p.x * 0.35; e.y += Math.min(0, f.p.y + 0.12) * 0.6; h.fore.copy(e.sub(f.p).normalize().applyQuaternion(f.q.clone().invert()));
  }

  private magTrack(p: Pistol, drop: (d: number, tilt?: number) => Fr, base: Fr): Fr {
    const a = p.action!, t = a.t, k: [number, Fr][] = []; void base;
    if (a.kind === 'reloadEmpty') k.push([0, drop(0)], [T.emp.drop, drop(0)], [T.emp.drop + 0.002, POUCH], [T.emp.fresh, POUCH], [0.8, drop(0.075, -6)], [0.92, drop(0.03)], [T.emp.magIn, drop(0)]);
    else if (a.kind === 'reload') k.push([0, drop(0)], [T.magOut - 0.03, drop(0)], [T.magOut + 0.16, drop(0.115)], [0.6, drop(0.14, -16)], [T.tac.stow, POUCH], [T.tac.fresh, POUCH], [1.24, drop(0.085, -7)], [1.35, drop(0.03)], [T.tac.magIn, drop(0)]);
    else {
      const w = Math.sin(this.time * 1.3) * 0.0012, look = { ...fr(-0.022, 0.062 + w, -0.232, 20, -16, 5) };
      k.push([0, drop(0)], [T.magOut - 0.03, drop(0)], [T.magOut + 0.14, drop(0.11)], [0.76, look]);
      if (a.backAt < Infinity) { k.push([Math.max(0.77, a.backAt), look], [a.backAt + 0.24, drop(0.085, -7)], [a.backAt + 0.34, drop(0.03)], [a.backAt + T.chk.back, drop(0)]); }
    }
    return alongFrames(t, k.map(([q, f]) => [q, f, NOPOSE])).f;
  }

  /** What the left hand does in the current action, as frames in camera space. */
  private leftKeys(p: Pistol, base: Fr, sup: Fr, magF: Fr): { t: number; k: [number, Fr, HandPose][] } | null {
    const P = this.poses, a = p.action, S: [Fr, HandPose] = [sup, P.support], seatD = magF.p.distanceTo(new V(...DIM.magTop).applyQuaternion(base.q).add(base.p)), gone = sm((seatD - 0.012) / 0.075), hold = mul(magF, { p: MAGPUSH.p.clone().lerp(MAGHOLD.p, gone), q: MAGPUSH.q.clone().slerp(MAGHOLD.q, gone) }), held = mixPose(P.slap, P.mag, sm((seatD - 0.04) / 0.05)), over = mul(base, mul(fr(0, 0, p.slide * DIM.slideTravel), OVER));
    if (this.act) {
      const t = this.act.t, k = this.act.k;
      if (k === 'takedown') return { t, k: [[0, ...S], [0.09, axes(new V(-0.15, -0.09, -0.26), [0.3, 0.3, -0.9], [-0.6, 0.6, 0.5]), P.push], [0.2, axes(new V(-0.07, 0.0, -0.42), [0.45, 0.35, -0.8], [-0.6, 0.35, -0.7]), P.push], [0.3, axes(new V(-0.05, 0.01, -0.36), [0.6, 0.3, -0.7], [-0.6, 0.35, -0.7]), POSES.relaxed], [0.62, axes(new V(-0.06, -0.03, -0.3), [0.7, 0.25, -0.65], [-0.6, 0.35, -0.7]), POSES.fist], [0.95, ...S]] };
      if (k === 'throw') return { t, k: [[0, ...S], [0.08, axes(new V(-0.15, -0.1, -0.24), [0.1, 0.8, -0.4], [-0.3, 0.3, 0.9]), POSES.fist], [0.17, axes(new V(-0.11, -0.03, -0.4), [0.1, 0.25, -0.95], [-0.5, 0.85, 0.1]), P.push], [0.25, axes(new V(-0.1, -0.08, -0.42), [0.1, -0.2, -0.95], [-0.5, 0.85, 0.1]), POSES.relaxed], [0.45, ...S]] };
      return { t, k: [[0, ...S], [0.16, axes(new V(-0.09, -0.1, -0.4), [0.2, 0.25, -0.95], [-0.45, 0.85, 0.2]), P.reach], [0.28, axes(new V(-0.075, -0.09, -0.43), [0.2, 0.2, -0.95], [-0.45, 0.85, 0.2]), POSES.relaxed], [0.5, ...S]] };
    }
    if (a) {
      const t = a.t, wait: Fr = mul(base, axes(new V(-0.118, -0.15, 0.035), [0.3, 0.45, -0.85], [-0.8, 0.3, -0.3]));
      switch (a.kind) {
        case 'reload': return { t, k: [[0, ...S], [0.13, wait, P.push], [0.25, hold, held], [T.tac.magIn + 0.04, hold, held], [1.6, wait, P.push], [T.tac.dur, ...S]] };
        case 'magcheck': { const b = a.backAt + T.chk.back; return { t, k: a.backAt < Infinity ? [[0, ...S], [0.13, wait, P.push], [0.25, hold, held], [b + 0.04, hold, held], [b + 0.15, wait, P.push], [a.dur, ...S]] : [[0, ...S], [0.13, wait, P.push], [0.25, hold, held], [1e6, hold, held]] }; }
        case 'reloadEmpty': return { t, k: [[0, ...S], [0.2, axes(new V(-0.14, -0.24, -0.26), [0.1, 0.2, -0.95], [-0.7, 0.6, 0.1]), POSES.relaxed], [0.44, hold, P.reach], [T.emp.fresh + 0.02, hold, held], [T.emp.magIn + 0.05, hold, held], [1.14, wait, P.push], [1.34, ...S]] };
        case 'rack': { const past = mul(base, mul(fr(0, 0.012, 0.075), OVER)); return { t, k: [[0, ...S], [0.07, mul(base, mul(fr(-0.03, 0.02, 0.01), OVER)), P.reach], [T.rack.grab, over, P.over], [T.rack.rel, over, P.over], [T.rack.rel + 0.06, past, P.reach], [T.rack.dur, ...S]] }; }
        case 'presscheck': { const n = mul(base, mul(fr(0, 0, p.slide * DIM.slideTravel), NOSE)); return { t, k: [[0, ...S], [0.12, mul(base, mul(fr(-0.02, -0.03, 0.02), NOSE)), P.reach], [T.press.grab, n, P.nose], [T.press.close + 0.06, n, P.nose], [T.press.dur, ...S]] }; }
        case 'slidelock': case 'release': return null;
      }
    }
    if (this.dragging) return { t: 0, k: [[0, axes(new V(-0.105 + Math.sin(this.footPhase) * 0.006, -0.115 + Math.cos(this.footPhase * 2) * 0.004, -0.34), [0.12, -0.55, -0.83], [-0.25, 0.85, -0.5]), POSES.fist]] };
    return null;
  }

  private brass(dt: number, p: Pistol, base: Fr, zoom: number) {
    while (this.ejects < p.ejects) {
      this.ejects++; const live = p.lastEjectLive, hand = p.action?.kind === 'rack', pool = live ? this.freeLive : this.freeCases, o = pool.pop() ?? partMesh(live ? 'round' : 'case');
      const q = new V(0.012, 0.006, DIM.portZ + 0.012).applyQuaternion(base.q).add(base.p), r = Math.random, v = (hand ? new V(0.55 + r() * 0.3, 0.75 + r() * 0.3, 0.35) : new V(1.5 + r() * 0.6, 1.5 + r() * 0.5, 0.75 + r() * 0.5)).applyQuaternion(base.q);
      o.position.copy(q); o.quaternion.copy(base.q); this.rig.add(o); o.visible = true; this.cases.push({ o, p: q, v, w: new V(14 + r() * 16, (r() - 0.5) * 20, (r() - 0.3) * 18).multiplyScalar(hand ? 0.5 : 1), t: 0, live });
    }
    for (let i = this.cases.length - 1; i >= 0; i--) {
      const c = this.cases[i]; c.t += dt; c.v.y -= 9.81 * dt; c.p.addScaledVector(c.v, dt); c.o.position.copy(c.p); const s = c.w.length(); c.o.quaternion.multiply(new Q().setFromAxisAngle(c.w.clone().divideScalar(s), s * dt));
      if (c.t > (this.onCase ? 0.24 : 0.8)) { this.onCase?.(new V(c.p.x / zoom, c.p.y / zoom, c.p.z), new V(c.v.x / zoom, c.v.y / zoom, c.v.z), c.live); c.o.visible = false; (c.live ? this.freeLive : this.freeCases).push(c.o); this.cases.splice(i, 1); }
    }
    if (this.drops < p.dropped) { this.drops = p.dropped; const s = mul(base, { p: new V(...DIM.magTop), q: new Q().setFromAxisAngle(new V(1, 0, 0), -DIM.rake) }); this.fall = { p: s, v: new V(0, -1.1, 0.27).applyQuaternion(base.q), t: 0 }; }
    if (this.fall) { const f = this.fall; f.t += dt; f.v.y -= 9.81 * dt; f.p.p.addScaledVector(f.v, dt); f.p.q.multiply(new Q().setFromAxisAngle(new V(1, 0, 0.3).normalize(), 1.8 * dt)); this.fallMag.position.copy(f.p.p); this.fallMag.quaternion.copy(f.p.q); this.fallMag.visible = f.t < 0.6; if (f.t > 0.6) this.fall = null; }
  }

  private want: { n: number; s: number } = { n: 0, s: 1 };
  private puff(n: number, s: number) { this.want = { n: this.want.n + n, s }; }
  private emit(p: THREE.Vector3, v: THREE.Vector3, life: number, s: number, g: number, a: number) {
    let q = this.puffs.find((x) => x.t >= x.life); if (!q) { if (this.puffs.length >= 26) return; const m = new THREE.Mesh(quad(), this.smokeMat.clone()); const u = (m.material as PsMaterial).uniforms; for (const k of Object.keys(G)) u[k] = (this.smokeMat.uniforms as never)[k]; u.uAmb = this.smokeMat.uniforms.uAmb; u.uKeyCol = this.smokeMat.uniforms.uKeyCol; u.uKeyDir = this.smokeMat.uniforms.uKeyDir; u.uAmbFlash = this.smokeMat.uniforms.uAmbFlash; u.map = this.smokeMat.uniforms.map; m.frustumCulled = false; m.renderOrder = 5; this.rig.add(m); q = { m, p: new V(), v: new V(), t: 0, life: 1, s: 1, g: 0, a: 1 }; this.puffs.push(q); }
    q.p.copy(p); q.v.copy(v); q.t = 0; q.life = life; q.s = s; q.g = g; q.a = a; q.m.rotation.z = Math.random() * 6;
  }
  private smoke(dt: number, p: Pistol, ctx: ViewContext, base: Fr, mz: THREE.Vector3) {
    const r = Math.random, fwd = new V(0, 0, -1).applyQuaternion(base.q), port = new V(0.004, 0.012, DIM.portZ).applyQuaternion(base.q).add(base.p);
    for (; this.want.n > 0; this.want.n--) this.emit(mz.clone(), fwd.clone().multiplyScalar(0.25 + r() * 0.5).add(new V((r() - 0.5) * 0.09, 0.03 + r() * 0.06, 0)), 0.35 + r() * 0.35, 0.013 * this.want.s, 0.1 * this.want.s, 0.16);
    // a hot can keeps smoking, and the smoke climbs through the sight picture
    this.smokeT -= dt * p.heat; if (p.heat > 0.12 && this.smokeT < 0) { this.smokeT = 0.03; const a = r() < 0.72; this.emit(a ? mz.clone() : port, new V((r() - 0.5) * 0.02 - this.vel.x * 0.05, 0.07 + r() * 0.05, 0.03 + r() * 0.03), 0.7 + r() * 0.6, 0.0055, 0.028, 0.2 * p.heat); }
    // breath in cold air
    if (ctx.cold > 0.45) { const out = Math.sin(p.clock * 1.55 + 0.4); this.breathT -= dt; if (out > 0.55 && this.breathT < 0) { this.breathT = 0.09; this.emit(new V((r() - 0.5) * 0.03, -0.1, -0.2), new V((r() - 0.5) * 0.05, 0.05, -0.3), 1.1, 0.03, 0.09, 0.17 * ctx.cold); } }
    for (const q of this.puffs) { q.t += dt; const k = q.t / q.life; q.m.visible = k < 1; if (k >= 1) continue; q.v.multiplyScalar(Math.exp(-dt * 2.2)); q.v.y += dt * 0.035; q.p.addScaledVector(q.v, dt); q.m.position.copy(q.p); q.m.scale.setScalar(q.s + q.g * Math.sqrt(k)); q.m.rotation.z += dt * 0.4; (q.m.material as PsMaterial).uniforms.uOpacity.value = q.a * (1 - k) * Math.min(1, k * 7); }
  }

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

const NOPOSE: HandPose = [];
/** Glide through keyed frames; the hand's pose follows. */
function alongFrames(t: number, k: [number, Fr, HandPose][]): { f: Fr; pose: HandPose } {
  const n = k.length; if (t <= k[0][0]) return { f: k[0][1], pose: k[0][2] }; if (t >= k[n - 1][0]) return { f: k[n - 1][1], pose: k[n - 1][2] };
  let i = 0; while (t > k[i + 1][0]) i++;
  const u = (t - k[i][0]) / (k[i + 1][0] - k[i][0]), e = sm(u), a = k[i][1], b = k[i + 1][1];
  const v = curve(t, k.map(([q, f]) => [q, f.p.x, f.p.y, f.p.z]));
  return { f: { p: new V(v[0], v[1], v[2]), q: a.q.clone().slerp(b.q, e) }, pose: k[i][2].length ? mixPose(k[i][2], k[i + 1][2], e) : NOPOSE };
}
const lookQ = (d: THREE.Vector3) => { const l = Math.hypot(d.x, d.z), y = Math.atan2(-d.x, -d.z), x = Math.atan2(d.y, l); return new Q().setFromEuler(new THREE.Euler(x, y, 0, 'YXZ')); };

/** Magazine work happens up in view, a little further out. */
const lift = (o: number[]) => { const y = Math.max(0, o[1]); o[1] += y * 1.35; o[2] -= y * 1.5; return o; };
/** Gun offsets by time: [t, x, y, z cm, muzzle up, muzzle left, roll (top to the left) degrees]. */
function gunTrack(p: Pistol): number[] {
  const a = p.action!, t = a.t;
  switch (a.kind) {
    case 'reload': return lift(curve(t, [[0, 0, 0, 0, 0, 0, 0], [0.24, -3, 3.4, 1.5, 17, 12, -26], [0.34, -3.2, 3.9, 1.5, 19, 13, -29], [0.8, -2.6, 2.6, 2.2, 15, 11, -25], [1.3, -3.4, 3.2, 1.6, 19, 14, -30], [1.4, -3.4, 2.7, 1.8, 17, 14, -30], [1.46, -3.2, 4.3, 1.6, 23, 13, -27], [1.62, -0.8, 0.9, 0.5, 5, 4, -7], [1.86, 0, 0, 0, 0, 0, 0]]));
    case 'magcheck': { const k = [[0, 0, 0, 0, 0, 0, 0], [0.24, -3, 3.4, 1.5, 17, 12, -26], [0.34, -3.2, 3.9, 1.5, 19, 13, -29], [0.75, 0.8, -1.2, 2.5, 6, 16, -16]]; if (a.backAt < Infinity) { const b = Math.max(0.76, a.backAt); k.push([b, 0.8, -1.2, 2.5, 6, 16, -16], [b + 0.3, -3.2, 3, 1.6, 18, 14, -29], [b + 0.45, -3.1, 4.2, 1.6, 22, 13, -27], [b + 0.72, 0, 0, 0, 0, 0, 0]); } return lift(curve(t, k)); }
    case 'reloadEmpty': return lift(curve(t, [[0, 0, 0, 0, 0, 0, 0], [0.13, -2, 2.8, 1.2, 14, 8, -14], [0.45, -3, 3, 1.5, 15, 12, -26], [0.88, -3.4, 2.8, 1.7, 18, 14, -30], [0.96, -3.4, 2.6, 1.8, 17, 14, -30], [1.02, -3.2, 4.2, 1.6, 23, 13, -27], [1.24, -1.6, 2, 0.8, 9, 6, -10], [1.29, -1.4, 1.5, 0.2, 5, 5, -9], [1.45, -0.4, 0.4, 0.2, 2, 1, -2], [1.68, 0, 0, 0, 0, 0, 0]]));
    case 'rack': return curve(t, [[0, 0, 0, 0, 0, 0, 0], [0.14, -3.4, 2.6, -3, 5, 17, 24], [0.24, -3.4, 2.8, -1.8, 8, 18, 27], [0.31, -3.4, 2.8, -2, 7, 18, 26], [0.37, -2.8, 2.2, -4, 0, 14, 19], [0.6, 0, 0, 0, 0, 0, 0]]);
    case 'release': return curve(t, [[0, 0, 0, 0, 0, 0, 0], [0.12, -0.8, 1.2, 0.8, 4, 2, -6], [0.19, -0.6, 0.6, -0.2, -2, 2, -4], [0.42, 0, 0, 0, 0, 0, 0]]);
    case 'slidelock': return curve(t, [[0, 0, 0, 0, 0, 0, 0], [0.12, -1, 2, 0.5, 5, -9, -20], [0.2, -1, 1.8, 0.5, 4, -9, -21], [0.36, 0, 0, 0, 0, 0, 0]]);
    case 'presscheck': return curve(t, [[0, 0, 0, 0, 0, 0, 0], [0.24, -5.4, 4.6, 0, -6, 26, 32], [0.36, -6, 5.6, 0.8, -9, 30, 38], [0.84, -6, 5.6, 1, -9, 31, 39], [0.92, -4.4, 4, 0.4, -6, 20, 25], [1.16, 0, 0, 0, 0, 0, 0]]);
  }
}
const ACT = {
  takedown: { dur: 0.95, gun: [[0, 0, 0, 0, 0, 0, 0], [0.09, 1.5, -1, 5, 12, 6, 6], [0.2, -3, 3, -9, 20, 22, 14], [0.32, -3.4, 2, -6, 14, 26, 18], [0.6, -2, -1, -2, 4, 22, 12], [0.95, 0, 0, 0, 0, 0, 0]] },
  throw: { dur: 0.45, gun: [[0, 0, 0, 0, 0, 0, 0], [0.15, 0.8, -1.2, 1, -2, 3, 3], [0.45, 0, 0, 0, 0, 0, 0]] },
  interact: { dur: 0.5, gun: [[0, 0, 0, 0, 0, 0, 0], [0.18, 0.9, -1.4, 1.6, -3, 4, 3], [0.3, 0.9, -1.4, 1.6, -3, 4, 3], [0.5, 0, 0, 0, 0, 0, 0]] },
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
  v.model.root.position.set(0, 0, 0); v.model.root.quaternion.identity(); v.left.group.position.copy(f.p); v.left.group.quaternion.copy(f.q); v.left.pose = P[what]; const e = (h: HandMesh, fr: Fr, to: THREE.Vector3) => { h.fore.copy(to.clone().sub(fr.p).normalize().applyQuaternion(fr.q.clone().invert())); h.update(true); };
  e(v.right, RIGHT, new V(0.13, -0.27, 0.33)); e(v.left, f, new V(-0.3, -0.27, 0.3)); g.add(v.model.root, v.left.group); if (!gun) for (const n in v.model.parts) v.model.parts[n as 'slide'].visible = false; return g;
}
