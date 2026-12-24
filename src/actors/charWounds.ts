/** Where a bullet goes into a man and comes out again, told in his resting pose: there the clothes hold still, so a stain drawn at that place stays with the cloth however he falls. */
import * as THREE from 'three';
import type { Physics } from '../world/physics';
import type { CharacterModel } from './characterModel';

/** as many as the shader looks at */
export const WOUNDS = 8;
export interface Place { /** in the world now */ p: THREE.Vector3; /** on the resting body */ rest: THREE.Vector3; /** which way the cloth faces there, packed: see `code` below */ code: number; bone: number }
export interface Wound extends Place { r0: number; r1: number; t: number }
const v = Array.from({ length: 9 }, () => new THREE.Vector3()), [o, d, a, b, c, e1, e2, n, q] = v, inv = new THREE.Quaternion(), m = new THREE.Matrix4(); let P = new Float32Array(9000);

/** The skinned shape as it stands is worked out once and the line of the shot followed through it. About 4000 corners: a fraction of a millisecond, once for each hit. */
export function pierce(man: CharacterModel, point: THREE.Vector3, dir: THREE.Vector3): { in: Place; out: Place | null } {
  const g = man.group; inv.copy(g.quaternion).invert(); d.copy(dir).applyQuaternion(inv); o.copy(point).sub(g.position).applyQuaternion(inv).addScaledVector(d, -0.12);
  type Hit = { t: number; geo: THREE.BufferGeometry; i: number[]; u: number; w: number }; let first: Hit | null = null, last: Hit | null = null, near = 1e9, close: { geo: THREE.BufferGeometry; i: number } | null = null;
  for (const k of g.children) {
    const s = k as THREE.SkinnedMesh; if (!s.isSkinnedMesh) continue; const geo = s.geometry, pos = geo.attributes.position.array, si = geo.attributes.skinIndex.array, sw = geo.attributes.skinWeight, W = sw.array, unit = sw.normalized ? 1 / 255 : 1, E = s.skeleton.boneMatrices as Float32Array, N = geo.attributes.position.count, ix = geo.index!.array; if (P.length < N * 3) P = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let j = 0; j < 4; j++) { const f = W[i * 4 + j] * unit; if (!f) continue; const h = si[i * 4 + j] * 16; X += f * (E[h] * x + E[h + 4] * y + E[h + 8] * z + E[h + 12]); Y += f * (E[h + 1] * x + E[h + 5] * y + E[h + 9] * z + E[h + 13]); Z += f * (E[h + 2] * x + E[h + 6] * y + E[h + 10] * z + E[h + 14]); } P[i * 3] = X; P[i * 3 + 1] = Y; P[i * 3 + 2] = Z; const rx = X - o.x, ry = Y - o.y, rz = Z - o.z, along = rx * d.x + ry * d.y + rz * d.z, off = rx * rx + ry * ry + rz * rz - along * along + Math.max(0, -along) * 9 + Math.max(0, along) * 0.004; if (off < near) { near = off; close = { geo, i }; } }
    for (let i = 0; i < ix.length; i += 3) { a.fromArray(P, ix[i] * 3); b.fromArray(P, ix[i + 1] * 3); c.fromArray(P, ix[i + 2] * 3); e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(d, e2); const D = e1.dot(n); if (Math.abs(D) < 1e-12) continue; q.subVectors(o, a); const u = q.dot(n) / D; if (u < 0 || u > 1) continue; q.cross(e1); const w = d.dot(q) / D; if (w < 0 || u + w > 1) continue; const t = e2.dot(q) / D; if (t < 0 || t > 0.8) continue; const h: Hit = { t, geo, i: [ix[i], ix[i + 1], ix[i + 2]], u, w }; if (!first || t < first.t) first = h; if (!last || t > last.t) last = h; }
  }
  const place = (geo: THREE.BufferGeometry, i: number[], u: number, w: number, p: THREE.Vector3): Place => {
    const A = geo.attributes, f = [1 - u - w, u, w], rest = new THREE.Vector3(), out = new THREE.Vector3(); i.forEach((x, k) => { rest.addScaledVector(a.fromBufferAttribute(A.position, x), f[k]); out.addScaledVector(a.fromBufferAttribute(A.normal, x), f[k]); }); let bone = 0, most = 0; for (let j = 0; j < 4; j++) { const x = A.skinWeight.getComponent(i[0], j); if (x > most) { most = x; bone = A.skinIndex.getComponent(i[0], j); } }
    out.normalize(); return { p, rest, bone, code: facing(out) };
  };
  if (first && last) { const f = first as Hit, l = last as Hit, at = (t: number) => new THREE.Vector3().copy(o).addScaledVector(d, t).applyQuaternion(g.quaternion).add(g.position); return { in: place(f.geo, f.i, f.u, f.w, at(f.t)), out: l.t - f.t > 0.03 ? place(l.geo, l.i, l.u, l.w, at(l.t)) : null }; }
  // the capsules he is hit by are a little wider than he is: a graze then, at the nearest cloth
  const z = close as { geo: THREE.BufferGeometry; i: number } | null; if (z) return { in: place(z.geo, [z.i], 0, 0, point.clone()), out: null }; return { in: { p: point.clone(), rest: new THREE.Vector3(0, 1.2, -0.1), bone: 2, code: facing(out0) }, out: null };
}
const out0 = new THREE.Vector3(0, 0, -1);
/** a direction in 256 steps, as whole numbers, so that the wound's size (always below 1) fits behind the point: 32 ways round, 8 heights. The shaders undo it. */
function facing(u: THREE.Vector3) { const y = Math.round((Math.atan2(u.x, u.z) / (Math.PI * 2) + 1) * 32) % 32, p = Math.max(0, Math.min(7, Math.round((Math.asin(Math.max(-1, Math.min(1, u.y))) / Math.PI + 0.5) * 7))); return y + p * 32; }
/** Where that place on his clothes is in the world now. */
export function woundAt(man: CharacterModel, w: Wound, out: THREE.Vector3) { for (const k of man.group.children) { const s = k as THREE.SkinnedMesh; if (s.isSkinnedMesh) { m.fromArray(s.skeleton.boneMatrices as Float32Array, w.bone * 16); return out.copy(w.rest).applyMatrix4(m).applyQuaternion(man.group.quaternion).add(man.group.position); } } return out.copy(man.group.position); }
/** What lies under a point: height, stuff, and the moving thing it belongs to, if any. */
const down = new THREE.Vector3(0, -1, 0);
export function floorUnder(ph: Physics, p: THREE.Vector3, max: number) { const h = ph.ray('bullet', q.set(p.x, p.y + 0.25, p.z), down, max + 0.25); return h && h.normal.y > 0.8 ? { y: h.point.y, surface: h.surface, box: h.box } : null; }

/** `wounded` of the classic shader (core/psmaterial.ts) once more for the realistic one: x how soaked, y the hole. Eight wounds in two matrices. */
export const woundWgsl = /* wgsl */`fn wounded(p: vec3f, a: mat4x4f, b: mat4x4f) -> vec2f {
  var s = vec2f(0.); if (a[0].w <= 0.) { return s; } let g = (vnoise(p * 46.) - .5) * .9 + (vnoise(p * 150.) - .5) * .45 + (vnoise(p * vec3f(420., 520., 420.)) - .5) * .2;
  for (var i = 0; i < 8; i++) { var w = b[i & 3]; if (i < 4) { w = a[i]; } if (w.w <= 0.) { break; } let k = floor(w.w); let r = w.w - k; let t = (k % 32.) * .19635; let u = (floor(k / 32.) / 7. - .5) * 3.14159; var d = p - w.xyz; if (dot(d, d) > .09) { continue; }
    let n = vec3f(sin(t) * cos(u), sin(u), cos(t) * cos(u)); d -= n * dot(d, n) * .6; if (d.y < 0.) { d.y *= .62; } else { d.y *= 1.12; } let l = length(d); s = max(s, vec2f(1. - smoothstep(r * .80, r * 1.08, l + g * r * .55), 1. - smoothstep(.0055, .0085, l + g * .003))); }
  return s;
}`;
