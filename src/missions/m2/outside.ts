/** Thunder's houses from outside. The post grew in four layers: a mine's machine house, a signals station, a wing for the guard, the radar. */
import { Pen, outside, part, top, type House } from '../../world/outside';
import type { V3 } from '../../core/mesh';
import { surf, rod, torus } from '../../props/kit';
import { brackets, hangers } from '../../world/outside/hangers';
import type { B } from './kit';

/** What forty winters did to a long brick wall and what was done about it: foot dark with damp, runs under the tie plates and sills, places cut out and filled with the brick there was. */
function old(P: Pen, L: number, plates: number[], sills: number[], fills: [number, number, number, number][]) {
  for (let i = 0; i * 2.6 < L - 1.4; i++) P.decal(part.DAMP[0], part.DAMP[1], 1.4 + i * 2.6 + 0.7 * (P.h(i, L) - 0.5), 0.98 + 0.12 * P.h(L, i), 2.4 + P.h(i, 3), 0.7, { flip: i % 2 > 0, tint: 0.8 });
  for (const x of plates) part.washed(P, x, 5.02, 0.3, 0.7 + 0.6 * P.h(x), 'rust'); for (const x of sills) for (const q of [-1, 1]) part.washed(P, x + q * 0.92, 0.94, 0.34, 0.5, 'lime');
  fills.forEach(([x, y, w, h], i) => part.mended(P, i % 2 ? 'brick_b' : 'brick_c', x, y, w, h, i + L, { tint: i % 2 ? 0.7 : 0.9 }));
}
/** Set into the brick of a walled-up window: an iron hatch, a small window that was left, or an air vent. x and y its middle. */
function hatch(P: Pen, x: number, y: number, k: 'hatch' | 'vent' | 'light') {
  P.at([0, 0, -0.068], [0, 0, 0], () => {
    if (k === 'vent') { part.louvre(P, x, y - 0.25, 0.7, 0.5, { mat: 'rust_metal' }); part.washed(P, x, y - 0.27, 0.7, 0.6, 'rust'); return; }
    const w = k === 'hatch' ? 0.42 : 0.4, h = k === 'hatch' ? 0.55 : 0.3; P.block('castle_stone_b', x - w - 0.06, x + w + 0.06, y + h, y + h + 0.16, 0, 0.03, { ch: 0.008, tint: 0.8 });
    if (k === 'light') { P.quad('glass_dark#spec0.8', [x - w, y - h, 0.006], [x + w, y - h, 0.006], [x + w, y + h, 0.006], [x - w, y + h, 0.006], { tint: 0.5 }); for (const q of [-1, 0, 1]) P.block('rust_metal', x + q * w - 0.02, x + q * w + 0.02, y - h, y + h, 0, 0.03, { own: true, turn: true, ch: 0.003 }); for (const q of [-1, 0, 1]) P.block('rust_metal', x - w, x + w, y + q * h - 0.02, y + q * h + 0.02, 0, 0.026, { own: true, ch: 0.003 }); part.grille(P, x - w, x + w, y - h, h * 2); part.washed(P, x, y - h, 0.8, 0.5, 'rust'); return; }
    P.block('painted_metal_green_b', x - w, x + w, y - h, y + h, 0, 0.03, { own: true, turn: true, ch: 0.004, tint: 0.7 }); for (const q of [-1, 1]) { P.block('rust_metal', x - w - 0.03, x + w * 0.8, y + q * h * 0.6 - 0.025, y + q * h * 0.6 + 0.025, 0.03, 0.042, { own: true, ch: 0.002 }); P.tube('rust_metal', [[x - w - 0.02, y + q * h * 0.6 - 0.05, 0.036], [x - w - 0.02, y + q * h * 0.6 + 0.05, 0.036]], 0.014); } P.tube('hull_black', [[x + w * 0.75, y - 0.09, 0.03], [x + w * 0.75, y - 0.08, 0.06], [x + w * 0.75, y + 0.08, 0.06], [x + w * 0.75, y + 0.09, 0.03]], 0.008); part.washed(P, x, y - h, 0.7, 0.35, 'rust');
  });
}
const HOUSES: Record<string, House> = {
  // 1936: the Morning Star mine's own power station. Stone foot, brick piers, arched lights; the lower windows were walled up when the diesels came
  hall: {
    name: 'hall', lang: 'ru', stuff: { stone: 'castle_stone_b', bt: 0.5 },
    plinth: { h: 0.62, out: 0.1, ledge: 'concrete_stained', tint: 0.85 }, corner: { kind: 'pier', w: 0.75, out: 0.1 }, bays: { every: 3.1, w: 0.52, out: 0.09 }, top: { kind: 'corbel', out: 0.115, h: 0.34 }, bands: [{ y: 3.05, h: 0.15, out: 0.045, mat: 'brick_b', tint: 0.8 }],
    window: { head: 'segment', sill: 'brick' }, door: { head: 'steel', canopy: 3.05 }, blindMat: 'brick_c', wear: 0.9,
    roof: { kind: 'gable', ridge: 'x', rise: 3.0, over: 0.45, cover: 'sheet', mat: 'corrugated_b', patch: 'corrugated', ends: ['parapet', 'parapet'], up: 0.42, coping: 'concrete_stained' },
    on: {
      n: { pipes: [0.4, 17.6], blind: [[10.4, 0.95, 1.7, 1.5], [14.6, 0.95, 1.7, 1.5]], feed: { y: 5.2, box: 6.75 } }, s: { pipes: [0.4, 9.4, 17.6], blind: [[3.2, 0.95, 1.7, 1.5], [8.0, 0.95, 1.7, 1.5], [12.8, 0.95, 1.7, 1.5]] },
      w: { bays: { every: 3.4, w: 0.52, out: 0.09 }, blind: [[1.9, 3.5, 1.7, 1.35], [12.0, 3.5, 1.7, 1.35], [6.0, 0.95, 1.3, 1.45]], feed: { y: 3.35, box: 12.3 } }, e: { bays: { every: 3.5, w: 0.52, out: 0.09 }, blind: [[7.0, 1.0, 1.7, 1.6], [11.2, 1.0, 1.7, 1.6]] },
    },
    own: {
      n: (w) => { const { P } = w, g = w.x(24); part.gooseneck(P, g, 5.3, 0.75); part.boarded(P, w.x(18.85), w.x(17.6), 3.5, 4.8, { seed: 4, gap: 0.25 }); P.block('painted_metal_green_b', g - 1.86, g + 1.86, 4.34, 4.9, 0, 0.115, { own: true, ch: 0.006, tint: 0.55 }); for (const q of [-1, 1]) for (const y of [4.42, 4.82]) if (P.fine) P.knob('rust_metal', [[0.016, 0], [0.014, 0.006], [0, 0.009]], g + q * 1.79, y, 0.115, { seg: 6 }); part.sign(P, 'ru', 'a', g, 4.62, 3.5, { z: P.fine ? 0.1175 : 0.128 }); part.sign(P, 'ru', 'smoke', g + 2.55, 1.9, 0.62); part.number(P, 'ru', 2, g - 2.4, 2.45, 0.55); for (const q of [-1, 1]) { const x = g + q * 1.92; P.block('rust_metal', x - 0.09, x + 0.09, 0, 1.15, 0, 0.1, { own: true, turn: true, ch: 0.004, tint: 0.8 }); P.block('warning_stripe', x - 0.092, x + 0.092, 0.1, 1.0, 0, 0.103, { own: true, ch: 0.002, skip: 'tb' }); } part.anchor(P, w.x(20.4), 5.2, 'plate'); part.anchor(P, w.x(11.4), 5.2, 'plate');
        old(P, 18, [w.x(20.4), w.x(11.4)], [10.4, 14.6], [[12.45, 1.5, 0.4, 1.0], [16.9, 3.9, 0.5, 0.9]]); hatch(P, 10.4, 1.85, 'hatch'); hatch(P, 14.6, 2.1, 'vent'); P.decal(part.CRACK[0], part.CRACK[1], 16.6, 2.1, 0.8, 1.9, { flip: true }); part.louvre(P, 12.5, 4.0, 0.42, 0.42, { mat: 'rust_metal' }); part.washed(P, 12.5, 3.98, 0.5, 0.8, 'rust'); },
      s: ({ P }) => { part.boarded(P, 1.9, 4.5, 3.4, 4.8, { seed: 9 }); part.boarded(P, 12.8, 13.5, 3.4, 4.8, { seed: 2, gap: 0 }); for (const x of [5.6, 10.4, 15.6]) part.anchor(P, x, 5.15, 'plate'); part.sign(P, 'ru', 'volt', 16.6, 1.8, 0.34); part.cable(P, [[0.9, 2.86], [16.9, 2.86], [16.9, 0.3]], { r: 0.017 }); part.cable(P, [[0.9, 2.8], [16.86, 2.8], [16.86, 0.3]], { r: 0.012 });
        old(P, 18, [5.6, 10.4, 15.6], [3.2, 8.0, 12.8], [[5.5, 1.75, 0.45, 1.3], [10.9, 1.4, 0.7, 0.75], [15.1, 4.2, 0.5, 0.8]]); hatch(P, 3.2, 2.1, 'light'); hatch(P, 8.0, 2.05, 'vent'); hatch(P, 12.8, 1.8, 'hatch'); P.decal(part.CRACK[0], part.CRACK[1], 15.1, 2.0, 0.8, 1.9); P.decal(part.SOOT[0], part.SOOT[1], 8.0, 2.75, 1.2, 0.9, { tint: 0.7 });
        part.fuseBox(P, 16.88, 1.0, 0.36, 0.5, { lang: 'ru' }); part.insulators(P, 15.55, 5.5); },
      w: ({ P }) => {
        part.anchor(P, 0.8, 5.2); part.anchor(P, 12.9, 5.2); part.ladder(P, 8.9, 2.4, 8.9); part.cage(P, 8.9, 3.3, 8.85); part.sign(P, 'ru', 'smoke', 9.6, 1.75, 0.55); part.louvre(P, 7, 6.75, 1.1, 1.1, { mat: 'painted_metal_green_b' });
        part.gooseneck(P, 7, 5.75, 0.75, { feed: 3.35 }); part.extractor(P, 5.55, 4.45, 0.95); part.number(P, 'ru', 2, 10.5, 4.45, 1.05); part.sign(P, 'ru', 'volt', 1.25, 2.55, 0.42);
        // the year over the louvre, cast in a stone plate; what was opened, cut out and closed again since; what runs down from iron and from the fan
        P.block('concrete_stained', 6.32, 7.68, 8.02, 8.42, 0, 0.05, { ch: 0.012, tint: 1.1 }); part.number(P, 'ru', 1936, 7, 8.22, 0.32, { z: 0.053 }); part.washed(P, 7, 8.0, 1.2, 0.9, 'lime');
        part.mended(P, 'brick_c', 10.6, 6.85, 0.9, 0.95, 3, { tint: 0.9 }); part.mended(P, 'brick_c', 7.75, 4.4, 0.55, 1.0, 5, { tint: 0.95 });
        P.decal(part.CRACK[0], part.CRACK[1], 13.15, 2.2, 0.9, 2.3, { flip: true }); part.washed(P, 5.55, 3.95, 1.0, 1.0, 'runs'); part.washed(P, 5.55, 6.0, 1.5, 1.0, 'runs', { tint: 0.6 }); for (const [x, y] of [[0.8, 5.0], [12.9, 5.0], [8.7, 2.45], [9.1, 2.45]]) part.washed(P, x, y, 0.3, 0.9, 'rust');
        for (const x of [1.9, 12.0]) part.washed(P, x, 3.38, 1.5, 0.7, 'lime'); part.louvre(P, 9.75, 0.86, 0.42, 0.26, { mat: 'rust_metal' }); hatch(P, 6.0, 1.9, 'light'); P.decal(part.SOOT[0], part.SOOT[1], 5.55, 5.35, 1.3, 1.1, { tint: 0.7 }); old(P, 9.6, [], [], [[2.6, 2.0, 0.5, 1.1]]); part.anchor(P, 5.1, 3.45, 'plate'); part.anchor(P, 8.35, 3.45, 'plate');
        // trunking from the transformer: a steel channel up the corner and along the wall, three cables beside it
        P.block('galvanised_b', 0.62, 0.8, 1.7, 3.0, 0, 0.11, { own: true, turn: true, ch: 0.004 }); P.block('galvanised_b', 0.62, 8.5, 2.95, 3.1, 0, 0.11, { own: true, ch: 0.004 }); for (let x = 1.6; x < 8.4; x += 1.4) P.block('galvanised_b', x - 0.03, x + 0.03, 2.93, 3.12, 0, 0.118, { own: true, ch: 0.002, tint: 0.7 });
        for (const q of [0, 1, 2]) P.tube('hull_black', [[1.25 + q * 0.22, 1.78, 0.5], [1.25 + q * 0.2, 2.2, 0.3], [1.2 + q * 0.12, 2.75, 0.06], [1.2 + q * 0.12, 2.96, 0.05]], 0.017);
        P.decal(part.MOSS[0], part.MOSS[1], 3.1, 0.78, 6.1, 0.42, { rep: 1.4, z: 0.004 }); P.decal(part.MOSS[0], part.MOSS[1], 12.6, 0.76, 2.6, 0.36, { rep: 0.6, u: 0.4, z: 0.004 });
      },
      e: ({ P }) => { part.anchor(P, 2.2, 5.2); part.anchor(P, 11.8, 5.2); part.sign(P, 'ru', 'ghost', 7.0, 4.75, 7.2); part.louvre(P, 7, 6.75, 1.1, 1.1, { mat: 'painted_metal_green_b' }); part.firePoint(P, 5.0, 0.75, 'ru'); old(P, 14, [2.2, 11.8], [7.0, 11.2], [[9.2, 1.7, 0.5, 1.2], [3.2, 4.0, 0.6, 0.8]]); hatch(P, 7.0, 2.1, 'vent'); hatch(P, 11.2, 2.15, 'light'); },
    },
    crown: (P, k) => {
      top.lantern(P, k.stuff, 'x', 13.2, 22.6, 41, 9.0, { w: 2.3, h: 0.85, drop: 0.52, mat: 'corrugated_b', patch: 'corrugated' }); top.roofLadder(P, k.box, k.roof!, 's', 6.8, { to: 0.86 }); top.flue(P, 25.2, 45.4, k.y(25.2, 45.4) - 0.05, 9.3, { r: 0.13, stays: [[23.4, 8.1, 43.0], [27, 7.2, 45.4], [25.2, 6.35, 47.4]] }); top.ventilator(P, 25.2, 41, 9.05, 0.38);
      for (const x of [23.4, 24.6]) { P.tube('rust_metal', [[x, 5.9, 33.98], [x, 6.32, 33.98]], 0.022); P.pot('enamel_white', [[0.045, 0], [0.05, 0.03], [0.03, 0.06], [0.04, 0.09], [0, 0.13]], [x, 6.27, 34], { tint: 0.8 }); } P.bar('hull_black', [23.2, 6.24, 33.98], [24.8, 6.24, 33.98], 0.05, 0.05);
    },
  },
  // 1953: the signals house. Plaster in two colours, bands, a cornice, a tin roof with standing seams
  radio: {
    box: [39.85, 0, 5, 60, 4.2, 18], sides: 'sen', lang: 'ru', skin: 'plaster_cracked_c', stuff: { stone: 'castle_stone_b', trim: 'office_wall_b', tin: 'galvanised_b' },
    plinth: { h: 0.55, out: 0.085, ledge: 'concrete_stained', tint: 0.75 }, corner: { kind: 'quoin', out: 0.035 }, top: { kind: 'cornice', out: 0.115, h: 0.34 }, bands: [{ y: 3.05, h: 0.13, out: 0.05 }],
    window: { head: 'frame', sill: 'sheet' }, door: { head: 'frame', canopy: 3.2, step: true }, wear: 0.8,
    roof: { kind: 'gable', ridge: 'x', rise: 2.5, over: 0.5, cover: 'seam', mat: 'painted_metal_green_b', tint: [0.42, 1.15], ends: ['wall', 'hip'] },
    on: { s: { pipes: [0.35, 8.95, 19.75], feed: { y: 3.4, box: 7.35 } }, n: { window: { head: 'beam', sill: 'sheet' }, bands: [], pipes: [0.4, 12.4, 19.8] }, e: { feed: { y: 3.42, box: 4.6 }, pipes: [12.6] } },
    own: {
      s: ({ P }) => { part.gooseneck(P, 14.6, 3.35, 0.75); part.sign(P, 'ru', 'post', 14.45, 1.85, 0.36); part.bare(P, 17.9, 0.95, 1.1, 0.7, 'brick_c', 'plaster_cracked_c', 3); part.bare(P, 3.75, 2.75, 0.7, 0.5, 'brick_c', 'plaster_cracked_c', 8); for (const x of [4.0, 12.2]) part.louvre(P, x, 3.42, 0.5, 0.3); P.decal(part.CRACK[0], part.CRACK[1], 1.6, 1.9, 0.9, 2.4); },
      e: ({ P }) => { part.sign(P, 'ru', 'b', 9.6, 2.55, 2.3); part.sign(P, 'ru', 'danger', 4.65, 2.15, 0.5); part.insulators(P, 4.4, 3.85, 3, { out: 0.32 }); part.bare(P, 11.4, 0.9, 1.0, 0.8, 'brick_c', 'plaster_cracked_c', 5); },
      n: ({ P }) => { part.bare(P, 3.1, 1.6, 1.8, 1.3, 'brick_c', 'plaster_cracked_c', 11); part.bare(P, 14.2, 0.95, 1.4, 0.8, 'brick_c', 'plaster_cracked_c', 14); part.fuseBox(P, 5.6, 1.1, 0.6, 0.75, { lang: 'ru' }); part.cable(P, [[5.6, 1.88], [5.6, 3.5], [18.6, 3.5]], { r: 0.017 }); for (const x of [2, 6.4, 15.6, 18]) part.louvre(P, x, 2.55, 0.42, 0.34); P.decal(part.CRACK[0], part.CRACK[1], 11.4, 2.3, 1, 2.6, { flip: true }); part.ladder(P, 16.9, 2.4, 4.1); part.sign(P, 'ru', 'volt', 5.0, 1.75, 0.32); },
    },
    crown: (P, k) => {
      top.stack(P, 'brick_b', 43, 9.2, 0.95, 0.6, 5.3, 7.7, { foot: 0.75, cowl: true }); top.stack(P, 'brick_b', 55.2, 13.4, 0.6, 0.6, 5.4, 7.5, { foot: 0.7, cowl: true }); top.dormer(P, k.stuff, k.box, k.roof!, 's', 5.6, 1.7); top.dormer(P, k.stuff, k.box, k.roof!, 's', 12.9, 1.7); top.dormer(P, k.stuff, k.box, k.roof!, 'n', 9.6, 1.7); top.roofLadder(P, k.box, k.roof!, 's', 3.75, { to: 0.97 });
      // the firewall towards the wing
      top.roof(P, { ...k.stuff, wall: 'brick_b' }, [39.85, 0, 5, 40.15, 4.2, 18], { kind: 'gable', ridge: 'x', rise: 2.5, over: 0.5, cover: 'seam', mat: 'painted_metal_green_b', tint: 0.42, ends: ['parapet', 'wall'], up: 0.38, coping: 'concrete_stained', gutter: false, rafters: false, snow: false });
    },
  },
  // 1961: the guard's wing, sand-lime brick straight off the lorry, no ornament, asbestos on the roof
  wing: {
    box: [32, 0, 5, 39.85, 4.2, 18], sides: 'nsw', lang: 'ru', skin: 'brick_painted', stuff: { brick: 'castle_stone', bt: 1, stone: 'concrete_stained_b', trim: 'concrete_stained', wood: 'painted_door_c' },
    plinth: { h: 0.4, out: 0.06, mat: 'concrete_stained', tint: 0.8 }, top: { kind: 'corbel', out: 0.09, h: 0.2 }, window: { head: 'beam', sill: 'sheet' }, door: { head: 'beam', canopy: 3.05, step: true }, wear: 0.7,
    roof: { kind: 'gable', ridge: 'x', rise: 1.75, over: 0.4, verge: 0.32, cover: 'wave', mat: 'corrugated_c', tint: 1.1, ends: ['gable', 'wall'] },
    on: { s: { pipes: [0.35], feed: { y: 3.35, box: 4.0 }, corner: null }, n: { pipes: [7.5] }, w: { window: { head: 'beam', sill: 'sheet', shutters: 'painted_door_c' } } },
    own: { s: ({ P }) => { part.sign(P, 'ru', 'house', 6.9, 2.75, 0.95); part.number(P, 'ru', 3, 1.4, 1.9, 0.42); }, w: ({ P }) => { part.louvre(P, 6.5, 4.55, 0.7, 0.6, { mat: 'painted_door_c' }); part.sign(P, 'ru', 'slogan', 7.9, 3.35, 5.6); part.firePoint(P, 9.2, 0.7, 'ru'); part.fuseBox(P, 1.6, 1.2, 0.36, 0.48); part.cable(P, [[1.6, 1.68], [1.6, 3.9], [6.5, 3.9]], {}); } },
    crown: (P, k) => {
      top.flue(P, 35.4, 13.6, k.y(35.4, 13.6) - 0.05, 7.2, { stays: [[33.4, 5.2, 14.2], [37.2, 5.2, 14.2], [35.4, 5.9, 11.6]] }); top.flue(P, 34.2, 8.6, k.y(34.2, 8.6) - 0.05, 6.6, { r: 0.08 });
      for (const x of [35.4, 36.6]) { P.tube('rust_metal', [[x, 4.3, 17.6], [x, 5.22, 17.6]], 0.022); P.pot('enamel_white', [[0.045, 0], [0.05, 0.03], [0.03, 0.06], [0.04, 0.09], [0, 0.13]], [x, 5.17, 17.6], { tint: 0.8 }); } P.bar('hull_black', [35.2, 5.12, 17.6], [36.8, 5.12, 17.6], 0.05, 0.05); P.tube('hull_black', [[35.4, 5.0, 17.6], [35.4, 4.65, 16.6]], 0.012); P.tube('hull_black', [[36.6, 5.0, 17.6], [36.6, 4.65, 16.6]], 0.012);
    },
  },
  // 1974: the radar on a terrace of poured concrete, cast in one summer; every board and tie hole shows
  terrace: {
    box: [6, 0, 4, 24, 2.2, 19], sides: 'sew', skin: 'concrete_stained_b', stuff: { stone: 'concrete_stained_b' }, poured: 0, wear: 1, splash: true,
    own: { s: ({ P }) => {
      const C = 'concrete_stained_b'; for (const x of [2.4, 7.0, 11.6, 16.2]) { P.block(C, x - 0.25, x + 0.25, 0, 1.55, 0, 0.55, { ch: 0.012, skip: 'bt' }); P.quad(C, [x - 0.25, 1.55, 0.55], [x + 0.25, 1.55, 0.55], [x + 0.25, 1.9, 0], [x - 0.25, 1.9, 0], { tint: 1.1 }); for (const q of [-1, 1]) P.poly(C, q < 0 ? [[x - 0.25, 1.55, 0], [x - 0.25, 1.55, 0.55], [x - 0.25, 1.9, 0]] : [[x + 0.25, 1.55, 0.55], [x + 0.25, 1.55, 0], [x + 0.25, 1.9, 0]]); part.washed(P, x, 1.5, 0.45, 1.2, 'runs', { z: 0.56 }); }
      for (const x of [4.4, 8.9, 13.6, 16.6]) { P.tube('hull_black', [[x, 0.55, -0.02], [x, 0.53, 0.05]], 0.035, { seg: 10 }); part.washed(P, x, 0.52, 0.34, 0.6, 'lime'); part.washed(P, x, 1.98, 0.6, 1.3, 'lime'); } }, w: ({ P }) => { for (const x of [3.2, 6.8]) part.washed(P, x, 2.0, 0.6, 1.5, 'lime'); } },
  },
  radar: {
    box: [9, 2.2, 6, 19, 5.6, 14], lang: 'ru', skin: 'concrete_wall_b', stuff: { stone: 'concrete_stained_b', trim: 'concrete_stained_b', wood: 'painted_metal_green_b' },
    plinth: { h: 0.22, out: 0.04, mat: 'tarpaulin_b', ledge: 'concrete_stained', tint: 0.5 }, poured: 0.25, bays: { every: 2.5, w: 0.32, out: 0.085, mat: 'concrete_stained_b' }, corner: { kind: 'pier', w: 0.32, out: 0.085, mat: 'concrete_stained_b' }, bands: [{ y: 2.98, h: 0.42, out: 0.1, mat: 'concrete_stained_b' }],
    window: { head: 'none', sill: 'sheet' }, door: { canopy: 2.96, deep: 0.95 }, wear: 0.9, roof: { kind: 'flat', over: 0.1, kerb: 0.06, cover: 'felt', mat: 'tarpaulin_b' },
    on: { s: { pipes: [1.2], feed: { y: 2.86, box: 6.3 } }, e: { corner: { kind: 'pier', w: 0.32, out: 0.085, mat: 'concrete_stained_b', at: 'r' }, bays: null } },
    own: {
      s: ({ P }) => { for (const [x, l, w] of [[0.7, 1.9, 0.5], [1.9, 1.3, 0.7], [4.6, 1.7, 0.6], [6.1, 2.2, 0.45], [8.9, 1.5, 0.6], [9.6, 2.3, 0.5]]) part.washed(P, x, 2.97, w, l, x > 6 ? 'rust' : 'runs'); part.number(P, 'ru', 7, 5.2, 2.15, 0.7); part.sign(P, 'ru', 'danger', 9.35, 1.95, 0.5); P.poly('painted_metal_green_b', [[0.35, 0.3, 0.004], [2, 0.3, 0.004], [1.7, 0.95, 0.004], [0.35, 1.1, 0.004]], { flat: true, tint: 0.7 }); },
      n: ({ P }) => { for (const x of [0.5, 2.6, 5.1, 7.4, 9.4]) part.washed(P, x, 2.97, 0.7, 1.4 + P.h(x) * 0.9, 'runs'); for (const x of [1.4, 3.9]) part.louvre(P, x, 1.35, 1.0, 0.75); part.fuseBox(P, 6.2, 0.9, 0.7, 0.9, { lang: 'ru' }); for (const q of [0, 0.07, 0.14]) part.cable(P, [[6.0 + q, 1.8], [6.0 + q, 3.3]], { r: 0.022 }); part.ladder(P, 8.8, 0.3, 3.4); },
      w: ({ P }) => { bridge(P); for (const x of [1.1, 3.0, 5.0, 7.5]) part.washed(P, x, 2.97, 0.6, 1.3 + P.h(x, 2), 'runs'); part.louvre(P, 6.4, 1.6, 0.8, 0.6); part.sign(P, 'ru', 'volt', 5.4, 1.7, 0.36); }, e: ({ P }) => { part.insulators(P, 2, 2.72, 3, { gap: 0.6, out: 0.18 }); part.louvre(P, 5.6, 1.5, 0.9, 0.7); part.cable(P, [[2.6, 2.7], [5.0, 2.7], [5.0, 0.3]], { r: 0.02 }); },
    },
  },
  // the gatekeeper's box: boards on a stone foot, tarred felt, a stove that smokes
  gate: {
    box: [60.8, -0.2, 20.4, 63.4, 2.7, 22.9], lang: 'ru', skin: 'castle_wood_c', stuff: { stone: 'castle_stone_b', wood: 'painted_door_b' }, plinth: { h: 0.42, out: 0.05, ledge: 'castle_wood_b', tint: 0.8 }, corner: { kind: 'pier', w: 0.13, out: 0.03, mat: 'castle_wood_b' }, boards: { every: 0.24, mat: 'castle_wood_b', tint: 0.7 }, top: { kind: 'board', h: 0.18 },
    window: { head: 'board', sill: 'board' }, door: { head: 'board' }, wear: 0.6, on: { e: { window: { head: 'board', sill: 'board' } }, n: { pipes: [2.4] }, w: { window: { head: 'board', sill: 'board', shutters: 'painted_door_b' } } },
    roof: { kind: 'gable', ridge: 'x', rise: 0.95, over: 0.36, verge: 0.3, cover: 'felt', mat: 'tarpaulin_b', tint: 0.4, gable: 'castle_wood_c', snow: false }, own: { s: ({ P }) => { part.sign(P, 'ru', 'post', 0.42, 2.0, 0.34); part.fuseBox(P, 2.25, 1.35, 0.28, 0.36, { down: false }); part.cable(P, [[2.25, 1.71], [2.25, 2.72]], {}); } },
    crown: (P, k) => top.flue(P, 61.3, 20.95, k.y(61.3, 20.95) - 0.05, 4.4, { r: 0.075 }),
  },
};
/** Radar: the cables climb the hut's west wall in a ladder tray and cross to the turntable's drum on two trestles. In the frame of that wall. */
function bridge(P: Pen) {
  const x = 4.6, tray = (a: V3, c: V3, up: V3) => { for (const q of [-0.17, 0.17]) P.bar('galvanised_b', [x + q, a[1], a[2]], [x + q, c[1], c[2]], 0.02, 0.07, { up }); const L = Math.hypot(c[1] - a[1], c[2] - a[2]), n = Math.round(L / 0.3); for (let i = 0; i <= n; i++) { const t = i / n; P.box('galvanised_b', [0.34, 0.022, 0.022], [x, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t]); } };
  tray([x, 0.35, 0.07], [x, 4.35, 0.07], [0, 0, 1]); tray([x, 4.35, 0.07], [x, 4.35, -1.75], [0, 1, 0]); for (const z of [-0.6, -1.6]) for (const q of [-0.2, 0.2]) P.bar('galvanised_b', [x + q, 3.4, z], [x + q, 4.35, z], 0.05, 0.05);
  for (const [q, r] of [[-0.11, 0.02], [-0.04, 0.014], [0.02, 0.016], [0.11, 0.022]]) P.tube(q > 0.1 ? 'pipe_lagged' : q < -0.1 ? 'painted_metal_grey' : 'plastic_black', [[x + q, 0.3, 0.1], [x + q, 4.2, 0.1], [x + q, 4.36, 0.06], [x + q, 4.41, -0.1], [x + q, 4.41, -1.6], [x + q * 0.8, 4.3, -1.8], [x + q * 0.8, 3.9, -1.95]], r, { seg: 7 });
}
/** Roofs that stand on posts: the workshop bay and the watchtower. */
function sheds(P: Pen) {
  const p = 0.64 / 4.4, S = Math.hypot(4.4, 0.64); P.at([28.9, 2.74, 38], [0, Math.PI, 0], () => P.at([-9.8, 0, 0], [-Math.atan2(1, p), 0, 0], () => { top.cover(P, 'sheet', 'corrugated', 9.8, S, 0, 0, { patch: 'corrugated_b', tint: 0.9 }); P.quad('corrugated', [9.8, 0, -0.034], [0, 0, -0.034], [0, S, -0.034], [9.8, S, -0.034], { own: true, tint: 0.55 }); }));
  P.at([28.9, 0, 38], [0, Math.PI, 0], () => part.gutter(P, -9.8, 0, 2.7, 0.07, { tint: 0.8 })); for (const z of [38.3, 40.2, 42]) P.bar('castle_wood_b', [29.0, 2.6 + (z - 38) * p, z], [38.6, 2.6 + (z - 38) * p, z], 0.09, 0.14, { tint: 0.7 });
  for (const x of [29.4, 33.8, 38.2]) for (const q of [-1, 1]) if ((x > 30 || q > 0) && (x < 38 || q < 0)) P.bar('castle_wood_b', [x, 2.1, 38.3], [x + q * 0.55, 2.6, 38.3], 0.07, 0.07, { tint: 0.65 });
  // tower: a pitched sheet roof with eaves boards, bolts at the joints, a lightning rod
  const X = 49, Z = 33, H = 6; top.roof(P, { ...part.STUFF, wall: 'castle_wood_b', wood: 'castle_wood_b' }, [X - 1.75, H, Z - 1.75, X + 1.75, H + 2.36, Z + 1.75], { kind: 'gable', ridge: 'x', rise: 0.62, over: 0.42, verge: 0.4, cover: 'sheet', mat: 'corrugated_b', patch: 'corrugated', gutter: false, snow: false, gable: 'castle_wood_c' });
  P.tube('hull_black', [[X, H + 2.9, Z], [X, H + 4.3, Z]], 0.012); P.tube('hull_black', [[X + 0.02, H + 2.95, Z + 0.05], [X + 1.5, H + 2.4, Z + 1.95], [X + 1.62, H + 1.9, Z + 1.66], [X + 1.86, 0.1, Z + 1.9]], 0.006);
  for (const k of [0, 1]) for (const a of [-1, 1]) for (const c of [-1, 1]) { const y = 2.9 + k * 2.8, q = 1.75 - y * 0.035; P.box('rust_metal', [0.2, 0.16, 0.014], [X + a * q, y, Z + c * (q + 0.075)], { tint: 0.7 }); if (P.fine) for (const e of [-0.05, 0.05]) P.at([X + a * q + e, y, Z + c * (q + 0.082)], [0, c > 0 ? 0 : Math.PI, 0], () => { P.knob('rust_metal', [[0.018, 0], [0.018, 0.012], [0, 0.014]], 0, 0, 0, { seg: 6 }); }); }
}
/** Rain capes on their hangers in the drying room: shoulders, folds that open towards the hem, a hem that sags. */
function capes(b: B) {
  if ((b as B & { hasLand?: (name: string) => boolean }).hasLand?.('rain_cape')) return; // the realistic picture has models of them
  const m = b.outer, fine = m.fine, at = (t: number, l: [number, number][]) => { let i = 1; while (i < l.length - 1 && t > l[i][0]) i++; const [a, p] = l[i - 1], [c, q] = l[i], k = (t - a) / (c - a); return p + (q - p) * k; };
  for (let i = 0; i < 6; i++) {
    const x = 33.6 + i * 0.78, rope = 2.05 - 0.05 * (x - 32.35) / 6.55, ph = i * 2.17, len = 1.3 + 0.05 * Math.sin(i * 4.1), mat = i % 3 === 1 ? 'tarpaulin' : 'canvas_olive', turn = 0.16 * Math.sin(i * 5.3 + 1);
    m.push([x, rope - 0.12, 15.2], [0, turn, 0]);
    surf(m, mat + '#two', fine ? 72 : 18, fine ? 28 : 7, (u, v) => {
      const a = u * Math.PI * 2, open = Math.max(0, (v - 0.13) / 0.87), W = at(v, [[0, 0.075], [0.05, 0.085], [0.14, 0.215], [0.3, 0.235], [1, 0.285]]), D = at(v, [[0, 0.05], [0.05, 0.055], [0.14, 0.06], [1, 0.1]]), A = 0.006 + 0.042 * open ** 0.8;
      const f = Math.cos(7 * a + ph + 0.5 * Math.sin(v * 3 + ph)) + 0.45 * Math.cos(11 * a - ph * 1.7 + v * 1.2), y = -at(v, [[0, 0], [0.05, 0.055], [0.14, 0.15], [1, len]]) - open ** 3 * (0.035 * Math.cos(2 * a + ph) + 0.018 * Math.cos(7 * a + ph));
      return [Math.cos(a) * (W + A * 0.35 * f) + 0.02 * Math.sin(v * 2.6 + ph) * open, y, Math.sin(a) * (D + A * f)] as V3;
    }, { crease: 80 });
    // the hood hangs down behind, the hanger holds it all
    surf(m, mat + '#two', fine ? 26 : 8, fine ? 10 : 4, (u, v) => { const a = (u - 0.5) * 2, k = Math.sin(Math.PI * v) * 0.055 + 0.012; return [a * (0.105 - 0.05 * v * v), -0.02 - v * 0.25 - 0.02 * Math.cos(a * 5 + ph), -0.055 - k * (1 - a * a * 0.7)] as V3; }, { crease: 80 });
    for (const s of [-1, 1]) rod(m, 'castle_wood_c', [0, 0.0, 0], [s * 0.2, -0.13, 0], 0.011, { seg: fine ? 8 : 4 }); rod(m, 'galvanised', [0, 0, 0], [0, 0.07, 0], 0.003, { seg: 4 }); torus(m, 'galvanised', 0.026, 0.003, [0, 0.095, 0], { seg: fine ? 14 : 7, tube: 4 }); m.pop();
  }
}
export function outsides(b: B) { outside(b, HOUSES); sheds(new Pen(b.outer, b.outerFlat)); capes(b);
  hangers(b, 5.0, [[16.6, 4.55, 9, 90], [16.6, 4.55, 7.4, 0]]); hangers(b, 2.8, [[53, 2.45, 7, 0], [55, 2.45, 7, 0], [57, 2.45, 7, 0]]); brackets(b, 0.3, 1, [[27.4, 2.35, 38.4, 90], [27.4, 2.35, 40.4, 90]]); }
