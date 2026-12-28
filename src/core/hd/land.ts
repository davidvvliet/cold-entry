/** Landscape of the realistic view: mountains made by tools/hd-land, one packed file for a mission. They stand in for the pieces the mission names with land(b, name, ...), which nobody can touch. No file, or a broken one: the classic ground stays. */
import * as THREE from 'three/webgpu';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { matInfo } from '../mesh';
import { url } from '../assets';
import type { HdLayout } from './layout';
/** `lit.w` from which on snow lies 45 cm deep or more: see POWDER_CUT in winter.ts */ const DEEP = 1.1 + 0.45 / 2;

interface Piece { name: string; mat: string; v: number; i: number; lo: number[]; hi: number[]; /** direction the picture is laid on from */ up: number[]; /** how much larger than life the picture is, for what is far away */ scale: number; /** faces are flat: the file has no normals */ flat?: boolean; vb: [number, number]; ib: [number, number]; ci?: number; cb?: [number, number] }
interface Head { v: number; mission: string; /** classic pieces that this file replaces */ leaves: string[]; spots?: Spot[]; pieces: Piece[] }
export interface LandMesh { key: string; at: string; mesh: THREE.Mesh; /** thinner, for shadows */ caster: THREE.Mesh | null }

/** Missions that have a landscape of their own; others are not asked for. */
const HAS = new Set(['m2_thunder', 'm5_castle']);

/** places in a triangle that are asked for: its middle, or a net of 28 points for the large ones of the far ground */
const MIDDLE = [[1 / 3, 1 / 3, 1 / 3]], WEB = Array.from({ length: 7 }, (_, a) => Array.from({ length: 7 - a }, (_, b) => [a / 6, b / 6, (6 - a - b) / 6])).flat();

export type Spot = [string, number, number, number, number, number, Record<string, unknown>];
export class Land {
  leaves: Set<string>; /** trees that stand outside the level: prop, x, y, z, turn in degrees, size, options */ spots: Spot[];
  private constructor(private head: Head, private shapes: { v: Uint8Array; i: Uint32Array; c: Uint32Array | null }[]) { this.leaves = new Set(head.leaves); this.spots = head.spots ?? []; }
  static async read(raw: Uint8Array): Promise<Land> {
    if (raw[0] === 0x1f && raw[1] === 0x8b) raw = new Uint8Array(await new Response(new Blob([raw as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))) as Head, o = Math.ceil((n + 4) / 4) * 4; if (head.v !== 1) throw new Error('landscape of another version'); await MeshoptDecoder.ready;
    const part = ([a, l]: [number, number]) => raw.subarray(o + a, o + a + l), index = (k: number, at: [number, number]) => { const d = new Uint8Array(k * 4); MeshoptDecoder.decodeIndexBuffer(d, k, 4, part(at)); return new Uint32Array(d.buffer); };
    return new Land(head, head.pieces.map((p) => { const v = new Uint8Array(p.v * 12); MeshoptDecoder.decodeVertexBuffer(v, p.v, 12, part(p.vb)); return { v, i: index(p.i, p.ib), c: p.ci && p.cb ? index(p.ci, p.cb) : null }; }));
  }
  /** Drawn like sculpted ground: light comes from the grid, read a little above the surface; beyond the grid from its nearest edge. */
  /** `indoors`: is this place in a room? The far ground is coarse, and where the level lies on a slope it came up through the floors: snow in the castle's larder and kitchen. */
  meshes(g: HdLayout['grid'], indoors?: (p: [number, number, number]) => boolean): LandMesh[] {
    const lo = g.min.map((x, k) => x + (k === 1 ? 0.45 - Math.min(0, x) : g.sx * 0.75)), hi = g.min.map((x, k) => x + (g.n[k] - 1) * (k === 1 ? g.sy : g.sx) - g.sx * 0.75), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3();
    return this.head.pieces.flatMap((p, k) => {
      let { v, i } = this.shapes[k]; const { c } = this.shapes[k]; if (p.flat) { const w = new Uint8Array(i.length * 12); i.forEach((q, t) => w.set(v.subarray(q * 12, q * 12 + 12), t * 12)); v = w; i = i.map((_, t) => t); }
      const d = new DataView(v.buffer), n = v.length / 12, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), lit = new Float32Array(n * 4), tint = new Float32Array(n), size = matInfo(p.mat).size * p.scale, thick = /#drift|#scree|#powder/.test(p.mat);
      up.fromArray(p.up).normalize(); a.set(up.z, 0, -up.x); if (a.lengthSq() < 1e-6) a.set(1, 0, 0); a.normalize(); b.crossVectors(up, a); // along the slope, and up it
      const at = (q: number, e: number) => p.lo[e] + d.getUint16(q * 12 + e * 2, true) / 65535 * (p.hi[e] - p.lo[e]), A = new THREE.Vector3(), B = new THREE.Vector3();
      if (p.flat) for (let q = 0; q < n; q += 3) { A.set(at(q + 1, 0) - at(q, 0), at(q + 1, 1) - at(q, 1), at(q + 1, 2) - at(q, 2)); B.set(at(q + 2, 0) - at(q, 0), at(q + 2, 1) - at(q, 1), at(q + 2, 2) - at(q, 2)); A.cross(B).normalize(); for (let t = 0; t < 3; t++) A.toArray(nor, (q + t) * 3); }
      for (let q = 0; q < n; q++) {
        for (let e = 0; e < 3; e++) { pos[q * 3 + e] = at(q, e); if (!p.flat) nor[q * 3 + e] = d.getInt8(q * 12 + 8 + e) / 127; lit[q * 4 + e] = Math.min(hi[e], Math.max(lo[e], pos[q * 3 + e] + nor[q * 3 + e] * 0.12)); } lit[q * 4 + 3] = p.name.startsWith('far') ? 1 : thick ? 1.1 + 0.3 * d.getUint16(q * 12 + 6, true) / 65535 : 1.45; /* w is read by materials.ts: no puddles on a slope, and how thick the snow lies */ tint[q] = v[q * 12 + 11] / 128;
        const x = pos[q * 3], y = pos[q * 3 + 1], z = pos[q * 3 + 2]; uv[q * 2] = (x * a.x + y * a.y + z * a.z) / size; uv[q * 2 + 1] = (x * b.x + y * b.y + z * b.z) / size;
        { const s = uv[q * 2], t = uv[q * 2 + 1]; uv[q * 2] += 0.22 * Math.sin(t * 1.7 + 1.3 * Math.sin(s * 0.9)); uv[q * 2 + 1] += 0.22 * Math.sin(s * 1.5 + 1.1 * Math.sin(t * 0.7 + 2)); } // or the picture would show its rows
      }
      const dry = (t: Uint32Array) => { if (!indoors) return t; const out: number[] = [], near = (v: number) => pos[v * 3] > g.min[0] && pos[v * 3] < g.min[0] + (g.n[0] - 1) * g.sx && pos[v * 3 + 2] > g.min[2] && pos[v * 3 + 2] < g.min[2] + (g.n[2] - 1) * g.sx; for (let q = 0; q < t.length; q += 3) { const V = [t[q], t[q + 1], t[q + 2]]; if (V.some(near) && (p.name.startsWith('wide') ? WEB : MIDDLE).some((w) => indoors([0, 1, 2].map((e) => V.reduce((s, v, n) => s + pos[v * 3 + e] * w[n], 0)) as [number, number, number]))) continue; out.push(...V); } return out.length === t.length ? t : new Uint32Array(out); }; i = dry(i);
      const s = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3), put = (name: string, w: Float32Array, m: number) => s.setAttribute(name, new THREE.BufferAttribute(w, m)); s.setAttribute('position', P); put('normal', nor, 3); put('uv', uv, 2); put('lit', lit, 4); put('tint', tint, 1); s.setIndex(new THREE.BufferAttribute(i, 1)); s.computeBoundingBox(); s.computeBoundingSphere();
      const mesh = new THREE.Mesh(s); mesh.matrixAutoUpdate = false; mesh.name = p.mat; let caster: THREE.Mesh | null = null; if (c) { const t = new THREE.BufferGeometry(); t.setAttribute('position', P); t.setIndex(new THREE.BufferAttribute(dry(c), 1)); t.boundingSphere = s.boundingSphere; caster = new THREE.Mesh(t); caster.matrixAutoUpdate = false; }
      const all: LandMesh[] = [{ key: p.mat, at: `land|${p.name}`, mesh, caster }];
      if (p.mat.includes('#powder')) { // where it lies deep there are no holes in it, and only what surely has none saves the drawing of all that lies beneath
        const thin: number[] = [], deep: number[] = []; for (let q = 0; q < i.length; q += 3) { const l = Math.min(lit[i[q] * 4 + 3], lit[i[q + 1] * 4 + 3], lit[i[q + 2] * 4 + 3]) >= DEEP ? deep : thin; l.push(i[q], i[q + 1], i[q + 2]); }
        const of = (l: number[]) => { const t = new THREE.BufferGeometry(); for (const [name, w] of Object.entries(s.attributes)) t.setAttribute(name, w); t.setIndex(new THREE.BufferAttribute(new Uint32Array(l), 1)); t.boundingBox = s.boundingBox; t.boundingSphere = s.boundingSphere; return t; };
        if (deep.length && thin.length) { mesh.geometry = of(thin); const m = new THREE.Mesh(of(deep)); m.matrixAutoUpdate = false; m.name = p.mat.replace('#powder', '#firn'); all.push({ key: m.name, at: `land|${p.name}`, mesh: m, caster: null }); s.dispose(); } }
      return all;
    });
  }
}
/** The landscape of a mission, or null if it has none or it cannot be had; then the classic one is drawn. */
export async function loadLand(mission: string): Promise<Land | null> {
  if (!HAS.has(mission)) return null;
  try { const r = await fetch(url(`hd/land/${mission}.bin`)); if (!r.ok || (r.headers.get('content-type') ?? '').includes('html')) throw new Error('not there'); return await Land.read(new Uint8Array(await r.arrayBuffer())); } catch (e) { console.warn('no realistic landscape for', mission, e); return null; }
}
