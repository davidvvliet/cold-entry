/** Light fixtures. `o.on` (default true) only swaps glowing and dead materials; levels place the real light. */
import { bx, cy, rod, drumZ, drumX, pic, exX, exZ, surf, soft, shell, torus, frame, loft, chain, rrect, rngOf, bend, M, PI, TAU, col, type PropFn, type V3, type V2, type MeshBuilder } from './kit';

const lit = (o: any, warm = false) => (o?.on === false ? M.white : warm ? M.warm : M.glow);
const deadTint = (o: any) => (o?.on === false ? 0.55 : 1.15);

/** Recessed prismatic troffer, 1.2 x 0.3 (o.w, o.d). Origin at the ceiling plane. */
export const fluoro_ceiling: PropFn = (b, o = {}) => {
  const w = o.w ?? 1.2, d = o.d ?? 0.3, t = 0.022;
  for (const s of [-1, 1]) { bx(b, M.white, w, 0.012, t, 0, -0.012, s * (d - t) / 2); bx(b, M.white, t, 0.012, d - t * 2, s * (w - t) / 2, -0.012, 0); }
  if (o.open) { // diffuser gone: tubes and reflector visible
    bx(b, M.white, w - t * 2, 0.002, d - t * 2, 0, -0.003, 0, { tint: 0.8 });
    for (const s of [-1, 1]) { drumX(b, lit(o), 0.013, w - 0.12, 0, -0.022, s * d * 0.22, { seg: 6, tint: deadTint(o) }); for (const q of [-1, 1]) bx(b, M.white, 0.02, 0.03, 0.03, q * (w / 2 - 0.05), -0.036, s * d * 0.22); }
  } else { b.quad(lit(o), [-w / 2 + t, -0.006, -d / 2 + t], [w / 2 - t, -0.006, -d / 2 + t], [w / 2 - t, -0.006, d / 2 - t], [-w / 2 + t, -0.006, d / 2 - t], { tint: deadTint(o) }); for (let i = 1; i < 4; i++) bx(b, M.white, 0.004, 0.006, d - t * 2, -w / 2 + w * i / 4, -0.0115, 0, { tint: 0.85 }); }
};
/** Bare twin or single batten; o.drop hangs it on two rods, o.shade adds a steel reflector. */
export const fluoro_batten: PropFn = (b, o = {}) => {
  const w = o.w ?? 1.25, y = -(o.drop ?? 0), n = o.n ?? 1;
  if (y < 0) for (const s of [-1, 1]) { rod(b, M.steel, [s * w * 0.36, 0, 0], [s * w * 0.36, y, 0], 0.004, { seg: 4 }); cy(b, M.steel, 0.03, 0.03, 0.012, s * w * 0.36, -0.012, 0, { seg: 8 }); }
  if (o.shade) exX(b, M.green, [[-0.13, y - 0.07], [-0.03, y - 0.005], [0.03, y - 0.005], [0.13, y - 0.07], [0.125, y - 0.072], [0.028, y - 0.012], [-0.028, y - 0.012], [-0.125, y - 0.072]], w + 0.04);
  exX(b, M.white, [[-0.032, y], [0.032, y], [0.024, y - 0.05], [-0.024, y - 0.05]], w);
  for (let k = 0; k < n; k++) { const z = n > 1 ? (k - 0.5) * 0.06 : 0; drumX(b, lit(o), 0.013, w - 0.07, 0, y - 0.082, z, { seg: 7, tint: deadTint(o) }); for (const s of [-1, 1]) { bx(b, M.white, 0.022, 0.05, 0.03, s * (w / 2 - 0.018), y - 0.098, z); drumX(b, M.silver, 0.0135, 0.025, s * (w / 2 - 0.042), y - 0.082, z, { seg: 7 }); } }
};
export const bulb_bare: PropFn = (b, o = {}) => {
  const L = o.drop ?? 0.5; cy(b, M.white, 0.045, 0.03, 0.025, 0, -0.025, 0, { seg: 10 }); rod(b, M.black, [0, -0.02, 0], [0, -L, 0], 0.0035, { seg: 4 }); cy(b, M.black, 0.021, 0.015, 0.055, 0, -L - 0.05, 0, { seg: 8 }); bulb(b, o, [0, -L - 0.095, 0]);
};
function bulb(b: MeshBuilder, o: any, p: V3, r = 0.031) { b.lathe(o?.on === false ? M.glassTwo : M.warm, [[0.0001, -r], [r * 0.7, -r * 0.72], [r, 0], [r * 0.8, r * 0.65], [r * 0.45, r * 1.5]], p, { seg: 8, tess: 9, tint: o?.on === false ? 1.2 : 1.35 }); if (o?.on === false) cy(b, M.chrome, 0.004, 0.004, 0.02, p[0], p[1], p[2], { seg: 4 }); }
/** Bulkhead with a wire cage. Wall-mounted; o.ceiling turns it to hang down from a ceiling; o.glow: the material of its glass while it burns. */
export const bulb_cage: PropFn = (b, o = {}) => {
  b.push([0, 0, 0], o.ceiling ? [PI / 2, 0, 0] : [0, 0, 0]);
  drumZ(b, M.grey, 0.075, 0.03, 0, 0, 0.015, { seg: 12 }); drumZ(b, M.steel, 0.062, 0.035, 0, 0, 0.045, { seg: 12 });
  b.lathe(o.glow && o.on !== false ? o.glow : lit(o, true), [[0.05, 0.06], [0.052, 0.12], [0.036, 0.158], [0.0001, 0.17]], [0, 0, 0], { seg: 10, rot: [PI / 2, 0, 0], tint: deadTint(o) * 1.1 });
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI; const c = Math.cos(a), s = Math.sin(a), P = (r: number, z: number): V3 => [c * r, s * r, z]; b.tube(M.steel, [P(0.064, 0.05), P(0.066, 0.13), P(0.04, 0.172), P(0, 0.186), P(-0.04, 0.172), P(-0.066, 0.13), P(-0.064, 0.05)], 0.0032, { seg: 4 }); }
  torus(b, M.steel, 0.067, 0.0032, [0, 0, 0.105], { rot: [PI / 2, 0, 0], seg: 12, tube: 4 });
  if (o.conduit) rod(b, M.steel, [0, 0.06, 0.02], [0, o.conduit, 0.02], 0.01);
  b.pop();
};
/** Anglepoise. Lamp head at about y 0.42, z 0.18. */
export const lamp_desk: PropFn = (b, o = {}) => {
  const m = o.color === 'cream' ? M.cream : o.color === 'red' ? M.red : o.color === 'green' ? M.green : M.blackS;
  cy(b, m, 0.09, 0.082, 0.024, 0, 0, 0, { seg: 14 }); rod(b, M.chrome, [0, 0.024, 0], [0, 0.05, 0], 0.012);
  const e: V3 = [0, 0.33, -0.15], h: V3 = [0, 0.47, 0.13]; for (const s of [-1, 1]) { rod(b, M.chrome, [s * 0.012, 0.045, 0.004], [s * 0.012, e[1], e[2]], 0.004, { seg: 4 }); rod(b, M.chrome, [s * 0.012, e[1], e[2]], [s * 0.012, h[1], h[2]], 0.004, { seg: 4 }); rod(b, M.steel, [s * 0.017, 0.06, -0.006], [s * 0.017, 0.16, -0.055], 0.0065, { seg: 5 }); }
  drumX(b, m, 0.018, 0.034, 0, e[1], e[2], { seg: 8 }); drumX(b, m, 0.016, 0.034, 0, h[1], h[2], { seg: 8 });
  b.at([0, 0.445, 0.155], [-0.5, 0, 0], () => { b.lathe(m, [[0.085, -0.1], [0.078, -0.06], [0.045, -0.005], [0.03, 0.03], [0.018, 0.045], [0.0001, 0.047]], [0, 0, 0], { seg: 14, tess: 9 }); b.lathe(o.on === false ? M.white : M.warm, [[0.082, -0.1], [0.074, -0.06], [0.04, -0.01], [0.0001, 0]], [0, 0, 0], { seg: 14, inside: true, tess: 9, tint: o.on === false ? 0.6 : 0.95 }); b.sphere(o.on === false ? M.white : M.glow, 0.026, [0, -0.052, 0], { seg: 8, rings: 5, tint: 1.3 }); });
};
export const desk_lamp = lamp_desk;
export const lamp_green_banker: PropFn = (b, o = {}) => {
  b.lathe(M.brass, [[0.095, 0], [0.09, 0.014], [0.05, 0.024], [0.016, 0.04], [0.011, 0.07], [0.018, 0.09], [0.01, 0.11], [0.01, 0.3]], [0, 0, -0.02], { seg: 12 }); b.tube(M.brass, [[0, 0.3, -0.02], [0, 0.335, -0.01], [0, 0.35, 0.02]], 0.008, { seg: 6 });
  for (const s of [-1, 1]) drumX(b, M.brass, 0.014, 0.018, s * 0.135, 0.35, 0.02, { seg: 8 });
  const G = M.bottle.split('#')[0]; const f = (R: number) => (u: number, v: number): V3 => { const a = -0.35 + v * (PI + 0.5), k = 0.12 + (1 - Math.abs(2 * u - 1) ** 4) * 0.012; return [(u - 0.5) * 2 * k, 0.345 + Math.sin(a) * 0.055 * R, 0.02 + Math.cos(a) * 0.075 * R]; };
  surf(b, G + (o.on === false ? '#spec0.5' : '#glow0.55'), 4, 6, f(1), { crease: 90, tint: o.on === false ? 1 : 1.5 }); surf(b, o.on === false ? M.white : M.warm, 4, 6, f(0.94), { flip: true, tint: o.on === false ? 0.6 : 1 });
  for (const s of [-1, 1]) { const p: V3[] = []; for (let i = 0; i <= 6; i++) p.push(f(1)(s < 0 ? 0 : 1, i / 6)); b.poly(G + '#two', p); }
  rod(b, M.brass, [0.06, 0.33, 0.03], [0.06, 0.24, 0.03], 0.0015, { seg: 3 }); b.sphere(M.brass, 0.005, [0.06, 0.237, 0.03], { seg: 5, rings: 3 });
};
/** Brass wall light with one or two shaded arms. Light at y ~0.34, z 0.15. */
export const sconce: PropFn = (b, o = {}) => {
  const n = o.arms ?? 2; b.push([0, 0.15, 0]); b.at([0, 0, 0.008], [0, 0, 0], () => { soft(b, M.brass, [0.1, 0.24, 0.03], [0, 0, 0], { seg: 10, rings: 5, e: 0.8 }); }); b.sphere(M.brass, 0.02, [0, -0.13, 0.012], { seg: 7, rings: 4 });
  for (let i = 0; i < n; i++) { const s = n === 1 ? 0 : i ? 1 : -1; const x = s * 0.11; b.tube(M.brass, bend([[0, -0.03, 0.02], [x * 0.5, -0.07, 0.08], [x, -0.05, 0.13], [x, 0.03, 0.13]], 0.05), 0.0065, { seg: 5 }); cy(b, M.brass, 0.012, 0.028, 0.014, x, 0.03, 0.13, { seg: 10 }); cy(b, M.wax, 0.011, 0.011, 0.07, x, 0.044, 0.13, { seg: 7 }); if (o.shade !== false) shade(b, o, x, 0.085, 0.13, 0.07, 0.045, 0.1); else flame(b, o, [x, 0.114, 0.13], true); }
  b.pop();
};
export const wall_sconce = sconce;
/** Fabric drum shade, lit from inside. */
export function shade(b: MeshBuilder, o: any, x: number, y: number, z: number, r0: number, r1: number, h: number, m?: string) {
  const g = o?.on === false ? (m ?? M.shade) : (m ?? M.shade) + '#glow0.75'; const t = o?.on === false ? 0.85 : 1.25;
  b.lathe(g, [[r0, y], [r1, y + h]], [x, 0, z], { seg: 14, tint: t }); b.lathe(g, [[r0 * 0.97, y], [r1 * 0.97, y + h]], [x, 0, z], { seg: 14, inside: true, tint: t * 1.15 });
  torus(b, M.gold, r0, 0.0035, [x, y, z], { seg: 14, tube: 3 }); torus(b, M.gold, r1, 0.003, [x, y + h, z], { seg: 14, tube: 3 }); if (o?.on !== false) b.sphere(M.glow, 0.022, [x, y + h * 0.45, z], { seg: 6, rings: 4, tint: 1.3 });
}
export function flame(b: MeshBuilder, o: any, p: V3, electric = false) { if (o?.on === false) { if (!electric) rod(b, M.dark, p, [p[0], p[1] + 0.01, p[2]], 0.0012, { seg: 3 }); else soft(b, M.white, [0.022, 0.05, 0.022], [p[0], p[1] + 0.025, p[2]], { e: 1, seg: 6, rings: 4, tint: 0.7 }); return; } b.lathe(M.warm, [[0.0001, 0], [0.0075, 0.012], [0.006, 0.024], [0.0001, 0.05]], p, { seg: 6, tess: 9, tint: 1.6 }); }
export const table_lamp: PropFn = (b, o = {}) => { // ceramic or brass baluster with a cloth shade; light at y 0.42
  const m = o.mat ?? (o.color === 'brass' ? M.brass : M.whiteS); b.lathe(M.brass, [[0.07, 0], [0.07, 0.015], [0.05, 0.022]], [0, 0, 0], { seg: 12 }); b.lathe(m, [[0.045, 0.022], [0.055, 0.04], [0.085, 0.11], [0.08, 0.16], [0.04, 0.23], [0.022, 0.26], [0.026, 0.275]], [0, 0, 0], { seg: 12, tess: 9 }); rod(b, M.brass, [0, 0.27, 0], [0, 0.36, 0], 0.008); shade(b, o, 0, 0.33, 0, 0.17, 0.1, 0.21);
};
export const floor_lamp: PropFn = (b, o = {}) => { b.lathe(M.brass, [[0.15, 0], [0.145, 0.02], [0.05, 0.035], [0.018, 0.06], [0.013, 0.3], [0.02, 0.33], [0.013, 0.36], [0.012, 1.42]], [0, 0, 0], { seg: 10 }); shade(b, o, 0, 1.38, 0, 0.23, 0.14, 0.26); col(b, 0.08, 1.4, 0.08, 0, 0, 0, { surface: 'metal', sight: false }); };
/** Theatre style spot on a yoke. Ceiling mounted; o.tilt aims it (radians below horizontal), facing +Z. */
export const spotlight: PropFn = (b, o = {}) => { const t = o.tilt ?? 0.7; cy(b, M.black, 0.03, 0.03, 0.06, 0, -0.06, 0, { seg: 8 }); b.tube(M.black, [[-0.09, -0.2, 0], [-0.09, -0.08, 0], [0, -0.06, 0], [0.09, -0.08, 0], [0.09, -0.2, 0]], 0.008, { seg: 4 }); b.at([0, -0.2, 0], [t, 0, 0], () => { drumZ(b, M.black, 0.075, 0.18, 0, 0, 0, { seg: 12 }); drumZ(b, M.black, 0.055, 0.06, 0, 0, -0.12, { seg: 10 }); drumZ(b, lit(o, true), 0.066, 0.004, 0, 0, 0.091, { seg: 12, tint: deadTint(o) }); for (let i = 0; i < 4; i++) b.at([0, 0, 0.09], [0, 0, i * PI / 2], () => b.at([0, 0.075, 0], [-0.45, 0, 0], () => b.quad(M.black + '#two', [-0.06, 0, 0], [0.06, 0, 0], [0.075, 0.0, 0.09], [-0.075, 0, 0.09]))); }); };
/** Rectangular halogen floodlight on a U bracket, wall mounted, aimed down by o.tilt. */
export const flood: PropFn = (b, o = {}) => { const t = o.tilt ?? 0.6; bx(b, M.steel, 0.1, 0.1, 0.012, 0, -0.05, 0.006); rod(b, M.steel, [0, 0, 0.01], [0, 0, 0.12], 0.014); b.tube(M.steel, [[-0.18, 0, 0.2], [-0.18, 0, 0.12], [0.18, 0, 0.12], [0.18, 0, 0.2]], 0.009, { seg: 4 }); b.at([0, 0, 0.2], [t, 0, 0], () => { floodHead(b, o); }); };
export function floodHead(b: MeshBuilder, o: any, k = 1) { const w = 0.33 * k, h = 0.26 * k; loft(b, M.grey, ([[0.35, -0.1], [0.75, -0.07], [1, 0.02], [1.04, 0.05]] as V2[]).map(([s, z]) => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as V2[]).map(([x, y]) => [x * w / 2 * s, y * h / 2 * s, z * k] as V3)), { crease: 30, caps: false }); b.quad(M.grey, [w * 0.175, -h * 0.175, -0.1 * k], [-w * 0.175, -h * 0.175, -0.1 * k], [-w * 0.175, h * 0.175, -0.1 * k], [w * 0.175, h * 0.175, -0.1 * k]); pic(b, lit(o), w * 1.0, h * 1.0, 0, -h / 2, 0.045 * k, { tint: deadTint(o) }); frame(b, M.black, w * 1.06, h * 1.06, 0.016 * k, 0.012 * k, 0, -h * 0.53, 0.045 * k); for (let i = 0; i < 5; i++) bx(b, M.grey, 0.006 * k, h * 0.7, 0.05 * k, (i - 2) * w * 0.16, -h * 0.35, -0.09 * k); }
/** Illuminated exit box. Wall-mounted, or o.ceiling to hang (double sided). o.lang 'cs': VÝCHOD instead of AUSGANG / EXIT (the realistic look takes the words from the mission). */
export const exit_sign: PropFn = (b, o = {}) => { const m = 'sign_exit' + (o.lang === 'cs' ? '_cs' : '') + (o.on === false ? '' : '#glow0.9'); const go = (z: number) => { bx(b, M.grey, 0.38, 0.19, 0.07, 0, 0, z, { bevel: 0.006 }); pic(b, m, 0.36, 0.17, 0, 0.01, z + 0.0365, { tint: 1.1 }); }; if (o.ceiling) { b.push([0, -0.33, 0]); go(0); b.at([0, 0, 0], [0, PI, 0], () => pic(b, m, 0.36, 0.17, 0, 0.01, 0.0365, { tint: 1.1 })); for (const s of [-1, 1]) rod(b, M.steel, [s * 0.14, 0.18, 0], [s * 0.14, 0.33, 0], 0.005, { seg: 4 }); b.pop(); } else go(0.036); };
/** Twin-head battery emergency light. */
export const emergency_light: PropFn = (b, o = {}) => { bx(b, M.cream, 0.3, 0.2, 0.1, 0, 0, 0.05, { bevel: 0.008 }); bx(b, M.red + (o.on === false ? '' : '#glow'), 0.012, 0.012, 0.004, 0.11, 0.03, 0.102); bx(b, M.black, 0.06, 0.02, 0.003, -0.08, 0.03, 0.101); for (const s of [-1, 1]) b.at([s * 0.09, 0.255, 0.05], [0.45, s * 0.4, 0], () => { drumZ(b, M.black, 0.055, 0.05, 0, 0, 0, { seg: 12 }); drumZ(b, o.glow && o.on !== false ? o.glow : lit(o), 0.048, 0.004, 0, 0, 0.027, { seg: 12, tint: deadTint(o) }); cy(b, M.black, 0.01, 0.01, 0.03, 0, -0.07, 0, { seg: 6 }); }); };
/** Curved concrete or steel lighting column. o.h (default 4.3). Lamp at [0, h, 0.9]. */
export const street_lamp: PropFn = (b, o = {}) => { const h = o.h ?? 4.3; b.lathe(M.steel, [[0.1, 0], [0.1, 0.9], [0.065, 1.0], [0.045, h - 0.45]], [0, 0, 0], { seg: 8 }); bx(b, M.steel, 0.12, 0.36, 0.02, 0, 0.35, 0.095, { bevel: 0.004 }); b.tube(M.steel, [[0, h - 0.45, 0], [0, h - 0.13, 0.07], [0, h + 0.03, 0.28], [0, h + 0.1, 0.62]], [0.045, 0.04, 0.035, 0.03], { seg: 7 }); b.at([0, h + 0.1, 0.9], [0.09, 0, 0], () => { soft(b, M.grey, [0.3, 0.16, 0.72], [0, 0.02, 0], { e: 0.6, seg: 10, rings: 4 }); soft(b, lit(o, true), [0.22, 0.12, 0.44], [0, -0.05, 0.08], { e: 0.8, seg: 8, rings: 4, tint: deadTint(o) }); }); col(b, 0.2, h, 0.2, 0, 0, 0, { surface: 'metal', sight: false }); };
/** Cast-iron Victorian post lantern, 3.2 m. */
export const lamp_post: PropFn = (b, o = {}) => { b.lathe(M.dark, [[0.2, 0], [0.2, 0.12], [0.14, 0.2], [0.15, 0.5], [0.09, 0.6], [0.1, 0.7], [0.055, 0.78], [0.045, 2.3], [0.075, 2.34], [0.05, 2.4], [0.09, 2.5]], [0, 0, 0], { seg: 10 }); rod(b, M.dark, [-0.3, 2.25, 0], [0.3, 2.25, 0], 0.014); for (const s of [-1, 1]) b.sphere(M.dark, 0.028, [s * 0.31, 2.25, 0], { seg: 6, rings: 4 }); b.push([0, 2.5, 0]); lanternHead(b, o, 1); b.pop(); if (o.snow) b.lathe('snow', [[0.21, 2.93], [0.19, 2.97], [0.09, 3.06], [0.0001, 3.13]], [0, 0, 0], { seg: 4, tess: 9 }); col(b, 0.2, 2.6, 0.2, 0, 0, 0, { surface: 'metal', sight: false }); };
function lanternHead(b: MeshBuilder, o: any, k: number) { const q = (r: number, y: number) => ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as V2[]).map(([x, z]) => [x * r * k, y * k, z * r * k] as V3); const A = q(0.09, 0.02), B = q(0.16, 0.4), C = q(0.19, 0.42), D = q(0.07, 0.56), E = q(0.02, 0.62); for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; b.quad(o?.on === false ? M.glass : 'glass_dirty#glow0.6#blend', A[i], A[n], B[n], B[i]); rod(b, M.dark, A[i], B[i], 0.011 * k, { seg: 4 }); b.quad(M.dark, B[i], B[n], C[n], C[i]); b.quad(M.dark, C[i], C[n], D[n], D[i]); b.quad(M.dark, D[i], D[n], E[n], E[i]); rod(b, M.dark, B[i], B[n], 0.01 * k, { seg: 4 }); } b.sphere(M.dark, 0.03 * k, [0, 0.64 * k, 0], { seg: 6, rings: 4 }); cy(b, M.dark, 0.1 * k, 0.12 * k, 0.03 * k, 0, 0, 0, { seg: 4 }); soft(b, lit(o, true), [0.07 * k, 0.16 * k, 0.07 * k], [0, 0.17 * k, 0], { e: 1, seg: 6, rings: 4, tint: deadTint(o) * 1.2 }); }
/** Hurricane lantern, stands or (o.hang) hangs from its handle at the origin. */
export const lantern: PropFn = (b, o = {}) => { b.push([0, o.hang ? -0.36 : 0, 0]); b.lathe(o.mat ?? M.rust, [[0.075, 0], [0.08, 0.01], [0.08, 0.045], [0.045, 0.065], [0.035, 0.085], [0.045, 0.09]], [0, 0, 0], { seg: 10 }); b.lathe(o.on === false ? M.glassTwo : 'glass_dirty#glow0.5#blend#two', [[0.04, 0.09], [0.058, 0.13], [0.04, 0.195]], [0, 0, 0], { seg: 10, tess: 9, tint: 1.2 }); b.lathe(o.mat ?? M.rust, [[0.045, 0.195], [0.055, 0.205], [0.04, 0.235], [0.045, 0.25], [0.025, 0.265], [0.0001, 0.27]], [0, 0, 0], { seg: 10 }); for (const s of [-1, 1]) b.tube(o.mat ?? M.rust, bend([[s * 0.06, 0.04, 0], [s * 0.098, 0.06, 0], [s * 0.09, 0.2, 0], [s * 0.04, 0.235, 0]], 0.03), 0.007, { seg: 5 }); b.tube(M.steel, [[-0.092, 0.19, 0], [-0.08, 0.3, 0], [0, 0.36, 0], [0.08, 0.3, 0], [0.092, 0.19, 0]], 0.0025, { seg: 3 }); flame(b, o, [0, 0.1, 0]); b.pop(); };
export const candle: PropFn = (b, o = {}) => { const h = o.h ?? 0.16, r = o.r ?? 0.012; if (o.holder !== false) { b.lathe(M.brass, [[0.05, 0.003], [0.055, 0.014], [0.05, 0.012], [0.016, 0.008], [0.015, 0.03], [0.018, 0.032]], [0, 0, 0], { seg: 10 }); torus(b, M.brass, 0.014, 0.003, [0.066, 0.014, 0], { rot: [PI / 2, 0, 0], seg: 8, tube: 4 }); } const y = o.holder === false ? 0 : 0.015; b.lathe(o.on === false ? M.wax : M.wax + '#glow0.25', [[r * 1.15, y], [r, y + 0.01], [r, y + h], [r * 0.7, y + h - 0.003], [0.0001, y + h - 0.004]], [0, 0, 0], { seg: 7, tess: 9 }); flame(b, o, [0, y + h, 0]); };
/** Silver table candelabra, 5 lights, 0.62 m tall. o.arms 3|5 */
export const candelabra: PropFn = (b, o = {}) => {
  const m = o.mat ?? M.silver, n = (o.arms ?? 5) - 1; b.lathe(m, [[0.09, 0], [0.092, 0.012], [0.06, 0.028], [0.022, 0.04], [0.014, 0.07], [0.026, 0.09], [0.03, 0.12], [0.012, 0.16], [0.012, 0.26], [0.024, 0.28], [0.01, 0.31], [0.01, 0.38]], [0, 0, 0], { seg: 10, tess: 9 });
  const cup = (x: number, y: number, z: number) => { b.lathe(m, [[0.006, y - 0.02], [0.028, y - 0.004], [0.03, y], [0.013, y + 0.001], [0.014, y + 0.028], [0.017, y + 0.03]], [x, 0, z], { seg: 8, tess: 9 }); cy(b, o.on === false ? M.wax : M.wax + '#glow0.25', 0.0105, 0.009, 0.17, x, y + 0.02, z, { seg: 6 }); flame(b, o, [x, y + 0.19, z]); };
  cup(0, 0.4, 0); for (let i = 0; i < n; i++) { const a = i / n * TAU + (o.flat ? 0 : 0.4), c = Math.cos(a), s = Math.sin(a), P = (r: number, y: number): V3 => [c * r, y, s * r]; b.tube(m, bend([P(0.01, 0.26), P(0.07, 0.2), P(0.16, 0.24), P(0.165, 0.33)], 0.08, 4), 0.006, { seg: 5 }); b.tube(m, bend([P(0.05, 0.22), P(0.07, 0.29), P(0.11, 0.27), P(0.1, 0.24)], 0.03), 0.0035, { seg: 4 }); cup(P(0.165, 0)[0], 0.35, P(0.165, 0)[2]); }
};
/** Enamelled high-bay shade for sheds and pens. o.drop chain length; light at y -(drop+0.35). */
export const pendant_industrial: PropFn = (b, o = {}) => { const L = o.drop ?? 0.8, k = o.k ?? 1; rod(b, M.steel, [0, 0, 0], [0, -L, 0], 0.012); b.push([0, -L - 0.42 * k, 0], [0, 0, 0], k); b.lathe(M.green, [[0.28, 0], [0.285, 0.02], [0.2, 0.12], [0.09, 0.2], [0.075, 0.24], [0.075, 0.38], [0.04, 0.42]], [0, 0, 0], { seg: 14, tess: 9 }); b.lathe(o.on === false ? M.white : M.warm, [[0.278, 0.002], [0.19, 0.115], [0.08, 0.19], [0.0001, 0.2]], [0, 0, 0], { seg: 14, inside: true, tess: 9, tint: o.on === false ? 0.6 : 0.9 }); soft(b, lit(o), [0.13, 0.2, 0.13], [0, 0.1, 0], { e: 1, seg: 8, rings: 5, tint: deadTint(o) * 1.1 }); b.pop(); };
/** Glass office pendant globe or 1970s drum. o.style 'globe'|'drum' */
export const pendant_office: PropFn = (b, o = {}) => { const L = o.drop ?? 0.6; cy(b, M.white, 0.05, 0.05, 0.02, 0, -0.02, 0, { seg: 10 }); rod(b, M.black, [0, 0, 0], [0, -L, 0], 0.004, { seg: 4 }); if (o.style === 'drum') { b.push([0, -L - 0.22, 0]); shade(b, o, 0, 0, 0, 0.22, 0.22, 0.2); b.pop(); } else { b.sphere(lit(o, true), 0.13, [0, -L - 0.13, 0], { seg: 12, rings: 7, tint: deadTint(o) }); cy(b, M.brass, 0.05, 0.03, 0.03, 0, -L - 0.02, 0, { seg: 10 }); } };
/** Six or eight-arm brass or crystal chandelier; origin at the ceiling. o.arms, o.drop, o.crystal */
export const chandelier: PropFn = (b, o = {}) => {
  const L = o.drop ?? 0.7, n = o.arms ?? 8, k = o.k ?? 1, m = M.brass; b.lathe(m, [[0.03, -0.09], [0.075, -0.05], [0.09, 0]], [0, 0, 0], { seg: 12, tess: 9 }); chain(b, m, [0, -L, 0], [0, -0.08, 0], { link: 0.055 });
  b.push([0, -L - 0.75 * k, 0], [0, 0, 0], k); b.lathe(m, [[0.0001, 0], [0.025, 0.02], [0.012, 0.05], [0.07, 0.12], [0.085, 0.17], [0.04, 0.23], [0.022, 0.28], [0.035, 0.36], [0.05, 0.42], [0.02, 0.5], [0.014, 0.6], [0.05, 0.64], [0.014, 0.7], [0.012, 0.76]], [0, 0, 0], { seg: 10, tess: 9 });
  for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), P = (r: number, y: number): V3 => [c * r, y, s * r]; b.tube(m, bend([P(0.05, 0.18), P(0.16, 0.05), P(0.36, 0.08), P(0.4, 0.26)], 0.13, 4), 0.0085, { seg: 5 }); b.tube(m, bend([P(0.03, 0.44), P(0.14, 0.52), P(0.2, 0.36), P(0.13, 0.33)], 0.06, 3), 0.005, { seg: 4 }); const p = P(0.4, 0); b.lathe(m, [[0.008, 0.24], [0.045, 0.262], [0.05, 0.27], [0.014, 0.272], [0.016, 0.3]], [p[0], 0, p[2]], { seg: 8, tess: 9 }); cy(b, M.wax, 0.011, 0.011, 0.09, p[0], 0.29, p[2], { seg: 6 }); if (o.shades) shade(b, o, p[0], 0.35, p[2], 0.065, 0.04, 0.09); else flame(b, { on: o.on }, [p[0], 0.38, p[2]], true); }
  if (o.crystal !== false) { const drop = (p: V3, h: number) => b.lathe(M.crystal, [[0.0001, -h], [h * 0.28, -h * 0.55], [0.0001, 0]], p, { seg: 4, flat: true, tint: 1.25, tess: 9 }); for (let i = 0; i < n; i++) { const a = i / n * TAU, a2 = (i + 1) / n * TAU; for (let q = 1; q < 6; q++) { const t = q / 6, r = 0.4 * (1 - 0.3 * Math.sin(t * PI)), w = a + (a2 - a) * t; drop([Math.cos(w) * r, 0.26 - Math.sin(t * PI) * 0.13, Math.sin(w) * r], 0.035); } drop([Math.cos(a) * 0.4, 0.24, Math.sin(a) * 0.4], 0.07); drop([Math.cos(a) * 0.075, 0.13, Math.sin(a) * 0.075], 0.06); } for (let i = 0; i < n * 2; i++) for (let q = 1; q < 6; q++) { const a = i / n / 2 * TAU, t = q / 6; drop([Math.cos(a) * (0.05 + t * t * 0.3), 0.66 - t * 0.38, Math.sin(a) * (0.05 + t * t * 0.3)], 0.035); } }
  b.pop();
};
void exZ; void shell; void rrect; void rngOf;
/** What light from a room below draws on the ceiling of a duct, through the slats of a floor grille: `o.n` soft stripes along x, `o.h` above the origin. Only seen, never counted: the real (faint) light is the level's. */
export const slat_light: PropFn = (b, o = {}) => {
  if (o.on === false) return; const n = o.n ?? 8, w = o.w ?? 0.98, d = o.d ?? 0.96, h = o.h ?? 0.915, k = o.k ?? 0.36, p = b.part('vent_metal#glow#add'), N = 6, prof = [0, 1, 1, 0], at = [0.12, 0.34, 0.62, 0.88];
  for (let i = 0; i < n; i++) { const z0 = (i / n - 0.5) * d, e = 1 - ((i + 0.5) / n * 2 - 1) ** 2 * 0.75, id: number[] = []; // brightest over the middle
    for (let j = 0; j <= N; j++) for (let q = 0; q < 4; q++) { const u = j / N * 2 - 1, x = u * w / 2, z = z0 + at[q] * d / n; id.push(b.vert(p, [x, h, z], [0, -1, 0], [x, z], k * e * prof[q] * (1 - u * u * 0.55) * (Math.abs(u) > 0.99 ? 0.5 : 1))); }
    for (let j = 0; j < N; j++) for (let q = 0; q < 3; q++) { const a = id[j * 4 + q], c = id[j * 4 + q + 1], e2 = id[j * 4 + q + 4], f = id[j * 4 + q + 5]; p.idx.push(a, e2, f, a, f, c); } }
};
