/**
 * The light of the freighter. Red rules the bay: caged lamps along the ceiling with dark between them. White is only where somebody works, and means danger.
 * Green over the lock. The crawls get what falls through the grilles. When the ramp opens the moon comes in from aft, and the red gives way to it.
 */
import * as THREE from 'three';
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import type { Game } from '../../game';
import { CIRCUIT } from '../../core/hd/power';
import type { Air } from './air';
import { psMaterial, type PsMaterial } from '../../core/psmaterial';
import { RD, LOOP, ROUND, CREW, DECK, GRILLES, HOLD, KEEL, LOCK, LOUVRES, PLANT, SEATS, SPINE, TAIL, WELL } from './plan';

type C3 = [number, number, number];
const RED: C3 = [1, 0.13, 0.07], WHITE: C3 = [0.9, 0.96, 1], WARM: C3 = [1, 0.78, 0.5], GREEN: C3 = [0.2, 1, 0.42], MOON: C3 = [0.5, 0.68, 1];
/** Red lamps in the bay: x, height of the ceiling there. Between them four metres, and none over a grille of the crawl on top. */
export const REDS: [number, number][] = [[13.7, HOLD.y], [18.8, 3.1], [22.9, HOLD.y], [26.5, HOLD.y], [30.3, HOLD.y]];
/** Round windows, x; one row on each side, at the height of a man's eyes. */
export const PORTS: { x: number[]; y: number; r: number; /** before the wall: the pads are six centimetres thick */ out: number } = { x: [14.75, 23.75, 28.75], y: 1.95, r: 0.15, out: 0.07 };

export function lights(b: LevelBuilder) {
  const d = b.detail, Y = DECK.y;
  for (const [i, [x, y]] of REDS.entries()) b.lamp('cage', x, y, i % 2 ? 0.5 : -0.5, { id: 'red' + i, group: 'hold', color: RED, power: i === 1 ? 1.5 : 2.4, po: { ceiling: true, glow: 'glow_red' } });
  // white: the sick man's place, the engineer, the card table, the navigator's map
  b.light({ id: 'w_yelin', group: 'work', type: 'spot', pos: [SEATS.f[0], 2.5, -1.8], dir: [0, -1, 0.22], angle: 34, color: WHITE, power: 5, radius: 0.05, breakable: false, fixture: { prop: 'bulb_cage', pos: [SEATS.f[0], 2.62, -1.86], yaw: 0, o: { ceiling: true } } });
  b.light({ id: 'w_engineer', group: 'work', type: 'spot', pos: [5.65, DECK.top - 0.06, 1.3], dir: [0, -1, 0.35], angle: 36, color: WHITE, power: 2.2, radius: 0.05, breakable: false });
  b.light({ id: 'w_table', group: 'work', type: 'spot', pos: [10.42, DECK.top - 0.06, -0.55], dir: [0, -1, 0], angle: 44, color: WARM, power: 4.2, radius: 0.06, breakable: false });
  b.light({ id: 'w_map', group: 'work', type: 'spot', pos: [6.5, Y + 1.12, -1.85], dir: [-0.2, -1, 0.15], angle: 58, color: WARM, power: 0.8, radius: 0.04, breakable: false });
  // the galley where Jansa warms his hands; the flight deck has only its dials
  b.light({ id: 'galley', group: 'deck', pos: [11.0, DECK.top - 0.12, 1.2], color: WARM, power: 1.1, radius: 0.08, breakable: false }); b.light({ id: 'dials', group: 'deck', pos: [3.9, Y + 1.15, 0], color: [1, 0.42, 0.2], power: 0.35, radius: 0.2, breakable: false }); b.light({ id: 'bunks', group: 'deck', pos: [(CREW.x0 + CREW.x1) / 2, DECK.top - 0.1, 0.3], color: RED, power: 0.5, radius: 0.08, breakable: false });
  // green over the lock, outside and within
  b.lamp('exit', LOCK.door + 0.08, 2.16, -1.55, { id: 'lock', group: 'lock', yaw: 90, color: GREEN, power: 0.9, prop: 'emergency_light', po: { glow: 'painted_metal_green#glow1.4' }, breakable: false }); b.light({ id: 'lock_in', group: 'lock', pos: [9.6, DECK.top - 0.4, -1.55], color: GREEN, power: 0.5, radius: 0.08, breakable: false });
  // the plant under the flight deck, the escort's cabin
  b.lamp('bulb', PLANT.x0 + 1.6, DECK.under, 0.9, { id: 'plant_l', group: 'plant', power: 0.9, color: WARM, breakable: false, prop: 'bulb_cage', po: { ceiling: true } }); b.light({ id: 'cabin_l', group: 'cabin', pos: [18.7, 2.0, 0], color: WARM, power: 1.6, radius: 0.06, breakable: false }); /* its curtained window lights a strip of the left walk */ b.light({ id: 'curtain', group: 'cabin', type: 'spot', pos: [18.8, 1.52, -1.1], dir: [0, -0.35, -1], angle: 58, color: WARM, power: 0.7, radius: 0.15, breakable: false });
  // the tail: two red lamps, and the night when the ramp is down
  for (const [i, x] of [34.3, 38.2].entries()) b.lamp('cage', x, HOLD.y, i ? 0.8 : -0.8, { id: 'tail' + i, group: 'tail', color: RED, power: 1.3, po: { ceiling: true, glow: 'glow_red' }, breakable: false });
  b.light({ id: 'night', group: 'night', type: 'area', pos: [TAIL.x1 - 0.05, 1.9, 0], dir: [-1, -0.12, 0], size: [3.9, 3.2], color: MOON, power: 9, on: false, breakable: false });
  // white over the whole bay once they look for him
  for (const [i, [x, y]] of ([[15.2, HOLD.y], [19.8, 3.1], [24.9, HOLD.y], [29.2, HOLD.y]] as [number, number][]).entries()) b.lamp('batten', x, y, i % 2 ? -0.9 : 0.9, { id: 'al' + i, group: 'alarm', yaw: 90, power: 7, color: WHITE, on: false, breakable: false });
  // the wells: moonlight along the edge of the door
  for (const s of [-1, 1]) b.light({ id: 'gap' + (s < 0 ? 'l' : 'r'), group: 'gap', type: 'area', pos: [(WELL.x0 + WELL.x1) / 2, WELL.y0 + 0.02, s * (WELL.z1 - 0.03)], dir: [0, 1, -s * 0.5], size: [WELL.x1 - WELL.x0 - 0.4, 0.03], color: MOON, power: 0.5, breakable: false });
  // round windows: a ring on the wall and the night in it, a little of which lies on the sill
  for (const x of PORTS.x) for (const s of [-1, 1]) { const z = s * (HOLD.z - PORTS.out), rot: V3 = [Math.PI / 2, 0, 0]; d.cyl('painted_metal_grey_c', PORTS.r + 0.045, PORTS.r + 0.045, 0.05, [x, PORTS.y, z], { seg: 18, rot }); d.cyl('hull_black', PORTS.r, PORTS.r, 0.054, [x, PORTS.y, z], { seg: 18, rot }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; d.cyl('m7_alu', 0.008, 0.008, 0.06, [x + Math.cos(a) * (PORTS.r + 0.024), PORTS.y + Math.sin(a) * (PORTS.r + 0.024), z], { seg: 5, rot }); } }
}

/** Bars of light, as a grille leaves them: seven, soft at their edges and weaker to the rim. Null where there is no canvas (the simulation). */
function bars(): THREE.Texture | null {
  if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); if (!c?.getContext) return null; c.width = c.height = 128; const q = c.getContext('2d'); if (!q?.createImageData) return null; const im = q.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const u = x / 127, v = y / 127, k = (u * 7) % 1, bar = Math.max(0, Math.min(1, (0.3 - Math.abs(k - 0.5)) * 9)), rim = Math.min(1, 4.5 * Math.min(u, 1 - u)) * Math.min(1, 4.5 * Math.min(v, 1 - v)), i = (y * 128 + x) * 4, l = 255 * bar * rim * (0.65 + 0.35 * Math.sin(v * Math.PI)); im.data[i] = im.data[i + 1] = im.data[i + 2] = l; im.data[i + 3] = 255; }
  q.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; return t;
}

interface LayerW { name: string; w: number; mono?: boolean }
/** What one sees through a round window at night, in greys, the colour comes from the moon: a dark sky with a few stars, the paler sea of cloud under it, and frost that creeps in from the rim. */
function nightPane(q: CanvasRenderingContext2D) {
  const N = 128, sky = q.createLinearGradient(0, 0, 0, N); for (const [t, v] of [[0, 16], [0.45, 34], [0.6, 74], [0.68, 150], [0.8, 112], [1, 66]] as [number, number][]) sky.addColorStop(t, `rgb(${v},${v},${v})`); q.fillStyle = sky; q.fillRect(0, 0, N, N);
  let n = 7; const dice = () => (n = (n * 16807) % 2147483647) / 2147483647, soft = (x: number, y: number, rx: number, ry: number, v: number, a: number) => { q.save(); q.translate(x, y); q.scale(1, ry / rx); const g = q.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(${v},${v},${v},${a})`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); q.fillStyle = g; q.beginPath(); q.arc(0, 0, rx, 0, Math.PI * 2); q.fill(); q.restore(); };
  for (let i = 0; i < 26; i++) { const y = 82 + dice() * 46; soft(dice() * N, y, 10 + dice() * 20, 2 + dice() * 5, i % 3 ? 205 : 40, 0.3); } for (let i = 0; i < 22; i++) { const v = 120 + dice() * 110; q.fillStyle = `rgba(${v | 0},${v | 0},${v | 0},0.9)`; q.fillRect((dice() * N) | 0, (dice() * 66) | 0, 1, 1); }
  /* the rim lies in the shadow of the frame, and before it stands the frost */ const rim = q.createRadialGradient(64, 64, 40, 64, 64, 64); rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, 'rgba(0,0,0,0.75)'); q.fillStyle = rim; q.fillRect(0, 0, N, N); for (let i = 0; i < 90; i++) { const a = dice() * Math.PI * 2, d = 63 - dice() ** 2 * (Math.sin(a) > 0 ? 26 : 13); soft(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 2 + dice() * 5, 2 + dice() * 4, 190, 0.2); }
}
const FIT: Record<string, Record<string, number>> = {};
/** What changes while he is aboard: the moon goes over the wall as she circles, the ramp lets the night in, the alarm turns everything white. */
/** So much stronger the night shines into the tail while the white ice is below. */ const ICE = 1.1;
export class Lights {
  private spots = [0, 1].map(() => ({ pos: new THREE.Vector3(), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(0, 0, 0), angle: 0.1, range: 9 })); private was = { night: -1, hold: -1, alarm: false };
  private panes: { mat: PsMaterial; s: number }[] = [];
  private stripes: { mat: PsMaterial; lit: () => number; o: THREE.Mesh }[] = [];
  /** The realistic picture knows a lamp only as on or off; how strong it is it takes from this row, which belongs to this mission alone. */ private real: Record<string, number>;
  private fit: Record<string, number>;
  constructor(private g: Game, private air: Air) { this.fair(); /* what was fitted for this mission stays under what changes on the way: a second evening must not multiply it again */ this.fit = FIT[g.level.name] ??= { ...CIRCUIT[g.level.name] }; this.real = CIRCUIT[g.level.name] = { ...this.fit }; if (!g.silent) this.fall(); if (g.silent) { g.every(0.25, () => this.layers()); return; } g.every(1 / 30, () => { this.layers(); this.moon(); for (const s of this.stripes) { const v = this.g.alarmed ? Math.max(0.5, s.lit()) : s.lit(); s.o.visible = v > 0.01; s.mat.uniforms.uOpacity.value = v; } }); }
  /** What falls through the grilles into the crawls: the baked light has a sample every 25 cm and cannot draw a bar. Each patch goes with the lamp nearest to its grille, shot out or not. */
  private fall() {
    const g = this.g, c = this.air.c, t = bars(); if (!t) return; const near = (x: number) => g.level.lamps.filter((l) => l.d.group === 'hold').sort((a, b) => Math.abs(a.d.pos[0] - x) - Math.abs(b.d.pos[0] - x))[0];
    const put = (x: number, y: number, z: number, w: number, up: boolean, col: C3, lit: () => number) => { const mat = psMaterial({ tex: t, add: true, light: 'dynamic', glow: 1, depthWrite: false, color: new THREE.Color(...col), opacity: 0 }), o = new THREE.Mesh(new THREE.PlaneGeometry(w, w), mat); o.rotation.x = up ? Math.PI / 2 : -Math.PI / 2; o.position.set(x, y, z); o.renderOrder = 3; g.level.scene.add(o); o.updateMatrixWorld(true); this.stripes.push({ mat, lit, o }); };
    for (const [id, x, z] of GRILLES) { const l = near(x), plant = id === 'g_plant', tail = id === 'g_tail'; put(x, KEEL.y + 0.012, z, 0.94, false, plant ? WARM : RED, plant ? () => 0.4 : tail ? () => 0.42 * (1 - 0.75 * c.ramp) : () => (l?.on ? 0.55 * this.was.hold : 0)); if (tail || id === 'g_aft') put(x, KEEL.y + 0.014, z, 0.94, false, MOON, () => (tail || c.rdT > 0.5 ? 0.6 * c.ramp : 0)); }
    /* the panes of the round windows: the sky, and bright where the moon stands */ { const k = document.createElement('canvas'); k.width = k.height = 128; const q = k.getContext('2d'); if (q) { nightPane(q); const w = new THREE.CanvasTexture(k); w.colorSpace = THREE.NoColorSpace; for (const s of [-1, 1]) { const mat = psMaterial({ tex: w, add: true, light: 'dynamic', glow: 1, depthWrite: false, color: new THREE.Color(...MOON).multiplyScalar(0.8), opacity: 0.12 }); this.panes.push({ mat, s }); for (const x of PORTS.x) { const o = new THREE.Mesh(new THREE.CircleGeometry(PORTS.r - 0.01, 24), mat); o.position.set(x, PORTS.y, s * (HOLD.z - PORTS.out - 0.03)); o.rotation.y = s > 0 ? Math.PI : 0; o.renderOrder = 3; g.level.scene.add(o); o.updateMatrixWorld(true); } } } }
    for (const [, x] of LOUVRES) { const l = near(x); put(x, SPINE.top - 0.012, 0, 0.78, true, RED, () => (l?.on ? 0.3 * this.was.hold : 0)); }
  }
  private weight(group: string, w: number) { const L = this.g.level as unknown as { layers: LayerW[]; addLayer(l: LayerW, w: number): void; dirty: boolean }, names = new Set(this.g.level.b.lights.filter((l) => l.group === group).map((l) => (l.breakable ? l.id : group))); for (const y of L.layers) if (names.has(y.name) && y.w > 0 !== w > 0 || (names.has(y.name) && Math.abs(y.w - w) > 0.01)) { L.addLayer(y, w); L.dirty = true; } for (const n of names) this.real[n] = w; }
  private ice = 0;
  /** what the ice adds in the tail is for the eye alone: nobody sees him sooner by it */ private fair() { const L = this.g.level, all = L.brightness.bind(L); L.brightness = (p) => { const b = all(p); return this.ice > 0 && p.x > RD.x && p.y > -0.3 ? b * Math.pow(1 / (1 + ICE * this.ice), 1 / 2.2) : b; }; }
  /** In ten steps, for each of them costs the picture a rebuild of its light. */
  private layers() {
    const g = this.g, c = this.air.c; if (g.alarmed !== this.was.alarm) { this.was.alarm = g.alarmed; g.level.setLight('alarm', g.alarmed); }
    const open = Math.round(c.ramp * 10) / 10, into = c.rdT > 0.5 ? 1 : 0, /* white ice below throws the moon up into the tail: beside the crate he looks down too flat to see the lake, but he sees that it grows light */ t = c.fly % ROUND - (ROUND - LOOP.lake), ice = open < 1 || t < 0 ? 0 : Math.round(Math.min(1, t / 5, (LOOP.lake - t) / 5) * 4) / 4; if (ice !== this.ice && open > 0) { this.ice = ice; this.weight('night', open * (1 + ICE * ice)); } if (open !== this.was.night) { /* the realistic picture asks whether a lamp is on before it asks how strong */ if (open > 0 !== this.was.night > 0) g.level.setLight('night', open > 0); this.was.night = open; this.weight('night', open); this.weight('tail', 1 - 0.75 * open); } const hold = 1 - 0.55 * open * into; if (hold !== this.was.hold) { this.was.hold = hold; for (const l of g.level.lamps) if (l.d.group === 'hold' && l.on) this.one(l.d.id, hold); }
  }
  private one(id: string, w: number) { const L = this.g.level as unknown as { layers: LayerW[]; addLayer(l: LayerW, w: number): void; dirty: boolean }; for (const y of L.layers) if (y.name === id) { L.addLayer(y, w); L.dirty = true; } this.real[id] = w * (this.fit[id] ?? 1); }
  /** Two windows nearest to him, on the side where the moon stands: one round patch each, that wanders along the opposite wall and down to the floor in the course of a round. */
  private moon() {
    const g = this.g, c = this.air.c, S = g.extraSpots, a = (c.fly / 145) * Math.PI * 2, side = Math.sin(a) >= 0 ? 1 : -1, up = Math.min(1, Math.abs(Math.sin(a)) * 2.5); for (const q of this.panes) q.mat.uniforms.uOpacity.value = q.s === side ? 0.12 + 0.6 * up : 0.12; const p = g.player.pos, near = [...PORTS.x].sort((x, y) => Math.abs(x - p.x) - Math.abs(y - p.x)); /* the lamp of whoever crawls over the bay stays, as the torches do; anybody else's lights mean that the opening still plays */ const guest = S.filter((q) => (q as { guest?: boolean }).guest); if (S.some((q) => !guest.includes(q) && !(this.spots as unknown[]).includes(q))) return; if (g.done || p.y < -2) { S.length = 0; S.push(...guest); return; }
    /* there are three places for such lights, and the torches of the crew come first: a beam that finds him has to be seen */ const free = 3 - g.npcs.filter((n) => n.state.torchOn && !n.dead && n.pos.distanceTo(p) < 38).length - guest.length;
    S.length = 0; S.push(...guest); for (const [i, s] of this.spots.entries()) { if (i >= free) break; s.pos.set(near[i], PORTS.y, side * (HOLD.z - PORTS.out - 0.06)); s.dir.set(Math.cos(a) * 0.4, -0.12 - 0.14 * Math.abs(Math.sin(a)), -side).normalize(); s.color.setRGB(MOON[0], MOON[1], MOON[2]).multiplyScalar(1.7 * up); s.angle = 0.17; S.push(s); }
  }
}
