/** Who is in the dam, and where each of them goes when the water comes. Everybody has a round for low water, one for 7 and one for 11. */
import type { Game } from '../../game';
import type { Npc, NpcDef, Stop } from '../../actors/npc';
import { DT } from '../../game';
import { BREACH, HOLDS, CELLS, CELL_TOP, LAKE_HIGH, Y, inLake, inWorks, type Mark } from './plan';
import type { Water } from './water';

type Band = 'dry' | 'low' | 'seven' | 'eleven';
const bandOf = (m: Mark): Band => (m === 0 ? 'dry' : m === 3 ? 'low' : m === 7 ? 'seven' : 'eleven');
const S = (p: Stop['p'], wait = 0, o: Partial<Stop> = {}): Stop => ({ p, wait, ...o });

export function people(g: Game, w: Water) {
  const v = g.vars, plans = new Map<string, Partial<Record<Band, Stop[]>>>();
  const man = (id: string, name: string, seed: number, plan: Partial<Record<Band, Stop[]>> & { low: Stop[] }, o: Partial<NpcDef> = {}) => { plans.set(id, plan); return g.npc({ id, name, radio: true, ...o, look: { outfit: 'soldier', seed, face: seed % 8, hair: seed % 5, hat: true, weapon: 'akms', torch: o.torch, ...o.look }, route: plan.low }); };
  const run = (r: Stop[]) => r.map((s, i) => (i === 0 ? { ...s, run: true } : s)), wet = (i: number, pose: Stop['pose'] = 'stand', wait = 30) => run([S('wet' + i, wait, { pose }), S('wet' + ((i + 3) % 6), 14, { pose: 'stand' })]);

  man('ibarra', 'Ibarra', 11, { low: [S('ibarra1', 14, { pose: 'lean' }), S('ibarra2', 12), S('ibarra3', 16, { pose: 'smoke' }), /* in from the rain, his back to the bridge: long enough that who waits for Soto to go still finds him there */ S('ibarra4', 34, { pose: 'smoke' })], seven: [S('ibarra1', 16, { pose: 'lean' }), S('ibarra2', 12), S('ibarra3', 16, { pose: 'smoke' })] }, { torch: true, start: 2 });
  man('soto', 'Soto', 23, { low: [S('soto1', 10), /* out of the din into the passage, a cigarette in the doorway, his eyes on the hall and his back to the footbridge */ S('soto2', 15, { pose: 'smoke' }), S('soto3', 12), S('soto4', 14, { pose: 'smoke' })], seven: run([S('soto7b', 14), S('soto7a', 12)]), eleven: wet(0, 'smoke') });
  man('vera', 'Vera', 37, { low: [S('vera1', 6), S('vera2', 9), S('vera3', 12, { pose: 'lean' }), /* a long smoke above the door from the footbridge: who comes in below her walks under her feet */ S('vera4', 16, { pose: 'smoke' }), S('vera5', 6)], eleven: wet(1) }, { torch: true }); // her lamp runs over the floor before her eyes do
  man('quiroz', 'Quiroz', 41, { low: [S('quiroz1', 6), S('quiroz2', 3), S('quiroz3', 6), S('quiroz4', 7)], eleven: wet(2) }, { torch: true });
  man('paz', 'Paz', 53, { low: [S('paz1', 24, { pose: 'operate' }), S('paz2', 12), S('paz1', 20, { pose: 'clipboard' }), S('paz3', 8, { pose: 'drink' })], eleven: wet(3) }, { look: { outfit: 'engineer', seed: 53, weapon: 'none' }, civilian: true, armed: false });
  man('nieto', 'Nieto', 67, { low: [S('nieto1', 34, { pose: 'lean' }), S('nieto2', 9, { pose: 'smoke' })], seven: run([S('nieto7', 30, { pose: 'lean' }), S('paz3', 8)]), eleven: wet(4, 'smoke') }, { torch: true });
  man('baltar', 'Baltar', 71, { dry: [S('baltar_c1', 7), S('baltar_c2', 7), S('baltar_r', 26, { pose: 'warm_hands' })], low: [S('baltar3', 12), S('baltar3b', 15, { pose: 'smoke' })], seven: run([S('baltar7b', 14), S('baltar7', 12)]), eleven: wet(5) }, { look: { outfit: 'soldier', seed: 71, weapon: 'mp5', build: 1.08 } });
  man('mora', 'Mora', 83, { low: [S('mora1', 16, { pose: 'operate' }), S('mora2', 16, { pose: 'smoke' }), S('mora1', 10), S('mora3', 13)] });
  man('cano', 'Cano', 97, { low: [S('cano1', 7), S('cano2', 9), S('cano3', 7), S('cano4', 9)] }, { torch: true });
  man('rivas', 'Rivas', 103, { low: [S('rivas1', 26), S('rivas2', 14, { pose: 'smoke' })] });

  // ---- the colonel and his shadow -------------------------------------------------------------
  const high = [S('ob_chair', 30, { pose: 'drink' }), S('ob_rail', 26, { pose: 'smoke' }), S('ob_drink', 9), S('ob_desk', 24)], down = [S('ob_altar', 9999, { pose: 'stand' })], /* the lake comes back: out through the breach, the nearest hole in the wall, and there it has him (drowned.ts) */ caught = [S([...BREACH], 9999, { run: true, yaw: -147 })];
  const obando = g.npc({ id: 'obando', name: 'Colonel Obando', look: { outfit: 'officer', seed: 131, face: 4, hair: 2, hat: true, weapon: 'none', build: 1.06 }, route: high, civilian: true, armed: false, radio: false, torch: true, speed: 1.2, hearing: 0.6 });
  const lh = [S('lu_salon', 30), S('lu_hall', 26, { pose: 'smoke' }), S('lu_salon', 10), S('lu_study', 24)], /* at the porch he looks at the stairs of the dam; then a cigarette on the lee side, and nobody watches the stairs */ ld = [S('lu_church', 14), S('lu_west', 24, { pose: 'smoke' })];
  const lujan = g.npc({ id: 'lujan', name: 'Luján', look: { outfit: 'suit', seed: 139, face: 6, hair: 1, weapon: 'uzi', build: 1.1 }, route: lh, radio: true, speed: 1.32 });

  // ---- five people in three cells ----------------------------------------------------------------
  const cap: Npc[] = []; const NAMES = ['Inés Robledo', 'Dr. Mena', 'Tomás Arce', 'Father Ruiz', 'Elena Paredes'];
  for (const [i, c] of CELLS.entries()) for (let k = 0; k < c.n; k++) { const n = cap.length, id = `pr${i}${k}`; cap.push(g.npc({ id, name: NAMES[n], look: { outfit: n === 3 ? 'priest' : n % 2 ? 'hostage_m' : 'hostage_f', seed: 200 + n * 7, weapon: 'none' }, route: [S(id, 9999, { pose: n % 2 ? 'sit' : 'stand' })], armed: false, passive: true, radio: false, loop: false, speed: 1.35 })); }
  const cellOf = (n: Npc) => +n.id[2], inCell = (n: Npc) => !n.dead && inWorks(n.pos.x, n.pos.y + 0.3, n.pos.z), safe = (n: Npc) => !n.dead && n.pos.x > 14.6;
  const wayOut = (n: Npc, i: number): Stop[] => [S([-19 + i * 1.1, 2, 8], 0.2), S('out1', 0, { run: true }), S('out2', 0, { run: true }), S('out3', 0, { run: true }), S([18.4 - i * 0.6, -0.9, 21.4 + (i % 2)], 0, { run: true }), S([21.6 - (i % 3) * 0.9, -0.9, 28.6 - Math.floor(i / 3) * 0.9], 9999, { pose: 'kneel' })];
  let set = ''; const set0 = (n: Npc, r: Stop[]) => { if (n.d.route === r) return; n.d.route = r; n.stop = 0; if (n.mode === 'routine') { const wary = n.wary; n.resume(); n.wary = Math.max(wary, 0.3); } };
  /** Give everybody the round that fits the water as it will be. */
  const rounds = () => {
    const m = bandOf(Math.max(v.goal as number, v.floor === undefined ? 0 : (v.floor as number) > 5 ? 7 : (v.floor as number) > 1.5 ? 3 : 0) as Mark), lakeLow = v.lakeGoal !== LAKE_HIGH; if (!obando.dead) { if (!lakeLow && inLake(obando.pos.x, obando.pos.y, obando.pos.z) && obando.pos.z < -11.5) v.caught = true; else if (lakeLow && (v.lake as number) < 6.2) v.caught = false; } const key = m + lakeLow + !!v.caught; if (key === set) return; const first = set === ''; set = key;
    for (const [id, p] of plans) { const n = g.get(id)!; if (n.dead) continue; const r: Stop[] = m === 'dry' ? p.dry ?? p.low! : m === 'low' ? p.low! : m === 'seven' ? p.seven ?? p.low! : p.eleven ?? p.seven ?? p.low!; if (first) { if (n.d.route !== r) { n.d.route = r; if (!g.time) n.stop = 0; } } else { set0(n, r); if (n.mode !== 'routine' && n.mode !== 'alert' && r !== p.low) n.resume(); } }
    /* he lights his own way down to the church: from the gatehouse one can follow him */ obando.d.torch = lakeLow; if (v.caught) obando.d.torch = true; else if (!lakeLow) obando.state.torchOn = false; if (v.caught) { obando.d.speed = 1.5; set0(obando, caught); if (!obando.dead && obando.mode !== 'routine') obando.resume(); } else { obando.d.speed = 1.2; if (!g.alarmed) set0(obando, lakeLow ? down : high); } if (!g.alarmed) { set0(lujan, lakeLow ? ld : lh); }
  };
  // ---- deep water -------------------------------------------------------------------------------------
  const wetT = new Map<Npc, number>(); let step = 0, goneT = 0;
  g.every(DT * 6, () => {
    rounds(); step++;
    // the colonel smokes alone: he goes out only when his shadow stands in the hall, and that one stays there until the cigarette is done
    const mine = lujan.d.route === lh && lujan.mode === 'routine' && !lujan.dead; if (mine && !obando.dead && obando.d.route === high && obando.stop === 0 && lujan.stop !== 1) obando.wait = Math.max(obando.wait, 1); goneT = obando.dead ? goneT + DT * 6 : 0;
    if (mine && lujan.stop === 1 && obando.stop <= 1 && goneT < 75) lujan.wait = Math.max(lujan.wait, 1.5);
    for (const n of g.npcs) { if (n.dead) { if (!n.hidden && w.surface(n.pos.x, n.pos.y + 0.3, n.pos.z) > n.pos.y + 0.6) n.hidden = true; continue; } const held = n === obando && !!v.caught, d = w.surface(n.pos.x, n.pos.y + 0.3, n.pos.z) - (held ? BREACH[1] : n.pos.y), t = d > 1.35 ? (wetT.get(n) ?? 0) + DT * 6 : 0; wetT.set(n, t); if (held) v.wet = t;
      if (d > 0.15 && n.state.speed > 0.5 && step % 7 === 0) { w.ring(n.pos.x, n.pos.z, 0.35); g.sound('water_wade', n.pos.clone().setY(n.pos.y + d), 0.5); }
      if (t > (n.d.passive ? 32 : held ? HOLDS : 7)) { if (n === obando) v.churchKill = true; /* the reason first: his death alone would say that I killed him */ if (n.d.passive && !g.over) g.fail(v.raised === 'control' ? `${(v.alarmReason as string | undefined) ?? ''} After the alarm the control room flooded the cells, and ${n.d.name} drowned. Any wheel that drains would have stopped it.`.trim() : `${n.d.name} drowned in the cells. You let the water rise over 4 metres while people were in there.`); n.die('fall'); n.hidden = true; } }
    // the colonel's church: he lights the candles when he gets there, the lake puts them out
    const lit = !!v.church, want = (v.lake as number) < 6.3 && !g.alarmed && (lit || !obando.dead && obando.pos.distanceTo(g.where('ob_altar')) < 1.2); if (lit !== want) { v.church = want; g.level.setLight('church', want, !want); }
    if (obando.dead && inLake(obando.pos.x, obando.pos.y, obando.pos.z)) v.churchKill = true;
  });
  // ---- the way out of the cells: one behind the other through the dry gallery, and only while nobody armed stands in it
  g.every(0.25, () => {
    if (v.out) return; const y = v.level as number; let left = 0;
    for (const [i, n] of cap.entries()) { if (n.dead) continue; if (safe(n)) continue; left++; if (!(v['open' + cellOf(n)])) continue;
      const guard = g.npcs.some((q) => q.hostile && !q.dead && q.pos.y < 3 && inWorks(q.pos.x, q.pos.y + 0.3, q.pos.z) && (q.pos.distanceTo(n.pos) < 13 || n.pos.x < -12)), stop = guard || y > 0.9 || (v.goal as number) > 0;
      if (stop) { if (n.d.route.length > 1 && !(n as Npc & { held?: boolean }).held) { (n as Npc & { held?: boolean }).held = true; const at: [number, number, number] = [n.pos.x, n.pos.y, n.pos.z], back = y > 0.9 || (v.goal as number) > 0; n.d.route = [back ? S([-20 + i * 1.2, 2, 8], 9999, { pose: 'cower', run: true }) : S(at, 9999, { pose: 'cower' })]; n.stop = 0; n.resume(); } }
      else if (n.d.route.length === 1) { (n as Npc & { held?: boolean }).held = false; const r = wayOut(n, i), k = n.pos.x > 10 ? (n.pos.z > 20 ? 4 : 3) : n.pos.y < 1 ? 2 : 0; n.d.route = r.slice(k); n.stop = 0; n.resume(); } }
    if (!left && cap.some((n) => !n.dead)) { v.out = true; g.complete('cells'); g.note('All five are out by the river. Nobody is left below, so the water may rise.'); }
  });
  /** Calls from the cells while the water climbs. */
  g.every(2.7, () => { const y = v.level as number; if (v.out || y < 2.6 || (w.rate <= 0 && y < 3.4)) return; const n = cap.find((q) => inCell(q)); if (!n) return; g.sound(Math.random() < 0.5 ? 'hostage_whimper' : 'door_locked', n.pos.clone().setY(n.pos.y + 1.3), y > CELL_TOP ? 1.3 : 0.9, { ref: 5 }); });
  g.on('alarm', () => { for (const n of [obando, lujan]) if (!n.dead && n.d.route !== down && n.d.route !== ld) { n.d.route = [n === obando ? S([-25, 12, -9.6], 9999, { pose: 'cower', run: true }) : S('lu_study', 9999, { run: true })]; n.stop = 0; } });
  /** The needle moves: the engineer sends his runner to look at that wheel. */
  const send = (at: string, tries = 24) => {
    const n = g.get('nieto')!, paz = g.get('paz')!, goal = v.goal as Mark; if (g.over || paz.dead || n.dead || g.alarmed || goal === 11 || n.mode === 'alert' || n.mode === 'search') return; const p = g.where(at); if (inWorks(p.x, p.y + 0.2, p.z) && p.y + 0.9 < Y[goal]) return;
    if (!g.level.nav.path(n.pos, p)) { if (tries) g.after(1, () => { if (v.goal === goal) send(at, tries - 1); }); return; }
    g.sound('radio_chatter', paz.pos.clone().setY(9.4), 0.7); n.investigate(p, 'odd', true);
  };
  /* from a checkpoint everybody stands at a stop of his round: it has to be the round that fits the water he was saved with, or the guards start under water and the five, long out by the river, sit in their cells again and drown there */
  if (g.restoring) { if (v.out) for (const [i, n] of cap.entries()) n.d.route = wayOut(n, i).slice(-1); rounds(); }
  return { obando, lujan, cap, inCell, send, rounds };
}
export type People = ReturnType<typeof people>;
