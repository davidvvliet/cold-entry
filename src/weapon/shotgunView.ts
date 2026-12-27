import * as THREE from 'three';
import type { HandPose } from './hands';
import { pose } from './hands';
import type { Hold } from './longHolds';
import type { LongGun } from './longgun';
import type { LongModel } from './longModel';
import { traced } from './guns';
import { FEED } from './tubegun';
import type { Move } from './moves';
import { NOPOSE, alongFrames, curve, fr, inv, mul, sm, type Fr, type Key } from './motion';

/** The shotgun in his hands: cartridges from the pocket into the tube, the first one through the port, and the look at how full it is. Times come from `FEED` in tubegun.ts, holds from longHolds.ts. */
const V = THREE.Vector3, at = traced('ferrant'), REACH = pose([-5, 14, 20, 12], [0, 20, 26, 14], [3, 26, 32, 16], [8, 32, 38, 18], [44, 16, 10, 8]);
/** a cartridge by its rim: right, up, forward in the tracing's mm; degrees nose up, nose to the left */
const put = (x: number, y: number, f: number, up = 0, left = 0): Fr => ({ ...fr(0, 0, 0, up, left), p: new V(...at(x, y, f)) });
export const SHELL = { /** home in the tube */ seat: put(0, -27, 175), /** nose at the gate */ gate: put(0, -62, 100, 14), mid: put(0, -41, 139, 9), below: put(-14, -104, 74, 22, 6), /** beside the port, then lying in it */ over: put(31, 4, 126), wide: put(52, -14, 112, 8, 8), port: put(4, 0, 126) };
const POCKET = fr(-0.15, -0.42, -0.17, -50, 25, 10);
/** gun offsets as in LongView.track: turned over with the belly to the left hand; laid on its left side with the port up */
const BELLY = [-3.2, 4.6, 3.4, 20, 15, -44], SIDE = [-5.6, 2.8, 1.5, 17, -25, 32], O = [0, 0, 0, 0, 0, 0];
const plus = (a: number[], ...b: number[]) => a.map((x, i) => x + (b[i] ?? 0)), up = (o: number[]) => { const y = Math.max(0, o[1]); o[0] -= y * 0.35; o[1] += y * 0.9; o[2] -= y * 1.1; return o; };

export function track(g: LongGun): number[] | null {
  const a = g.action!, t = a.t; switch (a.kind) {
    case 'feed': { const end = a.backAt, k: number[][] = [[a.since ?? 0, ...(a.since ? BELLY.map((x) => x * 0.25) : O)], [FEED.start - 0.06 + (a.since ? 0.1 : 0), ...BELLY]], n = Math.max(0, a.done - 1), s = FEED.start + (a.backAt < Infinity ? n : a.done) * FEED.each;
      for (const q of [s - FEED.each, s]) if (q >= FEED.start - 0.01) k.push([q + FEED.nose - 0.12, ...BELLY], [q + FEED.nose + 0.04, ...plus(BELLY, 0.1, -0.35, 0.1, -0.8, 0.3, -0.5)], [q + FEED.home, ...plus(BELLY, -0.1, 0.5, -0.4, 1.9, -0.5, 1)], [q + FEED.off, ...BELLY]);
      if (end < Infinity) k.push([end + 0.001, ...BELLY], [a.dur, ...O]); else k.push([s + FEED.each + 9, ...BELLY]); return up(curve(t, k)); }
    case 'magcheck': { const k: number[][] = [[0, ...O], [FEED.start, ...BELLY], [0.72, ...plus(BELLY, 0, -0.3, 0, -1, 0, -1)], [0.95, ...plus(BELLY, 0.2, 0.7, -0.6, 1.2, 0, -3)]]; if (a.backAt < Infinity) k.push([a.backAt, ...plus(BELLY, 0.2, 0.7, -0.6, 1.2, 0, -3)], [a.dur, ...O]); return up(curve(t, k)); }
    case 'port': { const q = FEED.port, on = plus(SIDE, 0.4, 0.2, 0, -3, 5, -6); return up(curve(t, [[0, ...O], [q.take, ...plus(SIDE, 0, -0.6, 0, -2, 4, -4)], [q.over, ...SIDE], [q.drop, ...plus(SIDE, 0, 0.3, 0, 0.8, 0, 1)], [q.grab, ...on], [q.rel, ...plus(on, 0, 0.2, 1.2, 1.5, 0, 0)], [q.rel + 0.07, ...plus(on, 0.4, -0.5, -0.5, -3, -1, -1)], [q.dur, ...(g.pouch.length ? plus(BELLY.map((x) => x * 0.25)) : O)]])); }
    case 'quit': return O;
    case 'first': { const q = FIRST, PEEK = [-6, 2, 1, 20, -20, 45]; return up(curve(t, [[0, ...LOW], [q.up * 0.6, 4.6, -5.5, 3, -6, -11, 12], [q.up, 0.2, 0.6, 0.6, 3, 4, -14], [q.side, -2.6, 2.6, 0.8, 11, 12, -33], [q.go + 0.05, -2.8, 2.7, 0.8, 12, 9, -28], [q.grab, ...PEEK], [q.open + 0.12, ...plus(PEEK, 0, 0.1, 0.4, 1.2, 0, 1.5)], [q.close, ...PEEK], [q.off + 0.02, ...plus(PEEK, 0.7, -0.4, -0.6, -4, 3, -5)], [q.back, -0.6, 0.6, 0.2, 2, -2, 3], [q.dur, ...O]])); }
    case 'calm': { const q = CALM; return up(curve(t, [[0, ...O], [q.gate, ...BELLY], [q.press, ...plus(BELLY, 0.1, 0.3, -0.2, 0.8, 0.5, -3)], [q.let, ...plus(BELLY, -0.2, 0, 0, -0.5, -1, 1)], [q.turn, ...ACROSS], [q.wipe, ...plus(ACROSS, 0.2, 0.2, 0, 1, 1.5, 2)], [q.done, ...plus(ACROSS, 0, -0.1, 0.2, -0.5, 0.5, -3)], [q.home, 0.3, 0.2, 0.2, 1, 1, 0], [q.dur, ...O]])); }
  } return null;
}
/** The first time in a mission he brings it round without hurry: up from the hip, a little on its side so that the light runs along the metal, the bolt drawn back as far as the brass, home again, and down to rest. */
export const FIRST = { up: 0.46, side: 0.78, go: 1.0, grab: 1.42, open: 1.6, close: 1.9, off: 1.97, back: 2.36, dur: 2.55 };
/** The calm look: belly to the eye with the thumb on the last cartridge, then the muzzle across his chest, along the silencer, and the thumb once round its collar. */
export const CALM = { gate: 0.72, press: 0.95, let: 1.5, turn: 2.15, wipe: 2.95, done: 3.75, home: 4.7, dur: 4.95 };
const LOW = [12, -27, 7, -30, -24, 30], ACROSS = [17, 3, 28, 15, 35, 14];
export const MOVES: Record<'draw' | 'first' | 'calm' | 'back', Move> = {
  draw: { dur: 1, sounds: [[0.02, 'ferrant_sling', 1]], gun: [[0, ...LOW], [0.3, 5, -5, 3, -5, -11, 18], [0.62, -0.7, 1.4, 0.2, 4.2, 1.6, -4], [1, ...O]], left: (r) => [[0, beside(r[0], -0.09, -0.16, 0.07), REACH], [0.4, beside(r[0], -0.055, -0.05, 0.02), REACH], [0.6, ...r], [1, ...r]] },
  first: { dur: FIRST.dur, sounds: [[0.02, 'ferrant_sling', 1], [FIRST.grab + 0.02, 'ferrant_grab', 0.6, 0.94], [FIRST.close, 'ferrant_close', 0.75, 0.96], [FIRST.back - 0.1, 'cloth', 0.3]] },
  calm: { dur: CALM.dur, sounds: [[0.02, 'cloth', 0.4], [CALM.press, 'ferrant_gate', 0.5, 0.9], [CALM.let + 0.05, 'ferrant_gate', 0.7], [CALM.let + 0.25, 'cloth', 0.4], [CALM.wipe, 'ferrant_wipe', 1], [CALM.done + 0.3, 'cloth', 0.4]] },
  back: { dur: 0.62, sounds: [[0.08, 'ferrant_sling', 0.8, 1.08]], gun: [[0, ...O], [0.18, -0.9, 2.2, 0.8, 7, 6, -9], [0.44, 5.5, -5, 4, -8, -14, 20], [0.62, 13, -36, 8, -40, -26, 32]], left: (r) => [[0, ...r], [0.24, ...r], [0.4, beside(r[0], -0.06, -0.05, 0.02), REACH], [0.62, beside(r[0], -0.1, -0.2, 0.07), REACH]] },
};
function beside(f: Fr, x: number, y: number, z: number): Fr { return { p: f.p.clone().add(new V(x, y, z)), q: f.q }; }
/** How far the bolt stands back while he looks at the brass. */
export const drawn = (t: number) => 0.36 * sm((t - FIRST.grab - 0.02) / (FIRST.open - FIRST.grab)) * (1 - sm((t - FIRST.close) / 0.06));
/** Where the cartridge in his fingers is, gun frame. */
export function shell(g: LongGun, eye: Fr): Fr {
  const a = g.action, bag = mul(eye, POCKET), k: [number, Fr][] = []; if (!a) return SHELL.seat;
  if (a.kind === 'feed') { const u = a.t - FEED.start - a.done * FEED.each; k.push([0, bag], [FEED.take, bag], [FEED.nose - 0.13, SHELL.below], [FEED.nose, SHELL.gate], [FEED.nose + 0.1, SHELL.mid], [FEED.home, SHELL.seat]); return alongFrames(u, k.map(([t, f]) => [t, f, NOPOSE])).f; }
  if (a.kind === 'port') { const q = FEED.port; k.push([0, bag], [q.take, bag], [q.over - 0.16, SHELL.wide], [q.over, SHELL.over], [q.drop, SHELL.port]); return alongFrames(a.t, k.map(([t, f]) => [t, f, NOPOSE])).f; } return SHELL.seat;
}
export interface Holds { wipe: Hold; fore: Hold; mag: Hold; push: Hold; drop: Hold; bolt: Hold }
type Go = (way: string, a: number, b: number) => Key[];
/** The left hand through all of it, gun frame. */
export function hands(g: LongGun, eye: Fr, H: Holds, m: LongModel, go: Go): { t: number; k: Key[] } | null {
  const a = g.action!, t = a.t, S: [Fr, HandPose] = [H.fore.f, H.fore.pose], onGate = mul(inv(SHELL.gate), H.mag.f), onPort = mul(inv(SHELL.over), H.drop.f), P: [Fr, HandPose] = [H.push.f, H.push.pose], with_ = (f: Fr, rel: Fr, p: HandPose): [Fr, HandPose] => [mul(f, rel), p], bag = with_(mul(eye, POCKET), onGate, H.mag.pose);
  const off = (d: number): [Fr, HandPose] => [{ p: P[0].p.clone().add(new V(-0.012, -d, 0.02)), q: P[0].q }, H.mag.pose];
  switch (a.kind) {
    case 'feed': { const one = (s: number): Key[] => [...(s < FEED.start + 0.01 && !a.since ? [[s, ...bag] as Key] : []) /* later ones: straight from the gate to the pocket */, [s + FEED.take, ...bag], [s + FEED.nose - 0.13, ...with_(SHELL.below, onGate, H.mag.pose)], [s + FEED.nose, H.mag.f, H.mag.pose], [s + FEED.home, ...P], [s + FEED.home + 0.03, ...P], [s + FEED.off + 0.02, ...off(0.035)]], k: Key[] = [];
      if (a.backAt < Infinity) { const s = FEED.start + Math.max(0, a.done - 1) * FEED.each; k.push(...one(s), ...go('push>fore', a.backAt + 0.02, a.dur).filter((q) => q[0] > s + FEED.off + 0.06), [a.dur, ...S]); }
      else { const s = FEED.start + a.done * FEED.each; if (!a.done) k.push([a.since ?? 0, ...S], ...go('fore>mag', 0, FEED.start * 0.8).slice(0, 1)); else k.push(...one(s - FEED.each)); k.push(...one(s)); } return { t, k }; }
    case 'magcheck': { const k: Key[] = [[0, ...S], ...go('fore>push', 0, 0.62), [0.62, ...off(0.012)], [0.8, ...P]]; if (a.backAt < Infinity) k.push([Math.max(0.81, a.backAt), ...P], ...go('push>fore', Math.max(0.81, a.backAt), a.dur), [a.dur, ...S]); else k.push([1e6, ...P]); return { t, k }; }
    case 'port': { const q = FEED.port, back: [Fr, HandPose] = [m.onHandle(H.bolt.f, 1), H.bolt.pose], held = t < q.rel ? back : back; return { t, k: [[0, ...S], ...go('fore>mag', 0, q.take * 0.8).slice(0, 1), [q.take, ...bag], [q.over - 0.16, ...with_(SHELL.wide, onPort, H.drop.pose)], [q.over, H.drop.f, H.drop.pose], [q.drop - 0.03, ...with_(put(17, 3, 126), onPort, H.drop.pose)], ...go('drop>bolt@1', q.drop, q.grab), [q.grab, ...held], [q.rel - 0.02, ...held], ...go('bolt@1>fore', q.rel, q.dur), [q.dur, ...S]] }; }
    case 'first': { const q = FIRST, B = (): [Fr, HandPose] => [m.onHandle(H.bolt.f, drawn(Math.min(t, q.close - 0.001))), H.bolt.pose]; return { t, k: [[0, beside(S[0], -0.09, -0.16, 0.07), REACH], [q.up * 0.72, beside(S[0], -0.055, -0.05, 0.02), REACH], [q.up + 0.04, ...S], [q.go, ...S], ...go('fore>bolt', q.go, q.grab), [q.grab, ...B()], [q.off - 0.04, ...B()], ...go('bolt>fore', q.off, q.back), [q.back, ...S], [q.dur, ...S]] }; }
    case 'calm': { const q = CALM, round = (deg: number): [Fr, HandPose] => { const c = new V(...at(0, 0, 0)), w = new THREE.Quaternion().setFromAxisAngle(new V(0, 0, 1), deg * Math.PI / 180); return [{ p: H.wipe.f.p.clone().sub(c).applyQuaternion(w).add(c), q: w.multiply(H.wipe.f.q) }, H.wipe.pose]; };
      return { t, k: [[0, ...S], ...go('fore>push', 0.04, q.gate), [q.gate, ...step(P, 0.012)], [q.press, ...P], [q.let, ...P], ...go('push>fore', q.let, q.turn).slice(0, -1), ...go('fore>wipe', q.turn - 0.05, q.wipe - 0.1), [q.wipe - 0.08, ...round(9)], [(q.wipe + q.done) / 2 - 0.1, ...round(-9)], [q.done - 0.1, ...round(8)], ...go('wipe>fore', q.done, q.home), [q.home, ...S], [q.dur, ...S]] }; }
  } return null;
}
const step = (a: [Fr, HandPose], d: number): [Fr, HandPose] => [{ p: a[0].p.clone().add(new V(-0.004, -d, 0.006)), q: a[0].q }, a[1]];
/** How far the gate stands open, 0..1. */
export function gate(g: LongGun): number {
  const a = g.action; if (a?.kind === 'calm') return sm((a.t - CALM.press + 0.14) / 0.14) * (1 - sm((a.t - CALM.let - 0.03) / 0.1)); if (a?.kind === 'magcheck') return sm((a.t - 0.66) / 0.14) * (a.backAt < Infinity ? 1 - sm((a.t - a.backAt - 0.02) / 0.1) : 1); if (a?.kind !== 'feed') return 0;
  const s = FEED.start + (a.backAt < Infinity ? a.done - 1 : a.done) * FEED.each, u = a.t - s; return sm((u - FEED.nose - 0.02) / 0.09) * (1 - sm((u - FEED.home - 0.02) / 0.08));
}
