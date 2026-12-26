/** Who is in the tower at ten past five, and what each of them does all night. */
import type { LevelBuilder } from '../../world/builder';
import type { Game } from '../../game';
import type { Npc, NpcDef, Stop } from '../../actors/npc';
import { P, R, S, START, T, ring, SET } from './plan';
import type { Cctv } from './cctv';

export function marks(b: LevelBuilder) {
  const k = (n: string, x: number, y: number, z: number, yaw = 0) => b.mark(n, x, y, z, yaw), at = (n: string, a: number, r: number, y: number, out = true) => { const [x, z] = ring(a, r), s = out ? -1 : 1; k(n, x, y, z, Math.atan2(s * x, s * z) * 180 / Math.PI); };
  k('start', ...START, -90);
  // engineer
  k('k_vtr', 8.8, T, -4.9, -90); k('k_bay', 7.3, T, -0.35, 90); k('k_desk', 9.3, T, 3.33, 180); k('k_mid', 5.3, T, 5.3); at('k_smoke', 2.45, 14.95, T);
  k('k_fuse', -9.35, T, -4.75, 0);
  // transmitter hall
  k('h_desk', -6.15, T, -9.2, 90); k('h_2', -0.6, T, -10.2, 0); k('h_3', 5.6, T, -9.9, 30); k('h_4', 1.8, T, -7.4, 180);
  // rover of the technical floor
  k('rt1', 3.6, T, -5.62, 0); k('rt2', 5.25, T, 3.4, 180); k('rt3', -1.4, T, 5.6, 180); k('rt4', -5.25, T, 3.0, 0); k('rt5', -9.6, T, 2.4, 152);
  // booth, lobby, rover of the studio floor
  k('d_desk', 0, S, -11.72, 0); k('d_coffee', 2.35, S, -9.5, -90); k('rs1', -3.62, S, -6.5, 90); k('rs2', -5.62, S, -3.4, 90); k('rs3', 4.6, S, 5.6, 180); k('rs4', 5.25, S, -4.6, -90); k('rs5', 1.9, S, -7.5, 0);
  // the general and his adjutant
  k('g_desk', -11.3, S, -4.0, -90); k('g_balc', -14.75, S, -1.87, 150); k('g_studio', -1.85, S, 11.98, 0); k('a_door', -5.75, S, -2.2, -90); k('a_phone', -1.15, S, -3.82, 180); k('a_wall', -4.7, S, 2.4, 90);
  // the people of the station
  k('v_makeup', 8.0, S, -1.62, 180); k('v_studio', -2.95, S, 11.98, 0); k('v_green', 8.92, S, -8.1, -90); k('v_wash', -8.6, S, 2.72, 0); k('j_make', 8.75, S, -1.9, 130); k('j_shelf', 10.2, S, -5.2, 0); k('c_cam', -2.4, S, 7.15, 180); k('c_cam3', 0.55, S, 7.75, 150); k('f_floor', 1.3, S, 9.3, 120); k('f_desk', -0.6, S, 10.1, 170); k('o_regie', 8.4, S, 4.42, 180); k('m_regie', 11.55, S, 2.0, -90); k('m_win', 10.1, S, 4.55, 180);
  k('b_sleep', -8.02, S, -9.82, 255);
  // restaurant and roof
  for (const [i, a] of [3, 8, 15.6, 18.5, 22.5].entries()) if (i === 1) { const [x, z] = ring(a, 9.9); k('p1', x, R, z, Math.atan2(x - SET[0], z - SET[2]) * 180 / Math.PI); /* here he watches the set */ } else at('p' + i, a, i === 2 ? 11.2 : 9.9, R); for (const [i, a] of [1.5, 6, 10.2, 15.5, 20].entries()) at('z' + i, a, 11.8, P);
  { const [x, z] = ring(7, 14.95); k('nav_ledge', x, T, z); } k('nav_archive', 0, T, 7.6); k('nav_stair', 2.2, T, 2); k('nav_out', -15.5, S, -1.8); k('nav_wash', -8, S, 4.2); k('nav_green', 7, S, -8); k('nav_cage', 6.4, T, 8.8); k('nav_kitchen', -6.2, R, 0);
  k('flee1', -8.2, S, 4.6); k('flee2', 8.4, S, -9.4); k('flee3', 7.35, S, 10.85); k('flee4', 11.6, T, -2.5);
}

export function people(g: Game, tv: Cctv) {
  const man = (id: string, name: string, outfit: NpcDef['look']['outfit'], weapon: NonNullable<NpcDef['look']['weapon']>, face: number, hair: number, route: Stop[], o: Partial<NpcDef> = {}, look: Partial<NpcDef['look']> = {}) => g.npc({ id, name, look: { outfit, weapon, face, hair, seed: face * 11 + hair + id.length, torch: o.torch, ...look }, route, ...o });
  const civ = { armed: false, civilian: true } as const, x = g.skill.expert, key = (n: number) => () => tv.key(n);
  // ---- technical floor
  man('kubat', 'Kubat, the engineer', 'engineer', 'none', 2, 1, [
    { p: 'k_vtr', wait: 13, pose: 'operate', on: () => tv.trick('record') }, { p: 'k_bay', wait: 5, pose: 'operate', on: () => tv.trick('patch') },
    { p: 'k_mid' }, { p: 'k_smoke', wait: 55, pose: 'smoke' }, { p: 'k_bay', wait: 5, pose: 'operate', on: () => tv.trick('back') }, { p: 'k_desk', near: 0.85, wait: 22, pose: 'sit_desk', until: () => g.time > 13 && g.time < 40 /* the first time he gets up as the player arrives under the floor */ },
  ], { ...civ, start: 5, speed: 1.2 });
  man('marek', 'Marek', 'soldier', 'aks74u', 1, 0, [{ p: 'h_desk', near: 0.85, wait: 46, pose: 'sit_desk' }, { p: 'h_2', wait: 5 }, { p: 'h_3', wait: 4 }, { p: 'h_4', wait: 3 }]);
  man('hron', 'Hron', 'soldier', 'skorpion', 3, 2, [{ p: 'rt1', wait: 3.5 }, { p: 'rt2', wait: 3 }, { p: 'rt3', wait: 3.5, pose: 'operate', on: key(3) }, { p: 'rt4', wait: 1 }, { p: 'rt5', wait: 12 }, { p: 'rt4', wait: 0.5 }], { torch: true, start: x ? (g.vars.r0 ??= (Math.random() * 6) | 0) as number : 3 });
  // ---- studio floor
  /* the officers of the station show their faces: one of them is about to be on the air */
  man('dusek', 'Lieutenant Dusek', 'officer', 'p1', 4, 0, [{ p: 'd_desk', near: 0.85, wait: 58, pose: 'sit_desk' }, { p: 'd_coffee', wait: 9, pose: 'drink' }], { start: 0 }, { head: 'm0:0^' });
  man('sova', 'Sova', 'soldier', 'akms', 0, 3, [{ p: 'rs1', wait: 3.5, pose: 'operate', on: key(4) }, { p: 'rs2', wait: 3.5, pose: 'operate', on: key(6) }, { p: 'rs3', wait: 3.5, pose: 'operate', on: key(5) }, { p: 'rs4', wait: 4 }, { p: 'rs5', wait: 9, pose: 'smoke' }], { start: x ? (g.vars.r1 ??= (Math.random() * 5) | 0) as number : 2 });
  man('straka', 'General Straka', 'officer', 'p1', 2, 2, [{ p: 'g_desk', near: 0.85, wait: 14, pose: 'sit_desk' }, { p: 'g_balc', wait: 24, pose: 'smoke' }, { p: 'g_desk', near: 0.85, wait: 18, pose: 'sit_desk' }, { p: 'g_balc', wait: 22, pose: 'smoke' }, { p: 'g_studio', near: 0.85, wait: 8, pose: 'sit_desk' }], { speed: 1.25, sight: 0.9 }, { hat: true, head: 'm2:0^' });
  man('lisec', 'Captain Lisec', 'officer', 'skorpion', 1, 3, [{ p: 'a_door', wait: 32 }, { p: 'a_phone', near: 0.85, wait: 16, pose: 'phone' }, { p: 'a_wall', wait: 12, pose: 'lean' }], {}, { head: 'm3:0^' });
  man('kord', 'Major Kord', 'officer', 'p1', 3, 1, [{ p: 'm_regie', near: 0.85, wait: 48, pose: 'sit_desk' }, { p: 'm_win', wait: 12 }], {}, { head: 'm7:0^' });
  man('both', 'Both', 'soldier', 'akms', 4, 3, [{ p: 'b_sleep', wait: 9999, pose: 'sleep_chair' }], { hearing: 0.5, sight: 0.05 });
  man('hala', 'Hala, the announcer', 'suit', 'none', 0, 1, [{ p: 'v_makeup', near: 0.85, wait: 20, pose: 'sit' }, { p: 'v_wash', wait: 22, pose: 'operate' }, { p: 'v_studio', near: 0.85, wait: 24, pose: 'sit_desk' }, { p: 'v_wash', wait: 22, pose: 'operate' }], { ...civ, start: 3 });
  man('ruza', 'Ruza, make-up', 'hostage_f', 'none', 1, 2, [{ p: 'j_make', wait: 24, pose: 'operate' }, { p: 'j_shelf', wait: 9 }], civ);
  man('tesar', 'Tesar, camera', 'engineer', 'none', 3, 0, [{ p: 'c_cam', wait: 34, pose: 'operate' }, { p: 'c_cam3', wait: 15, pose: 'operate' }], civ);
  man('vesna', 'Vesna, floor manager', 'hostage_f', 'none', 2, 0, [{ p: 'f_floor', wait: 22, pose: 'clipboard' }, { p: 'f_desk', wait: 12, pose: 'clipboard' }], civ);
  man('orlik', 'Orlik, director', 'suit_grey', 'none', 4, 1, [{ p: 'o_regie', near: 0.85, wait: 9999, pose: 'sit_desk' }], civ);
  // ---- above
  man('pichler', 'Pichler', 'soldier', 'akms', 2, 3, [{ p: 'p0', wait: 9, pose: 'binoculars' }, { p: 'p1', wait: 5 }, { p: 'p2', wait: 8 }, { p: 'p3', wait: 10, pose: 'smoke' }, { p: 'p4', wait: 4 }], { start: 1 });
  man('zima', 'Zima', 'winter', 'akms', 0, 2, [{ p: 'z0', wait: 8 }, { p: 'z1', wait: 9, pose: 'warm_hands' }, { p: 'z2', wait: 6 }, { p: 'z3', wait: 12, pose: 'binoculars' }, { p: 'z4', wait: 7, pose: 'smoke' }], { torch: true, start: 3 });
}
/** Is he away from his round for something else? */ export const busy = (n: Npc) => !!(n as unknown as { own?: unknown }).own;
/** Give somebody something else to do; when he has done it he goes back to his round. */
export function errand(g: Game, id: string, stops: Stop[]) {
  const n = g.get(id); if (!n || n.dead || !['routine', 'notice', 'investigate'].includes(n.mode)) return false; const e = n as unknown as { calmPose: boolean; path: unknown[]; own?: { r: Stop[]; s: number } }; e.own ??= { r: n.d.route, s: n.stop };
  const set = (r: Stop[], s: number) => { n.d.route = r; n.stop = s; e.calmPose = false; e.path = []; n.state.pose = 'stand'; if (n.mode !== 'routine') n.resume(); }, home = e.own;
  set([...stops, { p: stops[stops.length - 1].p, wait: 0, on: () => { delete e.own; set(home.r, home.s); } }], 0); return true;
}
