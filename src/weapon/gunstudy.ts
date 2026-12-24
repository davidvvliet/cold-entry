/** For view.html during development: view.html?mod=/src/weapon/gunstudy.ts&fn=one&args=["mp5","out"] */
import * as THREE from 'three';
import type { MeshBuilder } from '../core/mesh';
import { assembled } from './pistolModel';
import { GUN, gunMesh, gunProp, type GunName, type PropOptions, type Stock } from './guns';
export const one = (_: MeshBuilder, name: GunName, stock?: Stock) => gunMesh(name, { stock });
/** All six, side by side down the page, muzzles the same way. */
export function row(_: MeshBuilder, stock?: Stock) { const g = new THREE.Group(); (Object.keys(GUN) as GunName[]).forEach((n, i) => { const m = gunMesh(n, { stock }); m.position.set(0, -i * 0.27, 0); g.add(m); }); return g; }
export const prop = (b: MeshBuilder, name: GunName, o?: PropOptions) => { gunProp(name, b, o); };
export const pistol = (_: MeshBuilder, slide = 0, hammer = 1) => assembled(null, { slide, hammer });
