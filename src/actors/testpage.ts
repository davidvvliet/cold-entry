/**
 * People viewer for development.
 *   char-test.html?outfit=soldier&pose=stand&speed=1.3&alert=0&yaw=30&pitch=8&dist=3&h=0.95&weapon=smg&torch=1
 *   char-test.html?lineup=1            all outfits; outfits=soldier:0,soldier:1 for one outfit's faces
 * On window: step(dt, n), state (edit it), man, cam(yaw, pitch, dist, h), draw(),
 *   strip({ n, every, cols, before, events: { frame: 'man.die("head", 0)' } }) film strip on one screen, perf(count).
 */
import * as THREE from 'three';
import { Pipeline, type Look } from '../core/pipeline';
import { texturesReady } from '../core/assets';
import { setProbe, G } from '../core/psmaterial';
import { CharacterModel, OUTFITS, charactersReady, type CharacterLook, type CharacterState, type Outfit, type Pose } from './characterModel';

const q = new URLSearchParams(location.search), num = (k: string, d: number) => parseFloat(q.get(k) ?? String(d));
const canvas = document.getElementById('c') as HTMLCanvasElement, sheet = document.getElementById('s') as HTMLCanvasElement;
const pipe = new Pipeline(canvas); pipe.look = (q.get('look') ?? 'ps2') as Look; pipe.resize();
G.uFog.value.set(60, 120, 1); G.uFogColor.value.set(q.get('bg') ?? '#4a4f55');
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(num('fov', 40), innerWidth / innerHeight, 0.02, 200);
{ // floor with half-metre squares, to catch skating feet
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; g.fillStyle = '#6e6a62'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5f5b54'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); t.magFilter = THREE.NearestFilter; const f = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t })); (f.material as THREE.MeshBasicMaterial).map!.updateMatrix(); scene.add(f);
}
const L = num('light', 1), probe = { amb: new THREE.Color(0.42 * L, 0.45 * L, 0.52 * L), key: new THREE.Color(0.95 * L, 0.88 * L, 0.76 * L), dir: new THREE.Vector3(num('kx', 0.5), 0.75, num('kz', -0.5)).normalize(), flash: 0 };
const look = (o: Outfit, i = 0): CharacterLook => ({ outfit: o, face: q.has('face') ? num('face', 0) : i, hair: q.has('hair') ? num('hair', 0) : i, build: num('build', 1), hat: q.get('hat') !== '0', weapon: (q.get('weapon') ?? 'smg') as 'smg', torch: q.get('torch') === '1', seed: num('seed', 5) + i });
const lineup = q.get('lineup') === '1', list = (q.get('outfits')?.split(',') ?? OUTFITS) as Outfit[];
const people = lineup ? list.map((o, i) => { const m = new CharacterModel({ ...look(o.split(':')[0] as Outfit, i), ...(o.includes(':') ? { face: +o.split(':')[1] } : {}), weapon: 'none', torch: false }); m.group.position.x = -(i - (list.length - 1) / 2) * num('gap', 0.85); return m; }) : [new CharacterModel(look((q.get('outfit') ?? 'soldier') as Outfit))];
const man = people[0]; people.forEach((p) => scene.add(p.group));
const state: CharacterState = { speed: num('speed', 0), strafe: num('strafe', 0), pose: (q.get('pose') ?? 'stand') as Pose, lookYaw: num('ly', 0), lookPitch: num('lp', 0), alert: num('alert', 0), aimPitch: num('ap', 0), searching: q.get('search') === '1', torchOn: q.get('torch') === '1' };
let turn = num('turn', 0), v = { yaw: num('yaw', 30), pitch: num('pitch', 6), dist: num('dist', lineup ? 17 : 3.2), h: num('h', 0.95) }; const heading = 0, pos = new THREE.Vector3(), drag: { a: THREE.Vector3 | null } = { a: null };
function step(dt = 1 / 60, n = 1) {
  for (let i = 0; i < n; i++) for (const p of people) {
    if (!p.dead) { p.group.rotation.y += turn * dt; const y = p.group.rotation.y, st = state.strafe ?? 0; p.group.position.x += (-Math.sin(y) * state.speed + Math.cos(y) * st) * dt; p.group.position.z += (-Math.cos(y) * state.speed - Math.sin(y) * st) * dt; state.turnRate = turn; }
    p.update(dt, state);
  }
}
/** Camera: yaw 0 looks at his face. */
function cam(yaw = v.yaw, pitch = v.pitch, dist = v.dist, h = v.h) { v = { yaw, pitch, dist, h }; }
function draw() {
  const y = v.yaw * Math.PI / 180, p = v.pitch * Math.PI / 180; if (lineup) pos.set(0, v.h, 0); else if (man.dead) { man.chestPos(pos); pos.y = v.h * 0.4; } else pos.set(man.group.position.x, v.h, man.group.position.z);
  camera.position.set(pos.x + Math.sin(y) * Math.cos(p) * v.dist, pos.y + Math.sin(p) * v.dist, pos.z - Math.cos(y) * Math.cos(p) * v.dist); camera.lookAt(pos);
  for (const m of people) setProbe(m.mats, probe); pipe.render(scene, camera);
}
interface Strip { n?: number; every?: number; cols?: number; before?: number; views?: number[]; events?: Record<number, string> }
function strip(o: Strip = {}) {
  const n = o.n ?? 8, cols = o.cols ?? n, rows = Math.ceil(n / cols), W = innerWidth, H = innerHeight, w = Math.floor(W / cols), h = Math.floor(H / rows); sheet.width = W; sheet.height = H; sheet.style.display = 'block'; const g = sheet.getContext('2d')!; g.imageSmoothingEnabled = false;
  camera.aspect = w / h; camera.updateProjectionMatrix(); pipe.resize(w, h); if (o.before) step(1 / 60, Math.round(o.before * 60));
  for (let i = 0; i < n; i++) { const e = o.events?.[i]; if (e) (new Function('man', 'state', 'cam', 'drag', 'THREE', e))(man, state, cam, drag, THREE); if (o.views) v.yaw = o.views[i % o.views.length]; draw(); g.drawImage(canvas, (i % cols) * w, Math.floor(i / cols) * h, w, h); step(1 / 60, Math.round((o.every ?? 0.1) * 60)); }
}
/** CPU cost of `count` people, ms per frame. */
function perf(count = 14, kind = 'walk') {
  const m = Array.from({ length: count }, (_, i) => new CharacterModel({ ...look(OUTFITS[i % OUTFITS.length], i), torch: true })); const st = { ...state, speed: kind === 'walk' ? 1.3 : 0, alert: 0.5, torchOn: true }; let t = 0; const N = 300;
  for (let k = -60; k < N; k++) { for (const p of m) p.group.position.z -= st.speed / 60; if (k === 0 && kind === 'die') m.forEach((p) => p.die('chest', 0)); const a = performance.now(); for (const p of m) p.update(1 / 60, st); if (k >= 0 && (kind !== 'die' || k < 60)) t += performance.now() - a; }
  m.forEach((p) => p.dispose()); return +(t / (kind === 'die' ? 60 : N)).toFixed(3);
}
/** Many deaths: how long they take, and how high anything still sticks up. */
function deaths(kind: 'head' | 'chest' | 'choke' | 'fall', n = 40, st: Partial<CharacterState> = {}) {
  const r: number[][] = []; const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const m = new CharacterModel(look('soldier', i)); const s = { ...state, ...st }; for (let k = 0; k < 40 + i; k++) { m.group.position.z -= s.speed / 60; m.update(1 / 60, s); } m.die(kind, Math.random() * 6.28); let last = 0; for (let k = 0; k < 240; k++) { m.chestPos(a); m.headPos(b); const y = a.length() + b.length(); m.update(1 / 60, s); m.chestPos(a); m.headPos(b); if (Math.abs(a.length() + b.length() - y) > 0.002) last = k / 60; } r.push([last, m.chestPos(a).y, m.headPos(b).y, a.distanceTo(m.group.position)]); m.dispose(); }
  return [0, 1, 2, 3].map((c) => { const v = r.map((q) => q[c]).sort((x, y) => x - y); return [v[0], v[v.length >> 1], v[v.length - 1]].map((x) => +x.toFixed(2)); });
}
(async () => {
  await charactersReady(); await Promise.resolve(); await texturesReady(); step(1 / 60, Math.round(num('t', 1) * 60)); camera.updateProjectionMatrix(); draw();
  let tris = 0; man.group.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g?.index) tris += g.index.count / 3; });
  Object.assign(window as unknown as Record<string, unknown>, { step, state, man, people, cam, draw, strip, perf, deaths, pipe, scene, camera, THREE, tris, heading, setTurn: (x: number) => (turn = x), ready: true });
  if (q.get('live')) { let last = performance.now(); const loop = (t: number) => { step(Math.min(0.05, (t - last) / 1000)); last = t; draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
})().catch((e) => { console.error(e); (window as unknown as Record<string, unknown>).ready = true; });
