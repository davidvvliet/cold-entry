import { MeshBuilder, matInfo, norm, cross, sub, len, type BoxOpts, type FaceMats, type Mat, type QuadOpts, type V2, type V3 } from '../mesh';

type Side = 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz';
const N: Record<Side, V3> = { px: [1, 0, 0], nx: [-1, 0, 0], py: [0, 1, 0], ny: [0, -1, 0], pz: [0, 0, 1], nz: [0, 0, -1] };
const SIDES = Object.keys(N) as Side[];

/** Pictures of single timbers whose grain runs across the picture, and up it. */
const LYING = /^(castle_beam|desk_wood)$/, STANDING = /^desk_wood_b$/;
/** Pictures of many boards: turned only on a post, a rail or a slat, for on something wide the boards may well run across. */
const BOARDS = /^castle_wood_b$/, PLANKS = /^castle_wood(_c)?$/;
/**
 * Draws the same calls as MeshBuilder with the detail a close look needs: every box edge is rounded, round things are round.
 * Outer sizes stay the same to within a few millimetres, so classic collision fits. Nothing here is baked per vertex, so flat faces need no subdivision.
 */
export class FineBuilder extends MeshBuilder {
  /** The picture a name really has in the mission being drawn (`by` in materials.json): its grain counts. Set with the mission. */ static real: (m: string) => string = (m) => m;
  override fine = true;
  override quad(mat: Mat, a: V3, b: V3, c: V3, d: V3, o: QuadOpts = {}) {
    // a warped quad keeps its subdivision, a flat one does not need any
    const n = norm(cross(sub(b, a), sub(d, a))), e = sub(c, a), off = Math.abs(e[0] * n[0] + e[1] * n[1] + e[2] * n[2]);
    return super.quad(mat, a, b, c, d, { ...o, tess: off > 0.002 * len(e) ? Math.min(o.tess ?? 9, 0.25) : 99 });
  }
  override box(mat: FaceMats, size: V3, pos: V3 = [0, 0, 0], o: BoxOpts = {}) {
    const h: V3 = [size[0] / 2, size[1] / 2, size[2] / 2], min = Math.min(...h), S = this.scaleOf(), skip = o.skip ?? '';
    // wear and tooling round an edge by about 1 mm on small things and 6 mm on big ones
    const r = Math.min(o.bevel ?? Math.min(0.006, Math.max(0.0012, min * 2 * 0.07)) / S, min * 0.45);
    if (min * S < 0.0015) return super.box(mat, size, pos, { ...o, bevel: 0 });
    const f = (k: Side) => skip.includes(k) ? undefined : typeof mat === 'string' ? mat : mat[k] ?? mat.all;
    this.push(pos, o.rot ?? [0, 0, 0]);
    for (const k of SIDES) {
      const m = f(k); if (!m) continue; const n = N[k], a = n.findIndex((x) => x), s = n[a], fit = o.uv === 'fit', sz = matInfo(m).size;
      // in-plane axes with U x V = normal, matching MeshBuilder's face layout
      const U: V3 = k === 'px' ? [0, 0, -1] : k === 'nx' ? [0, 0, 1] : k === 'nz' ? [-1, 0, 0] : [1, 0, 0], V: V3 = a === 1 ? [0, 0, -s] : [0, 1, 0];
      const ua = U.findIndex((x) => x), va = V.findIndex((x) => x), hu = h[ua], hv = h[va], side = (ax: number, sg: number) => (ax === 0 ? (sg > 0 ? 'px' : 'nx') : ax === 1 ? (sg > 0 ? 'py' : 'ny') : sg > 0 ? 'pz' : 'nz') as Side;
      const has = [f(side(ua, -U[ua])), f(side(ua, U[ua])), f(side(va, -V[va])), f(side(va, V[va]))].map(Boolean), u0 = -hu + (has[0] ? r : 0), u1 = hu - (has[1] ? r : 0), v0 = -hv + (has[2] ? r : 0), v1 = hv - (has[3] ? r : 0);
      const wood = FineBuilder.real(m.split('#')[0]); const P = (u: number, v: number, w: number): V3 => { const q: V3 = [0, 0, 0]; q[a] = s * w; q[ua] += U[ua] * u; q[va] += V[va] * v; return q; }, tall = hv > hu * 1.2, turn = !fit && (tall || hu > hv * 1.2) && ((tall ? LYING : STANDING).test(wood) || (Math.min(hu, hv) < 0.13 && (tall ? BOARDS : PLANKS).test(wood))) /* wood is sawn along the beam */, T = (u: number, v: number): V2 => turn ? [(v + hv) / sz, (u + hu) / sz] : fit ? [(u + hu) / (2 * hu), (v + hv) / (2 * hv)] : [(u + hu) / sz, (v + hv) / sz];
      const p = this.part(m), put = (u: number, v: number, w: number, nn: V3) => this.vert(p, P(u, v, w), nn, T(u, v), o.tint ?? 1), H = h[a];
      const c = [put(u0, v0, H, n), put(u1, v0, H, n), put(u1, v1, H, n), put(u0, v1, H, n)]; p.idx.push(c[0], c[1], c[2], c[0], c[2], c[3]);
      // each face carries its half of the round edge, out to the 45 degree line
      const q = r * (1 - Math.SQRT1_2), mix = (x: V3, y: V3, z?: V3): V3 => norm([x[0] + y[0] + (z?.[0] ?? 0), x[1] + y[1] + (z?.[1] ?? 0), x[2] + y[2] + (z?.[2] ?? 0)]), nU = (g: number): V3 => [U[0] * g, U[1] * g, U[2] * g], nV = (g: number): V3 => [V[0] * g, V[1] * g, V[2] * g];
      const eu0 = -hu + q, eu1 = hu - q, ev0 = -hv + q, ev1 = hv - q, w = H - q;
      const strip = (i: number, j: number, A: [number, number], B: [number, number], nn: V3) => { const x = put(A[0], A[1], w, nn), y = put(B[0], B[1], w, nn); p.idx.push(c[i], x, y, c[i], y, c[j]); return [x, y]; };
      const e: number[][] = []; if (has[2]) e[2] = strip(0, 1, [u0, ev0], [u1, ev0], mix(n, nV(-1))); if (has[1]) e[1] = strip(1, 2, [eu1, v0], [eu1, v1], mix(n, nU(1))); if (has[3]) e[3] = strip(2, 3, [u1, ev1], [u0, ev1], mix(n, nV(1))); if (has[0]) e[0] = strip(3, 0, [eu0, v1], [eu0, v0], mix(n, nU(-1)));
      const g = r * (1 - 0.57735), corner = (i: number, x: number, y: number, su: number, sv: number) => { const z = put(su * (hu - g), sv * (hv - g), H - g, mix(n, nU(su), nV(sv))); p.idx.push(c[i], x, z, c[i], z, y); };
      if (has[0] && has[2]) corner(0, e[0][1], e[2][0], -1, -1); if (has[1] && has[2]) corner(1, e[2][1], e[1][0], 1, -1); if (has[1] && has[3]) corner(2, e[1][1], e[3][0], 1, 1); if (has[0] && has[3]) corner(3, e[3][1], e[0][0], -1, 1);
    }
    this.pop(); return this;
  }
  private scaleOf() { const e = this.m.elements; return Math.max(1e-3, Math.cbrt(Math.abs(e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5])))); }
  /** 3 and 4 sided and flat-shaded shapes are meant that way. */
  private segs(seg: number, r: number, flat: boolean | undefined, at: V3, reach: number) {
    if (flat || seg < 5) return seg; const S = this.scaleOf(), R = r * S, n = Math.max(seg, R < 0.006 ? 10 : R < 0.02 ? 16 : R < 0.08 ? 24 : R < 0.4 ? 36 : 56); if (!this.from || n === seg) return n;
    // seen from the nearest place he can be, a side may lie this far inside the true circle: 0.15 of a point on a picture 1440 points high, where a metre one metre away is 1130 points
    const e = this.m.elements, p = [0, 1, 2].map((k) => e[k] * at[0] + e[4 + k] * at[1] + e[8 + k] * at[2] + e[12 + k]); let d = 1e9; for (const v of this.from) d = Math.min(d, Math.hypot(...p.map((x, k) => Math.max(0, v.min[k] - x, x - v.max[k])))); d -= reach * S; if (d <= 0) return n; return Math.min(n, Math.max(seg, Math.ceil(Math.PI / Math.acos(Math.max(0, 1 - 0.15 * d / (1130 * R))))));
  }
  /** What stands beyond the walls is seen from these rooms and from nowhere nearer: round things there get no more sides than can be told from a circle. The chimney pots of a whole street had 36 each. */ from: { min: number[]; max: number[] }[] | null = null;
  override cyl(mat: Mat, r0: number, r1: number, h: number, pos: V3 = [0, 0, 0], o: NonNullable<Parameters<MeshBuilder['cyl']>[5]> = {}) {
    const seg = this.segs(o.seg ?? 10, Math.max(r0, r1), o.flat, pos, h / 2 + Math.max(r0, r1)), caps = o.caps ?? true;
    if (seg < 5 || o.flat || o.inside || !caps || o.arc || o.uv === 'fit') return super.cyl(mat, r0, r1, h, pos, { ...o, seg, tess: 99 });
    const S = this.scaleOf(), e = Math.min(0.004 / S, h * 0.2, Math.max(r0, r1) * 0.16), top = caps !== 'bottom' && r1 > e * 1.5, bot = caps !== 'top' && r0 > e * 1.5, cm = o.capMat ?? mat, pr: V2[] = [];
    if (bot) pr.push([r0 - e, -h / 2], [r0 - e * 0.29, -h / 2 + e * 0.29]); pr.push([r0, -h / 2 + (bot ? e : 0)], [r1, h / 2 - (top ? e : 0)]); if (top) pr.push([r1 - e * 0.29, h / 2 - e * 0.29], [r1 - e, h / 2]);
    this.push(pos, o.rot ?? [0, 0, 0]); this.lathe(mat, pr, [0, 0, 0], { seg, tint: o.tint, tess: 99 });
    const ring = (r: number, y: number, up: boolean) => { const pts: V3[] = []; for (let i = 0; i < seg; i++) { const a = (up ? -1 : 1) * i / seg * Math.PI * 2; pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); } this.poly(cm, pts, { tint: o.tint }); };
    if (caps !== 'bottom' && r1 > 1e-4) ring(top ? r1 - e : r1, h / 2, true); if (caps !== 'top' && r0 > 1e-4) ring(bot ? r0 - e : r0, -h / 2, false); this.pop(); return this;
  }
  override lathe(mat: Mat, profile: V2[], pos: V3 = [0, 0, 0], o: NonNullable<Parameters<MeshBuilder['lathe']>[3]> = {}) {
    if (o.flat) return super.lathe(mat, profile, pos, { ...o, tess: 99 });
    const rm = Math.max(...profile.map((q) => q[0])), seg0 = o.seg ?? 10, arc = o.arc ?? Math.PI * 2, seg = seg0 < 5 && arc > 6 ? seg0 : Math.max(2, Math.round(this.segs(Math.max(5, Math.round(seg0 * 6.283 / arc)), rm, false, pos, Math.max(...profile.map((q) => Math.hypot(q[0], q[1])))) * arc / 6.283));
    if (seg < 5 && arc > 6) return super.lathe(mat, profile, pos, { ...o, tess: 99 });
    // round the profile where the turner meant a curve: extra points on a Catmull-Rom through gentle bends
    const pr: V2[] = [], ang = (i: number) => { if (i <= 0 || i >= profile.length - 1) return 9; const a = profile[i - 1], b = profile[i], c = profile[i + 1], d = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0])); return Math.min(d, 6.283 - d); };
    for (let i = 0; i < profile.length; i++) { pr.push(profile[i]); if (i + 1 >= profile.length) break; const b = profile[i], c = profile[i + 1], sb = ang(i) < 0.9, sc = ang(i + 1) < 0.9; if ((sb || sc) && Math.max(sb ? ang(i) : 0, sc ? ang(i + 1) : 0) > 0.12) { const a = sb ? profile[i - 1] : b, d = sc ? profile[i + 2] : c; for (const t of [0.33, 0.67]) pr.push([0, 1].map((k) => Math.max(k ? -1e9 : 0, 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))) as V2); } }
    this.push(pos, o.rot ?? [0, 0, 0]); const p = this.part(mat), s = matInfo(mat).size, per = Math.max(1, Math.round(rm * arc / s)), sg = o.inside ? -1 : 1, fit = o.uv === 'fit', dir: V2[] = [];
    for (let i = 1; i < pr.length; i++) { const dr = pr[i][0] - pr[i - 1][0], dy = pr[i][1] - pr[i - 1][1], L = Math.hypot(dr, dy) || 1e-6; dir.push([dy / L, -dr / L]); }
    const smooth = (i: number, j: number): V2 => { const a = dir[i], b = dir[j]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.55) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }; let v = 0;
    for (let i = 1; i < pr.length; i++) {
      const a = pr[i - 1], b = pr[i], na = smooth(i - 1, i - 2), nb = smooth(i - 1, i), v0 = fit ? (i - 1) / (pr.length - 1) : v, v1 = fit ? i / (pr.length - 1) : v + Math.hypot(b[0] - a[0], b[1] - a[1]) / s, row: number[] = [];
      for (let k = 0; k <= seg; k++) { const t = -k / seg * arc, c = Math.cos(t), z = Math.sin(t), u = fit ? k / seg : k / seg * per; row.push(this.vert(p, [c * a[0], a[1], z * a[0]], [c * na[0] * sg, na[1] * sg, z * na[0] * sg], [u, v0], o.tint), this.vert(p, [c * b[0], b[1], z * b[0]], [c * nb[0] * sg, nb[1] * sg, z * nb[0] * sg], [u, v1], o.tint)); }
      for (let k = 0; k < seg; k++) { const q = [row[k * 2], row[k * 2 + 2], row[k * 2 + 3], row[k * 2 + 1]]; if (o.inside) p.idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); else p.idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
      v = v1;
    }
    this.pop(); return this;
  }
  override sphere(mat: Mat, r: number | V3, pos: V3 = [0, 0, 0], o: { seg?: number; rings?: number; tint?: number; rot?: V3 } = {}) {
    const R = (typeof r === 'number' ? r : Math.max(...r)) * this.scaleOf(); return super.sphere(mat, r, pos, { ...o, rings: Math.max(o.rings ?? 6, R < 0.01 ? 8 : R < 0.05 ? 12 : 18) });
  }
  override tube(mat: Mat, path: V3[], r: number | number[], o: { seg?: number; tint?: number; caps?: boolean } = {}) {
    // bends become curves, ends and straight runs stay where they are
    const R = (i: number) => (typeof r === 'number' ? r : r[i]), rm = typeof r === 'number' ? r : Math.max(...r), seg = o.seg !== undefined && o.seg < 5 ? o.seg : this.segs(o.seg ?? 6, rm, false, path[0], rm + Math.max(...path.map((q) => len(sub(q, path[0]))))); if (path.length < 3) return super.tube(mat, path, r, { ...o, seg });
    const pts: V3[] = [path[0]], rad: number[] = [R(0)];
    for (let i = 1; i < path.length - 1; i++) { const a = path[i - 1], b = path[i], c = path[i + 1], la = len(sub(a, b)), lc = len(sub(c, b)), k = Math.min(0.45, rm * 5 / Math.max(1e-6, Math.min(la, lc))), A = b.map((x, q) => x + (a[q] - x) * k) as V3, C = b.map((x, q) => x + (c[q] - x) * k) as V3; for (const t of [0, 0.33, 0.67, 1]) { pts.push([0, 1, 2].map((q) => A[q] * (1 - t) * (1 - t) + 2 * b[q] * t * (1 - t) + C[q] * t * t) as V3); rad.push(R(i)); } }
    pts.push(path[path.length - 1]); rad.push(R(path.length - 1)); return super.tube(mat, pts, rad, { ...o, seg });
  }
}
