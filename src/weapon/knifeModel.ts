import * as THREE from 'three';
import { materialFromKey, type PsMaterial } from '../core/psmaterial';
import { unpacked } from './pistolModel';
import baked from './knife.baked.json';

/** The Fairbairn-Sykes as a mesh (made by bakeKnife.ts), and the hand that holds it. Frame: origin at the front of the guard, blade along -z, edges up and down, x out of the flat. */
const FLAG: Record<string, string> = { blade: '#spec0.75', edge: '#spec1', guard: '#spec0.5', handle: '#spec0.4', nut: '#spec0.6' }, mats = new Map<string, PsMaterial>();
const material = (kind: string) => { const k = '../models/knife' + FLAG[kind]; let m = mats.get(k); if (!m) mats.set(k, (m = materialFromKey(k, 'dynamic'))); return m; };
const geo = new Map<string, THREE.BufferGeometry>();
export function knifeMesh(): THREE.Group {
  const g = new THREE.Group(); for (const [kind, b] of Object.entries(baked as Record<string, string>)) { let q = geo.get(kind); if (!q) geo.set(kind, (q = unpacked(b))); const m = new THREE.Mesh(q, material(kind)); m.frustumCulled = false; g.add(m); }
  g.name = g.userData.part = 'knife'; return g;
}
export const knifeMaterials = () => mats.values();
