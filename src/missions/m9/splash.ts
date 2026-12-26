/** The boat goes in bow first: fingers of water thrown up and out from the bow, spray along the hull while it dives, and foam that stays on the swell. Everything a function of the time since it hit. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { G, psMaterial } from '../../core/psmaterial';
import { seaAt } from './sea';

type Drop = { o: THREE.Vector3; v: THREE.Vector3; t: number; w: number };
export function splash(g: Game, bow: THREE.Vector3) {
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, old = g.pipe.mode === 'classic', drops: Drop[] = [], foam: { a: number; r: number; w: number; s: number }[] = [];
  const at = (t: number, a: number, out: number, up: number, w: number, dx = 0) => { for (let k = 0; k < 4; k++) { /* a finger breaks up into drops: the first is the thickest, the others run a little ahead or behind it */ const q = 1 + (k ? (rnd() - 0.5) * 0.24 : 0), e = a + (k ? (rnd() - 0.5) * 0.16 : 0); drops.push({ o: new THREE.Vector3(bow.x + dx + Math.cos(e) * 0.9, 0.05, bow.z + Math.sin(e) * 1.1), v: new THREE.Vector3(Math.cos(e) * out * q + 1.4, up * (1 + (k ? (rnd() - 0.5) * 0.2 : 0)), Math.sin(e) * out * q), t: t + k * 0.02, w: w * (k ? 0.24 + rnd() * 0.24 : 0.7) }); } };
  // the crown: thick sheets low, thin fingers high
  for (let i = 0; i < 90; i++) { const a = i * 2.399 + rnd() * 0.4, hi = rnd(); at(rnd() * 0.16, a, 2.2 + rnd() * 4.2, 3.4 + hi * 5.6, 0.34 - hi * 0.2); }
  // both sides of the hull, going back along it as it dives, and the last heave when it comes up
  for (let i = 0; i < 70; i++) { const k = rnd(), a = (i % 2 ? 1 : -1) * (1.25 + rnd() * 0.7); at(0.12 + k * 0.6, a, 1.8 + rnd() * 2.6, 2 + rnd() * 3.6 * (1 - k * 0.5), 0.1 + rnd() * 0.16, -k * 4.5); }
  for (let i = 0; i < 40; i++) at(1.25 + rnd() * 0.35, i * 2.399, 1.4 + rnd() * 2.2, 1.2 + rnd() * 2.2, 0.1 + rnd() * 0.12, -1 + rnd() * 5);
  for (let i = 0; i < 46; i++) foam.push({ a: i * 2.399, r: 0.4 + rnd() * 1.3, w: 0.7 + rnd() * 0.9, s: rnd() });

  const N = drops.length, mesh = (n: number, opacity: number) => {
    const geo = new THREE.BufferGeometry(), uv: number[] = [], ix: number[] = []; for (let i = 0; i < n; i++) { uv.push(0, 0, 1, 0, 0, 1, 1, 1); const k = i * 4; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 12).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
    const mat = psMaterial({ tex: 'smoke_puff', light: 'dynamic', blend: true, double: true, opacity, glow: old ? 0.9 : 0.32 }); mat.depthWrite = false; const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 3; g.level.scene.add(m); return geo.attributes.position as THREE.BufferAttribute;
  }, water = mesh(N, 0.95), white = mesh(foam.length, 0.6);
  const p = new THREE.Vector3(), v = new THREE.Vector3(), side = new THREE.Vector3(), eye = new THREE.Vector3();
  return (t: number) => {
    eye.copy(g.cam.position);
    drops.forEach((d, i) => {
      const u = t - d.t; p.copy(d.o); v.copy(d.v); let w = 0, l = 0;
      if (u > 0) { p.addScaledVector(d.v, u); p.y -= 4.905 * u * u; v.y -= 9.81 * u; if (p.y > -0.4) { const up = Math.max(0, d.v.y / 9.81); w = d.w * Math.min(1, u * 9) * (u > up * 0.5 ? Math.max(0.2, 1 - (u - up * 0.5) * 1.1) : 1); l = w * 1.15 + v.length() * 0.05; } }
      v.normalize(); side.subVectors(eye, p).cross(v).normalize();
      for (let k = 0; k < 4; k++) { const a = k % 2 ? w : -w, b = k > 1 ? l : -l; water.setXYZ(i * 4 + k, p.x + side.x * a + v.x * b, p.y + side.y * a + v.y * b, p.z + side.z * a + v.z * b); }
    }); water.needsUpdate = true;
    foam.forEach((f, i) => {
      const u = Math.max(0, t - f.s * 0.5), r = f.r + 4.6 * (1 - Math.exp(-u * (0.7 + f.s * 0.5))), x = bow.x + 0.6 + Math.cos(f.a) * r * 1.2, z = bow.z + Math.sin(f.a) * r, w = f.w * Math.min(1, u * 5) * (1 + 0.5 * Math.min(2, u)), c = Math.cos(f.a * 3) * w, s = Math.sin(f.a * 3) * w;
      for (let k = 0; k < 4; k++) { const a = k % 2 ? 1 : -1, b = k > 1 ? 1 : -1, X = x + a * c - b * s, Z = z + a * s + b * c; white.setXYZ(i * 4 + k, X, seaAt(X, Z, G.uTime.value) + 0.07, Z); }
    }); white.needsUpdate = true;
  };
}
