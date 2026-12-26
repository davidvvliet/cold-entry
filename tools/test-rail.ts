// npx tsx tools/test-rail.ts   Empty hands on a rail before him: how deep they sit in it, whether they touch it, how the wrists stand, and that they come and go without a jump, from several distances, askew and looking about.
import * as THREE from 'three';
import { ViewModel } from '../src/weapon/viewmodel';
import { Pistol } from '../src/weapon/pistol';
const V = THREE.Vector3, D = Math.PI / 180, DT = 1 / 120, R = 0.028; let bad = 0, n = 0;
const probe = { amb: new THREE.Color(1, 1, 1), key: new THREE.Color(0, 0, 0), dir: new V(0, 1, 0), flash: 0 }, ctx = { speed: 0, crouched: false, grounded: true, lean: 0, lookDX: 0, lookDY: 0, busy: false, cold: 0, dirt: 0, expert: false, wall: 0 } as never, none = {} as never;
for (const [far, askew] of [[0.28, 0], [0.4, 0], [0.6, 0], [0.42, 20], [0.42, -20]]) for (const [down, turn] of [[10, 0], [45, 0], [65, 0], [50, 35], [50, -35]]) {
  const vm = new ViewModel(), p = new Pistol({ mags: [12, 13], chambered: true, suppressor: 'good', jams: 0 }), cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.05, 50); cam.rotation.order = 'YXZ'; cam.position.set(0, 1.62, 0);
  const look = (d: number, t: number) => { cam.rotation.set(-d * D, t * D, 0); cam.updateMatrixWorld(true); vm.sync(cam); }, at = (x: number) => new V(x, 1, -far + x * Math.tan(askew * D)), dir = new V(1, 0, Math.tan(askew * D)).normalize(), mid = new V(0, 1 - R, -far);
  look(down, 0); vm.stow(true, true); const step = () => { p.step(DT, none, ctx); vm.update(DT, p, ctx, probe as never); }; for (let i = 0; i < 90; i++) step();
  let jump = 0, deep = 0; const was = [vm.left.group.position.clone(), vm.right.group.position.clone()], go = (k: number, on: boolean, t0: number, t1: number) => { vm.rail = on ? rail : null; for (let i = 0; i < k; i++) { look(down, t0 + (t1 - t0) * Math.min(1, i / k)); step(); [vm.left, vm.right].forEach((h, j) => { jump = Math.max(jump, h.group.position.distanceTo(was[j])); was[j].copy(h.group.position); }); if (i % 3 === 0) { vm.scene.updateMatrixWorld(true); for (const h of [vm.left, vm.right]) deep = Math.min(deep, gap(h, true)); } } }, rail = { l: at(-0.19), r: at(0.19), yaw: 0 };
  const eye = new V(), gap = (h: { group: THREE.Object3D }, seen = false) => { let near = 1; h.group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const P = m.geometry.getAttribute('position'), q = new V(); for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); if (seen && (eye.copy(q).project(cam), eye.z > 1 || Math.abs(eye.x) > 1 || Math.abs(eye.y) > 1)) continue; q.sub(mid); const a = q.dot(dir); near = Math.min(near, Math.sqrt(Math.max(0, q.lengthSq() - a * a)) - R); } }); return near; };
  go(120, true, 0, 0); go(60, true, 0, turn); vm.scene.updateMatrixWorld(true);
  const out = [vm.left, vm.right].map((h) => { const near = gap(h);
    const s = h === vm.left ? -1 : 1, f = h.fore, dev = Math.atan2(s * f.x, f.z) / D, ext = Math.atan2(f.y, Math.hypot(f.x, f.z)) / D; return { near: near * 1000, dev, ext }; });
  go(20, false, turn, turn); go(20, true, turn, turn); go(90, false, turn, turn); n++;
  const ok = out.every((o) => o.near > -2.5 && o.near < 3 && o.dev > -20.5 && o.dev < 35.5 && Math.abs(o.ext) < 45.5) && jump < 0.03 && deep > -0.004; if (!ok) bad++;
  console.log(`${ok ? '  ' : 'X '}${Math.round(far * 100)} cm, ${askew} askew, down ${down}, turned ${turn}: ` + out.map((o) => `${o.near.toFixed(1)} mm, wrist ${o.dev.toFixed(0)}/${o.ext.toFixed(0)}`).join(' | ') + `, step ${(jump * 1000).toFixed(0)} mm, on the way ${(deep * 1000).toFixed(1)}`);
}
console.log(bad ? `${bad} of ${n} bad` : `all ${n} good`); process.exitCode = bad ? 1 : 0;
