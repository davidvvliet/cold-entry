import * as THREE from 'three';
import { DT, type Game } from '../../game';
import { rng } from '../../core/rng';
import type { NpcDef, Stop, Npc } from '../../actors/npc';
import { because } from '../../cause';
import type { Machines } from './machines';
import { BELLS, L2, SAIL, STAND } from './plan';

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
  const varga = guard('varga', 'Commodore Varga', 31, vr, { look: { outfit: 'officer', seed: 31, face: 5, hair: 3, build: 1.06, hat: true, weapon: 'none' }, civilian: true, armed: false, tough: true, loop: false, hp: 6, plate: true, hearing: 0.7, speed: 1.3 });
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
  // A bullet past his ear is as good as a shout. In the chapel, seen from the crawlway, a miss has to be as plain as a hit: dust where it struck, he jerks round, looks, and runs out through the arch while every candle goes on burning; when the horn is done they are shouting out there.
  g.on('shot', () => {
    const o = g.cam.position.clone(), d = g.cam.getWorldDirection(new THREE.Vector3()), h = varga.head(new THREE.Vector3()).sub(o), a = h.dot(d); if (a <= 0 || a >= 45 || h.addScaledVector(d, -a).length() >= 2.6) return;
    const chapel = varga.pos.distanceTo(g.where('v_chapel')) < 1 && varga.mode === 'routine', b = g.view.boreWorld(g.cam).dir.clone(), hit = g.level.physics.ray('bullet', o, b, 60);
    if (chapel) g.after(0.1, () => { if (varga.dead || v.scare !== undefined) return; varga.model.flinch(Math.atan2(-b.x, -b.z) - varga.yaw); if (hit && hit.surface !== 'metal') { const at = hit.point.clone().addScaledVector(b, -0.06); for (let i = 0; i < 7; i++) g.fx.puff('smoke_puff', at, new THREE.Vector3((Math.random() - 0.5) * 0.9 - b.x * 0.5, 0.15 + Math.random() * 0.5, (Math.random() - 0.5) * 0.9 - b.z * 0.5), 0.12, 1.8, { op: 0.5, grow: 1.5, g: 0.4 }); } });
    g.after(chapel ? 0.6 : 0.25, () => { if (varga.dead || v.scare !== undefined) return; g.say(varga, 'guard_alert', 0.9); g.noise(varga.pos, 9, 'odd', varga); scare('near miss');
      if (chapel && m.horn) { const e = g.every(0.1, () => { if (m.horn) return; e.dead = true; if (!varga.dead && !g.over) { g.say(sorin.dead ? varga : sorin, 'guard_alert', 1); g.after(1.1, () => { if (!varga.dead && !g.over) g.say(varga, 'guard_alert', 0.8); }); } }); } });
  });
  // ---- calls for help ----------------------------------------------------------------------------------------------
  g.on('panic', (x) => { const n = x as Npc; if (n === varga) { if (!v.scare) g.say(varga, 'guard_alert', 0.9); if (varga.seesPlayer) g.noise(varga.pos, 15, 'shout', varga); g.after(0, () => scare('panic')); return; } g.noise(n.pos, 9, 'shout', n); });
  g.on('fled', (x) => { const n = x as Npc; if (n !== varga) g.after(7, () => { if (!n.dead) g.alarm(because(n, 'reached a telephone'), n.poi); }); });
  g.on('alarm', () => { g.siren('alarm_siren', [0, 8, 0], 0.6, 40); scare('alarm'); });

  // ---- death of the Commodore, and Sorin looking at his watch ---------------------------------------------------------
  let looked = false;
  const dead = () => { if (v.killed) return; v.killed = clock(); g.complete('kill'); if (g.isDone('kill')) g.objective('second', 'They have Varga in the duty office. He still has to walk to the brow to board.', { hidden: true }); g.objective('out', 'Get out: the outfall under her stern, or the escape trunk forward of the tower.'); };
  g.on('kill', (x) => { if (x === varga) dead(); });
  // Who has fired his only round under the horn hears nothing of it, so he has to see it. Shot from the crawlway he goes over backwards into the candle stand behind him: it falls, its candles go out,
  // the altar's still light the carpet he lies on, and when the horn is done his radio calls him and nobody answers.
  const L = g.level, up = L.dyn.stand, out = L.dyn.standout, foot = new THREE.Vector3(0.33, 0, 0.94).multiplyScalar(0.11), over = new THREE.Vector3(0.94, 0, -0.33), base = up.position.clone(), turned = up.quaternion.clone();
  /** Over the foot of its tripod, away from him: 0 upright, FLAT when the arms touch the floor. */ const FLAT = 1.46, tip = (a: number) => { for (const o of [up, out]) { o.quaternion.setFromAxisAngle(over, a); o.position.copy(foot).negate().applyQuaternion(o.quaternion).add(base).add(foot); o.quaternion.multiply(turned); o.updateMatrixWorld(true); } };
  const lie = () => { tip(FLAT); up.visible = false; out.visible = true; for (const q of L.dynBoxes.stand) q.on = false; L.setLight('h2', false); }; out.visible = false; if (v.stand) lie();
  g.on('kill', (x) => {
    if (x !== varga || g.restoring) return; const near = () => Math.min(...[varga.model.headPos(), varga.model.chestPos()].map((q) => Math.hypot(q.x - base.x, q.z - base.z))); let t = 0, a = -1;
    const go = g.every(DT, () => {
      if ((t += DT) > 2.5 && a < 0) { go.dead = true; return; } if (a < 0) { if (v.stand || near() > 0.42) return; v.stand = true; a = 0.06; t = 0; g.sound('knife_hit', base.clone().setY(1), 0.5); }
      a = 0.06 * Math.cosh(3.3 * t) + 0.9 * t; if (a < FLAT) { tip(a); return; } go.dead = true; lie();
      const end = base.clone().add(new THREE.Vector3(0.33, 0, 0.94).multiplyScalar(1.3)); g.sound('casing_metal', end, 1); g.sound('door_metal_close', end, 0.35, { rate: 1.7 }); for (let i = 0; i < 5; i++) g.fx.puff('smoke_puff', end.clone().add(new THREE.Vector3((i - 2) * 0.08, 0.12, 0)), new THREE.Vector3(0, 0.35 + i * 0.04, 0), 0.05, 2.2, { op: 0.35, grow: 1.4 });
    });
    for (const [s, gain] of [[4.6, 0.9], [7.8, 0.8]] as const) g.after(s, () => { if (g.over) return; const at = varga.model.chestPos(new THREE.Vector3()); g.sound('radio_squelch', at, gain, { bus: 'voice' }); g.sound('radio_chatter', at, gain * 0.8, { bus: 'voice', delay: 0.2 }); });
  });
  // an accident: his aide stands over it a moment, then goes to telephone the news
  const report = () => { if (sorin.dead) return; if (sorin.mode !== 'routine') { g.after(2, report); return; } sorin.d.route = [S('s_safe', W, { pose: 'phone' })]; sorin.stop = 0; sorin.resume(); };
  g.every(1, () => { if (varga.dead && v.acc_varga && !v.told && clock() > (v.killed as number) + 14) { v.told = true; report(); } }); if (v.told) report();
  g.every(0.5, () => {
    if (g.over) return; const t = clock();
    if (varga.dead) { const i = Math.min(varga.stop, tab.length - 1), due = Math.min(tab[i]?.until ?? 0, SAIL - 30) + 9; if (!looked && t > due && !sorin.dead && !v.acc_varga && v.scare === undefined) { looked = true; sorin.investigate(varga.pos.clone(), 'odd', true); } return; }
    if (v.aboard && t > (v.aboard as number) + 5) { varga.model.group.position.y = -50; varga.pos.y = -50; varga.d.passive = true; }
    if (t >= SAIL || (v.aboard && t > (v.aboard as number) + 11)) { g.sound('horn_sub', new THREE.Vector3(0, 5, 3), 1); g.fail(v.scare !== undefined ? `${(v.alarmReason as string | undefined) ?? 'Varga knew that somebody was after him.'} They kept him in the duty office until she was ready, and she cast off with him alive.` : 'Twelve minutes. Varga was still alive when the boat sailed, and she cast off with him and his codes.'); }
  });
  // the last leg has to end at the brow at 11:15 whatever the order was
  g.after(0, () => { const last = tab.length - 1, p = g.level.nav.path(g.where('v_' + tab[last].at), g.where('v_brow')); if (p) { let d = 0; for (let i = 1; i < p.length; i++) d += p[i].distanceTo(p[i - 1]); tab[last].until = Math.min(660, 676 - d / 1.25); } });
  void DT; void L2; void m; return { varga, sorin, tab, scare };
}
