import { loadImage } from './net';
import * as THREE from 'three';


const cache = new Map<string, THREE.Texture>();
const pending: Promise<unknown>[] = [];
export const url = (p: string) => (import.meta.env?.BASE_URL ?? '/') + p;
export const texSettings = { nearest: true };

/** Texture by library name. Returns at once; pixels arrive later (see `texturesReady`). */
export function texture(name: string): THREE.Texture {
  let t = cache.get(name);
  if (t) return t;
  t = new THREE.Texture();
  t.name = name;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 2;
  t.colorSpace = THREE.NoColorSpace;
  const tex = t;
  pending.push(loadImage(url(`tex/${name}.png`)).then((img) => {
    if (img) tex.image = img;
    else {
      console.warn('missing texture', name);
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const g = c.getContext('2d')!; g.fillStyle = '#7a7670'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#6a665f'; g.fillRect(0, 0, 16, 16); g.fillRect(16, 16, 16, 16);
      tex.image = c;
    }
    tex.needsUpdate = true;
  }));
  cache.set(name, t);
  return t;
}
export async function texturesReady() { while (pending.length) await Promise.all(pending.splice(0)); }
export { isAlphaName as isAlpha } from './alpha';
