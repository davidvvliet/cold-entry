/** What people do when they are not walking or fighting: targets for hips, spine, feet and hands. */
import type { Pose } from './characterModel';
import type { GearName } from './charGear';
import { sstep } from './charRig';

/** Channels of a pose. Angles in radians, lengths in metres, for a 1.80 m man. */
export const C = {
  px: 0, py: 1, pz: 2, lean: 3, yaw: 4, roll: 5, bend: 6, twist: 7, side: 8, hYaw: 9, hPitch: 10, hRoll: 11, feet: 12,
  lfx: 13, lfy: 14, lfz: 15, lfYaw: 16, lfPitch: 17, lKnee: 18, rfx: 19, rfy: 20, rfz: 21, rfYaw: 22, rfPitch: 23, rKnee: 24,
  lw: 25, lSpace: 26, lx: 27, ly: 28, lz: 29, lex: 30, ley: 31, lez: 32, lFlex: 33, lDev: 34, lRoll: 35, lCurl: 36,
  rw: 37, rSpace: 38, rx: 39, ry: 40, rz: 41, rex: 42, rey: 43, rez: 44, rFlex: 45, rDev: 46, rRoll: 47, rCurl: 48,
} as const;
export const NC = 49;
export const PROP: Partial<Record<Pose, [GearName, 'L' | 'R']>> = { smoke: ['cig', 'R'], phone: ['phone', 'R'], radio: ['radio', 'R'], read: ['paper', 'L'], clipboard: ['board', 'L'], drink: ['glass', 'R'], eat: ['fork', 'R'], binoculars: ['binoc', 'R'], table: ['glass', 'R'] };
/** Poses that go on whatever happens around them. */
export const CAPTIVE = new Set<Pose>(['cuffed', 'cower']);

/** Poses on a chair. */
export const SEATS = new Set<Pose>(['sit', 'sit_desk', 'type', 'eat', 'sleep_chair', 'fly', 'panel']);

type T = Float64Array;
/** Hand target. `space` 0: moves with the chest (coordinates as if standing upright), 1: fixed in the room. */
const L = (t: T, x: number, y: number, z: number, space = 0, curl = 0.35) => { t[C.lw] = 1; t[C.lSpace] = space; t[C.lx] = x; t[C.ly] = y; t[C.lz] = z; t[C.lCurl] = curl; };
const Rt = (t: T, x: number, y: number, z: number, space = 0, curl = 0.35) => { t[C.rw] = 1; t[C.rSpace] = space; t[C.rx] = x; t[C.ry] = y; t[C.rz] = z; t[C.rCurl] = curl; };
const wristL = (t: T, flex: number, dev: number, roll: number) => { t[C.lFlex] = flex; t[C.lDev] = dev; t[C.lRoll] = roll; };
const wristR = (t: T, flex: number, dev: number, roll: number) => { t[C.rFlex] = flex; t[C.rDev] = dev; t[C.rRoll] = roll; };
const poles = (t: T, lx: number, ly: number, lz: number, rx = -lx, ry = ly, rz = lz) => { t[C.lex] = lx; t[C.ley] = ly; t[C.lez] = lz; t[C.rex] = rx; t[C.rey] = ry; t[C.rez] = rz; };
/** Feet given in the room: x, z, yaw for each. */
const feet = (t: T, lx: number, lz: number, ly: number, rx: number, rz: number, ry: number) => { t[C.feet] = 1; t[C.lfx] = lx; t[C.lfz] = lz; t[C.lfYaw] = ly; t[C.rfx] = rx; t[C.rfz] = rz; t[C.rfYaw] = ry; };
const seat = (t: T, y = 0.55) => { t[C.py] = y; feet(t, -0.13, -0.44, 0.14, 0.13, -0.42, -0.14); t[C.lKnee] = 0.1; t[C.rKnee] = 0.1; };
/** Repeating gesture: 0 at rest, 1 held, over a cycle of `per` seconds. */
const beat = (t: number, per: number, up: number, hold: number, ph = 0) => { const u = ((t + ph) % per + per) % per; return sstep(0, up, u) * (1 - sstep(up + hold, up * 2 + hold, u)); };
const wob = (t: number, a: number, b: number) => Math.sin(t * a) * 0.6 + Math.sin(t * b + 1.7) * 0.4;

/** `down` 1: whatever goes to the mouth stays away from it (he is coughing). */
export function poseTargets(pose: Pose, t: T, time: number, hipH: number, down = 0) {
  t.fill(0); t[C.py] = hipH; poles(t, -0.35, -0.6, 0.6); t[C.lCurl] = t[C.rCurl] = 0.35;
  const w = wob(time, 0.7, 1.9);
  switch (pose) {
    case 'stand': break;
    case 'sit': seat(t); t[C.lean] = 0.1; t[C.bend] = -0.2; L(t, -0.13, 0.665, -0.27, 1, 0.3); Rt(t, 0.13, 0.665, -0.25, 1, 0.3); wristL(t, 0.1, 0, 0.7); wristR(t, 0.1, 0, 0.7); poles(t, -0.8, -0.5, 0.5); t[C.twist] = w * 0.05; t[C.side] = w * 0.02; break;
    case 'sit_desk': { seat(t, 0.555); const b = beat(time, 9, 0.7, 2.2); t[C.lean] = -0.1; t[C.bend] = -0.34 + b * 0.1; L(t, 0.06, 0.79, -0.42, 1, 0.45); Rt(t, 0.03 + b * 0.02, 0.795 + b * 0.2, -0.44 + b * 0.17, 1, 0.5); wristL(t, 0, 0, 1); wristR(t, 0, 0, 1 - b * 0.7); poles(t, -0.9, -0.3, 0.1); t[C.hPitch] = -0.12; t[C.twist] = w * 0.05; break; }
    case 'type': { seat(t, 0.555); t[C.lean] = 0; t[C.bend] = -0.2; const on = Math.sin(time * 0.6) > -0.55 ? 1 : 0; const j = (f: number, p: number) => on * Math.max(0, Math.sin(time * f + p)) * 0.014; L(t, -0.1 + w * 0.02, 0.805 + j(17, 0), -0.43, 1, 0.38 + j(17, 0) * 8); Rt(t, 0.1 + w * 0.02, 0.805 + j(14.3, 2), -0.43, 1, 0.38 + j(14.3, 2) * 8); wristL(t, 0.05, 0, 0.9); wristR(t, 0.05, 0, 0.9); poles(t, -0.6, -0.8, 0.35); t[C.hPitch] = on ? -0.1 : -0.3; break; }
    case 'eat': { seat(t, 0.555); const b = beat(time, 4.2, 0.65, 0.55) * (1 - down); t[C.lean] = -0.06; t[C.bend] = -0.36 - b * 0.06; L(t, -0.2, 0.79, -0.4, 1, 0.4); wristL(t, 0, 0, 1); t[C.rw] = 1; t[C.rSpace] = 1; Rt(t, 0.12 - b * 0.07, 0.83 + b * 0.27, -0.45 + b * 0.16, 1, 0.75); wristR(t, 0.2 + b * 0.5, 0, 0.8 - b * 0.9); poles(t, -0.8, -0.6, 0.3); t[C.hPitch] = -0.34 + b * 0.2; break; }
    // a phrase swells and dies away: the hands open with it, low and never above the shoulder, first to one side of the house, then to the other
    case 'sing': { const b = 0.5 - 0.5 * Math.cos(time * 0.62), v = Math.sin(time * 0.21 + 0.6), l = Math.max(0, -v), r = Math.max(0, v); L(t, -0.25 - b * 0.13 - l * 0.05, 1.06 + b * 0.09 + l * 0.12, -0.33 + b * 0.05, 0, 0.14); Rt(t, 0.25 + b * 0.13 + r * 0.05, 1.08 + b * 0.10 + r * 0.13, -0.33 + b * 0.05, 0, 0.14); wristL(t, 0.12, 0, -0.55 - b * 0.35); wristR(t, 0.12, 0, -0.55 - b * 0.35); poles(t, -0.75, -0.6, 0.35); t[C.lean] = -0.02; t[C.bend] = 0.03 + b * 0.05; t[C.twist] = -v * 0.10; t[C.side] = w * 0.015; t[C.hYaw] = -v * 0.24; t[C.hPitch] = 0.05 + b * 0.10; break; }
    // the glass stands in her hand on the cloth; now and then a sip, a look out of the window, a finger that taps
    case 'table': { seat(t, 0.555); const b = beat(time, 17, 1.1, 1.0) * (1 - down), o = beat(time, 17, 1.4, 5.2, -5.5), f = beat(time, 17, 0.5, 2.2, -13.2); t[C.lean] = -0.03; t[C.bend] = -0.2 + b * 0.1 + w * 0.012; t[C.twist] = -o * 0.12; t[C.side] = w * 0.015; L(t, -0.15 + f * 0.02, 0.775, -0.36 - f * 0.03, 1, 0.22 + f * Math.max(0, Math.sin(time * 9)) * 0.16); wristL(t, 0.05, 0, 1.25); Rt(t, 0.15 - b * 0.1, 0.845 + b * 0.27, -0.39 + b * 0.2, 1, 0.62); wristR(t, 0.05, 0.05, -0.1 - b * 0.2); poles(t, -0.45, -0.85, 0.35, 0.42 + b * 0.15, -0.9, 0.25); t[C.hYaw] = -o * 0.75 + w * 0.05; t[C.hPitch] = -0.12 + b * 0.24 + o * 0.12 - f * 0.1; t[C.hRoll] = -o * 0.05; break; }
    case 'drink': { const b = beat(time, 7.5, 0.8, 0.8) * (1 - down); Rt(t, 0.12 - b * 0.09, 1.2 + b * 0.36, -0.3 + b * 0.13, 0, 0.62); wristR(t, 0.05, 0.1, -0.15 - b * 0.2); poles(t, -0.4, -0.7, 0.5, 0.5 + b * 0.4, -0.8, 0.2); t[C.hPitch] = b * 0.24; L(t, -0.27, 0.98, 0.03, 0, 0.5); t[C.lez] = 1; t[C.twist] = w * 0.08; break; }
    case 'smoke': { const b = beat(time, 6.4, 0.75, 1.0) * (1 - down); Rt(t, 0.2 - b * 0.155, 1.02 + b * 0.565, -0.2 + b * 0.03, 0, 0.3); wristR(t, 0.1 + b * 0.35, 0, 0.1 + b * 0.2); poles(t, -0.4, -0.7, 0.5, 0.45, -0.85, 0.1); t[C.hPitch] = -0.05 + beat(time, 6.4, 0.6, 0.7, -2.6) * 0.3; L(t, 0.12, 1.17, -0.2, 0, 0.45); wristL(t, 0, 0, 0.3); poles(t, -0.6, -0.75, 0.05, 0.45, -0.85, 0.1); t[C.side] = 0.03; break; }
    case 'lean': t[C.pz] = 0.13; t[C.py] = hipH - 0.05; t[C.lean] = 0.1; t[C.bend] = -0.06; feet(t, -0.09, -0.2, 0.15, 0.1, -0.13, -0.3); L(t, 0.13, 1.235, -0.215, 0, 0.5); Rt(t, -0.14, 1.2, -0.265, 0, 0.35); wristL(t, 0, 0, 0.5); wristR(t, 0, 0, 0.4); poles(t, -0.7, -0.6, 0.15); t[C.hPitch] = -0.08 + w * 0.05; break;
    case 'phone': Rt(t, 0.14, 1.555, -0.105, 0, 0.75); wristR(t, 0.1, 0, -0.35); poles(t, -0.5, -0.6, 0.6, 0.3, -1, -0.5); t[C.hRoll] = -0.1; t[C.hPitch] = -0.1 + w * 0.04; L(t, -0.19 + w * 0.02, 1.02, -0.17 - beat(time, 5, 0.4, 1) * 0.1, 0, 0.4); t[C.twist] = w * 0.12; break;
    case 'radio': Rt(t, 0.07, 1.47, -0.23, 0, 0.75); wristR(t, 0.15, 0, -0.2); poles(t, -0.4, -0.7, 0.5, 0.75, -0.8, 0.1); t[C.hPitch] = -0.2; t[C.hYaw] = -0.1; t[C.hRoll] = -0.08; t[C.bend] = -0.06; break;
    case 'read': L(t, -0.17, 1.2, -0.33, 0, 0.75); Rt(t, 0.17, 1.2, -0.33, 0, 0.75); wristL(t, 0.1, 0, -0.35); wristR(t, 0.1, 0, -0.35); poles(t, -0.6, -0.8, 0.3); t[C.hPitch] = -0.42 + w * 0.05; t[C.hYaw] = w * 0.1; t[C.bend] = -0.06; break;
    case 'clipboard': { const on = beat(time, 7, 0.6, 3.5); L(t, -0.09, 1.1, -0.27, 0, 0.6); wristL(t, 0, 0, -0.95); Rt(t, 0.06 + on * wob(time, 9, 13) * 0.012 - on * 0.03, 1.09 + on * 0.06, -0.28 - on * 0.03, 0, 0.6); wristR(t, 0.1, 0, 0.75); poles(t, -0.5, -0.8, 0.3, 0.6, -0.7, 0.3); t[C.hPitch] = -0.44 + (1 - on) * 0.36; t[C.bend] = -0.06; break; }
    case 'kneel': t[C.py] = 0.545; t[C.pz] = 0.1; t[C.lean] = -0.16; t[C.bend] = -0.3; feet(t, -0.13, -0.3, 0.08, 0.12, 0.46, -0.05); t[C.rfy] = 0.02; t[C.rfPitch] = -1.0; L(t, -0.09 + w * 0.02, 0.56 + w * 0.02, -0.42, 1, 0.55); Rt(t, 0.1, 0.55 + Math.abs(w) * 0.03, -0.42, 1, 0.55); poles(t, -0.7, -0.4, 0.4); t[C.hPitch] = -0.35; break;
    case 'pray': t[C.py] = 0.5; t[C.pz] = 0.06; t[C.bend] = -0.18; feet(t, -0.1, 0.42, 0.05, 0.1, 0.42, -0.05); t[C.lfPitch] = t[C.rfPitch] = -1.1; t[C.lfy] = t[C.rfy] = 0.02; L(t, -0.025, 1.33, -0.27, 0, 0.12); Rt(t, 0.025, 1.33, -0.27, 0, 0.12); wristL(t, 0, 0, -0.1); wristR(t, 0, 0, -0.1); poles(t, -0.75, -0.7, 0.1); t[C.hPitch] = -0.5 + w * 0.03; break;
    case 'cuffed': t[C.py] = 0.44; t[C.pz] = 0.1; t[C.bend] = -0.26 + w * 0.02; feet(t, -0.13, 0.42, 0.1, 0.13, 0.42, -0.1); t[C.lfPitch] = t[C.rfPitch] = -1.35; t[C.lfy] = t[C.rfy] = 0.04; L(t, -0.045, 0.97, 0.2, 0, 0.5); Rt(t, 0.045, 0.98, 0.2, 0, 0.5); wristL(t, 0, 0, 0.6); wristR(t, 0, 0, 0.6); poles(t, -1, 0, 0.5); t[C.hPitch] = -0.42 + w * 0.07; t[C.hYaw] = w * 0.12; break;
    case 'cower': { const s = wob(time, 13, 19) * 0.008; t[C.py] = 0.3; t[C.pz] = 0.1; t[C.lean] = -0.25; t[C.bend] = -0.75 + s; feet(t, -0.13, -0.2, 0.15, 0.13, -0.17, -0.15); L(t, -0.08, 1.72, -0.07 + s, 0, 0.35); Rt(t, 0.08, 1.7, -0.06 - s, 0, 0.35); wristL(t, 0.3, 0, 0.5); wristR(t, 0.3, 0, 0.5); poles(t, -0.7, -0.3, -0.7); t[C.hPitch] = -0.6; break; }
    case 'warm_hands': { const r = beat(time, 6, 0.4, 1.6); L(t, -0.1 + r * 0.07, 1.19, -0.4 + r * 0.06 + r * Math.sin(time * 11) * 0.02, 0, 0.15); Rt(t, 0.1 - r * 0.07, 1.19, -0.4 + r * 0.06 - r * Math.sin(time * 11) * 0.02, 0, 0.15); wristL(t, -0.45 * (1 - r), 0, 0.9 * (1 - r)); wristR(t, -0.45 * (1 - r), 0, 0.9 * (1 - r)); poles(t, -0.5, -0.8, 0.3); t[C.bend] = -0.16; t[C.hPitch] = -0.18; break; }
    case 'piss': feet(t, -0.17, -0.03, 0.2, 0.17, -0.03, -0.2); t[C.pz] = -0.05; t[C.lean] = 0.07; t[C.bend] = -0.08; L(t, -0.04, 0.95, -0.17, 0, 0.5); Rt(t, 0.04, 0.95, -0.17, 0, 0.5); wristL(t, 0.3, 0, 0.3); wristR(t, 0.3, 0, 0.3); poles(t, -0.9, -0.3, 0.3); t[C.hPitch] = -0.32 + beat(time, 8, 0.8, 1.6) * 0.5; t[C.side] = w * 0.02; break;
    case 'binoculars': L(t, -0.065, 1.61, -0.2, 0, 0.6); Rt(t, 0.065, 1.61, -0.2, 0, 0.6); wristL(t, 0, 0, 0.25); wristR(t, 0, 0, 0.25); poles(t, -0.75, -0.75, -0.1); t[C.twist] = Math.sin(time * 0.33) * 0.3; t[C.hYaw] = t[C.twist]; t[C.bend] = -0.03; break;
    case 'sleep_chair': { const b = Math.sin(time * 1.15) * 0.02; t[C.py] = 0.54; t[C.pz] = -0.06; t[C.lean] = 0.36; t[C.bend] = -0.2 + b; feet(t, -0.16, -0.62, 0.35, 0.13, -0.56, -0.3); L(t, 0.02, 1.07, -0.2, 0, 0.35); Rt(t, -0.02, 1.09, -0.225, 0, 0.35); wristL(t, 0, 0, 0.55); wristR(t, 0, 0, 0.55); poles(t, -0.9, -0.5, 0.2); t[C.hPitch] = -0.62 + b; t[C.hRoll] = 0.24; break; }
    // small slow corrections, both hands at once; now and then the right one goes over to the throttles, or he looks out to his side
    case 'fly': { seat(t); const b = beat(time, 31, 1.3, 3.4, 9), o = beat(time, 23, 1.6, 3.2, 2), k = wob(time, 0.43, 1.07) * 0.012, p = wob(time, 0.31, 0.83) * 0.012; t[C.lean] = 0.04; t[C.bend] = -0.12 - b * 0.1; L(t, -0.172, 0.805 + k, -0.425 + p, 1, 0.72); Rt(t, 0.172 + b * 0.36, 0.805 - k * (1 - b) - b * 0.03, -0.425 + p * (1 - b) - b * 0.05, 1, 0.72 - b * 0.2 + b * Math.max(0, Math.sin(time * 2.2)) * 0.1); wristL(t, 0.1, 0, 0.15); wristR(t, 0.1, 0, 0.15 + b * 0.7); poles(t, -0.7, -0.75, 0.3); t[C.twist] = -b * 0.12 + o * 0.08; t[C.side] = w * 0.012; t[C.hYaw] = o * 0.75 - b * 0.35 + w * 0.05; t[C.hPitch] = -0.04 - b * 0.22 - beat(time, 11, 0.6, 1.6, 4) * 0.2 * (1 - o); break; }
    // one hand rests on the desk, the other goes from switch to switch and stays there while he reads
    case 'panel': { seat(t, 0.555); const a = beat(time, 13, 0.9, 4.2), d = beat(time, 13, 0.9, 2.6, -6.4), q = Math.max(a, d); t[C.lean] = -0.1; t[C.bend] = -0.22 - q * 0.1; L(t, -0.14, 0.79, -0.4, 1, 0.4); wristL(t, 0, 0, 1); Rt(t, 0.13 + a * 0.1 - d * 0.12, 0.8 + a * 0.36 + d * 0.24, -0.41 - q * 0.17, 1, 0.45 - q * 0.15); wristR(t, -0.1 * q, 0, 1 - q * 0.7); poles(t, -0.8, -0.5, 0.2, 0.7, -0.8, 0.2); t[C.hPitch] = -0.1 + a * 0.2 + d * 0.08; t[C.hYaw] = w * 0.12 - a * 0.12 + d * 0.14; break; }
    case 'operate': { const a = beat(time, 3.7, 0.4, 0.8), b = beat(time, 5.3, 0.4, 1.1, 1.9); L(t, -0.17 + b * 0.05, 1.06 + b * 0.1, -0.4 - b * 0.08, 0, 0.35 + b * 0.2); Rt(t, 0.15 - a * 0.08, 1.06 + a * 0.13, -0.4 - a * 0.1, 0, 0.35 + a * 0.2); wristL(t, 0, 0, 0.8); wristR(t, 0, 0, 0.8); poles(t, -0.6, -0.8, 0.3); t[C.bend] = -0.1; t[C.hPitch] = -0.32 + b * 0.25; t[C.hYaw] = (a - b) * 0.18; break; }
  }
}
