/**
 * Look at a level without playing it.
 *   lv.html?m=m1_office&cam=x,y,z,yaw,pitch           eye view, degrees, yaw 0 = north (-Z), 90 = west
 *   lv.html?m=m1_office&plan=1.2&span=60&c=30,20       plan view of everything below height 1.2, 60 m wide, centred
 *   &light=flat ignores baked light   &nav=1 shows walkable cells   &marks=1 shows markers and guard routes
 * window.go([x,y,z,yaw,pitch]) moves the camera. window.level is the Level.
 */
import * as THREE from 'three';
import { Pipeline, defaultGrade } from './core/pipeline';
import { LevelBuilder } from './world/builder';
import { Level } from './world/level';
import { G } from './core/psmaterial';
import { texturesReady } from './core/assets';
import type { Mission } from './game';
const q = new URLSearchParams(location.search), pipe = new Pipeline(document.getElementById('c') as HTMLCanvasElement); pipe.look = (q.get('look') ?? 'ps2') as 'ps2'; pipe.resize();
const all = import.meta.glob('./missions/*.ts');
(async () => {
  const m = await all[`./missions/${q.get('m')}.ts`]() as Mission, b = new LevelBuilder(), t0 = performance.now(); m.build(b); b.finish(); const t1 = performance.now(), L = new Level(q.get('m')!, b, (x) => m.build(x)); await L.load(() => {}); await texturesReady(); const i = m.info; if (i.sky) L.setSky(i.sky); L.relight();
  G.uFogColor.value.set(i.fog.color); G.uFog.value.set(i.fog.near, i.fog.far, i.fog.max ?? 1); pipe.grade = { ...defaultGrade(), ...i.grade };
  const cam = new THREE.PerspectiveCamera(+(q.get('fov') ?? 72), innerWidth / innerHeight, 0.05, 300); let active: THREE.Camera = cam;
  if (q.get('light') === 'flat') { (L as unknown as { lin: Float32Array }).lin.fill(0.5); (L as unknown as { compose(): void }).compose(); L.relight(); }
  const add = (geo: THREE.BufferGeometry, col: number, p: THREE.Vector3) => { const x = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, depthTest: false })); x.renderOrder = 9; x.position.copy(p); L.scene.add(x); };
  if (q.get('nav')) { const s = Object.values(b.marks).map((k) => new THREE.Vector3(...k.pos)); L.nav.build(s); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.nav.x.flatMap((x, k) => [x, L.nav.y[k] + 0.06, L.nav.z[k]]), 3)); L.scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x33ff88, size: 0.08 }))); }
  if (q.get('marks')) for (const [k, v] of Object.entries(b.marks)) { add(new THREE.SphereGeometry(0.14, 6, 4), k === i.start ? 0xffff00 : 0xff3322, new THREE.Vector3(v.pos[0], v.pos[1] + 0.2, v.pos[2])); add(new THREE.BoxGeometry(0.06, 0.06, 0.6), 0xff8866, new THREE.Vector3(v.pos[0] - Math.sin(v.yaw) * 0.3, v.pos[1] + 0.2, v.pos[2] - Math.cos(v.yaw) * 0.3)); }
  const go = (c: number[]) => { active = cam; cam.position.set(c[0], c[1], c[2]); cam.rotation.set((c[4] ?? 0) * Math.PI / 180, (c[3] ?? 0) * Math.PI / 180, 0, 'YXZ'); cam.updateMatrixWorld(); draw(); };
  const plan = (y: number, span: number, cx: number, cz: number) => { const o = new THREE.OrthographicCamera(-span / 2, span / 2, span / 2 * innerHeight / innerWidth, -span / 2 * innerHeight / innerWidth, 0.01, 60); o.position.set(cx, y, cz); o.rotation.set(-Math.PI / 2, 0, 0); o.updateMatrixWorld(); active = o; G.uFog.value.set(900, 999, 0); draw(); };
  const draw = () => pipe.render(L.scene, active);
  if (q.get('plan')) { const c = (q.get('c') ?? '0,0').split(',').map(Number); pipe.look = 'crisp'; pipe.resize(); plan(+q.get('plan')!, +(q.get('span') ?? 40), c[0], c[1]); } else { const s = b.marks[i.start]; go(q.get('cam') ? q.get('cam')!.split(',').map(Number) : [s.pos[0], s.pos[1] + 1.65, s.pos[2], s.yaw * 57.3, 0]); }
  let tris = 0; L.scene.traverse((o) => { const g = (o as THREE.Mesh).geometry; if ((o as THREE.Mesh).isMesh && g?.index) tris += g.index.count / 3; });
  Object.assign(window, { go, plan, level: L, draw, tris, build: t1 - t0, load: performance.now() - t1, calls: pipe.renderer.info.render.calls, baked: L.baked, ready: true });
})().catch((e) => { console.error(e); Object.assign(window, { ready: true, error: String(e.stack ?? e) }); });
