import type { Front } from '../core/hd/fronts';
import { cheeks } from './outside/cheeks';
import { Matrix4, Vector3 } from 'three';
import { MeshBuilder, matInfo, cross, sub, norm, planar, type V3, type V2, type Mat, type Surface } from '../core/mesh';
import { props } from '../props/index';

export type Space = 'vent' | 'smallroom' | 'office' | 'corridor' | 'hall' | 'stonehall' | 'stairwell' | 'garage' | 'outdoor' | 'forest' | 'hangar';

/** Sides: px +X east, nx -X west, pz +Z south, nz -Z north, floor, ceil. `wall` covers all four, 'none' leaves a side undrawn. */
export interface VolMats { wall?: Mat; px?: Mat; nx?: Mat; pz?: Mat; nz?: Mat; floor?: Mat; ceil?: Mat }
export interface VolOpts { space?: Space; density?: number; name?: string; sky?: boolean; /** extra metres a sound must travel to pass here */ damp?: number; /** lies round other rooms: sound passes to and from it only through volumes marked `porch` */ apart?: boolean; porch?: boolean }
export interface Vol { i: number; air: boolean; min: V3; max: V3; mats: VolMats; o: VolOpts }

export interface LightDef {
  id: string; type: 'point' | 'spot' | 'area' | 'sun';
  pos: V3; dir?: V3; /** spot half-angle, degrees */ angle?: number; /** area lights: size in metres of the emitting rectangle (faces dir, default down) */ size?: V2;
  color: V3; /** linear brightness at 1 m. A room bulb is about 4-8, a fluorescent tube panel 5-10 */ power: number;
  /** softness of shadows */ radius?: number; range?: number;
  group?: string; on?: boolean; /** goes in the animated layer: lightning, firelight, sirens */ flash?: boolean;
  breakable?: boolean; /** how far from pos a bullet still breaks it */ hitR?: number;
  fixture?: { prop: string; pos: V3; yaw: number; o?: Record<string, unknown> };
  /** realistic picture only: its light stands this much further from the wall, in metres, as if it hung on an arm, or it would light the wall at a grazing angle only */ arm?: number;
  /** realistic picture only: its direct light times this. The classic picture and the guards' eyes keep `power` */ real?: number; /** realistic picture only: a narrower cone than `angle`, where the light would spill on something in front */ realAngle?: number; /** realistic picture only: place and radius of the light, where the finer fixture closes round `pos` */ realAt?: [number, number, number, number];
}
export interface DoorDef {
  id: string; pos: V3; /** wall direction the door spans: 'x' or 'z' */ axis: 'x' | 'z'; w: number; h: number; t: number; mat: Mat; metal?: boolean;
  /** hinge at the low or high end of the axis */ hinge: 'lo' | 'hi'; swing: 1 | -1; locked?: boolean; key?: string; open?: boolean; auto?: boolean; double?: boolean; glass?: boolean; /** the other leaf of a double door: it goes along */ mate?: string;
  /** guards close it behind them and find it odd when open */ shut?: boolean; guardsUse?: boolean; /** runs into the wall beside it instead of swinging: compartments on a train */ slide?: boolean; /** wrought bands with scrolls and studs on the face that looks this way along the wall's normal; drawing only */ iron?: 1 | -1;
  /** draws the leaf of the realistic picture, in the frame of level.ts (hinge at x = 0); without it the leaf comes from the library */ fineLeaf?: (b: MeshBuilder, w: number, h: number, t: number) => void;
}
export interface GrateDef { id: string; pos: V3; n: V3; size: V2; mat?: Mat; /** taken off, it hangs on the other side of the opening */ flip?: boolean; /** and this far from the wall, in front of panelling */ out?: number; /** hinged at its top edge: it folds up under the ceiling */ up?: boolean; /** what the hand does to it, when it is no grille */ word?: string; /** so many widths aside it hangs when it is off, .86 if nothing is said */ side?: number }
/** Something climbed hand over hand: rungs in a shaft, a ladder on a wall. W goes up (down when he looks down), S goes down; he cannot fall off. */
export interface ClimbDef {
  id: string; /** where his feet hang, from the bottom to the top; bends are allowed */ path: V3[]; /** level direction from him to the rungs */ n: [number, number];
  /** where one can leave it: feet at height `at`, over to `to`. He stops there by himself */ exits: { at: number; to: V3 }[];
  /** a shaft in the middle of a passage: who walks up to it looking ahead swings across to the way out on the far side, who looks down climbs down */ cross?: boolean; /** no room to hang upright */ tight?: boolean; /** it ends over the floor: who lets go at its foot drops, and does not catch hold of it again */ drop?: boolean; surface?: Surface; /** where the irons are, for the hand: height of the lowest over the path's foot, height between two, how far from the path */ irons?: V3;
}
export interface LmFace { mat: Mat; a: V3; b: V3; c: V3; d: V3; n: V3; chart: number; /** chart-space 0..1 corners */ l: [V2, V2, V2, V2]; uv: [V2, V2, V2, V2]; /** realistic picture only (core/hd/crumble.ts): drawn as these pieces in its own plane */ cut?: FaceCut[] }
/** A part of a face in a surface of its own. at: shares of the way from a to b and from a to d. */
export interface FaceCut { mat: Mat; at: V2[]; uv: V2[]; tint: number[]; idx: number[] }
export interface Chart { o: V3; u: V3; v: V3; n: V3; w: number; h: number; tw: number; th: number; x: number; y: number; first: number; holes: [number, number, number, number][] | null; mat: Mat }
export interface ClipBox { m: Matrix4; half: V3; surface: Surface; sight: boolean; bullet: boolean; move: boolean }
export interface Marker { pos: V3; yaw: number }

const EPS = 0.004;
const AX: Record<string, { a: 0 | 1 | 2; s: 1 | -1 }> = { px: { a: 0, s: 1 }, nx: { a: 0, s: -1 }, py: { a: 1, s: 1 }, ny: { a: 1, s: -1 }, pz: { a: 2, s: 1 }, nz: { a: 2, s: -1 } };
const SIDES = Object.keys(AX);
export const rad = (d: number) => d * Math.PI / 180;

/**
 * Levels are carved out of solid space. `air` cuts a box of space, `solid` puts a box of matter back; later calls win.
 * Every boundary between the two becomes a lightmapped wall, floor or ceiling, so rooms can never leak or have gaps.
 * A doorway is just a small `air` box joining two rooms. Curved or sloped things are `detail` geometry placed in the air.
 */
export class LevelBuilder {
  /** What free geometry is collected in. The realistic view swaps in a finer one while it builds. */
  static newMesh: () => MeshBuilder = () => new MeshBuilder();
  /** lightmap samples per classic sample, and empty border round each chart: only the realistic view changes these */ scale = 1; pad = 0;
  vols: Vol[] = [];
  /** vertex-lit furniture and trim */ detail = LevelBuilder.newMesh();
  /** walls outside that the realistic picture weathers by rule (core/hd/fronts.ts) */ fronts?: Front[];
  /** lamp fixtures and anything that must not cast baked shadows */ noshadow = LevelBuilder.newMesh();
  /**
   * The outside of buildings (src/world/outside, docs/BUILDINGS.md): drawn in both pictures, never in the light bake, so it can change without a new one. Classic light comes from the wall it hangs on or from the grid (outerlight.ts).
   * `outer` throws shadows in the realistic picture, `outerFlat` is for what lies flat on a wall. `outerOn` says which vertices hang on which wall.
   */
  outer = LevelBuilder.newMesh(); outerFlat = LevelBuilder.newMesh(); outerOn: { flat: boolean; mat: Mat; from: number; to: number; ax: 0 | 2; n: 1 | -1; plane: number }[] = [];
  /** Parts of the shell that are drawn in another material, or not at all ('none'). Light, collision and sound stay. n: only faces that look this way. */ skins: { min: V3; max: V3; mat: Mat; n?: V3 }[] = [];
  /** Triangles of `detail` and `noshadow` that count for light and collision, but are not drawn: something finer stands in their place. */ unseen = new Map<string, [number, number][]>();
  lights: LightDef[] = []; doors: DoorDef[] = []; grates: GrateDef[] = []; climbs: ClimbDef[] = []; clips: ClipBox[] = [];
  marks: Record<string, Marker> = {};
  /** props kept as separate movable objects, by id */ dyn: { id: string; prop: string; pos: V3; yaw: number; o?: Record<string, unknown>; collide: boolean }[] = [];
  meshColliders: { mat: Mat; surface: Surface; tris: number[]; sight: boolean }[] = [];
  extraFaces: { mat: Mat; a: V3; b: V3; c: V3; d: V3; density: number }[] = [];
  density = 4; /** overall brightness of baked light */ exposure = 1.9; ambient: V3 = [0, 0, 0]; /** sky light seen by faces open to a `sky` volume */ sky: V3 = [0, 0, 0];
  faces: LmFace[] = []; charts: Chart[] = []; atlas = { w: 1024, h: 1 }; texels = 0;
  private defMats: VolMats = { wall: 'concrete_wall', floor: 'concrete_floor', ceil: 'concrete_wall' };
  private seed = 1;

  mats(m: VolMats) { this.defMats = { ...this.defMats, ...m }; return this; }
  /** Carve space between two corners. */
  air(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mats: VolMats = {}, o: VolOpts = {}) { return this.vol(true, x0, y0, z0, x1, y1, z1, mats, o); }
  solid(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mats: VolMats = {}, o: VolOpts = {}) { return this.vol(false, x0, y0, z0, x1, y1, z1, mats, o); }
  private vol(air: boolean, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mats: VolMats, o: VolOpts) {
    const v: Vol = { i: this.vols.length, air, min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], mats: { ...this.defMats, ...mats }, o };
    this.vols.push(v); return v;
  }

  /** Opening through a wall. (x,z) is the centre of the wall gap, `axis` the direction the wall runs, `t` how deep to cut (a bit more than the wall). */
  opening(x: number, y: number, z: number, axis: 'x' | 'z', w: number, h: number, t = 0.3, mats: VolMats = {}, o: VolOpts = {}) {
    const hx = axis === 'x' ? w / 2 : t / 2, hz = axis === 'x' ? t / 2 : w / 2;
    return this.air(x - hx, y, z - hz, x + hx, y + h, z + hz, { wall: 'painted_door', floor: 'concrete_floor', ceil: 'painted_door', ...mats }, o);
  }
  /** Doorway plus a hinged door and a frame. */
  door(id: string, x: number, y: number, z: number, axis: 'x' | 'z', o: Partial<DoorDef> & { wall?: number; frame?: Mat | null; floor?: Mat } = {}) {
    const w = o.w ?? 0.95, h = o.h ?? 2.1, wall = o.wall ?? 0.2;
    this.opening(x, y, z, axis, w, h, wall + 0.02, { wall: o.frame ?? 'painted_door', ceil: o.frame ?? 'painted_door', floor: o.floor ?? 'concrete_floor' }, { damp: 0 });
    if (o.frame !== null) {
      const f = o.frame ?? 'painted_door', d = wall + 0.06, r = axis === 'x' ? 0 : Math.PI / 2;
      this.detail.at([x, y, z], [0, r, 0], () => {
        this.detail.box(f, [0.07, h + 0.07, d], [-w / 2 - 0.02, (h + 0.07) / 2, 0]); this.detail.box(f, [0.07, h + 0.07, d], [w / 2 + 0.02, (h + 0.07) / 2, 0]);
        this.detail.box(f, [w - 0.03, 0.07, d], [0, h + 0.02, 0]);
      });
    }
    const def: DoorDef = { id, pos: [x, y, z], axis, w: w - 0.03, h: h - 0.015, t: 0.045, mat: 'door_office', hinge: 'lo', swing: 1, shut: true, guardsUse: true, ...o };
    def.w = w - 0.03; def.h = h - 0.015;
    this.doors.push(def); return def;
  }

  /** Crawlable duct along axis-aligned points (centre of the duct floor). Joints merge by themselves. */
  duct(pts: V3[], o: { size?: number; mat?: Mat; /** another one under his knees */ floor?: Mat; name?: string } = {}) {
    const s = o.size ?? 1.0, h = s / 2, m = o.mat ?? 'vent_metal';
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      this.air(Math.min(a[0], b[0]) - h, Math.min(a[1], b[1]), Math.min(a[2], b[2]) - h, Math.max(a[0], b[0]) + h, Math.max(a[1], b[1]) + s, Math.max(a[2], b[2]) + h,
        { wall: m, floor: o.floor ?? m, ceil: m }, { space: 'vent', name: o.name ?? 'vent', damp: 1, density: 5 });
      // ribs give the crawl rhythm and scale
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]), alongX = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]);
      if (Math.abs(b[1] - a[1]) < 0.01) for (let d = 1; d < L; d += 1.5) {
        const t = d / L, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, r = 0.035;
        const hx = alongX ? 0.05 : s, hz = alongX ? s : 0.05;
        this.detail.box('vent_seam', [hx, r, hz], [x, a[1] + s - r / 2, z], { tess: 2 });
        for (const q of [-1, 1]) this.detail.box('vent_seam', [alongX ? 0.05 : r, s, alongX ? r : 0.05], [x + (alongX ? 0 : q * (h - r / 2)), a[1] + s / 2, z + (alongX ? q * (h - r / 2) : 0)], { tess: 2 });
      }
    }
    return this;
  }
  /** Removable grille covering an opening. `pos` centre, `n` the side it is seen from (into the room). */
  grate(id: string, pos: V3, n: V3, size: V2 = [0.96, 0.96], mat?: Mat, flip?: boolean, out?: number, up?: boolean) { this.grates.push({ id, pos, n, size, mat, flip, out, up }); return this; }

  /** A way up hand over hand. Draw the rungs yourself, 0.55 to 0.6 m in front of the path. */
  climb(d: ClimbDef) { this.climbs.push(d); return this; }

  /** Straight flight from the bottom centre edge upwards. dir = degrees yaw of travel going UP (0 = towards -Z, 90 = towards -X). */
  stairs(x: number, y: number, z: number, dir: number, w: number, rise: number, run: number, o: { mat?: Mat; side?: Mat; riser?: Mat; surface?: Surface; solid?: boolean; steps?: number; rail?: boolean; /** false: the caller closes the sides himself */ cheeks?: boolean } = {}) {
    const n = o.steps ?? Math.max(1, Math.round(rise / 0.175)), r = rise / n, t = run / n, m = o.mat ?? 'concrete_floor', sm = o.side ?? m, b = this.detail;
    b.push([x, y, z], [0, rad(dir), 0]);
    for (let i = 0; i < n; i++) {
      const z0 = -i * t, y1 = (i + 1) * r, base = o.solid === false ? Math.max(0, y1 - r * 2.2) : 0;
      b.quad(m, [-w / 2, y1, z0 + 0.02], [w / 2, y1, z0 + 0.02], [w / 2, y1, z0 - t], [-w / 2, y1, z0 - t]);
      b.quad(o.riser ?? m, [-w / 2, y1 - r, z0], [w / 2, y1 - r, z0], [w / 2, y1, z0], [-w / 2, y1, z0], { tint: 0.86 });
      b.quad(sm, [w / 2, base, z0], [w / 2, base, z0 - t], [w / 2, y1, z0 - t], [w / 2, y1, z0]);
      b.quad(sm, [-w / 2, base, z0 - t], [-w / 2, base, z0], [-w / 2, y1, z0], [-w / 2, y1, z0 - t]);
    }
    if (o.solid === false) { const q = r * 2.2; b.quad(sm, [-w / 2, rise - q, -run], [w / 2, rise - q, -run], [w / 2, 0, 0], [-w / 2, 0, 0]); }
    if (o.solid !== false) b.quad(sm, [w / 2, 0, -run], [-w / 2, 0, -run], [-w / 2, rise, -run], [w / 2, rise, -run]);
    b.pop();
    if (o.solid === false && o.cheeks !== false) cheeks(this.outer, sm, x, y, z, dir, w, rise, run, n);
    // smooth ramp for feet
    const len = Math.hypot(rise, run), th = 0.3, a = Math.atan2(rise, run), yr = rad(dir);
    const M = new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(yr)).multiply(new Matrix4().makeTranslation(0, rise / 2 + r * 0.5, -run / 2)).multiply(new Matrix4().makeRotationX(a)).multiply(new Matrix4().makeTranslation(0, -th / 2, 0));
    this.clips.push({ m: M, half: [w / 2, th / 2, len / 2 + 0.12], surface: o.surface ?? matInfo(m).surface, sight: true, bullet: true, move: true });
    if (o.solid !== false) { const bh = Math.max(0.05, rise - rise * 0.16 / run - 0.05); this.clipBox([w, bh, 0.1], [x - Math.sin(yr) * (run - 0.05), y + bh / 2, z - Math.cos(yr) * (run - 0.05)], dir, { surface: 'concrete' }); }
    return this;
  }

  /** Invisible collision. */
  clipBox(size: V3, pos: V3, yaw = 0, o: { surface?: Surface; sight?: boolean; bullet?: boolean; move?: boolean; rot?: V3 } = {}) {
    const m = new Matrix4().makeRotationFromEuler(eul(o.rot ?? [0, rad(yaw), 0])).setPosition(pos[0], pos[1], pos[2]);
    this.clips.push({ m, half: [size[0] / 2, size[1] / 2, size[2] / 2], surface: o.surface ?? 'concrete', sight: o.sight ?? true, bullet: o.bullet ?? true, move: o.move ?? true });
    return this;
  }

  /** Place a prop from src/props. Yaw in degrees; props face +Z at yaw 0. */
  prop(name: string, x: number, y: number, z: number, yaw = 0, o?: Record<string, unknown> & { noshadow?: boolean; seed?: number }) {
    const fn = props[name]; if (!fn) { console.warn('no prop', name); return this; }
    const t = o?.noshadow ? this.noshadow : this.detail;
    t.push([x, y, z], [0, rad(yaw), 0]);
    fn(t, { seed: this.seed++, ...(o ?? {}) });
    t.pop(); return this;
  }
  /** The same, stretched along its own axes to fit a gap. It takes no number, so everything after it looks as it did. */
  propFit(name: string, x: number, y: number, z: number, yaw: number, size: [number, number, number], o: Record<string, unknown> = {}) {
    this.detail.push([x, y, z], [0, rad(yaw), 0], size); props[name](this.detail, o); this.detail.pop(); return this;
  }
  /** The same, turned about all three axes, and within whatever `detail` stands in at the moment. */
  propTurn(name: string, at: V3, rot: V3, size: V3, o: Record<string, unknown> = {}) {
    this.detail.push(at, rot, size); props[name](this.detail, o); this.detail.pop(); return this;
  }
  /** A prop that is gone, its number still taken: every prop after it looks as it did. */
  skip() { this.seed++; return this; }
  /** Prop that the mission can move, hide or break: `level.dyn[id]`. */
  dynProp(id: string, prop: string, x: number, y: number, z: number, yaw = 0, o?: Record<string, unknown>, collide = true) { this.dyn.push({ id, prop, pos: [x, y, z], yaw, o, collide }); return this; }

  /** Free geometry: whatever `fn` draws collides exactly as drawn. Use for curved walls, vaults, terrain. */
  shape(fn: (b: MeshBuilder) => void, o: { surface?: Surface; collide?: boolean; sight?: boolean } = {}) {
    const t = LevelBuilder.newMesh(); t.tess = this.detail.tess; fn(t);
    this.detail.add(t);
    if (o.collide !== false) for (const [mat, p] of t.parts) {
      const tris: number[] = []; for (const i of p.idx) tris.push(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]);
      this.meshColliders.push({ mat, surface: o.surface ?? matInfo(mat).surface, tris, sight: o.sight ?? true });
    }
    return this;
  }
  /** Geometry that throws baked shadows and stops feet and bullets as ever, but is not drawn: the outside system draws it better. The baked light stays valid. */
  hull(fn: () => void) {
    const src = [['d', this.detail], ['n', this.noshadow]] as const, was = src.map(([, m]) => new Map([...m.parts].map(([k, p]) => [k, p.idx.length]))); fn();
    src.forEach(([t, m], i) => { for (const [k, p] of m.parts) { const a = was[i].get(k) ?? 0; if (p.idx.length > a) { const key = t + k, l = this.unseen.get(key); if (l) l.push([a, p.idx.length]); else this.unseen.set(key, [[a, p.idx.length]]); } } });
    return this;
  }
  /** What of a material reaches into this box is no longer drawn, for a shaft that was led through finished steelwork. It still counts for the baked light, so that stays valid. Whole triangles go: keep them small there. */
  clear(mat: Mat, lo: V3, hi: V3) {
    const p = this.detail.parts.get(mat); if (!p) return this; const l = this.unseen.get('d' + mat) ?? [];
    for (let i = 0; i < p.idx.length; i += 3) { let P = [0, 1, 2].map((j) => p.pos.slice(p.idx[i + j] * 3, p.idx[i + j] * 3 + 3)); for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const L = s > 0 ? lo[a] : hi[a], d = (q: number[]) => (q[a] - L) * s; P = P.flatMap((q, j) => { const r = P[(j + 1) % P.length], u = d(q), v = d(r), o = u >= 0 ? [q] : []; if (u >= 0 !== v >= 0) o.push(q.map((c, e) => c + (r[e] - c) * u / (u - v))); return o; }); } if (P.length > 2 && !l.some(([x, z]) => i >= x && i < z)) l.push([i, i + 3]); }
    this.unseen.set('d' + mat, l.sort((x, y) => x[0] - y[0])); return this;
  }
  /** Triangles of a part to draw: all but the `unseen` ones. */
  seen(noshadow: boolean, mat: Mat, idx: number[]): number[] { const l = this.unseen.get((noshadow ? 'n' : 'd') + mat); if (!l) return idx; const o: number[] = []; let at = 0; for (const [a, z] of l) { for (; at < a; at++) o.push(idx[at]); at = z; } for (; at < idx.length; at++) o.push(idx[at]); return o; }
  /** A face of the shell as it is drawn: cut where another `skin` begins. */
  skinned(f: LmFace): LmFace[] {
    let out = [f]; if (!this.skins.length) return out; const a = f.n.findIndex((x) => Math.abs(x) > 0.999); if (a < 0) return out;
    for (const s of this.skins) {
      if (s.n && s.n[a] * f.n[a] <= 0) continue; if (f.a[a] < s.min[a] - 1e-3 || f.a[a] > s.max[a] + 1e-3) continue;
      out = out.flatMap((q) => {
        const cut = (e: V3): [number, number] | null => { const k = [0, 1, 2].find((i) => Math.abs(e[i] - q.a[i]) > 1e-6); if (k === undefined) return null; const t = (x: number) => (x - q.a[k]) / (e[k] - q.a[k]), p = t(s.min[k]), r = t(s.max[k]), lo = Math.max(0, Math.min(p, r)), hi = Math.min(1, Math.max(p, r)); return hi - lo > 1e-4 ? [lo, hi] : null; };
        const u = cut(q.b), v = cut(q.d); if (!u || !v) return [q]; const L: LmFace[] = [], mix = <T extends number[]>(c: T[], x: number, y: number): T => c[0].map((_, i) => (c[0][i] * (1 - x) + c[1][i] * x) * (1 - y) + (c[3][i] * (1 - x) + c[2][i] * x) * y) as T;
        const put = (x0: number, y0: number, x1: number, y1: number, mat: Mat) => { if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4) return; const g = ([[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as V2[]), P = g.map(([x, y]) => mix([q.a, q.b, q.c, q.d], x, y)), sz = matInfo(mat).size; L.push({ ...q, mat, a: P[0], b: P[1], c: P[2], d: P[3], l: g.map(([x, y]) => mix(q.l, x, y)) as LmFace['l'], uv: (mat === q.mat ? g.map(([x, y]) => mix(q.uv, x, y)) : planar(q.n, P, sz)) as LmFace['uv'] }); };
        put(0, 0, 1, v[0], q.mat); put(0, v[1], 1, 1, q.mat); put(0, v[0], u[0], v[1], q.mat); put(u[1], v[0], 1, v[1], q.mat); if (s.mat !== 'none') put(u[0], v[0], u[1], v[1], s.mat); return L;
      });
    }
    return out;
  }
  /** Lightmapped free quad (counter-clockwise from the front), with collision. For ramps, sloped roofs, terrain. */
  face(mat: Mat, a: V3, b: V3, c: V3, d: V3, o: { density?: number; collide?: boolean } = {}) {
    this.extraFaces.push({ mat, a, b, c, d, density: o.density ?? this.density });
    if (o.collide !== false) this.meshColliders.push({ mat, surface: matInfo(mat).surface, tris: [...a, ...b, ...c, ...a, ...c, ...d], sight: true });
    return this;
  }

  light(d: Partial<LightDef> & { pos: V3 }) {
    const l: LightDef = { id: d.id ?? 'l' + this.lights.length, type: 'point', color: [1, 0.86, 0.66], power: 5, radius: 0.08, on: true, breakable: true, hitR: 0.3, ...d };
    this.lights.push(l); return l;
  }
  /** Common fittings: light plus fixture in one call. `y` is the ceiling height (or mounting height for wall lamps). */
  lamp(kind: 'fluoro' | 'batten' | 'bulb' | 'cage' | 'sconce' | 'street' | 'flood' | 'desk' | 'banker' | 'table' | 'exit' | 'emergency' | 'chandelier' | 'candle' | 'lantern', x: number, y: number, z: number, o: Partial<LightDef> & { yaw?: number; prop?: string; po?: Record<string, unknown> } = {}) {
    const yaw = o.yaw ?? 0, f = rad(yaw), fx = Math.sin(f), fz = Math.cos(f);
    const K: Record<string, { prop: string; at: V3; c: V3; p: number; type?: LightDef['type']; size?: V2; dir?: V3; angle?: number; r?: number; hitR?: number; wall?: boolean }> = {
      fluoro: { prop: 'fluoro_ceiling', at: [0, -0.06, 0], c: [0.86, 0.96, 1], p: 9, type: 'area', size: [1.1, 0.28], hitR: 0.6 },
      batten: { prop: 'fluoro_batten', at: [0, -0.14, 0], c: [0.84, 1, 0.94], p: 8, type: 'area', size: [1.15, 0.1], hitR: 0.6 },
      bulb: { prop: 'bulb_bare', at: [0, -0.5, 0], c: [1, 0.78, 0.5], p: 6, r: 0.05 },
      cage: { prop: 'bulb_cage', at: [0, -0.18, 0], c: [1, 0.82, 0.56], p: 6, r: 0.06 },
      sconce: { prop: 'sconce', at: [0, 0.12, 0.2], c: [1, 0.74, 0.44], p: 3.4, r: 0.06, wall: true },
      street: { prop: 'street_lamp', at: [0, 4.3, 0.9], c: [1, 0.7, 0.36], p: 26, type: 'spot', dir: [0, -1, 0], angle: 74, r: 0.15 },
      flood: { prop: 'flood', at: [0, 0, 0.25], c: [0.95, 0.98, 1], p: 40, type: 'spot', dir: [0, -0.7, 1], angle: 48, r: 0.12, wall: true },
      desk: { prop: 'lamp_desk', at: [0, 0.38, 0.1], c: [1, 0.8, 0.52], p: 1.8, type: 'spot', dir: [0, -1, 0.15], angle: 72, r: 0.05 },
      banker: { prop: 'lamp_green_banker', at: [0, 0.3, 0], c: [1, 0.86, 0.5], p: 1.5, type: 'spot', dir: [0, -1, 0], angle: 78, r: 0.05 },
      table: { prop: 'table_lamp', at: [0, 0.42, 0], c: [1, 0.76, 0.46], p: 1.8, r: 0.1 },
      exit: { prop: 'exit_sign', at: [0, 0, 0.15], c: [0.2, 1, 0.45], p: 0.5, r: 0.1, wall: true },
      emergency: { prop: 'emergency_light', at: [0, 0, 0.15], c: [1, 0.25, 0.14], p: 1.5, r: 0.06, wall: true },
      chandelier: { prop: 'chandelier', at: [0, -1.0, 0], c: [1, 0.76, 0.45], p: 9, r: 0.35, hitR: 0.6 },
      candle: { prop: 'candle_stand', at: [0, 1.35, 0], c: [1, 0.62, 0.28], p: 1.1, r: 0.05 },
      lantern: { prop: 'lantern', at: [0, 0.2, 0], c: [1, 0.66, 0.32], p: 1.6, r: 0.05 },
    };
    const k = K[kind], p: V3 = [x + k.at[0] * fz + k.at[2] * fx, y + k.at[1], z - k.at[0] * fx + k.at[2] * fz];
    const dir = o.dir ?? (k.dir ? [k.dir[0] * fz + k.dir[2] * fx, k.dir[1], -k.dir[0] * fx + k.dir[2] * fz] as V3 : undefined);
    const { yaw: _y, prop, po, ...rest } = o;
    const size = k.size && Math.abs(fx) > 0.7 ? [k.size[1], k.size[0]] as V2 : k.size;
    return this.light({ type: k.type ?? 'point', color: k.c, power: k.p, radius: k.r ?? 0.1, size, angle: k.angle, hitR: k.hitR ?? 0.25, ...rest, dir, pos: p, fixture: { prop: prop ?? k.prop, pos: [x, y, z], yaw, o: po } });
  }

  mark(name: string, x: number, y: number, z: number, yaw = 0) { this.marks[name] = { pos: [x, y, z], yaw: rad(yaw) }; return this; }

  /** Is this point in air? */
  isAir(p: V3): boolean { for (let i = this.vols.length - 1; i >= 0; i--) { const v = this.vols[i]; if (inside(v, p)) return v.air; } return false; }
/** realistic picture only: where scenery outside every room reads the baked light, which otherwise finds nothing there and stays black */ litAt?: (p: V3) => V3 | null;
  volAt(p: V3): Vol | null {
    for (let i = this.vols.length - 1; i >= 0; i--) if (inside(this.vols[i], p)) return this.vols[i].air ? this.vols[i] : null;
    return null;
  }

  /** Turn volumes into faces and lay out the lightmap. Deterministic: the offline baker and the game call the same code. */
  finish() {
    for (const v of this.vols) for (const s of SIDES) this.volFace(v, s);
    for (const f of this.extraFaces) this.addChart(f.mat, f.a, sub(f.b, f.a), sub(f.d, f.a), f.density, [[0, 0, 1, 1]], [f.a, f.b, f.c, f.d]);
    this.pack();
    return this;
  }

  private volFace(v: Vol, side: string) {
    const { a, s } = AX[side], u = ((a + 1) % 3) as 0 | 1 | 2, w = ((a + 2) % 3) as 0 | 1 | 2;
    const plane = s > 0 ? v.max[a] : v.min[a], u0 = v.min[u], u1 = v.max[u], w0 = v.min[w], w1 = v.max[w];
    const key = side === 'py' ? (v.air ? 'ceil' : 'floor') : side === 'ny' ? (v.air ? 'floor' : 'ceil') : side as keyof VolMats;
    const mat = v.mats[key as keyof VolMats] ?? v.mats.wall!;
    const near = this.vols.filter((q) => q !== v && q.min[a] <= plane + EPS * 2 && q.max[a] >= plane - EPS * 2 && q.min[u] < u1 - 1e-6 && q.max[u] > u0 + 1e-6 && q.min[w] < w1 - 1e-6 && q.max[w] > w0 + 1e-6);
    const cuts = (lo: number, hi: number, ax: 0 | 1 | 2) => { const c = [lo, hi]; for (const q of near) { for (const e of [q.min[ax], q.max[ax]]) if (e > lo + 1e-5 && e < hi - 1e-5) c.push(e); } c.sort((x, y) => x - y); return c.filter((x, i) => !i || x - c[i - 1] > 1e-5); };
    const cu = cuts(u0, u1, u), cw = cuts(w0, w1, w), nu = cu.length - 1, nw = cw.length - 1, on = new Uint8Array(nu * nw);
    const all = near.concat(v).sort((x, y) => y.i - x.i);
    const test = (p: V3) => { for (const q of all) if (inside(q, p)) return q.air; return this.farAir(p, all); };
    let any = false;
    for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) {
      const p: V3 = [0, 0, 0]; p[u] = (cu[i] + cu[i + 1]) / 2; p[w] = (cw[j] + cw[j + 1]) / 2;
      p[a] = plane - s * EPS; const inn = test(p); p[a] = plane + s * EPS; const out = test(p);
      if (v.air ? !(inn && !out) : !(!inn && out)) continue;
      // a later volume sharing this very face owns it
      p[a] = plane;
      if (near.some((q) => q.i > v.i && (Math.abs(q.min[a] - plane) < 1e-5 || Math.abs(q.max[a] - plane) < 1e-5) && p[u] > q.min[u] && p[u] < q.max[u] && p[w] > q.min[w] && p[w] < q.max[w] && q.air === v.air && ((q.max[a] - plane > 1e-5) === (v.max[a] - plane > 1e-5)))) continue;
      on[j * nu + i] = 1; any = true;
    }
    if (!any || mat === 'none') return;
    // greedy merge of cells into rectangles
    const rects: [number, number, number, number][] = [];
    for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) {
      if (!on[j * nu + i]) continue;
      let i1 = i; while (i1 + 1 < nu && on[j * nu + i1 + 1]) i1++;
      let j1 = j; for (;;) { if (j1 + 1 >= nw) break; let ok = true; for (let k = i; k <= i1; k++) if (!on[(j1 + 1) * nu + k]) { ok = false; break; } if (!ok) break; j1++; }
      for (let y = j; y <= j1; y++) for (let x = i; x <= i1; x++) on[y * nu + x] = 0;
      rects.push([cu[i], cw[j], cu[i1 + 1], cw[j1 + 1]]);
    }
    const U0 = Math.min(...rects.map((r) => r[0])), W0 = Math.min(...rects.map((r) => r[1])), U1 = Math.max(...rects.map((r) => r[2])), W1 = Math.max(...rects.map((r) => r[3]));
    // orientation: normal points into the air
    const nd = v.air ? -s : s;
    const o: V3 = [0, 0, 0], du: V3 = [0, 0, 0], dv: V3 = [0, 0, 0]; o[a] = plane; o[w] = W0; dv[w] = W1 - W0;
    if (nd > 0) { o[u] = U0; du[u] = U1 - U0; } else { o[u] = U1; du[u] = U0 - U1; }
    const pr = rects.map((r) => { const f = (x: number) => (x - U0) / (U1 - U0), g = (y: number) => (y - W0) / (W1 - W0); return (nd > 0 ? [f(r[0]), g(r[1]), f(r[2]), g(r[3])] : [1 - f(r[2]), g(r[1]), 1 - f(r[0]), g(r[3])]) as [number, number, number, number]; });
    this.addChart(mat, o, du, dv, v.o.density ?? this.density, pr);
  }
  private farAir(p: V3, _known: Vol[]) { return this.isAir(p); }

  private addChart(mat: Mat, o: V3, u: V3, v: V3, density: number, rects: [number, number, number, number][], corners?: [V3, V3, V3, V3]) {
    const w = Math.hypot(...u), h = Math.hypot(...v), n = norm(cross(u, v)), ci = this.charts.length;
    const lim = (x: number) => Math.max(2, Math.min(510 * this.scale, Math.ceil(x * density * this.scale) + 1));
    this.charts.push({ o, u, v, n, w, h, tw: lim(w), th: lim(h), x: 0, y: 0, first: 0, holes: rects.length === 1 && rects[0].join() === '0,0,1,1' ? null : rects, mat });
    const s = matInfo(mat).size, up = Math.abs(n[1]) > 0.7;
    const P = (a: number, b: number): V3 => corners ? [0, 1, 2].map((i) => (corners[0][i] * (1 - a) + corners[1][i] * a) * (1 - b) + (corners[3][i] * (1 - a) + corners[2][i] * a) * b) as V3 : [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b];
    const T = (p: V3): V2 => up ? [p[0] / s, -p[2] / s] : Math.abs(n[0]) > Math.abs(n[2]) ? [(n[0] > 0 ? -p[2] : p[2]) / s, p[1] / s] : [(n[2] > 0 ? p[0] : -p[0]) / s, p[1] / s];
    const step = 2.0; // keeps affine warping gentle
    for (const r of rects) {
      const nu = Math.max(1, Math.ceil((r[2] - r[0]) * w / step)), nv = Math.max(1, Math.ceil((r[3] - r[1]) * h / step));
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a0 = r[0] + (r[2] - r[0]) * i / nu, a1 = r[0] + (r[2] - r[0]) * (i + 1) / nu, b0 = r[1] + (r[3] - r[1]) * j / nv, b1 = r[1] + (r[3] - r[1]) * (j + 1) / nv;
        const q = [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)] as [V3, V3, V3, V3];
        this.faces.push({ mat, a: q[0], b: q[1], c: q[2], d: q[3], n: corners ? norm(cross(sub(q[1], q[0]), sub(q[3], q[0]))) : n, chart: ci, l: [[a0, b0], [a1, b0], [a1, b1], [a0, b1]], uv: [T(q[0]), T(q[1]), T(q[2]), T(q[3])] });
      }
    }
  }

  private twice: Set<number> | null = null;
  /** Faces lying exactly under a later one: the floor of a room on the top of its slab. Both keep their place in the baked light, but only one is drawn, or the two would fight. */
  doubled(): Set<number> {
    if (this.twice) return this.twice; const out = this.twice = new Set<number>(), flat = new Map<string, { i: number; lo: V2; hi: V2; chart: number }[]>();
    const cell = (x: number) => Math.floor(x / 4), box = (f: LmFace, a: number) => { const [u, w] = [0, 1, 2].filter((k) => k !== a), P = [f.a, f.b, f.c, f.d]; return { lo: [Math.min(...P.map((p) => p[u])), Math.min(...P.map((p) => p[w]))] as V2, hi: [Math.max(...P.map((p) => p[u])), Math.max(...P.map((p) => p[w]))] as V2 }; };
    const axis = (f: LmFace) => { const a = f.n.findIndex((x) => Math.abs(x) > 0.9999); return a >= 0 && [f.b, f.c, f.d].every((p) => Math.abs(p[a] - f.a[a]) < 1e-5) ? a : -1; }, key = (f: LmFace, a: number, x: number, y: number) => `${a}${f.n[a] > 0 ? '+' : '-'}${Math.round(f.a[a] * 1e4)}|${x}|${y}`;
    this.faces.forEach((f, i) => { const a = axis(f); if (a < 0) return; const q = { i, chart: f.chart, ...box(f, a) }; for (let x = cell(q.lo[0]); x <= cell(q.hi[0]); x++) for (let y = cell(q.lo[1]); y <= cell(q.hi[1]); y++) { const k = key(f, a, x, y), l = flat.get(k); if (l) l.push(q); else flat.set(k, [q]); } });
    const at = [0.002, 0.25, 0.5, 0.75, 0.998];
    // first what a later face covers, then what any face still drawn covers: a door sill on a slab
    for (const any of [false, true]) this.faces.forEach((f, i) => { const a = axis(f); if (a < 0 || out.has(i)) return; const q = box(f, a); for (const s of at) for (const t of at) { const x = q.lo[0] + (q.hi[0] - q.lo[0]) * s, y = q.lo[1] + (q.hi[1] - q.lo[1]) * t; if (!flat.get(key(f, a, cell(x), cell(y)))?.some((o) => (any ? o.chart !== f.chart && !out.has(o.i) : o.chart > f.chart) && x >= o.lo[0] && x <= o.hi[0] && y >= o.lo[1] && y <= o.hi[1])) return; } out.add(i); });
    return out;
  }

  private pack() {
    const P = this.pad * 2, area = this.charts.reduce((s, c) => s + (c.tw + P) * (c.th + P), 0), W = area > 5e6 ? 4096 : area > 1.6e6 ? 2048 : 1024;
    const order = this.charts.map((_, i) => i).sort((a, b) => this.charts[b].th - this.charts[a].th || this.charts[b].tw - this.charts[a].tw || a - b);
    // shelves
    const shelves: { y: number; h: number; x: number }[] = []; let H = 0;
    for (const i of order) {
      const c = this.charts[i]; let s = shelves.find((q) => q.h >= c.th + P && q.x + c.tw + P <= W && q.h <= (c.th + P) * 1.5 + 2);
      if (!s) { s = { y: H, h: c.th + P, x: 0 }; H += c.th + P; shelves.push(s); }
      c.x = s.x + this.pad; c.y = s.y + this.pad; s.x += c.tw + P;
    }
    this.atlas = { w: W, h: Math.max(1, Math.ceil(H / 64) * 64) };
    let f = 0; for (const c of this.charts) { c.first = f; f += c.tw * c.th; } this.texels = f;
  }
  /** World position of texel (i,j) of a chart, kept slightly inside the edges. */
  texelPos(c: Chart, i: number, j: number, out: Vector3) {
    const iu = Math.min(0.05 / c.w, 0.4), iv = Math.min(0.05 / c.h, 0.4);
    const a = Math.min(1 - iu, Math.max(iu, i / (c.tw - 1))), b = Math.min(1 - iv, Math.max(iv, j / (c.th - 1)));
    return out.set(c.o[0] + c.u[0] * a + c.v[0] * b, c.o[1] + c.u[1] * a + c.v[1] * b, c.o[2] + c.u[2] * a + c.v[2] * b);
  }
}
export function inside(v: { min: V3; max: V3 }, p: V3) { return p[0] > v.min[0] && p[0] < v.max[0] && p[1] > v.min[1] && p[1] < v.max[1] && p[2] > v.min[2] && p[2] < v.max[2]; }
import { Euler } from 'three';
function eul(r: V3) { return new Euler(r[0], r[1], r[2], 'YXZ'); }
