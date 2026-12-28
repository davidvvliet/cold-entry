/** Who is in the house, and where each of them has to be at which moment of the act. */
import type { LevelBuilder } from '../../world/builder';
import type { Game } from '../../game';
import type { Npc, NpcDef, Stop } from '../../actors/npc';
import type { Belong, Wear } from './belong';
import { B, C, CUE, F, S, START, U, box } from './plan';

export function marks(b: LevelBuilder) {
  const k = (n: string, x: number, y: number, z: number, yaw = 0) => b.mark(n, x, y, z, yaw), bx = (n: string, i: number, t: number, yaw: number) => { const [x, z] = box(i, t); k(n, x, B, z, yaw); };
  k('start', ...START, 180);
  // the general and his shadow
  bx('g_seat', 14, 0.36, 48); k('g_bar', 5.6, B, 24.0, -90); k('g_wing', 8.6, S, -7.0, 90); k('g_throne', 0, S, -6.3, 180); k('g_after', -3.4, U, -8.6, 90); k('g_exit', -7.6, C, -17.6, 0);
  k('r_door', 11.3, B, 13.2, 90); k('r_bar', 7.4, B, 25.6, 60); k('r_wing', 9.4, S, -8.6, 90); k('r_wait', -4.6, U, -4.4, -60); k('r_phone', 9.9, S, -15.2, -90);
  // guards
  k('i_door', 9.95, B, 15.3, -90); k('i_se', 10.8, B, 20.2, 0); k('i_s', 2.6, B, 20.2, 180); k('i_sw', -10.8, B, 20.2, 0); k('i_w', -10.8, B, 4.0, 180); k('d_1', -6.4, B, 23.4, 200); k('d_2', -0.4, B, 26.4, 0); k('d_3', 7.8, B, 28.6, 60);
  k('k_canal', -5.4, C, -19.9, -10); k('k_east', -1.2, C, -19.0, 90); k('k_stair', -8.6, C, -14.2, 180); k('v_pass', 11.4, S, -5.6, 90); k('v_table', 10.4, S, -8.2, 45); k('h_doors', 2.4, C, 26.6, 0); k('h_house', 2.6, C, 22.2, 180); k('h_cloak', 7.6, C, 24.6, -90);
  // behind the scenes
  k('l_desk', -7.6, S, -2.7, 180); k('l_star', -8.6, S, -9.4, 0); k('l_wing', -6.6, S, -3.4, -90); k('t_line', -10.6, F, -6.0, -90); k('t_mid', 0, F, -12.4, 180); k('t_east', 10.8, F, -5.0, 90); k('t_seat', -11.2, F, -3.0, -90);
  k('f_mid', 1.6, S, -8.2, 200); k('f_dock', 5.2, S, -15.6, 0); k('f_west', -9.6, S, -10.6, -90); k('f_dock2', 9.6, S, -17.6, 90); k('z_table', 8.6, S, -3.3, 180); k('z_arms', 9.2, U, -2.3, 180); k('z_smoke', 1.4, S, -18.8, 120); k('u_lift', 1.8, U, -6.0, 90); k('u_bench', 4.8, U, -10.8, 20); k('u_pass', -4.7, U, -9.2, 60);
  k('w_table', -9.0, B, -17.45, 0); k('w_rail', -7.0, B, -22.6, 0); k('w_iron', -11.0, B, -15.0, 180); k('w_wing', -10.4, S, -5.4, -90);
  k('c_band', -7.4, U, -4.4, 90); k('c_door', -10.4, U, -5.6, 180); k('c_pit', -5.2, U, 1.0, -90); k('n_band', -11.2, U, -3.6, -90); k('n_pit', 2.4, U, 1.6, 0);
  // front of house
  k('o_salon', 0.4, B, 22.4, 180); k('o_serve', -10.2, B, 25.4, 180); k('o_foyer', -5.6, C, 25.0, -90); k('o_bar', 3.6, B, 25.8, -60); k('b_bar', 7.9, B, 23.4, 90); k('p_1', -3.6, B, 25.4, 120); k('p_2', 4.4, B, 27.0, 30); k('p_3', -10.2, B, 27.6, 180); k('q_1', -2.0, B, 24.0, 160); k('q_2', -5.0, C, 28.0, -60); bx('q_box', 15, 0.36, 60); k('a_count', 9.9, C, 23.6, 90); k('a_rail', 12.4, C, 25.6, 180); k('a_break', 3.0, C, 24.4, 0);
  k('m_wing', -8.6, S, -6.4, -90); k('m_sing', -2.0, S, -3.0, 180); k('m_aim', -2.6, S, -6.4, -96); k('m_table', 8.3, S, -4.0, 180); k('m_side', 5.4, S, -5.8, 90); k('s_wing', -9.4, S, -4.6, -90); k('s_sing', 1.8, S, -2.6, 170); k('s_ball', 2.6, S, -5.0, 150);
  const nav: Record<string, [number, number, number]> = { foyer: [0, C, 25], salon: [0, B, 25], dock: [6, S, -17], grid: [4, 10.8, -8], winch: [2.6, 10.8, 6], quay: [-12.8, C, -16], arms: [8, U, -5], instr: [-9, U, -10.5], pit: [0, U, 1.5], cloak: [11.5, C, 25], pantry: [-11, C, 26.5], serving: [-11, B, 24], parterre: [0, C, 14], ward: [-8, B, -16], pass: [12.9, S, -4.6] };
  for (const [n, p] of Object.entries(nav)) k('nav_' + n, ...p); for (const i of [4, 7, 12]) bx('nav_box' + i, i, 0.5, 0);
  k('flee1', 10.4, S, -18.6); k('flee2', -4, C, 23); k('flee3', -10.8, B, 2.2); k('flee4', -11, U, -11);
}

export function people(g: Game, rule: Belong) {
  type Phase = [until: number, stops: Stop[]]; const E = 1e9, s = (p: string, wait = E, pose?: Stop['pose'], o: Partial<Stop> = {}): Stop => ({ p, wait, pose, ...o });
  /** A person with a timetable: for every stretch of the act a round of his own. */
  const man = (id: string, name: string, outfit: NpcDef['look']['outfit'], weapon: NonNullable<NpcDef['look']['weapon']>, face: number, hair: number, plan: Phase[], o: Partial<NpcDef> & { knows?: Wear } = {}, look: Partial<NpcDef['look']> = {}): Npc => {
    const at = () => { const i = plan.findIndex(([t]) => g.time < t); return i < 0 ? plan.length - 1 : i; }; let now = at(); const { knows, ...def } = o;
    const n = g.npc({ id, name, look: { outfit, weapon, face, hair, seed: face * 13 + hair + id.length * 3, ...look }, route: plan[now][1], ...(weapon === 'none' ? { armed: false, civilian: true } : {}), ...def }); rule.install(n, knows);
    rule.skips.push(() => { now = at(); if (!n.alive || n.frozen || n.mode !== 'routine' || rule.busy(n)) return; const e = n as unknown as { calmPose: boolean; path: unknown[] }, m = plan[now][1][0]; n.d.route = plan[now][1]; n.stop = 0; e.calmPose = false; e.path = []; n.state.pose = 'stand'; n.sus = 0; n.pos.copy(g.where(m.p)); n.prev.copy(n.pos); if (typeof m.p === 'string') n.yaw = n.prevYaw = g.level.b.marks[m.p]?.yaw ?? n.yaw; });
    g.every(0.3, () => { const i = at(); if (i === now || !n.alive || n.frozen || n.mode !== 'routine' || rule.busy(n)) return; now = i; const e = n as unknown as { calmPose: boolean; path: unknown[] }; n.d.route = plan[i][1]; n.stop = 0; e.calmPose = false; e.path = []; n.state.pose = 'stand'; }); return n;
  };
  const c = CUE;
  man('sarkany', 'General Sarkany', 'officer', 'none', 2, 2, [[c.toBar, [s('g_seat', E, 'sit', { near: 0.95 })]], [c.fromBar, [s('g_bar', E, 'drink')]], [c.leave, [s('g_seat', E, 'sit', { near: 0.95 })]], [c.throne, [s('g_wing')]], [c.curtain + 16, [s('g_throne', E, 'sit', { near: 1.2 })]], [E, [s('g_after', 14), s('g_exit')]]], { sight: 0.7, speed: 1.35, hp: 2 }, { hat: true, head: 'm2:0^' /* the briefing: uniform, cap, no mask */ });
  man('racz', 'Racz, his shadow', 'suit_grey', 'skorpion', 1, 3, [[c.toBar, [s('r_door')]], [c.fromBar, [s('r_bar')]], [c.leave, [s('r_door')]], [c.trap, [s('r_wing')]], [E, [s('r_wait', 12), s('g_exit')]]], { speed: 1.42, tough: true }, { head: 'm7:1' });
  man('imre', 'Imre', 'suit_grey', 'p1', 3, 1, [[c.dark, [s('i_door', 40), s('i_se', 6), s('i_door', 30)]], [c.leave, [s('i_se', 7), s('i_s', 9), s('i_sw', 6), s('i_w', 8), s('i_sw', 3), s('i_s', 5), s('i_door', 16)]], [E, [s('i_door', 24), s('i_s', 12)]]], {}, { head: 'm2:0' });
  man('dobos', 'Dobos', 'suit_grey', 'p1', 4, 0, [[c.dark, [s('d_1', 16), s('d_2', 11), s('d_3', 14)]], [E, [s('d_3', 18, 'smoke'), s('h_house', 12), s('d_1', 14)]]], {}, { head: 'm4:0' });
  man('kass', 'Kass', 'suit_grey', 'uzi', 0, 2, [[E, [s('k_stair', 23), s('k_canal', 34, 'smoke'), s('k_east', 12), s('k_canal', 20)]]], {}, { head: 'm0:0' });
  man('vidor', 'Vidor', 'suit_grey', 'p1', 2, 0, [[E, [s('v_pass', 46), s('v_table', 14)]]], {}, { head: 'm1:0' });
  man('halmi', 'Halmi', 'suit_grey', 'p1', 5, 1, [[E, [s('h_doors', 26), s('h_house', 9), s('h_doors', 18), s('h_cloak', 8)]]], {}, { head: 'm3:0', seed: 29 });
  // ---- behind the scenes
  man('livia', 'Livia, the stage manager', 'hostage_f', 'none', 1, 1, [[36, [s('l_desk')]], [100, [s('l_star', E, 'clipboard')]], [c.fetch, [s('l_desk')]], [c.fetched, [s('l_star', E, 'clipboard')]], [c.change, [s('l_desk')]], [c.throne, [s('l_wing', E, 'clipboard')]], [E, [s('l_desk')]]], { sight: 0.8 });
  // the men of the stage show their faces, under the same caps in both looks: the outfit was made for a shipyard, with a welder's shield and masks against dust
  man('toni', 'Toni, the flyman', 'engineer', 'none', 3, 3, [[c.dark, [s('t_line', 22, 'operate'), s('t_seat', 30, 'lean')]], [c.change, [s('t_line', 26, 'operate'), s('t_mid', 14), s('t_line', 18), s('t_seat', 26, 'lean')]], [c.ball + 12, [s('t_line', E, 'operate')]], [c.shot + 6, [s('t_east', E, 'operate')]], [E, [s('t_line', E, 'operate')]]], {}, { head: 'm2:2~' });
  man('bassan', 'Bassan, the foreman', 'engineer', 'none', 4, 2, [[c.dark, [s('f_mid', 30, 'clipboard'), s('f_dock', 16), s('f_dock2', 14, 'clipboard'), s('f_mid', 20)]], [c.change, [s('f_dock2', 30, 'clipboard'), s('f_dock', 16), s('f_west', 22)]], [c.throne, [s('f_mid', E, 'clipboard')]], [E, [s('f_west', 40), s('f_dock2', 40, 'clipboard')]]], { knows: 'stagehand' }, { hat: true, head: 'm1:2~' });
  man('zen', 'Zen, the prop master', 'engineer', 'none', 0, 2, [[c.change - 6, [s('z_table', 40, 'operate'), s('z_table', 20)]], [c.check + 12, [s('z_arms', E, 'operate')]], [c.zen, [s('z_table', E, 'operate')]], [c.zenBack - 14, [s('z_smoke', E, 'smoke')]], [E, [s('z_table')]]], {}, { head: 'm0' });
  man('ugo', 'Ugo, at the trap', 'engineer', 'none', 1, 3, [[c.change, [s('u_bench', 40, 'sit'), s('u_lift', 14, 'operate'), s('u_pass', 6)]], [c.trap + 6, [s('u_lift', E, 'operate')]], [E, [s('u_bench', 30, 'sit'), s('u_lift', 20)]]], {}, { head: 'm5:2^' });
  man('ines', 'Ines, wardrobe', 'hostage_f', 'none', 3, 2, [[c.change, [s('w_table', 34, 'operate'), s('w_rail', 14, 'operate'), s('w_iron', 26, 'operate')]], [c.ball, [s('w_wing')]], [E, [s('w_iron', 30, 'operate'), s('w_table', 30, 'operate')]]]);
  man('corti', 'Corti, the orchestra inspector', 'suit_grey', 'none', 2, 1, [[c.dark - 22, [s('c_band', 24, 'clipboard'), s('c_door', 20)]], [E, [s('c_pit', E, 'clipboard')]]], { knows: 'tails' });
  man('nella', 'Nella, cello', 'guest_f', 'none', 4, 1, [[c.dark - 26, [s('n_band', E, 'read')]], [E, [s('n_pit', E, 'sit', { near: 0.8 })]]], { sight: 0.6 }, { head: 'f1' });
  // ---- front of house
  man('orsini', 'Orsini, the maitre', 'suit', 'none', 0, 1, [[E, [s('o_salon', 26), s('o_serve', 10), s('o_salon', 18), s('o_bar', 12), s('o_foyer', 20)]]], { knows: 'waiter' });
  man('fausto', 'Fausto, at the bar', 'waiter', 'none', 2, 3, [[E, [s('b_bar', E, 'operate')]]], { sight: 0.7 }, { head: 'm1:0' });
  man('beppe', 'Beppe, waiter', 'waiter', 'none', 1, 0, [[c.dark, [s('p_1', 14), s('p_2', 12), s('p_3', 9, 'operate')]], [E, [s('p_3', 30, 'operate'), s('p_1', 12)]]], { sight: 0.7 }, { head: 'm0:0' });
  man('contessa', 'the Contessa', 'guest_f', 'none', 3, 0, [[c.dark - 8, [s('q_1', 30), s('q_2', 24), s('q_1', 24)]], [c.applause, [s('q_box', E, 'sit', { near: 0.95 })]], [E, [s('q_1', 40, 'drink'), s('q_2', 30)]]], { knows: 'domino' }, { head: 'f1:1' });
  man('pia', 'Pia, at the cloakroom', 'hostage_f', 'none', 0, 3, [[c.dark, [s('a_count', 34), s('a_rail', 9, 'operate')]], [E, [s('a_count', 30, 'read'), s('a_break', 26), s('a_count', 24, 'read')]]]);
  // ---- on the stage
  man('moroni', 'Moroni, tenor', 'king', 'none', 4, 3, [[c.dark, [s('m_wing', E, 'read')]], [c.black, [s('m_sing')]], [c.ball, [s('m_wing')]], [c.take, [s('m_sing')]], [c.take + 12, [s('m_table')]], [c.shot - 10 /* six seconds' walk: he stands and aims before he fires */, [s('m_side')]], [c.trap, [s('m_aim')]], [E, [s('m_sing')]]], { sight: 0.35 });
  man('adria', 'Adria, soprano', 'guest_f', 'none', 2, 2, [[c.aria - 6, [s('s_wing')]], [c.applause + 6, [s('s_sing', E, 'sing')]], [c.ball, [s('s_wing')]], [E, [s('s_ball', E, 'sing')]]], { sight: 0.3 });
}
