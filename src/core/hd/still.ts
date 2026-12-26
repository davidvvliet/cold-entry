/**
 * What never moves is recorded once and replayed: drawing a thing costs the processor about 8 microseconds however small it is, and a view has close to a thousand of them.
 * One bundle holds the walls and fittings of one room, or one group of placed furniture in one level of detail. Bundles hold solid things only.
 */
import * as THREE from 'three/webgpu';
import type { HdLevel, StaticMesh } from './hdlevel';
import { boxNow, widened } from './bend';

const wide = new THREE.Box3(), off = new THREE.Box3(), holds = (f: THREE.Frustum, b: THREE.Box3) => f.intersectsBox(widened(boxNow(b, off), wide));
type Drawn = { bundle: { version: number; static: boolean } | null };
/** three asks every frame whether a drawn thing has changed, and for materials made of nodes the answer is always yes. For recorded things it is: once per recording. The camera's numbers, shared by all, still go up once per material. */
class Once {
  private seen = new WeakMap<object, number>(); private render = -1;
  constructor(private usual: { needsRefresh(o: unknown, f: unknown): number }) {}
  needsRefresh(o: Drawn, f: { renderId: number }): number {
    const b = o.bundle; if (!b || !b.static) return this.usual.needsRefresh(o, f);
    if (this.seen.get(o) !== b.version) { this.seen.set(o, b.version); this.render = f.renderId; return 2; } if (this.render !== f.renderId) { this.render = f.renderId; return 1; } return 0;
  }
}
/** Lets a material be recorded. Only for those whose own values do not change while the game runs. */
export function recordable<M extends THREE.NodeMaterial>(m: M): M { const q = m as unknown as { setupObserver(b: unknown): unknown }, usual = q.setupObserver.bind(m); q.setupObserver = (b) => new Once(usual(b) as never); return m; }

type Bundle = THREE.BundleGroup; interface Room { box: THREE.Box3; group: Bundle; parts: THREE.Box3[] }
export class Still {
  private rooms = new WeakMap<HdLevel, { rooms: Room[]; rest: StaticMesh[] }>(); private lods = new WeakMap<object, Bundle | null>(); private stamp: unknown[] = []; private round = 0; private at = new WeakMap<Bundle, number>(); readonly frustum = new THREE.Frustum(); on = true; tight = true; sort = true; things = 0; bundles = 0;
  private make(ms: THREE.Mesh[]): Bundle {
    const g = new THREE.BundleGroup(); g.matrixAutoUpdate = false; g.frustumCulled = false; g.children = ms; g.updateMatrixWorld = () => {}; for (const m of ms) { m.frustumCulled = false; m.updateMatrixWorld(true); } return g;
  }
  /** `reads`: the shared pictures the recordings point to; when one is exchanged everything is recorded afresh. */
  begin(vp: THREE.Matrix4, reads: unknown[]) { this.things = this.bundles = 0; this.frustum.setFromProjectionMatrix(vp, THREE.WebGPUCoordinateSystem); if (reads.some((x, i) => x !== this.stamp[i])) { this.stamp = reads; this.round++; } }
  private put(g: Bundle, out: THREE.Object3D[]) { if (this.at.get(g) !== this.round) { this.at.set(g, this.round); g.needsUpdate = true; } this.things += g.children.length; this.bundles++; out.push(g); }
  /** Puts the visible rooms of a level into `out`; returns what has to be drawn one by one. */
  level(hl: HdLevel, sees: (b: THREE.Box3) => boolean, eye: THREE.Vector3, out: THREE.Object3D[], all: boolean): StaticMesh[] {
    if (!this.on) return hl.meshes; let q = this.rooms.get(hl);
    if (!q) {
      const by = new Map<string, THREE.Mesh[]>(), rest: StaticMesh[] = []; for (const m of hl.meshes) if (m.mesh.userData.hdWay === 'solid' && m.mesh.userData.hdStill) { const c = new THREE.Mesh(m.mesh.geometry, m.mesh.material); c.matrixAutoUpdate = false; c.userData = m.mesh.userData; const l = by.get(m.at); if (l) l.push(c); else by.set(m.at, [c]); } else rest.push(m); // copies: the pictures for reflections draw the originals with another camera
      this.rooms.set(hl, (q = { rest, rooms: [...by.values()].map((l) => ({ box: l.reduce((b, m) => b.union(m.geometry.boundingBox!), new THREE.Box3()), group: this.make(l), parts: l.map((m) => m.geometry.boundingBox!) })) }));
    }
    const f = this.frustum, near = (r: Room) => boxNow(r.box, off).distanceToPoint(eye); if (this.sort) q.rooms.sort((a, b) => near(a) - near(b)); // the nearest first: what is behind it then costs little
    for (const r of q.rooms) if (all || (holds(f, r.box) && sees(r.box) && (!this.tight || r.parts.some((b) => holds(f, b) && sees(b))))) this.put(r.group, out); return q.rest;
  }
  /** One group of furniture in the size chosen for this distance. Returns false if it cannot be recorded. */
  prop(l: { mesh: THREE.Mesh; way: string }[], box: THREE.Box3, out: THREE.Object3D[], all: boolean): boolean {
    if (!this.on) return false; let g = this.lods.get(l); if (g === undefined) { const s = l.filter((q) => q.way === 'solid').map((q) => q.mesh); this.lods.set(l, (g = s.length ? this.make(s) : null)); } if (g && (all || holds(this.frustum, box))) this.put(g, out); return true;
  }
}
