import * as THREE from 'three';
import { POSES, pose, type HandPose } from './hands';
import { GUN, traced, type GunName } from './guns';
import { HOLDS, type Hold } from './longHolds';
import { WAYS } from './longWays';
import { HOLD, type LongGun } from './longgun';
import { LongModel, TAKE, longMat } from './longModel';
import { axes, c01, curve, fr, inv, mixN, mixPose, mul, NOPOSE, alongFrames, sm, type Fr, type Key, type V3 } from './motion';
import { near, type Move } from './moves';
import * as SG from './shotgunView';

/** How a captured gun is held and worked, as seen by the man who holds it. The guns differ in measurements; the order of the hands comes from `Times` in longgun.ts. */
const V = THREE.Vector3, Q = THREE.Quaternion, D = Math.PI / 180;
interface Feel { /** gun's frame at the hip in camera space, metres */ hip: V3; /** degrees: top of the gun to the left at the hip */ roll: number; /** push into the shoulder and upward twitch of a shot, against the pistol */ kick: number; twist: number; flash: number; /** case thrown: right, up, back, m/s */ brass: V3; /** where the gun is while its handle is worked, as in `track`: the handle turned to the hand */ cock: number[] }
const FEEL: Record<GunName, Feel> = {
  mp5: { hip: [0.082, -0.205, -0.235], roll: -4, kick: 0.24, twist: 0.12, flash: 0.75, brass: [2.6, 0.9, -1.0], cock: [-2.6, 2.6, 0, 7, 9, 7] }, akms: { hip: [0.085, -0.2, -0.235], roll: -4, kick: 0.5, twist: 0.3, flash: 1.15, brass: [2.8, 1.1, -1.8], cock: [-3, 2.4, 0.6, 5, 10, 30] }, aks74u: { hip: [0.085, -0.2, -0.235], roll: -4, kick: 0.36, twist: 0.2, flash: 1.5, brass: [2.8, 1.1, -1.4], cock: [-3, 2.4, 0.6, 5, 10, 30] },
  skorpion: { hip: [0.08, -0.148, -0.28], roll: -4, kick: 0.3, twist: 0.3, flash: 0.6, brass: [0.2, 2.6, 0.3], cock: [-2.4, 2.4, 0.4, 7, 6, -12] }, uzi: { hip: [0.082, -0.18, -0.25], roll: -4, kick: 0.26, twist: 0.14, flash: 0.75, brass: [2.4, 1.0, 0.2], cock: [-2.4, 1.6, 0.4, 6, 9, 2] }, p1: { hip: [0.079, -0.135, -0.3], roll: -3.5, kick: 1.1, twist: 1.1, flash: 0.9, brass: [-1.6, 1.4, 0.6], cock: [-2.2, 0.6, -5, 7, 58, 34] },
  ferrant: { hip: [0.09, -0.185, -0.215], roll: -5, kick: 1.5, twist: 0.75, flash: 0.3, brass: [2.3, 1.2, -0.7], cock: [-3, 2.6, 1, 6, 10, 28] },
};
const POUCH = fr(-0.15, -0.42, -0.17, -50, 25, 10), REACH = pose([-5, 14, 20, 12], [0, 20, 26, 14], [3, 26, 32, 16], [8, 32, 38, 18], [44, 16, 10, 8]);
/** the hand above the slide of a pistol, fingers opened over its top, and on the way there beside it */
const STRETCHED = pose([-5, 36, 34, 16], [-6, 33, 36, 16], [-8, 30, 36, 16], [-9, 30, 38, 18], [34, 20, -2, 6]);
/** the whole hand come down on something from above */
const CHOP = pose([-3, 8, 10, 6], [0, 8, 10, 6], [3, 9, 12, 7], [8, 12, 14, 8], [30, 12, 8, 6]);

const BESIDE = new V(Math.sin(23 * D) * Math.cos(40 * D), Math.sin(40 * D), Math.cos(23 * D) * Math.cos(40 * D));
/** where the gun is held while its butt is fed, as in `track` */
const BUTT: Partial<Record<GunName, number[]>> = { uzi: [-3, 9, -3, 24, 10, -30], p1: [-3, 10, -2, 27, 12, -32] };
const V0 = new V(), V1 = new V(), Q0 = new Q();
export class LongView {
  model: LongModel; feel: Feel; hip: THREE.Vector3; private grip: Hold; private fore: Hold; private magHold: Fr; private magPose: HandPose; private bolt: Hold; private slap?: Hold; private straight: HandPose; private T;
  /** eye to gun: the rear sight at its distance, the front one behind it on the line of the bore */ private aimP = new V(); private aimQ = new Q();
  constructor(readonly name: GunName) {
    this.model = new LongModel(name, longMat(name)); this.feel = FEEL[name]; this.hip = new V(...this.feel.hip); const get = (k: string) => HOLDS[`${name}_${k}`] ?? HOLDS[`mp5_${k}`]; this.grip = get('grip'); this.fore = get('fore'); this.bolt = get('bolt'); this.slap = HOLDS[`${name}_slap`]; const m = get('mag'); this.magHold = mul(inv({ p: this.model.mouth.clone(), q: new Q() }), m.f); this.magPose = m.pose; this.T = null as unknown as LongGun['w']['t'];
    this.straight = this.grip.pose.slice(); const own = HOLDS[`${name}_straight`]; if (own) this.straight = own.pose; else [-17, 24, 6, 6].forEach((a, i) => { this.straight[i] = a * D; });
    const T = TAKE[name], at = traced(name), r = new V(...at(0, ...T.rear)), f = new V(...at(0, ...T.front)); this.aimQ.setFromUnitVectors(f.clone().sub(r).normalize(), new V(0, 0, -1)); this.aimP.copy(r).applyQuaternion(this.aimQ).negate(); this.aimP.z -= T.eye;
  }
  /** points on the gun a forearm may come near, gun frame: those behind the grip for the right one, all for the left */
  private edges(): THREE.Vector3[] {
    const o: THREE.Vector3[] = [], seen = new Set<number>(), M = new THREE.Matrix4(), t = [new V(), new V(), new V()], q = new V(); this.model.root.updateMatrixWorld(true);
    this.model.body.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; const p = m.geometry.getAttribute('position'), i = m.geometry.index, n = i ? i.count : p.count; M.copy(this.model.root.matrixWorld).invert().multiply(m.matrixWorld); for (let k = 0; k + 2 < n; k += 3) { t.forEach((v, j) => v.fromBufferAttribute(p, i ? i.getX(k + j) : k + j).applyMatrix4(M)); for (let j = 0; j < 3; j++) { const a = t[j], b = t[(j + 1) % 3], N = Math.min(24, Math.ceil(a.distanceTo(b) / 0.02)); for (let u = 0; u < N; u++) { q.copy(a).lerp(b, u / N); const key = Math.round(q.x * 60) + 100 + (Math.round(q.y * 60) + 100) * 300 + (Math.round(q.z * 60) + 100) * 90000; if (!seen.has(key)) { seen.add(key); o.push(q.clone()); } } } } }); return o;
  }
  private near: THREE.Vector3[] | null = null;
  /** Turns a forearm (`v`, from the wrist to the elbow, hand frame) out of the stock's way. `hand`: in the gun's frame. */
  clear(v: THREE.Vector3, hand: Fr, left: boolean) {
    if (this.name === 'uzi' && !left) v.lerp(BESIDE, 0.65).normalize(); /* past the folded stock on its right side, whichever way the gun is turned: the elbow comes along */ const P = (this.near ??= this.edges()), i = Q0.copy(hand.q).invert(); for (let k = 0; k < 6; k++) { let worst = 0, zz = 1; for (const p of P) { if (!left && p.z < hand.p.z + 0.012) continue; V0.copy(p).sub(hand.p).applyQuaternion(i); const z = V0.dot(v); if (z < 0.026 || z > 0.24) continue; const r = z < 0.074 ? 0.034 + (z - 0.026) * 0.17 : 0.042 + (z - 0.074) * 0.06, d = r - Math.sqrt(Math.max(0, V0.lengthSq() - z * z)); if (d > worst) { worst = d; zz = z; V1.copy(V0).addScaledVector(v, -z); } } if (worst < 0.0005) return; const l = V1.length(); if (l < 1e-4) return; v.addScaledVector(V1, -(worst * 0.8 / Math.max(0.05, zz)) / l).normalize(); }
  }
  /** On the sights: `q` is where the bore looks. */
  aimed(q: THREE.Quaternion, back: number): Fr { const p = this.aimP.clone(); p.z += back; return { p: p.applyQuaternion(q), q: q.clone().multiply(this.aimQ) }; }
  /** The left elbow out to the side, 0..1: when the flat hand comes down on the MP5's handle, so that the arm does not hide the gun. */
  wide(g: LongGun): number { const a = g.action, at = this.name !== 'mp5' ? 0 : a?.kind === 'slap' ? SLAP.close : a?.kind === 'reloadEmpty' ? g.w.t.emp.close : 0; return at ? sm((a!.t - at + 0.55) / 0.35) * (1 - sm((a!.t - at - 0.08) / 0.3)) : 0; }
  rest(): [Fr, HandPose] { return [this.fore.f, this.fore.pose]; }
  /** Trigger hand: finger along the side, on the trigger, pulled; the thumb works the selector. */
  hand(on: number, pull: number, g: LongGun): [Fr, HandPose] {
    const p = this.grip.pose.slice(), out = WAYS[`${this.name} trigger>straight`], k = c01(on), way = out && k > 0 && k < 1 ? alongFrames(1 - k, [[0, this.grip.f, p], ...out, [1, this.grip.f, this.straight]]).pose : null; /* out of the guard sideways, then forward */ for (let i = 0; i < 4; i++) p[i] = (way ? way[i] : mixN(this.straight[i], p[i], k)) + (i === 2 ? 7 * D * pull * k : 0); const a = g.action; if (a?.kind === 'slidelock' && this.name[0] === 'a') { const k = Math.exp(-(((a.t - 0.12) / 0.08) ** 2)); p[0] -= 0.1 * k; p[1] = mixN(p[1], -0.12, k); /* the lever is on the right: the forefinger lifts it */ } else if (a?.kind === 'slidelock') { const k = Math.exp(-(((a.t - 0.12) / 0.07) ** 2)); p[16] += 0.25 * k; p[17] -= 0.2 * k; p[18] += 0.22 * k; } return [this.grip.f, p];
  }
  parts(g: LongGun, dt = 0) { const R = GUN[this.name].rounds, n = g.magIn ?? g.hand, m = this.model, a = g.action, semi = +(g.mode === 'semi'), turn = a?.kind === 'slidelock' ? sm((a.t - 0.07) / 0.1) : 1, was = a?.kind === 'slidelock' && a.t < 0.12 ? semi : 1 - semi, to = 1 - was, look = a?.kind === 'magcheck' ? sm((a.t - 0.95) / 0.12) * (1 - sm((a.t - 1.22) / 0.12)) : 0; const after = g === this.fake ? 0 : this.flying(dt); m.setHandle(Math.max(g.handle, after), this.lifted(g)); m.setLever(a?.kind === 'slidelock' ? was + (to - was) * turn : semi); m.setTrigger(g.trigger); m.setBolt(Math.max(g.slide, after)); m.setPort(this.name === 'mp5' || this.name === 'uzi' ? g.slide : g.handle, (a?.kind === 'presscheck' || a?.kind === 'slap' /* in the claw of the bolt, out of sight behind the port */) && (g.w.bolt === 'open' ? !!g.magIn : g.chamber === 'live')); m.mag.visible = n !== null; m.setMag(n && g.magIn === null ? n / R : null, look); /* in the gun nobody sees it */ if (this.name === 'ferrant') { m.mag.visible = g.hand !== null; m.setTube(!!g.magIn, SG.gate(g), a?.kind === 'magcheck' ? c01(1 - (g.magIn ?? 0) / 6) * look2(a) : 0); m.setPort(g.slide, g.chamber === 'live'); } }

  /** MP5: how far the handle is turned up into its notch */
  private lifted(g: LongGun): number { const a = g.action; return this.name !== 'mp5' || !g.hung || g.handle < 0.98 ? 0 : a?.kind === 'reloadEmpty' ? sm((a.t - g.w.t.emp.back) / 0.1) : a?.kind === 'slap' ? sm((a.t - SLAP.back) / 0.1) : 1; }
  /** Gun offsets as in viewmodel.ts: [x, y, z cm, muzzle up, muzzle left, roll (top to the left) degrees]. */
  track(g: LongGun): number[] {
    const a = g.action!, t = a.t, T = g.w.t, O = [0, 0, 0, 0, 0, 0], C = this.feel.cock, c = (x = 0, y = 0, z = 0, u = 0, l = 0, r = 0) => [C[0] + x, C[1] + y, C[2] + z, C[3] + u, C[4] + l, C[5] + r], K = (...k: number[][]) => up(curve(t, k));
    const own = this.name === 'ferrant' ? SG.track(g) : null; if (own) return own;
    const B = BUTT[this.name], b = (x = 0, y = 0, z = 0, u = 0, l = 0, r = 0) => [B![0] + x, B![1] + y, B![2] + z, B![3] + u, B![4] + l, B![5] + r];
    if (B) { /* the magazine goes into the butt: the gun comes up before the face and turns its foot to the left hand, so that he sees what he does */
      const seat = (i: number): number[][] => [[i - 0.14, ...b(-0.2, 0.2, 0, 1, 1, -2)], [i - 0.02, ...b(-0.2, -0.3, 0.1, 0, 1, -2)], [i + 0.05, ...b(0, 0.9, -0.1, 2.5, 0, 0)]], pull = (o: number): number[][] => [[o - 0.16, ...b()], [o + 0.06, ...b(0, 0.7, 0, 2, 1, -1)]];
      if (a.kind === 'reload') { const q = T.tac; return K([0, ...O], ...pull(q.out), [q.stow, ...b(0.2, -0.6, 0.3, -1, -1, 2)], ...seat(q.in), [q.ready, ...B.map((v) => v * 0.6)], [q.dur, ...O]); }
      if (a.kind === 'magcheck') { const q = T.tac, away = [1.4, -1.5, 2, 3, 12, -9], k = [[0, ...O], ...pull(q.out), [q.out + 0.45, ...away]]; if (a.backAt < Infinity) { const e = Math.max(q.out + 0.46, a.backAt); k.push([e, ...away], ...seat(e + T.chk.back), [e + T.chk.back + T.chk.tail, ...O]); } return up(curve(t, k)); }
      if (a.kind === 'reloadEmpty') { const q = T.emp; return K([0, ...O], ...pull(q.drop), ...seat(q.in), [q.grab, ...c()], [q.back, ...c(0, 0.2, 1.5, 2, 0, 1)], [q.close + 0.05, ...c(0.3, -0.3, -0.3, -2, -1, -1)], [q.dur, ...O]); }
    }
    switch (a.kind) {
      case 'reload': { const q = T.tac; return K([0, ...O], [q.out - 0.16, -1.5, 3.2, 1, 9, 9, -17], [q.out + 0.06, -1.6, 4, 1, 11, 10, -19], [q.stow, -1.4, 3, 1.4, 9, 9, -16], [q.in - 0.14, -1.8, 3.4, 1, 11, 11, -20], [q.in - 0.02, -1.8, 3, 1.1, 10, 11, -20], [q.in + 0.05, -1.7, 4.2, 0.9, 13, 10, -18], [q.ready, -0.6, 1, 0.4, 3, 4, -6], [q.dur, ...O]); }
      case 'magcheck': { const q = T.tac, k = [[0, ...O], [q.out - 0.16, -1.5, 3.2, 1, 9, 9, -17], [q.out + 0.06, -1.6, 4, 1, 11, 10, -19], [q.out + 0.45, 1.4, -1.5, 2, 3, 12, -9]]; if (a.backAt < Infinity) { const b = Math.max(q.out + 0.46, a.backAt); k.push([b, 1.4, -1.5, 2, 3, 12, -9], [b + T.chk.back - 0.1, -1.8, 3.2, 1.1, 10, 11, -20], [b + T.chk.back + 0.05, -1.7, 4.2, 0.9, 13, 10, -18], [b + T.chk.back + T.chk.tail, ...O]); } return up(curve(t, k)); }
      case 'reloadEmpty': { const q = T.emp, first = q.back < q.drop; return first ? K([0, ...O], [q.grab, -2.6, 2.6, 0, 7, 9, 7], [q.back, -2.6, 2.8, 1.4, 9, 9, 8], [q.drop - 0.2, -1.6, 3.2, 1, 10, 9, -16], [q.drop + 0.05, -1.7, 3.8, 1, 11, 10, -19], [q.in - 0.14, -1.8, 3.4, 1, 11, 11, -20], [q.in - 0.02, -1.8, 3, 1.1, 10, 11, -20], [q.in + 0.05, -1.7, 4.2, 0.9, 13, 10, -18], [q.close - 0.08, -2.4, 3.2, 0, 8, 8, 5], [q.close + 0.03, -2.4, 2.2, 0, 3, 8, 7], [q.dur, ...O]) : K([0, ...O], [q.drop - 0.12, -1.5, 3.2, 1, 9, 9, -17], [q.drop + 0.06, -1.6, 4, 1, 11, 10, -19], [q.in - 0.14, -1.8, 3.4, 1, 11, 11, -20], [q.in + 0.05, -1.7, 4.2, 0.9, 13, 10, -18], [q.grab, ...c()], [q.back, ...c(0, 0.2, 1.5, 2, 0, 1)], [q.close + 0.05, ...c(0.3, -0.3, -0.3, -2, -1, -1)], [q.dur, ...O]); }
      case 'rack': case 'release': { const q = T.cock, two = c(0.1, 0, 0.2, 1, 0, 1); /* two pulls: the gun stays up in between */ return K([0, ...(a.pull === 2 ? two : O)], [q.grab, ...c()], [q.back, ...c(0, 0.2, 1.6, 2, 0, 1)], [q.rel, ...c(0, 0.2, 1.4, 1, 0, 1)], [q.rel + 0.06, ...c(0.4, -0.3, -0.4, -3, -2, -1)], [q.dur, ...(a.pull === 1 ? two : O)]); }
      case 'presscheck': { const q = T.press; return K([0, ...O], ...this.peek(q), [q.dur, ...O]); }
      case 'slap': { const q = SLAP, IN = [-5.4, 1.5, 0.5, 27, -34, 34]; /* less over on its side than for the press check: the hand under it can turn no further */ return K([0, ...O], [q.grab, -2.6, 2.6, 0, 7, 9, 7], [q.back, -2.6, 2.8, 1.4, 9, 9, 8], [q.look, ...IN], [q.look + 0.35, ...IN.map((x, i) => x + [0.3, 0.2, 0, 1.5, 1, 3][i])], [q.seen, ...IN], [q.close - 0.16, 1.6, 2.6, 0, 6, 4, 2], [q.close - 0.03, 1.6, 2.8, 0, 7, 4, 1], [q.close + 0.04, 1.7, 1.5, 0.2, 1, 4, 4], [q.close + 0.2, 0.3, 1.6, 0.2, 3, 4, 2], [q.dur, ...O]); }
      case 'turn': { const q = TURN, away = [2.6, -2.2, 2.4, 1, 13, -7]; return K([0, ...O], [q.out - 0.16, -1.5, 3.2, 1, 9, 9, -17], [q.out + 0.06, -1.6, 4, 1, 11, 10, -19], [q.side, ...away], [q.top, ...away.map((x, i) => x + [0.2, -0.3, 0.1, -1, 1, 1][i])], [q.back, ...away], [q.in - 0.1, -1.8, 3.2, 1.1, 10, 11, -20], [q.in + 0.05, -1.7, 4.2, 0.9, 13, 10, -18], [q.tug - 0.05, -1.7, 3.6, 0.9, 10, 10, -17], [q.tug + 0.05, -1.8, 2.5, 1, 5.5, 10, -17], [q.off, -1.2, 2.6, 0.7, 7, 7, -11], [q.dur, ...O]); }
      case 'slidelock': return K([0, ...O], [0.12, -0.2, 0.5, 0.1, 1.2, -1, -4], [0.34, ...O]);
      default: return O;
    }
  }
  /** A look into the port: that side is turned up to the eye. */
  private peek(q: LongGun['w']['t']['press']): number[][] {
    const [x, y, z, u, l, r] = PEEK[this.name], at = (k: number) => [x * k, y * k, z * k, u, l * k, r * k]; return [[q.grab, ...at(0.86)], [q.open, ...at(1)], [q.close, ...at(1.01)], [q.ready, ...at(0.62)]];
  }
  /** The magazine's own way, camera space. Out along its curve, away to the belt, a new one back. */
  magazine(g: LongGun, base: Fr, time: number): Fr {
    if (this.name === 'ferrant') return mul(base, SG.shell(g, inv(base)));
    const seat = mul(base, { p: this.model.mouth.clone(), q: new Q() }), S = GUN[this.name].mag, rake = TAKE[this.name].rake, inGrip = rake !== undefined, ax = inGrip ? new V(0, -Math.cos(rake * D), Math.sin(rake * D)) : new V(S[1][0] - S[0][0], S[1][1] - S[0][1], S[1][2] - S[0][2]).normalize(), LEN = this.name === 'uzi' ? 0.148 : 0.1, straight = (d: number, tilt = 0): Fr => mul(base, { p: this.model.mouth.clone().addScaledVector(ax, d), q: new Q().setFromEuler(new THREE.Euler(tilt * D, 0, tilt * 0.4 * D)) }), out = (d: number, tilt = 0): Fr => { if (inGrip) return straight(d > 0.09 ? LEN * 1.12 : d > 0.05 ? LEN * 1.02 : d * (LEN / 0.09), d > 0.09 ? (this.name === 'uzi' ? 1 : 4) : 0); const c = d * 1.2; return mul(base, { p: this.model.mouth.clone().addScaledVector(ax, d * 0.4).add(new V(0, -d * 0.6, 0)), q: new Q().setFromEuler(new THREE.Euler(c + tilt * D, 0, tilt * 0.4 * D)) }); };
    const a = g.action, T = g.w.t; if (!a || (a.kind !== 'reload' && a.kind !== 'magcheck' && a.kind !== 'reloadEmpty' && a.kind !== 'turn')) return seat; const k: [number, Fr][] = [[0, seat]], under = (t: number): [number, Fr][] => (inGrip ? [[t, straight(LEN * 1.5, this.name === 'uzi' ? 0 : 6)]] : []); /* into the butt from straight below, past the fingers of the other hand */
    if (a.kind === 'reloadEmpty') { const q = T.emp; k.push([q.drop, seat], [q.drop + 0.002, POUCH], [q.fresh, POUCH], ...under(q.in - 0.31), [q.in - 0.22, out(0.075, 8)], [q.in - 0.08, out(0.025, 3)], [q.in, seat]); }
    else if (a.kind === 'turn') { const q = TURN, w = Math.sin(time * 1.4) * 0.0015, top = fr(-0.055, -0.045 + w, -0.27, 38, -22, 12), back = this.spun(top, OVER); k.push([q.out - 0.04, seat], [q.out + 0.06, out(0.03, 3)], [q.out + 0.18, out(0.1, 6)], [q.out + 0.3, mul(fr(-0.045, -0.055, 0.01), this.spun(top, OVER * 0.25))], [q.side, back], [q.over, this.spun(top, OVER * 1.04)], [(q.over + q.top) / 2, this.spun(top, OVER * 0.48)], [q.top, top], [q.back, top], [q.back + 0.13, mul(fr(-0.035, -0.02, 0.01), top)], [q.in - 0.24, out(0.075, 8)], [q.in - 0.08, out(0.025, 3)], [q.in, seat]); }
    else { const q = T.tac; k.push([q.out - 0.04, seat], [q.out + 0.06, out(0.03, 3)], [q.out + 0.18, out(0.1, 6)]); if (a.kind === 'reload') k.push([q.stow, POUCH], [q.fresh, POUCH], ...under(q.in - 0.31), [q.in - 0.22, out(0.075, 8)], [q.in - 0.08, out(0.025, 3)], [q.in, seat]);
      else { const w = Math.sin(time * 1.4) * 0.0015, look = fr(-0.055, -0.045 + w, -0.27, 38, -22, 12), aside = (t: number): [number, Fr][] => (inGrip ? [[t, fr(-0.1, -0.2, -0.24, 20, -10, 8)]] : []); /* round the gun, not past its grip */ k.push(...aside(q.out + 0.29), [q.out + 0.42, look]); if (a.backAt < Infinity) { const b = Math.max(q.out + 0.43, a.backAt); k.push([b, look], ...aside(b + 0.14), ...(this.name === 'akms' ? [[b + 0.13, mul(fr(-0.035, -0.02, 0.01), look)]] as [number, Fr][] : []) /* its long curve would brush the receiver */, ...under(b + T.chk.back - 0.32), [b + T.chk.back - 0.24, out(0.075, 8)], [b + T.chk.back - 0.08, out(0.025, 3)], [b + T.chk.back, seat]); } } }
    return alongFrames(a.t, k.map(([t, f]) => [t, f, NOPOSE])).f;
  }
  /** A magazine in the hand, turned with the forearm about its own length: the wrist bends no other way by it. */
  private spun(f: Fr, deg: number): Fr { const w = mul(f, this.magHold).p, q = new Q().setFromAxisAngle(w.clone().sub(ELBOW).normalize(), deg * D); return { p: f.p.clone().sub(w).applyQuaternion(q).add(w), q: q.multiply(f.q) }; }
  /** just under its well, on the way in (gun frame) */
  get below(): Fr { const S = GUN[this.name].mag, ax = new V(S[1][0] - S[0][0], S[1][1] - S[0][1], S[1][2] - S[0][2]).normalize(); return { p: this.model.mouth.clone().addScaledVector(ax, 0.03).add(new V(0, -0.045, 0)), q: new Q().setFromEuler(new THREE.Euler(0.09 + 8 * D, 0, 3.2 * D)) }; }
  /** The hand on a magazine that stands at `rel` (gun frame). One that sits in a butt shows only its foot: pinched there, and taken properly once it is out. */
  private onMag(rel: Fr, u = 0): [Fr, HandPose] {
    const C = HOLDS[`${this.name}_carry`], w = WAYS[`${this.name} mag>carry`]; if (!C || !w) return [mul(rel, this.magHold), this.magPose];
    if (u <= 0) return [mul(rel, this.magHold), this.magPose]; const seat = inv({ p: this.model.mouth.clone(), q: new Q() }), at = mul(seat, C.f); if (u >= 1) return [mul(rel, at), C.pose];
    const k = alongFrames(u, [[-1, this.magHold, this.magPose], [0, this.magHold, this.magPose], ...w.map(([t, f, p]): Key => [t, mul(seat, f), p]), [1, at, C.pose], [2, at, C.pose]]); return [mul(rel, k.f), k.pose];
  }
  /** How far the hand has gone over from pinching the foot to holding the magazine. */
  private taken(a: NonNullable<LongGun['action']>, T: LongGun['w']['t']) {
    const s = (x: number) => Math.min(1, Math.max(0, x)), away = (seated: number) => 1 - s((a.t - seated + 0.46) / 0.3); if (a.kind === 'reloadEmpty') return a.t < T.emp.fresh ? 0 : away(T.emp.in);
    return Math.min(s((a.t - T.tac.out - 0.07) / 0.3), a.kind === 'reload' ? away(T.tac.in) : a.kind === 'magcheck' ? away(Math.max(T.tac.out + 0.43, a.backAt) + T.chk.back) : 0);
  }
  /** The empty magazine goes out in his hand and falls once that is below the picture: where it is t seconds after the catch (gun frame), and how fast. Null: let go of. */
  drawn(t: number): { f: Fr; v: THREE.Vector3 } | null {
    const rake = TAKE[this.name].rake, m = this.model.mouth; if (t > this.pull || !WAYS[`${this.name} fore>mag`]) return null; t = Math.max(0, t);
    if (rake !== undefined) { const ax = new V(0, -Math.cos(rake * D), Math.sin(rake * D)), a = this.name === 'uzi' ? 8.1 : 6, T = Math.min(t, 0.135); return { f: { p: m.clone().addScaledVector(ax, a * T * T + 2 * a * T * (t - T)), q: new Q() }, v: ax.multiplyScalar(2 * a * T) }; }
    const S = GUN[this.name].mag, ax = new V(S[1][0] - S[0][0], S[1][1] - S[0][1], S[1][2] - S[0][2]).normalize(), out = (at: number, d: number, tilt: number): Key => [at, { p: m.clone().addScaledVector(ax, d * 0.4).add(new V(0, -d * 0.6, 0)), q: new Q().setFromEuler(new THREE.Euler(d * 1.2 + tilt * D, 0, tilt * 0.4 * D)) }, NOPOSE], k: Key[] = [[-1, { p: m.clone(), q: new Q() }, NOPOSE], [0, { p: m.clone(), q: new Q() }, NOPOSE], out(0.1, 0.03, 3), out(0.2, 0.1, 6), [0.34, { p: m.clone().add(new V(-0.04, -0.3, 0.05)), q: fr(0, 0, 0, 14, 0, 6).q }, NOPOSE], [0.44, { p: m.clone().add(new V(-0.05, -0.5, 0.06)), q: fr(0, 0, 0, 18, 0, 8).q }, NOPOSE]], f = alongFrames(t, k).f; return { f, v: f.p.clone().sub(alongFrames(t - 0.004, k).f.p).multiplyScalar(250) };
  }
  private get pull() { return TAKE[this.name].rake !== undefined ? 0.25 : 0.32; }
  /** Where the hand takes the cocking handle, wherever that is now. */
  private atBolt(back: number, base: Fr): Fr { const f = this.bolt.f; return mul(base, { p: f.p.clone().add(new V(0, 0, back * this.model.travel)), q: f.q.clone() }); }
  /** The way from hold to hold between two moments, in either direction. */
  private go(way: string, a: number, b: number, base: Fr): Key[] { const [x, y] = way.split('>'), w = WAYS[`${this.name} ${way}`]; if (w) return w.map(([u, f, p]) => [a + u * (b - a), mul(base, f), p]); if (!WAYS[`${this.name} ${y}>${x}`]) return []; return WAYS[`${this.name} ${y}>${x}`].map(([u, f, p]): Key => [b + u * (a - b), mul(base, f), p]).reverse(); }
  /** Hands from the solved holds and ways, in the gun's own frame: the curves between the keys bend differently in another one, and a finger's breadth is all there is. Null: `left()` is to be asked. */
  solved(g: LongGun, gun: Fr, mag: Fr): { f: Fr; pose: HandPose } | null {
    const k = (WAYS[`${this.name} fore>mag`] || this.name === 'ferrant') && g.action ? this.ways(g, inv(gun), mul(inv(gun), mag)) : null; if (!k) return null; const e = k.k[k.k.length - 1]; k.k.unshift([k.k[0][0] - 1, k.k[0][1], k.k[0][2]]); k.k.push([e[0] + 1, e[1], e[2]]); /* from rest to rest: one that arrives moving is carried on into the gun */ const w = alongFrames(k.t, k.k); w.f = mul(gun, w.f); return w;
  }
  private ways(g: LongGun, eye: Fr, magF: Fr): { t: number; k: Key[] } | null {
    const base: Fr = { p: new V(), q: new Q() }, S = this.rest(); const a = g.action!, T = g.w.t, t = a.t, M: [Fr, HandPose] = this.onMag(magF, this.taken(a, T)), B: [Fr, HandPose] = [mul(base, this.model.onHandle(this.bolt.f, g.handle, this.lifted(g))), this.bolt.pose], back: [Fr, HandPose] = [mul(base, this.model.onHandle(this.bolt.f, 1)), this.bolt.pose], to = (from: string) => `${from}>bolt${g.locked && WAYS[`${this.name} ${from}>bolt@1`] ? '@1' : ''}`; /* a bolt that waits open is taken where it stands */
    if (this.name === 'ferrant') { const h = (k: string) => HOLDS['ferrant_' + k], o = SG.hands(g, eye, { fore: this.fore, mag: h('mag'), push: h('push'), drop: h('drop'), bolt: this.bolt, wipe: HOLDS.ferrant_wipe ?? this.fore }, this.model, (w, x, y) => this.go(w, x, y, base)); if (o) return o; }
    switch (a.kind) {
      case 'reload': { const q = T.tac; return { t, k: [[0, ...S], ...this.go('fore>mag', 0, q.out - 0.1, base), [q.out - 0.1, ...M], [q.in + 0.06, ...M], ...this.go('mag>fore', q.in + 0.06, q.dur - 0.02, base), [q.dur - 0.02, ...S]] }; }
      case 'magcheck': { const q = T.tac, b = a.backAt + T.chk.back, k: Key[] = [[0, ...S], ...this.go('fore>mag', 0, q.out - 0.1, base), [q.out - 0.1, ...M]]; if (a.backAt < Infinity) k.push([b + 0.06, ...M], ...this.go('mag>fore', b + 0.06, a.dur, base), [a.dur, ...S]); else k.push([1e6, ...M]); return { t, k }; }
      case 'reloadEmpty': { const q = T.emp, at = mul(base, { p: this.model.mouth.clone(), q: new Q() }), old = (d: number): Fr => { const f = mul(at, this.magHold); f.p.y -= d; return f; }, off = this.go('mag>fore', 0, 1, base)[0], bag = this.onMag(mul(eye, POUCH), 1), off1 = WAYS[`${this.name} bolt@1>fore`][0];
        const P = this.pull, by = (x: number): [Fr, HandPose] => this.onMag(this.drawn(Math.min(x, P))!.f), held = (t < q.drop + P ? [[q.drop, ...by(t - q.drop)], [q.drop + P, ...by(t - q.drop)]] : [[q.drop + P - 0.012, ...by(P - 0.012)], [q.drop + P, ...by(P)]]) as Key[]; /* drawn out by hand and let go of below */
        const strip: Key[] = [[q.drop - 0.06, old(0), this.magPose], ...held, [q.drop + P + 0.11, mul({ p: new V(-0.012, -0.15, 0.02), q: new Q() }, by(P)[0]), off[2]], [q.fresh, ...bag], [q.fresh + 0.001, ...M], [q.in + 0.06, ...M]];
        if (q.back < q.drop) { const high = mul(base, { p: this.slap!.f.p.clone().add(HIGH), q: this.slap!.f.q }); return { t, k: [[0, ...S], ...this.go('fore>bolt', 0, q.grab, base), [q.grab, ...B], [q.back + 0.15, ...B], ...this.go('bolt@1up>mag', q.back + 0.15, q.drop - 0.06, base), ...strip, ...this.go('mag>high', q.in + 0.06, q.close - 0.12, base), [q.close - 0.12, high, this.slap!.pose], [q.close, mul(base, this.slap!.f), this.slap!.pose], [q.close + 0.05, mul(base, this.slap!.f), this.slap!.pose] /* the handle flies off under it */, ...this.go('slap@1up>fore', q.close + 0.05, q.dur - 0.01, base), [q.dur - 0.01, ...S]] }; }
        return { t, k: [[0, ...S], ...this.go('fore>mag', 0, q.drop - 0.06, base), ...strip, ...this.go(to('mag'), q.in + 0.06, q.grab, base), [q.grab, ...(t < q.close ? B : back)], [q.close - 0.03, ...(t < q.close ? B : back)], [q.close + 0.02, mul(base, off1[1]), off1[2]], ...this.go('bolt@1>fore', q.close, q.dur - 0.01, base).slice(1), [q.dur - 0.01, ...S]] }; }
      case 'turn': { const q = TURN; return { t, k: [[0, ...S], ...this.go('fore>mag', 0, q.out - 0.1, base), [q.out - 0.1, ...M], [q.off, ...M], ...this.go('mag>fore', q.off, q.dur - 0.02, base), [q.dur - 0.02, ...S]] }; }
      case 'slap': { const q = SLAP, H = this.slap!, high = mul(base, { p: H.f.p.clone().add(HIGH), q: H.f.q }), hit = mul(base, H.f); return { t, k: [[0, ...S], ...this.go('fore>bolt', 0, q.grab, base), [q.grab, ...B], [q.back + 0.15, ...B], ...this.go('bolt@1up>fore', q.back + 0.15, q.home, base), [q.home, ...S], [q.up, ...S], ...this.go('fore@1up>high', q.up, q.close - 0.12, base), [q.close - 0.12, high, H.pose], [q.close, hit, H.pose], [q.close + 0.05, hit, H.pose], ...this.go('slap@1up>fore', q.close + 0.05, q.dur - 0.06, base), [q.dur - 0.06, ...S]] }; }
      case 'rack': case 'release': { const q = T.cock, H = t < q.rel ? B : back, w = WAYS[`${this.name} bolt@1>fore`][0], by: [Fr, HandPose] = [mul(base, { p: w[1].p.clone().add(new V(0, 0, (g.handle - 1) * this.model.travel)), q: w[1].q }), w[2]]; /* a round hung up on the ramp: after the first pull the hand goes back to the handle, not to the fore-end */
        return { t, k: [...(a.pull === 2 ? [[0, ...by], [q.grab, ...H]] : [[0, ...S], ...this.go(to('fore'), 0, q.grab, base), [q.grab, ...H]]) as Key[], [q.rel - 0.03, ...H], [q.rel + 0.02, mul(base, w[1]), w[2]] /* slips off before the handle flies forward */, ...(a.pull === 1 ? [[q.dur, ...by]] : [...this.go('bolt@1>fore', q.rel, q.dur - 0.01, base).slice(1), [q.dur - 0.01, ...S]]) as Key[]] }; }
      case 'presscheck': { if (g.w.bolt === 'open') return null; const q = T.press; return { t, k: [[0, ...S], ...this.go('fore>bolt', 0, q.grab, base), [q.grab, ...B], [q.close + 0.07, ...B], ...this.go('bolt>fore', q.close + 0.07, q.dur, base), [q.dur, ...S]] }; }
    } return null;
  }
  left(g: LongGun, base: Fr, S: [Fr, HandPose], magF: Fr): { t: number; k: Key[] } | null {
    const a = g.action; if (!a) return null;  const T = g.w.t, t = a.t, hold = mul(magF, this.magHold), off = mul(base, mul(fr(-0.035, -0.02, 0.03), mul(inv(base), hold))), released = a.kind === 'reloadEmpty' ? T.emp.close : a.kind === 'rack' || a.kind === 'release' ? T.cock.rel : Infinity, /* once let go the handle flies forward, the hand does not */ bolt = this.atBolt(t < released ? g.handle : 1, base), beside = mul(base, mul(fr(-0.035, 0.005, 0.005), mul(inv(base), bolt)));
    const M: [Fr, HandPose] = [hold, this.magPose], B: [Fr, HandPose] = [bolt, this.bolt.pose], open = (p: HandPose) => { const o = mixPose(p, REACH, 0.6); for (let i = 16; i < 20; i++) o[i] = mixN(p[i], REACH[i], 0.2); return o; }; // the thumb stays bent round the gun
    // a pistol's slide is taken from above: off to the left, up beside the gun, across the top and down; and the same way back, so that no finger goes through the gun
    const P = this.name === 'p1', side: [Fr, HandPose] = [mul(base, mul(fr(-0.062, 0.02, 0.004), this.fore.f)), mixPose(S[1], REACH, 0.85)], above: [Fr, HandPose] = [mul(base, mul(fr(-0.014, 0.03, 0.006), mul(inv(base), bolt))), STRETCHED], F = this.fore.f, across: [Fr, HandPose] = [mul(base, { p: this.bolt.f.p.clone().add(new V(-0.026, 0.006, 0.016)), q: F.q.clone().slerp(this.bolt.f.q, 0.6) }), STRETCHED];
    const come = (at: number, from: number): Key[] => (P ? [[mixN(from, at, 0.36), ...side], [mixN(from, at, 0.62), ...across], [mixN(from, at, 0.84), ...above], [at, ...B]] : [[at - 0.11, beside, open(this.bolt.pose)], [at, ...B]]), leave = (at: number, gap: number): Key[] => (P ? [[at + 0.06, ...above], [at + 0.13, ...across], [at + 0.21, ...side]] : [[at + gap, beside, open(this.bolt.pose)]]);
    switch (a.kind) {
      case 'reload': { const q = T.tac; return { t, k: [[0, ...S], [q.out - 0.26, off, open(this.magPose)], [q.out - 0.1, ...M], [q.in + 0.06, ...M], [q.in + 0.2, off, open(this.magPose)], [q.dur - 0.06, ...S]] }; }
      case 'magcheck': { const q = T.tac, b = a.backAt + T.chk.back; return { t, k: a.backAt < Infinity ? [[0, ...S], [q.out - 0.26, off, open(this.magPose)], [q.out - 0.1, ...M], [b + 0.06, ...M], [b + 0.18, off, open(this.magPose)], [a.dur, ...S]] : [[0, ...S], [q.out - 0.26, off, open(this.magPose)], [q.out - 0.1, ...M], [1e6, ...M]] }; }
      case 'reloadEmpty': { const q = T.emp, S0 = mul(mul(base, { p: this.model.mouth.clone(), q: new Q() }), this.magHold), old = (d: number): Fr => ({ p: S0.p.clone().add(new V(0, -d, 0)), q: S0.q }), bag = mul(POUCH, this.magHold), strip: Key[] = [[q.drop - 0.1, old(0), this.magPose], [q.drop + 0.02, old(0.004), this.magPose], [q.drop + 0.16, old(0.07), open(this.magPose)], [q.fresh, bag, this.magPose], [q.fresh + 0.001, ...M]], slap = mul(base, this.over(0)), high = mul(base, this.over(1)); return { t, k: q.back < q.drop ? [[0, ...S], [q.grab - 0.11, beside, open(this.bolt.pose)], [q.grab, ...B], [q.back + 0.06, ...B], [q.back + 0.18, mul(base, mul(fr(-0.05, -0.05, 0), mul(inv(base), bolt))), REACH], ...strip, [q.in + 0.06, ...M], [q.in + 0.2, mul(base, mul(fr(-0.05, 0.03, 0.02), mul(inv(base), hold))), REACH], [q.close - 0.1, high, CHOP], [q.close, slap, CHOP], [q.close + 0.07, mul(base, this.over(-0.35)), CHOP], [q.dur - 0.04, ...S]]
          : [[0, ...S], [q.drop - 0.26, mul(base, mul(fr(-0.035, -0.02, 0.03), mul(inv(base), old(0)))), open(this.magPose)], ...strip, [q.in + 0.06, ...M], [q.in + 0.16, off, open(this.magPose)], ...come(q.grab, q.in + 0.1), [q.close, ...B], ...leave(q.close, 0.1), [q.dur - (P ? 0 : 0.04), ...S]] }; }
      case 'rack': case 'release': { const q = T.cock, k: Key[] = [[q.rel, ...B]], by: [Fr, HandPose] = [mul(base, mul(fr(-0.022, 0.003, 0.012), mul(inv(base), this.atBolt(g.handle, base)))), open(this.bolt.pose)]; /* a round hung up on the ramp: after the first pull the hand goes back to the handle, not to the fore-end */
        return { t, k: [...(a.pull === 2 ? [[0, ...by], [q.grab, ...B]] : [[0, ...S], ...come(q.grab, 0)]) as Key[], ...k, ...(a.pull === 1 ? [[q.rel + 0.09, beside, open(this.bolt.pose)], [q.dur, ...by]] : [...leave(q.rel, 0.09), [q.dur, ...S]]) as Key[]] }; }
      case 'presscheck': { if (g.w.bolt === 'open') return null; /* the port stands open, a look is enough */ const q = T.press; return { t, k: [[0, ...S], ...come(q.grab, 0), [q.close + 0.05, ...B], ...leave(q.close + (P ? 0.02 : 0.05), 0.11), [q.dur, ...S]] }; }
    } return null;
  }
  /** Edge of the hand above the hung-up handle; 1 raised, 0 on it. */
  private over(up: number): Fr { const at = traced(this.name), p = new V(...at(-24, 40, 222)); return axes(p.add(new V(-0.045, 0.02 + 0.038 * up, 0.06)), [0.62, 0.1 + 0.35 * up, -0.78], [-0.2, 0.95, 0.1]); }
  /** Moves of the whole gun: up from below, and a slow look at both sides. */
  moves(id: string): Move { if (this.name === 'ferrant') return SG.MOVES[id === 'inspect' ? 'calm' : id as 'draw']; return id === 'draw' ? DRAW : id in SHOWS ? { dur: SHOWS[id as Show].dur, sounds: SHOWS[id as Show].sounds } : LOOK; }

  // ---- rare looks: work on the gun that only the eye sees. A second gun, standing as it would in that moment, is drawn in place of the true one, which knows nothing of it.
  private fake: LongGun | null = null; private left0 = { h: 0, up: 0 };
  /** Which rare looks this gun allows as it is now. */
  shows(g: LongGun): Show[] { return g.action || g.jam || g.locked || g.hung || g.slide > 0 ? [] : this.name === 'mp5' ? ['slap'] : this.name === 'akms' && g.magIn !== null ? ['turn'] : []; }
  /** The gun as it stands `t` seconds into a rare look. */
  staged(g: LongGun, kind: Show, t: number): LongGun {
    if (!this.fake || Object.getPrototypeOf(this.fake) !== g) this.fake = Object.assign(Object.create(g) as LongGun, { action: { kind, t: 0, dur: 0, readyAt: Infinity, backAt: Infinity, done: 0 } }); const f = this.fake, a = f.action!; a.kind = kind; a.t = t; a.dur = SHOWS[kind].dur; f.magIn = g.magIn; f.hand = g.hand; f.handle = g.handle; f.slide = g.slide; f.hung = g.hung;
    if (kind === 'turn' && t > TURN.out && t < TURN.in) { f.hand = g.magIn; f.magIn = null; }
    if (kind === 'slap') { const q = SLAP; f.handle = f.slide = t < q.close ? sm((t - q.grab) / (q.back - q.grab)) : c01(1 - (t - q.close) / 0.045); f.hung = t >= q.back && t < q.close; }
    if (kind === 'first') f.handle = f.slide = g.locked ? 1 : SG.drawn(t);
    this.left0.h = g.locked ? 0 : f.handle; this.left0.up = this.lifted(f); return f;
  }
  /** Broken off, a handle that was held back or hung up flies forward: how far back it still is. */
  private flying(dt: number) { const l = this.left0; if (l.h > 0) { l.h = Math.max(0, l.h - dt / 0.045); l.up = 0; } return l.h; }
}
/** the elbow about which a magazine is turned, and how far, palm up */
const ELBOW = new V(-0.29, -0.33, 0.1), OVER = -66;
/** where the flat hand draws back to over the handle, gun frame */
export const HIGH = new V(-0.03, 0.068, 0.02);
/** AKMS: the magazine rocked out, its back shown, turned over in the hand, a look at the top round, rocked in, a tug at it. */
const TURN = { out: 0.6, side: 1.14, over: 1.44, top: 1.94, back: 2.56, in: 3.3, tug: 3.53, off: 3.71, dur: 4.26 };
/** Rare looks: seconds, and what can be heard (seconds, name, how loud, how fast). MP5: handle back and up into its notch, both hands on the gun again, a look into the chamber, and slapped down with the flat hand. */
export type Show = 'slap' | 'turn' | 'first' | 'calm';
const SLAP = { grab: 0.4, back: 0.62, home: 1.3, look: 1.42, seen: 2.15, up: 2.12, close: 2.72, dur: 3.4 };
export const SHOWS: Record<Show, { dur: number; sounds: [number, string, number, number?][] }> = { slap: { dur: SLAP.dur, sounds: [[0.02, 'cloth', 0.4], [SLAP.grab, 'gun_slide_back', 0.8, 0.84], [SLAP.back + 0.06, 'gun_slide_lock', 0.7], [SLAP.close, 'gun_slide_fwd', 1, 0.88]] }, turn: { dur: TURN.dur, sounds: [[0.02, 'cloth', 0.5], [TURN.out, 'gun_mag_out', 1, 0.88], [TURN.over + 0.05, 'cloth', 0.4], [TURN.in, 'gun_mag_in', 1, 0.88], [TURN.tug, 'gun_presscheck', 0.35, 0.8]] }, first: { dur: SG.FIRST.dur, sounds: [] }, calm: { dur: SG.CALM.dur, sounds: [] } };
/** the thumb on the last cartridge in the tube: it gives way the more, the fewer are in */
const look2 = (a: NonNullable<LongGun['action']>) => sm((a.t - 0.8) / 0.12) * (a.backAt < Infinity ? 1 - sm((a.t - a.backAt) / 0.1) : 0.6 + 0.4 * Math.sin(a.t * 5) ** 2);
/** Work on the gun happens up in view, a little further out. */
const up = (o: number[]) => { const y = Math.max(0, o[1]); o[0] -= y * 0.35; o[1] += y * 0.9; o[2] -= y * 1.1; return o; };
/** muzzle up and to the right, that side turned to the eye: the port within 50 degrees of square; or for a port on top the muzzle down */
export const PEEK: Record<GunName, number[]> = { mp5: [-6, 1.5, 0.5, 28, -34, 54], akms: [-8, 1, 0, 32, -36, 54], aks74u: [-8, 1, 0, 32, -36, 54], skorpion: [-4, 3, 3, 28, 14, 14], uzi: [-8, 5, 1, 14, -46, 26], p1: [-6, 1.5, 0, 10, 60, 14], ferrant: [-6, 2, 1, 20, -20, 46] };
const W = (t: number, f: Fr): Key => [t, f, NOPOSE];
const DRAW: Move = { dur: 0.46, gun: [[0, 4, -26, 4, -34, 14, 10], [0.28, -0.4, 0.9, 0.4, 3.5, -1, -2], [0.46, 0, 0, 0, 0, 0, 0]], left: (r) => [[0, near(r[0], -0.07, -0.08, 0.05), REACH], [0.26, near(r[0], -0.04, -0.03, 0.01), REACH], [0.42, ...r], [0.46, ...r]] };
const LOOK: Move = { dur: 3.4, weapon: (r) => [W(0, r), W(0.5, fr(0.045, -0.14, -0.3, 10, 48, -16)), W(1.2, fr(0.04, -0.138, -0.298, 9, 54, -20)), W(1.75, fr(0.05, -0.16, -0.29, 5, 26, 34)), W(2.5, fr(0.048, -0.156, -0.292, 5, 30, 39)), W(3.2, near(r, 0.001, -0.005, 0, -1.5)), W(3.4, r)] };
void POSES;
