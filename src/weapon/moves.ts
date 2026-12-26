import * as THREE from 'three';
import { DIM } from './pistolDim';
import { POSES, pose, type HandPose } from './hands';
import { NOPOSE, axes, fr, inv, mixPose, mul, type Fr, type Key, type V3 } from './motion';

/** What the hands do, as keyed frames. Camera space unless said otherwise: metres, x right, y up, -z ahead. Moves start and end in the frames they are handed, so they can begin from anywhere. */
const V = THREE.Vector3, D = Math.PI / 180;
/** Seconds: length, and the moment the point or edge arrives. */
export const KNIFE = { slash: { dur: 0.42, hit: 0.13 }, stab: { dur: 0.85, hit: 0.3 }, kill: { dur: 0.95, hit: 0.35 } };

// ---------------------------------------------------------------- the knife in the hand
/** Hand in the knife's frame. Sabre grip: the handle crosses the palm, the thumb lies along it behind the guard. Solved by gripKnife.ts. */
export const KGRIP: Fr = { p: new V(0.0255, 0.05386, 0.09506), q: new THREE.Quaternion(-0.36946, -0.36946, -0.60291, 0.60291) };
export const KPOSE = pose([3, 84, 100, 40], [1, 88, 98, 12], [2, 88, 94, 12], [6, 88, 88, 10], [34.2, -12.7, 46.1, -13.7]);
/** Where the elbow of an arm hangs for a hand at p: outside and below, following the hand a little. */
export const elbowAt = (p: THREE.Vector3, e: THREE.Vector3, free = 0): THREE.Vector3 => new V(e.x + p.x * 0.35 * (1 - free), e.y + Math.min(0, p.y + 0.12) * 0.6 * (1 - free), e.z);
export const KELBOW = new V(0.27, -0.35, 0.03);
/**
 * The knife hand, built from the arm outward so that it can only do what a wrist can: where the wrist is; degrees the hand bends toward the little finger (dev, -15..35)
 * and back (ext, -45..45); turn of the forearm (0: palm in, thumb up; 90: palm down; below 0: palm up). The knife follows from the grip.
 */
export const wristFrame = (p: V3, dev: number, ext: number, turn: number): Fr => {
  const at = new V(...p), w = elbowAt(at, KELBOW).sub(at).normalize(), rt = new V(1, 0, 0).addScaledVector(w, -w.x).normalize(), up = new V().crossVectors(w, rt); if (up.y < 0) up.negate();
  const y = rt.multiplyScalar(Math.cos(turn * D)).addScaledVector(up, Math.sin(turn * D)), x = new V().crossVectors(y, w), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, w));
  return { p: at, q: q.multiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), dev * D).multiply(new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), -ext * D)).invert()) };
};
/** the same for the left hand, in the mirror */
export const leftFrame = (p: V3, dev: number, ext: number, turn: number): Fr => { const f = wristFrame([-p[0], p[1], p[2]], dev, ext, turn); return { p: new V(...p), q: new THREE.Quaternion(f.q.x, -f.q.y, -f.q.z, f.q.w) }; };
const HOLD = inv(KGRIP), hk = (p: V3, dev: number, ext: number, turn: number): Fr => mul(wristFrame(p, dev, ext, turn), HOLD);
export const KIDLE = hk([0.15, -0.148, -0.27], 18, 10, 58);
/** Free hand, open and a little ahead of the knife. */
export const KFREE = axes(new V(-0.15, -0.185, -0.3), [0.3, 0.42, -0.85], [-0.72, 0.36, -0.5]);
export const FREEPOSE = pose([-6, 26, 30, 18], [-1, 32, 36, 20], [3, 38, 40, 22], [9, 42, 44, 24], [42, 20, 14, 12]);
const OFFR = hk([0.24, -0.42, -0.12], 10, 0, 50);

/** What a move may need from the gun: the cupped hold under the nose of the slide, where the slide is now. */
export interface Aid { /** seconds into the move */ t: number; /** palm over the slide, where the slide is now; the same in the gun's own frame with the slide shut */ over: Fr; overAt: Fr; overPose: HandPose; /** from below round the front of the slide, and just under it */ nose: [Fr, HandPose]; under: [Fr, HandPose]; /** between the grip and the slide */ way: Way; reach: HandPose; /** flat hand under a magazine, and as it draws back */ slap: HandPose; push: HandPose; /** the magazine, wherever it is */ mag: Fr }
/** beside the gun, across its top, just above the slide */
export interface Way { off: [Fr, HandPose]; side: [Fr, HandPose]; across: [Fr, HandPose]; above: [Fr, HandPose] }
/** What a move does with the pieces of the gun, for the eye only. */
export interface Parts { /** the magazine in the gun's frame */ mag?: Fr; /** rounds missing from it meanwhile */ less?: number; /** the loose round: in the air (camera space), in the left hand, or over the lips of the magazine (their frames) */ round?: { by: 'air' | 'hand' | 'mag'; f: Fr }; /** 1: safety on */ safety?: number; /** degrees the suppressor is turned on its thread */ can?: number }
export interface Move { dur: number; /** weapon in camera space, from its resting frame */ weapon?: (rest: Fr) => Key[]; /** left hand; `rest` is where it belongs */ left?: (rest: [Fr, HandPose], weapon: Fr, aid: Aid) => Key[]; /** right hand against the weapon */ grip?: (rest: [Fr, HandPose]) => Key[]; /** weapon offsets as in gunTrack */ gun?: number[][]; /** degrees the knife turns about its own length inside the hand */ roll?: number[][]; /** the slide eased back, 0..1, for the eye only */ peek?: number[][]; /** loose pieces of the gun; `rest` is the gun's resting frame */ parts?: (t: number, weapon: Fr, rest: Fr) => Parts; /** seconds, name, how loud, how fast */ sounds?: [number, string, number, number?][]; /** the knife leaves the hand: from, to, how high in metres, turns end over end */ fly?: [number, number, number, number][] }
const W = (t: number, f: Fr): Key => [t, f, NOPOSE];
const at = (x: number, y: number, z: number, f: V3, b: V3) => axes(new V(x, y, z), f, b);

/** a frame moved and tilted a little in camera space */
export const near = (f: Fr, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): Fr => { const t = fr(0, 0, 0, rx, ry, rz); return { p: f.p.clone().add(new V(x, y, z)), q: t.q.multiply(f.q) }; };
/** each finger eased off by its own share: first, middle, ring, little, thumb */
const ease = (a: HandPose, k: number[]): HandPose => a.map((x, i) => x + (POSES.relaxed[i] - x) * k[i >> 2]);
/** the handle turned over in the hand (tools/solve-roll.ts): thumb and fingers at one end of the stroke, at the other, the thumb lifted on its way back; always a hair off the handle or on it */
const ROLL_A = pose([14.1, 83, 100, 42.8], [4.6, 95.2, 86.7, 39.8], [3.9, 92.4, 87.2, 17.9], [7.7, 92.3, 81.8, 7.2], [27, -9.3, 40.3, -2.8]), ROLL_B = pose([1.2, 78.4, 95.9, 38.9], [-2.5, 81.4, 98.5, 12.7], [0.7, 85.1, 93.2, 11.8], [4.2, 83.7, 88.8, 10.6], [31.4, -12.8, 44.9, -14]), ROLL_UP = pose([8.9, 81.9, 97.7, 43.1], [0.9, 88.9, 92.1, 24.9], [2.5, 88.7, 91.5, 10.9], [6.1, 88, 85.1, 8.8], [25.5, -12.3, 31.5, -2.7]);
/** the knife lying across the upturned palm, ready to be tossed; `ext`: the wrist lifted */
const up = (x: number, y: number, z: number, ext: number): Fr => hk([x, y, z], 4, ext, -72);
/** two flicks of the thumb from `t`, half a turn each: the blade has two edges, so each brings its like up */
const flicks = (t: number): number[][] => [[t, 0], [t + 0.1, -100], [t + 0.2, -180], [t + 0.28, -180], [t + 0.38, -280], [t + 0.49, -360]], thumbing = (r: [Fr, HandPose], t: number): [number, Fr, HandPose][] => [[t - 0.12, ...r], [t, r[0], ROLL_A], [t + 0.1, r[0], ROLL_B], [t + 0.19, r[0], ROLL_UP], [t + 0.28, r[0], ROLL_A], [t + 0.38, r[0], ROLL_B], [t + 0.46, r[0], ROLL_UP], [t + 0.58, ...r]];
/** the hand open for a knife on its way down */
const CATCH = pose([-6, 14, 24, 14], [-1, 16, 28, 16], [4, 20, 30, 16], [10, 24, 32, 18], [58, -8, 6, 6]);
/** the free hand drawn in to the chest, out of the way of the blade */
const TUCK = at(-0.205, -0.285, -0.17, [0.45, 0.6, -0.65], [-0.6, 0.3, -0.7]);

export const KNIFE_MOVES: Record<string, Move> = {
  slashA: { dur: KNIFE.slash.dur, // forehand, right to left
    weapon: (r) => [W(0, r), W(0.066, hk([0.2, -0.12, -0.27], 2, 30, 30)), W(0.13, hk([0.12, -0.115, -0.41], 24, 4, 12)), W(0.18, hk([0.02, -0.135, -0.4], 26, -24, 14)), W(0.235, hk([-0.035, -0.14, -0.35], 20, -38, 26)), W(0.37, near(r, -0.006, -0.008, 0.004, -3, 3)), W(0.42, r)],
    left: (r) => [[0, ...r], [0.11, TUCK, POSES.relaxed], [0.26, TUCK, POSES.relaxed], [0.42, ...r]] },
  slashB: { dur: KNIFE.slash.dur, // back again, left to right
    weapon: (r) => [W(0, r), W(0.066, hk([0.0, -0.125, -0.325], 12, -36, 52)), W(0.13, hk([0.085, -0.125, -0.42], 24, -8, 40)), W(0.18, hk([0.185, -0.125, -0.38], 28, 24, 34)), W(0.235, hk([0.24, -0.135, -0.31], 24, 38, 38)), W(0.37, near(r, 0.006, -0.006, 0.004, -2, -4)), W(0.42, r)],
    left: (r) => [[0, ...r], [0.09, TUCK, POSES.relaxed], [0.22, TUCK, POSES.relaxed], [0.42, ...r]] },
  stab: { dur: KNIFE.stab.dur, // drawn back past the hip, driven in with the shoulder behind it, a short stop, out again
    weapon: (r) => [W(0, r), W(0.16, hk([0.215, -0.19, -0.13], 28, 6, 48)), W(0.2, hk([0.218, -0.192, -0.115], 28, 6, 48)), W(0.3, hk([0.085, -0.145, -0.475], 33, -2, 62)), W(0.36, hk([0.085, -0.148, -0.465], 33, -3, 74)), W(0.43, hk([0.088, -0.152, -0.46], 33, -4, 84)), W(0.6, hk([0.185, -0.185, -0.2], 26, 6, 60)), W(0.76, near(r, -0.003, 0.005, -0.004, 2)), W(0.85, r)],
    left: (r) => [[0, ...r], [0.18, at(-0.115, -0.13, -0.36, [0.25, 0.55, -0.8], [-0.7, 0.4, -0.5]), POSES.open], [0.31, at(-0.19, -0.235, -0.22, [0.35, 0.5, -0.78], [-0.65, 0.4, -0.55]), POSES.relaxed], [0.45, at(-0.185, -0.23, -0.225, [0.35, 0.5, -0.78], [-0.65, 0.4, -0.55]), POSES.relaxed], [0.85, ...r]] },
  knifeKill: { dur: KNIFE.kill.dur,
    weapon: (r) => [W(0, r), W(0.2, hk([0.23, -0.1, -0.27], 4, 26, 34)), W(0.35, hk([0.12, -0.09, -0.4], 20, -10, 14)), W(0.5, hk([0.02, -0.11, -0.36], 22, -36, 18)), W(0.72, hk([0.13, -0.17, -0.27], 18, 0, 46)), W(0.95, r)],
    left: (r) => [[0, ...r], [0.14, at(-0.16, -0.05, -0.4, [0.45, 0.35, -0.8], [-0.6, 0.6, -0.4]), POSES.open], [0.25, at(-0.13, 0.01, -0.46, [0.93, 0.2, -0.25], [-0.2, 0.1, -0.97]), FREEPOSE], [0.38, at(-0.12, 0.0, -0.38, [0.94, 0.2, -0.2], [-0.2, 0.1, -0.97]), POSES.relaxed], [0.62, at(-0.12, -0.05, -0.34, [0.93, 0.1, -0.3], [-0.2, 0.15, -0.95]), POSES.relaxed], [0.95, ...r]] },
  inspectKnife: { dur: 3, // the flat to the light, the other flat, once round through the fingers, back
    weapon: (r) => [W(0, r), W(0.42, hk([0.125, -0.128, -0.265], 2, 20, 76)), W(0.6, hk([0.122, -0.126, -0.265], -2, 24, 82)), W(1.0, hk([0.115, -0.126, -0.265], -6, 26, 68)), W(1.4, hk([0.105, -0.135, -0.27], 0, -4, -6)), W(1.68, hk([0.11, -0.128, -0.27], 2, 2, 28)), W(1.88, hk([0.118, -0.128, -0.268], 4, 4, 42)), W(2.2, hk([0.124, -0.13, -0.268], 7, 7, 48)), W(2.45, hk([0.13, -0.138, -0.266], 9, 8, 50)), W(2.86, near(r, 0.002, -0.004, 0, -2)), W(3, r)],
    left: (r) => [[0, ...r], [0.5, at(-0.18, -0.25, -0.22, [0.3, 0.4, -0.85], [-0.7, 0.4, -0.4]), POSES.relaxed], [2.35, at(-0.18, -0.245, -0.225, [0.3, 0.42, -0.85], [-0.7, 0.4, -0.4]), POSES.relaxed], [3, ...r]],
    roll: [[0, 0], ...flicks(1.72), [3, -360]],
    grip: (r) => [[0, ...r], ...thumbing(r, 1.72), [3, ...r]] },
  trickKnife: { dur: 3.05, // now and then instead of the look: the hand turned palm up, the knife tossed once over and caught, further out twice over, then the handle flicked round in the fingers
    weapon: (r) => [W(0, r), W(0.27, up(0.035, -0.215, -0.31, 0)), W(0.32, up(0.035, -0.216, -0.315, 0)), W(0.42, up(0.035, -0.18, -0.33, 6)), W(0.56, up(0.035, -0.197, -0.33, 2)), W(0.78, up(0.035, -0.188, -0.33, 2)), W(0.92, up(0.035, -0.22, -0.33, -2)), W(1.12, up(0.035, -0.25, -0.39, -4)), W(1.24, up(0.035, -0.205, -0.43, 6)), W(1.4, up(0.035, -0.225, -0.43, 2)), W(1.7, up(0.035, -0.213, -0.43, 2)), W(1.84, up(0.045, -0.235, -0.39, -2)), W(2.26, hk([0.125, -0.135, -0.275], 10, 10, 50)), W(2.74, hk([0.13, -0.132, -0.275], 14, 10, 56)), W(3.05, r)],
    left: (r) => [[0, ...r], [0.36, at(-0.18, -0.25, -0.22, [0.3, 0.4, -0.85], [-0.7, 0.4, -0.4]), POSES.relaxed], [2.42, at(-0.18, -0.245, -0.225, [0.3, 0.42, -0.85], [-0.7, 0.4, -0.4]), POSES.relaxed], [3.05, ...r]],
    fly: [[0.42, 0.83, 0.206, 1], [1.24, 1.76, 0.33, 2]],
    roll: [[0, 0], ...flicks(2.26), [3.05, -360]],
    grip: (r) => [[0, ...r], [0.36, ...r], [0.45, r[0], CATCH], [0.77, r[0], CATCH], [0.88, ...r], [1.18, ...r], [1.27, r[0], CATCH], [1.7, r[0], CATCH], [1.81, ...r], ...thumbing(r, 2.26), [3.05, ...r]] },
  drawKnife: { dur: 0.3, weapon: (r) => [W(0, OFFR), W(0.17, hk([0.165, -0.15, -0.255], 0, 22, 56)), W(0.3, r)] },
};
// ---------------------------------------------------------------- nothing in the hands
/** A man without a weapon lets his arms hang: the hands are below the picture. In quick steps they swing up to its lower edge in turn, loosely closed, thumbs ahead. Within reach of a man's back both come up, half open and close together. */
const both = (p: V3, dev: number, ext: number, turn: number): [Fr, Fr] => [wristFrame(p, dev, ext, turn), leftFrame([-p[0], p[1], p[2]], dev, ext, turn)];
export const BARE = { hang: both([0.2, -0.47, -0.17], 4, -6, 24), ahead: both([0.158, -0.212, -0.315], 4, 4, 42), behind: both([0.2, -0.4, -0.15], 4, -4, 30), ready: both([0.108, -0.192, -0.31], 4, 26, 52) };
/** a hand in the frame of the knife that is not there, so that both go the same ways */
export const asKnife = (f: Fr): Fr => mul(f, HOLD);
export const LOOSE = pose([-2, 40, 52, 28], [0, 46, 56, 30], [2, 50, 58, 30], [5, 52, 58, 30], [26, 26, 16, 14]), HALF = pose([2, 26, 26, 13], [0, 30, 28, 14], [-2, 35, 31, 16], [-3, 40, 35, 18], [24, 22, 14, 10]);
/** thumb and first finger closed on the edge of a cuff */
const NIP = pose([-4, 39, 75, 40], [2, 62, 60, 30], [5, 70, 64, 30], [9, 74, 66, 30], [8, 31, -15, 0]);
const SHOWN = { l: leftFrame([-0.118, -0.088, -0.315], 20, 12, 76), r: wristFrame([0.126, -0.094, -0.31], 20, 11, 74) }, OVERT = { l: leftFrame([-0.112, -0.092, -0.305], -12, -10, -52), r: wristFrame([0.12, -0.098, -0.3], -12, -10, -50) };
/** the left hand held out and the right one at its cuff: worked out together, so that nothing but thumb and first finger touches the sleeve */
const CUFF = leftFrame([-0.13, -0.06, -0.38], 0, 0, 41.5), ATCUFF = wristFrame([-0.041, -0.095, -0.239], 17.7, 11.2, 85);
export const EMPTY_MOVES: Record<'raise' | 'look', Move> = {
  raise: { dur: 0.3, weapon: (r) => [W(0, near(r, 0.05, -0.22, 0.1, -20)), W(0.3, r)] },
  look: { dur: 4, // the backs of both hands, over to the palms, back again, then the left cuff drawn straight
    weapon: (r) => { const h = (f: Fr, x = 0, y = 0, z = 0) => mul(near(f, x, y, z), HOLD); return [W(0, r), W(0.55, h(SHOWN.r)), W(1, h(SHOWN.r, 0.001, 0.002)), W(1.45, h(OVERT.r)), W(1.85, h(OVERT.r, 0, 0.002)), W(2.06, h(SHOWN.r, 0.03, -0.004, 0.02)), W(2.26, h(ATCUFF, 0.05, 0.012, 0.03)), W(2.46, h(ATCUFF)), W(2.58, h(ATCUFF)), W(2.72, h(ATCUFF, -0.003, 0.002, -0.006)), W(2.84, h(ATCUFF, -0.003, 0.002, -0.006)), W(3.06, h(ATCUFF, 0.06, -0.01, 0.035)), W(3.8, near(r, 0, -0.004, 0)), W(4, r)]; },
    left: (r) => [[0, ...r], [0.5, SHOWN.l, POSES.open], [1, near(SHOWN.l, -0.001, 0.002, 0), POSES.open], [1.41, OVERT.l, POSES.relaxed], [1.8, near(OVERT.l, 0, 0.002, 0), POSES.relaxed], [2.2, CUFF, POSES.relaxed], [2.58, CUFF, POSES.relaxed], [2.72, near(CUFF, -0.003, 0.002, -0.006), POSES.relaxed], [2.84, near(CUFF, -0.003, 0.002, -0.006), POSES.relaxed], [3.1, near(CUFF, -0.006, -0.006, 0.01), POSES.relaxed], [3.85, ...r], [4, ...r]],
    grip: (r) => [[0, ...r], [0.55, r[0], POSES.open], [1, r[0], POSES.open], [1.45, r[0], POSES.relaxed], [2.1, r[0], POSES.relaxed], [2.28, r[0], mixPose(NIP, POSES.open, 0.35)], [2.48, r[0], NIP], [2.86, r[0], NIP], [2.98, r[0], mixPose(NIP, POSES.open, 0.35)], [3.8, ...r], [4, ...r]] },
};
export const PISTOL_MOVES: Record<string, Move> = {
  inspectPistol: { dur: 3.5, // left side and suppressor, over to the port, slide eased back to see what is in the chamber, home
    weapon: (r) => [W(0, r), W(0.42, fr(0.055, -0.045, -0.33, 15, 61, -10)), W(0.6, fr(0.054, -0.047, -0.33, 13, 57, -8)), W(1.25, fr(0.048, -0.044, -0.326, 12, 64, -14)), W(1.72, fr(0.044, -0.056, -0.316, 7, 37, 30)), W(1.95, fr(0.043, -0.052, -0.312, 6, 34, 36)), W(2.14, fr(0.044, -0.052, -0.31, 6, 34, 37)), W(2.46, fr(0.043, -0.05, -0.31, 6, 35, 38)), W(2.57, fr(0.044, -0.054, -0.314, 5, 33, 36)), W(2.75, fr(0.05, -0.058, -0.318, 5, 24, 26)), W(3.3, near(r, 0.001, -0.005, 0, -1.5)), W(3.5, r)],
    left: (r, _w, x) => [[0, ...r], [0.09, ...x.way.off], [0.42, at(-0.175, -0.3, -0.225, [0.35, 0.5, -0.8], [-0.7, 0.4, -0.45]), POSES.relaxed], [1.4, at(-0.17, -0.292, -0.23, [0.35, 0.5, -0.8], [-0.7, 0.4, -0.45]), POSES.relaxed], [1.78, ...x.under], [1.95, ...x.nose], [2.6, ...x.nose], [2.74, ...x.under], [3.12, ...x.way.off], [3.3, ...r], [3.5, ...r]],
    peek: [[0, 0], [1.97, 0], [2.14, 0.4], [2.46, 0.42], [2.55, 0], [3.5, 0]] },
  drawPistol: { dur: 0.34, left: (r, _w, x) => [[0, near(r[0], -0.06, -0.06, 0.02), x.reach], [0.2, near(r[0], -0.045, -0.03, 0.01), x.reach], [0.34, ...r]], gun: [[0, 3, -24, 5, -40, 8, 4], [0.2, -0.4, 0.8, 0.4, 3, -1, -2], [0.34, 0, 0, 0, 0, 0, 0]] },
};
export { D, DIM, mul };
