import * as THREE from 'three';
import { DT, type Game } from '../../game';
import { rng } from '../../core/rng';
import type { NpcDef, Stop, Npc } from '../../actors/npc';
import type { Machines } from './machines';
import { BELLS, L2, SAIL } from './plan';

type Leg = 'cabin' | 'gantry' | 'chapel';
export const PLACE: Record<string, string> = { cabin: 'the control cabin', gantry: 'the gantry over the boat', mess: 'the crew mess', chapel: 'the chapel corner', land: 'the landing square under the crane', brow: 'the brow' };
/** Where the Commodore is, and until when. */
export function timetable(order: Leg[]) {
  const out: { at: string; until: number }[] = [], ends = BELLS; let t = 0;
  order.forEach((k, i) => { const e = ends[i], n = e - t; if (k === 'cabin') out.push({ at: 'cabin', until: e }); if (k === 'gantry') out.push({ at: 'gantry', until: t + n * 0.5 }, { at: 'mess', until: e }); if (k === 'chapel') out.push({ at: 'chapel', until: t + n * 0.585 }, { at: 'land', until: e }); t = e; });
  return out;
}
export function people(g: Game, m: Machines) {
  const v = g.vars, X = g.skill.expert, clock = () => v.clock as number;
  if (!v.order) { const o: Leg[] = ['cabin', 'gantry', 'chapel']; if (X) for (let i = 2; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } v.order = o; }
  const tab = timetable(v.order as Leg[]), W = 9999;
  const S = (p: string, wait = 0, o: Partial<Stop> = {}): Stop => ({ p, wait, ...o });
  const guard = (id: string, name: string, seed: number, route: Stop[], o: Partial<NpcDef> = {}) => g.npc({ id, name, look: { outfit: 'winter', seed, face: seed % 8, hair: seed % 5, hat: true, weapon: 'aks74u', torch: o.torch, ...o.look }, radio: true, ...o, route });

  // ---- the Commodore and his shadow -------------------------------------------------------------------
  const POSE: Record<string, Stop['pose']> = { cabin: 'stand', gantry: 'lean', mess: 'sit', chapel: 'stand', land: 'clipboard', brow: 'stand' };
  /** He keeps his hours, but once he has come to the chapel he stays a while, however late the bell made him. */
  const leave = (i: number) => clock() >= tab[i].until && (tab[i].at !== 'chapel' || (v.prayed !== undefined && clock() >= Math.min((v.prayed as number) + 48, 632)));
  const vr: Stop[] = tab.map((q, i) => S('v_' + q.at, W, { pose: POSE[q.at], until: () => leave(i), on: () => { if (q.at === 'chapel') v.prayed ??= clock(); } })); vr.push(S('v_brow', W, { until: () => browT > 0 && clock() > browT + 21, on: () => { browT = clock(); } }), S('v_deck', W, { on: () => { if (!v.aboard) v.aboard = clock(); } })); let browT = 0;
  const varga = guard('varga', 'Commodore Varga', 31, vr, { look: { outfit: 'officer', seed: 31, face: 5, hair: 3, build: 1.06, hat: true, weapon: 'none' }, civilian: true, armed: false, tough: true, loop: false, hp: 6, hearing: 0.7, speed: 1.3 });
  const sr: Stop[] = tab.map((q, i) => S('s_' + q.at, W, { until: () => leave(i) || (v.scare !== undefined) })); sr.push(S('s_brow', W));
  const sorin = guard('sorin', 'Lieutenant Sorin', 17, sr, { look: { outfit: 'officer', seed: 17, face: 2, hair: 1, hat: true, weapon: 'skorpion' }, loop: false, speed: 1.36 });

  // somebody struck the bell early: straight to where this watch should find him
  let rung = (v.rung as number) ?? 0; g.every(0.1, () => { if (((v.rung as number) ?? 0) === rung) return; rung = v.rung as number; if (varga.dead || v.scare !== undefined) return; const i = tab.findIndex((q) => q.until > clock() + 1); for (const n of [varga, sorin]) if (i > n.stop && n.mode === 'routine') { n.stop = i; n.resume(); } });

  // ---- the watch -----------------------------------------------------------------------------------------
  guard('lund', 'Lund', 3, [S('lund1', 9, { pose: 'smoke' }), S('lund2', 5), S('lund3', 6), S('lund4', 9), S('lund3', 3), S('lund2', 6)]);
  guard('belov', 'Belov', 4, [S('belov1', 26), S('belov2', 15, { pose: 'warm_hands' })]);
  guard('dragan', 'Dragan', 5, [S('dragan3', 16), S('dragan2', 6), S('dragan1', 9), S('dragan2', 6)]);
  guard('ilic', 'Ilic', 6, [S('ilic1', 11), S('ilic2', 10)]);
  guard('oksa', 'Oksa', 7, [S('oksa1', 8), S('oksa2', 5), S('oksa3', 9), S('oksa2', 0), S('oksa4', 10)], { torch: true });
  guard('petar', 'Petar', 8, [S('petar1', 12), S('petar2', 7), S('petar3', 6)]);
  guard('bruno', 'Bruno', 9, [S('bruno1', 22, { pose: 'warm_hands' }), S('bruno2', 9, { pose: 'operate' }), S('bruno3', 10, { pose: 'smoke' })]);
  // ---- hands ----------------------------------------------------------------------------------------------
  const hand = (id: string, name: string, seed: number, outfit: NpcDef['look']['outfit'], route: Stop[], o: Partial<NpcDef> = {}) => g.npc({ id, name, look: { outfit, seed, face: seed % 8, hair: seed % 5, weapon: 'none' }, armed: false, civilian: true, radio: false, ...o, route });
  hand('yanko', 'Yanko', 11, 'engineer', [S('yanko', 16, { pose: 'operate' }), S('yanko2', 8, { pose: 'clipboard' }), S('yanko3', 10, { pose: 'smoke' })]);
  hand('toma', 'Toma', 12, 'engineer', [S('toma', 15, { pose: 'operate' }), S('toma2', 5, { pose: 'smoke' })], { hearing: 0.6 });
  hand('mirek', 'Mirek', 13, 'engineer', [S('mirek', W, { pose: 'operate' })], { hearing: 0.5, sight: 0.6 });
  hand('sava', 'Sava', 14, 'winter', [S('sava', W, { pose: 'sit' })]); hand('juro', 'Juro', 15, 'waiter', [S('juro', 18, { pose: 'operate' }), S('juro', 6)]);
  hand('harju', 'Dockmaster Harju', 16, 'officer', [S('harju', 24), S('harju2', 9, { pose: 'operate' })]);

  // ---- a scare: they run him to the duty office, sit on him, and then he boards --------------------------------
  const HOLD = X ? 45 : 75;
  const scare = (why: string) => {
    if (varga.dead || v.aboard || g.over) return; const first = v.scare === undefined; if (first) { v.scare = clock(); g.objective('second', 'They have Varga in the duty office, and he will not go near his round or the chapel again. He still has to walk to the brow to board: the torpedo hoist hangs over it.'); void why; }
    varga.mode = 'routine'; varga.sus = 0; varga.stop = 0; varga.resume(); const back = () => clock() > Math.max(v.scare as number, 0) + HOLD || clock() > SAIL - 62;
    varga.d.route = [S('v_safe', W, { run: true, until: back }), S('v_brow', W, { on: () => { browT = clock(); }, until: () => browT > 0 && clock() > browT + (X ? 13 : 18) }), S('v_deck', W, { on: () => { v.aboard ??= clock(); } })];
    sorin.d.route = [S('s_safe', W, { run: true, until: back }), S('s_brow', W)]; sorin.stop = 0;
  };
  if (v.scare !== undefined && !g.restoring) scare('');
  // a bullet past his ear is as good as a shout
  g.on('shot', () => { const o = g.cam.position.clone(), d = g.cam.getWorldDirection(new THREE.Vector3()), h = varga.head(new THREE.Vector3()).sub(o), a = h.dot(d); if (a > 0 && a < 45 && h.addScaledVector(d, -a).length() < 2.6) g.after(0.25, () => { if (!varga.dead && v.scare === undefined) { g.say(varga, 'guard_alert', 0.9); g.noise(varga.pos, 9, 'odd', varga); scare('near miss'); } }); });
  // ---- calls for help ----------------------------------------------------------------------------------------------
  g.on('panic', (x) => { const n = x as Npc; if (n === varga) { if (!v.scare) g.say(varga, 'guard_alert', 0.9); if (varga.seesPlayer) g.noise(varga.pos, 15, 'shout', varga); g.after(0, () => scare('panic')); return; } g.noise(n.pos, 9, 'shout', n); });
  g.on('fled', (x) => { const n = x as Npc; if (n !== varga) g.after(7, () => { if (!n.dead) g.alarm(`${n.d.name} reached a telephone.`, n.poi); }); });
  g.on('alarm', () => { g.sound('alarm_siren', new THREE.Vector3(0, 8, 0), 0.6); scare('alarm'); });

  // ---- death of the Commodore, and Sorin looking at his watch ---------------------------------------------------------
  let looked = false;
  const dead = () => { if (v.killed) return; v.killed = clock(); g.complete('kill'); if (g.isDone('kill')) g.objective('second', 'They have Varga in the duty office. He still has to walk to the brow to board.', { hidden: true }); g.objective('out', 'Get out: the outfall under her stern, or the escape trunk forward of the tower.'); };
  g.on('kill', (x) => { if (x === varga) dead(); });
  // an accident: his aide stands over it a moment, then goes to telephone the news
  const report = () => { if (sorin.dead) return; if (sorin.mode !== 'routine') { g.after(2, report); return; } sorin.d.route = [S('s_safe', W, { pose: 'phone' })]; sorin.stop = 0; sorin.resume(); };
  g.every(1, () => { if (varga.dead && v.acc_varga && !v.told && clock() > (v.killed as number) + 14) { v.told = true; report(); } }); if (v.told) report();
  g.every(0.5, () => {
    if (g.over) return; const t = clock();
    if (varga.dead) { const i = Math.min(varga.stop, tab.length - 1), due = Math.min(tab[i]?.until ?? 0, SAIL - 30) + 9; if (!looked && t > due && !sorin.dead && !v.acc_varga && v.scare === undefined) { looked = true; sorin.investigate(varga.pos.clone(), 'odd', true); } return; }
    if (v.aboard && t > (v.aboard as number) + 5) { varga.model.group.position.y = -50; varga.pos.y = -50; varga.d.passive = true; }
    if (t >= SAIL || (v.aboard && t > (v.aboard as number) + 11)) { g.sound('horn_sub', new THREE.Vector3(0, 5, 3), 1); g.fail(v.aboard ? 'She cast off with the Commodore and his codes aboard.' : 'Twelve minutes. She cast off, and Varga with her.'); }
  });
  // the last leg has to end at the brow at 11:15 whatever the order was
  g.after(0, () => { const last = tab.length - 1, p = g.level.nav.path(g.where('v_' + tab[last].at), g.where('v_brow')); if (p) { let d = 0; for (let i = 1; i < p.length; i++) d += p[i].distanceTo(p[i - 1]); tab[last].until = Math.min(660, 676 - d / 1.25); } });
  void DT; void L2; void m; return { varga, sorin, tab, scare };
}
