import * as THREE from 'three';
import type { MeshBuilder, Part } from './mesh';
import { materialFromKey, type PsMaterial } from './psmaterial';

export function partGeometry(p: Part): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.nor), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.uv), 2));
  g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(p.tint), 1));
  g.setIndex(p.idx);
  return g;
}

/**
 * Dynamic (probe-lit) object from a builder. `group.userData.mats` holds the materials for `setProbe`.
 * Pass the function that drew it as `make` and the realistic view can draw it again with finer geometry.
 */
export function toDynamic(b: MeshBuilder, make?: (b: MeshBuilder) => void): THREE.Group {
  const group = new THREE.Group(), mats: PsMaterial[] = [];
  for (const [key, part] of b.parts) {
    if (!part.idx.length) continue;
    const m = materialFromKey(key, 'dynamic'); m.userData.ps.key = key;
    mats.push(m);
    group.add(new THREE.Mesh(partGeometry(part), m));
  }
  group.userData.mats = mats; if (make) group.userData.make = make;
  return group;
}
