import type { Kit, Parts, RoomEntry, RoomTable } from '../../core/hd/fitout';
import { rose } from '../../core/hd/joinery';
import type { Flight } from '../../core/hd/layout';
import { fuseBox, on } from '../../core/hd/rooms';
import { brassRail, buckets, doorcase, fields, galaLeaf, GOLD, letters, litWindow, PAINT, place, ring, SHINE, stairCarpet, stencil, switchboard, way } from '../../core/hd/gala';
import { dressFronts, dressStone, plinths } from '../../core/hd/fronts';
import type { V3 } from '../../core/mesh';
import { bridge, bridgeFronts } from './bridge';
import { boat, landings, washing, waterDoors } from './campo';
import { FRONTS, FZ, LIT, PANES, WL } from './canal';
import { old } from './old';
import { repaint } from './repaint';
import { B, C, DESK, edge, F, G_, S, T3, T4, U } from './plan';

const gala: Partial<Parts> = { foot: 'high', top: 'cornice', case: 'none', sill: 'none', supply: 'none', switch: 'none', socket: 'none', wear: 0.12, paint: PAINT, gild: true };
/** Behind the scenes: black walls, pipes on them, everything handled for a hundred years. */
const back: RoomEntry = { style: 'steel', foot: 'none', top: 'none', case: 'none', sill: 'none', wall: 'none', nosing: 'steel', wear: 0.75 };
/** The front of the house is stucco, silk and gold; ten metres further everything is black paint, iron and conduit. */
export default {
  style: 'none',
  rooms: {
    foyer: { ...gala, foot: 'marble' }, salon: gala, 'box corridor': { ...gala, top: 'cove', wear: 0.35 },
    cloakroom: { style: 'palace', top: 'none', case: 'none', wear: 0.4 }, pantry: { style: 'tile', socket: 'flush', nosing: 'steel', wear: 0.6 }, serving: { style: 'office', guard: true, litter: 0, nosing: 'steel', wear: 0.6 },
    stage: { ...back, supply: 'tray' }, gridiron: { ...back, socket: 'none' }, 'winch room': { ...back, supply: 'conduit' }, dock: { ...back, supply: 'conduit' },
    'trap room': { ...back, supply: 'conduit' }, 'arms store': { ...back, supply: 'conduit' }, understage: { ...back, foot: 'board', supply: 'conduit' }, 'pit corridor': { ...back, supply: 'conduit', foot: 'board' }, pit: { ...back, supply: 'none', switch: 'none' },
    instruments: 'barracks', 'band room': 'barracks', wardrobe: { style: 'barracks', supply: 'none', litter: 0.2, wear: 0.6 },
    'back stair': { style: 'barracks', case: 'none', wear: 1 }, 'pass stair': { style: 'barracks', case: 'none', wear: 0.8 }, 'water gate': { style: 'stone', supply: 'none', switch: 'none', nosing: 'worn' },
  },
  own,
} satisfies RoomTable;

function own(k: Kit) { old(k); front(k); canalWindows(k); bridge(k); waterDoors(k); washing(k); boat(k, -23.9, -39.0, 0.03); { const l = [...FRONTS, ...bridgeFronts(), ...landings(k)]; plinths(k.m, FRONTS, WL, 'istria', 'waterline_concrete', 'canal_steps_low', 'canal_steps'); dressFronts(k.m, l); dressStone(k.m, l); } house(k); behind(k); water(k); repaint(k); }
const boxes = (k: Kit, name: string) => k.b.vols.filter((v) => v.air && v.o.name === name);

/** Foyer, salon, box corridor. */
function front(k: Kit) {
  const { b, m } = k, [salon] = boxes(k, 'salon'); fields(k, salon, { foot: 0.34, head: 0.5, wide: 2.1 }); for (const v of boxes(k, 'box corridor')) fields(k, v, { foot: 0.32, head: 0.32, wide: 2.3 });
  for (const d of b.doors) if (/^(house|salon|cloak|box|passB)/.test(d.id) && !d.id.endsWith('E')) doorcase(k, d.mate ? { ...d, pos: [0, d.pos[1], d.pos[2]], w: 2 * d.w + 0.008 } : d); for (const x of [-5, 5]) { rose(m, PAINT, x, 2.3, 25.2, 0.62); rose(m, PAINT, x, 6.6, 25.6, 0.95); }
  for (const [id, room] of [['serve', 'salon'], ['pantry', 'foyer']]) { const d = b.doors.find((q) => q.id === id); if (d) { doorcase(k, d, PAINT, { room }); galaLeaf(k, d, room); } } // the waiters' doors: company sees the house's own, plain paint is for behind
  const f = ((b as typeof b & { flights?: Flight[] }).flights ?? []).find((q) => q.mat.startsWith('marble')); if (f) stairCarpet(m, f, 'carpet_exec', 1.36);
  way(m, [0, C + 0.0006, 22], [0, C + 0.0006, 29.4], 2.2); way(m, [0.4, C + 0.0006, 28.2], [-4.4, C + 0.0006, 28.7], 1.5, 0.4);
  for (const l of b.lights) { const q = (l as { fixture?: { prop: string; pos: V3; yaw: number } }).fixture; if (q?.prop === 'sconce') m.at(q.pos, [0, q.yaw * Math.PI / 180, 0], () => m.at([0, 0.15, 0.001], [Math.PI / 2, 0, 0], () => m.lathe(GOLD, [[0.13, 0], [0.128, 0.007], [0.118, 0.012], [0.108, 0.007], [0.09, 0.0055], [0.0004, 0.0055]], [0, 0, 0], { seg: 32, tint: SHINE }))); }
}
/** Lit windows along the canal: the theatre has crown glass and its red curtains tied back, neighbours have what neighbours have. */
function canalWindows(k: Kit) { PANES.forEach((q, i) => { const ours = Math.abs(q.at[2] - FZ) < 0.2, s = (i * 7 + 3) % 11; k.m.at(q.at, [0, q.yaw, 0], () => litWindow(k.m, q.w, q.h, q.arch, ours ? 1 : [2, 4, 1, 0, 3, 1, 4, 2, 0, 1, 3][s], !ours && s % 3 !== 0, (ours || s % 2 ? 'curtain_red' : 'curtain_green') + '#glow0.3', LIT, i)); }); }
/** A brass rail on the velvet of every box. */
function house(k: Kit) { for (const y of [B, T3, T4]) { const p: V3[] = []; for (let i = 0; i <= 20; i++) { const [x, z] = edge(i).f, dx = x, dz = z - 7, l = Math.hypot(dx, dz); p.push([i <= 5 ? x - 0.1 : i >= 15 ? x + 0.1 : x + dx / l * 0.1, y + 0.921, i <= 5 || i >= 15 ? z : z + dz / l * 0.1]); } brassRail(k.m, p); } }
/** Stage, trap room, dock, stairs: buckets, switchboards, painted words. */
function behind(k: Kit) {
  const { m } = k, [stage] = boxes(k, 'stage'), say = (room: string, s: string, y: number, h: number, near?: V3, y0?: number) => { const v = boxes(k, room).find((q) => y0 === undefined || Math.abs(q.min[1] - y0) < 0.1); const q = v && place(k, v, y, letters(s, h), h, 0.03, { near }); if (q) on(m, q.w, () => stencil(m, s, q.x, y - h / 2, h)); return !!q; };
  { const q = place(k, stage, 1.55, 1.3, 1.5, 0.12, { near: DESK }); if (q) on(m, q.w, () => switchboard(m, q.x, 0.92, 3.4)); }
  const hung: V3[] = []; for (const [name, near, n] of [['stage', [-12, S, -9], 3], ['stage', [12, S, -9], 3], ['trap room', [5.9, U, -3], 3], ['dock', [3, S, -13.3], 4], ['water gate', [-6, C, -13.3], 2], ['wardrobe', [-5, B, -20], 2], ['arms store', [8, U, -8], 2]] as const) { const v = boxes(k, name)[0], q = place(k, v, 1.4, n * 0.33, 0.8, 0.3, { near: near as unknown as V3, guarded: true, not: hung }); if (q) { hung.push(k.at(q.w, q.x, 1.4, 0)); on(m, q.w, () => buckets(m, q.x, 1.75, n)); } }
  for (const [name, near] of [['trap room', [-6, U, -9]], ['dock', [0, S, -18]], ['band room', [-6.5, U, -6]], ['pantry', [-9.3, C, 28]]] as const) { const v = boxes(k, name)[0], q = place(k, v, 1.55, 0.4, 0.55, 0.1, { near: near as unknown as V3 }); if (q) on(m, q.w, () => fuseBox(m, q.x, 1.55, v.max[1] - v.min[1])); }
  say('trap room', 'SOTTOPALCO', 1.9, 0.2, [0, U, -12]); say('stage', 'SILENZIO', 2.45, 0.3, [-12, S, -7]); say('stage', 'VIETATO FUMARE', 2.5, 0.22, [12, S, -7]); say('dock', 'PORTA CANALE', 2.4, 0.26, [0.1, S, -14]); say('dock', '2', 3.1, 0.7, [9.6, S, -19.9]); say('instruments', 'PIANO', 1.75, 0.14); say('understage', 'BUCA', 1.8, 0.14, [-12, U, -7]);
  // the storeys of the back stair, beside every door
  const st = k.b.vols.find((v) => v.air && v.o.name === 'back stair'); if (st) for (const [y, s] of [[U, '-1'], [C, '0'], [S, '1'], [B, '2'], [F, '3'], [G_, '4']] as const) { const q = place(k, st, y - st.min[1] + 1.75, letters(s, 0.3), 0.3, 0.03, { near: [-12.2, y, -9] }); if (q) on(m, q.w, () => stencil(m, s, q.x, y - st.min[1] + 1.6, 0.3)); }
}
/** The slip: rings to tie up to, and the tide line where the water really is. */
function water(k: Kit) {
  // two hand's breadths of sky stood open between the theatre and its neighbours: old brick set back in the shade, and the pipe that drains both roofs
  for (const [x, top] of [[-17.6, 10.5], [4.6, 11.3]]) { const z = FZ + 0.12, y0 = WL - 0.6; k.m.box('brick_c', [0.3, top - y0, 0.1], [x, (top + y0) / 2, z + 0.05], { skip: 'pz' }); k.m.tube('galvanised', [[x, top - 0.1, z - 0.07], [x, WL + 0.75, z - 0.07], [x, WL + 0.62, z - 0.2]], 0.05, { seg: 14 }); for (let y = WL + 1.3; y < top - 0.4; y += 1.9) k.m.cyl('galvanised', 0.058, 0.058, 0.07, [x, y, z - 0.07], { seg: 14 }); }
  const { b, m } = k, [hall, slip] = boxes(k, 'water gate'); for (const f of b.faces) if (f.mat === 'canal_brick' && Math.abs(f.n[1]) < 0.1 && Math.max(f.a[1], f.b[1], f.c[1], f.d[1]) < C + 0.03) f.uv = f.uv.map(([u, w]) => [u, w + 0.68 / 2.6]) as typeof f.uv;
  for (const w of k.runs(slip, 0.95)) for (let x = 0.9; x < w.l - 0.5; x += 2.3) if (k.clear(w, x, 0.95, 0.3, 0.3, 0.08)) on(m, w, () => ring(m, x, 0.98)); for (const w of k.runs(hall, 0.7)) if (w.l > 3) for (let x = 1.4; x < w.l - 0.6; x += 3.1) if (k.clear(w, x, 0.6, 0.3, 0.5, 0.1)) on(m, w, () => ring(m, x, 0.72, 0.1));
}
