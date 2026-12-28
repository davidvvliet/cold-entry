/**
 * What is written on the walls of the house, and two overalls on their hooks: for somebody who has not read the briefing.
 * One hint in every place he comes to in the first minutes, and always something such a house really has: enamel plates at the doors, a board with the evening on it.
 * Hung up when the mission starts and lit like a thing that can move, so the baked light knows nothing of them.
 */
import * as THREE from 'three';
import type { Game } from '../../game';
import { MeshBuilder, type V3 } from '../../core/mesh';
import { psMaterial } from '../../core/psmaterial';
import { toDynamic } from '../../core/toMesh';
import { DOOR, FZ } from './canal';
import { B, BLANKS, C, F, G_, LINE, S, U } from './plan';

/** Lines: text, height in the plate's own units (its height is 100), and whether it is the small second language. */
type Line = [text: string, size: number, small?: boolean];
interface Sign { at: V3; yaw: number; w: number; h: number; kind: 'enamel' | 'red'; lines: Line[]; /** a finished picture instead of letters set here */ pic?: string; /** where the light is taken from, if there is none in front of it */ lit?: V3; /** darker, where a lamp shines straight on it */ tone?: string }
const SIGNS: Sign[] = [
  { at: [DOOR - 1.05, C + 1.62, FZ - 0.134], yaw: 180, w: 0.5, h: 0.3, kind: 'enamel', lines: [['INGRESSO ARTISTI', 27], ['STAGE DOOR', 21, true], ['spingere · push', 15, true]] },
  { at: [-14.388, C + 2.18, -17.75], yaw: 90, w: 1.0, h: 0.36, kind: 'enamel', lines: [['MACCHINISTI · STAGEHANDS', 22], ['Dietro le quinte solo in tuta', 19, true], ['Behind the stage in overalls only', 19, true]] },
  // The two slates are pictures, so that the hand is the same on every computer: tools/textures/slates.mjs. The times on them are those of CUE; if that changes, draw them again.
  // STASERA TONIGHT / ATTO III 23:01 / BALLO IN MASCHERA 23:05 / On the throne, as guest of honour: / GEN. SARKANY, PALCO 14 / Moroni shoots him 23:06. BLANKS! / Times: the book on Livia's desk, on the stage
  // PALCO 14 / Gen. Sarkany / champagne in the interval / and again in act three
  // under the only lamp of the hall: the first bright thing he sees when he turns round from the lockers
  { at: [-6.9, C + 1.6, -13.222], yaw: 180, w: 1.3, h: 0.98, kind: 'enamel', lines: [], pic: 'opera_slate_tonight' },
  { at: [-12.222, C + 1.6, -12.5], yaw: -90, w: 0.62, h: 0.42, kind: 'enamel', lines: [['▲▲ BALLATOI  flies', 19], ['▲ PALCOSCENICO  stage', 19], ['▼ SOTTOPALCO  understage', 19]] },
  // on every landing of the back stair, where one looks when one has come up or in: what is behind this door
  ...([[C, 'RIVA D\'ACQUA', 'water gate'], [B, 'GUARDAROBA', 'wardrobe'], [F, 'BALLATOI', 'flies, west gallery'], [G_, 'GRATICCIA', 'gridiron']] as const).map(([y, it, en]): Sign => ({ at: [y === C || y === B ? -14.09 : -13.3, y + 1.72, -12.988], yaw: 0, w: y === C || y === B ? 0.45 : 0.52 /* clear of the door's frame, which stands out */, h: 0.22, kind: 'enamel', lines: [[it, y === C ? 28 : y === B ? 29 : 34], [en, 26, true]] })),
  ...([[U, 'SOTTOPALCO', 'understage'], [S, 'PALCOSCENICO', 'stage'], [4.8, '▲ BALLATOI  flies', '▼ GUARDAROBA  wardrobe'], [8.9, '▲ GRATICCIA  gridiron', '▼ BALLATOI  flies']] as const).map(([y, it, en], i): Sign => ({ at: [-13.3, y + 1.72, -7.012], yaw: 180, w: 0.62, h: 0.24, kind: 'enamel', lines: i < 2 ? [[it, 36], [en, 26, true]] : [[it, 27], [en, 27]] })),
  { at: [-9.55, U + 1.72, -7.012], yaw: 180, w: 0.42, h: 0.17, kind: 'enamel', lines: [['ORCHESTRA', 46]] },
  { at: [-7.35, U + 1.72, -8.188], yaw: 0, w: 0.42, h: 0.17, kind: 'enamel', lines: [['STRUMENTI', 46]], lit: [-9.3, U + 1.7, -7.6] },
  { at: [-6.412, U + 2.42, -7.6], yaw: -90, w: 0.72, h: 0.26, kind: 'enamel', lines: [['SOTTOPALCO', 36], ['trap room · to the ARMERIA', 25, true]], lit: [-9.3, U + 1.7, -7.6] },
  { at: [5.988, U + 2.42, -3.2], yaw: -90, w: 0.72, h: 0.26, kind: 'enamel', lines: [['ARMERIA', 40], ['prop weapons', 27, true]], tone: '#b4b4b4' },
  { at: [BLANKS[0] - 0.75, U + 1.72, -1.012], yaw: 180, w: 0.6, h: 0.34, kind: 'red', lines: [['SOLO A SALVE', 31], ['BLANKS ONLY', 25], ['Every round through Zen\'s hands', 14, true]] },
  { at: [-11.988, F + 1.7, LINE[2]], yaw: 90, w: 0.7, h: 0.4, kind: 'red', lines: [['SOLE DORATO  180 kg', 25], ['GILDED SUN, over the throne', 17, true], ['Nobody lets go of this line', 17, true]] },
  { at: [-10.2, B + 1.65, 29.988], yaw: 180, w: 0.62, h: 0.46, kind: 'enamel', lines: [], pic: 'opera_slate_box14' },
];
const PX = 620, W = 2048;
const FACE = { enamel: ['#e9e4d2', '#1d2b4e', '#1d2b4e'], red: ['#a2231c', '#f3ead6', '#f3ead6']} as const;

export function signs(g: Game) {
  if (typeof document === 'undefined') return; const c = document.createElement('canvas'), q = c.getContext('2d'); if (!q) return;
  // every plate its own field in one picture
  let x = 0, y = 0, row = 0; const at = SIGNS.map((s) => { if (s.pic) return { x: 0, y: 0, w: 1, h: 1 }; const w = Math.round(s.w * PX), h = Math.round(s.h * PX); if (x + w + 8 > W) { x = 0; y += row + 8; row = 0; } const r = { x, y, w, h }; x += w + 8; row = Math.max(row, h); return r; }), H = 2 ** Math.ceil(Math.log2(y + row)); c.width = W; c.height = H;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [i, s] of SIGNS.entries()) {
    if (s.pic) continue; const r = at[i], [ground, ink, rim] = FACE[s.kind], e = Math.round(r.h * 0.035) + 3; q.save(); q.translate(r.x, r.y); q.beginPath(); q.rect(0, 0, r.w, r.h); q.clip(); q.fillStyle = rim; q.fillRect(0, 0, r.w, r.h); q.fillStyle = ground; q.fillRect(e, e, r.w - e * 2, r.h - e * 2);
    { q.strokeStyle = ink; q.lineWidth = 2; q.strokeRect(e + 5, e + 5, r.w - e * 2 - 10, r.h - e * 2 - 10); }
    const all = s.lines.reduce((n, l) => n + l[1], 0), gap = (100 - all) / (s.lines.length + 1); let v = gap; q.fillStyle = ink; q.textAlign = 'center'; q.textBaseline = 'middle';
    for (const [text, size, small] of s.lines) { const px = size / 100 * r.h * 0.94; q.font = `${small ? '' : 'bold '}${px}px Georgia, "Times New Roman", serif`; q.globalAlpha = small ? 0.86 : 1; q.fillText(text, r.w / 2, (v + size / 2) / 100 * r.h, r.w - e * 2 - 26); v += size + gap; } q.globalAlpha = 1;
    // sixty years on a damp wall: rust from the screws, chips at the rim
    { for (const sx of [e + 14, r.w - e - 14]) for (const sy of [e + 14, r.h - e - 14]) { q.fillStyle = '#3b2a1c'; q.beginPath(); q.arc(sx, sy, 4, 0, 7); q.fill(); const d = q.createLinearGradient(0, sy, 0, sy + 40); d.addColorStop(0, 'rgba(110,58,22,.5)'); d.addColorStop(1, 'rgba(110,58,22,0)'); q.fillStyle = d; q.fillRect(sx - 2, sy, 4, 40); } for (let k = 0; k < 9; k++) { const t = rnd() * 2 * (r.w + r.h), [cx, cy] = t < r.w ? [t, 0] : t < r.w * 2 ? [t - r.w, r.h] : t < r.w * 2 + r.h ? [0, t - r.w * 2] : [r.w, t - r.w * 2 - r.h]; q.fillStyle = rnd() > 0.5 ? '#2a211b' : '#57331b'; q.beginPath(); q.ellipse(cx, cy, 4 + rnd() * 12, 3 + rnd() * 8, rnd() * 3, 0, 7); q.fill(); } }
    q.restore();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.magFilter = THREE.NearestFilter; tex.anisotropy = 4;
  const L = g.level, mine: THREE.Group[] = [];
  for (const [i, s] of SIGNS.entries()) {
    const r = at[i], geo = new THREE.BoxGeometry(s.w, s.h, 0.02), uv = geo.getAttribute('uv') as THREE.BufferAttribute, u = (px: number) => px / W, v = (py: number) => 1 - py / H;
    for (let k = 0; k < uv.count; k++) { const front = k >= 16 && k < 20; if (s.pic) uv.setXY(k, front ? 0.004 + uv.getX(k) * 0.992 : 0.01, front ? 0.004 + uv.getY(k) * 0.992 : 0.01); else uv.setXY(k, u(front ? r.x + 0.5 + uv.getX(k) * (r.w - 1) : r.x + 3), v(front ? r.y + 0.5 + (1 - uv.getY(k)) * (r.h - 1) : r.y + 3)); } geo.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(uv.count).fill(1), 1));
    const m = psMaterial({ tex: s.pic ?? tex, light: 'dynamic', color: s.tone }), o = new THREE.Group(); o.add(new THREE.Mesh(geo, m)); o.position.set(...s.at); o.rotation.y = s.yaw * Math.PI / 180; o.name = 'sign'; o.userData.mats = [m]; L.scene.add(o); mine.push(o); L.lightObj(o, s.lit ? new THREE.Vector3(...s.lit) : new THREE.Vector3(Math.sin(o.rotation.y), 0, Math.cos(o.rotation.y)).multiplyScalar(0.35).add(o.position));
  }
  // two overalls on a rail beside the lockers: blue cloth, empty, on hangers
  const fn = (b: MeshBuilder) => { b.box('castle_wood_b', [0.9, 0.09, 0.022], [0, 1.78, 0.011], { tess: 9 }); for (const [x, turn] of [[-0.22, 0.1], [0.23, -0.16]]) overall(b, x, turn); }, b = new MeshBuilder(); fn(b); const o = toDynamic(b, fn); o.userData.prop = { name: 'op_overalls' }; o.position.set(-14.4, C, -16.75); o.rotation.y = Math.PI / 2; L.scene.add(o); L.lightObj(o, new THREE.Vector3(-13.9, C + 1.2, -16.75));
  g.every(0.1, () => { const p = g.player.pos, q = g.cam.position; for (const m of [...mine, o]) m.visible = Math.min(m.position.distanceToSquared(p), m.position.distanceToSquared(q)) < 400; }, 0);
}

/** An overall hanging by its collar from a hook, flat as empty clothes are. Collar at 1.68, cuffs of the legs near the floor. */
function overall(b: MeshBuilder, x: number, turn: number) {
  const cloth = 'wool_navy', tube = (rings: [y: number, x: number, z: number, w: number, d: number][], seg = 9) => { for (let i = 1; i < rings.length; i++) for (let k = 0; k < seg; k++) { const P = (j: number, n: number): V3 => { const [y, cx, cz, w, d] = rings[j], a = n / seg * Math.PI * 2; return [cx + Math.cos(a) * w * (1 + 0.07 * Math.cos(a * 5 + j)), y, cz + Math.sin(a) * d * (1 + 0.2 * Math.cos(a * 4 + j * 1.7))]; }; b.quad(cloth, P(i, k + 1), P(i, k), P(i - 1, k), P(i - 1, k + 1), { tint: 0.8 + 0.25 * Math.cos(k / seg * 12.6) }); } };
  b.at([x, 0, 0.13], [0, turn, 0], () => {
    b.tube('chrome', [[0, 1.78, -0.12], [0, 1.77, -0.04], [0, 1.72, -0.02]], 0.006, { seg: 5 });
    tube([[1.69, 0, 0, 0.055, 0.035], [1.64, 0, 0, 0.09, 0.05], [1.58, 0, 0, 0.2, 0.06], [1.45, 0, 0, 0.21, 0.075], [1.1, 0, 0, 0.19, 0.07], [0.86, 0, 0, 0.2, 0.075], [0.78, 0, 0, 0.2, 0.07]]);
    for (const s of [-1, 1]) { tube([[0.82, s * 0.1, 0, 0.105, 0.068], [0.5, s * 0.105, 0.005, 0.095, 0.05], [0.16, s * 0.11, 0.01, 0.09, 0.045]], 8); tube([[1.6, s * 0.17, 0, 0.05, 0.045], [1.5, s * 0.235, 0.01, 0.06, 0.045], [1.2, s * 0.262, 0.02, 0.052, 0.036], [0.98, s * 0.258, 0.035, 0.048, 0.032]], 7); }
  });
}
