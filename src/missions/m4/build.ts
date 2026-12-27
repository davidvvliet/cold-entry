import type { LevelBuilder } from '../../world/builder';
import { MeshBuilder, matInfo, type V3 } from '../../core/mesh';
import { props } from '../../props/index';
import { railing } from '../../props/dock';
import { dress } from './dress';
import { F, L1, L2, BOAT, SPRING, CROWN, TORP, WELL, STAND } from './plan';

const SOD: V3 = [1, 0.6, 0.24], COLD: V3 = [0.78, 0.92, 1], WARM: V3 = [1, 0.76, 0.46], TUBE: V3 = [0.8, 1, 0.88];

/** Steel grating deck with channel edges. Sight and light pass, bullets and boots do not. */
function deck(b: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number, rails: [number, number, number, number][] = []) {
  const m = b.detail, st = 'painted_metal_grey', w = x1 - x0, l = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  m.quad('grating_floor#two', [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { tess: 1.2 });
  for (const x of [x0, x1]) m.box(st, [0.07, 0.2, l], [x, y - 0.11, cz], { tess: 1.6 });
  for (const z of [z0, z1]) m.box(st, [w, 0.2, 0.07], [cx, y - 0.11, z], { tess: 1.6 });
  // the joists lie inside the clip slab, where the bake finds no light at all: they keep their place in it, but are drawn in the outer layer, which is lit by the air round it
  const joists = (q: MeshBuilder) => { if (l >= w) for (let z = z0 + 0.8; z < z1; z += 1) q.box(st, [w, 0.1, 0.05], [cx, y - 0.08, z], { tess: 1.6 }); else for (let x = x0 + 0.8; x < x1; x += 1) q.box(st, [0.05, 0.1, l], [x, y - 0.08, cz], { tess: 1.6 }); };
  b.hull(() => joists(m)); joists(b.outer);
  b.clipBox([w, 0.12, l], [cx, y - 0.06, cz], 0, { surface: 'metal' }); // from a lit floor nobody sees up through a grating into the dark
  for (const [a, c, d, e] of rails) railing(m, [[a, y, c], [d, y, e]]);
}
/** Open steel stair with rails. Same arguments as b.stairs. */
function steps(b: LevelBuilder, x: number, y: number, z: number, dir: number, w: number, rise: number, run: number, sides: number[] = [-1, 1]) {
  b.stairs(x, y, z, dir, w, rise, run, { mat: 'tread_plate', side: 'painted_metal_grey', surface: 'metal', solid: false });
  { // end the walking ramp flush with the landing: left alone it leaves a lip that guards will not cross
    const c = b.clips[b.clips.length - 1], d = 0.29, e = c.m.elements; c.half[2] -= d / 2; e[12] += e[8] * d / 2; e[13] += e[9] * d / 2; e[14] += e[10] * d / 2; const g = dir * Math.PI / 180, k = run - 0.07; b.clipBox([w, 0.1, 0.2], [x - Math.sin(g) * k, y + rise - 0.05, z - Math.cos(g) * k], dir, { surface: 'metal' }); }
  const a = dir * Math.PI / 180, dx = -Math.sin(a), dz = -Math.cos(a), px = Math.cos(a), pz = -Math.sin(a);
  for (const s of sides) railing(b.detail, [[x + px * s * w / 2, y, z + pz * s * w / 2], [x + px * s * w / 2 + dx * run, y + rise, z + pz * s * w / 2 + dz * run]], { kick: false });
}
/** Where a duct goes up: one straight shaft with a fitter's rungs in it. `n`: the wall that carries them, `out0` and `out1`: where the duct goes on at the foot and at the top. */
function riser(b: LevelBuilder, id: string, x: number, z: number, y0: number, y1: number, n: [number, number], out0: [number, number], out1: [number, number]) {
  const d = b.detail, G = 'galvanised', wx = x + n[0] * 0.5, wz = z + n[1] * 0.5, P = (a: number, out: number, y: number): V3 => [wx - n[0] * out - n[1] * a, y, wz - n[1] * out + n[0] * a], sz = (a: number, t: number, h: number): V3 => (n[0] ? [t, h, a] : [a, h, t]);
  b.air(x - 0.5, y0, z - 0.5, x + 0.5, y1 + 1.0, z + 0.5, { wall: 'vent_metal_c', floor: 'vent_metal_c', ceil: 'vent_metal_c' }, { space: 'vent', damp: 1, density: 5 });
  for (let y = y0 + 0.3; y < y1 + 0.95; y += 0.3) { d.tube(G, [P(-0.18, 0, y), P(-0.18, 0.13, y), P(-0.15, 0.15, y), P(0.15, 0.15, y), P(0.18, 0.13, y), P(0.18, 0, y)], 0.012, { seg: 6 }); for (const s of [-1, 1]) d.box(G, sz(0.05, 0.006, 0.05), P(s * 0.18, 0.004, y)); }
  // angle iron over the folds of the sheets, all round
  for (let y = Math.ceil(y0 + 0.3); y < y1 + 0.8; y++) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) d.box('painted_metal_grey', a ? [0.022, 0.035, 1] : [1, 0.035, 0.022], [x + a * 0.489, y, z + c * 0.489]);
  const edge = (o: [number, number], y: number) => d.box('painted_metal_grey', o[0] ? [0.04, 0.03, 1] : [1, 0.03, 0.04], [x + o[0] * 0.52, y, z + o[1] * 0.52], { tess: 3 }); edge(out1, y1 + 0.012); edge(out0, y0 + 0.985);
  b.climb({ id: 'riser_' + id, path: [[x + n[0] * 0.05, y0, z + n[1] * 0.05], [x + n[0] * 0.05, y1, z + n[1] * 0.05]], n, tight: true, exits: [{ at: y0, to: [x + out0[0], y0, z + out0[1]] }, { at: y1, to: [x + out1[0], y1, z + out1[1]] }] });
}
/** Fixed grille in a duct floor: you can look and shoot through it. */
function floorGrille(b: LevelBuilder, x: number, z: number, y0: number, y1: number, s = 0.8) {
  b.air(x - s / 2, y0, z - s / 2, x + s / 2, y1, z + s / 2, { wall: 'vent_metal_c', floor: 'vent_metal_c', ceil: 'vent_metal_c' }, { space: 'vent' });
  b.detail.quad('vent_grate#two', [x - s / 2, y1 - 0.01, z + s / 2], [x + s / 2, y1 - 0.01, z + s / 2], [x + s / 2, y1 - 0.01, z - s / 2], [x - s / 2, y1 - 0.01, z - s / 2], { uv: [[0, 0], [1.4, 0], [1.4, 1.4], [0, 1.4]] });
  b.clipBox([s, 0.04, s], [x, y1 - 0.02, z], 0, { surface: 'metal', sight: false, bullet: false });
}
/** High-bay sodium pendant. `y` is the lamp, hung from the vault. */
function bay(b: LevelBuilder, id: string, x: number, y: number, z: number, power = 34, o: object = {}) {
  const roof = SPRING + (CROWN - SPRING) * Math.sqrt(Math.max(0, 1 - (x / 12.5) ** 2)) - 0.1;
  b.light({ id, type: 'spot', dir: [0, -1, 0], angle: 76, color: SOD, power, radius: 0.18, range: 26, group: 'vault', hitR: 0.32, pos: [x, y, z], fixture: { prop: 'pendant_industrial', pos: [x, roof, z], yaw: 0, o: { drop: Math.max(0.2, roof - y - 0.35) } }, ...o });
}
/** The boat: the prop's curved hull as a shape that collides exactly as drawn, with wet paint and finer light. */
function boat(b: LevelBuilder) {
  const t = new MeshBuilder(); props.submarine(t, { hatch: true, lights: true, seed: 4, rails: false });
  for (const [q, zs] of [[1, [-13, -10, -6.5, -1, 0.4]], [-1, [-13, -10, -8.75]], [-1, [-7.25, -4, -1, 0.4]], [1, [10.5, 13, 16, 18]], [-1, [10.5, 13, 16, 18]]] as [number, number[]][]) railing(t, zs.map((z) => [q * deckHalf(z), 1.55, z] as V3), { wire: true, m: 'galvanised', r: 0.013, h: 0.95, solid: false });
  repaint(t, -0.75);
  const wet: Record<string, string> = { hull_black: 'hull_black#spec0.55', hull_red: 'hull_red#spec0.3' };
  b.shape((m) => {
    const c = new MeshBuilder(); c.colliders = t.colliders;
    for (const [k, p] of t.parts) { const q = c.part(wet[k] ?? k); q.pos = p.pos.slice(); q.nor = p.nor.slice(); q.uv = p.uv.slice(); q.tint = p.tint.slice(); q.idx = p.idx.slice(); if (wet[k]) split(q, 1.15); }
    m.add(c, [0, BOAT, 0]);
  }, { collide: false });
  for (const k of ['hull_black', 'hull_red']) { const p = t.parts.get(k); if (!p) continue; const tris: number[] = []; for (const i of p.idx) tris.push(p.pos[i * 3], p.pos[i * 3 + 1] + BOAT, p.pos[i * 3 + 2]); b.meshColliders.push({ mat: k, surface: matInfo(k).surface, tris, sight: true }); }
}
/** Cut the hull plating at height `h`: red below, black above, the same on both sides. */
function repaint(t: MeshBuilder, h: number) {
  const src = ['hull_black', 'hull_red'].map((k) => t.parts.get(k)).filter((p) => !!p).map((p) => ({ pos: p!.pos.slice(), nor: p!.nor.slice(), uv: p!.uv.slice(), tint: p!.tint.slice(), idx: p!.idx.slice() }));
  const out = { up: t.part('hull_black'), lo: t.part('hull_red') }; for (const p of [out.up, out.lo]) { p.pos = []; p.nor = []; p.uv = []; p.tint = []; p.idx = []; }
  type Vx = number[]; const mix = (a: Vx, b: Vx, k: number) => a.map((x, i) => x + (b[i] - x) * k);
  const put = (p: typeof out.up, poly: Vx[]) => { if (poly.length < 3) return; const b = p.tint.length; for (const q of poly) { p.pos.push(q[0], q[1], q[2]); p.nor.push(q[3], q[4], q[5]); p.uv.push(q[6], q[7]); p.tint.push(q[8]); } for (let i = 1; i < poly.length - 1; i++) p.idx.push(b, b + i, b + i + 1); };
  src.forEach((p, part) => { for (let i = 0; i < p.idx.length; i += 3) {
    const v = [0, 1, 2].map((k) => { const n = p.idx[i + k]; return [...p.pos.slice(n * 3, n * 3 + 3), ...p.nor.slice(n * 3, n * 3 + 3), ...p.uv.slice(n * 2, n * 2 + 2), p.tint[n]]; });
    if (!part && v.every((q) => q[1] > 1)) { put(out.up, v); continue; } // deck, fin and sail stay black
    const up: Vx[] = [], lo: Vx[] = []; for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3], A = a[1] - h, B = b[1] - h; (A >= 0 ? up : lo).push(a); if ((A >= 0) !== (B >= 0)) { const m = mix(a, b, A / (A - B)); up.push(m); lo.push(m); } } put(out.up, up); put(out.lo, lo);
  } });
}
/** Half-width of the walking deck. */
const deckHalf = (z: number) => (z < 0 ? 1.12 - Math.max(0, -z - 6) * 0.045 : 1.12 - Math.max(0, z - 12) * 0.05) - 0.04;
/** Halve every edge longer than `max`, sharing midpoints, so lamps draw pools on big smooth plates. */
function split(p: { pos: number[]; nor: number[]; uv: number[]; tint: number[]; idx: number[] }, max: number) {
  for (let pass = 0; pass < 2; pass++) {
    const mid = new Map<string, number>(), out: number[] = [], L = (a: number, c: number) => Math.hypot(p.pos[a * 3] - p.pos[c * 3], p.pos[a * 3 + 1] - p.pos[c * 3 + 1], p.pos[a * 3 + 2] - p.pos[c * 3 + 2]);
    const half = (a: number, c: number) => { const k = a < c ? `${a},${c}` : `${c},${a}`; let i = mid.get(k); if (i === undefined) { i = p.tint.length; for (let e = 0; e < 3; e++) p.pos.push((p.pos[a * 3 + e] + p.pos[c * 3 + e]) / 2); const n = [0, 1, 2].map((e) => p.nor[a * 3 + e] + p.nor[c * 3 + e]), l = Math.hypot(...n) || 1; p.nor.push(n[0] / l, n[1] / l, n[2] / l); p.uv.push((p.uv[a * 2] + p.uv[c * 2]) / 2, (p.uv[a * 2 + 1] + p.uv[c * 2 + 1]) / 2); p.tint.push((p.tint[a] + p.tint[c]) / 2); mid.set(k, i); } return i; };
    let any = false;
    for (let i = 0; i < p.idx.length; i += 3) {
      const [a, c, d] = [p.idx[i], p.idx[i + 1], p.idx[i + 2]], e = [L(a, c) > max, L(c, d) > max, L(d, a) > max], n = +e[0] + +e[1] + +e[2]; if (!n) { out.push(a, c, d); continue; } any = true;
      if (n === 3) { const x = half(a, c), y = half(c, d), z = half(d, a); out.push(a, x, z, x, c, y, z, y, d, x, y, z); }
      else if (n === 1) { const [u, v, w] = e[0] ? [a, c, d] : e[1] ? [c, d, a] : [d, a, c], x = half(u, v); out.push(u, x, w, x, v, w); }
      else { const [u, v, w] = !e[0] ? [d, a, c] : !e[1] ? [a, c, d] : [c, d, a], x = half(u, v), y = half(w, u); out.push(u, x, y, x, v, w, x, w, y); }
    }
    p.idx = out; if (!any) break;
  }
}

export function build(b: LevelBuilder) {
  b.ambient = [0.003, 0.004, 0.006]; b.exposure = 1.9;
  shell(b); dock(b); below(b); westRooms(b); eastRooms(b); catwalks(b); cabin(b); ducts(b); lights(b); machines(b); dress(b); marks(b);
}

function shell(b: LevelBuilder) {
  b.mats({ wall: 'pen_concrete_b', floor: 'concrete_stained_b', ceil: 'pen_concrete_b' });
  b.air(-12.5, 0, -30, 12.5, SPRING, 30, { ceil: 'none' }, { space: 'hangar', density: 3.2, name: 'pen' });
  b.air(-12.5, SPRING, -30, 12.5, CROWN + 0.2, 30, { px: 'none', nx: 'none', ceil: 'none', floor: 'none' }, { space: 'hangar', density: 1.5, name: 'vault' });
  const N = 10, P = (i: number): [number, number] => { const a = Math.PI - i / N * Math.PI; return [12.5 * Math.cos(a), SPRING + (CROWN - SPRING) * Math.sin(a)]; };
  for (let k = 0; k < 6; k++) for (let i = 0; i < N; i++) { const [x0, y0] = P(i), [x1, y1] = P(i + 1), z0 = -30 + k * 10, z1 = z0 + 10; b.face('pen_concrete_b', [x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1], { density: 1.6 }); }
  // ribs and piers
  for (const z of [-20.4, -10, 0, 10, 20]) {
    b.shape((m) => { for (let i = 0; i < N; i++) { const s = (k: number, d: number): [number, number] => { const a = Math.PI - k / N * Math.PI; return [(12.5 - d) * Math.cos(a), SPRING + (CROWN - SPRING - d) * Math.sin(a)]; }; const [ax, ay] = s(i, 0.55), [bx, by] = s(i + 1, 0.55), [cx, cy] = s(i, 0), [dx, dy] = s(i + 1, 0), h = 0.45; m.quad('pen_concrete', [ax, ay, z - h], [bx, by, z - h], [bx, by, z + h], [ax, ay, z + h]); m.quad('pen_concrete', [cx, cy, z + h], [ax, ay, z + h], [bx, by, z + h], [dx, dy, z + h]); m.quad('pen_concrete', [ax, ay, z - h], [cx, cy, z - h], [dx, dy, z - h], [bx, by, z - h]); } }, { collide: false });
    for (const s of [-1, 1]) b.detail.box('pen_concrete', [0.5, 0.2, 0.9], [s * 12.25, SPRING - 0.1, z], { tess: 1 }); // the impost each rib stands on, flat enough that nobody on the gantry has his eyes in it
  }
  // crane rails, from the pier at the end of the gantry to the sea gate: the crane never comes nearer than z 8, and nobody up there walks into its girder
  for (const s of [-1, 1]) { b.detail.box('rust_metal', [0.3, 0.34, 29], [s * 11.6, SPRING - 0.2, 14.5], { tess: 2 }); b.detail.box('galvanised_b', [0.07, 0.09, 29], [s * 11.2, SPRING + 0.02, 14.5], { tess: 2 }); for (let z = 0.8; z < 29; z += 2.4) b.detail.box('rust_metal', [1.3, 0.12, 0.2], [s * 11.85, SPRING - 0.42, z], { tess: 2 }); }
}

function dock(b: LevelBuilder) {
  for (const [z0, z1] of [[-27, -9], [-9, 9], [9, 27]]) {
    b.air(-5.5, -2.5, z0, 5.5, 0, z1, { wall: 'pen_concrete_b', floor: 'algae_concrete', pz: 'rivet_plate' }, { space: 'hangar', density: 3.5, name: 'dock' });
    b.air(-4.5, F, z0, 4.5, -2.5, z1, { wall: 'algae_concrete', floor: 'concrete_stained_b', pz: 'rivet_plate' }, { space: 'hangar', density: 3.5, name: 'dockfloor' });
  }
  // dock stair, west
  b.air(-7.1, F, 9.4, -5.5, 0, 18, { wall: 'algae_concrete', floor: 'concrete_stained_b' }, { space: 'hangar', name: 'dockstair' });
  b.air(-5.6, F, 16.6, -4.4, -2.5, 18, { wall: 'algae_concrete', floor: 'concrete_stained_b' }, { space: 'hangar' });
  b.stairs(-6.3, F, 16.9, 0, 1.58, -F, 7.4, { mat: 'concrete_stained', side: 'algae_concrete' });
  railing(b.detail, [[-5.54, -2.48, 13.2], [-5.54, 0.02, 9.5]], { kick: false }); // where the stair runs open along the dock
  boat(b);
  // keel blocks
  const keel = (z: number) => { const st: [number, number][] = [[-19, -1.95], [-15.5, -2.75], [-11, -3.25], [-5, -3.38], [9, -3.38], [14, -3.23], [17.5, -2.77]]; let i = 0; while (i < st.length - 2 && z > st[i + 1][0]) i++; const k = (z - st[i][0]) / (st[i + 1][0] - st[i][0]); return BOAT + st[i][1] + (st[i + 1][1] - st[i][1]) * k; };
  for (let z = -15.4; z <= 17; z += 2.3) { const t = keel(z) + 0.04, h = t - F; b.detail.box('concrete_stained_b', [1.1, h - 0.3, 0.8], [0, F + (h - 0.3) / 2, z], { tess: 0.6 }); b.detail.box('castle_wood_b', [1.0, 0.32, 0.6], [0, t - 0.15, z], { tess: 0.8 }); b.clipBox([1.1, h, 0.8], [0, F + h / 2, z], 0, { surface: 'concrete' }); }
  // breast shores between the walls and the hull
  for (const z of [-16.6, -7.6, -1.6, 5.2, 20.2]) for (const s of [-1, 1]) { const hx = z > 19 ? 1.5 : z < -13 ? 1.95 : 2.45; b.detail.box('castle_beam', [5.45 - hx, 0.26, 0.26], [s * (5.45 + hx) / 2, -0.22, z], { tess: 1 }); b.detail.box('castle_wood_b', [0.14, 0.5, 0.5], [s * (hx + 0.06), -0.3, z]); b.detail.box('castle_wood_b', [0.1, 0.6, 0.6], [s * 5.45, -0.32, z]); b.clipBox([5.45 - hx, 0.26, 0.26], [s * (5.45 + hx) / 2, -0.22, z], 0, { surface: 'wood', sight: false }); }
  // coping stones
  for (const s of [-1, 1]) for (const [z0, z1] of s < 0 ? [[-27, 9.4]] : [[-27, 27]]) b.detail.box('warning_stripe', [0.22, 0.012, z1 - z0], [s * 5.63, 0.006, (z0 + z1) / 2], { tess: 1.5 });
  // sea gate above the caisson
  b.detail.box('rivet_plate', [11.6, 7.2, 0.3], [0, 3.6, 29.82], { tess: 1.4 }); for (let x = -5.4; x <= 5.5; x += 1.8) b.detail.box('rust_metal', [0.24, 7.2, 0.24], [x, 3.6, 29.6], { tess: 1.4 }); for (const y of [1.2, 3.6, 6]) b.detail.box('rust_metal', [11.6, 0.28, 0.2], [0, y, 29.55], { tess: 1.4 }); b.clipBox([11.8, 7.2, 0.6], [0, 3.6, 29.7], 0, { surface: 'metal' });
  // stair well rails
  railing(b.detail, [[-7.15, 0, 9.5], [-7.15, 0, 18.05], [-5.5, 0, 18.05]]);
}

function below(b: LevelBuilder) {
  const wet = { wall: 'algae_concrete', floor: 'concrete_stained_b', ceil: 'pen_concrete_b' };
  b.air(1.8, F, -62, 4.2, -2.9, -26.9, wet, { space: 'stonehall', name: 'outfall' });
  // lamp niches behind bars: the only light the yard spends down here. They throw a barred patch across the water, and leave the rest to you
  const niche = (x: number, s: 1 | -1, z: number) => { b.air(Math.min(x, x + s * 0.85), F + 0.75, z - 0.65, Math.max(x, x + s * 0.85), F + 1.85, z + 0.65, { wall: 'brick_c', floor: 'brick_c', ceil: 'brick_c' }, { space: 'stonehall' }); for (let k = -2; k <= 2; k++) b.detail.box('rust_metal', [0.035, 1.12, 0.035], [x + s * 0.06, F + 1.3, z + k * 0.24]); for (const y of [0.92, 1.68]) b.detail.box('rust_metal', [0.03, 0.05, 1.3], [x + s * 0.06, F + y, z]); b.clipBox([0.08, 1.14, 1.32], [x + s * 0.07, F + 1.3, z], 0, { surface: 'metal', sight: false }); };
  niche(1.8, -1, -53.2); niche(8, 1, -14.2);
  // arched crown
  b.shape((m) => { for (const [z, zEnd, gap] of [[-62, -56, -1], [-56, -50, -1], [-50, -44, -1], [-44, -38, -1], [-38, -36.6, 0], [-36.6, -33, -1], [-33, -31.4, 4], [-31.4, -27, -1]]) for (const [i, [x0, y0, x1, y1]] of [[1.8, -3.75, 2.05, -3.3], [2.05, -3.3, 2.5, -3.0], [2.5, -3.0, 3.5, -3.0], [3.5, -3.0, 3.95, -3.3], [3.95, -3.3, 4.2, -3.75]].entries()) { if (i === gap) continue; const z1 = zEnd; m.quad('brick_c', [x0, y0, z], [x1, y1, z], [x1, y1, z1], [x0, y0, z1]); } });
  // culvert
  b.air(4.2, F, -33, 8, -2.9, -31.4, wet, { space: 'stonehall', name: 'culvert' }); b.air(6.4, F, -31.4, 8, -2.9, -4, wet, { space: 'stonehall', name: 'culvert' });
  for (const z of [-19, -9.4]) { b.air(4.5, F, z - 0.75, 6.4, -3.55, z + 0.75, { wall: 'rust_metal', floor: 'concrete_stained_b', ceil: 'rust_metal' }, { space: 'stonehall' }); }
  b.air(8, F, -5.6, 11, -2.9, -4, wet, { space: 'stonehall', name: 'culvert' });
  b.air(9.4, F, -13.35, 11, 0, -5.6, { wall: 'pen_concrete_b', floor: 'concrete_stained_b' }, { space: 'stairwell', name: 'eaststair' });
  b.stairs(10.2, F, -5.9, 0, 1.58, -F, 7.4, { mat: 'concrete_stained', side: 'pen_concrete' });
  railing(b.detail, [[9.35, 0, -13.35], [9.35, 0, -5.55], [11.05, 0, -5.55], [11.05, 0, -13.35]]);
  // pump room and its lobby
  b.air(-1.6, F, -38, 1.8, -1.4, -36.6, wet, { space: 'smallroom', name: 'lobby' }); b.stairs(1.4, F, -37.3, 90, 1.38, 1.5, 2.2, { mat: 'concrete_stained' }); b.solid(-1.6, F, -38, -0.8, F + 1.5, -36.6, { floor: 'concrete_stained_b' });
  b.air(-11, -3.6, -42.4, -1.8, -0.4, -33, { wall: 'military_wall_two_tone', floor: 'concrete_stained_b', ceil: 'concrete_wall_b' }, { space: 'garage', name: 'pumps' });
  b.door('pump', -1.7, -3.6, -37.3, 'z', { mat: 'door_steel', metal: true, wall: 0.2, frame: 'painted_metal_grey', hinge: 'lo' });
  // stair up to the quay
  b.air(-12.9, -3.6, -42.4, -11.4, 2.4, -35.4, { wall: 'military_wall_two_tone', floor: 'concrete_stained_b', ceil: 'concrete_wall_b' }, { space: 'stairwell', name: 'pumpstair' }); b.air(-12.9, 0, -35.4, -11.4, 2.4, -30.2, { wall: 'military_wall_two_tone', floor: 'concrete_stained_b', ceil: 'concrete_wall_b' }, { space: 'corridor', name: 'pumpstair' });
  b.opening(-11.2, -3.6, -41.5, 'z', 1.1, 2.1, 0.42); b.stairs(-12.15, -3.6, -40.6, 180, 1.48, 3.6, 5.2, { mat: 'concrete_stained_b' });
  b.door('north', -11.85, 0, -30.1, 'x', { mat: 'door_steel_b', metal: true, frame: 'painted_metal_grey' });
}

function westRooms(b: LevelBuilder) {
  b.air(-22, 0, -20, -12.9, 4.4, -8, { wall: 'brick_painted', floor: 'concrete_stained_b', ceil: 'corrugated' }, { space: 'garage', name: 'workshop' }); b.opening(-12.7, 0, -14.6, 'z', 5.2, 3.3, 0.42, { wall: 'pen_concrete', ceil: 'pen_concrete' });
  b.air(-19.6, -1.3, -18, -18.2, 0, -11, { wall: 'algae_concrete', floor: 'concrete_stained_b' }, { space: 'garage', name: 'pit' });
  b.air(-21.2, 0, -6, -12.9, 2.8, 2, { wall: 'military_wall_two_tone', floor: 'linoleum', ceil: 'plaster_cracked_c' }, { space: 'smallroom', name: 'mess' }); b.door('mess', -12.7, 0, 0.6, 'z', { mat: 'painted_door', wall: 0.4, frame: 'painted_metal_grey' }); b.opening(-12.7, 1.05, -3.2, 'z', 1.5, 0.9, 0.42, { wall: 'painted_metal_grey', floor: 'painted_metal_grey', ceil: 'painted_metal_grey' });
  b.air(-18.4, 0, 4.3, -12.9, 2.8, 10.6, { wall: 'plaster_cracked_c', floor: 'concrete_stained_b', ceil: 'concrete_wall_b' }, { space: 'smallroom', name: 'divers' }); 
  // the divers' well: a ladder shaft and a short tunnel out through the dock wall. The sill is over two metres off the dock floor, so it waits for the water.
  b.air(-15, WELL, 5.4, -13.9, 0.01, 6.6, { wall: 'algae_concrete', floor: 'concrete_stained_b' }, { space: 'vent', name: 'culvert' });
  b.air(-14, WELL, 5.4, -4.45, WELL + 1.95, 6.6, { wall: 'algae_concrete', floor: 'concrete_stained_b', ceil: 'algae_concrete' }, { space: 'vent', name: 'culvert' });
  railing(b.detail, [[-15.06, 0, 5.34], [-15.06, 0, 6.66]]); railing(b.detail, [[-13.84, 0, 5.34], [-13.84, 0, 6.66]]);
  for (const z of [5.33, 6.67]) b.detail.box('hazard_floor', [1.3, 0.012, 0.12], [-14.45, 0.006, z]);
  b.door('divers', -12.7, 0, 9.7, 'z', { mat: 'door_steel_b', metal: true, wall: 0.4, frame: 'painted_metal_grey' });
  b.air(-18, 0, 13, -12.9, 3.6, 19, { wall: 'plaster_cracked', floor: 'floorboards', ceil: 'plaster_cracked_b' }, { space: 'stonehall', name: 'chapel' }); b.opening(-12.7, 0, 16, 'z', 3.4, 3.0, 0.42, { wall: 'plaster_cracked', ceil: 'plaster_cracked' });
}

function eastRooms(b: LevelBuilder) {
  b.air(12.9, 0, -25, 19.6, 3.8, -11, { wall: 'concrete_wall_b', floor: 'concrete_stained_b', ceil: 'concrete_wall_c' }, { space: 'garage', name: 'torpedoes' }); b.opening(12.7, 0, -17.2, 'z', 3.2, 3.0, 0.42, { wall: 'warning_stripe', ceil: 'rust_metal' });
  b.air(12.9, 0, -4, 18.2, 2.7, 3.4, { wall: 'military_wall_two_tone_b', floor: 'linoleum_b', ceil: 'plaster_cracked_c' }, { space: 'office', name: 'duty' }); b.door('duty', 12.7, 0, 2.4, 'z', { mat: 'painted_door_b', wall: 0.4, frame: 'painted_metal_grey', hinge: 'hi' }); b.opening(12.7, 1.0, -1.2, 'z', 2.4, 1.1, 0.42, { wall: 'painted_metal_grey', floor: 'painted_metal_grey', ceil: 'painted_metal_grey' });
  b.air(12.9, 0, 8, 21, 4.4, 20, { wall: 'brick_painted_b', floor: 'concrete_stained_b', ceil: 'concrete_wall_b' }, { space: 'garage', name: 'plant' }); b.door('plant', 12.7, 0, 14, 'z', { mat: 'door_steel', metal: true, wall: 0.4, frame: 'painted_metal_grey', w: 1.1 });
}

function catwalks(b: LevelBuilder) {
  const X = 11.1, W = 12.48, P = 9.9;
  for (const s of [-1, 1]) {
    const d = (x0: number, z0: number, x1: number, z1: number, y: number, r: [number, number, number, number][]) => deck(b, Math.min(s * x0, s * x1), z0, Math.max(s * x0, s * x1), z1, y, r.map(([a, c, e, f]) => [s * a, c, s * e, f]));
    // lower walk, and the platform its upper stair starts from
    const end = s < 0 ? 4 : 6;
    d(X, -15.6, W, end, L1, s < 0 ? [[X, -14.2, X, end], [W, -15.6, X, -15.6]] : [[X, -14.2, X, -7.2], [X, -2.4, X, end], [W, -15.6, X, -15.6]]);
    d(P, -15.6, X, -14.2, L1, [[P, -15.6, P, -14.2], [P, -14.2, X, -14.2]]);
    steps(b, s * 11.78, 0, end + 4.6, 0, 1.25, L1, 4.6, [-s]);
    steps(b, s * 10.5, L1, -15.6, 0, 1.15, L2 - L1, 4.6);
    // upper walk
    const top = s < 0 ? -24.6 : -21.6, bot = s < 0 ? -3 : -11.7;
    d(X, top, W, bot, L2, s < 0 ? [[X, top, X, -21.6], [X, -20.2, X, -13.3], [X, -11.7, X, -8.7], [X, -7.3, X, bot], [W, top, X, top], [W, bot, X, bot]] : [[X, -20.2, X, -13.3], [W, top, X, top], [W, bot, X, bot]]);
    d(P, -21.6, X, -20.2, L2, [[P, -21.6, P, -20.2], [P, -21.6, X, -21.6]]);
    for (const [y, a, z] of [[L1, -15, end], [L2, top + 0.4, bot]]) for (let q = a; q < z; q += 2.6) { b.detail.box('painted_metal_grey', [1.3, 0.08, 0.08], [s * 11.85, y - 0.24, q], { tess: 2 }); b.detail.box('painted_metal_grey', [0.07, 1.25, 0.07], [s * 11.95, y - 0.72, q], { rot: [0, 0, s * 0.86], tess: 2 }); }
  }
  // the gantry over the boat, and the spur to the torpedo hoist
  // one length of rail is out over the west side of the dock, with a chain across: the way down in a hurry
  b.detail.tube('hull_black', [[-4.6, L2 + 0.95, -13.3], [-4.2, L2 + 0.72, -13.32], [-3.9, L2 + 0.66, -13.33], [-3.6, L2 + 0.72, -13.32], [-3.2, L2 + 0.95, -13.3]], 0.014, { seg: 4 });
  deck(b, -X, -13.3, X, -11.7, L2, [[-X, -13.3, -4.6, -13.3], [-3.2, -13.3, X, -13.3], [-X, -11.7, X, -11.7]]);
  for (const x of [-8, -4, 0, 4, 8]) for (const z of [-13.3, -11.7]) b.detail.box('galvanised_b', [0.035, SPRING + 3.4 - L2 - Math.abs(x) * 0.12, 0.035], [x, L2 + (SPRING + 3.4 - L2 - Math.abs(x) * 0.12) / 2, z], { tess: 2 });
  deck(b, -X, -8.7, -8.4, -7.3, L2, [[-X, -8.7, -8.4, -8.7], [-X, -7.3, -8.4, -7.3], [-8.4, -8.7, -8.4, -7.3]]);
  // canvas lashed to the spur's rails against the drip: crouch behind it and nobody below has you
  const dodge = (x0: number, z0: number, x1: number, z1: number, h: number) => { const n = 5, P = (k: number, y: number): V3 => [x0 + (x1 - x0) * k, L2 + y, z0 + (z1 - z0) * k]; for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, s0 = h - (i % 2 ? 0.05 : 0), s1 = h - (i % 2 ? 0 : 0.05); b.detail.quad('canvas_olive#two', P(a, 0.06), P(c, 0.06), P(c, s1), P(a, s0), { tess: 0.6 }); } b.clipBox([Math.abs(x1 - x0) + 0.03, h - 0.06, Math.abs(z1 - z0) + 0.03], [(x0 + x1) / 2, L2 + 0.03 + h / 2, (z0 + z1) / 2], 0, { surface: 'wood', bullet: false }); };
  dodge(-11.05, -8.72, -8.38, -8.72, 0.98); dodge(-11.05, -7.28, -8.38, -7.28, 0.98); dodge(-8.36, -8.7, -8.36, -7.3, 0.84);
  // hoist rail over the brow
  b.detail.box('painted_metal_yellow', [0.24, 0.3, 8.4], [-7.2, 5.35, -7.4], { tess: 1.4 }); for (const z of [-11.2, -3.6]) for (const q of [-0.09, 0.09]) b.detail.box('galvanised_b', [0.03, 4.6, 0.03], [-7.2 + q, 7.8, z], { tess: 2 });
  // brow
  b.prop('gangway', -3.35, 0, -8, 90, { l: 4.6, rise: 0.95, w: 1.1 });
}

function cabin(b: LevelBuilder) {
  const w = 'painted_metal_grey_b', o = { wall: w, floor: w, ceil: w };
  b.solid(7.2, L1 - 0.25, -7.2, 11.09, 5.55, -2.4, { wall: 'corrugated_c', floor: 'rust_metal_b', ceil: 'painted_metal_grey_b' });
  b.air(7.35, L1, -7.05, 10.94, 5.35, -2.55, { wall: 'office_panel_b', floor: 'linoleum_b', ceil: 'painted_metal_grey' }, { space: 'smallroom', name: 'cabin', density: 6 });
  b.air(7.19, 3.85, -6.7, 7.36, 5.05, -2.95, o); b.air(8, 3.85, -7.21, 10.4, 5.05, -7.04, o); b.air(7.7, 3.85, -2.56, 9.6, 5.05, -2.39, o);
  b.door('cabin', 11.015, L1, -3.3, 'z', { mat: 'painted_door_b', wall: 0.16, w: 0.9, frame: 'painted_metal_grey', hinge: 'hi' });
  const post = (x: number, y0: number, y1: number, z: number) => b.detail.box('painted_metal_grey', [0.07, y1 - y0, 0.07], [x, (y0 + y1) / 2, z], { tess: 1 });
  for (const z of [-6.7, -4.83, -2.95]) post(7.275, 3.85, 5.05, z); for (const x of [8, 9.2, 10.4]) post(x, 3.85, 5.05, -7.125); for (const x of [7.7, 9.6]) post(x, 3.85, 5.05, -2.475);
  // fixed panes: 20 mm glass stops a pistol bullet
  const pane = (x: number, z: number, w: number, side: boolean) => { const h = 0.6; if (side) b.detail.quad('glass_dirty#blend#two', [x - w / 2, 4.45 - h, z], [x + w / 2, 4.45 - h, z], [x + w / 2, 4.45 + h, z], [x - w / 2, 4.45 + h, z], { tess: 0.6 }); else b.detail.quad('glass_dirty#blend#two', [x, 4.45 - h, z + w / 2], [x, 4.45 - h, z - w / 2], [x, 4.45 + h, z - w / 2], [x, 4.45 + h, z + w / 2], { tess: 0.6 }); b.clipBox(side ? [w, 1.2, 0.03] : [0.03, 1.2, w], [x, 4.45, z], 0, { surface: 'ice', sight: false }); };
  pane(7.23, -5.765, 1.87, false); pane(9.2, -7.125, 2.4, true); pane(8.65, -2.475, 1.9, true);
  // legs and braces
  for (const [x, z] of [[7.5, -6.9], [9.1, -6.9], [7.5, -2.7], [11.25, -2.7]]) { b.detail.box('painted_metal_grey', [0.22, L1 - 0.25, 0.22], [x, (L1 - 0.25) / 2, z], { tess: 1 }); b.clipBox([0.24, 2.6, 0.24], [x, 1.3, z], 0, { surface: 'metal' }); }
  b.detail.box('painted_metal_grey', [0.06, 0.06, 4.9], [7.5, 1.35, -4.8], { rot: [0.56, 0, 0], tess: 1.4 }); b.detail.box('painted_metal_grey', [0.06, 0.06, 4.9], [7.5, 1.35, -4.8], { rot: [-0.56, 0, 0], tess: 1.4 });
}

function ducts(b: LevelBuilder) {
  b.duct([[-13.4, 1.2, -33], [-18, 1.2, -33]], { mat: 'vent_metal_c' }); riser(b, 'west', -18, -33, 1.2, 4.7, [-1, 0], [1, 0], [0, 1]); b.duct([[-18, 4.7, -33], [-18, 4.7, -24.4]], { mat: 'vent_metal_c' });
  b.duct([[-18, 4.7, -28], [-20.2, 4.7, -28], [-20.2, 4.7, -7]], { mat: 'vent_metal_c' }); riser(b, 'down', -20.2, -7, 3.1, 4.7, [-1, 0], [0, 1], [0, -1]); b.duct([[-20.2, 3.1, -7], [-20.2, 3.1, -2], [-13.0, 3.1, -2]], { mat: 'vent_metal_c' });
  b.grate('stairduct', [-12.9, 1.7, -33], [1, 0, 0]); b.grate('l1duct', [-12.5, 3.6, -2], [1, 0, 0]);
  floorGrille(b, -20.2, -16.4, 4.4, 4.7); floorGrille(b, -20.2, -10.5, 4.4, 4.7); floorGrille(b, -17.1, -2, 2.8, 3.1);
  // cable loft
  b.air(-18.6, L2, -25, -12.9, 8.1, -20.6, { wall: 'concrete_wall_b', floor: 'concrete_stained_b', ceil: 'concrete_wall_b' }, { space: 'smallroom', name: 'loft' });
  b.door('loft', -12.7, L2, -22.9, 'z', { swing: -1, /* inwards: outside the vault is lower than its top edge */ mat: 'door_steel_b', metal: true, wall: 0.4, frame: 'painted_metal_grey' }); b.opening(-12.7, L2 + 1.0, -21.5, 'z', 0.9, 0.5, 0.42, { wall: 'pen_concrete', floor: 'pen_concrete', ceil: 'pen_concrete' });
  // divers' store to the chapel, behind the icon wall
  b.duct([[-17.2, 0.9, 11.1], [-17.2, 0.9, 12.5]], { mat: 'vent_metal_c' }); b.grate('chapelduct', [-17.2, 1.4, 13], [0, 0, 1]); b.grate('diversduct', [-17.2, 1.4, 10.6], [0, 0, -1]);
  // plant room, over the duty office, to the lower walk north of the cabin
  b.duct([[15.6, 1.5, 7.5], [15.6, 1.5, 5.8]], { mat: 'vent_metal_c' }); riser(b, 'east', 15.6, 5.8, 1.5, 3.1, [1, 0], [0, 1], [0, -1]); b.duct([[15.6, 3.1, 5.8], [15.6, 3.1, -8.6], [13.0, 3.1, -8.6]], { mat: 'vent_metal_c' });
  b.grate('plantduct', [15.6, 2.0, 8], [0, 0, 1]); b.grate('eastduct', [12.5, 3.6, -8.6], [-1, 0, 0]); floorGrille(b, 15.6, -1.4, 2.7, 3.1);
}

function lights(b: LevelBuilder) {
  // sodium over the quays: pools, with dark between
  bay(b, 'v1', -8.6, 6.2, -23.5, 18, { angle: 54 }); bay(b, 'v2', -8.6, 6.0, -4.2, 24, { angle: 58 }); bay(b, 'v3', 9, 6.2, -23, 19, { angle: 54 }); bay(b, 'v4', 8.4, 6.4, 2.4, 28);
  bay(b, 'v5', 0, 8.6, -13.2, 20, { angle: 50 }); bay(b, 'v6', 0, 9.6, 1.4, 26, { angle: 54 });
  const fl = (id: string, x: number, y: number, z: number, yaw: number, dir: V3, power: number, o: object = {}) => b.lamp('flood', x, y, z, { id, yaw, dir, color: SOD, power, angle: 52, range: 28, group: 'vault', ...o });
  fl('f1', -12.3, 6.9, 15.5, 90, [1.05, -1, 0.05], 34, { angle: 40 }); fl('f2', 12.3, 6.9, 19, -90, [-0.7, -1, -0.1], 42); fl('f3', -4.2, 6.6, 29.4, 180, [0.25, -0.62, -1], 60, { range: 34 }); fl('f4', 4.2, 6.6, 29.4, 180, [-0.2, -0.75, -1], 40, { range: 30 });
  // work lamps under the hull, until the water takes them
  const wk = (id: string, x: number, z: number, yaw: number, dir: V3, power: number, angle = 58) => b.light({ id, type: 'spot', dir, angle, color: COLD, power, radius: 0.12, range: 24, group: 'dockwork', pos: [x + Math.sin(yaw * Math.PI / 180) * 0.25, F + 1.72, z + Math.cos(yaw * Math.PI / 180) * 0.25], fixture: { prop: 'work_lamp', pos: [x, F, z], yaw } });
  wk('w1', 3.5, -25.2, -35, [-0.55, 0.62, 0.78], 34, 40); wk('w2', -3.9, -9, 60, [0.75, 0.5, 0.45], 13, 44); wk('w3', 3.9, 8.5, -60, [-0.75, 0.5, 0.45], 13, 44);
  // she has to stand out from the dark behind her: narrow floods from both catwalks rake the sail and the casing
  const rk = (id: string, x: number, z: number, yaw: number, dir: V3, power: number, angle: number) => b.lamp('flood', x, 8.7, z, { id, yaw, dir, color: SOD, power, angle, range: 30, group: 'vault' });
  rk('r1', 12.3, 13, -90, [-0.86, -0.52, -0.42], 230, 20); rk('r2', -12.3, -2.5, 90, [0.86, -0.52, 0.42], 230, 20); rk('r3', 12.3, -10, -90, [-0.8, -0.56, -0.5], 150, 28);
  // dock wall bulkheads
  for (const [i, x, z] of [[1, 1, -13.5], [2, 1, -3.5], [3, -1, 6], [4, 1, 17.5], [5, 1, 25]]) b.lamp('cage', x * 5.5, -0.62, z, { id: 'b' + i, yaw: -x * 90, pos: [x * 5.34, -0.62, z], color: WARM, power: 2.2, range: 12, group: 'dockwall' });
  // the way out: one in the passage from the divers' well, two low on the west wall under the quay. Between them it stays dark
  b.lamp('cage', -9.3, WELL + 1.62, 5.46, { id: 'q1', yaw: 0, pos: [-9.3, WELL + 1.62, 5.62], color: WARM, power: 1.5, range: 8 });
  for (const [i, z] of [[1, -7.6], [2, -18.4]]) b.lamp('cage', -5.5, -1.2, z, { id: 'q' + (i + 1), yaw: 90, pos: [-5.34, -1.2, z], color: WARM, power: 1.5, range: 10, group: 'dockwall' });
  const cage = (id: string, x: number, y: number, z: number, yaw: number, power = 3.6, o: object = {}) => { const a = yaw * Math.PI / 180; b.lamp('cage', x, y, z, { id, yaw, color: WARM, power, range: 13, pos: [x + Math.sin(a) * 0.2, y, z + Math.cos(a) * 0.2], ...o }); };
  cage('c1', -12.5, 2.2, -2.9, 90); cage('c3', 12.5, 2.4, 4.9, -90, 3.2); cage('c4', 12.5, 2.5, 21, -90); cage('c5', -10.4, 2.5, -30, 0, 3.4); cage('c6', 9.6, 2.5, -30, 0, 2.6); cage('c7', -12.5, 7.9, -20.4, 90, 1.5); cage('c8', 12.5, 7.7, -16, -90, 2.6);
  // below
  cage('o0', 0.95, F + 1.45, -53.2, 90, 8); cage('o1', 1.8, -3.55, -44.5, 90, 5); cage('o2', 1.8, -2.0, -36.4, 90, 3); cage('k1', 8, -3.3, -30, -90, 2.8); cage('k2', 8.85, F + 1.45, -14.2, -90, 7); cage('o3', 1.8, -3.5, -32.4, 90, 2.4);
  b.lamp('batten', -5, -0.4, -36, { id: 'p1', color: TUBE, power: 7, range: 14 }); b.lamp('batten', -8.6, -0.4, -40.6, { id: 'p2', color: TUBE, power: 4, range: 12 }); cage('p3', -12.9, 1.9, -34.6, 90, 2.4);
  // workshop
  b.lamp('batten', -16.4, 4.4, -17.2, { id: 's1', color: TUBE, power: 9, range: 15, po: { drop: 0.9, shade: true }, pos: [-16.4, 3.35, -17.2] }); b.lamp('batten', -15.6, 4.4, -10.4, { id: 's2', color: TUBE, power: 7, range: 14, po: { drop: 0.9, shade: true }, pos: [-15.6, 3.35, -10.4] });
  b.light({ id: 'weld', type: 'point', pos: [-20.6, 1.0, -9.6], color: [0.7, 0.85, 1], power: 22, range: 24, flash: true, breakable: false, radius: 0.04 });
  // mess, divers, chapel
  b.light({ id: 'm1', pos: [-17.1, 1.72, -3.4], color: WARM, power: 4.4, range: 11, fixture: { prop: 'pendant_office', pos: [-17.1, 2.8, -3.4], yaw: 0, o: { drop: 0.85 } } }); b.lamp('batten', -19.4, 2.8, 0.6, { id: 'm2', color: TUBE, power: 4.5, range: 9 });
  b.lamp('emergency', -15.9, 2.35, 4.3, { id: 'd1', yaw: 0, power: 0.7, range: 8 });
  // the Commodore prays at the step: the altar candles light him and the open carpet from the side the crawlway looks from, and the stand behind him goes over when he falls into it (people.ts)
  b.light({ id: 'h3', pos: [-17.26, 1.52, 15.5], color: [1, 0.62, 0.28], power: 2.4, range: 9, breakable: false, radius: 0.08 }); b.light({ id: 'h2', pos: [STAND[0], 1.38, STAND[2]], color: [1, 0.62, 0.28], power: 1.5, range: 8, breakable: false, radius: 0.05 });
  // east rooms
  cage('t1', 19.6, 3.2, -18, -90, 3.8); cage('t2', 16.2, 3.0, -11, 180, 3); cage('t3', 19.6, 2.9, -12.3, -90, 3.4);
  b.lamp('fluoro', 16.4, 2.7, 1, { id: 'u1', power: 6, range: 10 }); b.lamp('desk', 13.47, 0.742, -2.06, { id: 'u2', yaw: 90 });
  cage('g1', 15.4, 3.4, 20, 180, 4.2); cage('g2', 21, 3.2, 10.5, -90, 3.6); b.light({ id: 'fire', type: 'spot', dir: [-1, -0.5, 0], angle: 44, pos: [18.3, 0.62, 15.6], color: [1, 0.42, 0.12], power: 4.5, range: 9, breakable: false, radius: 0.15 });
  b.light({ id: 'brazier', pos: [-11.05, 1.12, -5.4], color: [1, 0.45, 0.13], power: 2.6, range: 10, breakable: false, radius: 0.15 }); b.light({ id: 'rangefire', pos: [-20.1, 0.6, -0.1], color: [1, 0.45, 0.14], power: 0.7, range: 6, breakable: false, radius: 0.1 });
  cage('l1', -18.6, 7.4, -21.4, 90, 1.5);
  b.lamp('batten', 9.6, 5.35, -4.9, { id: 'n1', color: TUBE, power: 5.5, range: 13 });
}

/** Things that move: drawn and lit one by one, driven by machines.ts. */
function machines(b: LevelBuilder) {
  b.dynProp('crane', 'gantry_crane', 0, SPRING + 0.07, 20.4, 0, { span: 22.4, trolley: -8.8 }, false);
  b.dynProp('hook', 'crane_hook', -8.8, SPRING - 0.33, 20.4, 0, { drop: 3.1 }, false);
  b.dynProp('load', 'm4_load', -8.8, 2.55, 20.4, 0, {}, false);
  b.dynProp('torp', 'torpedo', TORP.x, TORP.y - 0.27, TORP.z, 0, { collide: false }, false);
  b.dynProp('cart', 'm4_cart', 16.23, 0, -21.9, 0, {}, true);
  b.dynProp('stand', 'candle_stand', ...STAND, 20, {}, true); b.dynProp('standout', 'candle_stand', ...STAND, 20, { on: false }, false);
  b.dynProp('set', 'm4_set', -16.3, 0.46, 7.1, 0, {}, false);
  b.dynProp('pane', 'm4_pane', 7.275, 4.45, -3.89, 0, {}, true);
  for (const z of [-10, -6]) b.prop('m4_hoist', TORP.x, 5.2, z, 90, { drop: 1.15 });
}
/** Battery cells on a pallet, slung from the hook. */
props.m4_load = (m) => { m.box('castle_wood_b', [1.6, 0.14, 1.6], [0, 0.07, 0], { tess: 1 }); for (const x of [-0.5, 0, 0.5]) for (const z of [-0.5, 0, 0.5]) { m.box('barrel_side_b', [0.44, 0.92, 0.44], [x, 0.62, z], { tess: 1.2, bevel: 0.02 }); m.cyl('copper_bullet', 0.03, 0.03, 0.09, [x - 0.1, 1.07, z], { seg: 6 }); m.cyl('copper_bullet', 0.03, 0.03, 0.09, [x + 0.1, 1.07, z], { seg: 6 }); } for (const s of [-1, 1]) for (const t of [-1, 1]) m.tube('galvanised_b', [[s * 0.78, 0.1, t * 0.78], [s * 0.76, 1.1, t * 0.76], [0, 1.95, 0]], 0.014, { seg: 4 }); };
/** The sliding light in the cabin front: 20 mm glass in a steel frame. */
props.m4_pane = (m) => { m.quad('glass_dirty#blend#two', [0, -0.55, 0.88], [0, -0.55, -0.88], [0, 0.55, -0.88], [0, 0.55, 0.88], { tess: 0.6 }); for (const z of [-0.9, 0.9]) m.box('painted_metal_grey', [0.05, 1.2, 0.05], [0, 0, z]); for (const y of [-0.575, 0.575]) m.box('painted_metal_grey', [0.05, 0.05, 1.8], [0, y, 0]); m.collide([0.05, 1.2, 1.86], [0, 0, 0], { surface: 'ice', sight: false } as never); };

function marks(b: LevelBuilder) {
  const M: [string, number, number, number, number][] = [
    ['start', 3, F, -57.5, 180],
    // Varga
    ['v_cabin', 8.2, L1, -3.95, 90], ['v_gantry', 0.4, L2, -12.5, 180], ['v_mess', -16.45, 0, -3.4, 90], ['v_chapel', -16.0, 0, 15.7, 108], ['v_land', -8.8, 0, 11.4, 180], ['v_brow', -7.2, 0, -8, -90], ['v_deck', 0.2, 0.95, -7.2, 180], ['v_safe', 16.4, 0, -2.4, 180],
    // Sorin
    ['s_cabin', 11.8, L1, 0.4, 180], ['s_gantry', -8.6, L2, -12.5, 90], ['s_mess', -11.6, 0, -0.9, -90], ['s_chapel', -13.3, 0, 14.75, -90], ['s_land', -10.9, 0, 12.2, -90], ['s_brow', -8.9, 0, -6.4, 0], ['s_safe', 13.6, 0, 2.4, 90],
    // everyone else
    ['harju', 8.6, L1, -5.75, 90], ['harju2', 10.4, L1, -6.08, 0], ['lund1', -9.2, 0, -26.4, -90], ['lund2', -8.6, 0, -17.6, 90], ['lund3', -9.9, 0, 3, -90], ['lund4', -8.4, 0, 21.5, -90],
    ['belov1', -8.5, 0, -4.4, 125], ['belov2', -10.45, 0, -4.75, 45], ['dragan1', -11.8, L2, -19.2, -90], ['dragan2', -2, L2, -12.5, 180], ['dragan3', 11.8, L2, -14.5, 90], ['ilic1', -11.8, L1, -14.0, -90], ['ilic2', -11.8, L1, 2.9, -90],
    ['oksa1', 7.4, 0, -25, 90], ['oksa2', 15.0, 0, -17.2, -90], ['oksa3', 16.9, 0, -12.4, 0], ['oksa4', 7.6, 0, 6.4, 90], ['petar1', -3, 0, 28.4, 0], ['petar2', 8.6, 0, 24, 90], ['petar3', 9.4, 0, 11.6, 90],
    ['toma', -14.6, 0, -18.8, 0], ['toma2', -16.4, 0, -17.6, 180], ['mirek', -19.9, 0, -9.6, 90], ['yanko', -4.0, -3.6, -41.1, 0], ['yanko2', -10.2, -3.6, -37.4, 90], ['yanko3', -3.0, -3.6, -38.8, 180],
    ['sava', -17.85, 0, -3.8, -90], ['juro', -19.95, 0, -0.1, 90], ['bruno1', 17.5, 0, 15.6, -90], ['bruno2', 17.6, 0, 9.5, 0], ['bruno3', 10.2, 0, 14.4, 90],
    ['flee1', -12.1, 0, -28.6, 0], ['flee2', 11.6, 0, 22.4, -90], ['nav_plant', 16, 0, 12, 0], ['nav_pump', -6, -3.6, -38, 0], ['nav_chapel', -15, 0, 15, 0], ['nav_loft', -15, L2, -22.6, 0], ['nav_divers', -15, 0, 9, 0],
  ];
  for (const [n, x, y, z, a] of M) b.mark(n, x, y, z, a);
}
