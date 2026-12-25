import * as THREE from 'three';
import { DIM } from './pistolDim';
import { POSES, pose, type HandPose } from './hands';
import { NOPOSE, axes, alongFrames, c01, curve, fr, inv, mixPose, mul, type Fr, type Key, type V3 } from './motion';
import { elbowAt, near, type Move, type Parts } from './moves';

/**
 * Now and then, when he looks at the pistol, a little more than a look. For the eye and the ear only: the simulated gun is not touched, so whatever breaks it off finds the gun as it was.
 * Every hold was fitted to the real triangles, forearm first (tools/solve-show.ts); frames here are only the way from one to the next.
 */
const V = THREE.Vector3, Q = THREE.Quaternion, D = Math.PI / 180, W = (t: number, f: Fr): Key => [t, f, NOPOSE];
const hold = (p: V3, q: [number, number, number, number], a: number[]): [Fr, HandPose] => [{ p: new V(...p), q: new Q(...q) }, a.map((x) => x * D)];

/** left hand round the magazine with its last three fingers (magazine frame): the round between thumb and first finger over the lips; laid on them; the thumb pushing it down and back; home */
const [LOAD, PINCH] = hold([-0.03294, -0.05895, 0.06157], [0.08971, -0.14559, 0.71514, 0.67774], [-11.9, 17.5, 93.6, 62.2, -3.4, 85, 89, 20, -2.8, 88, 84, 20, -1.5, 87, 75, 25, 29.8, -3.1, 22.2, 15.3]);
const LAID = [11.3, 21.1, 96.4, 60.1, 8.8, 85, 89, 22, -0.8, 88, 84, 20, -8.5, 87, 75, 26, 33.3, -9.3, 44.4, 3.5].map((x) => x * D), PRESS = [-0.4, -6, 73.1, 20.9, 8.8, 85, 89, 22, 12, 88, 84, 21, -7, 87, 75, 26, 44.7, -6.8, 50.3, 44.8].map((x) => x * D), HOME = [10.2, 15, 93.4, 45.9, 12, 88, 87, 23, 12, 88, 84, 21, -10.9, 87, 75, 27, 47.2, -6.5, 53.6, 52.8].map((x) => x * D);
/** the round alone between thumb and first finger, the others half open; the same with thumb and finger apart, waiting for it; the last three a loose ring the magazine slides through */
const HELD = PINCH.map((x, i) => (i < 4 || i > 15 ? x : [4, 58, 62, 26][i % 4] * D * (i % 4 ? 1 - ((i >> 2) - 1) * 0.08 : (i >> 2) - 2))), READY = HELD.map((x, i) => x + (i === 1 ? -14 : i === 2 ? -30 : i === 3 ? -20 : i === 16 ? 8 : i === 18 ? -8 : 0) * D), RING = PINCH.map((x, i) => (i > 3 && i < 16 && i % 4 ? x - (i % 4 === 1 ? 16 : 14) * D : x));
/** trigger hand turned round the grip until its thumb lies on the button of the magazine catch (gun frame) */
const BUTTON = hold([-0.00701, -0.05594, 0.06439], [0.09681, -0.1608, -0.65854, 0.72876], [-5, 1.4, 6.5, 8.7, -7.7, 27, 21, 62, -12, 35, 100, 27, -8.5, 20, 90, 18, -10.5, 39.5, -25.8, -26]);
/** thumb of the trigger hand under the safety, turned up; on top of it, pressing it down */
const LIFT = [39.1, 42.5, -18.7, -0.8].map((x) => x * D), PUSH = [57.8, 36.2, -24.1, 6.2].map((x) => x * D);
/** left hand round the suppressor from below (gun frame) */
const [CAN, CANPOSE] = hold([-0.05684, -0.03645, -0.26449], [-0.53174, -0.06896, 0.84355, 0.03044], [10.5, 61, 100, 21, 7, 88, 81, 34, -4.1, 88, 72, 15, 2.9, 88, 55, 16, 49.7, 10, 12, 10]);
const PALM = axes(new V(-0.015, -0.126, 0.048), [0.3, 0, -0.954], [0.05, -0.998, 0.02]); // under its base, as in viewmodel.ts

// ---------------------------------------------------------------- the round
const LIPS = fr(0, 0.013, -0.013), INHAND = mul(inv(LOAD), LIPS), SEAT: Fr = { p: new V(...DIM.magTop), q: new Q().setFromAxisAngle(new V(1, 0, 0), -DIM.rake) };
const down = (d: number): Fr => mul(SEAT, fr(0, -d, 0));
/** The left hand from the arm outward, as `wristFrame` in moves.ts does for the right one, placed so that the round in its fingers is at `at`. */
const leftWrist = (p: THREE.Vector3, dev: number, ext: number, turn: number): Fr => {
  const at = new V(-p.x, p.y, p.z), w = elbowAt(at, new V(0.29, -0.33, 0.1)).sub(at).normalize(), rt = new V(1, 0, 0).addScaledVector(w, -w.x).normalize(), up = new V().crossVectors(w, rt); if (up.y < 0) up.negate();
  const y = rt.multiplyScalar(Math.cos(turn * D)).addScaledVector(up, Math.sin(turn * D)), x = new V().crossVectors(y, w), q = new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, w)); q.multiply(new Q().setFromAxisAngle(new V(0, 1, 0), dev * D).multiply(new Q().setFromAxisAngle(new V(1, 0, 0), -ext * D)).invert()); return { p: p.clone(), q: new Q(q.x, -q.y, -q.z, q.w) };
};
const round = (x: number, y: number, z: number, dev: number, ext: number, turn: number): Fr => { const to = new V(x, y, z), p = to.clone(), mid = mul(INHAND, fr(0, 0, -0.014)).p; let f = leftWrist(p, dev, ext, turn); for (let i = 0; i < 8; i++) { p.copy(to).sub(mid.clone().applyQuaternion(f.q)); f = leftWrist(p, dev, ext, turn); } return f; };

/** seconds */
const C = { grab: 0.34, pull: 0.39, out: 0.5, shut: 0.585, pluck: 0.86, press: 2.14, closed: 2.33, view: 2.62, laid: 2.8, push: 2.98, home: 3.1, mouth: 3.55, palm: 3.74, in: 3.83, dur: 4.45 };
const PLUCK = round(0.004, 0.05, -0.33, 4, 10, -14), LOOKA = round(-0.02, 0.012, -0.285, 24, 4, -66), LOOKB = round(-0.022, 0.014, -0.28, -6, 12, 18);
const OUT = fr(0.045, -0.06, -0.33, 10, 22, 38), LOOKMAG = fr(-0.03, 0.0, -0.285, 24, -8, 3), UP = fr(0.02, -0.03, -0.31, 22, 14, -28);
/** gun frame: where the round leaves the port */
const PORT = fr(0.004, 0.006, -0.068 + DIM.slideTravel);
/** drawn from the chamber, flying, caught at the top of its way with one turn and a half */
function flight(t: number, from: Fr, to: Fr): Fr {
  const T = C.pluck - C.out, u = c01((t - C.out) / T), s = u * T, v = to.p.clone().sub(from.p).divideScalar(T); v.y += 9.81 * T / 2; const p = from.p.clone().addScaledVector(v, s); p.y -= 9.81 * s * s / 2;
  return { p, q: from.q.clone().slerp(to.q, u).multiply(new Q().setFromAxisAngle(new V(1, 0, 0), 2 * Math.PI * (1 - u))) };
}
/** the new round over the lips, in the magazine's frame */
const onto = (t: number): Fr => { const c = curve(t, [[C.view, 0, 13, -13, 0], [C.laid, 0, 5, -12, 3], [C.push, 0, -2, 8, 2], [C.home, 0, -4, 14.5, 0]]); return fr(c[0] / 1000, c[1] / 1000, c[2] / 1000, c[3], 0, 0); };
/** the magazine in the gun's frame, from the moment the thumb is on the button */
function magazine(t: number, base: Fr): Fr {
  const fall = (s: number) => Math.min(0.125, 4.6 * s * s); if (t < C.press) return down(0); if (t < C.closed) return down(fall(t - C.press));
  const b = inv(base), look = mul(b, LOOKMAG); return alongFrames(t, [W(C.closed, down(0.125)), W(C.closed + 0.09, down(0.15)), W(C.view, look), W(C.home + 0.14, look), W(C.mouth - 0.1, down(0.128)), W(C.mouth, down(0.088)), W(C.palm, down(0.086)), W(C.in, down(0))]).f;
}
const weaponA = (r: Fr): Key[] => [W(0, r), W(C.grab, OUT), W(C.out, near(OUT, -0.002, -0.004, 0.008, -2)), W(C.shut + 0.02, near(OUT, 0.004, -0.008, -0.008, -5, -1, -5)), W(0.86, fr(0.07, -0.098, -0.315, 7, 15, 8)), W(1.68, fr(0.072, -0.096, -0.312, 9, 16, 2)), W(C.press - 0.08, UP), W(C.closed, near(UP, 0.002, 0.003, 0, 1)), W(C.view, fr(0.08, -0.095, -0.3, 13, 16, -14)), W(C.home + 0.1, fr(0.08, -0.097, -0.3, 13, 16, -14)), W(C.mouth, near(UP, 0, -0.006, 0)), W(C.palm, near(UP, 0, -0.009, 0, -1)), W(C.in + 0.01, near(UP, 0.001, 0.007, -0.002, 3)), W(4.0, near(UP, 0.012, -0.012, 0, -6, -4, 10)), W(4.36, near(r, 0.001, -0.004, 0, -1)), W(C.dur, r)];

export const PISTOL_SHOWS: Record<string, Move> = {
  /** Slide drawn, the round that was in the chamber caught in the air, looked at, and pressed back into the magazine. The slide goes home before the magazine comes out, so that there is always room for it. */
  catch: { dur: C.dur, weapon: weaponA, peek: [[0, 0], [C.pull, 0], [C.out, 1], [C.shut - 0.03, 1], [C.shut, 0], [C.dur, 0]],
    parts: (t, base, rest) => {
      const o: Parts = { mag: magazine(t, base), less: t > C.out && t < C.home ? 1 : 0 };
      if (t >= C.out && t < C.pluck) o.round = { by: 'air', f: flight(t, mul(alongFrames(C.out, weaponA(rest)).f, PORT), mul(PLUCK, INHAND)) }; else if (t >= C.pluck && t < C.view) o.round = { by: 'hand', f: INHAND }; else if (t >= C.view && t < C.home) o.round = { by: 'mag', f: onto(t) };
      return o;
    },
    left: (S, base, x) => {
      const under = mul(base, mul(down(0.125), LOAD)), M = mul(x.mag, LOAD), wait: Fr = mul(base, axes(new V(-0.118, -0.15, 0.035), [0.3, 0.45, -0.85], [-0.8, 0.3, -0.3])), P = mul(x.mag, PALM), past = mul(base, mul(fr(-0.006, 0.018, 0.058), x.overAt)), eased = mixPose(x.overPose, x.reach, 0.55);
      if (x.t >= C.closed) return [[C.closed, M, PINCH], [C.view, M, PINCH], [C.laid, M, LAID], [C.push, M, PRESS], [C.home, M, HOME], [C.home + 0.12, M, HOME], [C.mouth, M, RING], [C.palm, P, x.slap], [C.in + 0.05, P, x.slap], [4.02, wait, x.push], [4.3, ...S], [C.dur, ...S]];
      return [[0, ...S], [0.12, ...x.way.side], [0.21, ...x.way.across], [0.285, ...x.way.above], [C.grab, x.over, x.overPose], [C.shut - 0.03, x.over, x.overPose], [C.shut + 0.02, past, eased], [C.pluck - 0.05, near(PLUCK, -0.014, -0.016, 0.006), READY], [C.pluck, PLUCK, HELD], [C.pluck + 0.06, near(PLUCK, -0.004, -0.012, 0.004), HELD], [1.14, LOOKA, HELD], [1.34, near(LOOKA, 0.001, 0.001, 0), HELD], [1.6, LOOKB, HELD], [1.72, near(LOOKB, 0, 0.001, 0), HELD], [C.press - 0.1, under, RING], [C.press + 0.08, under, RING], [C.closed, under, PINCH]];
    },
    grip: (r) => [[0, ...r], [1.84, ...r], [2.02, ...BUTTON], [C.press - 0.03, near(BUTTON[0], -0.002, 0, 0), BUTTON[1]], [C.press + 0.02, ...BUTTON], [C.press + 0.12, ...BUTTON], [2.46, ...r], [C.dur, ...r]],
    sounds: [[C.out - 0.02, 'gun_slide_back', 0.6], [C.shut - 0.01, 'gun_slide_fwd', 0.6], [C.pluck, 'cloth', 0.7], [C.press, 'gun_mag_out', 0.55], [C.home, 'gun_presscheck', 0.35, 1.5], [C.in - 0.02, 'gun_mag_in', 0.55]] },
  /** Safety on, the suppressor eased a little on its thread and drawn tight again, a wipe along it, safety off. */
  can: { dur: 3.6, weapon: (r) => { const f = fr(0.075, -0.05, -0.3, 12, 62, -8); return [W(0, r), W(0.44, f), W(0.84, near(f, 0, 0.001, 0)), W(1.16, near(f, 0.002, -0.004, 0.002, -1.5, 1)), W(1.3, near(f, 0.002, -0.004, 0.002, -1.5, 1)), W(1.66, near(f, -0.002, 0.003, -0.002, 1.5, -1)), W(1.84, near(f, 0, 0, 0)), W(2.5, near(f, 0.003, -0.002, 0, 0, -3)), W(2.82, near(f, 0.003, -0.004, 0, -1, -6)), W(3.4, near(r, 0.001, -0.004, 0, -1)), W(3.6, r)]; },
    parts: (t) => ({ safety: curve(t, [[0.47, 0], [0.54, 1], [2.68, 1], [2.75, 0]])[0], can: curve(t, [[0.86, 0], [1.16, -57], [1.3, -57], [1.62, 0]])[0] }),
    left: (S, base) => { const at = (a: number, z = 0, out = 0) => mul(base, mul(fr(0, 0, z, 0, 0, a), mul(fr(-0.012 * out, -0.035 * out, 0), CAN))), loose = mixPose(CANPOSE, POSES.relaxed, 0.45), easy = CANPOSE.map((x, i) => (i % 4 === 1 && i < 16 ? x - 3 * D : x));
      return [[0, ...S], [0.42, mul(base, mul(fr(-0.05, -0.03, -0.06), mul(inv(base), S[0]))), POSES.relaxed], [0.66, at(57, 0.004, 1), loose], [0.8, at(57), CANPOSE], [0.86, at(57), CANPOSE], [1.16, at(0), CANPOSE], [1.3, at(0), CANPOSE], [1.62, at(57), CANPOSE], [1.72, at(59), CANPOSE], [1.84, at(50), easy], [2.12, at(38, -0.042), easy], [2.4, at(48, 0.012), easy], [2.52, at(50, 0.014, 0.8), loose], [2.86, mul(base, mul(fr(-0.05, -0.03, -0.06), mul(inv(base), S[0]))), POSES.relaxed], [3.3, ...S], [3.6, ...S]]; },
    grip: (r) => { const th = (a: number[]) => r[1].map((x, i) => (i < 16 ? x : a[i - 16])), over = PUSH.map((x, i) => x + [6, -9, 4, 0][i] * D); return [[0, ...r], [0.4, ...r], [0.54, r[0], th(LIFT)], [0.6, r[0], th(LIFT)], [0.76, ...r], [2.42, ...r], [2.62, r[0], th(over)], [2.69, r[0], th(over)], [2.75, r[0], th(PUSH)], [2.94, ...r], [3.6, ...r]]; },
    sounds: [[0.53, 'gun_slide_lock', 0.4, 1.5], [0.8, 'cloth', 0.4], [1.0, 'gun_presscheck', 0.2, 0.7], [1.6, 'gun_presscheck', 0.3, 0.8], [2.0, 'cloth', 0.6], [2.74, 'gun_slide_lock', 0.4, 1.6]] },
};
