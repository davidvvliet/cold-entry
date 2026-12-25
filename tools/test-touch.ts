// npx tsx tools/test-touch.ts [movement …] [-v]   Runs the pistol's and the knife's movements without a picture and measures on the real triangles: how deep fingers and palms sink into the weapon, into the magazine, the round and the other hand; how far
// fingers are from what they are meant to hold; what the wrists do; and that nothing jumps, also when the movement is broken off at every tenth of its length. Millimetres, degrees, seconds.
import * as THREE from 'three';
import { Solid, pads, soup } from './touch';
import { handCapsules } from '../src/weapon/hands';
import { Pistol } from '../src/weapon/pistol';
import { ViewModel } from '../src/weapon/viewmodel';
const V = THREE.Vector3, D = Math.PI / 180, DT = 1 / 120, args = process.argv.slice(2), v = args.includes('-v'), only = args.filter((a) => a[0] !== '-');
const probe = { amb: new THREE.Color(1, 1, 1), key: new THREE.Color(0, 0, 0), dir: new V(0, 1, 0), flash: 0 }, ctx = { speed: 0, crouched: false, grounded: true, lean: 0, lookDX: 0, lookDY: 0, busy: false, cold: 0, dirt: 0, expert: false, wall: 0 } as never;
const idle = { firePressed: false, fireHeld: false, ads: false, reloadPressed: false, reloadHeld: false, rackPressed: false, lockPressed: false, checkPressed: false } as never;
/** hands that must hold: which, from, to, digits, how near */
interface Case { knife?: boolean; trick?: string | boolean; rack?: string; dur: number; hold: ['l' | 'r', number, number, number[], string[]][] }
const CASES: Record<string, Case> = {
  catch: { trick: 'catch', dur: 4.45, hold: [['l', 0.36, 0.55, [0, 1, 2, 4], ['slide']], ['l', 0.88, 2.0, [0, 4], ['loose']], ['l', 2.36, 3.4, [1, 2, 3], ['mag']], ['l', 2.4, 2.75, [0, 4], ['loose']], ['l', 2.95, 3.08, [4], ['loose']], ['r', 2.1, 2.2, [4], ['frame', 'slidestop']], ['r', 0, 1.8, [1, 2, 3], ['frame']], ['r', 2.6, 4.45, [1, 2, 3], ['frame']]] },
  can: { trick: 'can', dur: 3.6, hold: [['l', 0.82, 2.35, [0, 1, 2, 3], ['can']], ['r', 0, 3.6, [1, 2, 3], ['frame']], ['r', 0.52, 0.58, [4], ['safety']]] },
  look: { trick: false, dur: 3.5, hold: [['l', 1.96, 2.56, [0, 1, 2, 4], ['slide']], ['r', 0, 3.5, [1, 2, 3], ['frame']]] },
  rack: { rack: 'rackPressed', dur: 0.82, hold: [['l', 0.21, 0.38, [0, 1, 2, 4], ['slide']]] }, presscheck: { rack: 'checkPressed', dur: 1.2, hold: [['l', 0.4, 0.8, [0, 1, 2, 4], ['slide']]] },
};
const PARTS = ['frame', 'slide', 'barrel', 'can', 'trigger', 'slidestop', 'safety', 'lock', 'mag'] as const;
type Body = { n: string; s: Solid; o: THREE.Object3D; inv: THREE.Matrix4 };
let bodies: Body[] | null = null;
function make() {
  const p = new Pistol({ mags: [12, 13], chambered: true, suppressor: 'good', jams: 0 }), vm = new ViewModel(), q = vm as unknown as { loose: THREE.Object3D; weaponB: unknown };
  vm.scene.updateMatrixWorld(true);
  const mk = (n: string, o: THREE.Object3D): Body => { const was = o.visible; o.visible = true; const s = new Solid(soup(o, o, (x) => x !== o && !!x.userData.part)); o.visible = was; return { n, s, o, inv: new THREE.Matrix4() }; };
  bodies = bodies ? bodies.map((b) => ({ ...b, o: b.n === 'loose' ? q.loose : vm.model.parts[b.n as 'mag'] })) : [...PARTS.map((n) => mk(n, vm.model.parts[n])), mk('loose', q.loose)];
  const run = (dt: number, input: object = {}) => { p.step(dt, { ...(idle as object), ...input } as never, ctx); vm.update(dt, p, ctx, probe as never); }; for (let i = 0; i < 90; i++) run(DT); return { p, vm, run };
}
const t0 = new V(), t1 = new V();
const wristOf = (f: THREE.Vector3, left: boolean) => [Math.atan2((left ? -1 : 1) * f.x, f.z) / D, Math.atan2(f.y, Math.hypot(f.x, f.z)) / D];
let bad = 0; const say = (ok: boolean, s: string) => { if (!ok) bad++; if (!ok || v) console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${s}`); };
for (const [name, C] of Object.entries(CASES)) {
  if (only.length && !only.includes(name)) continue; console.log(name); const start = (m: ReturnType<typeof make>) => { if (C.rack) m.run(DT, { [C.rack]: true }); else m.vm.action('inspect', { trick: C.trick }); };
  {
    const m = make(), H = { l: m.vm.left, r: m.vm.right }, deep = new Map<string, { d: number; t: number; n: number }>(), far = new Map<string, { d: number; t: number; n: number }>(), wr = { l: [99, -99, 99, -99], r: [99, -99, 99, -99] } as Record<string, number[]>, wt = { l: [0, 0, 0, 0], r: [0, 0, 0, 0] } as Record<string, number[]>; start(m);
    for (let t = DT; t < C.dur; t += DT) {
      m.run(DT); m.vm.scene.updateMatrixWorld(true); const seen = bodies!.filter((b) => b.o.visible); for (const b of seen) b.inv.copy(b.o.matrixWorld).invert(); const K = Math.round(t * 120) % 2 === 0;
      const caps = K ? handCapsules(H.r.pose, false).map((c) => ({ l: new THREE.Line3(H.r.group.localToWorld(c.a.clone()), H.r.group.localToWorld(c.b.clone())), r: c.r })) : [];
      for (const h of ['l', 'r'] as const) {
        const [dev, ext] = wristOf(H[h].fore, h === 'l'); [dev, dev, ext, ext].forEach((x, i) => { if (i % 2 ? x > wr[h][i] : x < wr[h][i]) { wr[h][i] = x; wt[h][i] = t; } }); if (!K) continue;
        const near: Record<string, number>[] = [];
        for (let f = 0; f < 5; f++) { const g: Record<string, number> = {}; near.push(g); for (const s of pads(H[h].pose, f, h === 'l')) { H[h].group.localToWorld(t0.copy(s.p)); for (const b of seen) { t1.copy(t0).applyMatrix4(b.inv); const d = (b.s.at(t1) - s.r) * 1000; if (s.bone && d < (g[b.n] ?? 99)) g[b.n] = d; note(deep, `${h} digit ${f}.${s.bone} in ${b.n}`, -d, t); } if (h === 'l') for (const c of caps) { const d = (c.l.closestPointToPoint(t0, true, t1).distanceTo(t0) - c.r - s.r) * 1000; note(deep, `${h} digit ${f}.${s.bone} in the other hand`, -d, t); } } }
        for (const [k, a, b, dg, of] of C.hold) if (k === h && t >= a && t <= b) for (const f of dg) note(far, `${h} digit ${f} from ${of[0]} (${a}-${b})`, Math.min(...of.map((n) => near[f][n] ?? 30)), t);
      }
    }
    for (const [k, x] of [...deep].sort((a, b) => b[1].d - a[1].d)) if (x.d > 2) say(x.n <= 1, `${k}: ${x.d.toFixed(1)} mm deep at ${x.t.toFixed(2)} s, ${x.n} frames`); for (const [k, x] of far) say(x.d < 3, `${k}: up to ${x.d.toFixed(1)} mm off, at ${x.t.toFixed(2)} s`);
    for (const h of ['l', 'r']) { const [a, b, c, d] = wr[h], T = wt[h].map((x) => x.toFixed(2)); say(a >= -20.5 && b <= 35.5 && c >= -45.5 && d <= 45.5, `${h} wrist: ${a.toFixed(0)} (${T[0]}) .. ${b.toFixed(0)} (${T[1]}) toward the little finger, ${c.toFixed(0)} (${T[2]}) .. ${d.toFixed(0)} (${T[3]}) back`); }
  }
  for (let k = 0; k <= 10; k++) { // alone, then broken off at every tenth: no part moves faster than a hand can, none changes speed at a stroke
    const m = make(); start(m); const cut = k ? C.dur * k / 10 - 0.02 : 99, L = () => [m.vm.left.group, m.vm.right.group, m.vm.model.root, m.vm.model.parts.mag, (m.vm as unknown as { loose: THREE.Object3D }).loose].map((o) => (o.visible ? o.getWorldPosition(new V()) : null)); let was = L(), top = 0, at = 0, who = 0;
    for (let t = DT; t < C.dur + 0.6; t += DT) { if (k && t >= cut && t < cut + DT) { if (C.rack) continue; m.vm.action('inspectEnd'); } m.run(DT); m.vm.scene.updateMatrixWorld(true); const now = L(); now.forEach((p, i) => { const q = was[i]; if (p && q) { const d = p.distanceTo(q); if (d > top) { top = d; at = t; who = i; } } }); was = now; }
    say(top / DT < 5, `${k ? `broken off at ${cut.toFixed(2)}` : 'alone'}: fastest ${(top / DT).toFixed(1)} m/s (${['left', 'right', 'gun', 'magazine', 'round'][who]}, ${at.toFixed(2)} s)`); if (C.rack) break;
  }
}
function note(m: Map<string, { d: number; t: number; n: number }>, k: string, d: number, t: number) { const o = m.get(k); if (!o) m.set(k, { d, t, n: d > 2 ? 1 : 0 }); else { if (d > 2) o.n++; if (d > o.d) { o.d = d; o.t = t; } } }
console.log(bad ? `${bad} to look at` : 'all good'); process.exit(bad ? 1 : 0);
