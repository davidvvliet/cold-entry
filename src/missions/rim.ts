/** A hand wheel worked by one hand: he takes the rim at its left, pulls it a sixth to a quarter of a turn, lets go, and takes it again. */
import * as THREE from 'three';

export interface Pull { /** share of the whole way that is done */ done: number; /** where in this pull the hand is, 0 to 1 and back again */ hand: number; /** are the fingers closed */ shut: boolean }
/** q: 0 to 1 over the whole time of use, n pulls. */
export function pulls(q: number, n: number): Pull { const i = Math.min(n - 1, Math.floor(q * n)), u = q * n - i, ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, s = ease(u / 0.66); return { done: (i + s) / n, hand: u > 0.66 ? 1 - ease((u - 0.66) / 0.34) : s, shut: u < 0.68 }; }
/** A place on something that hangs at `o`, faces `yaw` (radians) and is given in its own frame, front +Z. */
export function on(o: THREE.Vector3, yaw: number, x: number, y: number, z: number, out: THREE.Vector3) { const c = Math.cos(yaw), s = Math.sin(yaw); return out.set(o.x + x * c + z * s, o.y + y, o.z - x * s + z * c); }
/** Left of the rim. dir: 1 opens (against the clock), -1 shuts; step: radians in one pull. */
export function rim(o: THREE.Vector3, yaw: number, r: number, dir: 1 | -1, step: number, hand: number, out: THREE.Vector3) { const a = Math.PI + dir * step * (hand - 0.5); return on(o, yaw, Math.cos(a) * r, Math.sin(a) * r, 0, out); }
