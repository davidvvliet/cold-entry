/** The aircraft as rooms: bay, upper deck, airlock, plant, the crawl below, the crawl above, wheel wells and the ramp well. All measures come from plan.ts. */
import type { LevelBuilder, VolMats } from '../../world/builder';
import type { Mat, V3 } from '../../core/mesh';
import { BOX, CLOTH, CREW, DECK, FLIGHT, GLASS, GRILLES, HOLD, KEEL, LEAN, LOADS, LOCK, LOUVRES, MD, PLANT, RAMP, RD, SPINE, TAIL, TANK, TUNNEL, WELL } from './plan';
import { shell } from './shell';
import { loads } from './loads';
import { dress } from './dress';
import { lights } from './light';

const SKIN = 'rig_inner_low', DECKING = 'm11_deckplate', GREY = 'painted_metal_grey_c';
const BAY: VolMats = { wall: SKIN, floor: DECKING, ceil: SKIN }, HEAD: VolMats = { wall: GREY, floor: DECKING, ceil: GREY }, TIN: VolMats = { wall: 'm11_skin', floor: 'm11_skin_b', ceil: 'm11_skin' }, BARE: VolMats = { wall: 'm11_skin', floor: 'm11_skin', ceil: 'm11_skin' }, STAIR: VolMats = { wall: 'm11_skin', floor: DECKING, ceil: 'm11_skin' }, /** upper deck floor */ RUBBER = 'm11_rubber', SKY: VolMats = { wall: 'sky', floor: 'sky', ceil: 'sky' };
/** A sloping plate along the aircraft between two points of a cross section, its face towards the middle. */
export function slope(b: LevelBuilder, mat: Mat, x0: number, x1: number, s: number, [z0, y0]: [number, number], [z1, y1]: [number, number]) { const p: V3[] = [[x0, y0, s * z0], [x1, y0, s * z0], [x1, y1, s * z1], [x0, y1, s * z1]]; if (s < 0) b.face(mat, p[0], p[1], p[2], p[3]); else b.face(mat, p[1], p[0], p[3], p[2]); }

export function build(b: LevelBuilder) {
  lights(b);
  b.mats(BAY); b.density = 4; b.exposure = 1.9; b.ambient = [0.02, 0.022, 0.026]; b.sky = [0, 0, 0];
  // the night: behind the ramp, and before the windows of the flight deck
  b.air(TAIL.x1 - 0.01, -8, -10, 54, 9, 10, SKY, { sky: true, space: 'outdoor', density: 1, name: 'night' }); b.solid(TAIL.x1 - 0.01, HOLD.y + 0.15, -1.9, 43.6, 4.6, 1.9, { wall: GREY, floor: GREY, ceil: GREY }, { density: 2 });
  /* round the nose, from knee height up */ b.air(-6, GLASS.y0 - 0.03, -7, FLIGHT.x0 + 0.01, GLASS.y1 + 0.05, 7, SKY, { sky: true, space: 'outdoor', density: 1, name: 'ahead' }); for (const s of [-1, 1]) b.air(-6, GLASS.y0 - 0.03, s * (DECK.z - 0.01), GLASS.aft, 3.95, s * 7, SKY, { sky: true, space: 'outdoor', density: 1, name: 'ahead' });

  // cargo bay: low under the crew rest, then full height, lower again under the wing
  b.air(HOLD.x0, 0, -HOLD.z, SPINE.x0, DECK.under, HOLD.z, HEAD, { space: 'garage', name: 'front' }); b.air(SPINE.x0, 0, -HOLD.z, MD.x - 0.11, HOLD.y, HOLD.z, BAY, { space: 'garage', name: 'fore' }); b.solid(BOX.x0, BOX.y0, -HOLD.z, BOX.x1, HOLD.y, HOLD.z, { wall: 'galvanised', floor: 'galvanised', ceil: 'galvanised' });
  b.air(MD.x + 0.11, 0, -HOLD.z, HOLD.x1, HOLD.y, HOLD.z, BAY, { space: 'garage', name: 'aft' }); b.air(TAIL.x0, 0, -HOLD.z, TAIL.x1, HOLD.y, HOLD.z, HEAD, { space: 'garage', name: 'tail' });
  for (const [x0, x1] of [[SPINE.x0, BOX.x0], [MD.x + 0.11, HOLD.x1], [TAIL.x0, TAIL.x1]]) for (const s of [-1, 1]) slope(b, SKIN, x0, x1, s, [HOLD.z, LEAN.y0], [LEAN.z1, HOLD.y]);
  /* the doors fold up into the opening above them */ b.opening(MD.x, 0, 0, 'z', MD.w, BOX.y0, 0.24, HEAD, { space: 'garage' }); b.opening(RD.x, 0, 0, 'z', RD.w, 3.35, 0.22, HEAD, { space: 'garage' });

  // the stair in its airlock, on the left; under the slab its door, at the head another
  const L = LOCK, cz = (L.z0 + L.z1) / 2; b.solid(HOLD.x0, 0, -HOLD.z, L.door + 0.06, DECK.under, -1.0, STAIR);
  b.air(L.top, 0, L.z0, L.door - 0.06, DECK.under, L.z1, STAIR, { space: 'stairwell', name: 'lock' }); b.air(L.top, DECK.under - 0.01, L.z0, L.slab, DECK.y + 0.01, L.z1, STAIR, { space: 'stairwell', name: 'lock' });
  b.air(L.x0, DECK.y, -DECK.z, L.slab, DECK.top, L.z1, STAIR, { space: 'stairwell', name: 'lock' });
  b.stairs(L.foot, 0, cz + 0.05, 90, L.z1 - L.z0 - 0.1, DECK.y, L.foot - L.top, { mat: 'tread_plate', side: GREY, riser: GREY, steps: 20 });
  b.door('lock_low', L.door, 0, cz, 'z', { w: 0.86, h: 1.97, wall: 0.12, mat: 'door_steel', metal: true, frame: GREY, floor: DECKING, hinge: 'lo', swing: 1 });

  // upper deck
  const C = CREW, F = FLIGHT, IN: VolMats = { wall: 'm11_panel_cream', floor: RUBBER, ceil: 'm11_panel_cream' };
  b.air(C.x0, DECK.y, -0.95, C.x1, DECK.top, DECK.z, IN, { space: 'smallroom', name: 'crew' }); b.air(L.slab + 0.1, DECK.y, -DECK.z, C.x1, DECK.top, -0.9, IN, { space: 'smallroom', name: 'crew' });
  b.solid(11.94, DECK.y, 1.06, C.x1 + 0.01, DECK.top, DECK.z, IN); b.air(12.0, DECK.y, 1.12, C.x1, DECK.top, DECK.z, { ...IN, wall: 'enamel_white' }, { space: 'smallroom', name: 'toilet' });
  b.air(F.x0, DECK.y, -DECK.z, F.x1, DECK.top, DECK.z, { wall: 'm11_panel_grey', floor: RUBBER, ceil: 'm11_panel_grey' }, { space: 'smallroom', name: 'flightdeck' });
  for (const s of [-1, 1]) for (const [x0, x1, m] of [[F.x0, F.x1, 'rig_grey'], ...(s < 0 ? [[L.x0, L.slab, GREY], [L.slab + 0.1, C.x1, 'plastic_cream']] : [[C.x0, 11.94, 'plastic_cream'], [12.0, C.x1, 'enamel_white']])] as [number, number, Mat][]) for (let i = 0; i < 2; i++) slope(b, m, x0 === F.x0 ? GLASS.aft : x0, x1, s, DECK.lobe[i], DECK.lobe[i + 1]);
  b.door('lock_high', L.head, DECK.y, -1.0, 'x', { w: 0.76, h: 1.97, wall: 0.1, mat: 'door_steel', metal: true, frame: GREY, floor: RUBBER, hinge: 'hi', swing: 1 });
  b.door('deck', (F.x1 + C.x0) / 2, DECK.y, 0.3, 'z', { w: 0.76, h: 1.97, wall: 0.15, mat: 'painted_metal_grey', metal: true, frame: GREY, floor: RUBBER, hinge: 'lo', swing: 1 });
  b.door('toilet', 11.97, DECK.y, 1.6, 'z', { w: 0.74, h: 1.97, wall: 0.06, mat: 'coach_door_b', frame: 'plastic_white', floor: RUBBER, hinge: 'hi', swing: 1, slide: true });
  /* six panes in thick frames, from beside one pilot round the nose to beside the other; they lean in */
  { const G = GLASS, n = G.base.length, P = (i: number): [V3, V3] => [[G.base[i][0], G.y0, G.base[i][1]], [G.top[i][0], G.y1, G.top[i][1]]], FR = 'painted_metal_grey_c', d = b.detail; for (let i = 0; i < n; i++) { const [p, q] = P(i); d.tube(FR, [p, q], 0.05, { seg: 6 }); if (i === n - 1) break; const [p1, q1] = P(i + 1); d.quad('glass_dirty#blend#two', p, p1, q1, q, { tess: 9 }); d.tube(FR, [p, p1], 0.06, { seg: 6 }); d.tube(FR, [q, q1], 0.055, { seg: 6 });
      /* roof from the upper frame to the ceiling, a sill from the lower one to the skin */ const up = (v: V3): V3 => [Math.min(v[0] + 0.45, G.aft), DECK.top - 0.012, v[2] * 0.8]; d.quad(FR + '#two', q, q1, up(q1), up(q), { tess: 1 }); d.quad('hull_black#two', [p[0], G.y0, p[2]], [p1[0], G.y0, p1[2]], [p1[0] - 0.9, G.y0 - 0.025, p1[2] * 1.25], [p[0] - 0.9, G.y0 - 0.025, p[2] * 1.25], { tess: 2 });
      const L = Math.hypot(p1[0] - p[0], p1[2] - p[2]); b.clipBox([L, G.y1 - DECK.y + 0.3, 0.05], [(p[0] + p1[0]) / 2, (G.y1 + DECK.y) / 2, (p[2] + p1[2]) / 2], -Math.atan2(p1[2] - p[2], p1[0] - p[0]) * 180 / Math.PI, { surface: 'glass', sight: false }); } }

  // radio and air plant, under the flight deck; a door to the bay, a grille down into the crawl
  b.air(PLANT.x0, 0, -2.0, 8.3, DECK.under, 2.0, HEAD, { space: 'smallroom', name: 'plant' }); b.air(8.29, 0, -0.9, PLANT.x1, DECK.under, 2.0, HEAD, { space: 'smallroom', name: 'plant' });
  b.door('plant', (PLANT.x1 + HOLD.x0) / 2, 0, 1.5, 'z', { w: 0.8, h: 1.97, wall: 0.1, mat: 'door_steel', metal: true, frame: GREY, floor: DECKING, hinge: 'hi', swing: -1 });

  // below: the crawl with its grilles, the way round the drain tank, a tunnel to each wheel well
  const K = KEEL.y; b.duct([[KEEL.x0, K, 0], [KEEL.x1, K, 0]], { name: 'keel', mat: 'm11_skin', floor: 'm11_skin_b' }); b.solid(TANK.x0, K, TANK.z0, TANK.x1, K + 1, TANK.z1, { wall: 'painted_metal_blue', floor: 'galvanised_b', ceil: 'galvanised_b' }); b.air(TANK.x0 - 0.8, K, TANK.round, TANK.x1 + 0.8, K + 1, -0.49, TIN, { space: 'vent', name: 'keel', damp: 1, density: 5 }); b.air(TANK.x0 - 0.8, K, -0.5, TANK.x0, K + 1, 0.5, TIN, { space: 'vent', name: 'keel', damp: 1 }); b.air(TANK.x1, K, -0.5, TANK.x1 + 0.8, K + 1, 0.5, TIN, { space: 'vent', name: 'keel', damp: 1 }); 
  for (const [id, x, z] of GRILLES) { if (z) b.duct([[x, K, 0], [x, K, z]], { name: 'keel', mat: 'm11_skin', floor: 'm11_skin_b' }); b.air(x - 0.48, K + 0.99, z - 0.48, x + 0.48, 0.01, z + 0.48, { wall: 'm11_skin' }, { space: 'vent', damp: 0, name: 'keel' }); b.grate(id, [x, -0.03, z], [0, 1, 0]); }
  b.duct([[TUNNEL, K, -WELL.z0 + 0.42], [TUNNEL, K, WELL.z0 - 0.42]], { name: 'keel', mat: 'm11_skin', floor: 'm11_skin_b' }); b.grate('g_front', [10.0, K + 0.5, 0], [1, 0, 0], [0.96, 0.96]);
  for (const s of [-1, 1]) { b.air(WELL.x0, WELL.y0, s * WELL.z0, WELL.x1, WELL.y1, s * WELL.z1, { wall: 'painted_metal_grey_c', floor: 'painted_metal_grey_c', ceil: 'rig_inner_low' }, { space: 'garage', name: s < 0 ? 'well_l' : 'well_r' }); b.air(TUNNEL - 0.5, K, s * (WELL.z0 - 0.5), TUNNEL + 0.5, K + 1, s * (WELL.z0 + 0.01), TIN, { space: 'vent', name: 'keel', damp: 1 }); }

  // above: from the ceiling of the crew rest over the wing to the rear door, grilles down into the bay
  const S = SPINE; b.air(12.2, DECK.top - 0.01, -S.z, C.x1, S.top, S.z, BARE, { space: 'smallroom', name: 'crew' }); b.air(C.x1 - 0.01, S.y, -S.z, S.x1, S.top, S.z, BARE, { space: 'vent', name: 'spine', damp: 1, density: 5 }); b.air(S.rise - 0.4, S.top - 0.01, -S.z, S.fall + 0.4, S.high, S.z, BARE, { space: 'vent', name: 'spine', damp: 1, density: 5 }); b.solid(BOX.x0, S.y, -S.z, BOX.x1, BOX.top, S.z, { wall: 'm11_skin', floor: 'm11_skin', ceil: 'm11_skin' });
  b.face('m11_skin', [S.rise, S.y, S.z], [BOX.x0, BOX.top, S.z], [BOX.x0, BOX.top, -S.z], [S.rise, S.y, -S.z]); b.face('m11_skin', [BOX.x1, BOX.top, S.z], [S.fall, S.y, S.z], [S.fall, S.y, -S.z], [BOX.x1, BOX.top, -S.z]);
  b.grate('spine', [C.x1 - 0.02, (S.y + S.top) / 2, 0], [-1, 0, 0], [0.88, 0.93]);
  for (const [id, x] of LOUVRES) { b.air(x - 0.36, HOLD.y - 0.01, -0.36, x + 0.36, S.y + 0.01, 0.36, { wall: 'm11_skin' }, { space: 'vent', damp: 0, name: 'spine' }); b.grate(id, [x, HOLD.y + 0.06, 0], [0, -1, 0], [0.72, 0.72]); }
  /* rungs on the lintel: hanging from the lowest his feet are a metre over the floor */ b.climb({ id: 'lintel', path: [[32.42, 1.0, 0], [32.42, S.y, 0]], n: [1, 0], exits: [], surface: 'metal', drop: true }); for (const y of [3.42, 3.68]) { b.detail.tube('galvanised', [[32.99, y, -0.24], [32.86, y, -0.24], [32.86, y, 0.24], [32.99, y, 0.24]], 0.014, { seg: 5 }); }

  /* the cloths: for the eye only */ for (const [x, a, z] of CLOTH) for (const s of [-1, 1]) b.clipBox([0.03, 2.55, z - a], [x, 1.825, s * (a + z) / 2], 0, { surface: 'fabric', sight: true, move: false, bullet: false });
  void LOADS; loads(b); shell(b); dress(b);
  b.mark('start', 22.35, WELL.y0, -2.9, -90); b.mark('first', 31.6, K, 1.55, 52); b.mark('crew', 10.6, DECK.y, 0.6, 90); b.mark('plant', 8.8, 0, 1.0, 90); b.mark('ramp', 36.5, 0, 1.5, 90);
}
