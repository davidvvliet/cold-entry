/** Rules of The Winter King: two routines on one clock, five ways to end one of them, and what the house does about it. */
import { hang, sheet, write } from '../hung';
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Npc, NpcDef, Stop } from '../../actors/npc';
import { because } from '../../cause';
import type { V3 } from '../../core/mesh';
import { MeshBuilder } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import { G, setProbe, psMaterial } from '../../core/psmaterial';
import { dynBox } from '../../world/physics';
import { chain } from '../../props/kit';
import { rng } from '../../core/rng';
import { KITCHEN, DAMPER, BINS, CHAND, Y0, Y1, Y2, Y3, land } from './castle';
import { cullStoreys } from './cull';
import { fromTheIce } from './end';
import { openDiary } from './diary';
import { holdStill } from '../../core/psmaterial';
import { surround } from './world';
import { Hound } from './dog';

/** One evening round, seconds. The bell strikes the half hour at 165 and the hour at 15. */
export const T = 300;
type How = 'chandelier' | 'wine' | 'balcony' | 'confession' | 'crypt' | 'pistol' | 'hands';
export interface M5 { ph(): number; real: Npc; dbl: Npc; dog: Hound; tells: string[]; bins: { year: string; pos: V3 }[]; diaryAt: V3 }
export const TELLS = ['hand', 'dog', 'pray', 'watch', 'cough'] as const;
const TELL_TEXT: Record<string, string> = { hand: 'the left hand', dog: 'the dog', pray: 'the prayers', watch: 'the watch', cough: 'the cough' };

export function start(g: Game): void {
  const v = g.vars as { off?: number; tells?: string[]; diary?: number; years?: string[]; pawl?: boolean; pins?: boolean; lamp?: boolean; dosed?: string; wine?: number; wineT?: number; key?: boolean; snowKey?: boolean; ham?: boolean; read?: boolean; accident?: number; how?: How; wrong?: string; ground?: boolean; calm?: boolean; car?: number; deadReal?: boolean; prep?: number; gate?: boolean; cp?: boolean; dropped?: boolean; landed?: boolean; fell?: boolean; poured?: number; rung?: number; /** the hearth's smoke is shut out of the kitchen chimney */ damper?: boolean; bellT?: number; saw?: string[]; ran?: Record<string, V3>; victims?: Record<string, How>; dogAt?: V3; at?: Record<string, [x: number, y: number, z: number, yaw: number, door?: string, side?: number]>; dogCalm?: number; bolt?: boolean };
  const L = g.level, ph3 = (x: V3) => new THREE.Vector3(...x), X = g.skill.expert;
  if (!g.restoring) { v.off = X ? rng.pick([40, 190, 260, 110]) : 40; v.tells = X ? rng.shuffle([...TELLS]).slice(0, 2) : [...TELLS]; v.diary = X ? rng.int(0, 2) : 0; v.years = X ? rng.shuffle(['1937', '1945', '1949', '1953', '1961', '1966', '1970', '1975']) : ['1949', '1953', '1937', '1966', '1970', '1945', '1961', '1975']; }
  const tells = v.tells!, live = (t: string) => tells.includes(t), ph = () => (g.time + v.off!) % T;
  /** True while the clock is between two moments of the round. */
  const between = (a: number, c: number) => { const p = ph(); return a <= c ? p >= a && p < c : p >= a || p < c; };

  // ---- objectives, notes
  g.objective('kill', 'Kill King Aurel. Let it look like an accident if you can.'); g.objective('who', 'Two men wear the king\'s mask. Find out which is Aurel.');
  // fire: one flickering value drives every hearth; the sky and the snow do not burn
  const dark = { value: new THREE.Color(0, 0, 0) }; g.after(0, () => L.scene.traverse((o) => { const u = ((o as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms; if (u && u.uFlash && (u.hor || u.hm)) u.uFlash = dark; }));
  let fl = 1, flG = 1; g.every(1 / 24, () => { if (rng_cos() < 0.25) flG = 0.72 + rng_cos() * 0.5; fl += (flG - fl) * 0.3; const k = fl * (0.94 + 0.06 * Math.sin(g.time * 9.1)); G.uFlash.value.setRGB(0.98 * k, 0.5 * k, 0.17 * k); }); G.uFlash.value.setRGB(0.98, 0.5, 0.17);
  // the warm air of the cellar smokes in the frost where it comes out of the drain: seen from the ice, it says that the house is open there
  g.every(0.45, () => { const p = g.player.pos; if (p.z < 1 || p.z > 48 || p.y > 5) return; g.fx.puff('smoke_puff', ph3([2.2 + (Math.random() - 0.5) * 0.5, Y0 + 0.75 + Math.random() * 0.2, 0.16]), new THREE.Vector3((Math.random() - 0.5) * 0.12, 0.42, 0.22), 0.34, 3.4, { op: 0.34, grow: 2.2, glow: 0.1, g: -0.03 }); });
  // inside a chimney or the crawl the eye gets used to the dark: bricks and ledges can just be made out
  const holes = L.b.vols.filter((q) => q.air && q.o.space === 'vent'), usual = g.pipe.grade.gamma; let used = 0;
  g.every(1 / 60, () => { const e = g.player.eye(1, new THREE.Vector3()), c = [e.x, e.y, e.z], inHole = holes.some((q) => c.every((x, i) => x > q.min[i] && x < q.max[i])); used += ((inHole && L.brightness(e) < 0.12 ? 1 : 0) - used) * (1 / 60) / (inHole ? 1.1 : 0.5); g.pipe.grade.gamma = usual * (1 - 0.55 * used); });
  // falling snow fills a track in two and a half minutes
  g.every(4, () => { while (g.prints.length && g.time - g.prints[0].t > 150) g.prints.shift(); });
  // things that hide a noise: talk and gramophone in the hall, the ranges, the bell
  let bell = -9; const inHall = (p: THREE.Vector3) => p.x > 9.9 && p.x < 28.1 && p.z > -10.1 && p.z < -1.1 && p.y > Y1 - 0.2; g.masking = (p) => { let m = 0; if (inHall(p) && !v.dropped) m = 0.42; else if (p.y < 7.6 && p.x > 12 && p.x < 27.3 && p.z > -10 && p.z < -1) m = 0.35; else if (p.y > Y3 - 0.3 || p.z > 0) m = 0.18; return g.time - bell < 2.4 ? Math.max(m, 0.85) : m; };
  const toll = (n: number) => { for (let i = 0; i < n; i++) g.after(i * 2.6, () => { bell = g.time; g.sound('bell_church', [4, 27, -25], 0.9, { ref: 14, occlude: false }); }); };
  let lastPh = ph(); g.every(0.25, () => { const p = ph(); if (lastPh < 165 && p >= 165) toll(1); if (lastPh < 15 && p >= 15) toll(4); lastPh = p; });

  // nobody sees through a bookshelf, nor from a lit room into a black flue behind iron
  for (const q of L.grates) q.box.sight = true;

  // ---- set pieces that move
  const mesh = (fn: (b: MeshBuilder) => void, at: V3, light?: V3) => { const b = new MeshBuilder(); fn(b); const o = toDynamic(b); o.position.set(...at); L.scene.add(o); o.updateMatrixWorld(true); L.lightObj(o, ph3(light ?? at)); return o; };
  const cs = mesh((b) => chain(b, 'hull_black', [0, 0.45, 0], [0, 5.2, 0], { link: 0.17, r: 0.026 }), CHAND, [CHAND[0], CHAND[1] - 0.8, CHAND[2]]); const cl = L.dyn['chand'];
  // the kitchen chimney still takes the smoke of the hearth. Climbing in it he coughs; the chain beside it shuts the smoke out, but then the kitchen fills, and the cook pulls it open again when she next comes to the fire
  const pull = mesh((b) => { for (let i = 0; i < 17; i++) b.box('rust_metal', [i & 1 ? 0.004 : 0.018, 0.034, i & 1 ? 0.018 : 0.004], [0, 0.4 - i * 0.028, 0], { tess: 9 }); b.box('rust_metal', [0.014, 0.09, 0.014], [0, -0.1, 0]); b.sphere('castle_wood', [0.026, 0.045, 0.026], [0, -0.16, 0], { seg: 8, rings: 6 }); }, DAMPER);
  let thick = v.damper ? 0 : 1, lung = 0; const inK = (p: THREE.Vector3) => Math.abs(p.x - KITCHEN[0]) < 0.5 && Math.abs(p.z - KITCHEN[1]) < 0.5 && p.y > Y0 - 0.1 && p.y < Y2 + 0.4, hearth = new THREE.Vector3(17.7, Y0 + 1.5, -9.3);
  const setDamper = (shut: boolean) => { v.damper = shut; g.sound('chain_link', DAMPER, 0.5); }; g.interact({ id: 'damper', word: () => (v.damper ? 'let the smoke up the chimney' : 'shut the smoke out of the chimney'), pos: DAMPER, r: 0.32, once: false, noise: 2.5, use: () => setDamper(!v.damper) });
  g.every(1 / 30, () => { const y = DAMPER[1] - (v.damper ? 0.17 : 0); pull.position.y += (y - pull.position.y) * 0.2; pull.updateMatrixWorld(true); });
  g.every(0.3, () => {
    thick = Math.max(0, Math.min(1, thick + (v.damper ? -0.3 / 6 : 0.3 / 4))); const p = g.player.pos, me = inK(p) && !g.player.dead; lung = Math.max(0, lung + (me ? thick * 0.3 : -0.3));
    if (me && thick > 0.1) for (let i = 0; i < 2; i++) g.fx.puff('smoke_puff', new THREE.Vector3(KITCHEN[0] + (Math.random() - 0.5) * 0.6, p.y + 0.2 + Math.random() * 0.7, KITCHEN[1] + (Math.random() - 0.5) * 0.6), new THREE.Vector3(0, 0.9, 0), 0.3, 1.6, { op: 0.3 * thick, grow: 1.6, glow: 0.05, g: -0.02 });
    if (lung > 3.2) { lung = 0.6; g.sound('cough', p, 0.8); g.noise(p, 7, 'odd'); }
    if (v.damper && thick < 0.3 && p.y < 7.6 && p.x > 11 && p.x < 28 && p.z > -10.2 && p.z < 0) g.fx.puff('smoke_puff', hearth.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 0, 0)), new THREE.Vector3((Math.random() - 0.5) * 0.2, 0.35, 0.3), 0.45, 4, { op: 0.22, grow: 2.4, glow: 0.1, g: -0.02 });
  });
  // the balustrade section over the rocks
  const panel = mesh((b) => { for (let i = 0; i < 8; i++) b.lathe('castle_stone', [[0.06, 0], [0.05, 0.1], [0.085, 0.3], [0.04, 0.6], [0.06, 0.72]], [-0.87 + i * 0.25, 0.12, 0], { seg: 6 }); b.box('castle_stone', [2.0, 0.12, 0.24], [0, 0.06, 0]); b.box('castle_stone', [2.02, 0.13, 0.28], [0, 0.9, 0], { bevel: 0.03 }); b.box('snow', [2, 0.06, 0.24], [0, 0.99, 0], { bevel: 0.02 }); for (const s of [-1, 1]) b.box('rust_metal', [0.05, 0.05, 0.34], [s * 0.98, 0.8, 0]); }, [4.2, Y2, 1.95], [4.2, Y2 + 1, 1.2]);
  const pb = dynBox([1, 0.485, 0.12], 'stone', { sight: false }); pb.m.makeTranslation(4.2, Y2 + 0.485, 1.95); pb.inv.copy(pb.m).invert(); L.physics.boxes.push(pb); const tilt = () => { panel.rotation.x = 0.035; panel.updateMatrixWorld(true); };
  const paper = (text: string[], at: V3, yaw: number, w: number, h: number, o: { flat?: boolean; px?: number; ink?: string; bg?: string } = {}) => { const c = document.createElement('canvas'); c.width = 128; c.height = Math.round(128 * h / w); const q = c.getContext('2d')!; q.fillStyle = o.bg ?? '#b8a777'; q.fillRect(0, 0, c.width, c.height); q.fillStyle = o.ink ?? '#2a2118'; q.textAlign = 'center'; const px = o.px ?? 40; q.font = `bold ${px}px Georgia, serif`; text.forEach((s, i) => q.fillText(s, 64, c.height / 2 + px * 0.35 + (i - (text.length - 1) / 2) * px * 1.1)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.magFilter = THREE.NearestFilter; const m = psMaterial({ tex: t as never, light: 'dynamic' }), e = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), gr = new THREE.Group(); gr.add(e); gr.userData.mats = [m]; gr.position.set(...at); gr.rotation.set(o.flat ? -Math.PI / 2 : 0, yaw * Math.PI / 180, 0, 'YXZ'); L.scene.add(gr); gr.updateMatrixWorld(true); L.lightObj(gr, new THREE.Vector3(at[0] + Math.sin(yaw * Math.PI / 180) * 0.4, at[1] + 0.1, at[2] + Math.cos(yaw * Math.PI / 180) * 0.4)); return gr; };

  // ---- the two men
  const kingLook = { outfit: 'king' as const, face: 1, seed: 71, weapon: 'none' as const };
  type W = [mark: string, leave: number, pose: Stop['pose'], extra?: Partial<Stop>];
  const pray = () => g.time > 0 && !!v.lamp;
  const A: W[] = [['seat', 90, 'eat'], ['desk', 135, 'sit_desk'], ['pray', 186, 'pray'], ['confess', 204, 'kneel'], ['watch', 240, 'warm_hands'], ['balcony', 262, 'smoke'], ['robe_mirror', 290, 'stand']];
  const B: W[] = [['decanter', 46, 'drink'], ['balcony2', 72, 'smoke'], ['bedside', 80, live('pray') ? 'stand' : 'pray'], ['robe_wait', 102, 'stand'], ['seat', 268, 'eat'], ['robe_wait2', 298, 'stand']];
  const route = (w: W[]): Stop[] => w.map(([m, t, pose], i) => { const s: Stop = { p: m, wait: 999, pose, until: () => !between(w[(i + w.length - 1) % w.length][1], t) || (m === 'confess' && !pray()) }; if (m === 'confess') Object.defineProperty(s, 'p', { get: () => (pray() ? 'confess' : 'pray') }); return s; });
  const from = (w: W[]) => { let best = 0, bd = 1e9; w.forEach(([, t], i) => { const d = (t - ph() + T) % T; if (d < bd) { bd = d; best = i; } }); return best; };
  const king = (id: string, name: string, w: W[], left: boolean) => { const n = g.npc({ id, name, look: { ...kingLook, left }, armed: false, civilian: true, route: route(w), start: from(w), speed: 1.38, sight: 0.8, tag: id }); return n; };
  const real = king('aurel', 'King Aurel', A, true), dbl = king('double', 'the double', B, !live('hand')); dbl.d.hp = real.d.hp = dbl.hp = real.hp = 3;
  // the shelf at his elbow opens: he looks up from his papers, does not believe it, rises, and then shouts. On Expert he is quicker
  { const e = real as unknown as { sight(): number }, see = e.sight.bind(real); e.sight = () => { const s = see(); if (s <= 0 || g.skill.expert || real.mode === 'flee' || !g.level.grates.some((q) => q.d.id === 'shelf' && q.open)) return s; const p = g.where('desk'); return Math.hypot(real.pos.x - p.x, real.pos.z - p.z) < 1.2 && Math.abs(real.pos.y - p.y) < 1.5 ? s * 0.85 : s; }; }
  const seated = (n: Npc) => n.alive && n.mode === 'routine' && n.state.pose === 'eat' && Math.hypot(n.pos.x - g.where('seat').x, n.pos.z - g.where('seat').z) < 0.6;
  const atStop = (n: Npc, m: string) => { const p = g.where(m); return n.alive && n.mode === 'routine' && n.state.speed < 0.3 && Math.hypot(n.pos.x - p.x, n.pos.z - p.z) < 0.55 && Math.abs(n.pos.y - p.y) < 1; };

  cullStoreys(g); surround(g);
  // chairs stand closer to the table than a walking man can get: the last step into the seat is ours
  g.every(1 / 60, () => { for (const n of g.npcs) { if (n.mode !== 'routine' || !n.alive || !n.d.route?.length) continue; const q = n.d.route[n.stop]; if (n !== real && n !== dbl && q.pose !== 'eat') continue; const p = g.where(q.p), dx = p.x - n.pos.x, dz = p.z - n.pos.z, d = Math.hypot(dx, dz); if (d > 0.35 && d < 1.3 && Math.abs(p.y - n.pos.y) < 0.5 && n.state.speed < 0.25) { n.pos.x += dx / d * 0.016; n.pos.z += dz / d * 0.016; n.pos.y += (p.y - n.pos.y) * 0.1; } } });

  // ---- the household
  const loop = (id: string, name: string, look: NpcDef['look'], r: Stop[], o: Partial<NpcDef> = {}) => g.npc({ id, name, look, route: r, ...o });
  const s = (p: string, wait: number, o: Partial<Stop> = {}): Stop => ({ p, wait, ...o });
  const at = (p: string, from: number, to: number, o: Partial<Stop> = {}): Stop => ({ p, wait: 999, until: () => !between(from, to), ...o });
  const steward = loop('steward', 'Marten, the steward', { outfit: 'waiter', face: 3, seed: 12, weapon: 'none' }, [
    at('stew_side', 254, 45), at('stew_rack', 45, 104, { on: () => { if (v.dosed === '1961' && (v.wine ?? 0) < 2) { v.wine = 2; } g.sound('glass_clink', steward.pos, 0.5); } }), at('stew_side', 104, 195, { on: () => { if (v.wine === 2) v.wine = 3; if (v.dosed && v.dosed !== '1961' && !v.wineT) v.wineT = g.time; } }), at('stew_rack', 195, 254, { on: () => { if (v.dosed === '1961' && (v.wine ?? 0) < 2) v.wine = 2; g.sound('glass_clink', steward.pos, 0.5); } }),
  ], { armed: false, civilian: true, start: v.off! < 45 || v.off! > 254 ? 0 : v.off! < 104 ? 1 : v.off! < 195 ? 2 : 3 }); (steward.d.route[0] as Stop).on = steward.d.route[2].on;
  loop('cook', 'Frau Zanner', { outfit: 'hostage_f', face: 4, seed: 33, weapon: 'none' }, [s('cook_range', 16, { pose: 'operate' }), s('cook_table', 14, { pose: 'operate' }), s('cook_hearth', 9, { pose: 'warm_hands', on: () => { if (v.damper) g.after(2.5, () => { if (v.damper) setDamper(false); }); } }), s('cook_table', 10, { pose: 'operate' })], { armed: false, civilian: true, sight: 0.75, hearing: 0.7 });
  const valet = loop('valet', 'Tobias, the valet', { outfit: 'suit_grey', face: 2, seed: 8, weapon: 'none' }, [at('valet_robe', 288, 108), at('valet_lib', 108, 150, { pose: 'operate' }), at('valet_room', 150, 236, { pose: 'read' }), at('bedside', 236, 262, { pose: 'operate' }), at('valet_robe', 262, 288)], { armed: false, civilian: true, sight: 0.8 }); { const p = v.off!; valet.stop = p < 108 || p > 288 ? 0 : p < 150 ? 1 : p < 236 ? 2 : p < 262 ? 3 : 4; put(g, valet); }
  const guests: [string, string, NpcDef['look'], number, 1 | -1][] = [['ilse', 'Baroness Ilse', { outfit: 'guest_f', seed: 5, weapon: 'none' }, 14.6, -1], ['korda', 'Mr Korda', { outfit: 'guest_m', seed: 6, weapon: 'none' }, 15.7, 1], ['anselm', 'Father Anselm', { outfit: 'priest', seed: 7, weapon: 'none' }, 16.8, -1], ['reuss', 'General Reuss', { outfit: 'officer', seed: 9, weapon: 'none' }, 17.9, 1]];
  for (const [id, name, look, x, sd] of guests) g.npc({ id, name, look, armed: false, civilian: true, sight: 0.55, hearing: 0.5, route: [{ p: [x, Y1, -5.6 + sd * 0.95], pose: 'eat', yaw: sd > 0 ? 0 : 180, wait: 9 }] });

  // ---- the guard
  const C = { outfit: 'castle' as const }, W2 = { outfit: 'winter' as const };
  loop('lenz', 'Lenz', { ...W2, torch: true, seed: 21 }, [s('p_boat', 9, { pose: 'warm_hands', yaw: 60 }), s('p_rocks', 5, { yaw: 0 }), s('p_mid', 6, { yaw: 180 }), s('p_far', 4, { yaw: 150 }), s('p_post', 8, { pose: 'smoke', yaw: 180 }), s('p_mid', 5, { yaw: 20 })], { torch: true, start: 2 });
  loop('brandl', 'Brandl', { ...C, seed: 22 }, [s('b_table', 24, { pose: 'eat', yaw: 90 }), s('b_door', 5, { yaw: 180 }), s('b_lobby', 6, { yaw: 0 }), s('b_pass', 9, { yaw: 90 })]);
  loop('vogt', 'Vogt', { ...C, seed: 23 }, [s('h_door', 22, { yaw: 90 }), s('h_screen', 9, { yaw: 60 }), s('h_door', 14, { yaw: 100 }), s('h_gal', 6, { yaw: 90 })]);
  loop('kessel', 'Kessel', { ...C, seed: 24 }, [s('h_west', 8, { yaw: 180 }), s('h_court', 10, { yaw: 0 }), s('h_gal', 7, { yaw: -90 })], {});
  const rausch = loop('rausch', 'Captain Rausch', { ...C, seed: 25 }, [s('r_lobby', 11, { yaw: 90 }), s('r_lib', 11, { yaw: 180, pose: 'lean' }), s('r_landing', 9, { yaw: -90 }), s('r_east', 6, { yaw: 180 }), s('r_landing', 5, { yaw: 90 }), s('r_lib', 6, { yaw: 0 })], { start: 2 });
  loop('haas', 'Haas', { ...W2, seed: 26 }, [s('c_gate', 13, { yaw: 180 }), s('c_car', 8, { yaw: -90, pose: 'smoke' }), s('c_well', 7, { yaw: 60 }), s('c_sled', 6, { yaw: 0 })]);
  loop('kreis', 'Kreis', { ...W2, seed: 27 }, [s('s_braz1', 20, { pose: 'warm_hands', yaw: -100 }), s('s_west', 9, { yaw: 20 }), s('s_mid', 6, { yaw: 0 })]);
  loop('ott', 'Ott', { ...W2, seed: 28 }, [s('s_cable', 11, { yaw: 180 }), s('s_braz2', 17, { pose: 'warm_hands', yaw: 60 }), s('s_cable2', 6, { yaw: 220 }), s('s_wheel', 6, { yaw: 180 })]);
  const dietz = loop('dietz', 'Dietz', { ...C, seed: 29 }, [s('y_chair', 26, { yaw: -140, pose: 'lean' }), s('y_iron', 10, { yaw: 180 }), s('y_stair', 9, { yaw: -90 })]);
  const moser = loop('moser', 'Moser', { ...C, seed: 30, torch: true }, [s('y_in', 14, { yaw: 180 }), s('y_tomb', 10, { yaw: 60 }), s('y_deep', 16, { yaw: 20, pose: 'warm_hands' })], { torch: true });
  const guard = (id: string) => g.get(id)!;

  // ---- wolfhound
  const dog = new Hound(g, live('dog') ? real : null, live('dog') ? real.pos.clone().add(new THREE.Vector3(0.6, 0, 0.8)) : new THREE.Vector3(15.4, Y1, -8.0), () => { if (v.ham) { v.ham = false; dog.calmUntil = v.dogCalm = g.time + 75; dog.eating = true; g.after(9, () => { dog.eating = false; }); g.tell('The dog took the ham and lost interest in me.'); return; } if (real.alive && real.mode === 'routine' && dog.master === real) { real.investigate(g.player.pos.clone(), 'odd', true); real.sus = Math.min(0.9, real.sus + 0.45); } });
  g.every(1 / 60, () => { dog.step(1 / 60); dog.draw(1 / 60); });

  // ---- what tells them apart
  const coughs = (n: Npc, gain: number) => { g.say(n, 'cough', gain); n.model.cough(); }; // heard and seen: nobody needs good ears for this one
  let cough = 6, wind = 0; g.every(0.5, () => {
    for (const n of [dbl, ...(live('cough') ? [] : [real])]) if (n.alive && !v.ground && (cough -= 0.5) <= 0) { cough = 9 + rng_cos() * 9; coughs(n, 0.75); }
    const w = atStop(real, 'watch') ? real : !live('watch') && atStop(dbl, 'bedside') ? dbl : null; wind = w ? wind + 1 : 0; if (w && wind % 14 < 8) g.sound('safe_dial', w.pos.clone().setY(w.pos.y + 1.1), 0.4, { rate: 1.5 });
    // he will not have anyone behind him
    if (real.alive && real.mode === 'routine' && !g.player.dead) { const p = g.player.pos, dx = p.x - real.pos.x, dz = p.z - real.pos.z, d = Math.hypot(dx, dz), kneel = real.state.pose === 'pray' || real.state.pose === 'kneel'; real.d.tough = !kneel; if (!kneel && d < 2.7 && Math.abs(p.y - real.pos.y) < 1 && -Math.sin(real.yaw) * dx - Math.cos(real.yaw) * dz < 0 && L.physics.clear('sight', real.head(), g.player.chest())) { real.sus += 0.3; if (real.sus > 0.55) real.panic(p.clone()); else real.investigate(p.clone(), 'hear', true); } }
  });

  // ---- death of either
  const victims = (v.victims ??= {});
  const accident = (n: Npc, how: How) => { victims[n.id] = how; n.d.tag = 'ignore'; v.accident = g.time; };
  const died = (n: Npc) => {
    const how = victims[n.id] ?? (v.ground && n === real && n.pos.y < 7 && n.pos.z < -15 ? 'crypt' : n.deathBy === 'choke' ? 'hands' : 'pistol');
    if (n === real) { v.deadReal = true; v.how = how; g.complete('kill'); g.complete('who'); g.objective('out', 'Get out: the cable car on the keep terrace, a snowmobile in the court, or the ice.');
      if (how !== 'pistol' && how !== 'crypt' && how !== 'hands') { v.calm = true; g.after(3, () => g.tell('Aurel is dead and nobody is looking for me. Walk, do not run.')); } else g.after(3, () => g.tell('Aurel is dead. When they find him they will look for the man who did it.')); }
    else if (n === dbl && !v.deadReal) { v.wrong = how; g.after(2.5, () => g.tell('Wrong man. Under the mask, somebody I have never seen.')); g.after(7, () => goGround('King Aurel heard that his double was dead and went below.')); }
  };
  g.on('kill', (x) => { const n = x as Npc; if (n === real || n === dbl) died(n); if (n.d.civilian && n !== real && n !== dbl) v.calm = false; });
  /** The captain and Kessel follow him down, but not at once: they are pulled out of the search upstairs, and he sits alone behind his door for half a minute. Whoever is down there hears them on the stairs first. */
  const escort = () => {
    const t0 = g.time, sent = new Set<string>(), men = [['rausch', 20, [3.2, Y0, -25.6], [5.4, Y0, -28.2], 180], ['kessel', 27, [6.0, Y0, -19.4], [5.0, Y0, -17.8], -170]] as [string, number, V3, V3, number][];
    const d = g.door('crypt'), it = g.every(0.36, () => {
      if (v.deadReal || g.done) { it.dead = true; return; } const t = g.time - t0, p = g.player.pos;
      // who runs out to help upstairs pulls the door shut behind him, unless the bolt has been worked back
      if (d.locked && d.target > 0.5 && real.pos.y < 5 && real.pos.z < -18 && !g.npcs.some((n) => n.alive && n.pos.distanceTo(d.center) < 2)) g.closeDoor(d, real);
      for (const [id, wait, a, b, yaw] of men) {
        const n = guard(id); if (!n.alive) continue;
        const down = n.pos.y < 5 && n.pos.z < -16.5, free = n.mode === 'routine' || n.mode === 'search' || n.mode === 'alert' && !n.seesPlayer && g.time - n.lastSeenT > 6 && t > wait + 8;
        // shouts upstairs catch them again and again: the order holds until they are below
        if (t > wait && !down && free && !(sent.has(id) && n.mode === 'routine')) { sent.add(id); n.d.route = [{ p: a, wait: 12, yaw: 180, run: true }, { p: b, wait: 9, yaw }]; n.stop = 0; n.resume(); n.wary = 1; }
        if (n.state.speed > 1 && n.pos.x < 5 && n.pos.z > -15 && n.pos.y < Y1 + 2 && p.y < 7 && p.z < -16.5) g.sound('step_stone', n.pos, 1, { ref: 5, occlude: false, rate: 0.85 });
      }
    });
  };
  /** The iron door of the crypt has a bolt on its inner side. */
  const bolted = (on: boolean) => { g.door('crypt').locked = on; };
  /** The house wakes: he runs for the crypt with two men at his back, and the iron door shuts. */
  const goGround = (why: string) => {
    if (v.ground || v.deadReal || !real.alive || g.over) return; v.ground = true; g.objective('kill', 'Aurel has gone to ground in the crypt, behind the iron door. Finish it there.'); if (why) g.tell(why); if (why) g.note('The crypt: the iron door at the foot of the King\'s stair. Old bones were carried in some other way.');
    real.d.route = [{ p: 'king_bolt', wait: 9999, pose: 'stand', yaw: -160, on: () => { g.closeDoor(g.door('crypt'), real); bolted(true); g.sound('door_locked', g.door('crypt').center, 0.9); } }]; real.d.speed = 3.1; real.stop = 0; real.resume(); escort();
    for (const n of g.npcs) if (n.hostile && n.alive) n.wary = 1; if (dbl.alive) { dbl.d.route = [{ p: 'bedside', wait: 9999, pose: 'cower' }]; dbl.stop = 0; dbl.resume(); }
    g.siren('alarm_bell', [18, 20, -12], 0.8, 30, { ref: 12, occlude: false });
  };
  const fled = new Set<string>();
  for (const n of [real, dbl]) { n.panic = function (p: THREE.Vector3) { if (n.dead) return; if (n.d.passive || v.ground || fled.has(n.id)) return; fled.add(n.id); void p; g.after(0.4, () => { if (n.dead || g.over) return; g.emit('panic', n); g.say(n, 'guard_alert', 0.9); g.noise(n.pos, 16, 'shout', n); if (n === real) goGround('Aurel saw me. He has run for the crypt.'); else { n.d.route = [{ p: 'bedside', wait: 9999, pose: 'cower' }]; n.stop = 0; n.resume(); g.after(6, () => goGround('The double raised the house. Aurel has gone below.')); } }); }; }
  g.on('alarm', () => { g.after(1.5, () => goGround('The house is awake. Aurel has gone below.')); });
  g.on('body', (x) => { const o = (x as { body: Npc }).body; if (o === dbl || o === real) v.calm = false; });
  // frightened people run to the guard room; if they get there about you, the house knows
  // who ran from the accident itself has only an accident to tell; who ran from a stranger fetches the guards
  const saw = (v.saw ??= []), ran = (v.ran ??= {}); g.on('panic', (x) => { const n = x as Npc; if (n !== real && n !== dbl) ran[n.id] = n.poi.toArray() as V3; if (n.sus >= 0.99 && !saw.includes(n.id)) saw.push(n.id); });
  g.on('fled', (x) => { const n = x as Npc; if (v.accident && v.calm && !saw.includes(n.id)) return; if (!g.alarmed) g.alarm(because(n, 'ran to the guards'), n.poi); });

  // ---- 1. the chandelier: draw the pawl on the winch, then a bullet in the chain
  const first = () => { v.prep = (v.prep ?? 0) + 1; if (!v.cp) { v.cp = true; g.after(1.2, () => g.saveCheckpoint()); } };
  g.interact({ id: 'pawl', word: 'take the pawl out of the winch', pos: [25.5, Y2 + 0.9, -8.15], r: 0.4, hold: 6, holdSound: 'chain_hoist', noise: 4, sound: 'metal_groan', when: () => !v.dropped, use: () => { v.pawl = true; g.note('Winch: the pawl is out. Only the old brake holds the chandelier now. One hard knock on that chain.'); first(); } });
  const chainPts: { on: boolean }[] = []; const drop = () => {
    if (v.dropped) return; v.dropped = true; for (const t of chainPts) t.on = false; g.sound('chain_snap', [CHAND[0], 17, CHAND[2]], 1, { ref: 6 }); let t = 0; const y0 = cl.position.y, floor = Y1 + 0.75; cs.visible = false;
    const tm = g.every(1 / 60, () => { t += 1 / 60; cl.position.y = Math.max(floor, y0 - 6.4 * t * t); cl.rotation.z = Math.min(0.16, t * 0.2); cl.updateMatrixWorld(true); if (cl.position.y > floor) return; tm.dead = true; v.landed = true; cl.rotation.x = 0.08;
      g.sound('chandelier_crash', [CHAND[0], Y1 + 1, CHAND[2]], 1, { ref: 9 }); L.setLight('chand', false, true); const c = ph3([CHAND[0], Y1, CHAND[2]]); for (let i = 0; i < 16; i++) g.fx.puff(i % 2 ? 'spark' : 'smoke_puff', c.clone().setY(Y1 + 0.9), new THREE.Vector3((rng_cos() - 0.5) * 5, rng_cos() * 3, (rng_cos() - 0.5) * 5), i % 2 ? 0.05 : 0.3, 0.8, i % 2 ? { add: true, glow: 1, op: 1, g: 9, grow: 0 } : { grow: 3 });
      v.accident = g.time; for (const n of g.npcs) if (n.alive && Math.hypot(n.pos.x - c.x, n.pos.z - c.z) < 1.45 && Math.abs(n.pos.y - Y1) < 1.2) { accident(n, 'chandelier'); n.die('fall', 0); } const p = g.player; if (!p.dead && Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < 1.5 && p.pos.y < Y1 + 1) { p.dead = true; g.fail('You were under the chandelier.'); }
      g.noise(c.setY(Y1 + 1), 24, 'break'); for (const n of g.npcs) if (n.alive && n.d.civilian && n !== real && n !== dbl && inHall(n.pos)) n.panic(c); for (const n of [real, dbl]) if (n.alive && inHall(n.pos) && n.mode === 'routine') { v.accident = g.time; goGround('The iron came down and missed him. Aurel has gone below.'); } });
  };
  for (let y = 13.7; y < 18; y += 0.22) { const t = { pos: ph3([CHAND[0], y, CHAND[2]]), r: 0.13, on: true, hit: (p: THREE.Vector3) => { g.sound('bullet_metal', p, 0.9); for (let i = 0; i < 5; i++) g.fx.puff('spark', p, new THREE.Vector3((rng_cos() - 0.5) * 3, rng_cos() * 2, (rng_cos() - 0.5) * 3), 0.04, 0.4, { add: true, glow: 1, op: 1, g: 9, grow: 0 }); if (v.pawl) drop(); else g.note('The chain took the bullet and held. The winch in the gallery would have to be weakened first.'); } }; g.targets.push(t); chainPts.push(t); }

  // ---- 2. the wine
  const bins = BINS.map(([x, n], i) => ({ year: v.years![i], pos: [x, Y0 + 1.2, n ? -8.35 : -1.85] as V3 }));
  bins.forEach((b, i) => { const n = BINS[i][1]; paper([b.year], [b.pos[0], Y0 + 1.93, n ? -8.5 : -1.7], n ? 0 : 180, 0.3, 0.12, { px: 46 }); g.interact({ id: 'bin' + b.year, word: `dose the ${b.year}`, pos: b.pos, r: 0.5, hold: 2.4, sound: 'glass_clink', noise: 1.4, when: () => !v.dosed, use: () => { v.dosed = b.year; g.note(`Dosed the open bottle in the '${b.year.slice(2)} bin. That was the only vial.`); first(); } }); });
  g.interact({ id: 'cellarbook', word: 'read the cellar book', pos: [8.5, Y0 + 0.88, -5.0], r: 0.35, sound: 'paper', use: () => g.note("Cellar book: '61 for H.M. alone, a bottle to the hall each half hour. The other gentleman gets white; red makes him cough.") });
  g.every(0.5, () => {
    if (v.wine === 3 && seated(real) && v.poured === undefined && steward.alive && steward.mode === 'routine') { v.poured = g.time; g.sound('glass_clink', real.pos.clone().setY(real.pos.y + 0.9), 0.8); }
    if (v.wine === 3 && v.poured !== undefined) { const t = g.time - v.poured; if (t > 9) { v.wine = 4; v.wineT = g.time; coughs(real, 1); } }
    if (v.wine === 4 && real.alive) { const t = g.time - v.wineT!; if (t > 5 && t < 5.6) coughs(real, 1); if (t > 10) { accident(real, 'wine'); g.say(real, 'guard_pain', 0.9); real.die('fall', 0); for (const n of g.npcs) if (n.alive && n.d.civilian && inHall(n.pos)) n.panic(real.pos); } }
    if (v.dosed && v.dosed !== '1961' && v.wineT && !v.wrong) { const t = g.time - v.wineT; if (t > 25) { v.wrong = 'wine'; const n = g.npcs.find((q) => q.id === 'reuss' && q.alive); if (n) { victims[n.id] = 'wine'; n.d.tag = 'ignore'; n.die('fall', 0); } g.note(`The '${v.dosed.slice(2)} went to the guests.`); g.alarm('A guest was poisoned at the table.', ph3([18, Y1, -5])); } }
  });

  // ---- 3. the balcony
  g.interact({ id: 'pins', word: 'draw the pins of the railing', pos: [4.2, Y2 + 0.75, 1.8], r: 0.6, hold: 7, holdSound: 'lock_pick', noise: 2.5, sound: 'metal_groan', use: () => { v.pins = true; tilt(); g.note('Balcony: both iron pins are out. The rail will not take a man who turns round in a hurry.'); first(); } });
  const fall = (n: Npc) => { if (n.dead || n.mode === 'held') return; n.mode = 'held'; accident(n, 'balcony'); g.say(n, 'guard_notice', 0.9); let t = 0, vy = 0; const ground = Math.max(land(4.2, 3.0), 2.3), z0 = n.pos.z; pb.on = false; const tm = g.every(1 / 60, () => {
    t += 1 / 60; n.prev.copy(n.pos); if (t < 0.45) { n.yaw += 0.09; return; } if (t > 0.45 && t < 0.48) g.sound('metal_groan', n.pos, 0.9); const u = Math.min(1, (t - 0.45) / 0.5); n.pos.z = z0 + u * 1.55; panel.rotation.x = 0.035 + u * 1.2; if (u >= 0.55) { vy += 11 / 60; n.pos.y -= vy / 60; panel.position.y = Math.min(panel.position.y, n.pos.y - 0.6); panel.position.z = 2.3 + u; } panel.updateMatrixWorld(true); n.state.speed = 3; n.state.alert = 1;
    if (n.pos.y <= ground) { tm.dead = true; v.fell = true; n.pos.y = ground; n.prev.copy(n.pos); panel.position.set(4.6, ground + 0.1, 3.9); panel.updateMatrixWorld(true); n.die('fall', 0); g.sound('land_hard', n.pos, 1, { ref: 4 }); g.noise(n.pos.clone().setY(ground + 0.5), 14, 'odd', n); } }); };
  for (const n of [real, dbl]) { const hear = n.hear.bind(n); n.hear = (p, d, r, kind, from) => { if (v.pins && pb.on && (atStop(n, 'balcony')) && kind !== 'shot') { g.after(0.25, () => fall(n)); return; } hear(p, d, r, kind, from); }; }

  // ---- 4. the confessional
  hang(g, { at: [6.972, Y1 + 2.6, -25.4], yaw: -90, w: 1.3, h: 0.2, px: 900, draw: (q, w, h) => { sheet(q, w, h, '#d8cda8', 5); write(q, w, h, [['When the lamp is lit, the priest is in.', 0.46]], { font: 'Georgia, serif', top: 0.27 }); } });
  mesh((b) => { b.box('brass', [0.02, 0.12, 0.08], [0, 0, 0], { bevel: 0.006 }); b.box('bone_china', [0.03, 0.04, 0.018], [-0.012, 0.01, 0]); }, [6.94, Y1 + 1.45, -25.95], [6.6, Y1 + 1.5, -25.95]);
  g.interact({ id: 'priest', word: 'light the priest\'s lamp', pos: [6.9, Y1 + 1.45, -25.95], r: 0.35, sound: 'light_switch', noise: 0.8, use: () => { v.lamp = true; L.setLight('priest', true); g.note('The lamp over the confessional is lit: the priest is in. It is a wooden grille and a thin curtain.'); first(); } });
  // the servants' bell wire runs through the passage behind the shelves: it rings as if from the king's bedchamber
  mesh((b) => { b.tube('hull_black', [[-1.6, 0.42, 0], [0, 0.4, 0], [12, 0.42, 0]], 0.006, { seg: 3 }); b.tube('brass#spec0.45', Array.from({ length: 9 }, (_, i) => [Math.cos(i / 4 * Math.PI) * 0.045, Math.sin(i / 4 * Math.PI) * 0.045, -0.02] as V3), 0.007, { seg: 4 }); b.box('hull_black', [0.006, 0.36, 0.006], [0, 0.22, -0.02]); }, [12.9, Y2 + 1.2, -10.27], [12.9, Y2 + 1.2, -10.6]);
  const answer = () => { if (rausch.alive && rausch.mode === 'routine') g.after(1.2, () => { if (v.rung! > (X ? 1 : 2)) { rausch.wary = 1; rausch.investigate(ph3([11.7, Y2, -12.6]), 'hear', true); } else rausch.investigate(ph3([4.6, Y2, -5.0]), 'hear', true); }); };
  g.interact({ id: 'bellwire', word: 'pull the bell wire', pos: [12.9, Y2 + 1.2, -10.35], r: 0.35, once: false, sound: 'key_jingle', use: () => {
    if (g.time - (v.bellT ?? -99) < 12) return; v.bellT = g.time; v.rung = (v.rung ?? 0) + 1; for (const k of [0.25, 0.75]) g.after(k, () => g.sound('bell_church', ph3([7.6, Y2 + 2.4, -11.0]), 0.5, { rate: 3.4, ref: 3 }));
    if (v.rung === 1) g.note('A bell wire in the passage. It rings on the landing as if the king had called from his bedchamber. The captain goes to see.');
    answer();
  } });
  const kneeling = () => (atStop(real, 'confess') && real.state.pose === 'kneel');
  g.interact({ id: 'grille', word: 'kill him through the grille', pos: [7.35, Y1 + 1.15, -24.85], r: 0.55, hold: 0.9, once: false, los: false, when: () => kneeling() && Math.hypot(g.player.pos.x - 7.4, g.player.pos.z + 25.4) < 0.75, use: () => { if (!kneeling()) return; accident(real, 'confession'); g.sound('takedown', real.head(), 0.8); g.noise(real.pos, 2, 'odd', real); real.die('choke', 0); real.hidden = true; } });

  // Normal: the shortest way through, one step at a time; whoever has begun another accident is told how that one goes on
  g.guide(() => {
    const p = g.player.pos, out = p.z > 0.2 || p.x < -2.4;
    if (v.deadReal) return out ? 'Back over the ice to where you started. Lenz walks the shore path: let him pass.' : 'Aurel is dead. Leave the way you came: down the chimney, through the cellar and the drain, and out over the ice.';
    if (v.ground) return 'Aurel is in the crypt. A crawlway leads there from the cellar: its grille is in the west wall, near the stair tower.';
    if (v.pawl) return 'Wait until Aurel sits under the chandelier in the great hall, then put a bullet into its chain. Make sure it is him: the dog goes only with the real one.';
    if (v.pins) return real.state.pose === 'smoke' && real.state.speed < 0.1 && real.mode === 'routine' ? 'The real king is smoking on the balcony. Out of the chimney, crouch, and make a noise behind him: {throw} throws a coin.'
      : 'Back into the chimney and onto the irons: the grille can be seen into from the bedchamber, and somebody always comes by. Hang there until the real king smokes on the balcony.';
    if (v.dosed) return 'The steward fetches the bottle himself. Keep out of sight, or be on your way out, until the king has drunk.';
    if (v.lamp) return g.player.pos.distanceTo(ph3([7.4, Y1, -25.4])) < 0.9 ? 'Stay in here. After the single stroke of the bell the king prays, and then he kneels on the other side of this grille. Then hold {use} on the grille.' : 'The lamp is lit. Now sit in the priest\'s part of the confessional, behind the curtain, and wait for the king.';
    if (out) return 'Over the ice to the rocks at the left end of the castle. Mist comes out of the wall there: that is the drain. Open its grate and crawl in.';
    if (p.x < 0 && p.z > -7 && p.z < -4 && p.y > Y1 + 3) return 'This grille opens into the king\'s bedchamber. The robing room is one floor down.';
    if (p.x < 0 && p.z > -7 && p.z < -4) return p.y < Y1 - 0.4 ? 'Inside the old chimney. Climb the irons in its wall: forward goes up, back goes down. The next grille opens into the robing room, one floor up.' : 'Through the grille into the robing room, when nobody is in there.';
    if (inK(p)) return 'Inside the kitchen chimney. Climb the irons in its wall: forward goes up, back goes down.';
    if (p.y < Y1 - 1 && p.x > 11.8 && p.x < 28 && p.z > -10 && v.damper) return 'The smoke is out of the chimney. In by the low iron door in the corner of the kitchen, and up the irons, before the cook comes back to her fire.';
    if (p.y < Y1 - 1 && p.x > 11.8 && p.x < 28 && p.z > -10) return 'The kitchen. The low iron door in the corner is the foot of a chimney, and the hearth smokes into it. The chain beside it shuts the smoke out, until the cook comes back to her fire.';
    if (p.y < Y1 - 1 && (p.x > 11.8 || p.z < -9.2)) return 'Below stairs. The wine cellar is at the west end, through the kitchen. An old chimney leads up from it.';
    if (p.y < Y1 - 1) return 'The wine cellar. A low grille in the west wall opens into a dead chimney, one without a fire. It leads up to the robing room, where the king dresses.';
    if (p.y < Y1 + 3 && p.z < -16.4 && p.x > 8.6) return 'The courtyard. The door in its south side leads into the long gallery. At the west end of that is the stair lobby, and from there the chapel.';
    if (p.y < Y1 + 3 && p.z < -16.4) return 'The chapel. The confessional stands by the right-hand wall, near the altar. Light the small lamp inside it: the king comes when he sees that the priest is in.';
    if (p.y < Y1 + 3 && p.x > 8.6) return p.z > -10.2 && p.x < 28.4 ? 'The great hall. The long gallery runs behind its north wall. At the west end of that is the stair lobby, and from there the chapel.' : 'To the chapel: west to the end of the long gallery, into the stair lobby, and there the door on the right.';
    if (p.y < Y1 + 3 && p.z < -9.2) return 'The stair lobby. The chapel is through the north door.';
    if (p.y < Y1 + 3) return 'To the chapel: through the north door of the robing room, across the stair lobby, and through the next door.';
    if (p.y > Y3 - 0.6) return 'The top of the keep. The cable car leaves from the terrace: a way home, when the king is dead.';
    if (v.read) return 'Now I know what gives him away. The chapel is one floor down, in the west: the stair at that end leads to its lobby.';
    if (p.x > 30.6 && p.z > -9.2) return 'Tobias\'s room. His diary lies on the desk, and it says what gives the real king away.';
    if (p.x > 10.8 && p.x < 26 && p.z > -11.2 && p.z < -10.1) return 'Behind the bookshelves. Through the slits one looks down into the great hall.';
    return 'The second floor. Tobias, the valet, has his room at the east end. His diary tells the king from his double.';
  });

  // ---- hands on things
  const visible = (o: THREE.Group) => ({ hide: () => { o.visible = false; } });
  const ham = mesh((b) => { b.sphere('leather_brown', [0.13, 0.1, 0.2], [0, 0.1, 0], { seg: 9, rings: 6 }); b.cyl('bone_china', 0.022, 0.022, 0.16, [0, 0.11, 0.25], { rot: [Math.PI / 2, 0, 0], seg: 6 }); }, [24.6, Y0 + 0.81, -5.9]); if (v.ham !== undefined) ham.visible = false;
  g.interact({ id: 'ham', word: 'take the ham bone', pos: [24.6, Y0 + 0.92, -5.9], r: 0.4, sound: 'pickup', use: () => { v.ham = true; visible(ham).hide(); g.tell('Took a ham bone from the kitchen table.'); } });
  // each hangs on a hook in a light board flat on the wall, with a paper tag: brass on dark wood or stone could not be seen
  const key = (id: string, at: V3, wall: number, tag: string, text: string, use: () => void) => { const board: V3 = [at[0], at[1], wall];
    holdStill(mesh((b) => { b.box('enamel_white', [0.2, 0.3, 0.016], [0, -0.03, 0.009]); b.box(tag, [0.2, 0.035, 0.004], [0, 0.1, 0.019]); b.tube('hull_black', [[0, 0.045, 0.016], [0, 0.04, 0.045], [0, 0.055, 0.05]], 0.004, { seg: 4 }); }, board, [at[0], at[1], wall + 0.3]));
    const o = holdStill(mesh((b) => { b.tube('brass', [[0, 0, 0], [0, -0.13, 0]], 0.007, { seg: 4 }); b.tube('brass', Array.from({ length: 9 }, (_, i) => [Math.cos(i / 4 * Math.PI) * 0.028, 0.03 + Math.sin(i / 4 * Math.PI) * 0.028, 0] as V3), 0.006, { seg: 4 }); b.box('brass', [0.035, 0.03, 0.006], [0.018, -0.115, 0]); b.box(tag, [0.045, 0.07, 0.003], [-0.045, -0.055, 0]); }, [at[0], at[1], wall + 0.036], [at[0], at[1], wall + 0.3]));
    g.interact({ id, word: 'take the key', pos: at, r: 0.35, sound: 'key_jingle', noise: 1.2, use: () => { o.visible = false; use(); g.note(text); } }); return o; };
  const k1 = key('key', [-8.6, 1.55, 12.0], 11.9, 'painted_metal_yellow', 'Key from the boathouse wall. POSTERN on the tag.', () => { v.key = true; g.door('postern').locked = false; }), k2 = key('snowkey', [31.6, Y1 + 1.5, -8.9], -9, 'painted_metal_red', 'Key to the red snowmobile in the court.', () => { v.snowKey = true; }); if (v.key) { k1.visible = false; } if (v.snowKey) k2.visible = false; if (v.key) g.door('postern').locked = false;
  bolted(true); { const d = g.door('crypt'), at = new THREE.Vector3(d.d.w - 0.1, 1.15, 0).applyMatrix4(d.group.matrixWorld), inside = () => g.player.pos.z < d.d.pos[2], say = () => { if (inside() || v.bolt || g.player.pos.distanceTo(at) > 2.4) return; v.bolt = true; g.note('The iron door is bolted on the inside. A blade through the crack moves the bolt, slowly, and whoever is behind it hears it give. Old bones were carried in some other way.'); };
    g.on('door', (x) => { if (x === d && d.locked) say(); });
    const bolt = g.interact({ id: 'cryptbolt', pos: at, r: 0.5, once: false, los: true, word: () => (inside() ? 'draw the bolt' : 'work the bolt back with the knife'), hold: 7, when: () => { bolt.hold = inside() ? 0.8 : 7; return d.locked && d.target < 0.5; }, tick: say, use: () => { bolted(false); g.sound('metal_groan', at, 0.8); g.noise(at, inside() ? 3 : 10, 'odd'); } }); bolt.holdSound = 'lock_pick'; }
  // stones that were broken out for the crawl lie under both its ends: a step up to it
  for (const z of [-8.0, -18.6]) { mesh((b) => { b.box('castle_stone', [0.46, 0.26, 0.74], [0, 0.13, 0], { bevel: 0.03 }); b.box('castle_stone', [0.36, 0.2, 0.52], [-0.04, 0.36, 0.04], { rot: [0, 0.14, 0], bevel: 0.03 }); b.box('castle_stone', [0.2, 0.14, 0.26], [0.34, 0.07, z < -10 ? 0.3 : -0.32], { rot: [0.05, 0.6, 0], bevel: 0.02 }); }, [0.27, Y0, z], [0.6, Y0 + 0.6, z]);
    const q = dynBox([0.2, 0.23, 0.3], 'stone', { sight: false }); q.m.makeTranslation(0.24, Y0 + 0.23, z); q.inv.copy(q.m).invert(); L.physics.boxes.push(q); }
  // the diary, in one of three places
  // lying on: his desk (top at 0.740), the guards' table below (0.820), the king's writing desk (0.771)
  const [spot, turn] = ([[[33.62, Y2 + 0.74, -8.42], 4], [[34.15, Y0 + 0.82, -4.5], 93], [[13.42, Y2 + 0.771, -13.52], -86]] as [V3, number][])[v.diary!]; { const o = openDiary(spot, turn); L.scene.add(o); L.lightObj(o, ph3([spot[0], spot[1] + 0.25, spot[2]])); }
  const said = () => { const t = tells.map((q) => TELL_TEXT[q]); return X ? `Tobias's diary: "All autumn he has drilled the other man, and the mask does the rest. Only two things give H.M. away to me: ${t[0]} and ${t[1]}. He does not know it."` : 'Tobias\'s diary: "Same mask, same sash, and I tie both. H.M. takes fork and pen in the left hand, prays at the half hour, winds his father\'s watch, and will not have a man behind him. The dog knows. The other one coughs, and empties the decanter."'; };
  g.interact({ id: 'diary', word: 'read the diary', pos: [spot[0], spot[1] + 0.03, spot[2]], r: 0.35, sound: 'paper', use: () => { v.read = true; g.note(said()); g.objective('who', 'Two men wear the king\'s mask. You have read what gives Aurel away.'); } });
  // mains board in the servants' passage. Brandl comes to put it right
  const fuse = g.fuseBox('fuse', [25.6, Y0 + 1.45, -13.02], 'mains', { hold: 2, onCut: (how) => { if (how === 'hand') g.after(35, () => { const n = guard('brandl'); if (n.alive && n.mode === 'routine') { n.investigate(ph3([25.6, Y0, -12.3]), 'odd', true); g.after(14, () => { if (n.alive && n.pos.distanceTo(ph3([25.6, Y0, -12.3])) < 3) fuse.restore(); }); } }); } });
  g.hides.push({ p: ph3([18.6, Y0, -15.6]), r: 1.6 }, { p: ph3([9.6, Y0, -8.3]), r: 1.1 }, { p: ph3([-10.6, 0.2, 13.0]), r: 1.4 });

  // ---- ways out
  const EXIT: Record<string, string> = { ice: 'You went back over the ice. The snow had your tracks before morning.', car: 'You rode the last car down the mountain and left it swinging at the bottom.', sled: 'You took the red snowmobile out through the gate. Nobody stops a man in a hurry on a night like that.' };
  const HOW: Record<How, string> = { chandelier: 'Four hundredweight of iron fell on King Aurel between the fish and the meat. The inquest blamed the chain.', wine: "King Aurel's heart stopped over a glass of the '61. His doctor had warned him about red wine.", balcony: 'The balustrade was four hundred years old, said the court bulletin, and His Majesty had insisted on smoking outside.', confession: 'They found King Aurel on his knees. It was morning before anybody dared to interrupt him.', crypt: 'King Aurel died behind his iron door, with food for a month and the lamps full.', pistol: 'King Aurel was buried with a nine-millimetre bullet in him. Everybody knows. Nobody can prove which country.', hands: 'Somebody got behind King Aurel after all. The papers said a seizure. The doctor said nothing.' };
  const leave = (k: string) => { if (!v.deadReal) return; g.complete('out'); fromTheIce(g, !!v.calm && !g.alarmed, [HOW[v.how ?? 'pistol'], EXIT[k], v.wrong && v.wrong !== 'wine' ? 'Under the other mask was Pavel Lind, an actor with two children.' : v.wrong ? 'They had to unmask the dead guest to learn his name. It was General Reuss, and he had only come for the wine.' : '', v.calm ? 'There was no war that spring.' : 'The Regiment was never here.'].filter(Boolean).join(' ')); };
  g.zone([-16, -0.5, 38], [52, 3, 58], () => leave('ice'), { once: false, when: () => !!v.deadReal });
  const hoist = () => { g.loop('chain_hoist', [34.65, Y3 + 2.9, -3.7], 0.7); };
  g.interact({ id: 'carlever', word: 'start the cable car', pos: [33.35, Y3 + 1.1, -4.0], r: 0.5, hold: 2.5, sound: 'power_up', noise: 9, when: () => !!v.deadReal, use: () => { v.car = g.time; hoist(); g.noise(ph3([34.65, Y3 + 2, -3.7]), 15, 'odd'); g.tell('The wheel is turning. The car goes in a few seconds: get in.'); } });
  g.interact({ id: 'board', word: 'get in', pos: [34.65, Y3 + 1.15, 0.15], r: 0.6, hold: 0.5, when: () => !!v.car && g.time > v.car + 4, use: () => leave('car') });
  g.interact({ id: 'sled', word: 'start the snowmobile', pos: [19.6, Y1 + 0.85, -29.6], r: 0.7, hold: 3, holdSound: 'key_jingle', sound: 'power_up', noise: 26, when: () => !!v.deadReal && !!v.snowKey, use: () => leave('sled') });

  // spent bullets: subsonic rounds do nothing past thirty metres
  for (const n of [real, dbl]) { const hit = n.hit.bind(n); n.hit = (part, dir, ...how) => { if (n.pos.distanceTo(g.player.pos) > 30) { g.sound('bullet_whizz', n.pos, 0.8); n.panic(g.player.pos); return false; } return hit(part, dir, ...how) /* what hit him counts: a pellet is no pistol bullet */; }; }

  // ---- how the place sounds
  g.loop('amb_wind_mountain', [18, 24, -12], 0.5, { r: 70, ref: 18 }); g.loop('amb_wind_snow', [14, 2, 30], 0.6, { r: 60, ref: 16 }); g.loop('amb_banquet', [17, Y1 + 1.3, -5.6], 0.55, { r: 30, ref: 4 }); g.loop('amb_fire', [16.75, Y1 + 0.6, -9.2], 0.8, { r: 18 }); g.loop('amb_fire', [17.7, Y0 + 0.6, -9.2], 0.7, { r: 14 }); g.loop('amb_fire', [25.8, Y3 + 0.9, -13.8], 0.5, { r: 14 }); g.loop('amb_castle', [16, Y1 + 2, -13], 0.4, { r: 40, ref: 10 }); g.loop('amb_generator', [6.9, Y0 + 0.7, -18], 0.35, { r: 14 });
  // Coming back from the checkpoint: the mission clock goes on from the saved moment, so ph() and everybody's place in his round still agree.
  // Only what lives outside vars has to be put right.
  if (v.pins) tilt(); if (g.restoring && v.dropped && !v.landed) v.dropped = false; // saved while the iron was in the air: it still hangs, with the pawl out
  if (g.restoring) g.after(0, () => {
    for (const k of Object.keys(victims)) { const n = g.get(k); if (n?.dead) n.d.tag = 'ignore'; else delete victims[k]; }
    // everybody stands where he stood, not at the next post of his round: a man must not appear beside the player
    for (const [k, q] of Object.entries(v.at ?? {})) { const n = g.get(k); if (n?.alive) { n.pos.set(q[0], q[1], q[2]); n.prev.copy(n.pos); n.yaw = n.prevYaw = q[3]; const w = n.wary; n.resume(); n.wary = w; if (q[4]) { n['shut'] = g.door(q[4]); n['shutSide'] = q[5]!; /* the door he was about to close behind him */ } } }
    if (v.dogAt) dog.pos.set(...v.dogAt); if (v.dogCalm !== undefined) dog.calmUntil = v.dogCalm;
    for (const [k, q] of Object.entries(ran)) { const n = g.get(k); if (n?.alive) { n.sus = saw.includes(k) ? 1 : 0; n.panic(ph3(q)); } }
    if (v.fell) { pb.on = false; panel.rotation.x = 1.235; panel.position.set(4.6, Math.max(land(4.2, 3.0), 2.3) + 0.1, 3.9); panel.updateMatrixWorld(true); }
    if (v.car !== undefined && !g.over) hoist(); if (v.bellT !== undefined && g.time - v.bellT < 20) answer();
    if (v.lamp) L.setLight('priest', true); if (v.dropped) { for (const t of chainPts) t.on = false; cs.visible = false; cl.position.y = Y1 + 0.75; cl.updateMatrixWorld(true); L.setLight('chand', false, true); } if (v.ground && !v.deadReal) { v.ground = false; goGround(''); } });
  g.every(0.25, () => { v.dogAt = dog.pos.toArray() as V3; const at: NonNullable<typeof v.at> = {}; for (const n of g.npcs) if (n.alive && n.mode === 'routine') { const d = n['shut']; at[n.id] = d ? [n.pos.x, n.pos.y, n.pos.z, n.yaw, d.d.id, n['shutSide']] : [n.pos.x, n.pos.y, n.pos.z, n.yaw]; } v.at = at; });
  void setProbe; void dietz; void moser; void rausch;
  (g as unknown as { m5: M5 }).m5 = { ph, real, dbl, dog, tells, bins, diaryAt: spot };
}
/** Stand somebody at his current stop, for the opening. */
function put(g: Game, n: Npc) { const s = n.d.route[n.stop], p = g.where(s.p); n.pos.copy(p); n.prev.copy(p); if (typeof s.p === 'string') n.yaw = n.prevYaw = g.level.b.marks[s.p].yaw; n.resume(); n.wary = 0; }
/** Cosmetic chance only. */
const rng_cos = () => Math.random();
