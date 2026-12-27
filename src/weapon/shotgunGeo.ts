import { MeshBuilder, type V2 } from '../core/mesh';
import { CUT, P, blade, block, button, loft, plate, section, strip, turned, type Ring } from './gunKit';
import { collect, smoothNormals, unwrap, type Atlas, type Tri } from './unwrap';

/**
 * The Ferrant 12: a gas-operated twelve-bore of our own. No such gun and no such maker ever were. What it has from real ones is what they all share: tube under the barrel,
 * loading gate in the belly, port and handle on the right, a bolt that stays back on the last shot. Its own: the flat receiver that goes down to the stock in two steps, a slim
 * fore-end with one long finger groove, and a silencer in two stages hung below the bore, so that its top lies under the line of sight.
 * Offline only, like gunsGeo.ts: `npx tsx src/weapon/bakeShotgun.ts`. Millimetres: f forward, y up from the bore, x right. Sheet and data are its own; the other six stay as they are.
 */
export const SHEET: [number, number] = [1024, 1024];
/** the web of the right hand over the wrist of the stock */
export const FRAME = { scale: 1, hand: [-36, -24] as V2, bore: 0 };
export const FERRANT = { port: [112, 192], portY: 10, gate: [98, 176], gateX: 11.8, tubeY: -27, mouth: 176, breech: 192, travel: 66, muzzle: 976, butt: -295, bead: [21, 652] as V2, lifter: [-38, 101] as V2 };
const F = FERRANT;

/** Receiver at f: height of its top, with or without the port cut into its right side and the gate into its belly. */
function box(f: number, top: number, port = false, gate = false): Ring {
  const xr = port ? -9 : 17.5, yb = gate ? -14.5 : -43, h = (y: number) => Math.min(y, top - 7.5), g = F.gateX;
  return ([[-g, -43], [-g, yb], [g, yb], [g, -43], [15.6, -40.6], [17.5, -36.5], [17.5, h(-F.portY)], [xr, h(-F.portY)], [xr, h(F.portY)], [17.5, h(F.portY)], [15.2, top - 3], [9, top], [-9, top], [-15.2, top - 3], [-17.5, h(F.portY)], [-17.5, -36.5], [-15.6, -40.6]] as V2[]).map(([x, y]) => P(x, y, f));
}
/** Rounded section of the stock between two heights. */
const oval = (f: number, top: number, bot: number, hw: number, k = 1): Ring => { const m = (top + bot) / 2, h = (top - bot) / 2; return section([[hw * 0.34, m - h], [hw * 0.76, m - h * 0.86], [hw * 0.97, m - h * 0.5], [hw, m - h * 0.08], [hw * 0.95, m + h * 0.42], [hw * 0.72 * k, m + h * 0.84], [hw * 0.3 * k, m + h]], f); };
const round = (r: number, y: number, f: number, n = 14): Ring => Array.from({ length: n }, (_, k) => { const a = (k + 0.5) / n * Math.PI * 2; return P(Math.cos(a) * r, y + Math.sin(a) * r, f); });

export const PARTS: Record<string, (b: MeshBuilder) => void> = {
  body(b) {
    // receiver, two steps down to the stock
    const [p0, p1] = F.port, [g0, g1] = F.gate, T = 19.5, st: [number, number, boolean, boolean][] = [[-13, 3.5, false, false], [5, 4.5, false, false], [8, 12, false, false], [25, 12.5, false, false], [29, T, false, false], [g0, T, false, false], [g0, T, false, true], [p0, T, false, true], [p0, T, true, true], [g1, T, true, true], [g1, T, true, false], [p1, T, true, false], [p1, T, false, false], [211, T, false, false]];
    const rings = st.map((s) => box(...s)), inside = (i: number, k: number) => ((st[i]?.[2] || st[i + 1]?.[2]) && k >= 6 && k <= 8) || ((st[i]?.[3] || st[i + 1]?.[3]) && k >= 0 && k <= 2); rings.push(box(214, T).map(([x, y, z]) => [x * 0.96, -0.012 + (y + 0.012) * 0.965, z]));
    loft(b, 'nickel', rings, { capA: true, capB: true, mats: (i, k) => (inside(i, k) ? 'inner' : 'nickel') });
    // the magazine's mouth in the front wall of the gate, with its follower
    turned(b, 'steel', [[11.3, g1 - 0.4], [11.3, g1 - 1.4], [10.4, g1 - 1.6]], 14, { y: F.tubeY }); turned(b, 'follower', [[10.2, g1 - 0.6], [9.2, g1 - 2.4], [5, g1 - 3]], 14, { y: F.tubeY, capB: true, inside: true });
    // chamber: a dark hole with a bright rim in the front wall of the port
    turned(b, 'steel', [[12.4, p1 - 0.3], [10.6, p1 - 0.5]], 14, { inside: true }); turned(b, 'dark', [[10.6, p1 - 0.45], [0.5, p1 - 0.4]], 14, { inside: true });
    // guard, safety, pins
    strip(b, 'nickel', [[103, -42], [101, -53], [94, -64], [80, -70.5], [50, -70.5], [36, -66], [25, -56], [14, -48], [2, -43]], 5.6, [4, 3, 2.6, 2.4, 2.4, 2.6, 3, 4, 5]);
    for (const s of [1, -1]) { button(b, 'steel', 32, -37, 4.4, s * 17, s * (s > 0 ? 20.5 : 18.2), 8); button(b, 'steel', 206, -20, 3.2, s * 17, s * 18.4, 7); }
    // barrel, bead
    turned(b, 'nickel', [[13, 212], [13, 232], [12, 262], [11, 420], [10.5, 560], [10.3, 676]], 14);
    block(b, 'nickel', 643, 660, 9, 15.6, -2.6, 2.6, 0.6); plate(b, 'nickel', [[650, 15], [654, 15], [653.4, 20.4], [650.6, 20.4]], -0.7, 0.7);
    loft(b, 'bead', [round(0.5, F.bead[0], 649.4, 6), round(1.7, F.bead[0], 650.6, 6), round(1.7, F.bead[0], 653, 6), round(0.6, F.bead[0], 654.4, 6)], { capA: true, capB: true });
    // tube with its knurled cap, ring that ties it to the barrel (and lets the gas in)
    turned(b, 'nickel', [[12.7, 212], [12.7, 558]], 14, { y: F.tubeY }); turned(b, 'knurl', [[12.7, 556], [14.6, 557.5], [14.6, 577], [12.4, 580.5], [7, 583]], 14, { y: F.tubeY, capB: true });
    turned(b, 'nickel', [[12.6, 452], [15, 453.4], [15, 478.6], [12.6, 480]], 14, { y: F.tubeY }); plate(b, 'nickel', [[454, -14], [478, -14], [474, -5], [458, -5]], -8, 8, 1.2);
    // fore-end: slim, one long groove for the fingers
    const H: V2[] = [[8, -46.6], [15.6, -43.4], [20.4, -36], [21.8, -27], [21.2, -20.4], [17.6, -15.2], [18.2, -9], [20.2, -4], [18.8, 1.6], [13.6, 4]], fore = (f: number, k: number, g = 1): Ring => section(H.map(([x, v], i) => [(i === 5 || i === 6 ? x + (21 - x) * (1 - g) : x) * k, F.tubeY + 5 + (v - F.tubeY - 5) * (0.35 + 0.65 * k)]), f);
    loft(b, 'walnut', [fore(215, 1, 0), fore(232, 1.02, 0), fore(246, 1.03, 1), fore(330, 1.01, 1), fore(420, 0.97, 1), fore(434, 0.95, 0), fore(446, 0.9, 0), fore(450, 0.8, 0)], { capA: true, capB: true });
    // stock: wrist, comb, belly; a half pistol grip; pad
    loft(b, 'walnut', [oval(-12, 3, -42.4, 16.8), oval(-28, -1.5, -43, 16), oval(-52, -9.5, -47, 14.8), oval(-74, -14, -54, 14.8), oval(-94, -14.5, -62, 16.2, 0.96), oval(-112, -11.5, -69, 17.8, 0.86), oval(-128, -10.4, -75, 18.8, 0.8), oval(-200, -14, -104, 20.6, 0.8), oval(-276, -19, -138, 21, 0.86)], { capA: true, capB: true });
    loft(b, 'rubber', [oval(-276, -18.8, -138.2, 21, 0.86), oval(-289, -20, -143, 21, 0.86), oval(F.butt, -23, -140, 17.5, 0.8)], { capA: true, capB: true });
    blade(b, 'walnut', [[5, -41], [0, -54], [-6, -70], [-14, -88], [-19, -101]], [[-42, -40], [-46, -58], [-51, -74], [-57, -90], [-60, -105]], [14.4, 14.6, 15.4, 16, 15.4], CUT.round); blade(b, 'steel', [[-18.4, -100], [-20, -103]], [[-59.4, -104], [-60, -107.4]], 15.8, CUT.round);
    // sling: a swivel under the stock, one on the cap of the tube
    for (const [f, y] of [[-222, -112], [566, -41]] as V2[]) strip(b, 'steel', [[f - 8, y + 2], [f - 8, y - 9], [f - 5, y - 12], [f + 5, y - 12], [f + 8, y - 9], [f + 8, y + 2]], 1.6, 2.6);
    // silencer: knurled collar on the bore, then two chambers hung below it, level on top
    turned(b, 'knurl', [[10.3, 668], [15.4, 669], [17, 671], [17, 688], [15, 690.5]], 16, { capB: true });
    const can = (r: number, f: number): Ring => round(r, 16 - r, f, 20), c2 = 24.4;
    loft(b, 'can', [can(24, 688), can(28.4, 689.4), can(30, 692.5), can(30, 704), can(28.8, 705.2), can(28.8, 708.2), can(30, 709.4), can(30, 838), can(28.6, 842), can(c2 + 0.6, 844.4), can(c2, 846), can(c2, 960), can(c2 - 1.2, 961.2), can(c2 - 1.2, 964.4), can(c2, 965.6), can(c2, 973), can(c2 - 2.4, F.muzzle)], { capA: true });
    const front = can(c2 - 2.4, F.muzzle), hole = (r: number, f: number): Ring => round(r, 0, f, 20); loft(b, 'can', [front, hole(10.4, F.muzzle)], { flip: true }); loft(b, 'dark', [hole(10.4, F.muzzle), hole(9.6, F.muzzle - 10)], { flip: true, capB: true });
  },
  /** bolt and handle, forward */
  moving(b) {
    turned(b, 'bolt', [[9.4, 124], [9.6, 125], [9.6, 186], [8.6, 191.4], [3, 191.6]], 14, { capA: true, capB: true }); block(b, 'bolt', 126, 184, -7, 4, -6, 10.6, 0.8);
    loft(b, 'bolt', [[4.2, 8], [4, 19], [3.4, 22], [4.6, 27], [5.4, 32], [5.2, 35], [3.4, 36.4]].map(([r, x]) => Array.from({ length: 10 }, (_, k) => { const a = (k + 0.5) / 10 * Math.PI * 2; return P(x, Math.sin(a) * r, 171 + Math.cos(a) * r * (x > 24 ? 1.35 : 1)); })), { capA: true, capB: true });
  },
  /** the gate: a spring-loaded lifter that closes the belly */
  lever(b) { const [y, f] = F.lifter, e = F.gate[1]; plate(b, 'steel', [[f, y - 2], [e - 3, y - 2.4], [e - 1.5, y - 0.4], [f, y + 0.6]], -10.6, 10.6, 0.5); block(b, 'steel', f, f + 8, y - 2, y + 4, -10, 10, 0.5); },
  trigger(b) { blade(b, 'steel', [[68, -40], [65.5, -48], [65.5, -55], [69.5, -63]], [[56, -40], [58.6, -48], [59.4, -56], [65.4, -65]], 3.6, CUT.oval); },
  /** cartridge, rim at f = 0, nose forward */
  shell(b) { turned(b, 'brass', [[1, 0], [10.6, 0], [11.2, 0.4], [11.2, 1.7], [10.2, 2], [10.25, 15.6]], 14, { capA: true, mats: (i) => (i ? 'brass' : 'base') }); turned(b, 'hull', [[10.05, 15.6], [10.05, 55.6], [9.2, 58], [7.6, 58.4], [1.2, 56.4]], 14, { capB: true, mats: (i) => (i > 1 ? 'crimp' : 'hull') }); },
  /** the same, fired: longer, its folds blown open */
  hull(b) { turned(b, 'brass', [[1, 0], [10.6, 0], [11.2, 0.4], [11.2, 1.7], [10.2, 2], [10.3, 15.6]], 14, { capA: true, mats: (i) => (i ? 'brass' : 'spent') }); turned(b, 'hull', [[10.1, 15.6], [10.2, 62], [10.7, 69]], 14); turned(b, 'dark', [[10.7, 69], [9.7, 68.4], [9.4, 40], [0.5, 40]], 14, { mats: (i) => (i ? 'dark' : 'hull') }); },
};

export function rawParts() { const o: Record<string, MeshBuilder> = {}; for (const [k, fn] of Object.entries(PARTS)) { const b = new MeshBuilder(); b.tess = 9; fn(b); o[k] = b; } return o; }
const DENS: Record<string, number> = { dark: 0.3, inner: 0.6, walnut: 1, can: 0.95, base: 2.2, spent: 2.2, crimp: 2, hull: 1.2, brass: 1.2, rubber: 0.7, bolt: 1.2 };
let cached: { atlas: Atlas; parts: Record<string, Tri[]> } | null = null;
export function shotgunGeometry() {
  if (cached) return cached; const parts: Record<string, Tri[]> = {}, all: Tri[] = []; for (const [k, b] of Object.entries(rawParts())) { const id = 'ferrant/' + k, t = collect(id, b); smoothNormals(t, 38); parts[id] = t; all.push(...t); }
  return (cached = { parts, atlas: unwrap(all, SHEET, (k) => DENS[k] ?? 1, 48, 1) });
}
