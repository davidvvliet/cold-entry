import { Matrix4, Vector3, Matrix3, Euler, Quaternion } from 'three';
import materials from './materials.json';

export type V3 = [number, number, number];
export type V2 = [number, number];
export type Surface = 'concrete' | 'tile' | 'wood' | 'carpet' | 'metal' | 'snow' | 'stone' | 'grass' | 'gravel' | 'glass' | 'fabric' | 'dirt' | 'water' | 'ice' | 'flesh';
export interface MatInfo { size: number; surface: Surface; alpha?: boolean }
const table = materials as unknown as Record<string, MatInfo>;
export function matInfo(name: string): MatInfo {
  return table[name.split('#')[0]] ?? { size: 1, surface: 'concrete' };
}

/** Has the classic picture a file of this name? */
export const inClassic = (name: string) => name in table;

/**
 * A material key is a texture name plus optional flags after '#':
 *   'desk_wood'            lit
 *   'crt_static#glow'      full bright
 *   'glass_dirty#blend'    alpha blended
 *   'chain_link#two'       double sided (alpha-tested when the texture has alpha)
 */
export type Mat = string;
export type FaceMats = Mat | { px?: Mat; nx?: Mat; py?: Mat; ny?: Mat; pz?: Mat; nz?: Mat; all?: Mat };

/** Triangle soup for one material key. */
export class Part {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; tint: number[] = []; idx: number[] = [];
}

export interface QuadOpts { uv?: [V2, V2, V2, V2]; tint?: number; tess?: number; normal?: V3; twoTone?: number }
export interface BoxOpts {
  rot?: V3; /** 'world': tile at the texture's real size. 'fit': whole texture on every face. */ uv?: 'world' | 'fit';
  tint?: number; skip?: string; tess?: number; /** chamfer in metres; catches light on edges */ bevel?: number;
}
export interface Collider { m: Matrix4; half: V3; surface: Surface; sight: boolean; bullet: boolean; move: boolean }

const _v = new Vector3(), _n = new Vector3(), _q = new Quaternion(), _e = new Euler(), _nm = new Matrix3();

/** Collects low-poly geometry per material. No DOM, so it also runs in the offline baker. */
export class MeshBuilder {
  parts = new Map<Mat, Part>();
  colliders: Collider[] = [];
  private stack: Matrix4[] = [new Matrix4()];
  /** Longest allowed quad edge for vertex-lit geometry; big faces are split so baked vertex light has detail. */
  tess = 0.8;
  /** Set by the realistic view's builder: prop code that lays out its own grids may use more segments. */
  fine = false;
  /** Set by the realistic view when it asks which props a prop is made of (hd/pieces.ts): true if the prop is taken over and not to be drawn here. */
  child?: (fn: (b: MeshBuilder, o?: any) => void, o: Record<string, unknown>) => boolean;

  get m() { return this.stack[this.stack.length - 1]; }
  push(pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 | number = 1) {
    const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
    const t = new Matrix4().compose(new Vector3(...pos), new Quaternion().setFromEuler(new Euler(rot[0], rot[1], rot[2], 'YXZ')), new Vector3(s[0], s[1], s[2]));
    this.stack.push(new Matrix4().multiplyMatrices(this.m, t));
    return this;
  }
  pop() { this.stack.pop(); return this; }
  at(pos: V3, rot: V3, fn: () => void) { this.push(pos, rot); fn(); this.pop(); return this; }

  part(mat: Mat) { let p = this.parts.get(mat); if (!p) this.parts.set(mat, (p = new Part())); return p; }

  vert(p: Part, pos: V3, nor: V3, uv: V2, tint = 1) {
    _v.set(pos[0], pos[1], pos[2]).applyMatrix4(this.m);
    _n.set(nor[0], nor[1], nor[2]).applyMatrix3(_nm.getNormalMatrix(this.m)).normalize();
    p.pos.push(_v.x, _v.y, _v.z); p.nor.push(_n.x, _n.y, _n.z); p.uv.push(uv[0], uv[1]); p.tint.push(tint);
    return p.pos.length / 3 - 1;
  }

  /** Counter-clockwise seen from the front. */
  quad(mat: Mat, a: V3, b: V3, c: V3, d: V3, o: QuadOpts = {}) {
    const p = this.part(mat);
    let n = o.normal;
    const ab = sub(b, a), ad = sub(d, a), bc = sub(c, b);
    if (!n) { n = norm(cross(ab, ad)); if (len(cross(ab, ad)) < 1e-9) n = norm(cross(bc, sub(d, c))); }
    const s = matInfo(mat).size;
    const lu = (len(ab) + len(sub(c, d))) / 2, lv = (len(ad) + len(bc)) / 2;
    const uv: [V2, V2, V2, V2] = o.uv ?? [[0, 0], [lu / s, 0], [lu / s, lv / s], [0, lv / s]];
    const t = o.tess ?? this.tess;
    const nu = Math.max(1, Math.min(48, Math.ceil(lu / t - 1e-4))), nv = Math.max(1, Math.min(48, Math.ceil(lv / t - 1e-4)));
    const base: number[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      base.push(this.vert(p, bil(a, b, c, d, u, v) as V3, n, bil2(uv, u, v), (o.tint ?? 1)));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const k = j * (nu + 1) + i;
      p.idx.push(base[k], base[k + 1], base[k + nu + 2], base[k], base[k + nu + 2], base[k + nu + 1]);
    }
    return this;
  }

  tri(mat: Mat, a: V3, b: V3, c: V3, o: { uv?: [V2, V2, V2]; tint?: number; normals?: [V3, V3, V3] } = {}) {
    const p = this.part(mat), s = matInfo(mat).size, n = norm(cross(sub(b, a), sub(c, a)));
    const uv = o.uv ?? planar(n, [a, b, c], s) as [V2, V2, V2];
    const i = [a, b, c].map((q, k) => this.vert(p, q, o.normals?.[k] ?? n, uv[k], o.tint ?? 1));
    p.idx.push(i[0], i[1], i[2]);
    return this;
  }

  /** Convex polygon, counter-clockwise from the front. */
  poly(mat: Mat, pts: V3[], o: { uv?: V2[]; tint?: number } = {}) {
    const p = this.part(mat), s = matInfo(mat).size;
    const n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    const uv = o.uv ?? planar(n, pts, s);
    const i = pts.map((q, k) => this.vert(p, q, n, uv[k], o.tint ?? 1));
    for (let k = 1; k < i.length - 1; k++) p.idx.push(i[0], i[k], i[k + 1]);
    return this;
  }

  /** `pos` is the centre. `size` is the full extent. */
  box(mat: FaceMats, size: V3, pos: V3 = [0, 0, 0], o: BoxOpts = {}) {
    this.push(pos, o.rot ?? [0, 0, 0]);
    const [x, y, z] = [size[0] / 2, size[1] / 2, size[2] / 2];
    const f = (k: 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz') => typeof mat === 'string' ? mat : mat[k] ?? mat.all;
    const skip = o.skip ?? '';
    const b = Math.min(o.bevel ?? 0, x * 0.45, y * 0.45, z * 0.45);
    const fit: [V2, V2, V2, V2] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const go = (k: 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz', a: V3, bb: V3, c: V3, d: V3) => {
      const mt = f(k); if (!mt || skip.includes(k)) return;
      this.quad(mt, a, bb, c, d, { uv: o.uv === 'fit' ? fit : undefined, tint: o.tint, tess: o.tess });
    };
    const X = x - b, Y = y - b, Z = z - b;
    go('pz', [-X, -Y, z], [X, -Y, z], [X, Y, z], [-X, Y, z]);
    go('nz', [X, -Y, -z], [-X, -Y, -z], [-X, Y, -z], [X, Y, -z]);
    go('px', [x, -Y, Z], [x, -Y, -Z], [x, Y, -Z], [x, Y, Z]);
    go('nx', [-x, -Y, -Z], [-x, -Y, Z], [-x, Y, Z], [-x, Y, -Z]);
    go('py', [-X, y, Z], [X, y, Z], [X, y, -Z], [-X, y, -Z]);
    go('ny', [-X, -y, -Z], [X, -y, -Z], [X, -y, Z], [-X, -y, Z]);
    if (b > 0) {
      const e = f('py') ?? f('pz') ?? f('px'); 
      if (e) {
        const t = (o.tint ?? 1) * 1.12, q = (a: V3, bb: V3, c: V3, d: V3) => this.quad(e, a, bb, c, d, { tint: t, tess: o.tess });
        for (const s of [1, -1]) {
          q([-X * s, Y, z * s], [X * s, Y, z * s], [X * s, y, Z * s], [-X * s, y, Z * s]);
          q([x * s, Y, Z * s], [x * s, Y, -Z * s], [X * s, y, -Z * s], [X * s, y, Z * s]);
          q([X * s, -Y, z * s], [x * s, -Y, Z * s], [x * s, Y, Z * s], [X * s, Y, z * s]);
          q([-x * s, -Y, Z * s], [-X * s, -Y, z * s], [-X * s, Y, z * s], [-x * s, Y, Z * s]);
          if (!skip.includes('ny')) {
            q([-X * s, -y, Z * s], [X * s, -y, Z * s], [X * s, -Y, z * s], [-X * s, -Y, z * s]);
            q([X * s, -y, Z * s], [X * s, -y, -Z * s], [x * s, -Y, -Z * s], [x * s, -Y, Z * s]);
          }
          this.tri(e, [X * s, Y, z * s], [x * s, Y, Z * s], [X * s, y, Z * s], { tint: t });
          this.tri(e, [-x * s, Y, Z * s], [-X * s, Y, z * s], [-X * s, y, Z * s], { tint: t });
        }
      }
    }
    this.pop();
    return this;
  }

  /** Vertical cylinder/cone, centred on `pos`. r0 is the bottom radius, r1 the top. */
  cyl(mat: Mat, r0: number, r1: number, h: number, pos: V3 = [0, 0, 0], o: { seg?: number; caps?: boolean | 'top' | 'bottom'; capMat?: Mat; rot?: V3; tint?: number; flat?: boolean; uv?: 'world' | 'fit'; inside?: boolean; arc?: number; tess?: number } = {}) {
    this.push(pos, o.rot ?? [0, 0, 0]);
    this.lathe(mat, [[r0, -h / 2], [r1, h / 2]], [0, 0, 0], { seg: o.seg, tint: o.tint, flat: o.flat, uv: o.uv, inside: o.inside, arc: o.arc, tess: o.tess });
    const seg = o.seg ?? 10, caps = o.caps ?? true, cm = o.capMat ?? mat;
    if (caps && !o.inside) {
      const ring = (r: number, y: number, up: boolean) => {
        const pts: V3[] = [];
        for (let i = 0; i < seg; i++) { const a = (up ? -1 : 1) * i / seg * Math.PI * 2; pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
        const uv = o.uv === 'fit' ? pts.map((q) => [0.5 + q[0] / r / 2, 0.5 + q[2] / r / 2] as V2) : undefined;
        this.poly(cm, pts, { tint: o.tint, uv });
      };
      if (caps !== 'bottom' && r1 > 1e-4) ring(r1, h / 2, true);
      if (caps !== 'top' && r0 > 1e-4) ring(r0, -h / 2, false);
    }
    this.pop();
    return this;
  }

  /** Surface of revolution round Y. `profile` is [radius, y] from bottom to top. */
  lathe(mat: Mat, profile: V2[], pos: V3 = [0, 0, 0], o: { seg?: number; tint?: number; flat?: boolean; uv?: 'world' | 'fit'; inside?: boolean; arc?: number; rot?: V3; tess?: number } = {}) {
    this.push(pos, o.rot ?? [0, 0, 0]);
    const p = this.part(mat), s = matInfo(mat).size, seg = o.seg ?? 10, arc = o.arc ?? Math.PI * 2;
    // split tall spans for vertex light
    const pr: V2[] = [profile[0]];
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1], b = profile[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / (o.tess ?? this.tess * 1.2)));
      for (let k = 1; k <= n; k++) pr.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    const rmax = Math.max(...pr.map((q) => q[0])), per = Math.max(1, Math.round(rmax * arc / s));
    let v = 0;
    for (let i = 1; i < pr.length; i++) {
      const a = pr[i - 1], b = pr[i], dr = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dr, dy) || 1e-6;
      const nr = dy / L, ny = -dr / L, sg = o.inside ? -1 : 1, v1 = v + L / s;
      for (let k = 0; k < seg; k++) {
        const a0 = -k / seg * arc, a1 = -(k + 1) / seg * arc, am = (a0 + a1) / 2;
        const P = (r: number, y: number, t: number): V3 => [Math.cos(t) * r, y, Math.sin(t) * r];
        const N = (t: number): V3 => { const q = o.flat ? am : t; return [Math.cos(q) * nr * sg, ny * sg, Math.sin(q) * nr * sg]; };
        const fu = o.uv === 'fit';
        const u0 = fu ? k / seg : k / seg * per, u1 = fu ? (k + 1) / seg : (k + 1) / seg * per;
        const va = fu ? (i - 1) / (pr.length - 1) : v, vb = fu ? i / (pr.length - 1) : v1;
        const q = [this.vert(p, P(a[0], a[1], a0), N(a0), [u0, va], o.tint), this.vert(p, P(a[0], a[1], a1), N(a1), [u1, va], o.tint),
          this.vert(p, P(b[0], b[1], a1), N(a1), [u1, vb], o.tint), this.vert(p, P(b[0], b[1], a0), N(a0), [u0, vb], o.tint)];
        if (o.inside) p.idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); else p.idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      }
      v = v1;
    }
    this.pop();
    return this;
  }

  sphere(mat: Mat, r: number | V3, pos: V3 = [0, 0, 0], o: { seg?: number; rings?: number; tint?: number; rot?: V3 } = {}) {
    const rr: V3 = typeof r === 'number' ? [r, r, r] : r, n = o.rings ?? 6;
    this.push(pos, o.rot ?? [0, 0, 0], rr);
    const pr: V2[] = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; pr.push([Math.max(0.0001, Math.cos(a)), Math.sin(a)]); }
    this.lathe(mat, pr, [0, 0, 0], { seg: o.seg ?? 8, tint: o.tint, tess: 9 });
    this.pop();
    return this;
  }

  /** Round tube along a polyline. */
  tube(mat: Mat, path: V3[], r: number | number[], o: { seg?: number; tint?: number; caps?: boolean } = {}) {
    const seg = o.seg ?? 6, s = matInfo(mat).size, p = this.part(mat), rings: number[][] = [];
    let up: V3 = [0, 1, 0], v = 0;
    for (let i = 0; i < path.length; i++) {
      const t = norm(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
      if (Math.abs(dot(up, t)) > 0.95) up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const x = norm(cross(up, t)), y = cross(t, x); up = y;
      if (i) v += len(sub(path[i], path[i - 1])) / s;
      const R = typeof r === 'number' ? r : r[i], ring: number[] = [];
      for (let k = 0; k <= seg; k++) {
        const a = k / seg * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
        const n: V3 = [x[0] * c + y[0] * sn, x[1] * c + y[1] * sn, x[2] * c + y[2] * sn];
        ring.push(this.vert(p, [path[i][0] + n[0] * R, path[i][1] + n[1] * R, path[i][2] + n[2] * R], n, [k / seg * Math.max(1, Math.round(R * 6.28 / s)), v], o.tint));
      }
      rings.push(ring);
    }
    for (let i = 1; i < rings.length; i++) for (let k = 0; k < seg; k++) {
      const a = rings[i - 1][k], b = rings[i - 1][k + 1], c = rings[i][k + 1], d = rings[i][k];
      p.idx.push(a, b, c, a, c, d);
    }
    return this;
  }

  /** Extrude a counter-clockwise XY outline along Z, centred on z = 0. Concave outlines are allowed (ear clipping). */
  extrude(mat: Mat, outline: V2[], depth: number, pos: V3 = [0, 0, 0], o: { rot?: V3; tint?: number; sideMat?: Mat; caps?: boolean } = {}) {
    this.push(pos, o.rot ?? [0, 0, 0]);
    const z = depth / 2, n = outline.length, sm = o.sideMat ?? mat;
    if (o.caps !== false) for (const t of earclip(outline)) {
      const q = t.map((i) => outline[i]);
      this.tri(mat, [q[0][0], q[0][1], z], [q[1][0], q[1][1], z], [q[2][0], q[2][1], z], { tint: o.tint });
      this.tri(mat, [q[2][0], q[2][1], -z], [q[1][0], q[1][1], -z], [q[0][0], q[0][1], -z], { tint: o.tint });
    }
    for (let i = 0; i < n; i++) {
      const a = outline[i], b = outline[(i + 1) % n];
      this.quad(sm, [a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z], { tint: o.tint });
    }
    this.pop();
    return this;
  }

  /** Simplified collision for a prop. Render geometry never collides by itself. */
  collide(size: V3, pos: V3, o: { rot?: V3; surface?: Surface; sight?: boolean; bullet?: boolean; move?: boolean } = {}) {
    this.push(pos, o.rot ?? [0, 0, 0]);
    this.colliders.push({ m: this.m.clone(), half: [size[0] / 2, size[1] / 2, size[2] / 2], surface: o.surface ?? 'wood', sight: o.sight ?? true, bullet: o.bullet ?? true, move: o.move ?? true });
    this.pop();
    return this;
  }

  /** Copy another builder in at a transform. */
  add(other: MeshBuilder, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 | number = 1) {
    this.push(pos, rot, scale);
    const nm = new Matrix3().getNormalMatrix(this.m), M = this.m;
    for (const [mat, q] of other.parts) {
      const p = this.part(mat), base = p.pos.length / 3;
      for (let i = 0; i < q.pos.length; i += 3) {
        _v.set(q.pos[i], q.pos[i + 1], q.pos[i + 2]).applyMatrix4(M); p.pos.push(_v.x, _v.y, _v.z);
        _n.set(q.nor[i], q.nor[i + 1], q.nor[i + 2]).applyMatrix3(nm).normalize(); p.nor.push(_n.x, _n.y, _n.z);
      }
      for (const u of q.uv) p.uv.push(u);
      for (const t of q.tint) p.tint.push(t);
      for (const i of q.idx) p.idx.push(i + base);
    }
    for (const c of other.colliders) this.colliders.push({ ...c, m: new Matrix4().multiplyMatrices(M, c.m) });
    this.pop();
    return this;
  }
}

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const bil = (a: V3, b: V3, c: V3, d: V3, u: number, v: number) => [0, 1, 2].map((i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v);
const bil2 = (q: [V2, V2, V2, V2], u: number, v: number) => [0, 1].map((i) => (q[0][i] * (1 - u) + q[1][i] * u) * (1 - v) + (q[3][i] * (1 - u) + q[2][i] * u) * v) as V2;
export function planar(n: V3, pts: V3[], s: number): V2[] {
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
  return pts.map((p) => (ay >= ax && ay >= az ? [p[0] / s, -p[2] / s] : ax >= az ? [(n[0] > 0 ? -p[2] : p[2]) / s, p[1] / s] : [(n[2] > 0 ? p[0] : -p[0]) / s, p[1] / s]) as V2);
}
function earclip(p: V2[]): [number, number, number][] {
  const id = p.map((_, i) => i), out: [number, number, number][] = [];
  const area = (a: V2, b: V2, c: V2) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  let guard = 999;
  while (id.length > 3 && guard--) {
    let cut = false;
    for (let i = 0; i < id.length; i++) {
      const a = id[(i + id.length - 1) % id.length], b = id[i], c = id[(i + 1) % id.length];
      if (area(p[a], p[b], p[c]) <= 1e-12) continue;
      if (id.some((k) => k !== a && k !== b && k !== c && area(p[a], p[b], p[k]) >= 0 && area(p[b], p[c], p[k]) >= 0 && area(p[c], p[a], p[k]) >= 0)) continue;
      out.push([a, b, c]); id.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (id.length === 3) out.push([id[0], id[1], id[2]]);
  return out;
}
