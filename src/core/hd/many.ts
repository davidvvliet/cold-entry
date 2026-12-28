/** Things a level draws by the hundred and moves itself: what runs past a train, what swings in it (`userData.rail = { name, o, tone, held }` on each of the classic InstancedMeshes of one kind; `tone` tells two runs of one kind apart, `held`: it does not run past; `low(eye)`: from there one sees next to nothing of it, so the coarsest size will do). The realistic picture draws the finished prop at the same places,
 *  in the size that fits each place, and only where the eye looks. The classic meshes keep the places; nothing is made while playing. Their run so far stands in `scene.userData.run` (metres along +x), so that the picture knows how fast they pass. */
import * as THREE from 'three/webgpu';
import type { HdProps, Placed, PropGroup } from './props';
import { leans } from './bend';

/** the kind of tree that stands for the painted fir of the classic picture */
const FIR = 9, STAND_IN: Record<string, { name: string; tall: number }> = { fir_far: { name: 'fir_wood', tall: FIR } };
interface Kind { lead: THREE.InstancedMesh; /** one row per version: the pieces it is made of */ rows: { g: PropGroup; m: THREE.Matrix4 | null; k: number }[][] }
const M = new THREE.Matrix4(), W = new THREE.Matrix4(), S = new THREE.Sphere(), F = new THREE.Frustum(), P = new THREE.Matrix4(), NO = new THREE.Matrix4();

export class Many {
  private kinds = new Map<string, Kind | 0>(); private run: number | null = null; /** metres it went on since the last picture */ step = 0;
  constructor(private props: HdProps) {}
  /** Names to load for a level. */
  static names(scene: THREE.Object3D, have: (n: string) => boolean, place: (n: string, o?: Record<string, unknown>) => string[]): string[] {
    const out: string[] = [], seen = new Set<string>(); scene.traverse((o) => { const r = o.userData.rail as { name: string; o?: Record<string, unknown> } | undefined; if (!r || !(o as THREE.InstancedMesh).isInstancedMesh) return; const k = `${r.name} ${JSON.stringify(r.o ?? {})}`; if (seen.has(k)) return; seen.add(k); const s = STAND_IN[r.name]; if (s && have(s.name)) out.push(s.name); else out.push(...place(r.name, r.o)); }); return out;
  }
  begin(scene: THREE.Scene, cam: THREE.Camera, cut: boolean) { const r = scene.userData.run as number | undefined, d = r !== undefined && this.run !== null ? r - this.run : 0; this.run = r ?? null; this.step = cut || Math.abs(d) > 4 ? 0 : d; F.setFromProjectionMatrix(P.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem); }
  private make(m: THREE.InstancedMesh): Kind | 0 {
    const r = m.userData.rail as { name: string; o?: Record<string, unknown> }, s = STAND_IN[r.name], cap = m.instanceMatrix.count, rows: Kind['rows'] = [];
    const add = (ps: { name: string; variant: Placed['variant']; m: THREE.Matrix4; o: Record<string, unknown> }[], k: number) => { rows.push(ps.map((p) => { const one: Placed = { name: p.name, variant: p.variant, on: (p.o.on ?? r.o?.on) !== false, m: NO, lo: [-1e6, -1e6, -1e6], hi: [1e6, 1e6, 1e6], shadow: false }, g = this.props.group(Array.from({ length: cap }, () => one)); for (const l of g.lods) for (const q of l) { q.mesh.frustumCulled = false; q.mesh.count = 0; q.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.mesh.userData.was = new THREE.Matrix4(); } return { g, m: p.m.equals(NO) ? null : p.m.clone(), k }; })); };
    if (s) for (const v of this.props.versions(s.name)) add([{ name: s.name, variant: v, m: NO, o: {} }], s.tall / v.hi[1]); else { const ps = this.props.whole(r.name, r.o); if (ps) add(ps, 1); }
    return rows.length ? { lead: m, rows } : 0;
  }
  /** Draws the finished pieces for a classic mesh; false: there are none, so the classic one is drawn. `size`: one size for all, while warming up. */
  put(m: THREE.InstancedMesh, eye: THREE.Vector3, size: number, out: (q: PropGroup['lods'][number][number]) => void): boolean {
    const r = m.userData.rail as { name: string; o?: Record<string, unknown> }; let key = m.userData.hdMany as string | undefined; if (!key) key = m.userData.hdMany = `${m.parent?.uuid} ${r.name} ${JSON.stringify(r.o ?? {})} ${(r as { tone?: string }).tone ?? ''}` /* the track in the open and that in the tunnels are two runs of one thing: as one key the second was never drawn */; let K = this.kinds.get(key); if (K === undefined) this.kinds.set(key, (K = this.make(m))); if (!K) return false; if (K.lead !== m) return true;
    const all = size >= 0, low = !all && !!(r as { low?: (eye: THREE.Vector3) => boolean }).low?.(eye), a = m.instanceMatrix.array as Float32Array, n = all ? Math.min(1, m.instanceMatrix.count) : m.count; for (const row of K.rows) for (const p of row) for (const l of p.g.lods) for (const q of l) q.mesh.count = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 16, z = Math.round(Math.abs(a[o + 14]) * 97 + Math.abs(a[o + 5]) * 911), row = K.rows[z % K.rows.length]; M.fromArray(a, o).premultiply(m.matrixWorld); const sc = M.getMaxScaleOnAxis();
      for (const p of row) {
        W.copy(M); if (p.m) W.multiply(p.m); if (p.k !== 1) W.scale(S.center.set(p.k, p.k, p.k)); const g = p.g; S.center.copy(g.c).applyMatrix4(W); S.radius = g.r * sc * p.k; S.radius += leans(S.center.x, S.radius); /* the drawn curve */ if (!all && !F.intersectsSphere(S)) continue;
        const e = Math.max(0, S.center.distanceTo(eye) - g.r * sc), k = g.far ? e / (sc * p.k) : e / Math.max(0.5, g.size * sc), [x, y] = g.far ?? [3.5, 9], L = g.lods[Math.min(g.lods.length - 1, all ? size : low ? 2 : k < x ? 0 : k < y ? 1 : 2)] ?? [];
        for (const q of L) W.toArray(q.mesh.instanceMatrix.array as Float32Array, q.mesh.count++ * 16);
      }
    }
    for (const row of K.rows) for (const p of row) for (const l of p.g.lods) for (const q of l) if (q.mesh.count) { q.mesh.instanceMatrix.needsUpdate = true; q.mesh.matrixWorld.identity(); (q.mesh.userData.was as THREE.Matrix4).makeTranslation((r as { held?: boolean }).held ? 0 : -this.step, 0, 0) /* what hangs in the train goes along with it */; out(q); }
    return true;
  }
  dispose() { for (const K of this.kinds.values()) if (K) for (const row of K.rows) for (const p of row) for (const l of p.g.lods) for (const q of l) { q.mesh.geometry.dispose(); q.mesh.dispose(); } this.kinds.clear(); this.run = null; }
}
