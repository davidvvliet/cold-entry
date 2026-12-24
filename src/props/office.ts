/** Office tower: furniture, machines, washroom, reception. Vehicles and garage kit are in vehicles.ts. */
import { bx, cy, rod, drumZ, drumX, pic, flat, exX, exY, exZ, rrect, surf, soft, shell, bend, papers, paperStack, bookRow, knob, pull, torus, frame, loft, front, fan, ellipse, rngOf, gridMesh, Rng, MeshBuilder, M, PI, TAU, col, type PropFn, type V3, type V2 } from './kit';
import * as S from './small';
import * as L from './lights';

/** Place another prop inside a composed one. */
export const put = (b: MeshBuilder, f: PropFn, x: number, y: number, z: number, rot = 0, o: any = {}) => { b.push([x, y, z], [0, rot, 0]); if (!b.child?.(f, o)) f(b, o); b.pop(); };
const WOODC = { surface: 'wood' as const }, METAL = { surface: 'metal' as const }, FAB = { surface: 'fabric' as const }, TILE = { surface: 'tile' as const };

/** Block of drawers with its front at +z. `rows` are relative drawer heights from the top. */
export function pedestal(b: MeshBuilder, m: string, w: number, h: number, d: number, x: number, y: number, z: number, rows: number[], o: { handle?: string; open?: number } = {}) {
  bx(b, m, w, h, d - 0.02, x, y, z - 0.01, { tint: 0.92 });
  const zf = z + d / 2 - 0.02, k = (h - 0.016 - 0.005 * (rows.length - 1)) / rows.reduce((a, c) => a + c, 0);
  let yy = y + h - 0.008;
  rows.forEach((r, i) => {
    const hh = r * k, out = o.open === i ? 0.26 : 0; yy -= hh;
    if (out) { bx(b, M.black, w - 0.04, hh * 0.7, out, x, yy + 0.01, zf + out / 2, { skip: 'py', tint: 0.7 }); flat(b, M.psheet, w - 0.09, out - 0.03, x, yy + hh * 0.5, zf + out / 2, 0, { tint: 0.75 }); }
    front(b, m, w - 0.012, hh, x, yy, zf + out, { tint: 1.05 }); pull(b, o.handle ?? M.chrome, x, yy + hh * 0.6, zf + 0.018 + out, 0.1); yy -= 0.005;
  });
}

/** Office desk, 1.52 x 0.76. You sit on the +Z side. o.style 'wood' | 'metal' (tanker) | 'plain'; o.w; o.single; o.return; o.open */
export const desk: PropFn = (b, o = {}) => {
  const st = o.style ?? 'wood', w = o.w ?? 1.52, d = o.d ?? 0.76, h = 0.74, open = o.open ? rngOf(o).int(0, 2) : undefined;
  if (st === 'metal') {
    bx(b, { py: M.lino, all: M.chrome }, w, 0.03, d, 0, h - 0.03, 0, { bevel: 0.006 });
    pedestal(b, 'desk_metal', 0.4, 0.6, d - 0.06, w / 2 - 0.23, 0.11, 0, [1, 1, 2], { open }); pedestal(b, 'desk_metal', 0.4, 0.6, d - 0.06, -w / 2 + 0.23, 0.11, 0, [1, 1, 1, 1]);
    bx(b, 'desk_metal', w - 0.86, 0.11, 0.02, 0, 0.6, d / 2 - 0.05); bx(b, 'desk_metal', w - 0.86, 0.45, 0.015, 0, 0.26, -d / 2 + 0.04);
    for (const s of [-1, 1]) for (const t of [-1, 1]) for (const q of [-1, 1]) bx(b, M.chrome, 0.03, 0.11, 0.03, s * (w / 2 - 0.23) + q * 0.17, 0, t * (d / 2 - 0.06));
    for (const s of [-1, 1]) col(b, 0.42, 0.62, d - 0.05, s * (w / 2 - 0.23), 0.1, 0, METAL);
    col(b, w - 0.8, 0.46, 0.02, 0, 0.26, -d / 2 + 0.04, METAL);
  } else if (st === 'plain') {
    bx(b, M.wood, w, 0.028, d, 0, h - 0.028, 0, { bevel: 0.004 });
    for (const s of [-1, 1]) { for (const t of [-1, 1]) rod(b, M.black, [s * (w / 2 - 0.06), 0, t * (d / 2 - 0.06)], [s * (w / 2 - 0.06), h - 0.03, t * (d / 2 - 0.06)], 0.016); bx(b, M.black, 0.03, 0.05, d - 0.1, s * (w / 2 - 0.06), h - 0.08, 0); }
    bx(b, M.wood, w - 0.14, 0.32, 0.018, 0, h - 0.36, -d / 2 + 0.07); pedestal(b, M.wood, 0.4, 0.42, d - 0.16, w / 2 - 0.29, h - 0.45, 0.02, [1, 1.7], { open });
    col(b, 0.4, 0.42, d - 0.16, w / 2 - 0.29, h - 0.45, 0.02, WOODC); col(b, w - 0.14, 0.32, 0.02, 0, h - 0.36, -d / 2 + 0.07, WOODC);
  } else {
    const ph = h - 0.104; bx(b, M.polish, w, 0.034, d, 0, h - 0.034, 0, { bevel: 0.007 });
    const side = (s: number, rows: number[], op?: number) => { pedestal(b, M.wood, 0.42, ph, d - 0.07, s * (w / 2 - 0.25), 0.07, 0, rows, { handle: M.brass, open: op }); bx(b, M.black, 0.38, 0.07, d - 0.14, s * (w / 2 - 0.25), 0, 0, { tint: 0.6 }); col(b, 0.42, h - 0.04, d - 0.07, s * (w / 2 - 0.25), 0, 0, WOODC); };
    side(1, [1, 1, 1.8], open); if (o.single) { bx(b, M.wood, 0.034, h - 0.034, d - 0.07, -w / 2 + 0.04, 0, 0); col(b, 0.05, h - 0.04, d - 0.07, -w / 2 + 0.04, 0, 0, WOODC); } else side(-1, [1, 3]);
    bx(b, M.wood, w - 0.06, 0.42, 0.018, 0, h - 0.454, -d / 2 + 0.045); if (!o.single) front(b, M.wood, w - 0.96, 0.09, 0, h - 0.13, d / 2 - 0.06); col(b, w - 0.06, 0.42, 0.02, 0, h - 0.454, -d / 2 + 0.045, WOODC);
  }
  if (o.return) b.at([-w / 2 + 0.22, 0, d / 2 + 0.45], [0, 0, 0], () => { const met = st === 'metal'; bx(b, met ? M.lino : M.polish, 0.45, 0.03, 0.9, 0, h - 0.08, 0, { bevel: 0.006 }); for (const s of [-1, 1]) rod(b, M.chrome, [s * 0.19, 0, 0.4], [s * 0.19, h - 0.08, 0.4], 0.014); bx(b, met ? 'desk_metal' : M.wood, 0.018, 0.35, 0.86, -0.2, h - 0.43, 0); col(b, 0.45, 0.04, 0.9, 0, h - 0.09, 0, WOODC); });
  col(b, w, 0.045, d, 0, h - 0.045, 0, st === 'metal' ? METAL : WOODC);
};

/** Desk with a lived-in top. o.style, o.kind 'terminal'|'computer'|'type'|'paper', o.lamp, o.lampOn, o.chair, o.on, o.seed */
export const desk_set: PropFn = (b, o = {}) => {
  const r = rngOf(o), w = o.w ?? 1.52, h = 0.7405, X = w / 2, f = r.chance(0.5) ? 1 : -1, kind = o.kind ?? r.pick(['terminal', 'type', 'paper', 'computer']), on = o.on !== false, sd = () => r.int(1, 99);
  desk(b, { ...o, w });
  if (kind === 'terminal') put(b, S.terminal_1980s, f * (X - 0.36), h, -0.13, -f * 0.28, { on, screen: o.screen });
  else if (kind === 'computer') put(b, S.computer_desktop, f * (X - 0.36), h, -0.1, -f * 0.2, { on, screen: o.screen });
  else if (kind === 'type') put(b, S.typewriter, f * (X - 0.36), h, 0.02, -f * 0.12, { color: r.pick(['grey', 'cream', 'black']) });
  else { put(b, S.adding_machine, f * (X - 0.25), h, 0.05, -f * 0.25); flat(b, M.leatherG, 0.6, 0.42, 0, h + 0.001, 0.13); }
  put(b, S.telephone, -f * (X - 0.2), h, 0.06 + r.range(-0.04, 0.08), f * r.range(0.1, 0.5), { color: r.pick(['black', 'cream', 'grey', 'black']), style: r.chance(0.5) ? 'push' : 'dial' });
  if (o.lamp !== false) put(b, r.chance(0.75) ? L.lamp_desk : L.lamp_green_banker, -f * (X - 0.17), h, -0.24, f * r.range(0.4, 0.8), { on: o.lampOn ?? on, color: r.pick(['black', 'black', 'cream', 'green']) });
  put(b, S.desk_tray, -f * (X - 0.52), h, -0.18, r.range(-0.08, 0.08), { n: r.int(1, 3), seed: sd() });
  papers(b, r, -f * 0.1, h, 0.14, r.int(2, 5), 0.09); put(b, S.folder, -f * (X - 0.45), h, 0.18, r.range(-0.4, 0.4), { n: r.int(1, 3), seed: sd() });
  put(b, S.mug, r.range(-0.06, 0.06), h, -0.12, r.range(0, 6), { color: r.pick(['white', 'red', 'cream', 'green']) });
  if (r.chance(0.65)) put(b, S.ashtray, -f * 0.12, h, -0.06, 0, { seed: sd() });
  if (r.chance(0.7)) put(b, S.pen_pot, 0, h, -0.29, 0, { seed: sd() });
  if (r.chance(0.35)) put(b, S.photo_frame, f * (X - 0.09), h, -0.28, -f * 0.5, { pic: r.pick(['painting_a', 'painting_e']) });
  if (r.chance(0.35)) put(b, S.desk_calendar, -f * 0.12, h, -0.3, 0.1);
  if (r.chance(0.35)) put(b, S.stapler, 0.02, h, 0.3, 1.1);
  if (o.chair !== false) put(b, office_chair, r.range(-0.1, 0.12), 0, 0.66 + r.range(0, 0.25), PI + r.range(-0.9, 0.9), { seed: r.int(1, 9) });
  if (r.chance(0.5)) put(b, waste_bin, f * (X + 0.2), 0, 0.12, 0, { seed: sd() });
};

/** Partners' executive desk, 2.0 x 0.95, leather inset. o.dressed, o.on */
export const exec_desk: PropFn = (b, o = {}) => {
  const w = 2.0, d = 0.95, h = 0.77, m = M.ros;
  bx(b, m, w, 0.045, d, 0, h - 0.045, 0, { bevel: 0.012 }); bx(b, m, w - 0.06, 0.02, d - 0.06, 0, h - 0.065, 0); flat(b, M.leatherG, w - 0.4, d - 0.24, 0, h + 0.0012, 0, 0, { uv: [0, 0, 1.6, 0.7] });
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.34); pedestal(b, m, 0.52, h - 0.145, d - 0.14, x, 0.08, 0, [1, 1.3, 1.6], { handle: M.brass }); bx(b, m, 0.56, 0.08, d - 0.1, x, 0, 0, { bevel: 0.015, tint: 0.85 });
    b.at([x, 0, -d / 2 + 0.09], [0, PI, 0], () => frame(b, m, 0.44, 0.52, 0.035, 0.014, 0, 0.12, 0, { tint: 1.1 })); b.at([s * (w / 2 - 0.08), 0, 0], [0, s * PI / 2, 0], () => frame(b, m, 0.68, 0.52, 0.035, 0.014, 0, 0.12, 0, { tint: 1.1 })); col(b, 0.54, h - 0.05, d - 0.12, x, 0, 0, WOODC);
  }
  bx(b, m, w - 1.2, 0.62, 0.025, 0, 0.09, -d / 2 + 0.12); front(b, m, w - 1.24, 0.1, 0, h - 0.17, d / 2 - 0.1); pull(b, M.brass, 0, h - 0.12, d / 2 - 0.082, 0.14);
  col(b, w - 1.1, 0.64, 0.03, 0, 0.08, -d / 2 + 0.12, WOODC); col(b, w, 0.07, d, 0, h - 0.07, 0, WOODC);
  if (o.dressed) { const y = h + 0.002; put(b, L.lamp_green_banker, -0.72, y, -0.2, 0.3, { on: o.on }); put(b, S.telephone, 0.72, y, 0.08, -0.4, { color: 'black' }); put(b, S.telephone, 0.72, y, -0.22, -0.4, { color: 'red' }); put(b, S.desk_tray, -0.6, y, 0.14, 0.1); papers(b, rngOf(o), 0.02, y, 0.18, 4, 0.05); put(b, S.pen_pot, 0.32, y, -0.24); put(b, S.photo_frame, -0.3, y, -0.28, 0.3); put(b, S.tumbler, 0.36, y, 0.12); put(b, S.ashtray, -0.27, y, 0.05, 0, { lit: true }); }
};
export const ornate_desk: PropFn = (b, o = {}) => exec_desk(b, o);

function star(b: MeshBuilder, m: string, r: number, n = 5) {
  for (let i = 0; i < n; i++) b.at([0, 0, 0], [0, i / n * TAU + 0.3, 0], () => { exX(b, m, [[0.02, 0.1], [0.02, 0.13], [r, 0.085], [r, 0.062]], 0.042); for (const s of [-1, 1]) drumX(b, M.black, 0.026, 0.018, s * 0.016, 0.026, r - 0.01, { seg: 8 }); bx(b, M.black, 0.012, 0.035, 0.03, 0, 0.032, r - 0.01); });
}
/** Typist's swivel chair, faces +Z. o.arms, o.mat, o.fallen */
export const office_chair: PropFn = (b, o = {}) => {
  const r = rngOf(o), m = o.mat ?? r.pick([M.fabric, M.fabric, M.leatherB]), y = 0.45 + r.range(-0.03, 0.03);
  const go = () => {
    star(b, M.chrome, 0.29); cy(b, M.black, 0.03, 0.03, y - 0.17, 0, 0.1, 0, { seg: 8 }); bx(b, M.black, 0.2, 0.03, 0.22, 0, y - 0.075, 0); soft(b, m, [0.47, 0.1, 0.45], [0, y, 0.01], { e: 0.35, seg: 12, rings: 5 }); rod(b, M.black, [0.1, y - 0.06, 0], [0.26, y - 0.05, 0.03], 0.007);
    b.tube(M.black, bend([[0, y - 0.06, -0.08], [0, y - 0.05, -0.28], [0, y + 0.32, -0.26]], 0.08), 0.017, { seg: 5 });
    b.at([0, y + 0.32, -0.235], [-0.1, 0, 0], () => soft(b, m, [0.4, 0.37, 0.09], [0, 0, 0.02], { e: 0.42, seg: 12, rings: 6 }));
    if (o.arms) for (const s of [-1, 1]) { b.tube(M.black, bend([[s * 0.15, y - 0.06, 0], [s * 0.27, y - 0.05, 0], [s * 0.27, y + 0.2, 0]], 0.05), 0.012, { seg: 5 }); bx(b, M.black, 0.055, 0.025, 0.25, s * 0.27, y + 0.19, 0.01, { bevel: 0.008 }); }
  };
  if (o.fallen) { b.at([0, 0.24, -0.35], [PI / 2 * 0.98, 0.3, 0], go); col(b, 0.5, 0.45, 0.85, 0, 0, 0.05, { ...FAB, sight: false, bullet: false }); }
  else { go(); col(b, 0.44, 0.12, 0.44, 0, y - 0.06, 0, { ...FAB, sight: false, bullet: false }); col(b, 0.4, 0.4, 0.08, 0, y + 0.12, -0.24, { ...FAB, sight: false, bullet: false }); col(b, 0.08, y - 0.05, 0.08, 0, 0, 0, { ...METAL, sight: false }); }
};
/** High-back buttoned leather executive chair. */
export const exec_chair: PropFn = (b, o = {}) => {
  const m = o.mat ?? M.leatherC; star(b, M.ros, 0.32); cy(b, M.black, 0.035, 0.035, 0.28, 0, 0.1, 0, { seg: 8 }); bx(b, M.black, 0.3, 0.03, 0.3, 0, 0.36, 0); soft(b, m, [0.58, 0.16, 0.54], [0, 0.45, 0.02], { e: 0.35, seg: 12, rings: 5 });
  b.at([0, 0.5, -0.24], [-0.14, 0, 0], () => {
    shell(b, m, 6, 10, (u, v) => { const x = (u - 0.5) * 2; return [x * (0.29 - 0.03 * v * v), v * 0.76, 0.05 + x * x * 0.05 + 0.014 * Math.abs(Math.sin(v * PI * 5)) + (v > 0.8 ? 0.02 : 0)]; }, 0.1, { crease: 75 });
    for (let j = 1; j < 4; j++) for (let i = 0; i < 3 + (j % 2); i++) { const x = (i - (2 + (j % 2)) / 2) * 0.15; b.sphere(M.black, 0.009, [x, j * 0.152, 0.055 + (x / 0.29) ** 2 * 0.05], { seg: 5, rings: 3 }); }
  });
  for (const s of [-1, 1]) { b.tube(M.ros, bend([[s * 0.2, 0.38, 0.05], [s * 0.32, 0.42, 0.12], [s * 0.32, 0.66, 0.14]], 0.08), 0.018, { seg: 5 }); soft(b, m, [0.075, 0.06, 0.36], [s * 0.32, 0.67, 0.01], { e: 0.5, seg: 8, rings: 4 }); }
  col(b, 0.6, 0.18, 0.56, 0, 0.36, 0, { ...FAB, sight: false }); col(b, 0.56, 0.75, 0.14, 0, 0.5, -0.27, FAB);
};
/** Cantilever visitor chair, chrome tube and pads. */
export const visitor_chair: PropFn = (b, o = {}) => {
  const m = o.mat ?? M.fabric; for (const s of [-1, 1]) { b.tube(M.chrome, bend([[s * 0.24, 0, 0.22], [s * 0.24, 0.43, 0.24], [s * 0.24, 0.41, -0.2], [s * 0.24, 0, -0.25]], 0.05), 0.011, { seg: 5 }); b.tube(M.chrome, [[s * 0.2, 0.42, -0.2], [s * 0.2, 0.82, -0.29]], 0.011, { seg: 5 }); }
  soft(b, m, [0.47, 0.07, 0.45], [0, 0.46, 0.01], { e: 0.3, seg: 10, rings: 4 }); b.at([0, 0.7, -0.25], [-0.2, 0, 0], () => soft(b, m, [0.46, 0.3, 0.055], [0, 0, 0], { e: 0.3, seg: 10, rings: 4 }));
  col(b, 0.48, 0.1, 0.46, 0, 0.4, 0, { ...FAB, sight: false, bullet: false }); col(b, 0.46, 0.4, 0.08, 0, 0.5, -0.25, { ...FAB, sight: false, bullet: false });
};

/** Boxy 1970s sofa. o.seats 1..3, o.mat */
export const sofa: PropFn = (b, o = {}) => {
  const n = o.seats ?? 3, sw = 0.6, w = n * sw + 0.4, m = o.mat ?? M.leatherC, d = 0.88;
  bx(b, m, w - 0.06, 0.2, d - 0.1, 0, 0.1, 0, { tint: 0.85 }); for (const s of [-1, 1]) for (const t of [-1, 1]) bx(b, M.black, 0.05, 0.1, 0.05, s * (w / 2 - 0.1), 0, t * (d / 2 - 0.1));
  for (const s of [-1, 1]) soft(b, m, [0.21, 0.5, d], [s * (w / 2 - 0.1), 0.36, 0], { e: 0.28, seg: 16, rings: 6 }); b.at([0, 0.5, -d / 2 + 0.13], [-0.12, 0, 0], () => soft(b, m, [w - 0.3, 0.62, 0.2], [0, 0, 0], { e: 0.25, seg: 16, rings: 6 }));
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * sw; soft(b, m, [sw - 0.01, 0.17, 0.64], [x, 0.37, 0.09], { e: 0.28, seg: 12, rings: 5, tint: 1.04 }); b.at([x, 0.6, -0.2], [-0.2, 0, 0], () => soft(b, m, [sw - 0.015, 0.42, 0.16], [0, 0, 0], { e: 0.32, seg: 12, rings: 6, tint: 1.04 })); }
  col(b, w, 0.45, d, 0, 0, 0, FAB); col(b, w, 0.38, 0.28, 0, 0.45, -d / 2 + 0.14, FAB); for (const s of [-1, 1]) col(b, 0.2, 0.16, d, s * (w / 2 - 0.1), 0.45, 0, FAB);
};
export const armchair: PropFn = (b, o = {}) => sofa(b, { ...o, seats: 1 });
/** Low table. o.style 'wood'|'glass', o.dressed */
export const coffee_table: PropFn = (b, o = {}) => {
  const w = o.w ?? 1.15, d = o.d ?? 0.6, h = 0.42;
  if (o.style === 'glass') {
    for (const s of [-1, 1]) for (const t of [-1, 1]) bx(b, M.chrome, 0.035, h - 0.012, 0.035, s * (w / 2 - 0.04), 0, t * (d / 2 - 0.04));
    for (const y of [0.1, h - 0.035]) { for (const t of [-1, 1]) bx(b, M.chrome, w - 0.11, 0.022, 0.022, 0, y, t * (d / 2 - 0.04)); for (const s of [-1, 1]) bx(b, M.chrome, 0.022, 0.022, d - 0.11, s * (w / 2 - 0.04), y, 0); }
    bx(b, M.carglass, w, 0.01, d, 0, h - 0.01, 0); col(b, w, 0.03, d, 0, h - 0.03, 0, { surface: 'glass', sight: false });
  } else {
    bx(b, M.polish, w, 0.04, d, 0, h - 0.04, 0, { bevel: 0.01 }); bx(b, M.wood, w - 0.16, 0.02, d - 0.14, 0, 0.13, 0);
    for (const s of [-1, 1]) for (const t of [-1, 1]) rod(b, M.wood, [s * (w / 2 - 0.07), 0, t * (d / 2 - 0.07)], [s * (w / 2 - 0.12), h - 0.04, t * (d / 2 - 0.12)], 0.014, { r1: 0.022 }); col(b, w, 0.05, d, 0, h - 0.05, 0, { ...WOODC, sight: false });
  }
  if (o.dressed !== false) { put(b, S.ashtray, 0.12, h, 0.05, 0, { seed: 3 }); put(b, S.newspaper, -0.25, h, 0.02, 0.4); for (let i = 0; i < 3; i++) b.at([0.36 + i * 0.01, h + i * 0.005, -0.06 + i * 0.02], [0, -0.2 + i * 0.25, 0], () => { bx(b, M.pedge, 0.21, 0.005, 0.28, 0, 0, 0, { skip: 'py' }); flat(b, ['poster_d', 'poster_a', 'poster_c'][i], 0.21, 0.28, 0, 0.0052, 0); }); put(b, S.mug, -0.02, h, -0.16); }
};

/** Run of steel cabinets. o.n, o.drawers 2..4, o.open index of an open drawer (counts up from bottom left), o.clutter */
export const filing_cabinet: PropFn = (b, o = {}) => {
  const n = o.n ?? 1, dr = o.drawers ?? 4, w = 0.46, d = 0.62, h = dr * 0.31 + 0.08, m = o.mat ?? 'desk_metal', r = rngOf(o);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w + 0.004), tt = r.range(1.0, 1.2); bx(b, m, w, h, d - 0.02, x, 0, -0.01, { bevel: 0.004, tint: tt }); bx(b, M.black, w - 0.02, 0.05, 0.004, x, 0.005, d / 2 - 0.018, { tint: 0.6 });
    for (let j = 0; j < dr; j++) {
      const y = 0.06 + j * 0.31, out = o.open === i * dr + j ? 0.42 : 0, z = d / 2 - 0.02 + out;
      if (out) { bx(b, m, w - 0.05, 0.2, out, x, y + 0.02, z - out / 2, { skip: 'py' }); flat(b, M.black, w - 0.06, out, x, y + 0.1, z - out / 2, 0, { tint: 0.5 }); for (let k = 0; k < 13; k++) bx(b, M.folder, w - 0.09, 0.2 + r.range(0, 0.03), 0.012, x, y + 0.03, z - 0.03 - k * 0.029, { rot: [r.range(-0.12, 0.02), 0, 0], tint: r.range(0.8, 1.15) }); }
      front(b, m, w - 0.03, 0.298, x, y, z, { tint: tt * 1.1, bevel: 0.006 }); bx(b, M.silver, 0.1, 0.03, 0.012, x, y + 0.165, z + 0.018, { bevel: 0.005 }); frame(b, M.silver, 0.085, 0.045, 0.006, 0.004, x, y + 0.225, z + 0.018); pic(b, M.psheet, 0.075, 0.035, x, y + 0.23, z + 0.0195, { uv: [0, 0.8, 0.6, 1] });
    }
    drumZ(b, M.silver, 0.009, 0.006, x + w / 2 - 0.05, h - 0.012, d / 2 - 0.018, { seg: 6 });
    if (o.clutter !== false) { const k = r.next(); if (k < 0.3) put(b, S.paper_pile, x - 0.06, h, 0, 0.3, { seed: r.int(1, 99), loose: false }); else if (k < 0.45) put(b, S.cardboard_box, x, h, 0, 0.1, { w: 0.38, h: 0.24, d: 0.3 }); else if (k < 0.6) put(b, S.binders, x, h, -0.05, 0, { n: 4, seed: r.int(1, 99) }); }
  }
  col(b, n * (w + 0.004), h, d, 0, 0, 0, METAL);
};
/** Shelf unit full of books, binders, boxes. o.w, o.h, o.d, o.fill 0..1, o.kind 'books'|'binders'|'mixed', o.mat, o.old */
export const bookshelf: PropFn = (b, o = {}) => {
  const w = o.w ?? 0.9, h = o.h ?? 1.95, d = o.d ?? 0.32, m = o.mat ?? M.wood, r = rngOf(o), n = o.shelves ?? Math.max(1, Math.round(h / 0.37)), t = 0.022, kind = o.kind ?? 'mixed', fill = o.fill ?? 0.86;
  for (const s of [-1, 1]) bx(b, m, t, h, d, s * (w - t) / 2, 0, 0); bx(b, m, w - t * 2, h - 0.07, 0.006, 0, 0.07, -d / 2 + 0.003, { tint: 0.7 });
  bx(b, m, w, t, d + 0.006, 0, h - t, 0.003, { bevel: 0.003 }); bx(b, m, w - t * 2, 0.07, 0.018, 0, 0, d / 2 - 0.03, { tint: 0.8 });
  const sp = (h - 0.07 - t) / n;
  for (let i = 0; i < n; i++) {
    const y1 = 0.07 + i * sp + t, a = -w / 2 + t + 0.004, c = w / 2 - t - 0.004, k = kind === 'mixed' ? r.pick(['books', 'books', 'binders', 'box']) : kind; bx(b, m, w - t * 2, t, d - 0.012, 0, y1 - t, 0.004);
    if (k === 'box') { let x = a; while (x < c - 0.2) { const bw = Math.min(c - x, r.range(0.2, 0.34)); bx(b, M.card, bw - 0.01, Math.min(sp - t - 0.03, r.range(0.12, 0.24)), d - 0.08, x + bw / 2, y1, 0, { tint: r.range(0.8, 1.1) }); x += bw + r.range(0, 0.1); } }
    else bookRow(b, r, a, c, y1, d / 2 - 0.03, d - 0.08, Math.min(k === 'binders' ? 0.33 : 0.29, sp - t - 0.015), { fill, mat: k === 'binders' ? 'binders' : o.old ? 'book_old' : 'books' });
  }
  col(b, w, h, d, 0, 0, 0, WOODC);
};
/** Open steel shelving, loaded. o.w, o.h, o.d */
export const steel_shelving: PropFn = (b, o = {}) => {
  const w = o.w ?? 1.0, h = o.h ?? 2.0, d = o.d ?? 0.42, r = rngOf(o), n = 5;
  for (const s of [-1, 1]) for (const t of [-1, 1]) { bx(b, M.steel, 0.035, h, 0.004, s * (w / 2 - 0.0175), 0, t * d / 2); bx(b, M.steel, 0.004, h, 0.035, s * w / 2, 0, t * (d / 2 - 0.0175)); }
  for (let i = 0; i < n; i++) {
    const y = 0.1 + i * (h - 0.14) / (n - 1); bx(b, M.steel, w - 0.006, 0.03, d - 0.006, 0, y, 0); if (i === n - 1 && !o.top) continue;
    let x = -w / 2 + 0.04; while (x < w / 2 - 0.15) {
      const k = r.next(), bw = Math.min(w / 2 - 0.04 - x, r.range(0.18, 0.42)), xc = x + bw / 2;
      if (k < 0.5) put(b, S.cardboard_box, xc, y + 0.03, r.range(-0.02, 0.02), r.range(-0.06, 0.06), { w: bw - 0.02, h: r.range(0.14, 0.24), d: 0.34 }); else if (k < 0.65) put(b, S.binders, xc, y + 0.03, 0, 0, { n: Math.max(1, Math.floor(bw / 0.08)), seed: r.int(1, 99) });
      else if (k < 0.8) { cy(b, r.pick([M.steel, M.green, M.red]), 0.08, 0.08, 0.19, x + 0.09, y + 0.03, r.range(-0.06, 0.06), { seg: 10 }); } else if (k < 0.9) put(b, S.paper_pile, xc, y + 0.03, 0, 0, { loose: false, seed: r.int(1, 99) }); x += bw + r.range(0, 0.07);
    }
  }
  col(b, w, h, d, 0, 0, 0, METAL);
};

export const water_cooler: PropFn = (b) => {
  bx(b, M.cream, 0.32, 0.95, 0.32, 0, 0, 0, { bevel: 0.012 }); bx(b, M.black, 0.24, 0.02, 0.05, 0, 0.62, 0.17); bx(b, M.black, 0.25, 0.2, 0.004, 0, 0.66, 0.161, { tint: 0.8 }); for (const s of [-1, 1]) bx(b, s < 0 ? M.red : M.white, 0.03, 0.04, 0.05, s * 0.05, 0.78, 0.18, { bevel: 0.005 });
  cy(b, M.cream, 0.13, 0.14, 0.04, 0, 0.95, 0, { seg: 12 }); const prof: V2[] = [[0.03, 0.96], [0.045, 1.02], [0.125, 1.06], [0.135, 1.1], [0.128, 1.2], [0.135, 1.3], [0.135, 1.37], [0.1, 1.41], [0.0001, 1.415]]; b.lathe(M.glassTwo, prof, [0, 0, 0], { seg: 12, tint: 1.4 }); b.lathe('ice_b#spec0.5', [[0.03, 0.965], [0.043, 1.02], [0.12, 1.062], [0.13, 1.1], [0.124, 1.2], [0.129, 1.28], [0.0001, 1.28]], [0, 0, 0], { seg: 12 });
  cy(b, M.white, 0.035, 0.035, 0.3, 0.2, 0.62, 0.05, { seg: 8 }); col(b, 0.34, 1.4, 0.34, 0, 0, 0, METAL);
};
/** Console photocopier, 1.04 m wide. o.open lifts the lid */
export const photocopier: PropFn = (b, o = {}) => {
  const m = M.cream, r = rngOf(o); bx(b, m, 1.0, 0.72, 0.62, 0, 0.08, 0, { bevel: 0.01 }); bx(b, M.black, 0.94, 0.08, 0.56, 0, 0, 0, { tint: 0.7 }); front(b, m, 0.48, 0.5, -0.24, 0.12, 0.31, { tint: 1.06 }); for (const y of [0.12, 0.38]) { front(b, m, 0.44, 0.24, 0.25, y, 0.31, { tint: 1.06 }); pull(b, M.black, 0.25, y + 0.19, 0.33, 0.12); }
  bx(b, m, 1.04, 0.15, 0.64, 0, 0.8, 0, { bevel: 0.012 }); bx(b, M.black, 0.8, 0.012, 0.12, 0.08, 0.948, 0.24); for (let i = 0; i < 6; i++) bx(b, i === 5 ? M.green : i === 4 ? M.red : M.white, 0.024, 0.01, 0.024, 0.18 + i * 0.045, 0.96, 0.24); bx(b, M.screenOff, 0.12, 0.006, 0.04, -0.05, 0.96, 0.24);
  bx(b, M.screenOff, 0.46, 0.006, 0.32, -0.14, 0.948, -0.08); b.at([-0.14, 0.955, -0.29], [o.open ? -1.1 : 0, 0, 0], () => bx(b, m, 0.6, 0.05, 0.44, 0, 0, 0.21, { bevel: 0.012 }));
  b.at([0.52, 0.72, 0], [0, 0, 0.35], () => { bx(b, m, 0.3, 0.012, 0.34, 0.15, 0, 0); paperStack(b, r, 0.15, 0.012, 0, 0.012, PI / 2); }); b.at([-0.52, 0.62, 0], [0, 0, -0.2], () => { bx(b, M.black, 0.26, 0.012, 0.32, -0.13, 0, 0); paperStack(b, r, -0.13, 0.012, 0, 0.03, PI / 2); }); col(b, 1.04, 0.98, 0.64, 0, 0, 0, METAL);
};
/** One long leaf or frond from `p`, heading `a`, rising at `up`. */
export function blade(b: MeshBuilder, m: string, p: V3, a: number, up: number, L2: number, w: number, droop: number, tint = 1) {
  surf(b, m, 2, 4, (u, v) => { const x = (u - 0.5) * 2 * w, rr = v * L2 * Math.cos(up) + v * v * droop * 0.3, yy = v * L2 * Math.sin(up) - v * v * droop + Math.abs(u - 0.5) * w * 0.7; return [p[0] + Math.cos(a) * rr - Math.sin(a) * x, p[1] + yy, p[2] + Math.sin(a) * rr + Math.cos(a) * x]; }, { uv: 'fit', crease: 80, tint });
}
/** o.kind 'fern'|'rubber'|'yucca', o.h, o.pot */
export const potted_plant: PropFn = (b, o = {}) => {
  const r = rngOf(o), k = o.kind ?? r.pick(['rubber', 'yucca', 'fern']), P = k === 'fern' ? 0.14 : 0.18, y = P * 1.52, m = M.leaf + '#two', t = () => r.range(0.8, 1.25);
  b.lathe(o.pot ?? r.pick([M.white, M.terracotta, M.black]), [[P * 0.72, 0], [P, P * 1.7], [P * 1.05, P * 1.72], [P * 0.92, P * 1.72], [P * 0.9, P * 1.45]], [0, 0, 0], { seg: 12 }); cy(b, 'mud', P * 0.91, P * 0.91, 0.01, 0, P * 1.5, 0, { seg: 10, caps: 'top' });
  if (k === 'fern') for (let i = 0; i < 26; i++) blade(b, m, [0, y, 0], r.range(0, TAU), r.range(0.7, 1.35), r.range(0.35, 0.55), 0.045, r.range(0.2, 0.45), t());
  else if (k === 'yucca') [0.55, 0.95].forEach((h, i) => { const x = i ? 0.06 : -0.07; rod(b, 'bark', [x, y - 0.03, 0], [x * 1.4, y + h, 0.02], 0.032, { r1: 0.028, seg: 7 }); for (let j = 0; j < 20; j++) blade(b, m, [x * 1.4, y + h - 0.02, 0.02], r.range(0, TAU), r.range(-0.1, 1.4), r.range(0.35, 0.5), 0.032, r.range(0.05, 0.3), t()); });
  else { const h = o.h ?? 1.25; for (let s = 0; s < 3; s++) { const a = s * 2.1, lx = Math.cos(a) * 0.09, lz = Math.sin(a) * 0.09, hh = h * r.range(0.7, 1); rod(b, 'bark', [lx * 0.5, y - 0.02, lz * 0.5], [lx * 2, y + hh, lz * 2], 0.011, { r1: 0.006 }); for (let j = 0; j < 9; j++) { const q = 0.2 + j / 9 * 0.8; blade(b, m, [lx * (0.5 + 1.5 * q), y + hh * q, lz * (0.5 + 1.5 * q)], j * 2.4 + s, r.range(0.3, 0.9), r.range(0.24, 0.34), 0.085, r.range(0.05, 0.16), t()); } } }
  col(b, P * 1.8, P * 1.75, P * 1.8, 0, 0, 0, { surface: 'dirt' });
};
/** Overcoat hanging by its collar from point `p`, front facing +Z. */
export function coat(b: MeshBuilder, p: V3, rot: number, m: string) {
  b.at(p, [0, rot, 0], () => {
    surf(b, m + '#two', 16, 6, (u, v) => { const a = -u * TAU + PI / 2, t = 1 - v, sh = t < 0.02 ? 0.055 : t < 0.18 ? 0.19 : 0.175 + 0.05 * t, w = sh * (1 + 0.1 * Math.sin(a * 4 + t * 2) * t), y = -0.02 - Math.max(0, t - 0.0) * 1.02 - (t < 0.18 ? Math.abs(Math.cos(a)) * 0.05 * (t < 0.02 ? 0 : 1) : 0); return [Math.cos(a) * w, y, Math.sin(a) * (t < 0.02 ? 0.05 : 0.075 + 0.05 * t) * (1 + 0.12 * Math.sin(a * 6) * t)]; }, { wrapU: true, crease: 75 });
    for (const s of [-1, 1]) { b.tube(m, [[s * 0.16, -0.08, 0.01], [s * 0.225, -0.2, 0.02], [s * 0.235, -0.45, 0.05], [s * 0.21, -0.7, 0.075]], [0.05, 0.062, 0.055, 0.05], { seg: 7 }); b.quad(m + '#two', [s * 0.012, -0.32, 0.112], [s * 0.05, -0.05, 0.06], [s * 0.1, -0.09, 0.07], [s * 0.085, -0.2, 0.108], { tint: 1.2 }); }
    b.quad(M.black, [-0.006, -1.0, 0.135], [0.006, -1.0, 0.135], [0.006, -0.3, 0.114], [-0.006, -0.3, 0.114], { tint: 0.5 });
  });
}
export const hat: PropFn = (b, o = {}) => { b.lathe(o.mat ?? 'suit_brown', [[0.09, 0], [0.155, 0.012], [0.16, 0.016], [0.095, 0.012], [0.088, 0.09], [0.06, 0.115], [0.0001, 0.1]], [0, 0, 0], { seg: 14, tess: 9 }); torus(b, M.black, 0.092, 0.009, [0, 0.026, 0], { seg: 14, tube: 4 }); };
/** o.coat, o.hat booleans */
export const coat_stand: PropFn = (b, o = {}) => {
  const m = M.ros; cy(b, m, 0.022, 0.016, 1.7, 0, 0.05, 0, { seg: 8 }); b.sphere(m, 0.03, [0, 1.77, 0], { seg: 8, rings: 5 });
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, P = (r: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r]; b.tube(m, bend([P(0.01, 0.3), P(0.12, 0.22), P(0.27, 0.02)], 0.1), 0.014, { seg: 5 }); b.tube(m, bend([P(0.01, 1.52), P(0.12, 1.56), P(0.16, 1.72)], 0.08), 0.011, { seg: 5 }); b.sphere(m, 0.016, P(0.16, 1.73), { seg: 6, rings: 4 }); }
  if (o.coat !== false) { coat(b, [0.13, 1.6, 0.06], 0.4, o.mat ?? rngOf(o).pick(['suit_brown', 'suit_grey', 'wool_olive'])); col(b, 0.45, 1.05, 0.3, 0.12, 0.5, 0.05, { ...FAB, move: false, bullet: false }); } if (o.hat !== false) put(b, hat, -0.13, 1.71, -0.09); col(b, 0.12, 1.7, 0.12, 0, 0, 0, { ...WOODC, sight: false });
};
const crumple = (b: MeshBuilder, x: number, y: number, z: number, i: number) => soft(b, M.white, [0.09, 0.08, 0.085], [x, y, z], { e: 1, seg: 7, rings: 4, noise: (p) => 0.25 * Math.sin(p[0] * 9 + i) * Math.cos(p[1] * 8 + p[2] * 7), tint: 0.9 });
export const waste_bin: PropFn = (b, o = {}) => { const r = rngOf(o); b.lathe(o.mat ?? M.grey, [[0.105, 0], [0.135, 0.3], [0.138, 0.302], [0.13, 0.302], [0.1, 0.01]], [0, 0, 0], { seg: 12 }); cy(b, M.black, 0.1, 0.1, 0.004, 0, 0.005, 0, { seg: 10, caps: 'top' }); for (let i = 0; i < 6; i++) crumple(b, r.range(-0.06, 0.06), 0.17 + i * 0.022, r.range(-0.06, 0.06), i); if (o.spill) crumple(b, 0.24, 0.035, 0.1, 9); };
/** Fabric screen. o.w, o.h; o.glass adds a glazed upper strip */
export const partition: PropFn = (b, o = {}) => {
  const w = o.w ?? 1.4, h = o.h ?? 1.45, g = o.glass ? 0.45 : 0, fr = M.silver; bx(b, o.mat ?? 'carpet_office', w - 0.05, h - 0.1 - g, 0.035, 0, 0.08, 0);
  for (const s of [-1, 1]) { bx(b, fr, 0.03, h, 0.05, s * (w / 2 - 0.015), 0, 0, { bevel: 0.004 }); bx(b, fr, 0.05, 0.02, 0.34, s * (w / 2 - 0.1), 0, 0, { bevel: 0.006 }); } bx(b, fr, w - 0.06, 0.03, 0.05, 0, h - 0.03, 0); bx(b, fr, w - 0.06, 0.03, 0.045, 0, 0.055, 0);
  if (g) { bx(b, fr, w - 0.06, 0.025, 0.045, 0, h - g - 0.03, 0); b.quad(M.glassTwo, [-w / 2 + 0.03, h - g, 0], [w / 2 - 0.03, h - g, 0], [w / 2 - 0.03, h - 0.03, 0], [-w / 2 + 0.03, h - 0.03, 0]); col(b, w, g, 0.04, 0, h - g, 0, { surface: 'glass', sight: false }); } col(b, w, h - g - 0.04, 0.05, 0, 0.04, 0, { ...FAB, bullet: false });
};
/** Boat-shaped conference table. o.w length along X (3.2), o.chairs, o.dressed */
export const conference_table: PropFn = (b, o = {}) => {
  const w = o.w ?? 3.2, d = o.d ?? 1.15, h = 0.74, r = rngOf(o), n = 8, zz = (i: number) => d / 2 - 0.13 * (2 * i / n - 1) ** 2, xx = (i: number) => -w / 2 + i / n * w;
  const pts: V2[] = []; for (let i = 0; i <= n; i++) pts.push([xx(i), zz(i)]); for (let i = n; i >= 0; i--) pts.push([xx(i), -zz(i)]);
  surf(b, M.polish, n, 2, (u, v) => { const i = u * n; return [xx(i), h, zz(i) * (1 - 2 * v)]; }); surf(b, M.wood, n, 1, (u, v) => { const i = u * n; return [xx(i), h - 0.045, zz(i) * (2 * v - 1)]; }, { tint: 0.7 }); exY(b, M.wood, pts, 0.045, [0, h - 0.045, 0], { caps: false });
  for (const s of [-1, 1]) { bx(b, M.wood, 0.09, h - 0.09, 0.6, s * w * 0.3, 0.045, 0, { bevel: 0.01 }); bx(b, M.black, 0.14, 0.045, 0.76, s * w * 0.3, 0, 0, { bevel: 0.01 }); col(b, 0.12, h - 0.05, 0.66, s * w * 0.3, 0, 0, WOODC); } bx(b, M.wood, w * 0.6, 0.12, 0.04, 0, h - 0.25, 0); col(b, w, 0.06, d - 0.06, 0, h - 0.06, 0, WOODC);
  const k = Math.floor((w - 0.2) / 0.75);
  if (o.dressed !== false) { for (let i = 0; i < k; i++) for (const s of [-1, 1]) { const x = (i - (k - 1) / 2) * 0.75; if (r.chance(0.8)) flat(b, M.psheet, 0.21, 0.297, x + r.range(-0.05, 0.05), h + 0.0015, s * 0.33, r.range(-0.2, 0.2) + (s < 0 ? PI : 0)); if (r.chance(0.5)) put(b, S.tumbler, x + 0.2, h, s * 0.28, 0, { fill: 0 }); if (r.chance(0.3)) put(b, S.folder, x - 0.02, h + 0.002, s * 0.34, r.range(-0.3, 0.3), { seed: i }); } put(b, S.ashtray, 0.35, h, 0.02, 0, { seed: 2 }); put(b, S.ashtray, -0.6, h, -0.03, 0, { seed: 5 }); put(b, S.telephone, 0, h, 0, 0.6, { color: 'grey', style: 'push' }); }
  if (o.chairs) for (let i = 0; i < k; i++) for (const s of [-1, 1]) put(b, office_chair, (i - (k - 1) / 2) * 0.75 + r.range(-0.05, 0.05), 0, s * (d / 2 + r.range(0.1, 0.35)), (s > 0 ? PI : 0) + r.range(-0.35, 0.35), { seed: 4, arms: true, mat: M.leatherB });
};
/** Carousel slide projector on a trolley; beam leaves along +Z at y 0.98. o.stand=false for the projector alone, o.on */
export const projector: PropFn = (b, o = {}) => {
  const y = o.stand === false ? 0 : 0.92; if (y) { for (const s of [-1, 1]) for (const t of [-1, 1]) rod(b, M.steel, [s * 0.26, 0.03, t * 0.2], [s * 0.2, y - 0.02, t * 0.15], 0.01); bx(b, M.wood, 0.5, 0.02, 0.38, 0, y - 0.02, 0); bx(b, M.wood, 0.5, 0.02, 0.38, 0, 0.4, 0); put(b, S.cardboard_box, 0, 0.42, 0, 0.1, { w: 0.3, h: 0.15, d: 0.25 }); col(b, 0.5, y, 0.38, 0, 0, 0, { ...METAL, sight: false, bullet: false }); }
  b.push([0, y, 0]); bx(b, M.black, 0.28, 0.1, 0.27, 0, 0.012, 0, { bevel: 0.006 }); cy(b, M.blackS, 0.115, 0.115, 0.045, 0, 0.116, -0.01, { seg: 20 }); cy(b, M.black, 0.05, 0.05, 0.012, 0, 0.16, -0.01, { seg: 10 }); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; bx(b, M.white, 0.003, 0.02, 0.03, Math.cos(a) * 0.098, 0.15, Math.sin(a) * 0.098 - 0.01, { rot: [0, -a + PI / 2, 0] }); }
  drumZ(b, M.black, 0.03, 0.09, -0.04, 0.06, 0.165, { seg: 10 }); drumZ(b, o.on ? M.glow : M.screenOff, 0.024, 0.004, -0.04, 0.06, 0.212, { seg: 10 }); b.pop();
};
/** Roll-down screen on the wall. o.w, o.h, o.pic, o.on */
export const projection_screen: PropFn = (b, o = {}) => { const w = o.w ?? 1.8, h = o.h ?? 1.5; drumX(b, M.white, 0.04, w + 0.12, 0, h + 0.05, 0.05, { seg: 8 }); bx(b, M.black, w, h + 0.02, 0.004, 0, 0, 0.05); pic(b, (o.pic ?? M.white) + (o.on ? '#glow0.7' : ''), w - 0.08, h - 0.08, 0, 0.05, 0.0535); bx(b, M.black, w, 0.025, 0.02, 0, -0.02, 0.05); };
export const whiteboard: PropFn = (b, o = {}) => { const w = o.w ?? 1.8, h = o.h ?? 1.0; pic(b, 'whiteboard#spec0.2', w - 0.03, h - 0.03, 0, 0.015, 0.012); frame(b, M.silver, w, h, 0.025, 0.02, 0, 0, 0); bx(b, M.silver, w * 0.5, 0.012, 0.07, 0, -0.012, 0.045); for (let i = 0; i < 3; i++) drumX(b, [M.red, M.black, M.green][i], 0.008, 0.12, -0.2 + i * 0.15, 0.008, 0.05, { seg: 6 }); bx(b, M.black, 0.13, 0.03, 0.045, 0.32, 0, 0.045, { bevel: 0.004 }); };
/** Cork board with pinned papers. o.w, o.h, o.fill, o.seed */
export const cork_board: PropFn = (b, o = {}) => {
  const w = o.w ?? 1.2, h = o.h ?? 0.9, r = rngOf(o); pic(b, 'cork_board', w - 0.04, h - 0.04, 0, 0.02, 0.01, { uv: [0.06, 0.06, 0.94, 0.94] }); frame(b, M.wood, w, h, 0.03, 0.022, 0, 0, 0);
  const cs = Math.max(1, Math.floor(w / 0.27)), rs = Math.max(1, Math.floor(h / 0.36)); let i = 0;
  for (let x = 0; x < cs; x++) for (let y = 0; y < rs; y++) { if (!r.chance(o.fill ?? 0.7)) continue; const q = r.next(), pw = q < 0.7 ? 0.2 : 0.14, ph = q < 0.7 ? 0.28 : 0.1; b.at([-w / 2 + (x + 0.5) * w / cs + r.range(-0.03, 0.03), (y + 0.5) * h / rs + r.range(-0.03, 0.03), 0.0115 + (i++ % 4) * 0.0014], [r.range(0, 0.02), 0, r.range(-0.09, 0.09)], () => { pic(b, q < 0.45 ? M.psheet : q < 0.7 ? M.news : r.pick(['map_wall', 'crt_cam_b', M.folder]), pw, ph, 0, -ph / 2, 0, { tint: r.range(0.95, 1.15) }); b.sphere(r.pick([M.red, M.yellow, M.white]), 0.006, [0, ph / 2 - 0.015, 0.004], { seg: 5, rings: 3 }); }); }
};
/** Glazed, lockable notice case. */
export const notice_board: PropFn = (b, o = {}) => { const w = o.w ?? 0.9; cork_board(b, { ...o, w, h: 0.7, fill: 0.9 }); b.quad(M.glass, [-w / 2 + 0.03, 0.03, 0.026], [w / 2 - 0.03, 0.03, 0.026], [w / 2 - 0.03, 0.67, 0.026], [-w / 2 + 0.03, 0.67, 0.026]); frame(b, M.silver, w + 0.02, 0.72, 0.03, 0.034, 0, -0.01, 0); };
/** o.r radius. The dial texture carries its own hands. */
export const wall_clock: PropFn = (b, o = {}) => { const R = o.r ?? 0.16; b.push([0, R, 0]); b.lathe(M.black, [[R, 0], [R, 0.035], [R * 0.94, 0.045], [R * 0.9, 0.03]], [0, 0, 0], { seg: 20, rot: [PI / 2, 0, 0] }); const e = ellipse(1, 1, 20); b.poly('clock_face', e.map(([x, y]) => [x * R * 0.92, y * R * 0.92, 0.032] as V3), { uv: e.map(([x, y]) => [x * 0.45 + 0.5, y * 0.45 + 0.5] as V2) }); b.pop(); };
/** Slatted blind. o.w, o.h, o.tilt slat angle 0 open .. 1.2 closed, o.up fraction raised, o.bent slat index */
export const venetian_blind: PropFn = (b, o = {}) => {
  const w = o.w ?? 1.2, h = o.h ?? 1.4, up = o.up ?? 0, t = o.tilt ?? 0.6, n = Math.round(h / 0.05), z = 0.04, m = M.cream + '#two', drop = (h - 0.06) * (1 - up), top = h - 0.06; bx(b, M.white, w, 0.035, 0.045, 0, h - 0.035, z);
  for (let i = 0; i < n; i++) { const y = up > 0.02 ? Math.max(top - i * 0.047, top - drop + (n - 1 - i) * 0.004) : top - drop * i / (n - 1), packed = up > 0.02 && top - i * 0.047 < top - drop + (n - 1 - i) * 0.004; b.at([0, y, z], [packed ? 0 : t + (o.bent === i ? 0.3 : 0), 0, o.bent === i ? 0.03 : 0], () => b.quad(m, [-w / 2 + 0.01, 0, 0.0225], [w / 2 - 0.01, 0, 0.0225], [w / 2 - 0.01, 0, -0.0225], [-w / 2 + 0.01, 0, -0.0225])); }
  bx(b, M.white, w - 0.02, 0.014, 0.03, 0, h - 0.075 - drop, z); for (const s of [-1, 1]) rod(b, M.white, [s * w * 0.32, h - 0.03, z + 0.024], [s * w * 0.32, h - 0.07 - drop, z + 0.024], 0.0016, { seg: 3 }); rod(b, M.white, [w / 2 - 0.08, h - 0.03, z + 0.03], [w / 2 - 0.08, h * 0.45, z + 0.03], 0.003, { seg: 4 });
};
/** Pressed-steel panel radiator; o.old for cast-iron columns. o.w, o.h */
export const radiator: PropFn = (b, o = {}) => {
  const w = o.w ?? 1.0, h = o.h ?? 0.6, m = M.cream;
  if (o.old) { const n = Math.round(w / 0.06); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.06; for (const z of [0.05, 0.1, 0.15]) rod(b, m, [x, 0.12, z], [x, h + 0.06, z], 0.018, { seg: 6, open: true }); for (const y of [0.12, h + 0.06]) soft(b, m, [0.055, 0.06, 0.17], [x, y, 0.1], { e: 0.7, seg: 8, rings: 4 }); } for (const s of [-1, 1]) for (const z of [0.05, 0.15]) cy(b, m, 0.02, 0.014, 0.1, s * (w / 2 - 0.03), 0, z, { seg: 6 }); }
  else { const n = Math.round(w / 0.06); surf(b, m, n * 4, 1, (u, v) => { const k = Math.round(u * n * 4) % 4; return [(u - 0.5) * w, 0.12 + v * h, 0.088 + (k === 1 || k === 2 ? 0.016 : 0)]; }, { crease: 20 }); bx(b, m, w, h, 0.035, 0, 0.12, 0.07, { skip: 'pz' }); for (const s of [-1, 1]) bx(b, M.steel, 0.03, 0.4, 0.052, s * w * 0.35, 0.22, 0.026); }
  rod(b, M.copper, [w / 2 + 0.03, 0, 0.08], [w / 2 + 0.03, 0.17, 0.08], 0.009); rod(b, M.copper, [w / 2 - 0.02, 0.17, 0.08], [w / 2 + 0.03, 0.17, 0.08], 0.009); cy(b, M.white, 0.022, 0.019, 0.05, w / 2 + 0.03, 0.18, 0.08, { seg: 8 }); col(b, w, h, 0.12, 0, 0.12, 0.06, METAL);
};
/** o.kind 'drinks'|'snack', o.on lights it */
export const vending_machine: PropFn = (b, o = {}) => {
  const w = 0.95, h = 1.83, d = 0.78, on = o.on !== false, g = on ? '#glow0.85' : '', z = d / 2; bx(b, M.carB, w, h - 0.08, d, 0, 0.08, 0, { bevel: 0.012 }); bx(b, M.black, w - 0.06, 0.08, d - 0.06, 0, 0, 0, { tint: 0.7 });
  if (o.kind === 'snack') { bx(b, M.black, 0.62, 1.2, 0.002, -0.12, 0.5, z + 0.001); const r = new Rng(5); for (let j = 0; j < 5; j++) { bx(b, M.silver, 0.6, 0.012, 0.012, -0.12, 0.56 + j * 0.22, z + 0.006); for (let i = 0; i < 6; i++) bx(b, r.pick([M.card, M.red, M.yellow, M.green, M.white, M.blue]) + (on ? '#glow0.4' : ''), 0.075, r.range(0.11, 0.16), 0.01, -0.37 + i * 0.1, 0.572 + j * 0.22, z + 0.005); } b.quad(M.glass, [-0.43, 0.5, z + 0.018], [0.19, 0.5, z + 0.018], [0.19, 1.7, z + 0.018], [-0.43, 1.7, z + 0.018]); }
  else pic(b, 'poster_d' + g, 0.62, 1.2, -0.12, 0.52, z + 0.002, { uv: [0, 0.02, 1, 0.98] });
  frame(b, M.silver, 0.66, 1.24, 0.02, 0.02, -0.12, 0.5, z); bx(b, M.silver, 0.2, 0.55, 0.008, 0.33, 0.95, z + 0.004, { bevel: 0.003 }); for (let i = 0; i < 6; i++) bx(b, (i === 2 ? M.red : M.white) + (on ? '#glow0.6' : ''), 0.09, 0.035, 0.012, 0.33, 1.42 - i * 0.05, z + 0.008, { bevel: 0.003 });
  bx(b, M.black, 0.07, 0.05, 0.004, 0.33, 0.97, z + 0.009); bx(b, M.black, 0.5, 0.2, 0.006, -0.12, 0.2, z + 0.002, { tint: 0.7 }); frame(b, M.silver, 0.54, 0.24, 0.02, 0.025, -0.12, 0.18, z); col(b, w, h, d, 0, 0, 0, METAL);
};

function lockerDoor(b: MeshBuilder, m: string, w: number, h: number, t: number, slits: boolean) {
  if (!slits) { front(b, m, w, h, w / 2, 0, 0, { tint: t * 1.06 }); for (const y0 of [h - 0.16, 0.14]) for (let i = 0; i < 4; i++) bx(b, M.black, w * 0.5, 0.007, 0.004, w / 2, y0 - i * 0.028, 0.018, { tint: 0.7, rot: [0.5, 0, 0] }); }
  else { front(b, m, w, h * 0.72, w / 2, 0, 0, { tint: t }); front(b, m, w, h * 0.08, w / 2, h * 0.92, 0, { tint: t }); for (const s of [0.025, w - 0.025]) front(b, m, 0.05, h * 0.2, s, h * 0.72, 0, { tint: t }); for (let i = 0; i < 9; i++) b.at([w / 2, h * 0.73 + i * h * 0.0215, 0.009], [0.75, 0, 0], () => bx(b, m, w - 0.1, 0.003, 0.034, 0, 0, 0, { tint: t * 0.9 })); }
  bx(b, M.silver, 0.022, 0.1, 0.012, w - 0.035, h * 0.52, 0.018, { bevel: 0.004 }); bx(b, M.white, 0.06, 0.03, 0.002, w / 2, h * (slits ? 0.66 : 0.79), 0.018);
}
/** Mirror a builder's geometry through X = 0, fixing winding. */
export function mirrorX(t: MeshBuilder) { for (const p of t.parts.values()) { for (let i = 0; i < p.pos.length; i += 3) { p.pos[i] *= -1; p.nor[i] *= -1; } for (let i = 0; i < p.idx.length; i += 3) { const k = p.idx[i + 1]; p.idx[i + 1] = p.idx[i + 2]; p.idx[i + 2] = k; } } return t; }
/** Row of steel lockers, each 0.38 x 1.83 x 0.48. o.n, o.open index, o.angle, o.coat, o.mat */
export const lockers: PropFn = (b, o = {}) => {
  const n = o.n ?? 3, w = 0.38, h = 1.83, d = 0.48, m = o.mat ?? 'desk_metal', r = rngOf(o);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w, open = o.open === i, t = r.range(1.0, 1.2);
    if (open) {
      for (const s of [-1, 1]) { bx(b, m, 0.004, h, d - 0.02, x + s * (w / 2 - 0.002), 0, -0.01, { tint: 0.85 }); col(b, 0.01, h, d, x + s * w / 2, 0, 0, METAL); } bx(b, m, w, h, 0.004, x, 0, -d / 2 + 0.002, { tint: 0.8 }); bx(b, m, w, 0.004, d - 0.02, x, h - 0.004, -0.01); bx(b, m, w, 0.08, d - 0.02, x, 0, -0.01); bx(b, m, w - 0.01, 0.01, d - 0.05, x, 1.5, -0.01); rod(b, M.steel, [x - w / 2, 1.42, 0], [x + w / 2, 1.42, 0], 0.008); if (o.coat !== false) coat(b, [x, 1.4, 0], 0.3, 'uniform_office_guard'); col(b, w, h, 0.01, x, 0, -d / 2, METAL);
    } else { bx(b, m, w, h, d - 0.02, x, 0, -0.01, { tint: t }); col(b, w, h, d, x, 0, 0, METAL); }
    b.push([x - w / 2 + 0.008, 0.08, d / 2 - 0.02], [0, open ? -(o.angle ?? 1.9) : 0, 0]); lockerDoor(b, m, w - 0.016, h - 0.1, t, false); b.pop();
  }
};
/** Cupboard the player can stand inside: 0.76 x 1.95 x 0.62, louvred slits at eye height (sight passes there). o.open swings the doors */
export const locker_hide: PropFn = (b, o = {}) => {
  const w = 0.76, h = 1.95, d = 0.62, m = o.mat ?? 'desk_metal', a = o.open ? 1.8 : 0;
  for (const s of [-1, 1]) { bx(b, m, 0.01, h, d - 0.02, s * (w / 2 - 0.005), 0, -0.01); col(b, 0.02, h, d, s * w / 2, 0, 0, METAL); } bx(b, m, w, h, 0.01, 0, 0, -d / 2 + 0.005); bx(b, m, w, 0.012, d, 0, h - 0.012, 0); bx(b, m, w - 0.02, 0.06, d - 0.03, 0, 0, -0.01); rod(b, M.steel, [-w / 2, 1.78, -0.12], [w / 2, 1.78, -0.12], 0.01);
  b.push([-w / 2 + 0.012, 0.065, d / 2 - 0.02], [0, -a, 0]); lockerDoor(b, m, w / 2 - 0.014, h - 0.085, 1.1, true); b.pop(); const t = new MeshBuilder(); lockerDoor(t, m, w / 2 - 0.014, h - 0.085, 1.1, true); b.add(mirrorX(t), [w / 2 - 0.012, 0.065, d / 2 - 0.02], [0, a, 0]);
  col(b, w, h, 0.02, 0, 0, -d / 2, METAL); col(b, w, 0.02, d, 0, h - 0.02, 0, METAL); if (!o.open) { col(b, w, 1.42, 0.02, 0, 0, d / 2 - 0.01, METAL); col(b, w, 0.44, 0.02, 0, 1.42, d / 2 - 0.01, { ...METAL, sight: false }); }
};

const lamp = (m: string, on: boolean) => m + (on ? '#glow' : '');
/** 19-inch rack cabinet with equipment and lamps. o.on, o.open door ajar, o.door=false, o.seed */
export const server_rack: PropFn = (b, o = {}) => {
  const w = 0.6, h = 1.95, d = 0.8, r = rngOf(o), on = o.on !== false, z = d / 2; for (const s of [-1, 1]) { bx(b, M.cream, 0.02, h, d, s * (w / 2 - 0.01), 0, 0); bx(b, M.steel, 0.025, h - 0.12, 0.02, s * (w / 2 - 0.035), 0.06, z - 0.03); }
  bx(b, M.cream, w, 0.05, d, 0, h - 0.05, 0, { bevel: 0.006 }); bx(b, M.black, w - 0.02, 0.07, d - 0.02, 0, 0, 0); bx(b, M.cream, w - 0.04, h - 0.1, 0.01, 0, 0.05, -d / 2 + 0.005); bx(b, M.black, w - 0.09, h - 0.14, 0.01, 0, 0.08, z - 0.3); let y = 0.09;
  while (y < h - 0.12) {
    const u = Math.min(r.pick([0.09, 0.133, 0.178, 0.222, 0.266]), h - 0.07 - y), k = r.next(), H = u - 0.006, W = w - 0.09, zf = z - 0.03; if (u < 0.05) break;
    if (k < 0.6) { bx(b, M.black, W, H, 0.3, 0, y, zf - 0.15, { skip: 'nzpz' }); const v = r.int(0, 6) / 8; pic(b, 'server_front' + (on ? '#glow0.35' : ''), W, H, 0, y, zf, { uv: [0, v, 1, v + H / 1.8] }); }
    else if (k < 0.8) { bx(b, M.grey, W, H, 0.3, 0, y, zf - 0.15); for (let i = 0; i < 5; i++) knob(b, M.black, -0.19 + i * 0.095, y + u * 0.4, zf, 0.013); for (let i = 0; i < 7; i++) bx(b, lamp(i % 3 ? M.red : M.green, on), 0.008, 0.008, 0.003, -0.2 + i * 0.03, y + u * 0.8, zf); }
    else if (k < 0.93) { bx(b, M.cream, W, H, 0.3, 0, y, zf - 0.15, { tint: 0.8 }); for (let i = 0; i < u / 0.02 - 1; i++) bx(b, M.black, W - 0.08, 0.008, 0.003, 0, y + 0.012 + i * 0.02, zf); }
    for (const s of [-1, 1]) drumZ(b, M.silver, 0.006, 0.004, s * (w / 2 - 0.055), y + u / 2, z - 0.022, { seg: 5 }); y += u;
  }
  if (o.door !== false) { b.push([-w / 2, 0.06, z], [0, o.open ? -1.75 : 0, 0]); frame(b, M.cream, w - 0.004, h - 0.13, 0.04, 0.02, w / 2, 0, 0); b.quad(M.glassTwo, [0.04, 0.04, 0.012], [w - 0.04, 0.04, 0.012], [w - 0.04, h - 0.17, 0.012], [0.04, h - 0.17, 0.012]); bx(b, M.black, 0.02, 0.12, 0.02, w - 0.025, h * 0.5, 0.02); b.pop(); } col(b, w, h, d, 0, 0, 0, METAL);
};
/** Mainframe reel-to-reel tape drive, 0.75 x 1.75 x 0.7. o.on, o.seed */
export const tape_drive_cabinet: PropFn = (b, o = {}) => {
  const w = 0.75, h = 1.75, d = 0.7, z = d / 2, r = rngOf(o), on = o.on !== false; bx(b, M.cream, w, h - 0.08, d, 0, 0.08, 0, { bevel: 0.01 }); bx(b, M.black, w - 0.04, 0.08, d - 0.05); bx(b, M.black, w - 0.08, 0.92, 0.004, 0, 0.72, z + 0.001); frame(b, M.silver, w - 0.06, 0.94, 0.018, 0.02, 0, 0.71, z);
  for (const s of [-1, 1]) { S.reel(b, [s * 0.165, 1.44, z + 0.012], 0.15, [PI / 2, r.range(0, 3), 0], s < 0 ? 0.85 : 0.45); bx(b, M.silver, 0.1, 0.4, 0.006, s * 0.23, 0.78, z + 0.004); bx(b, M.black, 0.08, 0.38, 0.003, s * 0.23, 0.79, z + 0.007, { tint: 0.6 }); pic(b, M.tape, 0.06, 0.3, s * 0.23, 0.9, z + 0.013); drumZ(b, M.silver, 0.018, 0.03, s * 0.1, 1.22, z + 0.015, { seg: 10 }); drumZ(b, M.silver, 0.022, 0.03, s * 0.23, 1.23, z + 0.015, { seg: 10 }); }
  bx(b, M.silver, 0.13, 0.12, 0.05, 0, 1.0, z, { bevel: 0.008 }); b.tube(M.tape, [[-0.26, 1.35, z + 0.02], [-0.21, 1.235, z + 0.02], [-0.1, 1.24, z + 0.02], [-0.05, 1.08, z + 0.055], [0.05, 1.08, z + 0.055], [0.1, 1.24, z + 0.02], [0.21, 1.235, z + 0.02], [0.24, 1.32, z + 0.02]], 0.004, { seg: 3 });
  b.quad(M.glass, [-w / 2 + 0.05, 0.73, z + 0.045], [w / 2 - 0.05, 0.73, z + 0.045], [w / 2 - 0.05, 1.63, z + 0.045], [-w / 2 + 0.05, 1.63, z + 0.045]);
  for (let i = 0; i < 7; i++) bx(b, lamp([M.red, M.white, M.white, M.green, M.white, M.white, M.red][i], on && i % 3 !== 1), 0.05, 0.022, 0.008, -0.2 + i * 0.066, 1.68, z + 0.004, { bevel: 0.002 }); for (let i = 0; i < 12; i++) bx(b, M.black, w - 0.2, 0.008, 0.003, 0, 0.16 + i * 0.022, z + 0.001, { tint: 0.8 }); bx(b, M.blue, w - 0.02, 0.05, 0.003, 0, 0.6, z + 0.002); col(b, w, h, d, 0, 0, 0, METAL);
};
/** Mainframe CPU cabinet with a lamp panel. o.w, o.on */
export const mainframe_cabinet: PropFn = (b, o = {}) => {
  const w = o.w ?? 1.2, h = 1.6, d = 0.75, z = d / 2, r = rngOf(o); bx(b, M.cream, w, h - 0.08, d, 0, 0.08, 0, { bevel: 0.01 }); bx(b, M.black, w - 0.04, 0.08, d - 0.05);
  for (let i = 0; i < 2; i++) { const x = (i - 0.5) * w / 2; front(b, i ? M.cream : M.blue, w / 2 - 0.02, 0.98, x, 0.14, z, { tint: 1.04 }); bx(b, M.silver, 0.014, 0.16, 0.02, x + w / 4 - 0.05, 0.6, z + 0.018, { bevel: 0.004 }); } bx(b, M.black, w - 0.06, 0.4, 0.006, 0, 1.16, z + 0.003);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 24; i++) { const on = o.on !== false && r.chance(0.42); pic(b, lamp(j === 3 ? M.red : j === 5 ? M.yellow : M.white, on), 0.014, 0.014, (i - 11.5) * (w - 0.16) / 24, 1.2 + j * 0.05, z + 0.0075, { tint: on ? 1.2 : 0.4 }); } col(b, w, h, d, 0, 0, 0, METAL);
};

function safeDoor(b: MeshBuilder, W: number, H: number, m: string, open: boolean) {
  bx(b, m, W, H, 0.055, W / 2, 0, 0.0275, { bevel: 0.008, tint: 1.1 }); if (open) { bx(b, M.steel, W - 0.07, H - 0.07, 0.04, W / 2, 0.035, -0.02); for (const y of [0.3, 0.5, 0.7]) drumX(b, M.chrome, 0.016, 0.05, W - 0.02, H * y, -0.02, { seg: 8 }); } for (const y of [0.12, H - 0.12]) cy(b, m, 0.022, 0.022, 0.1, -0.004, y - 0.05, 0.03, { seg: 8 });
  const X = W * 0.52; drumZ(b, M.chrome, 0.05, 0.02, X, H * 0.64, 0.065, { seg: 16 }); drumZ(b, M.blackS, 0.04, 0.03, X, H * 0.64, 0.085, { seg: 14, r1: 0.034 }); bx(b, M.white, 0.003, 0.012, 0.001, X, H * 0.64 + 0.022, 0.1005); for (let i = 0; i < 3; i++) { const q = i / 3 * TAU + 0.5; rod(b, M.chrome, [X, H * 0.36, 0.085], [X + Math.cos(q) * 0.075, H * 0.36 + Math.sin(q) * 0.075, 0.09], 0.008); } drumZ(b, M.chrome, 0.02, 0.045, X, H * 0.36, 0.075, { seg: 8 }); bx(b, M.brass, 0.12, 0.03, 0.002, X, H * 0.86, 0.056);
}
/** Floor safe 0.6 x 0.85 x 0.62; hinge on the left. o.open, o.angle, o.contents, o.nodoor (then place safe_door at [-0.27, 0.08, 0.28]) */
export const floor_safe: PropFn = (b, o = {}) => {
  const w = 0.6, h = 0.8, d = 0.56, y0 = 0.05, m = o.mat ?? M.green, t = 0.06, hollow = o.open || o.nodoor; for (const s of [-1, 1]) for (const q of [-1, 1]) cy(b, M.black, 0.035, 0.035, 0.05, s * 0.24, 0, q * 0.2, { seg: 8 });
  if (hollow) { for (const s of [-1, 1]) { bx(b, m, t, h, d, s * (w - t) / 2, y0, 0); col(b, t, 0.85, d, s * (w - t) / 2, 0, 0, METAL); } for (const y of [y0, y0 + h - t]) { bx(b, m, w - t * 2, t, d, 0, y, 0); col(b, w, t, d, 0, y, 0, METAL); } bx(b, m, w - t * 2, h - t * 2, 0.04, 0, y0 + t, -d / 2 + 0.02, { tint: 0.7 }); col(b, w, 0.85, 0.06, 0, 0, -0.25, METAL); bx(b, M.steel, w - t * 2, 0.008, d * 0.7, 0, y0 + h * 0.52, -0.06); if (o.contents !== false) { put(b, S.folder, 0, y0 + t, 0, PI / 2, { n: 3 }); put(b, S.folder, 0.02, y0 + h * 0.52 + 0.01, -0.02, PI / 2 + 0.2, { n: 1 }); } }
  else { bx(b, m, w, h, d, 0, y0, 0, { bevel: 0.01 }); col(b, w, 0.85, 0.62, 0, 0, 0, METAL); }
  if (!o.nodoor) { b.push([-w / 2 + 0.03, y0 + 0.03, d / 2], [0, o.open ? -(o.angle ?? 1.9) : 0, 0]); safeDoor(b, w - 0.06, h - 0.06, m, !!o.open); b.pop(); }
};
/** Safe door leaf alone, pivot at its hinge, for animation. o.w, o.h */
export const safe_door: PropFn = (b, o = {}) => safeDoor(b, o.w ?? 0.54, o.h ?? 0.74, o.mat ?? M.green, true);
/** Safe let into the wall, 0.46 x 0.46, closed. o.open shows a 0.2 m deep box (cut the wall behind). o.picture hangs a painting swung aside on a hinge */
export const wall_safe: PropFn = (b, o = {}) => {
  frame(b, M.steel, 0.46, 0.46, 0.03, 0.02, 0, 0, 0); if (o.open) { const D = 0.2; for (const s of [-1, 1]) { bx(b, M.green, 0.01, 0.4, D, s * 0.205, 0.03, -D / 2); bx(b, M.green, 0.4, 0.01, D, 0, s > 0 ? 0.42 : 0.03, -D / 2); } bx(b, M.black, 0.4, 0.4, 0.01, 0, 0.03, -D); put(b, S.folder, 0, 0.04, -0.1, PI / 2, { n: 2 }); }
  b.push([-0.195, 0.035, 0.002], [0, o.open ? -(o.angle ?? 1.9) : 0, 0]); safeDoor(b, 0.39, 0.39, M.green, !!o.open); b.pop();
  if (o.picture) b.at([-0.36, -0.08, 0.02], [0, -1.7, 0], () => { frame(b, M.gold, 0.7, 0.62, 0.06, 0.04, 0.35, 0, 0); pic(b, o.pic ?? 'painting_c', 0.6, 0.52, 0.35, 0.05, 0.015); b.quad(M.card, [0.7, 0, 0], [0, 0, 0], [0, 0.62, 0], [0.7, 0.62, 0]); });
};
/** Camera body alone, pivot at the origin, lens along +Z, for animated cameras. o.led */
export const cctv_head: PropFn = (b, o = {}) => { b.sphere(M.steel, 0.026, [0, 0, 0], { seg: 8, rings: 5 }); bx(b, M.cream, 0.105, 0.085, 0.27, 0, 0.02, 0.03, { bevel: 0.006 }); bx(b, M.cream, 0.13, 0.006, 0.33, 0, 0.112, 0.05); drumZ(b, M.black, 0.032, 0.07, 0, 0.062, 0.195, { seg: 12 }); drumZ(b, M.screenOff, 0.025, 0.002, 0, 0.062, 0.2315, { seg: 12 }); b.sphere(lamp(M.red, o.led !== false), 0.005, [0.037, 0.035, 0.166], { seg: 5, rings: 3, tint: 1.4 }); b.tube(M.black, [[0, 0.05, -0.105], [0, 0.03, -0.16], [0.02, -0.04, -0.17], [0.02, -0.06, -0.12]], 0.006, { seg: 4 }); };
/** Bracket 0.18 m out from the wall; head pivot at [0, 0.08, 0.18]. o.pan, o.tilt (radians), o.nohead, o.led */
export const cctv_camera: PropFn = (b, o = {}) => { bx(b, M.steel, 0.09, 0.12, 0.012, 0, -0.06, 0.006); b.tube(M.steel, bend([[0, 0, 0.01], [0, 0, 0.16], [0, 0.06, 0.18]], 0.05), 0.014, { seg: 6 }); if (!o.nohead) b.at([0, 0.08, 0.18], [o.tilt ?? 0.35, o.pan ?? 0, 0], () => cctv_head(b, o)); };
/** Steel frame with a bank of CRTs. o.cols 4, o.rows 2, o.base height of the lowest row, o.on, o.screens list of texture names (null = dark), o.legs=false */
export const monitor_wall: PropFn = (b, o = {}) => {
  const c = o.cols ?? 4, rr = o.rows ?? 2, w = 0.46, h = 0.4, r = rngOf(o), y0 = o.base ?? 1.02, list: (string | null)[] | undefined = o.screens;
  for (let j = 0; j < rr; j++) for (let i = 0; i < c; i++) { const id = j * c + i, k = list ? list[id % list.length] : o.on === false || r.chance(0.1) ? null : r.pick([M.cam1, M.cam2, M.cam3, M.cam1, M.cam2, 'crt_static']); b.at([(i - (c - 1) / 2) * w, y0 + j * h, 0.18], [0, 0, 0], () => S.crt(b, { w: w - 0.03, h: h - 0.03, d: 0.38, m: M.grey, bez: 0.034, screen: k ? k + (k.includes('#') ? '' : '#glow0.85') : undefined })); bx(b, M.black, w, 0.02, 0.4, (i - (c - 1) / 2) * w, y0 + j * h - 0.025, -0.01); }
  const legs = o.legs !== false; for (let i = 0; i <= c; i++) bx(b, M.black, 0.02, rr * h + (legs ? y0 - 0.02 : 0), 0.4, (i - c / 2) * w, legs ? 0 : y0 - 0.02, -0.01); bx(b, M.black, c * w + 0.02, 0.02, 0.4, 0, y0 + rr * h - 0.02, -0.01); bx(b, M.black, c * w, rr * h, 0.01, 0, y0, -0.215);
  if (legs) { bx(b, M.grey, c * w - 0.02, y0 - 0.08, 0.37, 0, 0.05, -0.02); for (let i = 0; i < c; i++) front(b, M.grey, w - 0.04, y0 - 0.14, (i - (c - 1) / 2) * w, 0.08, 0.165); col(b, c * w + 0.02, y0 + rr * h, 0.42, 0, 0, -0.01, METAL); } else col(b, c * w + 0.02, rr * h, 0.42, 0, y0, -0.01, METAL);
};
/** Guard's console: angled switch desk with monitors behind, 2.4 x 0.87. You sit at +Z. o.w, o.on, o.dressed, o.screens */
export const security_console: PropFn = (b, o = {}) => {
  const w = o.w ?? 2.4, on = o.on !== false, m = 'desk_metal'; exX(b, m, [[0.4, 0.7], [0.4, 0.74], [0.06, 0.76], [-0.14, 0.95], [-0.42, 0.95], [-0.42, 0.7]], w); for (const s of [-1, 0, 1]) exX(b, M.wood, s ? [[0.36, 0], [0.36, 0.7], [0.42, 0.72], [0.42, 0.76], [0.07, 0.79], [-0.14, 0.985], [-0.45, 0.985], [-0.45, 0]] : [[0.36, 0], [0.36, 0.7], [-0.42, 0.7], [-0.42, 0]], s ? 0.04 : 0.03, [s * (w / 2 - 0.02), 0, 0], { tint: s ? 1 : 0.8 }); bx(b, m, w - 0.06, 0.64, 0.02, 0, 0.06, -0.4);
  b.at([0, 0.856, -0.04], [Math.atan2(0.19, 0.2), 0, 0], () => { const nP = Math.max(2, Math.round(w / 0.6)); for (let i = 0; i < nP; i++) flat(b, 'control_panel' + (on ? '#glow0.3' : ''), (w - 0.08) / nP - 0.012, 0.265, (i - (nP - 1) / 2) * (w - 0.08) / nP, 0.002, 0, 0, { uv: i % 2 ? [0.02, 0.0, 0.98, 0.42] : [0.02, 0.55, 0.98, 0.97] }); for (let i = 0; i < 9; i++) { const x = (i - 4) * (w - 0.4) / 9 + 0.03; rod(b, M.chrome, [x, 0.002, 0.05], [x, 0.03, 0.06 + (i % 3 ? 0.012 : -0.012)], 0.0045, { seg: 4 }); bx(b, lamp([M.red, M.green, M.yellow][i % 3], on && i % 4 !== 1), 0.02, 0.008, 0.014, x + 0.05, 0.002, -0.09); } });
  const n = Math.floor(w / 0.48), sc: (string | null)[] = o.screens ?? [M.cam1, 'crt_static', M.cam2, M.cam3, M.screen]; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.48, k = on ? sc[i % sc.length] : null; b.at([x, 0.985, -0.13 + Math.abs(x) * 0.03], [-0.05, -x * 0.16, 0], () => S.crt(b, { w: 0.44, h: 0.36, d: 0.33, m: i % 2 ? M.cream : M.grey, bez: 0.035, panel: i % 2 === 0, screen: k ? (k.includes('#') ? k : k + '#glow0.8') : undefined })); }
  if (o.dressed !== false) {
    const y = 0.752; put(b, S.telephone, w / 2 - 0.2, y, 0.24, -0.5, { color: 'cream', style: 'push' }); put(b, S.telephone, w / 2 - 0.46, y, 0.23, -0.2, { color: 'red' }); put(b, S.mug, -0.62, y, 0.2, 1); put(b, S.ashtray, -0.46, y, 0.24, 0, { seed: o.seed ?? 4 }); papers(b, rngOf(o), 0.1, y - 0.004, 0.24, 3, 0.04); put(b, S.clipboard, 0.38, y, 0.24, 0.2); put(b, S.walkie_talkie, -0.85, y + 0.004, 0.24, 0.6, { lying: true }); put(b, S.keyboard, -0.17, y, 0.22, 0, { color: 'grey' });
    cy(b, M.black, 0.05, 0.045, 0.02, 0.3, 0.755, 0.06, { seg: 10 }); b.tube(M.chrome, bend([[0.3, 0.77, 0.06], [0.3, 0.95, 0.05], [0.3, 1.02, 0.16]], 0.1, 4), 0.004, { seg: 5 }); drumZ(b, M.black, 0.014, 0.05, 0.3, 1.02, 0.18, { seg: 8 });
  }
  col(b, w, 0.08, 0.85, 0, 0.7, -0.01, METAL); col(b, w, 0.6, 0.3, 0, 0.74, -0.28, METAL); col(b, w, 0.7, 0.05, 0, 0, -0.41, METAL); for (const s of [-1, 1]) col(b, 0.04, 0.72, 0.8, s * (w / 2 - 0.02), 0, -0.03, WOODC);
};

// washroom ---------------------------------------------------
const ringAt = (rx: number, rz: number, n: number, x: number, y: number, z: number): V3[] => ellipse(rx, rz, n).map(([a, q]) => [x + a, y, z - q] as V3);
/** Flat annulus facing up between two rings of equal count. */
function annulus(b: MeshBuilder, m: string, out: V3[], inn: V3[], tint = 1) { for (let i = 0; i < out.length; i++) { const n = (i + 1) % out.length; b.quad(m, out[i], out[n], inn[n], inn[i], { normal: [0, 1, 0], uv: [out[i], out[n], inn[n], inn[i]].map((v) => [v[0] * 2, v[2] * 2] as V2) as [V2, V2, V2, V2], tint, tess: 9 }); } }
/** Close-coupled WC; back against the wall. o.seat material, o.lid=false leaves the lid off */
export const toilet: PropFn = (b, o = {}) => {
  const w = M.whiteS, E = (rx: number, rz: number, y: number, z: number) => ringAt(rx, rz, 14, 0, y, z), seat = o.seat ?? M.blackS; loft(b, w, [E(0.11, 0.17, 0, 0.38), E(0.1, 0.15, 0.1, 0.38), E(0.12, 0.18, 0.22, 0.42), E(0.185, 0.24, 0.36, 0.45), E(0.19, 0.245, 0.39, 0.45)], { crease: 70 }); loft(b, w, [E(0.15, 0.2, 0.39, 0.46), E(0.1, 0.13, 0.27, 0.44)], { crease: 70, tint: 0.85 }); fan(b, M.water, E(0.105, 0.135, 0.28, 0.44)); annulus(b, w, E(0.19, 0.245, 0.39, 0.45), E(0.15, 0.2, 0.39, 0.46));
  loft(b, seat, [E(0.19, 0.24, 0.395, 0.455), E(0.19, 0.24, 0.415, 0.455)]); annulus(b, seat, E(0.19, 0.24, 0.415, 0.455), E(0.12, 0.17, 0.415, 0.46)); loft(b, seat, [E(0.12, 0.17, 0.415, 0.46), E(0.12, 0.17, 0.395, 0.46)]);
  if (o.lid !== false) b.at([0, 0.41, 0.215], [-0.1, 0, 0], () => exZ(b, seat, [...ellipse(0.19, 0.2, 12, 0, PI).map(([x, y]) => [x, y + 0.23] as V2), [-0.17, 0], [0.17, 0]], 0.015));
  bx(b, w, 0.4, 0.34, 0.18, 0, 0.42, 0.095, { bevel: 0.02 }); bx(b, w, 0.43, 0.035, 0.2, 0, 0.76, 0.1, { bevel: 0.01 }); bx(b, w, 0.2, 0.42, 0.2, 0, 0, 0.14, { bevel: 0.02 }); rod(b, M.chrome, [-0.14, 0.7, 0.18], [-0.14, 0.7, 0.205], 0.012); rod(b, M.chrome, [-0.14, 0.7, 0.205], [-0.06, 0.685, 0.21], 0.006); col(b, 0.4, 0.42, 0.7, 0, 0, 0.36, TILE); col(b, 0.42, 0.4, 0.2, 0, 0.4, 0.1, TILE);
};
export const urinal: PropFn = (b) => {
  const y0 = 0.5, m = M.whiteS, R = (k: number, y: number, dz: number): V3[] => ellipse(1, 1, 10, 0, PI).map(([x, z]) => [-x * 0.18 * k, y, z * dz] as V3); gridMesh(b, m, [R(0.35, y0 - 0.06, 0.1), R(0.8, y0, 0.26), R(1, y0 + 0.1, 0.33), R(1, y0 + 0.16, 0.32), R(0.84, y0 + 0.16, 0.28), R(0.6, y0 + 0.04, 0.16)], { crease: 50 }); bx(b, m, 0.36, 0.52, 0.06, 0, y0 + 0.14, 0.03, { bevel: 0.015 }); for (const s of [-1, 1]) exX(b, m, [[0.05, y0 + 0.14], [0.29, y0 + 0.14], [0.1, y0 + 0.4], [0.06, y0 + 0.66]], 0.035, [s * 0.16, 0, 0]);
  rod(b, M.chrome, [0, y0 + 0.64, 0.04], [0, y0 + 0.95, 0.04], 0.012); drumZ(b, M.chrome, 0.03, 0.03, 0, y0 + 0.82, 0.05, { seg: 10 }); rod(b, M.chrome, [0, y0 - 0.05, 0.08], [0, y0 - 0.16, 0.06], 0.02); rod(b, M.chrome, [0, y0 - 0.16, 0.06], [0, y0 - 0.16, 0], 0.018); col(b, 0.38, 0.8, 0.34, 0, 0.42, 0.17, TILE);
};
/** Pedestal basin, or a marble counter run with o.n > 1 (0.75 m each). */
export const basin: PropFn = (b, o = {}) => {
  const n = o.n ?? 1, y = 0.82, W = n > 1 ? n * 0.75 : 0.58, D = n > 1 ? 0.55 : 0.46, mt = n > 1 ? 'marble_wall#spec0.3' : M.whiteS, hw = W / n / 2, zc = 0.27;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.75, E = (rx: number, rz: number, yy: number) => ringAt(rx, rz, 16, x, yy, zc), rim = E(0.2, 0.14, y); loft(b, M.whiteS, [rim, E(0.16, 0.11, y - 0.08), E(0.04, 0.03, y - 0.12)], { crease: 80 }); fan(b, M.chrome, E(0.041, 0.031, y - 0.119));
    annulus(b, mt, rim.map((v) => { const dx = v[0] - x, dz = v[2] - zc, s = Math.min(Math.abs(dx) > 1e-6 ? hw / Math.abs(dx) : 1e9, dz > 1e-6 ? (D - zc) / dz : dz < -1e-6 ? zc / -dz : 1e9); return [x + dx * s, y, zc + dz * s] as V3; }), rim);
    for (const s of [-1, 1]) { cy(b, M.chrome, 0.02, 0.016, 0.04, x + s * 0.12, y, 0.07, { seg: 8 }); for (const q of [0, PI / 2]) bx(b, M.chrome, 0.055, 0.01, 0.012, x + s * 0.12, y + 0.045, 0.07, { rot: [0, q + 0.3, 0] }); } b.tube(M.chrome, bend([[x, y, 0.06], [x, y + 0.13, 0.06], [x, y + 0.13, 0.17], [x, y + 0.09, 0.18]], 0.05), 0.011, { seg: 6 });
    if (n > 1) { rod(b, M.chrome, [x, y - 0.12, zc], [x, 0.5, zc], 0.018); rod(b, M.chrome, [x, 0.5, zc], [x, 0.5, 0], 0.016); }
  }
  const t = n > 1 ? 0.05 : 0.14; for (const [a, c, e, f] of [[-W / 2, D, W / 2, D], [W / 2, D, W / 2, 0], [-W / 2, 0, -W / 2, D]]) b.quad(mt, [a, y - t, c], [e, y - t, f], [e, y, f], [a, y, c]); b.quad(mt, [-W / 2, y - t, 0], [W / 2, y - t, 0], [W / 2, y - t, D], [-W / 2, y - t, D], { tint: 0.7 });
  if (n > 1) bx(b, mt, W, 0.12, 0.02, 0, y, 0.01); else { b.lathe(M.whiteS, [[0.13, 0], [0.12, 0.03], [0.08, 0.2], [0.09, 0.6], [0.15, 0.7]], [0, 0, 0.2], { seg: 12 }); col(b, 0.2, 0.66, 0.2, 0, 0, 0.2, TILE); } col(b, W, 0.16, D, 0, y - 0.16, D / 2, TILE);
};
export const mirror: PropFn = (b, o = {}) => { const w = o.w ?? 0.6, h = o.h ?? 0.8; pic(b, M.mirror, w - 0.02, h - 0.02, 0, 0.01, 0.012, { tess: 0.3 }); frame(b, o.mat ?? M.chrome, w, h, o.f ?? 0.014, 0.018, 0, 0, 0); };
/** WC cubicles, 0.95 x 1.5 each, open top, doors on +Z. o.n in a row, o.open 0..1 or a list, o.toilet=false */
export const cubicle: PropFn = (b, o = {}) => {
  const n = o.n ?? 1, w = 0.95, d = 1.5, h = 1.95, y0 = 0.15, m = o.mat ?? M.lam, C = { ...WOODC, bullet: false }; for (let i = 0; i <= n; i++) { const x = (i - n / 2) * w; bx(b, m, 0.025, h - y0, d, x, y0, 0); cy(b, M.chrome, 0.014, 0.014, y0, x, 0, d / 2 - 0.06, { seg: 6 }); col(b, 0.03, h - y0, d, x, y0, 0, C); }
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w, op = Array.isArray(o.open) ? o.open[i] ?? 0 : Number(o.open ?? 0), dw = w - 0.33; for (const s of [-1, 1]) { bx(b, m, 0.15, h - y0, 0.025, x + s * (w / 2 - 0.0875), y0, d / 2 - 0.0125); col(b, 0.16, h - y0, 0.03, x + s * (w / 2 - 0.08), y0, d / 2, C); }
    b.push([x - w / 2 + 0.165, y0, d / 2 - 0.0125], [0, op * 1.5, 0]); bx(b, m, dw, h - y0 - 0.02, 0.022, dw / 2, 0, 0, { tint: 1.06 }); knob(b, M.chrome, dw - 0.07, 0.85, 0.011, 0.018); bx(b, M.red, 0.03, 0.02, 0.003, dw - 0.07, 0.95, 0.012); col(b, dw, h - y0 - 0.02, 0.03, dw / 2, 0, 0, C); b.pop();
    if (o.toilet !== false) { put(b, toilet, x, 0, -d / 2); drumX(b, M.white, 0.055, 0.1, x + w / 2 - 0.09, 0.75, -0.1, { seg: 10 }); }
  }
  drumX(b, M.chrome, 0.014, n * w, 0, h + 0.01, d / 2 - 0.0125, { seg: 6 });
};
export const hand_dryer: PropFn = (b) => { bx(b, M.whiteS, 0.26, 0.24, 0.16, 0, 0, 0.08, { bevel: 0.03 }); b.at([0, 0.03, 0.15], [0.5, 0, 0], () => drumZ(b, M.chrome, 0.03, 0.08, 0, 0, 0, { seg: 10 })); drumZ(b, M.chrome, 0.028, 0.02, 0, 0.14, 0.165, { seg: 12 }); };
export const paper_towel: PropFn = (b) => { bx(b, M.whiteS, 0.28, 0.36, 0.12, 0, 0, 0.06, { bevel: 0.012 }); bx(b, M.black, 0.2, 0.004, 0.03, 0, -0.001, 0.06); bx(b, M.white, 0.19, 0.07, 0.004, 0, -0.06, 0.06); drumZ(b, M.chrome, 0.008, 0.006, 0, 0.31, 0.122, { seg: 6 }); };

// corridor kit -----------------------------------------------
/** Red extinguisher on a wall bracket; o.floor stands it at the origin; o.sign adds the plate above */
export const fire_extinguisher: PropFn = (b, o = {}) => {
  const z = o.floor ? 0 : 0.11; if (!o.floor) bx(b, M.steel, 0.04, 0.3, 0.035, 0, 0.12, 0.0175); b.lathe(M.redS, [[0.07, 0], [0.076, 0.01], [0.076, 0.4], [0.06, 0.445], [0.028, 0.47], [0.028, 0.485]], [0, 0, z], { seg: 12, tess: 9 }); surf(b, M.psheet, 5, 1, (u, v) => { const a = PI / 2 - (u - 0.5) * 1.5; return [Math.cos(a) * 0.0768, 0.2 + v * 0.13, z + Math.sin(a) * 0.0768]; }, { uv: 'fit', flip: false }); cy(b, M.brass, 0.02, 0.02, 0.035, 0, 0.485, z, { seg: 8 });
  b.at([0, 0.515, z], [-0.25, 0, 0], () => bx(b, M.black, 0.022, 0.01, 0.12, 0, 0, 0.05)); bx(b, M.black, 0.022, 0.008, 0.1, 0, 0.5, z + 0.05); b.tube(M.black, [[0.015, 0.495, z], [0.07, 0.5, z], [0.098, 0.44, z + 0.01], [0.095, 0.16, z + 0.02]], 0.009, { seg: 5 }); cy(b, M.black, 0.02, 0.01, 0.09, 0.095, 0.08, z + 0.02, { seg: 7 }); if (o.sign) bx(b, M.redS, 0.15, 0.2, 0.003, 0, 0.72, 0.002);
};
/** Hose reel cabinet 0.75 x 0.75 x 0.2. o.open */
export const fire_hose: PropFn = (b, o = {}) => {
  const w = 0.75, h = 0.75, d = 0.2; for (const s of [-1, 1]) { bx(b, M.redS, 0.02, h, d, s * (w / 2 - 0.01), 0, d / 2); bx(b, M.redS, w - 0.04, 0.02, d, 0, s > 0 ? h - 0.02 : 0, d / 2); } pic(b, M.red, w, h, 0, 0, 0.004, { tint: 0.7 });
  b.push([0, h / 2, 0.1]); for (let i = 0; i < 4; i++) torus(b, M.cream, 0.19 + i * 0.034, 0.017, [0, 0, 0.01], { rot: [PI / 2, 0, 0], seg: 18, tube: 5, tint: 0.8 }); drumZ(b, M.redS, 0.17, 0.05, 0, 0, 0, { seg: 16 }); drumZ(b, M.brass, 0.04, 0.08, 0, 0, 0.02, { seg: 10 }); b.pop(); b.tube(M.brass, [[0.26, 0.2, 0.13], [0.27, 0.08, 0.14]], 0.016);
  b.push([-w / 2, 0, d], [0, o.open ? -1.9 : 0, 0]); frame(b, M.redS, w, h, 0.06, 0.018, w / 2, 0, 0); b.quad(M.glassTwo, [0.06, 0.06, 0.008], [w - 0.06, 0.06, 0.008], [w - 0.06, h - 0.06, 0.008], [0.06, h - 0.06, 0.008]); bx(b, M.chrome, 0.015, 0.09, 0.02, w - 0.03, h * 0.45, 0.02); b.pop(); col(b, w, h, d, 0, 0, d / 2, METAL);
};
export const mop_bucket: PropFn = (b) => {
  const m = M.yellow, R = (k: number, y: number): V3[] => rrect(0.36 * k, 0.48 * k, 0.05, 2).map(([x, z]) => [x, y, -z] as V3); for (const s of [-1, 1]) for (const t of [-1, 1]) cy(b, M.black, 0.025, 0.025, 0.055, s * 0.12, 0, t * 0.16, { seg: 6 }); loft(b, m, [R(0.78, 0.05), R(1, 0.32), R(0.97, 0.32), R(0.85, 0.15)], { crease: 40 }); fan(b, M.water, R(0.9, 0.2));
  bx(b, M.steel, 0.3, 0.14, 0.18, 0, 0.3, -0.13, { bevel: 0.01 }); rod(b, M.steel, [0.13, 0.4, -0.13], [0.2, 0.72, -0.1], 0.01); rod(b, M.oldwood, [0, 0.12, 0.05], [0.12, 1.35, -0.3], 0.012); soft(b, M.white, [0.2, 0.2, 0.18], [0, 0.2, 0.06], { e: 0.8, seg: 10, rings: 4, tint: 0.8, noise: (p) => 0.15 * Math.sin(p[0] * 14 + p[2] * 11) }); col(b, 0.36, 0.42, 0.48, 0, 0, 0, { ...METAL, sight: false });
};
export const cleaning_cart: PropFn = (b) => {
  for (const s of [-1, 1]) for (const t of [-1, 1]) { rod(b, M.chrome, [s * 0.42, 0.08, t * 0.2], [s * 0.42, 0.95, t * 0.2], 0.012); drumX(b, M.black, 0.045, 0.03, s * 0.42, 0.045, t * 0.2, { seg: 8 }); } for (const y of [0.12, 0.52, 0.9]) bx(b, M.grey, 0.86, 0.03, 0.44, 0, y, 0, { bevel: 0.006 });
  soft(b, M.sack, [0.32, 0.72, 0.38], [0.62, 0.5, 0], { e: 0.6, seg: 12, rings: 6, noise: (p) => 0.05 * Math.sin(p[0] * 9 + p[1] * 7) }); torus(b, M.chrome, 0.19, 0.01, [0.6, 0.88, 0], { seg: 14, tube: 4 }); for (let i = 0; i < 4; i++) { const x = -0.3 + i * 0.09; cy(b, [M.white, M.green, M.red, M.blue][i], 0.035, 0.03, 0.2, x, 0.93, 0.08, { seg: 8 }); cy(b, M.white, 0.012, 0.012, 0.05, x, 1.13, 0.08, { seg: 5 }); }
  for (let i = 0; i < 6; i++) drumX(b, M.white, 0.055, 0.1, -0.28 + (i % 3) * 0.115, 0.605 + Math.floor(i / 3) * 0.105, 0.05, { seg: 10 }); bx(b, M.white, 0.35, 0.08, 0.26, -0.15, 0.15, 0, { bevel: 0.012 }); rod(b, M.oldwood, [-0.44, 0.15, 0.1], [-0.47, 1.45, 0.05], 0.012); put(b, S.toolbox, 0.2, 0.15, 0, 0, { color: 'grey' }); col(b, 1.2, 0.95, 0.46, 0.13, 0, 0, { ...METAL, bullet: false });
};
/** A-frame stepladder. o.h (1.8) */
export const ladder_step: PropFn = (b, o = {}) => {
  const h = o.h ?? 1.8, n = Math.round(h / 0.26), W = (t: number) => 0.24 - t * 0.06, Z = (t: number) => 0.5 - t * 0.46; for (const s of [-1, 1]) { rod(b, M.steelS, [s * W(0), 0, Z(0)], [s * W(1), h, Z(1)], 0.018, { seg: 4 }); rod(b, M.steel, [s * W(0), 0, -Z(0)], [s * W(1), h - 0.05, -Z(1) + 0.02], 0.013, { seg: 4 }); rod(b, M.steel, [s * W(0.45), h * 0.45, Z(0.45)], [s * W(0.45), h * 0.45, -Z(0.45)], 0.006, { seg: 4 }); }
  for (let i = 1; i <= n; i++) { const t = i / n; bx(b, M.steelS, W(t) * 2, 0.022, i === n ? 0.26 : 0.09, 0, t * h - 0.022, i === n ? 0 : Z(t)); } for (const t of [0.2, 0.75]) rod(b, M.steel, [-W(t), t * h, -Z(t)], [W(t), t * h, -Z(t)], 0.008, { seg: 4 }); col(b, 0.5, h * 0.6, 0.9, 0, 0, 0, { ...METAL, sight: false, bullet: false }); col(b, 0.36, h * 0.4, 0.4, 0, h * 0.6, 0, { ...METAL, sight: false, bullet: false });
};
/** Landing call plate, or o.car for the in-car panel (1.1 m tall). o.on */
export const elevator_panel: PropFn = (b, o = {}) => {
  const on = o.on !== false, btn = (x: number, y: number, l: boolean) => { drumZ(b, M.chrome, 0.02, 0.008, x, y, 0.015, { seg: 10 }); drumZ(b, lamp(M.cream, l), 0.014, 0.005, x, y, 0.02, { seg: 10 }); };
  if (o.car) { bx(b, M.silver, 0.24, 1.1, 0.012, 0, 0, 0.006, { bevel: 0.004 }); bx(b, M.black, 0.16, 0.07, 0.003, 0, 0.98, 0.013); bx(b, lamp(M.red, on), 0.05, 0.04, 0.002, 0, 0.995, 0.015); for (let j = 0; j < 8; j++) for (const s of [-1, 1]) btn(s * 0.045, 0.3 + j * 0.075, on && j === 3 && s > 0); drumZ(b, M.redS, 0.022, 0.014, 0, 0.17, 0.016, { seg: 10 }); bx(b, M.black, 0.03, 0.03, 0.002, 0, 0.06, 0.013); }
  else { bx(b, M.silver, 0.1, 0.26, 0.01, 0, 0, 0.005, { bevel: 0.003 }); btn(0, 0.09, false); btn(0, 0.17, on); }
};
/** Lamp strip above lift doors. o.floor 0..6, o.on */
export const elevator_indicator: PropFn = (b, o = {}) => { bx(b, M.silver, 0.5, 0.14, 0.02, 0, 0, 0.01, { bevel: 0.004 }); for (let i = 0; i < 7; i++) { const l = (o.floor ?? 4) === i && o.on !== false; drumZ(b, lamp(M.yellow, l), 0.017, 0.006, -0.18 + i * 0.06, 0.07, 0.022, { seg: 10, tint: l ? 1.4 : 0.6 }); } };
/** Tripod turnstile; you pass on its +X side (0.5 m arms). */
export const turnstile: PropFn = (b) => {
  bx(b, 'galvanised#spec0.3', 0.24, 0.98, 1.1, 0, 0, 0, { bevel: 0.02 }); bx(b, M.black, 0.2, 0.012, 0.9, 0, 0.98, 0); bx(b, M.green + '#glow', 0.05, 0.004, 0.05, 0, 0.993, 0.36); b.push([0.12, 0.84, 0]); b.sphere(M.chrome, 0.06, [0, 0, 0], { seg: 8, rings: 5 }); for (const [x, y, z] of [[1, 0.02, 0], [0.35, -0.55, 0.76], [0.35, -0.55, -0.76]]) rod(b, M.chrome, [0, 0, 0], [x * 0.5, y * 0.5, z * 0.5], 0.018, { seg: 8 }); b.pop();
  col(b, 0.24, 1.0, 1.1, 0, 0, 0, METAL); col(b, 0.5, 0.06, 0.06, 0.37, 0.81, 0, { ...METAL, sight: false, bullet: false });
};
/** Solid between two plan curves of equal count: `out` is the outer (public) side. */
export function strip(b: MeshBuilder, m: string, out: V2[], inn: V2[], y0: number, y1: number, tint = 1) {
  const P = (p: V2, y: number): V3 => [p[0], y, p[1]], n = out.length - 1; for (let i = 0; i < n; i++) { const a = out[i], c = out[i + 1], d = inn[i + 1], e = inn[i]; b.quad(m, P(e, y1), P(d, y1), P(c, y1), P(a, y1), { tint }); b.quad(m, P(a, y0), P(c, y0), P(d, y0), P(e, y0), { tint: tint * 0.8 }); b.quad(m, P(c, y0), P(a, y0), P(a, y1), P(c, y1), { tint }); b.quad(m, P(e, y0), P(d, y0), P(d, y1), P(e, y1), { tint }); }
  b.quad(m, P(out[0], y0), P(inn[0], y0), P(inn[0], y1), P(out[0], y1), { tint }); b.quad(m, P(inn[n], y0), P(out[n], y0), P(out[n], y1), P(inn[n], y1), { tint });
}
export const visitor_book: PropFn = (b) => { bx(b, M.red, 0.42, 0.006, 0.31); for (const s of [-1, 1]) b.at([0, 0.008, 0], [0, 0, s * -0.06], () => { bx(b, M.pedge, 0.2, 0.012, 0.29, s * 0.1, 0, 0, { skip: 'py' }); flat(b, M.psheet, 0.2, 0.29, s * 0.1, 0.0125, 0); }); rod(b, M.brass, [0.1, 0.03, 0.08], [0.18, 0.026, -0.03], 0.004, { seg: 5 }); };
/** Curved reception counter 3.0 x ~1.1; the public stand at -Z, staff sit at +Z. o.w, o.dressed, o.on */
export const reception_desk: PropFn = (b, o = {}) => {
  const w = o.w ?? 3.0, R = o.r ?? 2.4, A = w / R / 2, on = o.on !== false, zc = R - 0.55, arc = (r: number, n = 10): V2[] => Array.from({ length: n + 1 }, (_, i) => { const a = -A + 2 * A * i / n; return [Math.sin(a) * r, zc - Math.cos(a) * r] as V2; });
  strip(b, M.ros, arc(R), arc(R - 0.05), 0.06, 1.06); strip(b, 'marble_wall_b#spec0.3', arc(R + 0.05), arc(R - 0.27), 1.06, 1.1); strip(b, M.wood, arc(R - 0.05), arc(R - 0.68), 0.71, 0.74); strip(b, M.black, arc(R - 0.02), arc(R - 0.06), 0, 0.06); for (const y of [0.35, 0.7]) strip(b, M.brass, arc(R + 0.006), arc(R - 0.01), y, y + 0.012);
  const at = (a: number, r: number, y: number, rot: number, f: () => void) => b.at([Math.sin(a) * r, y, zc - Math.cos(a) * r], [0, -a + rot, 0], f); for (let i = 0; i < 5; i++) at(-A + 2 * A * (i + 0.5) / 5, R - 0.02, 0, 0, () => { col(b, w / 5 + 0.02, 1.1, 0.08, 0, 0, 0, WOODC); col(b, w / 5, 0.04, 0.3, 0, 1.06, 0.1, { surface: 'stone' }); col(b, w / 5, 0.05, 0.62, 0, 0.7, 0.33, WOODC); });
  for (const s of [-1, 1]) at(s * (A - 0.012), R - 0.36, 0, 0, () => { bx(b, M.ros, 0.04, 0.71, 0.62); bx(b, M.ros, 0.04, 0.36, 0.2, 0, 0.71, -0.21); col(b, 0.05, 0.72, 0.62, 0, 0, 0, WOODC); });
  if (o.dressed !== false) { at(0.25, R - 0.42, 0.74, 0, () => S.terminal_1980s(b, { on })); at(-0.1, R - 0.42, 0.74, 0.1, () => S.telephone(b, { style: 'push', color: 'cream' })); at(-0.25, R - 0.42, 0.74, 0, () => papers(b, rngOf(o), 0, 0, 0, 3, 0.05)); at(-0.42, R - 0.4, 0.74, 0.4, () => L.lamp_desk(b, { on })); at(0.05, R - 0.42, 0.74, 0.2, () => S.folder(b, { n: 2 })); at(-0.33, R - 0.12, 1.1, PI, () => visitor_book(b)); at(0.42, R - 0.1, 1.1, 0, () => potted_plant(b, { kind: 'fern', seed: 5, pot: M.brass })); }
};
/** Tea point against a wall: units, sink, kettle, coffee, mugs. o.w (1.8) */
export const kitchenette: PropFn = (b, o = {}) => {
  const w = o.w ?? 1.8, n = Math.round(w / 0.6), d = 0.6, m = M.lam; bx(b, m, w, 0.76, d - 0.06, 0, 0.1, d / 2 - 0.03); bx(b, M.black, w, 0.1, d - 0.1, 0, 0, d / 2 - 0.05); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.6; front(b, m, 0.59, 0.71, x, 0.12, d - 0.06, { tint: 1.06 }); bx(b, M.silver, 0.59, 0.02, 0.02, x, 0.835, d - 0.05); front(b, m, 0.59, 0.6, x, 1.45, 0.3, { tint: 1.05 }); }
  bx(b, M.wood, w, 0.04, d, 0, 0.86, d / 2, { bevel: 0.004 }); bx(b, m, w, 0.62, 0.3, 0, 1.44, 0.15); const sx = -w / 2 + 0.4; bx(b, M.silver, 0.5, 0.004, 0.4, sx, 0.9, 0.3); bx(b, M.steel, 0.4, 0.003, 0.32, sx, 0.903, 0.31, { tint: 0.5 }); b.tube(M.chrome, bend([[sx, 0.9, 0.08], [sx, 1.12, 0.08], [sx, 1.12, 0.26], [sx, 1.06, 0.28]], 0.06), 0.012);
  put(b, S.coffee_maker, w / 2 - 0.25, 0.9, 0.2); for (let i = 0; i < 4; i++) put(b, S.mug, 0.05 + (i % 2) * 0.11, 0.9, 0.18 + Math.floor(i / 2) * 0.12, i, { color: ['white', 'red', 'cream', 'white'][i] }); const kx = w / 2 - 0.52; b.lathe(M.chrome, [[0.08, 0], [0.085, 0.02], [0.07, 0.14], [0.03, 0.17], [0.0001, 0.19]], [kx, 0.9, 0.22], { seg: 12 }); b.tube(M.black, [[kx - 0.07, 1.04, 0.22], [kx - 0.03, 1.13, 0.22], [kx + 0.05, 1.12, 0.22], [kx + 0.08, 1.0, 0.22]], 0.01); col(b, w, 0.9, d, 0, 0, d / 2, WOODC); col(b, w, 0.62, 0.32, 0, 1.44, 0.16, WOODC);
};
/** Payphone under an acrylic hood; origin at the bottom of the unit (hang at y ~1.0). */
export const payphone: PropFn = (b) => {
  for (const s of [-1, 1]) exX(b, M.perspex, [[0, 0], [0.38, 0.08], [0.42, 0.62], [0.36, 0.7], [0, 0.7]], 0.012, [s * 0.35, 0, 0]); bx(b, 'galvanised#spec0.3', 0.72, 0.03, 0.4, 0, 0.69, 0.2, { bevel: 0.006 }); bx(b, 'galvanised#spec0.3', 0.7, 0.7, 0.012, 0, 0, 0.006); bx(b, M.black, 0.26, 0.48, 0.13, -0.05, 0.12, 0.075, { bevel: 0.01 }); bx(b, 'galvanised#spec0.3', 0.24, 0.17, 0.004, -0.05, 0.4, 0.142); for (let i = 0; i < 12; i++) bx(b, 'galvanised#spec0.3', 0.02, 0.016, 0.008, -0.03 + (i % 3) * 0.028, 0.35 - Math.floor(i / 3) * 0.026, 0.144);
  b.at([-0.13, 0.36, 0.16], [0, 0, PI / 2], () => b.tube(M.black, [[-0.1, 0, -0.012], [-0.08, 0, 0.012], [0, 0, 0.022], [0.08, 0, 0.012], [0.1, 0, -0.012]], [0.01, 0.018, 0.013, 0.018, 0.01], { seg: 7 })); b.tube(M.chrome, [[-0.13, 0.26, 0.15], [-0.17, 0.08, 0.2], [-0.06, 0.02, 0.18], [0, 0.13, 0.12]], 0.006, { seg: 5 }); bx(b, 'galvanised#spec0.3', 0.68, 0.02, 0.26, 0, 0.01, 0.13); put(b, S.book_stack, 0.2, 0.03, 0.14, 1.5, { n: 2 }); col(b, 0.72, 0.72, 0.4, 0, 0, 0.2, { ...METAL, sight: false });
};
