/** Wheels, levers, gauges, doors and the way out: everything a hand or the water can change. State lives in g.vars. */
import * as THREE from 'three';
import { castOff } from './end';
import { DT, type Game } from '../../game';
import { CELLS, GATES, LAKE_HIGH, LAKE_LOW, LAUNCH, OUTLET, RATE, WHEELS, Y, type Mark, type WheelId } from './plan';
import type { Water } from './water';
import type { People } from './people';
import { WORKS } from './lamps';

export function rules(g: Game, w: Water, pp: People) {
  const v = g.vars, L = g.level, cells = () => pp.cap.some((n) => pp.inCell(n));
  const target = (a: Mark, b: Mark): Mark => { const now = v.goal as Mark; return now === a ? b : now === b ? a : now > b ? b : a; };
  const floorOf = () => (v.floor as number) ?? 0;
  /** The level goes to this mark. `by`: the wheel, or the control room. */
  const setGoal = (m: Mark, by: WheelId | 'control' | 'rain') => {
    const up = Y[m] > (v.level as number); v.goal = m; if (up) v.raised = by; pp.rounds(); g.sound('valve_turn', undefined, 0.5); g.sound('metal_groan', [0, 2, 0], 1, { ref: 14 }); roar();
    if (by !== 'control' && by !== 'rain') { const seen = up ? 5 : 4; g.after(seen, () => { if (!g.over && v.goal === m) pp.send(by === 'river' || by === 'foot' ? 'look_foot' : by === 'lower' ? 'look_lower' : 'look_upper'); }); }
    if (Y[m] > 6 && !v.gen) g.after(1, () => { if (!g.over && (v.goal as number) >= 7) for (const p of [[1, 9, 12], [-10.8, 9, 5]] as const) g.siren('alarm_bell', [...p], 0.5, 7, { ref: 5 }); });
  };
  /** Water in the pipes: heard all over the works while it moves. */
  let roaring = false; const beds: { stop: () => void }[] = [];
  const roar = () => { if (roaring) return; roaring = true; for (const [n, p, k, r] of [['amb_rain_heavy', [5.4, 5.4, 2.4], 1.4, 0.55], ['amb_rain_heavy', [10.2, 2.6, -1.9], 1.4, 0.5], ['amb_pen', undefined, 0.9, 0.7]] as const) beds.push(g.loop(n, p ? [...p] : undefined, k, { r: p ? 30 : undefined, ref: 6, rate: r })); };
  const quiet = () => { if (!roaring) return; roaring = false; for (const q of beds.splice(0)) q.stop(); g.sound('metal_groan', [2, 6, 8], 0.8, { ref: 10 }); };

  for (const q of WHEELS) {
    let asked = -99;
    g.interact({ id: 'wheel_' + q.id, pos: q.pos, r: 0.5, once: false, hold: 1.8, holdSound: 'valve_turn', noise: 3.5, los: false,
      word: () => { const t = target(q.a, q.b); return t > (v.goal as number) ? `turn: fill to ${t} m` : `turn: drain to ${t} m`; },
      tick: (f) => { const r = L.dyn['rim_' + q.id]; if (r) r.rotateZ(DT * 5 * (target(q.a, q.b) > (v.goal as number) ? -1 : 1)); void f; },
      use: () => { const t = target(q.a, q.b);
        if (t > (v.goal as number) && cells() && (t >= 7 || pp.cap.some((n) => n.pos.y < 1.5 && pp.inCell(n))) && g.time - asked > 25) { asked = g.time; for (let i = 0; i < 3; i++) g.after(i * 0.7, () => g.sound('hostage_whimper', [-14, 3, 7], 1.2, { ref: 9 })); g.tell(t >= 7 ? 'Stop. There are people in the cells, and over 4 metres the cells fill to the roof. Turn the wheel again only if I mean it.' : 'Stop. The prisoners are still in the drain gallery. Turn the wheel again only if I mean it.'); return; }
        setGoal(t, q.id); } });
  }

  // ---- cells: water leans on the doors, a bolt does the rest
  for (const [i, c] of CELLS.entries()) { const d = g.door(c.id); g.interact({ id: c.id, pos: [c.x + 0.36, 3.05, c.z + 0.16], r: 0.5, once: false, hold: 0.7, holdSound: 'lock_pick', when: () => !v['open' + i], word: () => ((v.level as number) > 2.25 ? 'held shut by the water' : 'draw the bolt'),
    use: () => { if ((v.level as number) > 2.25) { g.sound('door_locked', [c.x, 3, c.z], 0.8); g.tell('The water stands against the cell doors. It has to go down to 0 before they open.'); return; } v['open' + i] = true; d.locked = false; g.openDoor(d, true); if (CELLS.every((_, k) => v['open' + k])) g.tell('All three are open. They will go down the stairs and out through the drain gallery, if nobody is in their way.'); } }); if (v['open' + i]) d.locked = false; }

  g.on('door', (x) => { const d = x as { d: { id: string; pos: [number, number, number] }; locked: boolean }; if (!d.locked || Math.hypot(d.d.pos[0] - g.player.pos.x, d.d.pos[1] - g.player.pos.y, d.d.pos[2] - g.player.pos.z) > 2.6 /* the men shut doors too */) return; if (d.d.id === 'bridge') g.tell('The water holds this door shut.'); else if (d.d.id.startsWith('cell')) g.tell((v.level as number) > 2.25 ? 'The water stands against the cell doors. It has to go down to 0 before they open.' : 'Bolted. The bolt has to be drawn first.'); });

  // ---- outfall flap, door to the bridge, generator, needles
  const flap = L.dyn.flap, flapBox = L.dynBoxes.flap, needles = [0, 1, 2, 3].map((i) => L.dyn['needle' + i]); let fl = (v.level as number) < 0.4 ? 1 : 0, still = 0;
  g.every(DT, () => {
    const y = v.level as number, open = y < 0.35 && v.goal === 0 && floorOf() < 0.5, was = fl; fl += Math.max(-DT * 0.8, Math.min(DT * 0.4, (open ? 1 : 0) - fl)); if (flap) { flap.rotation.set(0, Math.PI / 2, 0); flap.position.set(14.7, 0, 21.4); const a = fl * 1.35; flap.position.set(14.7 + Math.sin(a) * 2.4, 2.4 - Math.cos(a) * 2.4, 21.4); flap.rotateX(-a); }
    for (const b of flapBox ?? []) b.on = fl < 0.6; if (was === 1 && fl < 1) g.sound('door_metal_close', [14.7, 1.5, 21.4], 1.2, { ref: 5 }); if (was === 0 && fl > 0) g.sound('metal_groan', [14.7, 1.5, 21.4], 1, { ref: 5 });
    if (w.rate) { still = 0; roar(); } else if ((still += DT) > 0.8) quiet();
    const lim = g.door('bridge'); if (y > 3.6 && !lim.locked) { if (lim.target > 0.5) g.closeDoor(lim); else if (lim.angle < 0.02) lim.locked = true; } else if (y < 3.3 && lim.locked) lim.locked = false;
    for (const [i, q] of [[0, (v.lake as number) / 12], [1, y / 12], [2, Math.min(1, y / 4)], [3, v.gen ? 0 : 0.62 + Math.sin(g.time * 3) * 0.01]]) if (needles[i]) needles[i].rotation.z = 2.2 - q * 4.4;
    if (y > 3.9 && !v.gen) { v.gen = true; g.sound('power_down', [0.6, 3, 12], 1.4, { ref: 9 }); g.sound('steam_burst', [0.6, 3, 12], 1.2, { ref: 8 }); g.after(1.1, () => { dark(); g.sound('breaker_down', [-4.6, 5, 5.6], 1); }); gen?.stop(); }
  });
  const dark = () => { for (const k of WORKS) L.setLight(k, false, true); L.setLight('battery', true); if (L.dyn.glow) L.dyn.glow.visible = false; };
  if (v.gen) dark(); const gen = v.gen ? null : g.loop('amb_generator', [0.6, 3, 12], 1.5, { r: 30, ref: 6 });
  const mask = (p: THREE.Vector3) => { let m = 0; if (w.under) m = 1; if (!v.gen && p.y > 1 && p.y < 11.5 && p.x > -8.2 && p.x < 9.6 && p.z > 4.9 && p.z < 19.6) m = Math.max(m, 0.62); if (w.rate && p.y < 12 && p.x > -24 && p.x < 14.9 && p.z > -3.2) m = Math.max(m, 0.6); if ((L.space(p) as string) === 'outdoor') m = Math.max(m, 0.34); return m; };
  g.masking = mask;

  // ---- gatehouse: the lake, the gates
  g.interact({ id: 'lake', pos: [OUTLET[0] + 0.3, OUTLET[1] + 0.35, OUTLET[2] + 0.2], r: 0.55, once: false, hold: 1.4, holdSound: 'chain_hoist', noise: 4, los: false, word: () => (v.lakeGoal === LAKE_HIGH ? 'open the bottom outlet: lake down to 5 m' : 'close the bottom outlet: lake up to 11 m'), use: () => { v.lakeGoal = v.lakeGoal === LAKE_HIGH ? LAKE_LOW : LAKE_HIGH; pp.rounds(); g.sound('metal_groan', [6, 6, -5], 1.2, { ref: 14 }); if (v.lakeGoal === LAKE_LOW && !v.saidLake) { v.saidLake = true; g.tell('The lake runs out through the bottom outlet. The old church will stand on dry ground, and the colonel was christened in it.'); } } });
  g.interact({ id: 'gates', pos: [GATES[0] + 0.3, GATES[1] + 0.35, GATES[2] + 0.2], r: 0.55, once: false, hold: 1.6, holdSound: 'chain_hoist', los: false, when: () => !v.gates, word: () => (!g.isDone('kill') || !v.out ? 'the gates: not yet' : (v.lake as number) < 9 ? 'the gates: the lake is too low' : 'open the gates'), use: () => {
    if (!g.isDone('kill') || !v.out) { g.tell('Everybody hears the gates. First the prisoners and the colonel.'); return; } if ((v.lake as number) < 9) { g.note('There is no water behind the gates. Close the bottom outlet and let the lake rise.'); return; }
    v.gates = 0.01; g.complete('gates'); g.sound('metal_groan', [19, 9, -2.4], 1.4, { ref: 12 }); g.loop('amb_rain_heavy', [19, 8.5, 0], 1.6, { r: 40, ref: 8, rate: 0.6 }); g.noise(new THREE.Vector3(19, 9, -2), 30, 'odd'); g.note('The gates are open. The launch floats. Down the catwalk stairs and aboard.'); const i = g.get('ibarra')!; g.after(0.3, () => { if (!i.dead && i.mode !== 'alert') { i.d.route = [{ p: i.pos.toArray() as [number, number, number], wait: 9999, yaw: 180 }]; i.stop = 0; i.resume(); g.say(i, 'guard_notice', 1); } }); g.after(2.6, () => { if (i.dead || i.mode === 'alert' || i.pos.x < 14.9) return; g.say(i, 'guard_pain', 0.7); i.d.route = [{ p: 'ibarra2', wait: 9999, pose: 'cower', run: true }]; i.stop = 0; i.resume(); }); /* he stands on the footbridge under the spillway: he runs for the bank and holds on */ } });
  const boat = L.dyn.launch, gate = [L.dyn.gate0, L.dyn.gate1];
  g.every(DT, () => { const q = v.gates as number; if (!q) return; for (const m of gate) if (m) m.position.y = 8 + Math.min(1, q / 0.95) * 2.4; if (boat && !v.cast) { boat.position.y = LAUNCH[1] + Math.max(0, q - 0.3); boat.rotation.z = Math.sin(g.time * 1.7) * 0.03 * q; } });
  g.interact({ id: 'launch', pos: [LAUNCH[0] - 0.8, LAUNCH[1] + 1.0, LAUNCH[2] + 0.2], r: 1.3, once: false, hold: 0.8, los: false, when: () => !g.done, word: () => ((v.gates as number) > 0.6 ? 'cast off' : 'the launch lies dry'), use: () => { if ((v.gates as number) > 0.6) castOff(g, 'Down the spillway with the flood.'); else g.note('She lies dry on the apron. The gates have to be open, and the levers for that are in the gatehouse.'); } });

  // ---- alarm: while there are people in the cells the control room uses the water
  g.on('alarm', () => { if (v.out) return; g.after(20, () => { if (g.over || v.out || g.get('paz')!.dead || (v.level as number) > 7) return; setGoal(7, 'control'); v.flooded = true; g.note('The control room is flooding the cells. At 4 metres they fill. A wheel can bring the water down again.'); }); });

  // ---- Expert: the rain. The lowest ways close one after another
  /* the five walk out through the gallery and do not go into a metre of water: once the drains have lost, nobody comes out any more. It has to be said and to end there, or he plays on in a mission that cannot be won */ if (g.skill.expert) g.every(0.5, () => { if (!v.out && !g.over && ((v.floor as number) ?? 0) >= 1 && (v.level as number) > 0.9) g.fail('The rain has closed the drain gallery. The prisoners were still inside, and there is no other way out for them.'); });
  if (g.skill.expert) g.every(1, () => { const t = g.time, f = t < 240 ? 0 : t < 420 ? 1 : t < 660 ? 3 : 7.2; if (f !== ((v.floor as number) ?? 0)) { v.floor = f; g.sound('thunder_far', undefined, 1); g.note(f === 1 ? 'The rain is winning. The drains no longer keep the gallery below 1 metre.' : f === 3 ? 'The water will not go below 3 metres any more.' : 'The water will not go below 7 metres any more.'); } });
  return { setGoal, secondsTo: (m: Mark) => Math.abs(Y[m] - (v.level as number)) / RATE };
}
export type Rules = ReturnType<typeof rules>;
