// npx tsx tools/test-touch.ts [mp5|akms|…] [movement …] [-v]   Runs the pistol's and the knife's movements without a picture and measures on the real triangles: how deep fingers and palms sink into the weapon, into the magazine, the round and the other hand; how far
// fingers are from what they are meant to hold; what the wrists do; and that nothing jumps, also when the movement is broken off at every tenth of its length. Millimetres, degrees, seconds.
import * as THREE from 'three';
import { Solid, pads, soup, inSleeve, spread } from './touch';
import { handCapsules } from '../src/weapon/hands';
import { Pistol } from '../src/weapon/pistol';
import { ViewModel } from '../src/weapon/viewmodel';
import { Rng } from '../src/core/rng';
import { LongGun } from '../src/weapon/longgun';
import { GUN, type GunName } from '../src/weapon/guns';
const V = THREE.Vector3, D = Math.PI / 180, DT = 1 / 120, args = process.argv.slice(2), v = args.includes('-v'), only = args.filter((a) => a[0] !== '-' && !(a in GUN)), LONG = args.find((a) => a in GUN) as GunName | undefined;
const probe = { amb: new THREE.Color(1, 1, 1), key: new THREE.Color(0, 0, 0), dir: new V(0, 1, 0), flash: 0 }, ctx = { speed: 0, crouched: false, grounded: true, lean: 0, lookDX: 0, lookDY: 0, busy: false, cold: 0, dirt: 0, expert: false, wall: 0 } as never;
const idle = { firePressed: false, fireHeld: false, ads: false, reloadPressed: false, reloadHeld: false, rackPressed: false, lockPressed: false, checkPressed: false } as never;
/** hands that must hold: which, from, to, digits, how near */
interface Case { knife?: boolean; trick?: string | boolean; rack?: string; empty?: boolean; /** the key kept down that long */ held?: number; dur: number; hold: ['l' | 'r', number, number, number[], string[]][] }
const EITHER = 6; // first or second finger, whichever is on it
const R = LONG && new LongGun({ name: LONG, mag: 5, spare: [], chambered: true }, 0, new Rng(3)).w.t;
const CASES: Record<string, Case> = LONG && R ? {
  look: { trick: false, dur: 3.4, hold: [['r', 0, 3.4, [1, 2, 3], ['body', 'mag']]] }, reload: { rack: 'reloadPressed', dur: R.tac.dur, hold: [['l', R.tac.out, R.tac.stow, LONG === 'p1' ? [EITHER, 4] : [1, 2, 4], ['mag']]] }, empty: { rack: 'reloadPressed', empty: true, dur: R.emp.dur, hold: [['r', 0, R.emp.dur, LONG === 'p1' ? [1, 2] /* the little one rests on the foot of the magazine */ : [1, 2, 3], ['body', 'mag']]] },
  rack: { rack: 'rackPressed', dur: R.cock.dur, hold: [['l', R.cock.grab, R.cock.rel - 0.02, [0], ['moving']]] }, presscheck: { rack: 'checkPressed', dur: R.press.dur, hold: [] }, magcheck: { rack: 'reloadPressed', held: 1.7, dur: 1.7 + R.chk.back + R.chk.tail, hold: LONG === 'p1' ? [['l', R.tac.out, 1.6, [EITHER, 4], ['mag']], ['l', 1.0, 1.6, [0, 1, 2, 4], ['mag']]] /* pinched by its foot, then taken properly: thumb and a finger stay on */ : [['l', R.tac.out, 1.6, [0, 1, 2, 3, 4], ['mag']]] },
} : {
  catch: { trick: 'catch', dur: 4.5, hold: [['l', 0.36, 0.55, [0, 1, 2, 4], ['slide']], ['l', 0.88, 2.3, [0, 4], ['loose']], ['l', 2.4, 3.55, [1, 2], ['mag']], ['l', 2.4, 3.12, [3], ['mag']], ['l', 2.4, 2.75, [0, 4], ['loose']], ['l', 2.95, 3.08, [4], ['loose']], ['r', 2.1, 2.15, [4], ['frame', 'slidestop']], ['r', 0, 1.8, [1, 2, 3], ['frame']], ['r', 2.6, 4.5, [1, 2], ['frame']], ['r', 4.1, 4.5, [3], ['frame']]] },
  can: { trick: 'can', dur: 3.6, hold: [['l', 0.82, 2.35, [0, 1, 2, 3], ['can']], ['r', 0, 3.6, [1, 2, 3], ['frame']], ['r', 0.52, 0.58, [4], ['safety']]] },
  look: { trick: false, dur: 3.5, hold: [['l', 1.96, 2.56, [0, 1, 2, 4], ['slide']], ['r', 0, 3.5, [1, 2, 3], ['frame']]] },
  knifeLook: { knife: true, trick: false, dur: 3, hold: [['r', 0, 3, [0, 1, 2, 3], ['knife']], ['r', 0, 1.82, [4], ['knife']], ['r', 2.3, 3, [4], ['knife']]] }, knifeTrick: { knife: true, trick: true, dur: 3.05, hold: [['r', 0, 0.36, [0, 1, 2, 3, 4], ['knife']], ['r', 0.93, 1.18, [0, 1, 2, 3, 4], ['knife']], ['r', 1.83, 3.05, [0, 1, 2, 3], ['knife']]] },
  reload: { rack: 'reloadPressed', dur: 1.95, hold: [['l', 0.5, 0.68, [0, 1, 2, 4], ['mag']], ['l', 1.12, 1.31, [0, 1, 2, 4], ['mag']]] }, empty: { rack: 'reloadPressed', empty: true, dur: 1.75, hold: [['l', 0.66, 0.86, [0, 1, 2, 4], ['mag']], ['r', 1.25, 1.28, [4], ['slidestop']]] }, release: { rack: 'rackPressed', empty: true, dur: 0.6, hold: [['r', 0.12, 0.15, [4], ['slidestop']]] },
  magcheck: { rack: 'reloadPressed', held: 1.6, dur: 2.4, hold: [['l', 0.5, 1.5, [0, 1, 2, 4], ['mag']]] },
  rack: { rack: 'rackPressed', dur: 0.82, hold: [['l', 0.21, 0.38, [0, 1, 2, 4], ['slide']]] }, presscheck: { rack: 'checkPressed', dur: 1.2, hold: [['l', 0.4, 0.8, [0, 1, 2, 4], ['slide']]] },
};
const PARTS = ['frame', 'slide', 'barrel', 'can', 'trigger', 'slidestop', 'safety', 'lock', 'mag'];
const LPARTS = ['body', 'moving', 'lever', 'trigger', 'bolt', 'mag'];
type Body = { n: string; s: Solid; o: THREE.Object3D; inv: THREE.Matrix4 };
let bodies: Body[] | null = null, magPts: THREE.Vector3[] | null = null, gunPts: THREE.Vector3[][] | null = null;
function make(empty = false, knife = false) {
  const p = LONG ? new LongGun({ name: LONG, mag: empty ? 0 : Math.min(9, GUN[LONG].rounds - 4), spare: [GUN[LONG].rounds], chambered: !empty }, 0, new Rng(3)) : new Pistol({ mags: empty ? [0, 13] : [12, 13], chambered: !empty, suppressor: 'good', jams: 0 }), vm = new ViewModel(), q = vm as unknown as { loose: THREE.Object3D; weaponB: unknown };
  if (LONG) { vm.long = p as LongGun; vm.prepare(LONG); vm.equip('long', true); } else if (empty) p.locked = true; vm.scene.updateMatrixWorld(true);
  const mk = (n: string, o: THREE.Object3D): Body => { const was = o.visible; o.visible = true; const s = new Solid(soup(o, o, (x) => x !== o && !!x.userData.part)); o.visible = was; return { n, s, o, inv: new THREE.Matrix4() }; };
  if (LONG) { const m = vm.prepare(LONG).model as unknown as Record<string, THREE.Object3D>; for (let i = 0; i < 3; i++) vm.update(DT, p, ctx, probe as never); vm.scene.updateMatrixWorld(true); bodies = bodies ? bodies.map((b) => ({ ...b, o: m[b.n] })) : LPARTS.map((n) => mk(n, m[n])); } else if (knife) vm.equip('knife', true); if (!LONG) bodies = bodies ? bodies.map((b) => ({ ...b, o: b.n === 'loose' ? q.loose : b.n === 'knife' ? vm.knife : vm.model.parts[b.n as 'mag'] })) : [...PARTS.map((n) => mk(n, vm.model.parts[n as 'mag'])), mk('loose', q.loose), mk('knife', vm.knife)];
  const run = (dt: number, input: object = {}) => { p.step(dt, { ...(idle as object), ...input } as never, ctx); vm.update(dt, p, ctx, probe as never); }; for (let i = 0; i < 90; i++) run(DT); return { p, vm, run };
}
const t0 = new V(), t1 = new V(), PALM = [-26, -9, 9, 25].flatMap((x) => [-20, -45, -70, -86].map((z) => [x, 0.5, z, 13.5]));
const wristOf = (f: THREE.Vector3, left: boolean) => [Math.atan2((left ? -1 : 1) * f.x, f.z) / D, Math.atan2(f.y, Math.hypot(f.x, f.z)) / D];
let bad = 0; const say = (ok: boolean, s: string) => { if (!ok) bad++; if (!ok || v) console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${s}`); };
for (const [name, C] of Object.entries(CASES)) {
  if (only.length && !only.includes(name)) continue; console.log(name); const start = (m: ReturnType<typeof make>) => { if (C.rack) m.run(DT, { [C.rack]: true, reloadHeld: !!C.held }); else m.vm.action('inspect', { trick: C.trick }); };
  {
    const m = make(C.empty, C.knife), H = { l: m.vm.left, r: m.vm.right }, deep = new Map<string, { d: number; t: number; n: number }>(), far = new Map<string, { d: number; t: number; n: number }>(), wr = { l: [99, -99, 99, -99], r: [99, -99, 99, -99] } as Record<string, number[]>, wt = { l: [0, 0, 0, 0], r: [0, 0, 0, 0] } as Record<string, number[]>; start(m);
    for (let t = DT; t < C.dur; t += DT) {
      m.run(DT, C.held && t < C.held ? { reloadHeld: true } : {}); m.vm.scene.updateMatrixWorld(true); const seen = bodies!.filter((b) => b.o.visible && (b.n === 'knife') === !!C.knife); for (const b of seen) b.inv.copy(b.o.matrixWorld).invert(); const K = Math.round(t * 120) % 2 === 0;
      const caps = K ? handCapsules(H.r.pose, false).map((c) => ({ l: new THREE.Line3(H.r.group.localToWorld(c.a.clone()), H.r.group.localToWorld(c.b.clone())), r: c.r })) : [];
      const lost = (m.vm as unknown as { fallLong: THREE.Object3D | null }).fallLong, gone = LONG && lost?.visible ? { b: bodies!.find((b) => b.n === 'mag')!, inv: new THREE.Matrix4().copy(lost.matrixWorld).invert() } : null;
      if (LONG && !lost?.visible) { const mg = m.vm.prepare(LONG).model.mag, far = mg.position.distanceTo(m.vm.prepare(LONG).model.mouth); if (mg.visible && far > (LONG === 'uzi' ? 0.125 : 0.115)) /* clear of its well */ { const b = bodies!.find((q) => q.n === 'body')!; magPts ??= (() => { const p = soup(mg, mg, (x) => x !== mg && !!x.userData.part), o: THREE.Vector3[] = []; for (let i = 0; i < p.length; i += 9) o.push(new THREE.Vector3(p[i], p[i + 1], p[i + 2])); return o; })(); let n = 1; for (const q of magPts) { t1.copy(q).applyMatrix4(mg.matrixWorld).applyMatrix4(b.inv); n = Math.min(n, b.s.at(t1)); } if (n < 0) note(deep, 'the magazine in his hand in the gun', -n * 1000 + 2, t); } }
      const flung = (m.vm as unknown as { cases: { o: THREE.Object3D; t: number; live: boolean }[] }).cases.filter((c) => c.t < 0.15).flatMap((c) => (c.live ? [-0.004, 0.004, 0.012, 0.02] : [-0.004, 0.004, 0.012]).map((z) => new V(0, 0, z).applyMatrix4(c.o.matrixWorld)));
      for (const h of ['l', 'r'] as const) {
        const [dev, ext] = wristOf(H[h].fore, h === 'l'); if (H[h].group.position.y > -0.26) /* below that it is out of the picture */ [dev, dev, ext, ext].forEach((x, i) => { if (i % 2 ? x > wr[h][i] : x < wr[h][i]) { wr[h][i] = x; wt[h][i] = t; } }); if (!K) continue;
        if (LONG) { const g = m.vm.prepare(LONG).model; gunPts ??= [g.body, g.mag].map((o) => spread(soup(o as never, o as never, (x) => x !== (o as never) && !!x.userData.part))); [g.body, g.mag].forEach((o, i) => { if (!o.visible) return; const M = new THREE.Matrix4().copy(H[h].group.matrixWorld).invert().multiply(o.matrixWorld); let d = 0; for (const p of gunPts![i]) d = Math.max(d, inSleeve(t1.copy(p).applyMatrix4(M), H[h].fore)); if (d > 0) note(deep, `${h} forearm in ${i ? 'mag' : 'body'} (3 mm more, which the cloth gives)`, d * 1000 - 3, t); }); }
        const near: Record<string, number>[] = [];
        for (let f = 0; f < 5; f++) { const g: Record<string, number> = {}; near.push(g); for (const s of pads(H[h].pose, f, h === 'l')) { H[h].group.localToWorld(t0.copy(s.p)); for (const b of seen) { t1.copy(t0).applyMatrix4(b.inv); const d = (b.s.at(t1) - s.r) * 1000; if (s.bone && d < (g[b.n] ?? 99)) g[b.n] = d; note(deep, `${h} digit ${f}.${s.bone} in ${b.n}`, -d, t); } if (gone && t0.y > t0.z * 0.5) /* in the picture */ note(deep, `${h} digit ${f}.${s.bone} in the falling mag`, (s.r - gone.b.s.at(t1.copy(t0).applyMatrix4(gone.inv))) * 1000, t); for (const p of flung) note(deep, `flying round in ${h} digit ${f}.${s.bone}`, 2 + (s.r + 0.0055 - t0.distanceTo(p)) * 1000, t); /* it may not touch at all */ if (h === 'l') for (const c of caps) { const d = (c.l.closestPointToPoint(t0, true, t1).distanceTo(t0) - c.r - s.r) * 1000; note(deep, `${h} digit ${f}.${s.bone} in the other hand`, -d, t); } } }
        if (LONG) for (const [x, y, z, r] of PALM) { H[h].group.localToWorld(t0.set((h === 'l' ? -x : x) / 1000, y / 1000, z / 1000)); for (const b of seen) note(deep, `${h} palm in ${b.n}`, r - b.s.at(t1.copy(t0).applyMatrix4(b.inv)) * 1000, t); }
        for (const [k, a, b, dg, of] of C.hold) if (k === h && t >= a && t <= b) for (const f of dg) note(far, `${h} digit ${f === EITHER ? '0 or 1' : f} from ${of[0]} (${a}-${b})`, Math.min(...of.map((n) => (f === EITHER ? Math.min(near[0][n] ?? 30, near[1][n] ?? 30) : near[f][n] ?? 30))), t);
      }
    }
    for (const [k, x] of [...deep].sort((a, b) => b[1].d - a[1].d)) if (x.d > 2) say(x.n <= 1, `${k}: ${x.d.toFixed(1)} mm deep at ${x.t.toFixed(2)} s, ${x.n} frames`); for (const [k, x] of far) say(x.d < 3, `${k}: up to ${x.d.toFixed(1)} mm off, at ${x.t.toFixed(2)} s`);
    for (const h of ['l', 'r']) { const [a, b, c, d] = wr[h], T = wt[h].map((x) => x.toFixed(2)); say(a >= -20.5 && b <= 35.5 && c >= -45.5 && d <= 45.5, `${h} wrist: ${a.toFixed(0)} (${T[0]}) .. ${b.toFixed(0)} (${T[1]}) toward the little finger, ${c.toFixed(0)} (${T[2]}) .. ${d.toFixed(0)} (${T[3]}) back`); }
  }
  for (let k = 0; k <= 10; k++) { // alone, then broken off at every tenth: no part moves faster than a hand can, none changes speed at a stroke
    const m = make(C.empty, C.knife); start(m); const cut = k ? C.dur * k / 10 - 0.02 : 99, L = () => [m.vm.left.group, m.vm.right.group, LONG ? m.vm.prepare(LONG).model.root : m.vm.model.root, LONG ? m.vm.prepare(LONG).model.mag : m.vm.model.parts.mag, (m.vm as unknown as { loose: THREE.Object3D }).loose].map((o) => (o.visible ? o.getWorldPosition(new V()) : null)); let was = L(), top = 0, at = 0, who = 0;
    for (let t = DT; t < C.dur + 0.6; t += DT) { if (k && t >= cut && t < cut + DT) { if (C.rack) continue; m.vm.action('inspectEnd'); } m.run(DT, C.held && t < C.held ? { reloadHeld: true } : {}); m.vm.scene.updateMatrixWorld(true); const now = L(); now.forEach((p, i) => { const q = was[i]; if (p && q) { const d = p.distanceTo(q); if (d > top) { top = d; at = t; who = i; } } }); was = now; }
    say(top / DT < 5, `${k ? `broken off at ${cut.toFixed(2)}` : 'alone'}: fastest ${(top / DT).toFixed(1)} m/s (${['left', 'right', 'gun', 'magazine', 'round'][who]}, ${at.toFixed(2)} s)`); if (C.rack) break;
  }
}
function note(m: Map<string, { d: number; t: number; n: number }>, k: string, d: number, t: number) { const o = m.get(k); if (!o) m.set(k, { d, t, n: d > 2 ? 1 : 0 }); else { if (d > 2) o.n++; if (d > o.d) { o.d = d; o.t = t; } } }
console.log(bad ? `${bad} to look at` : 'all good'); process.exit(bad ? 1 : 0);
