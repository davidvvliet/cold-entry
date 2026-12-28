import { MeshBuilder } from '../../core/mesh';
import { stud, type Kit, type RoomEntry, type RoomTable, type Run } from '../../core/hd/fitout';
import { coachLeaf, panelled, type Motif } from '../../core/hd/panelling';
import { cableLadder, nut, pipe, Plating, tube } from '../../core/hd/plating';
import { along } from '../../core/hd/joinery';
import { on, rosette } from '../../core/hd/rooms';
import { reface, repart } from '../../core/hd/repaint';
import { letters, stencil } from '../../core/hd/gala';
import { DOORS } from './build';
import { BODY, GAP, IN, PART, X } from './plan';
// The steward lights the coaches from his seat: passengers find a brass toggle in their compartment and nothing in the corridor.
const all = (n: string[], e: RoomEntry): Record<string, RoomEntry> => Object.fromEntries(n.map((q) => [q, e])), beds = (i: number) => ['a', 'b', 'c', 'd', 'e'].map((r) => `${i}${r}`);
const corridor: RoomEntry = { switch: 'none', wear: 0.35 }, lobby: RoomEntry = { switch: 'none', sill: 'none', wear: 0.8 }, bellows: RoomEntry = 'none', wet: RoomEntry = { foot: 'cove', switch: 'none', wear: 0.6 };
const STEEL = 'galvanised_b', BRASS = 'brass#spec0.4', BLACK = 'plastic_black', CREAM = 'plastic_cream';
/** Measures of the coach walls as their pictures have them (tools/textures/train.py): a board every 65 cm, inlay, dado rail, silk between pilasters. */
const LOW_BOARD = { u: [0.06, 0.59] as [number, number], y: [0.13, 0.84] as [number, number], prof: [[0, 0], [0.012, 0.0008], [0.05, 0.007], [0.054, 0.0072]] as [number, number][] }, RISE: [number, number][] = [[0.006, 0], [0.016, 0.0042], [0.02, 0.0045]], GILT = 'gold_frame', RAIL = { y: 0.885, r: 0.02, h: 0.012, mat: BRASS };
const MOTIFS: Motif[] = [
  { mat: /^coach_mahogany/, every: 0.65, boards: [LOW_BOARD, { u: [0.062, 0.588], y: [0.99, 1.93], prof: RISE, bead: GILT }], rails: [RAIL] },
  { mat: /^coach_maple/, every: 0.65, boards: [LOW_BOARD, { u: [0.052, 0.598], y: [1.0, 1.93], prof: RISE, bead: 'desk_wood_b' }], rails: [RAIL] },
  { mat: /^coach_walnut/, every: 1.3, boards: [{ ...LOW_BOARD, u: [0.07, 0.58], y: [0.14, 0.98] }, { ...LOW_BOARD, u: [0.72, 1.23], y: [0.14, 0.98] }, { u: [-0.046, 0.046], y: [1.06, 1.93], prof: [[0, 0], [0.004, 0.007], [0.012, 0.0085]] }], rails: [{ y: 1.045, r: 0.007, h: 0.006, mat: GILT }, { y: 1.94, r: 0.006, h: 0.005, mat: GILT }], strips: [{ u: 0.095, r: 0.0055, h: 0.004, y: [1.052, 1.934], mat: GILT }, { u: 1.205, r: 0.0055, h: 0.004, y: [1.052, 1.934], mat: GILT }] },
  { mat: /^coach_laminate/, every: 0.65, strips: [{ u: 0, r: 0.0085, h: 0.0025, y: [0.61, 1.995], mat: STEEL }, { u: 0, r: 0.0085, h: 0.0025, y: [0.12, 0.59], mat: STEEL }], rails: [{ y: 0.6, r: 0.0095, h: 0.004, mat: STEEL }] },
  { mat: /^coach_painted/, every: 1, rails: [{ y: 1.19, r: 0.016, h: 0.011, mat: 'desk_wood_b' }] },
];
/** Stretches of a wall, at one height, with nothing of the furniture in the way. */
function open(k: Kit, w: Run, y: number, high: number, least: number, d = 0.07): [number, number][] { const o: [number, number][] = [], q = 0.05; let a = -1; for (let x = 0.03; x < w.l - 0.03; x += q) { const ok = k.clear(w, x + q / 2, y, q, high, d); if (ok && a < 0) a = x; if (!ok || x + q >= w.l - 0.03) { if (a >= 0 && x - a >= least) o.push([a, x]); a = -1; } } return o; }
/** Sprayed on the walls of the vans, in the train's language: keep clear. */
const KEEP = 'FREIHALTEN';
/** The two vans: pressed posts over the boards, two rails with rings to lash the goods to, the steam pipe along the floor, lamps and brake fed from under the ceiling. */
function van(k: Kit, room: string, wires: number, air: number, say: [number, number, number][]) {
  const v = k.room(room), P = new Plating(k), G = 'painted_metal_grey', { m } = k; for (const near of say) { const w = letters(KEEP, 0.07), at = P.place(v, near, w, 0.07); if (at) { P.spare(k.at(at.w, at.x, at.y, 0), w + 0.06, 0.13); on(m, at.w, () => stencil(m, KEEP, at.x, at.y - 0.035, 0.07, 'enamel_white', 0.8)); } }
  // posts of the body, pressed hat section from floor to roof, behind the lashing rails; where a window or a door sits they stop at its frame
  const step = 0.8, H = v.max[1] - v.min[1], seen = new Set<string>(); for (let y0 = 0.1; y0 < H - 0.2; y0 += 0.1) for (const w of k.runs(v, y0)) { const t = w.ax ? 0 : 2; for (let n = 0; n * step < v.max[t] - v.min[t] - 0.2; n++) {
    const c = [0, 0, 0] as [number, number, number]; c[t] = v.min[t] + 0.4 + n * step; const x = w.u(c), id = (y: number) => `${w.ax} ${w.n} ${n} ${Math.round(y * 10)}`; if (x < 0.08 || x > w.l - 0.08 || seen.has(id(y0))) continue;
    const free = (y: number) => k.clear(w, x, y + 0.05, 0.09, 0.09, 0.012) && k.runs(v, y + 0.05).some((q) => q.ax === w.ax && q.n === w.n && Math.abs(q.plane - w.plane) < 0.01 && q.u(k.at(w, x, y, 0)) > 0.06 && q.u(k.at(w, x, y, 0)) < q.l - 0.06); let y1 = y0; while (y1 < H - 0.06 && free(y1)) { seen.add(id(y1)); y1 += 0.1; } if (y1 - y0 < 0.25) continue; const a = y0 < 0.15 ? 0.012 : y0, b = Math.min(H - 0.012, y1);
    on(m, w, () => { m.at([x, a, 0], [0, 0, Math.PI / 2], () => along(m, G, [[0, -0.05], [0.0025, -0.05], [0.0025, -0.03], [0.017, -0.023], [0.0185, -0.02], [0.0185, 0.02], [0.017, 0.023], [0.0025, 0.03], [0.0025, 0.05], [0, 0.05]], b - a, null, null, { tint: 0.72 })); for (let y = a + 0.08; y < b - 0.03; y += 0.4) for (const q of [-1, 1]) m.at([x + q * 0.04, y, 0.0025], [Math.PI / 2, 0, 0], () => MeshBuilder.prototype.lathe.call(m, G, [[0.0055, 0], [0.0003, 0.0026]], [0, 0, 0], { seg: 6, tess: 99, tint: 0.8 })); });
  } }
  for (const y of [0.6, 1.4]) for (const w of k.runs(v, y)) for (const [a, c] of open(k, w, y, 0.1, 0.5, 0.05)) on(m, w, () => {
    m.at([a, y, 0], [0, 0, 0], () => along(m, G, [[0, -0.036], [0.003, -0.036], [0.003, -0.024], [0.02, -0.019], [0.02, 0.019], [0.003, 0.024], [0.003, 0.036], [0, 0.036]], c - a, null, null, { tint: 0.8 }));
    for (let x = a + 0.05; x < c - 0.03; x += 0.1) m.box(BLACK, [0.042, 0.013, 0.0008], [x, y, 0.0204], { bevel: 0, tint: 0.5 });
    const n = Math.max(1, Math.round((c - a) / 0.9)); for (let i = 0; i < n; i++) { const x = a + (c - a) * (i + 0.5) / n; for (const h of [-0.03, 0.03]) nut(m, x + 0.05, y + h, 0.003, 0.006); if ((i + (y > 1 ? 1 : 0)) % 2) continue; m.box(STEEL, [0.036, 0.03, 0.006], [x, y, 0.0235], { bevel: 0.0015, tint: 0.8 }); const R = 0.026; tube(m, STEEL, Array.from({ length: 9 }, (_, q) => { const t = -Math.PI * 1.02 + q / 8 * Math.PI * 1.04; return [x + Math.cos(t) * R, y - 0.012 + Math.sin(t) * R * 1.25, 0.034] as [number, number, number]; }), 0.0036, { seg: 6 }); }
  });
  for (const w of k.runs(v, 0.1)) if (w.l > 3) for (const [a, c] of open(k, w, 0.1, 0.12, 1.2, 0.09)) on(m, w, () => m.at([a, 0.1, 0.048], [0, 0, 0], () => pipe(m, c - a, [c - a > w.l - 0.1, c - a > w.l - 0.1], 0.2, { r: 0.024, mat: 'pipe_lagged', joint: 3.4, back: true })));
  P.overhead(v, 2.41, wires, 0.13, (q, l, e, up) => cableLadder(q, l, e, up, { w: 0.16, seed: 17 }), 'x'); P.overhead(v, 2.44, air, 0.06, (q, l, e, up) => pipe(q, l, e, up, { r: 0.021, mat: 'painted_metal_red', joint: 3.1 }), 'x');
}
/** The bellows are rubber on canvas: the olive tent cloth stays with the classic picture. Its folds are drawn in the picture, one every 20 cm, and the strips that hang over them get the piece of it that belongs to their place, so that dust and wear lie on every ridge. */
function bellowsCloth(k: Kit) {
  const { b } = k, from = 'canvas_olive', to = 'bellows_canvas', S = 1.4, gap = (x: number) => { const u = ((x % (BODY + GAP)) + BODY + GAP) % (BODY + GAP); return u > BODY - 0.02 || u < 0.02; }; reface(b, from, to, (_f, v) => /^g\d$/.test(v?.o.name ?? '')); repart(b.detail, from, to, 1.15, (p) => gap(p[0]) && Math.abs(p[2]) < 0.62 && p[1] < 2.2);
  const q = b.detail.part(to); for (let i = 0; i < q.uv.length / 2; i++) { const [x, y, z] = q.pos.slice(i * 3, i * 3 + 3), n = q.nor.slice(i * 3, i * 3 + 3), a = Math.abs; q.uv[i * 2] = (a(n[0]) > 0.7 ? x + Math.sign(n[0]) * (a(z) - 0.52) : x) / S; q.uv[i * 2 + 1] = (a(n[1]) > 0.7 ? z : y) / S; }
}
/** What a carriage builder screws in: handrail under the corridor windows, strips over the joints of the panels, a slide for fresh air. */
function own(k: Kit) {
  for (const v of k.rooms()) panelled(k, v, MOTIFS); bellowsCloth(k);
  van(k, 'hold', -1.0, 1.0, [[X(0, 7.3), 1.9, -IN], [X(0, 4.2), 1.9, IN]]); van(k, 'mail', 1.0, -1.05, [[X(1, 9.0), 1.9, -IN]]);
  for (const d of k.b.doors) if (/^coach_door/.test(d.mat)) coachLeaf(k, d, { glass: d.mat.startsWith('coach_door_b'), wood: d.metal ? 'painted_metal_grey' : 'desk_wood', metal: d.mat.startsWith('coach_door_b') ? STEEL : BRASS });
  const { b, m } = k, outer = (n: string, y: number, side = -1) => { const v = b.vols.find((q) => q.air && q.o.name === n); return v ? k.runs(v, y).filter((w) => w.ax === 2 && w.n === -side && Math.abs(Math.abs(w.plane) - IN) < 0.02) : []; };
  for (const n of ['c2', 'c3', 'c4', 'c6', 'c7']) {
    const mat = n === 'c7' || n === 'c3' ? BRASS : STEEL, H = 0.795;
    for (const w of outer(n, H)) for (const [a, c] of open(k, w, H, 0.05, 0.6)) on(m, w, () => {
      m.tube(mat, [[a + 0.03, H, 0], [a + 0.03, H, 0.055], [c - 0.03, H, 0.055], [c - 0.03, H, 0]], 0.0125, { seg: 10 }); for (const x of [a + 0.03, c - 0.03]) rosette(m, x, H, 0.0125);
      const g = Math.max(1, Math.round((c - a) / 1.2)); for (let i = 1; i < g; i++) { const x = a + (c - a) * i / g; rosette(m, x, H - 0.03, 0.008); m.tube(mat, [[x, H - 0.03, 0], [x, H - 0.03, 0.045], [x, H - 0.006, 0.055]], 0.006, { seg: 6 }); }
    });
    // the joints of the outer wall's panels, under and over the windows
    for (const w of outer(n, 0.5)) for (let x = 1.2 - (w.at[0] % 1.2 + 1.2) % 1.2; x < w.l - 0.1; x += 1.2) if (x > 0.1 && k.clear(w, x, 0.52, 0.03, 0.42, 0.03)) on(m, w, () => { m.box(STEEL, [0.022, 0.46, 0.002], [x, 0.505, 0.001], { bevel: 0.0008, tint: 0.95 }); for (const y of [0.31, 0.505, 0.7]) m.at([x, y, 0.002], [Math.PI / 2, 0, 0], () => m.lathe('silver', [[0.004, 0], [0.0002, 0.0016]], [0, 0, 0], { seg: 6, flat: true })); });
  }
  // fresh air: a slotted plate with a knob, high on the outer wall of every compartment
  for (const i of [2, 3, 6]) for (const r of ['a', 'b', 'c', 'd', 'e']) for (const w of outer(`${i}${r}`, 2.3, 1)) { const x = w.l / 2 + 0.55; if (x + 0.2 > w.l || !k.clear(w, x, 2.3, 0.32, 0.09, 0.04)) continue; on(m, w, () => { m.box(i === 3 ? BRASS : STEEL, [0.28, 0.06, 0.006], [x, 2.3, 0.003], { bevel: 0.002 }); for (let q = 0; q < 8; q++) m.box(BLACK, [0.012, 0.034, 0.002], [x - 0.1 + q * 0.0286, 2.3, 0.0062], {}); m.tube(i === 3 ? BRASS : STEEL, [[x + 0.125, 2.3, 0.005], [x + 0.125, 2.3, 0.02]], 0.007, { seg: 8 }); }); }
  for (const i of [2, 3, 6]) for (const [no, r] of (['a', 'b', 'c', 'd', 'e'] as const).entries()) {
    const M = i === 3 ? BRASS : STEEL, v = b.vols.find((q) => q.air && q.o.name === `${i}${r}`), c = b.vols.find((q) => q.air && q.o.name === `c${i}`); if (!v || !c) continue;
    // the number beside the door, cut from the same sheet as the coach plates
    for (const w of k.runs(c, 1.62).filter((q) => q.ax === 2 && Math.abs(q.plane - PART) < 0.12)) { const x = w.u([X(i, DOORS[r] - 0.52), 1.62, w.plane]); if (x < 0.1 || x > w.l - 0.1 || !k.clear(w, x, 1.62, 0.1, 0.12, 0.04)) continue; const n = no + 1, u0 = (n % 2) * 0.5 + 0.043, v0 = 1 - Math.floor(n / 2) * 0.25 - 0.222; on(m, w, () => { m.box(M, [0.1, 0.125, 0.004], [x, 1.62, 0.002], { bevel: 0.0012 }); m.quad('coach_plates', [x - 0.042, 1.568, 0.0046], [x + 0.042, 1.568, 0.0046], [x + 0.042, 1.672, 0.0046], [x - 0.042, 1.672, 0.0046], { uv: [[u0, v0], [u0 + 0.086, v0], [u0 + 0.086, v0 + 0.194], [u0, v0 + 0.194]] }); for (const s of [-1, 1]) stud(m, x, 1.62 + s * 0.057, 0.004, 0.003, 0.9); }); }
    // under the window an ashtray with a lid that tips
    for (const w of outer(`${i}${r}`, 0.8, 1)) { const x = w.l / 2 - 0.34; if (!k.clear(w, x, 0.78, 0.13, 0.09, 0.05)) continue; on(m, w, () => { m.box(M, [0.112, 0.074, 0.034], [x, 0.78, 0.017], { bevel: 0.004 }); m.box(M, [0.118, 0.012, 0.04], [x, 0.82, 0.02], { bevel: 0.003, tint: 1.1 }); m.box(BLACK, [0.04, 0.003, 0.002], [x, 0.797, 0.0345], {}); for (const s of [-1, 1]) stud(m, x + s * 0.04, 0.757, 0.034, 0.003, 0.9); }); }
    // on the cross walls: a pair of hooks by the door, a socket for a razor by the window
    for (const w of k.runs(v, 1.66).filter((q) => q.ax === 0)) { const x = w.u([w.plane, 1.66, PART + 0.42]); for (const q of [-0.09, 0.09]) if (x + q > 0.05 && x + q < w.l - 0.05 && k.clear(w, x + q, 1.66, 0.06, 0.12, 0.06)) on(m, w, () => { m.box(M, [0.024, 0.07, 0.004], [x + q, 1.66, 0.002], { bevel: 0.0015 }); m.tube(M, [[x + q, 1.675, 0.004], [x + q, 1.67, 0.03], [x + q, 1.69, 0.052], [x + q, 1.712, 0.05]], [0.005, 0.0045, 0.004, 0.006], { seg: 7 }); m.tube(M, [[x + q, 1.645, 0.004], [x + q, 1.63, 0.02], [x + q, 1.64, 0.032]], [0.0045, 0.004, 0.005], { seg: 7 }); for (const h of [-0.026, 0.026]) stud(m, x + q, 1.66 + h, 0.004, 0.003, 0.9); });
      if (w.n > 0) { const s = w.u([w.plane, 1.3, IN - 0.24]); if (s > 0.08 && s < w.l - 0.08 && k.clear(w, s, 1.3, 0.13, 0.09, 0.04)) on(m, w, () => { m.box(CREAM, [0.12, 0.08, 0.011], [s, 1.3, 0.0055], { bevel: 0.004 }); for (const h of [-0.0095, 0.0095]) m.at([s - 0.025 + h, 1.3, 0.0112], [Math.PI / 2, 0, 0], () => m.lathe(BLACK, [[0.0028, 0], [0.0001, 0.0002]], [0, 0, 0], { seg: 6 })); m.box(BLACK, [0.012, 0.024, 0.008], [s + 0.03, 1.3, 0.013], { bevel: 0.002 }); for (const h of [-0.05, 0.05]) stud(m, s + h, 1.3, 0.011, 0.003, 0.9); }); } }
  }
}
export default {
  own,
  style: 'train',
  rooms: {
    ...all(['c2', 'c3', 'c4', 'c5', 'c6'], corridor), ...all(['v0e', 'v2w', 'v2e', 'v3w', 'v3e', 'v4w', 'v4e', 'v5w', 'v5e', 'v6w', 'v6e', 'v7w'], lobby), ...all(['2wc', '3wc', '6wc', '0e'], wet), ...all([0, 1, 2, 3, 4, 5, 6].map((i) => `g${i}`), bellows),
    ...all([...beds(2), ...beds(3), ...beds(6)], { switchAt: 1.45, wear: 0.3 }), r3: 'none', r6: 'none',
    // the vans: boards and iron, knocked about by barrows
    hold: { style: 'steel', supply: 'conduit', switch: 'sealed', socket: 'none', wear: 0.9 }, mail: { style: 'steel', supply: 'conduit', switch: 'none', socket: 'none', wear: 0.8 }, '0office': { foot: 'board', top: 'none', switch: 'sealed', wear: 0.7 }, c0: { foot: 'kick', switch: 'none', wear: 0.8 },
    '4galley': { foot: 'cove', switch: 'sealed', wear: 0.7 }, '4cold': { foot: 'cove', switch: 'none', strip: false, wear: 0.5 }, '4crew': { wear: 0.6 },
    // where money sits: moulded wood instead of kick plates
    dining: { foot: 'high', top: 'cove', sill: 'moulded', switch: 'none', wear: 0.2 }, cloak: { foot: 'high', switch: 'none', wear: 0.3 }, c7: { foot: 'high', top: 'cove', switch: 'none', wear: 0.15 }, '7parlour': { foot: 'high', top: 'cove', sill: 'moulded', wear: 0.1 }, '7bed': { foot: 'high', top: 'cove', sill: 'moulded', wear: 0.1 }, '7bath': { foot: 'tile', sill: 'none', wear: 0.2 },
  },
} satisfies RoomTable;
