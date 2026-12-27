import * as THREE from 'three';
import type { MeshBuilder, V3 } from '../core/mesh';
import { materialFromKey, type PsMaterial } from '../core/psmaterial';
import baked from './guns.baked.json';
import ferrant from './ferrant.baked.json';

/**
 * The guns other people carry, true to size: Heckler & Koch MP5A3, AKMS, AKS-74U, Skorpion vz. 61, Uzi, Walther P1.
 * And the player's own shotgun, the Ferrant 12, which nobody ever made (shotgunGeo.ts, bakeShotgun.ts): its sheet and data stand apart.
 * Shapes and paint are made offline from gunsGeo.ts by bakeGuns.ts; here they are only unpacked.
 * Same frame as the stand-ins in actors/charGear.ts: metres, x right, y up, muzzle towards -z, origin where the web of the right hand sits.
 */
export type GunName = 'mp5' | 'akms' | 'aks74u' | 'skorpion' | 'uzi' | 'p1' | 'ferrant';
export type Stock = 'out' | 'in';
export interface GunSpec {
  /** the bore at the muzzle: flash and tracer start here, along -z */ muzzle: V3;
  /** eye line: height of the sights above the origin, and the rear sight's place */ sight: V3;
  /** middle of the pistol grip, and its rake: radians the grip's foot leans back from straight down */ grip: V3; rake: number;
  /** where the left palm goes: under the handguard, round the magazine well, or over the right hand on a pistol */ fore: V3;
  /** middle of the butt with the stock out; null when there is none */ shoulder: V3 | null;
  /** centre of the ejection port, right side unless x is 0 or negative */ port: V3;
  /** mouth and foot of the magazine */ mag: [V3, V3];
  hands: 1 | 2; auto: boolean; /** cyclic rate, rounds a minute (the P1: as fast as a guard pulls the trigger) */ rpm: number; /** usual rounds in a burst */ burst: [number, number]; rounds: number;
  /** how he normally carries it */ stock: Stock; /** muzzle to butt, stock out and in, metres */ length: [number, number]; /** kg, loaded */ mass: number; /** calibre, for sound and wounds */ cal: '9x19' | '7.62x39' | '5.45x39' | '7.65x17' | '12-70';
}
/** Tracing millimetres to the hand's frame; the same numbers bakeGuns.ts uses. */
const HAND: Record<GunName, [number, number, number]> = { mp5: [0.97, 84, -92], akms: [1.01, 32, -62], aks74u: [1, 34, -62], skorpion: [1, 24, -66], uzi: [1, 146, -54], p1: [1, 32, -46], ferrant: [1, -36, -24] };
/** A place given in the tracing's millimetres (right, up, forward), in the gun's frame. */
export const traced = (n: GunName) => at(...HAND[n]);
const at = (s: number, hf: number, hy: number) => (x: number, y: number, f: number): V3 => [x * s / 1000, (y - hy) * s / 1000, -(f - hf) * s / 1000];
const M = at(0.97, 84, -92), K = at(1.01, 32, -62), S = at(1, 34, -62), C = at(1, 24, -66), U = at(1, 146, -54), W = at(1, 32, -46), F = at(1, -36, -24), D = Math.PI / 180;
export const GUN: Record<GunName, GunSpec> = {
  mp5: { muzzle: M(0, -9.5, 465), sight: M(0, 47, 72), grip: M(0, -112, 72), rake: 27 * D, fore: M(0, -25, 335), shoulder: M(0, -38, -215), port: M(16, 14, 188), mag: [M(0, -58, 216), M(0, -207, 268)], hands: 2, auto: true, rpm: 800, burst: [3, 5], rounds: 30, stock: 'out', length: [0.66, 0.49], mass: 3.1, cal: '9x19' },
  akms: { muzzle: K(0, -4, 625), sight: K(0, 47, 222), grip: K(0, -92, 24), rake: 15 * D, fore: K(0, -24, 330), shoulder: K(0, -52, -256), port: K(16, 15, 185), mag: [K(0, -30, 174), K(0, -166, 276)], hands: 2, auto: true, rpm: 600, burst: [2, 4], rounds: 30, stock: 'out', length: [0.9, 0.655], mass: 3.9, cal: '7.62x39' },
  aks74u: { muzzle: S(0, 0, 505), sight: S(0, 59, 248), grip: S(0, -94, 28), rake: 15 * D, fore: S(0, -25, 335), shoulder: S(0, -58, -222), port: S(16, 16, 200), mag: [S(0, -31, 178), S(0, -187, 238)], hands: 2, auto: true, rpm: 700, burst: [3, 5], rounds: 30, stock: 'out', length: [0.735, 0.49], mass: 3, cal: '5.45x39' },
  skorpion: { muzzle: C(0, -7.5, 257), sight: C(0, 21, 45), grip: C(0, -92, 18), rake: 4 * D, fore: C(0, -70, 128), shoulder: C(0, -8, -252), port: C(0, 15, 134), mag: [C(0, -36, 122), C(0, -128, 152)], hands: 2, auto: true, rpm: 850, burst: [4, 7], rounds: 20, stock: 'in', length: [0.517, 0.27], mass: 1.55, cal: '7.65x17' },
  uzi: { muzzle: U(0, -0.5, 470), sight: U(0, 50, 22), grip: U(0, -84, 146), rake: 0, fore: U(0, -30, 300), shoulder: U(0, -46, -170), port: U(21, 18, 157), mag: [U(0, -130, 155), U(0, -183, 155)], hands: 2, auto: true, rpm: 600, burst: [3, 5], rounds: 25, stock: 'in', length: [0.645, 0.47], mass: 4, cal: '9x19' },
  p1: { muzzle: W(0, -0.5, 206), sight: W(0, 13.5, 17), grip: W(0, -76, 28), rake: 13 * D, fore: W(-15, -62, 44), shoulder: null, port: W(0, 9, 100), mag: [W(0, -118, 25), W(0, -121, 25)], hands: 1, auto: false, rpm: 190, burst: [2, 3], rounds: 8, stock: 'in', length: [0.216, 0.216], mass: 0.96, cal: '9x19' },
  /* `mag`: where a cartridge stands that has just gone home in the tube, rim and nose */
  ferrant: { muzzle: F(0, 0, 976), sight: F(0, 21, 40), grip: F(0, -74, -29), rake: 20 * D, fore: F(0, -44, 300), shoulder: F(0, -82, -295), port: F(14, 0, 152), mag: [F(0, -27, 175), F(0, -27, 233)], hands: 2, auto: false, rpm: 165, burst: [1, 1], rounds: 5, stock: 'out', length: [1.271, 1.271], mass: 4.6, cal: '12-70' },
};

/** Material key of the one sheet they share, for MeshBuilder and materialFromKey. */
export const GUN_SHEET = '../models/guns', GUN_MAT = GUN_SHEET + '#spec0.45', FERRANT_MAT = '../models/ferrant#spec0.6';
/** The sheet a gun is painted on. */
export const gunKey = (n: GunName) => (n === 'ferrant' ? FERRANT_MAT : GUN_MAT);
type Raw = { pos: Float32Array; nor: Float32Array; uv: Float32Array; n: number };
const raws = new Map<string, Raw>(), data: Record<string, string> = { ...(baked as Record<string, string>), ...(ferrant as Record<string, string>) };
function raw(key: string): Raw {
  let r = raws.get(key); if (r) return r;
  const s = atob(data[key]), d = new DataView(new ArrayBuffer(s.length)); for (let i = 0; i < s.length; i++) d.setUint8(i, s.charCodeAt(i));
  const n = s.length / 13, unit = key.startsWith('ferrant/') && !/\/(shell|hull)$/.test(key) ? 3e4 : 4e4 /* longer than a metre */, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0, o = 0; i < n; i++) { for (let k = 0; k < 3; k++, o += 2) pos[i * 3 + k] = d.getInt16(o, true) / unit; for (let k = 0; k < 3; k++) nor[i * 3 + k] = d.getInt8(o++) / 127; for (let k = 0; k < 2; k++, o += 2) uv[i * 2 + k] = d.getUint16(o, true) / 65535; }
  raws.set(key, (r = { pos, nor, uv, n })); return r;
}
/** Where each stock goes when it is put away. */
const FOLD: Partial<Record<GunName, THREE.Matrix4>> = (() => {
  const about = (p: V3, axis: THREE.Vector3, a: number, move: V3 = [0, 0, 0]) => new THREE.Matrix4().makeTranslation(p[0] + move[0], p[1] + move[1], p[2] + move[2]).multiply(new THREE.Matrix4().makeRotationAxis(axis, a)).multiply(new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  return {
    mp5: new THREE.Matrix4().makeTranslation(0, 0, -0.17), // slides home
    aks74u: about(S(-13, -14, -19), Y, -Math.PI + 0.045, [-0.004, 0, 0]), // round to the left side
    skorpion: about(C(0, -4, -7), X, -Math.PI + 0.2), // traced folded over the top, so this one opens it
  };
})();
/** Unpacked triangles of a gun with its stock out or in. `mag: false` leaves the magazine out. */
function pieces(name: GunName, stock: Stock, mag: boolean) {
  const l: { r: Raw; m?: THREE.Matrix4 }[] = [{ r: raw(name + '/body') }]; for (const k of ['moving', 'lever', 'trigger']) if (data[`${name}/${k}`]) l.push({ r: raw(`${name}/${k}`) });
  if (mag && data[name + '/mag']) l.push({ r: raw(name + '/mag') });
  if (data[name + '/stockIn']) l.push({ r: raw(name + (stock === 'out' ? '/stock' : '/stockIn')) });
  else if (data[name + '/stock']) l.push({ r: raw(name + '/stock'), m: (stock === 'in') !== (name === 'skorpion') ? FOLD[name] : undefined });
  return l;
}
const geos = new Map<string, THREE.BufferGeometry>(), v = new THREE.Vector3();
/** One shared geometry per gun and stock position: position, normal, uv, tint, ready for a psMaterial with the GUN_SHEET texture. */
export function gunGeometry(name: GunName, o: { stock?: Stock; mag?: boolean } = {}): THREE.BufferGeometry {
  const stock = o.stock ?? GUN[name].stock, mag = o.mag ?? true, key = `${name}|${stock}|${mag}`; let g = geos.get(key); if (g) return g;
  const l = pieces(name, stock, mag), n = l.reduce((a, q) => a + q.r.n, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let i = 0;
  for (const { r, m } of l) { for (let k = 0; k < r.n; k++) { v.fromArray(r.pos, k * 3); if (m) v.applyMatrix4(m); v.toArray(pos, (i + k) * 3); v.fromArray(r.nor, k * 3); if (m) v.transformDirection(m); v.toArray(nor, (i + k) * 3); } uv.set(r.uv, i * 2); i += r.n; }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
  g.setIndex([...Array(n).keys()]); g.computeBoundingSphere(); geos.set(key, g); return g;
}
/** One baked piece as it was packed, for whoever has to take a gun apart (longModel.ts). */
export const gunPiece = (name: GunName, part: 'body' | 'mag' | 'stock' | 'stockIn' | 'moving' | 'lever' | 'trigger' | 'shell' | 'hull') => (data[name + '/' + part] ? raw(name + '/' + part) : null);
/** The stock alone, put where it belongs. */
export const stockPiece = (name: GunName, stock: Stock) => pieces(name, stock, false)[1] ?? null;
/** A gun as a mesh of its own. Pass a material to share one per person; otherwise all such guns share one (`userData.mats`). */
const shared: Record<string, PsMaterial> = {};
export function gunMesh(name: GunName, o: { stock?: Stock; mag?: boolean; material?: THREE.Material } = {}): THREE.Mesh {
  const m = new THREE.Mesh(gunGeometry(name, o), o.material ?? (shared[gunKey(name)] ??= materialFromKey(gunKey(name), 'dynamic'))); if (!o.material) m.userData.mats = [m.material]; m.name = 'gun:' + name; return m;
}

const cart: Record<string, THREE.BufferGeometry> = {};
/** One cartridge of the shotgun for the floor, whole or fired, its middle at the origin and its length along y like the other cases. */
export function cartridge(live: boolean): THREE.Mesh {
  const n = live ? 'shell' : 'hull'; let g = cart[n]; if (!g) { const r = gunPiece('ferrant', n)!; g = cart[n] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(r.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(r.nor), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(r.uv), 2)); g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); g.rotateX(Math.PI / 2); g.computeBoundingSphere(); }
  const m = new THREE.Mesh(g, materialFromKey(FERRANT_MAT, 'dynamic')); m.name = n; return m;
}

/** Half thickness when lying flat, and height of the lowest point when standing on its magazine or grip. */
export interface PropOptions { stock?: Stock; mag?: boolean; tint?: number;
  /** 'flat': on its left side, on a surface at y = 0, muzzle towards -z (right side up shows the ejection port); 'rack': butt down on y = 0, muzzle up, sights towards +z; 'hand': the raw frame */ lie?: 'flat' | 'flatLeft' | 'rack' | 'hand' }
/** Put a gun into level geometry. Place it with `b.push(pos, rot)` or `b.at`. Draws only; it has no collider. */
export function gunProp(name: GunName, b: MeshBuilder, o: PropOptions = {}): MeshBuilder {
  const l = pieces(name, o.stock ?? (o.lie === 'rack' ? 'out' : GUN[name].stock), o.mag ?? true), lie = o.lie ?? 'flat', R = new THREE.Matrix4(), p = b.part(gunKey(name));
  if (lie === 'flat') R.makeRotationZ(Math.PI / 2); else if (lie === 'flatLeft') R.makeRotationZ(-Math.PI / 2); else if (lie === 'rack') R.makeRotationX(Math.PI / 2);
  const box = new THREE.Box3(); for (const { r, m } of l) for (let k = 0; k < r.n; k++) { v.fromArray(r.pos, k * 3); if (m) v.applyMatrix4(m); box.expandByPoint(v.applyMatrix4(R)); }
  const off = lie === 'hand' ? new THREE.Vector3() : new THREE.Vector3(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  for (const { r, m } of l) for (let k = 0; k < r.n; k++) {
    v.fromArray(r.pos, k * 3); if (m) v.applyMatrix4(m); v.applyMatrix4(R).add(off); const a: V3 = [v.x, v.y, v.z]; v.fromArray(r.nor, k * 3); if (m) v.transformDirection(m); v.transformDirection(R);
    p.idx.push(b.vert(p, a, [v.x, v.y, v.z], [r.uv[k * 2], r.uv[k * 2 + 1]], o.tint ?? 1));
  }
  return b;
}
