/** Shared modelling helpers for the prop library. Pure functions only: this code also runs in the offline baker. */
import { MeshBuilder, matInfo, planar, sub, cross, norm, len, dot, type V3, type V2, type Mat, type FaceMats, type BoxOpts, type Surface } from '../core/mesh';
import { Rng } from '../core/rng';
import materials from '../core/materials.json';

export { MeshBuilder, Rng, sub, cross, norm, len, dot };
export type { V3, V2, Mat, FaceMats };
export type PropFn = (b: MeshBuilder, o?: any) => void;
export const PI = Math.PI, TAU = Math.PI * 2;

/** First texture of the list that exists in the library, so props keep working while textures are being added. */
const T = (...n: string[]) => n.find((k) => k in (materials as object)) ?? n[n.length - 1];
const white = T('plastic_white', 'bed_linen'), cream = T('plastic_cream', 'office_wall_c'), black = T('plastic_black', 'hull_black'), enamel = T('enamel_white', 'bed_linen'), chrome = T('chrome', 'silver');
/** Role names for materials. Change here, changes everywhere. */
export const M = {
  black, blackS: black + '#spec0.3', cream, white, whiteS: enamel + '#spec0.35', enamel, chrome: T('silver') + '#spec0.4', silver: T('silver') + '#spec0.45', brass: 'brass#spec0.45', gold: 'gold_frame#spec0.3', steel: 'galvanised', steelS: 'galvanised#spec0.35',
  grey: 'painted_metal_grey', green: 'painted_metal_green', red: 'painted_metal_red', redS: 'painted_metal_red#spec0.3', yellow: 'painted_metal_yellow', blue: 'painted_metal_blue', iron: 'armor_steel', ironS: 'armor_steel#spec0.4', rust: 'rust_metal',
  glass: 'glass_dirty#blend', glassTwo: 'glass_dirty#blend#two', perspex: 'glass_dirty#blend#two', dark: 'hull_black', glow: white + '#glow', warm: T('candle_wax') + '#glow', wax: 'candle_wax',
  wood: 'desk_wood', oldwood: 'castle_wood_b', beam: 'castle_beam', polish: 'desk_wood#spec0.25', ros: 'desk_wood_b#spec0.25', rosM: 'desk_wood_b',
  pedge: 'paper_stack', psheet: 'paper_form', news: T('newspaper', 'paper_form'), folder: T('cardboard', 'parchment'), card: T('cardboard', 'office_wall_c'), board: 'desk_wood',
  screen: T('crt_text', 'computer_front') + '#glow0.8', screenOff: T('glass_dark', 'hull_black') + '#spec0.7', carglass: T('glass_dark', 'hull_black') + '#spec0.8', cam1: T('crt_cam_a', 'crt_static'), cam2: T('crt_cam_b', 'crt_static'), cam3: T('crt_cam_c', 'crt_static'),
  speaker: 'suit_black', tape: black + '#spec0.3', leather: T('leather_brown', 'velvet_red'), leatherC: T('leather_brown', 'velvet_red') + '#spec0.15', leatherG: T('leather_black', black) + '#spec0.15', leatherB: T('leather_black', black) + '#spec0.15',
  fabric: T('upholstery', 'carpet_office_b'), lino: 'linoleum', cloth: 'canvas_olive', sack: 'canvas_olive', shade: 'bed_linen', bottle: T('bottle_glass', 'painted_metal_green') + '#spec0.6', leaf: T('leaf', 'grass_dead'), hat: T('leather_brown', 'carpet_office_b'), copper: T('copper', 'brass'),
  mirror: T('silver') + '#spec0.8', lam: cream, water: T('water_dark'), lens: chrome + '#spec0.6', amber: 'painted_metal_yellow', orange: T('plastic_orange', 'painted_metal_red'), rubber: black, tyreT: black, tread: 'tyre', carS: T('car_paint_silver', 'painted_metal_grey'), carR: T('car_paint_red', 'painted_metal_red'), rope: T('rope', 'cardboard'), carB: T('car_paint_blue', 'painted_metal_blue'), terracotta: T('terracotta', 'painted_metal_red'),
  crystal: chrome + '#spec0.9',
};

/** Box whose `y` is the BOTTOM. */
export function bx(b: MeshBuilder, m: FaceMats, w: number, h: number, d: number, x = 0, y = 0, z = 0, o: BoxOpts = {}) { b.box(m, [w, h, d], [x, y + h / 2, z], o); }
/** Collider whose `y` is the bottom. */
export function col(b: MeshBuilder, w: number, h: number, d: number, x = 0, y = 0, z = 0, o: { rot?: V3; surface?: Surface; sight?: boolean; bullet?: boolean; move?: boolean } = {}) { b.collide([w, h, d], [x, y + h / 2, z], o); }
/** Upright cylinder whose `y` is the bottom. */
export function cy(b: MeshBuilder, m: Mat, r0: number, r1: number, h: number, x = 0, y = 0, z = 0, o: Parameters<MeshBuilder['cyl']>[5] = {}) { b.cyl(m, r0, r1, h, [x, y + h / 2, z], o); }
/** Straight capped rod between two points. */
export function rod(b: MeshBuilder, m: Mat, p: V3, q: V3, r: number, o: { seg?: number; tint?: number; r1?: number; open?: boolean } = {}) {
  const L = len(sub(q, p)), d = norm(sub(q, p)), n = Math.max(1, Math.ceil(L / (b.tess * 1.6))), e = 0.0005;
  const path: V3[] = [], rr: number[] = [], r1 = o.r1 ?? r;
  if (!o.open) { path.push([p[0] - d[0] * e, p[1] - d[1] * e, p[2] - d[2] * e]); rr.push(0.0001); }
  for (let i = 0; i <= n; i++) { const t = i / n; path.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); rr.push(r + (r1 - r) * t); }
  if (!o.open) { path.push([q[0] + d[0] * e, q[1] + d[1] * e, q[2] + d[2] * e]); rr.push(0.0001); }
  b.tube(m, path, rr, { seg: o.seg ?? 6, tint: o.tint });
}
/** Disc or short drum with its axis along Z or X. */
export function drumZ(b: MeshBuilder, m: Mat, r: number, d: number, x: number, y: number, z: number, o: { seg?: number; tint?: number; r1?: number; capMat?: Mat; uv?: 'world' | 'fit' } = {}) { b.cyl(m, r, o.r1 ?? r, d, [x, y, z], { rot: [PI / 2, 0, 0], seg: o.seg ?? 12, tint: o.tint, capMat: o.capMat, uv: o.uv }); }
export function drumX(b: MeshBuilder, m: Mat, r: number, d: number, x: number, y: number, z: number, o: { seg?: number; tint?: number; r1?: number; capMat?: Mat; uv?: 'world' | 'fit' } = {}) { b.push([x, y, z], [0, 0, -PI / 2]); b.cyl(m, r, o.r1 ?? r, d, [0, 0, 0], { seg: o.seg ?? 12, tint: o.tint, capMat: o.capMat, uv: o.uv }); b.pop(); }
/** Flat picture on a vertical plane facing +Z, whole texture. `y` is the bottom. */
export function pic(b: MeshBuilder, m: Mat, w: number, h: number, x: number, y: number, z: number, o: { tint?: number; uv?: [number, number, number, number]; tess?: number } = {}) {
  const [u0, v0, u1, v1] = o.uv ?? [0, 0, 1, 1];
  b.quad(m, [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], { uv: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], tint: o.tint, tess: o.tess });
}
/** Flat sheet lying on a surface, seen from above. Text reads from +Z. */
export function flat(b: MeshBuilder, m: Mat, w: number, d: number, x: number, y: number, z: number, rot = 0, o: { tint?: number; uv?: [number, number, number, number]; tess?: number } = {}) {
  const [u0, v0, u1, v1] = o.uv ?? [0, 0, 1, 1];
  b.push([x, y, z], [0, rot, 0]);
  b.quad(m, [-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], { uv: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], tint: o.tint, tess: o.tess });
  b.pop();
}

const area2 = (p: V2[]) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a; };
const ccw = (p: V2[]) => (area2(p) < 0 ? p.slice().reverse() : p);
/** Extrude an outline in the XY plane along Z (any winding). */
export function exZ(b: MeshBuilder, m: Mat, pts: V2[], depth: number, pos: V3 = [0, 0, 0], o: { rot?: V3; tint?: number; sideMat?: Mat; caps?: boolean } = {}) { b.extrude(m, ccw(pts), depth, pos, o); }
/** Extrude a side profile given as [z, y] along X. */
export function exX(b: MeshBuilder, m: Mat, pts: V2[], width: number, pos: V3 = [0, 0, 0], o: { tint?: number; sideMat?: Mat; caps?: boolean } = {}) {
  b.push(pos, [0, PI / 2, 0]); b.extrude(m, ccw(pts.map((p) => [-p[0], p[1]] as V2)), width, [0, 0, 0], o); b.pop();
}
/** Extrude a plan outline given as [x, z] upward; `pos[1]` is the bottom. */
export function exY(b: MeshBuilder, m: Mat, pts: V2[], h: number, pos: V3 = [0, 0, 0], o: { tint?: number; sideMat?: Mat; caps?: boolean } = {}) {
  b.push([pos[0], pos[1] + h / 2, pos[2]], [-PI / 2, 0, 0]); b.extrude(m, ccw(pts.map((p) => [p[0], -p[1]] as V2)), h, [0, 0, 0], o); b.pop();
}
/** Rounded rectangle outline centred on the origin. */
export function rrect(w: number, h: number, r: number, n = 2): V2[] {
  const out: V2[] = [], X = w / 2 - r, Y = h / 2 - r;
  for (const [cx, cy0, a0] of [[X, Y, 0], [-X, Y, PI / 2], [-X, -Y, PI], [X, -Y, PI * 1.5]]) for (let i = 0; i <= n; i++) { const a = a0 + i / n * PI / 2; out.push([cx + Math.cos(a) * r, cy0 + Math.sin(a) * r]); }
  return out;
}
export function ellipse(rx: number, ry: number, n = 16, a0 = 0, a1 = TAU): V2[] {
  const out: V2[] = [], full = Math.abs(a1 - a0 - TAU) < 1e-6;
  for (let i = 0; i < (full ? n : n + 1); i++) { const a = a0 + (a1 - a0) * i / n; out.push([Math.cos(a) * rx, Math.sin(a) * ry]); }
  return out;
}

export interface SurfOpts { uv?: 'fit' | 'world' | 'planar'; uvs?: [number, number]; uvo?: [number, number]; crease?: number; wrapU?: boolean; tint?: number | ((u: number, v: number) => number); flip?: boolean }
/**
 * Parametric grid. Front side is du x dv. Normals are smoothed across edges flatter than `crease` (degrees, default 50).
 */
export function surf(b: MeshBuilder, mat: Mat, nu: number, nv: number, f: (u: number, v: number) => V3, o: SurfOpts = {}) {
  const g: V3[][] = [];
  for (let j = 0; j <= nv; j++) { const row: V3[] = []; for (let i = 0; i <= nu; i++) row.push(f((o.flip ? nu - i : i) / nu, j / nv)); g.push(row); }
  gridMesh(b, mat, g, o);
}
export function gridMesh(b: MeshBuilder, mat: Mat, g: V3[][], o: SurfOpts = {}) {
  const nv = g.length - 1, nu = g[0].length - 1, s = matInfo(mat).size, p = b.part(mat), cosc = Math.cos((o.crease ?? 50) * PI / 180);
  const fn: V3[][] = [], ar: number[][] = [];
  for (let j = 0; j < nv; j++) { fn.push([]); ar.push([]); for (let i = 0; i < nu; i++) { const c = cross(sub(g[j + 1][i + 1], g[j][i]), sub(g[j + 1][i], g[j][i + 1])); const l = len(c); ar[j].push(l); fn[j].push(l > 1e-10 ? [c[0] / l, c[1] / l, c[2] / l] : [0, 0, 0]); } }
  const U = [0], V = [0];
  if (o.uv !== 'fit') {
    let best = 0, bl = -1;
    for (let j = 0; j <= nv; j++) { let l = 0; for (let i = 1; i <= nu; i++) l += len(sub(g[j][i], g[j][i - 1])); if (l > bl) { bl = l; best = j; } }
    for (let i = 1; i <= nu; i++) U.push(U[i - 1] + len(sub(g[best][i], g[best][i - 1])) / s);
    for (let j = 1; j <= nv; j++) { let l = 0; for (let i = 0; i <= nu; i++) l = Math.max(l, len(sub(g[j][i], g[j - 1][i]))); V.push(V[j - 1] + l / s); }
    if (o.wrapU && U[nu] > 0) { const k = Math.max(1, Math.round(U[nu])) / U[nu]; for (let i = 0; i <= nu; i++) U[i] *= k; }
  } else { for (let i = 1; i <= nu; i++) U.push(i / nu); for (let j = 1; j <= nv; j++) V.push(j / nv); }
  if (o.uvs) { for (let i = 0; i <= nu; i++) U[i] *= o.uvs[0]; for (let j = 0; j <= nv; j++) V[j] *= o.uvs[1]; }
  if (o.uvo) { for (let i = 0; i <= nu; i++) U[i] += o.uvo[0]; for (let j = 0; j <= nv; j++) V[j] += o.uvo[1]; }
  const N = (j: number, i: number, cj: number, ci: number): V3 => { // normal at grid point (j,i) as seen from cell (cj,ci)
    const n0 = fn[cj][ci], a: V3 = [0, 0, 0];
    for (const jj of [j - 1, j]) for (let ii of [i - 1, i]) {
      if (o.wrapU) ii = (ii + nu) % nu; if (jj < 0 || jj >= nv || ii < 0 || ii >= nu) continue;
      const n = fn[jj][ii]; if (dot(n, n0) < cosc) continue; const w = ar[jj][ii]; a[0] += n[0] * w; a[1] += n[1] * w; a[2] += n[2] * w;
    }
    return len(a) > 1e-12 ? norm(a) : n0;
  };
  const tint = (i: number, j: number) => (typeof o.tint === 'function' ? o.tint(i / nu, j / nv) : o.tint ?? 1);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    if (ar[j][i] < 1e-10) continue;
    const c: [number, number][] = [[j, i], [j, i + 1], [j + 1, i + 1], [j + 1, i]], pts = c.map(([y, x]) => g[y][x]);
    const uv = o.uv === 'planar' ? planar(fn[j][i], pts, s) : c.map(([y, x]) => [U[x], V[y]] as V2);
    const v = c.map(([y, x], k) => b.vert(p, pts[k], N(y, x, j, i), uv[k], tint(x, y)));
    if (len(sub(pts[0], pts[1])) > 1e-6) p.idx.push(v[0], v[1], v[2]);
    if (len(sub(pts[2], pts[3])) > 1e-6) p.idx.push(v[0], v[2], v[3]);
  }
}
/** Skin a list of closed cross-sections (each ordered counter-clockwise seen from the END of the loft). */
export function loft(b: MeshBuilder, mat: Mat, secs: V3[][], o: SurfOpts & { open?: boolean; caps?: boolean; capMat?: Mat; tess?: number } = {}) {
  let rows = secs.map((s) => (o.open ? s : [...s, s[0]]));
  const t = o.tess ?? b.tess * 1.2, out: V3[][] = [rows[0]];
  for (let j = 1; j < rows.length; j++) { let L = 0; for (let i = 0; i < rows[j].length; i++) L = Math.max(L, len(sub(rows[j][i], rows[j - 1][i]))); const n = Math.max(1, Math.ceil(L / t - 1e-3)); for (let k = 1; k <= n; k++) out.push(rows[j].map((q, i) => lerp3(rows[j - 1][i], q, k / n))); }
  gridMesh(b, mat, out, { ...o, wrapU: !o.open });
  if (o.caps) { fan(b, o.capMat ?? mat, secs[0].slice().reverse(), typeof o.tint === 'number' ? o.tint : 1); fan(b, o.capMat ?? mat, secs[secs.length - 1], typeof o.tint === 'number' ? o.tint : 1); }
}
export const lerp3 = (a: V3, c: V3, t: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
/** Closed polygon as a fan round its centroid (star-shaped outlines are fine). */
export function fan(b: MeshBuilder, mat: Mat, pts: V3[], tint = 1) {
  const c: V3 = [0, 0, 0]; for (const p of pts) { c[0] += p[0] / pts.length; c[1] += p[1] / pts.length; c[2] += p[2] / pts.length; }
  let n: V3 = [0, 0, 0]; for (let i = 0; i < pts.length; i++) { const q = cross(sub(pts[i], c), sub(pts[(i + 1) % pts.length], c)); n = [n[0] + q[0], n[1] + q[1], n[2] + q[2]]; }
  n = norm(n);
  const p = b.part(mat), uv = planar(n, [c, ...pts], matInfo(mat).size), id = [c, ...pts].map((q, i) => b.vert(p, q, n, uv[i], tint));
  for (let i = 1; i <= pts.length; i++) p.idx.push(id[0], id[i], id[i % pts.length + 1]);
}
/** Soft box (superellipsoid): cushions, sacks, bodies, boulders. `e` 0.2 boxy .. 1 ball. */
export function soft(b: MeshBuilder, mat: Mat, size: V3, pos: V3 = [0, 0, 0], o: { e?: number; e2?: number; rot?: V3; seg?: number; rings?: number; tint?: number; noise?: (p: V3) => number; uv?: 'planar' | 'fit' | 'world' } = {}) {
  const e = o.e ?? 0.45, e2 = o.e2 ?? e, sp = (x: number, k: number) => Math.sign(x) * Math.pow(Math.abs(x), k);
  b.push(pos, o.rot ?? [0, 0, 0]);
  surf(b, mat, o.seg ?? 12, o.rings ?? 6, (u, v) => {
    const a = -u * TAU + PI / 4, t = (v - 0.5) * PI, c = sp(Math.cos(t), e);
    const p: V3 = [c * sp(Math.cos(a), e2) * size[0] / 2, sp(Math.sin(t), e) * size[1] / 2, c * sp(Math.sin(a), e2) * size[2] / 2];
    if (o.noise) { const k = 1 + (v > 0 && v < 1 ? o.noise([sp(Math.cos(a), 1) * Math.cos(t), Math.sin(t), Math.sin(a) * Math.cos(t)]) : 0); return [p[0] * k, p[1] * k, p[2] * k]; }
    return p;
  }, { uv: o.uv ?? 'planar', wrapU: true, crease: 80, tint: o.tint });
  b.pop();
}
/** Curved sheet with thickness. `f` gives the front face (du x dv points to the front). */
export function shell(b: MeshBuilder, mat: Mat, nu: number, nv: number, f: (u: number, v: number) => V3, t: number, o: SurfOpts & { back?: Mat } = {}) {
  const e = 0.01, N = (u: number, v: number) => { const a = f(Math.max(0, u - e), v), c = f(Math.min(1, u + e), v), d = f(u, Math.max(0, v - e)), g = f(u, Math.min(1, v + e)); return norm(cross(sub(c, a), sub(g, d))); };
  const B = (u: number, v: number): V3 => { const p = f(u, v), n = N(u, v); return [p[0] - n[0] * t, p[1] - n[1] * t, p[2] - n[2] * t]; };
  surf(b, mat, nu, nv, f, o); surf(b, o.back ?? mat, nu, nv, B, { ...o, flip: true });
  const edge = (P: (k: number) => [number, number], n: number, fl: boolean) => surf(b, mat, n, 1, (k, w) => { const [u, v] = P(k); return w ? B(u, v) : f(u, v); }, { ...o, uv: 'world', flip: fl });
  edge((k) => [k, 1], nu, false); edge((k) => [k, 0], nu, true); edge((k) => [1, k], nv, true); edge((k) => [0, k], nv, false);
}
/** Bent-tube shorthand: rounds each corner of a polyline. */
export function bend(pts: V3[], r: number, n = 3): V3[] {
  const out: V3[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], p = pts[i], c = pts[i + 1], la = len(sub(a, p)), lc = len(sub(c, p)), k = Math.min(r, la * 0.45, lc * 0.45), s = lerp3(p, a, k / la), t = lerp3(p, c, k / lc);
    for (let j = 0; j <= n; j++) { const w = j / n; out.push(lerp3(lerp3(s, p, w), lerp3(p, t, w), w)); }
  }
  out.push(pts[pts.length - 1]); return out;
}
/** Sagging line between two points. */
export function sag(a: V3, c: V3, drop: number, n = 6): V3[] { const o: V3[] = []; for (let i = 0; i <= n; i++) { const t = i / n, p = lerp3(a, c, t); p[1] -= drop * 4 * t * (1 - t); o.push(p); } return o; }

/** Row of books on a shelf between x0 and x1, spines towards +Z at z. Height varies, some lean, some lie flat. */
export function bookRow(b: MeshBuilder, r: Rng, x0: number, x1: number, y: number, z: number, d: number, h: number, o: { mat?: Mat; fill?: number } = {}) {
  let x = x0 + r.range(0, 0.02); const mat = o.mat ?? 'books', fill = o.fill ?? 0.9;
  while (x < x1 - 0.05) {
    if (!r.chance(fill)) {
      if (r.chance(0.45) && x1 - x > 0.27) { let yy = y; for (let k = r.int(2, 4); k--;) { const t = r.range(0.022, 0.05), w = r.range(0.2, 0.25); if (yy + t > y + h) break; book(b, r, mat, x + 0.125 + r.range(-0.01, 0.01), yy, z - d / 2, w, t, d * 0.85, r.range(-0.12, 0.12)); yy += t; } x += 0.28; } else x += r.range(0.04, 0.16);
      continue;
    }
    const w = Math.min(x1 - x, r.range(0.09, 0.3)), hh = h * r.range(0.74, 0.97), dd = d * r.range(0.8, 0.98), u = r.int(0, 7) / 8, s = matInfo(mat).size;
    if (r.chance(0.16) && w > 0.12) { const t = 0.035, a = 0.2; b.push([x + t / 2 + 0.005 + hh * Math.sin(a), y, z - dd / 2 - 0.01], [0, 0, a]); spine(b, mat, t, hh * 0.96, dd, u, s); b.pop(); x += t + hh * Math.sin(a) + 0.012; continue; }
    b.push([x + w / 2, y, z - dd / 2 - (d - dd) * r.next() * 0.6]); spine(b, mat, w, hh, dd, u, s); b.pop();
    x += w + 0.002;
  }
}
function spine(b: MeshBuilder, mat: Mat, w: number, h: number, d: number, u: number, s: number) {
  const X = w / 2, Z = d / 2, u1 = u + w / s;
  b.quad(mat, [-X, 0, Z], [X, 0, Z], [X, h, Z], [-X, h, Z], { uv: [[u, 0], [u1, 0], [u1, 1], [u, 1]], tess: 9 });
  b.quad(mat, [X, 0, Z], [X, 0, -Z], [X, h, -Z], [X, h, Z], { uv: [[u1 - 0.02, 0], [u1, 0], [u1, 1], [u1 - 0.02, 1]], tess: 9, tint: 0.8 });
  b.quad(mat, [-X, 0, -Z], [-X, 0, Z], [-X, h, Z], [-X, h, -Z], { uv: [[u, 0], [u + 0.02, 0], [u + 0.02, 1], [u, 1]], tess: 9, tint: 0.8 });
  b.quad(M.pedge, [-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z], { tess: 9, tint: 0.45 });
}
/** One closed book lying flat. */
export function book(b: MeshBuilder, r: Rng, mat: Mat, x: number, y: number, z: number, w: number, t: number, d: number, rot = 0) {
  const u = r.int(0, 7) / 8;
  b.push([x, y, z], [0, rot, 0]);
  const e: [V2, V2, V2, V2] = [[u, 0.05], [u, 0.95], [u + 0.05, 0.95], [u + 0.05, 0.05]];
  bx(b, { all: M.pedge }, w - 0.006, t - 0.004, d - 0.006, 0, 0.002, 0, { skip: 'pynypz' });
  b.quad(mat, [-w / 2, t, d / 2], [w / 2, t, d / 2], [w / 2, t, -d / 2], [-w / 2, t, -d / 2], { uv: [[u, 0], [u + 0.04, 0], [u + 0.04, 1], [u, 1]] });
  b.quad(mat, [-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, t, d / 2], [-w / 2, t, d / 2], { uv: e });
  b.pop();
}
/** Loose papers. */
export function papers(b: MeshBuilder, r: Rng, x: number, y: number, z: number, n = 3, spread = 0.06, base = 0) {
  for (let i = 0; i < n; i++) flat(b, M.psheet, 0.21, 0.297, x + r.range(-spread, spread), y + 0.0012 + i * 0.0012, z + r.range(-spread, spread), base + r.range(-0.35, 0.35), { tint: r.range(0.92, 1.05) });
}
/** Stack of paper with slightly skewed top. */
export function paperStack(b: MeshBuilder, r: Rng, x: number, y: number, z: number, h: number, rot = 0) {
  b.push([x, y, z], [0, rot, 0]); bx(b, { all: M.pedge }, 0.21, h, 0.297, 0, 0, 0, { skip: 'pyny' }); flat(b, M.psheet, 0.21, 0.297, 0, h, 0); flat(b, M.psheet, 0.21, 0.297, 0.006, h + 0.0015, 0.004, r.range(-0.12, 0.12)); b.pop();
}
/** Small D-handle on a face looking +Z, running along X (or Y when `vert`). */
export function pull(b: MeshBuilder, m: Mat, x: number, y: number, z: number, w: number, o: { vert?: boolean; r?: number; out?: number } = {}) {
  const r = o.r ?? 0.006, q = o.out ?? 0.028, h = w / 2;
  b.push([x, y, z], [0, 0, o.vert ? PI / 2 : 0]); b.tube(m, [[-h, 0, 0], [-h * 0.92, 0, q], [h * 0.92, 0, q], [h, 0, 0]], r, { seg: 4 }); b.pop();
}
export function knob(b: MeshBuilder, m: Mat, x: number, y: number, z: number, r = 0.016) { b.lathe(m, [[r * 0.45, 0], [r * 0.5, r * 0.8], [r, r * 1.3], [r * 0.8, r * 2], [0.0001, r * 2.2]], [x, y, z], { seg: 8, rot: [PI / 2, 0, 0], tess: 9 }); }
/** Drawer or door panel proud of a carcass front, with a thin shadow gap from the bevel. */
export function front(b: MeshBuilder, m: Mat, w: number, h: number, x: number, y: number, z: number, o: { t?: number; tint?: number; bevel?: number } = {}) { const t = o.t ?? 0.018; bx(b, m, w, h, t, x, y, z + t / 2, { bevel: o.bevel ?? 0.004, skip: 'nz', tint: o.tint }); }
/** Rectangular moulded frame facing +Z. Outer size w x h, bar width f, depth d; `y` is the bottom. */
export function frame(b: MeshBuilder, m: Mat, w: number, h: number, f: number, d: number, x: number, y: number, z: number, o: { tint?: number; slope?: number } = {}) {
  const s = o.slope ?? 0.35, W = w / 2, H = h / 2, I = [W - f, H - f], K = [W - f * 0.35, H - f * 0.35];
  b.push([x, y + H, z]);
  const c = (a: number, e: number, zz: number): V3[] => [[-a, -e, zz], [a, -e, zz], [a, e, zz], [-a, e, zz]];
  const R = [c(W, H, 0), c(W, H, d * (1 - s)), c(K[0], K[1], d), c(I[0], I[1], d * (1 - s)), c(I[0], I[1], 0)];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; b.quad(m, R[i][k], R[i][n], R[i + 1][n], R[i + 1][k], { tint: o.tint }); }
  b.pop();
}
/** Coil or ring. */
export function torus(b: MeshBuilder, m: Mat, R: number, r: number, pos: V3, o: { rot?: V3; seg?: number; tube?: number; tint?: number; arc?: number; uv?: 'fit' | 'world' } = {}) {
  b.push(pos, o.rot ?? [0, 0, 0]); const n = o.seg ?? 16, k = o.tube ?? 6, A = o.arc ?? TAU;
  surf(b, m, k, n, (u, v) => { const a = v * A, t = u * TAU; return [Math.cos(a) * (R + Math.cos(t) * r), Math.sin(t) * r, Math.sin(a) * (R + Math.cos(t) * r)]; }, { wrapU: true, crease: 90, tint: o.tint, uv: o.uv }); b.pop();
}
/** Chain of alternating flat links, cheap: crossed strips would shimmer, so each link is a 4-sided loop of thin bars. */
export function chain(b: MeshBuilder, m: Mat, p: V3, q: V3, o: { link?: number; r?: number } = {}) {
  const L = len(sub(q, p)), lk = o.link ?? 0.06, r = o.r ?? lk * 0.13, n = Math.max(1, Math.round(L / (lk * 0.72)));
  for (let i = 0; i < n; i++) { const c = lerp3(p, q, (i + 0.5) / n), w = lk * 0.3, h = lk * 0.5, k = i % 2; const e = (a: number, y: number): V3 => (k ? [c[0], c[1] + y, c[2] + a] : [c[0] + a, c[1] + y, c[2]]); b.tube(m, [e(0, h), e(w, h * 0.45), e(w, -h * 0.45), e(0, -h), e(-w, -h * 0.45), e(-w, h * 0.45), e(0, h)], r, { seg: 3, caps: false }); }
}
export const rngOf = (o: any, d = 1) => new Rng((o?.seed ?? d) * 7919 + 13);
/** Cheap deterministic 3D value noise in -1..1. */
export function noise3(x: number, y: number, z: number, seed = 0) {
  const h = (i: number, j: number, k: number) => { let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647) ^ Math.imul(seed + 1, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296 * 2 - 1; };
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), l = (a: number, c: number, t: number) => a + (c - a) * t;
  return l(l(l(h(X, Y, Z), h(X + 1, Y, Z), u), l(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v), l(l(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), l(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), w);
}
