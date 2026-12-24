/**
 * Model viewer for development.
 *   view.html?mod=/src/props/office.ts&fn=desk&args=[...]&yaw=30&pitch=15&dist=2&look=ps2&y=0.5
 * `fn` is an exported function that takes a MeshBuilder (or returns an Object3D). `window.ready` is set after drawing.
 */
import * as THREE from 'three';
import { Pipeline, type Look } from './core/pipeline';
import { MeshBuilder } from './core/mesh';
import { toDynamic } from './core/toMesh';
import { texturesReady } from './core/assets';
import { setProbe, G, type PsMaterial } from './core/psmaterial';

const q = new URLSearchParams(location.search), num = (k: string, d: number) => parseFloat(q.get(k) ?? String(d));
const pipe = new Pipeline(document.getElementById('c') as HTMLCanvasElement);
pipe.look = (q.get('look') ?? 'ps2') as Look; pipe.resize();
G.uFog.value.set(50, 100, 1); G.uFogColor.value.set(q.get('bg') ?? '#2c3036');
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(num('fov', 45), innerWidth / innerHeight, 0.01, 200);
const w = window as unknown as Record<string, unknown>;
(async () => {
  const mod = await import(/* @vite-ignore */ location.origin + '/cold-entry' + q.get('mod')) as Record<string, (...a: unknown[]) => unknown>;
  const b = new MeshBuilder();
  const r = mod[q.get('fn')!](b, ...JSON.parse(q.get('args') ?? '[]'));
  const obj = r instanceof THREE.Object3D ? r : toDynamic(b);
  scene.add(obj);
  if (q.get('col')) for (const c of b.colliders) { const m = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(c.half[0] * 2, c.half[1] * 2, c.half[2] * 2)), new THREE.LineBasicMaterial({ color: 0x44ff66 })); m.applyMatrix4(c.m); scene.add(m); }
  await texturesReady();
  const box = new THREE.Box3().setFromObject(obj), ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length();
  const draw = (yaw = num('yaw', 30), pitch = num('pitch', 15), dist = num('dist', size * 1.35)) => {
    const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
    cam.position.set(ctr.x + Math.sin(y) * Math.cos(p) * dist, ctr.y + Math.sin(p) * dist, ctr.z + Math.cos(y) * Math.cos(p) * dist);
    cam.lookAt(ctr); 
    const mats: PsMaterial[] = []; obj.traverse((o) => { const m = (o as THREE.Mesh).material as PsMaterial | undefined; if (m?.uniforms?.uAmb) mats.push(m); });
    const l = num('light', 1);
    setProbe(mats, { amb: new THREE.Color(0.55 * l, 0.57 * l, 0.62 * l), key: new THREE.Color(1.0 * l, 0.94 * l, 0.82 * l), dir: new THREE.Vector3(0.5, 0.75, 0.45).normalize(), flash: 0 });
    pipe.render(scene, cam);
  };
  draw(); let tris = 0; obj.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g?.index) tris += g.index.count / 3; });
  Object.assign(w, { draw, obj, scene, cam, pipe, tris, size: box.getSize(new THREE.Vector3()).toArray(), ready: true });
  if (q.get('spin')) { let a = 0; const loop = () => { a += 0.6; draw(a); requestAnimationFrame(loop); }; loop(); }
})().catch((e) => { console.error(e); w.error = String(e); w.ready = true; });
