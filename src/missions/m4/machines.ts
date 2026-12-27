import * as THREE from 'three';
import { DT, type Game } from '../../game';
import { G } from '../../core/psmaterial';
import { MeshBuilder } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import { dynBox } from '../../world/physics';
import type { Npc } from '../../actors/npc';
import { F, L1, L2, LAND, TORP, BELLS, SAIL, SPRING } from './plan';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const HORN = 4, WARN = 6;
/** Everything with a motor, a valve or a weight in it. */
export function machines(g: Game) {
  const v = g.vars, L = g.level, clock = () => v.clock as number, X = g.skill.expert;
  v.clock ??= 0; v.horns ??= X ? [330, 560] : [90, 200, 325, 440, 512, 566, 620, 685]; v.torp ??= 0; v.load ??= 0; v.craneZ ??= 20.4;
  /** Something heavy came down. They all look at the wreck: it tells them nothing about you, so it must not make them surer of you. */
  const cry = (p: THREE.Vector3, r: number) => { const was = g.npcs.map((n) => n.sus); g.noise(p, r, 'break'); g.after(0.06, () => g.npcs.forEach((n, i) => { if (!n.dead && !n.seesPlayer && n.mode !== 'alert') n.sus = Math.min(n.sus, Math.max(0.2, was[i])); })); };
  /** A weight came down here: whoever is under it dies of an accident, and nobody calls the guard for an accident. */
  const crush = (what: string, x: number, z: number, hx: number, hz: number) => {
    for (const n of g.npcs) if (!n.dead && n.pos.y < 1.2 && n.pos.y > -0.6 && Math.abs(n.pos.x - x) < hx && Math.abs(n.pos.z - z) < hz) { n.d.tag = 'ignore'; v['acc_' + n.id] = true; n.die('chest', 0); }
    const p = g.player; if (!p.dead && p.pos.y < 1.2 && p.pos.y > -0.6 && Math.abs(p.pos.x - x) < hx && Math.abs(p.pos.z - z) < hz) { p.dead = true; g.fail(`${what} came down on you. You were standing under it.`); }
  };
  const dust = (x: number, y: number, z: number, n: number) => { for (let i = 0; i < n; i++) g.fx.puff('smoke_puff', V(x + (Math.random() - 0.5) * 2, y + 0.3, z + (Math.random() - 0.5) * 4), V((Math.random() - 0.5) * 3, 0.6, (Math.random() - 0.5) * 3), 0.5, 1.8, { grow: 1.6, op: 0.4 }); };

  // ---- bells, horn, red lamp -------------------------------------------------------------------
  const BELL = V(-12.2, 1.85, -9.4), HORNP = V(0, 5.2, 3), LAMP = V(-4.6, SPRING + 1.5, 13.4); let struck = -1;
  const strike = (n: number) => { for (let i = 0; i < n; i++) g.after(Math.floor(i / 2) * 1.5 + (i % 2) * 0.45, () => g.sound('bell_church', BELL, 0.9)); };
  // Everything here runs by the bell. Strike it yourself and the whole pen moves on.
  const early = () => { const n = BELLS.find((b) => b > clock()); return n !== undefined && n - clock() > 12; }, ring = () => { const n = BELLS.find((b) => b > clock()); if (n === undefined) return; v.clock = n - 0.01; v.rang = true; v.rung = ((v.rung as number) ?? 0) + 1; const b = g.get('belov'); if (b && !b.dead) g.after(1.2, () => b.investigate(BELL.clone().setY(0), 'hear', true)); };
  g.interact({ id: 'bell', word: 'ring the bell', pos: BELL, r: 0.4, once: false, when: early, use: ring });
  // the divers have a push for it by their crawlway: the watch comes to look at the bell, not at the push
  g.interact({ id: 'loftpush', word: 'ring the bell', pos: V(-14.1, 5.7 + 1.45, -20.72), r: 0.34, once: false, sound: 'switch', noise: 1, when: early, use: ring });
  g.interact({ id: 'push', word: 'ring the bell', pos: V(-15.9, 1.45, 10.48), r: 0.34, once: false, sound: 'switch', noise: 1, when: early, use: ring });
  const spot = { pos: LAMP.clone(), dir: V(1, -0.4, 0), color: new THREE.Color(0, 0, 0), angle: 0.42, range: 34 }; let horn = -1, warn = -1, ang = 0;
  const lampG = toDynamic((() => { const m = new MeshBuilder(); m.cyl('painted_metal_grey', 0.13, 0.13, 0.07, [0, -0.1, 0], { seg: 10 }); m.cyl('painted_metal_red#glow1', 0.1, 0.09, 0.2, [0, 0.03, 0], { seg: 10 }); return m; })()); L.scene.add(lampG); lampG.position.copy(LAMP);
  const rays = toDynamic((() => { const m = new MeshBuilder(); for (const s of [0, Math.PI]) { m.push([0, 0, 0], [0, s, 0]); m.quad('light_cone#add#glow1#two#op0.5', [-0.1, 0.02, 0], [0.1, 0.02, 0], [1.9, -0.6, -8], [-1.9, -0.6, -8]); m.pop(); } return m; })()); L.scene.add(rays); rays.position.copy(LAMP); for (const q of rays.userData.mats) q.uniforms.uColor?.value.setRGB(1, 0.1, 0.05);

  // ---- noise that covers noise -----------------------------------------------------------------
  const st = { horn: false, warn: false, grind: false, steam: -99, BELL, crush, paneOpen: 0, fuse: null as ReturnType<Game['fuseBox']> | null, load: V(LAND.x, 0, 0) };
  g.masking = (p) => { let m = st.horn ? 1 : 0; const near = (x: number, y: number, z: number, r: number, k: number) => { const d = Math.hypot(p.x - x, (p.y - y) * 1.6, p.z - z); m = Math.max(m, k * Math.max(0, Math.min(1, 1.35 - d / r))); }; if (st.grind) near(-14.6, 1, -19, 11, 0.9); near(17.8, 1, 17, 7, 0.75); near(0, -2, 26.5, 9, 0.6); if (clock() - st.steam < 20) near(-11.8, L1, -10, 7, 0.7); return m; };

  // ---- the torpedo -----------------------------------------------------------------------------
  const torp = L.dyn.torp; let tv = 0, ty = TORP.y; const drop = (how: string) => { if (v.torp) return; v.torp = 1; g.sound('hoist_release', V(TORP.x, 5, TORP.z), 1); g.sound('chain_snap', V(TORP.x, 5, TORP.z), 0.8); cry(V(TORP.x, 5, TORP.z), 6); void how; };
  g.interact({ id: 'hoist', word: 'let the torpedo drop', pos: V(-8.46, L2 + 0.98, -8), r: 0.42, hold: 1.1, holdSound: 'valve_turn', use: () => drop('hand') });
  g.targets.push({ pos: V(TORP.x, 4.72, TORP.z), r: 0.15, on: true, hit: () => drop('shot') });
  const torpBox = dynBox([0.27, 0.27, 3.05], 'metal', { tag: 'torp', sight: false }); L.physics.boxes.push(torpBox);
  const torpAt = () => { if (torp) torp.position.set(TORP.x, ty - 0.27, TORP.z); torpBox.m.makeTranslation(TORP.x, ty, TORP.z); torpBox.inv.copy(torpBox.m).invert(); };
  if (v.torp === 2) ty = 0.28; torpAt();

  // ---- the crane and its load -------------------------------------------------------------------
  const crane = L.dyn.crane, hook = L.dyn.hook, load = L.dyn.load; let lv = 0, ly = 2.55, run: ReturnType<Game['sound']> | null = null, dir = -1, lit = 0;
  const loadBox = dynBox([0.8, 0.62, 0.8], 'wood', { tag: 'load' }); L.physics.boxes.push(loadBox); if (v.load === 2) ly = 0;
  const craneAt = () => { const z = v.craneZ as number; if (crane) crane.position.z = z; if (hook) { hook.position.z = z; hook.visible = true; } if (load) load.position.set(LAND.x, ly, v.load ? (v.loadZ as number) : z); loadBox.m.makeTranslation(LAND.x, ly + 0.62, v.load ? (v.loadZ as number) : z); loadBox.inv.copy(loadBox.m).invert(); LAMP.z = z - 0.9; lampG.position.copy(LAMP); rays.position.copy(LAMP); };
  const light = () => { for (const [q, y] of [[crane, SPRING + 0.4], [hook, 6], [load, ly + 0.8]] as [THREE.Group, number][]) if (q) L.lightObj(q, V(q === crane ? -6 : LAND.x + 1, y, q.position.z)); };
  const travel = (on: boolean) => { v.craneRun = on; if (on && !run) run = g.sound('crane_travel', V(-8, SPRING, v.craneZ as number), 0.8, { loop: true }); if (!on && run) { run.stop(0.3); run = null; } };
  g.interact({ id: 'crane_run', word: () => (v.craneRun ? 'stop the crane' : 'move the crane'), pos: V(-12.32, 1.3, 20.2), r: 0.3, once: false, sound: 'switch', noise: 1.2, use: () => travel(!v.craneRun) });
  g.interact({ id: 'crane_drop', word: 'drop the load', pos: V(-12.32, 1.3, 20.95), r: 0.3, hold: 0.7, holdSound: 'valve_turn', when: () => !v.load, use: () => { v.load = 1; v.loadZ = v.craneZ; travel(false); g.sound('hoist_release', V(LAND.x, 5, v.craneZ as number), 1); } });
  craneAt(); light(); v.craneRun = false;

  // ---- steam on the west catwalk -----------------------------------------------------------------
  const fogBox = dynBox([0.7, 1.4, 3.6], 'fabric', { bullet: false, move: false, on: false, tag: 'steam' }); fogBox.m.makeTranslation(-11.8, L1 + 1.4, -10); fogBox.inv.copy(fogBox.m).invert(); L.physics.boxes.push(fogBox); let puff = 0;
  g.interact({ id: 'steam', word: 'blow steam', pos: V(-12.3, L1 + 1.15, -10.4), r: 0.32, once: false, hold: 0.8, holdSound: 'valve_turn', when: () => clock() - st.steam > 45, use: () => { st.steam = clock(); g.sound('steam_burst', V(-12, L1 + 1.4, -10), 1); cry(V(-12, L1 + 1.4, -10), 7); } });

  // ---- cabin heating: they open the window ---------------------------------------------------------
  const pane = L.dyn.pane, paneBox = L.dynBoxes.pane?.[0]; const paneAt = () => { if (pane) { pane.position.z = -3.89 - st.paneOpen * 1.86; pane.position.x = 7.275 + st.paneOpen * 0.05; pane.updateMatrixWorld(true); if (paneBox) { paneBox.m.makeTranslation(pane.position.x, 4.45, pane.position.z); paneBox.inv.copy(paneBox.m).invert(); } } };
  if (v.window) st.paneOpen = 1; paneAt();
  g.interact({ id: 'heating', word: 'turn the cabin heating up', pos: V(13.12, 1.25, 10.4), r: 0.36, hold: 1.4, holdSound: 'valve_turn', use: () => { v.heat = clock(); g.sound('steam_burst', V(13.2, 2.4, 10.4), 0.12); if (g.isDone('kill')) return; g.tell('Heating to the control cabin: full on. Give them half a minute.'); } });
  // ---- pump room: hold the sluice back a turn ---------------------------------------------------------
  g.interact({ id: 'sluice', word: 'turn the sluice back', pos: V(-2.35, -2.5, -33.2), r: 0.4, hold: 1.6, holdSound: 'valve_turn', use: () => { v.sluice = true; g.tell('Sluice wheel turned back. The water will come up a good minute later than they think.'); } });
  // ---- torpedo store: a loaded trolley, a slope and a chock ---------------------------------------------
  const cart = L.dyn.cart; let cv = 0, cz = v.cart ? -14.1 : -21.9; const cartBase = (L.dynBoxes.cart ?? []).map((q) => q.m.clone()); const cartAt = () => { if (!cart) return; cart.position.z = cz; (L.dynBoxes.cart ?? []).forEach((q, i) => { q.m.copy(cartBase[i]); q.m.elements[14] += cz + 21.9; q.inv.copy(q.m).invert(); }); }; cartAt();
  g.interact({ id: 'chock', word: 'pull the chock away', pos: V(16.23, 0.25, -18.55), r: 0.45, when: () => !v.cart, use: () => { v.cart = 1; g.sound('chain_snap', V(16.2, 0.3, -18.6), 0.35); cart0 = clock(); } }); let cart0 = -1;
  // ---- vault breaker -----------------------------------------------------------------------------
  st.fuse = g.fuseBox('vaultfuse', [20.78, 1.45, 13.2], 'vault', { hold: 1.2, onCut: (how) => { v.dark = clock(); if (how === 'shot') v.dark = 1e9; const b = g.get('bruno'); if (b && !b.dead) g.after(3, () => b.investigate(V(20, 0, 13.2), 'odd', true)); } });

  // ---- ladders in the dock ------------------------------------------------------------------------
  for (const [id, x, z] of [['ladder_w', -5.4, -20.6], ['ladder_e', 5.4, 13.4], ['ladder_w2', -5.4, 22.4]] as [string, number, number][]) { const s = Math.sign(x), i = g.interact({ id, word: 'climb up', pos: V(x, -1, z), r: 0.55, once: false, when: () => !g.player.mantle, use: () => { const p = g.player; g.input.crouchOn = true; g.sound('metal_step_above', V(x, -1, z), 0.6); g.noise(p.pos.clone(), 3.5, 'step'); p.mantle = { from: p.pos.clone(), to: V(s * 6.15, 0.02, z), t: 0, dur: 0.6 + Math.max(0, -p.pos.y) * 0.55 }; } }); g.every(0.1, () => { i.pos.y = Math.max(-4, Math.min(-0.25, g.player.pos.y + 1.2)); }); }

  g.interact({ id: 'well', word: 'climb out', pos: V(-14.8, -1.2, 6), r: 0.6, once: false, when: () => !g.player.mantle && g.player.pos.y < -0.6 && g.player.pos.x < -13.4, use: () => { const p = g.player; g.input.crouchOn = true; g.sound('metal_step_above', V(-14.9, -1, 6), 0.5); g.noise(p.pos.clone(), 2.5, 'step'); p.mantle = { from: p.pos.clone(), to: V(-15.4, 0.02, 6), t: 0, dur: 0.6 + Math.max(0, -p.pos.y) * 0.55 }; } });

  // ---- every tick -----------------------------------------------------------------------------------
  let weld = 0, spark = 0, sway = 0;
  g.every(DT, () => {
    const t0 = clock(), t = (v.clock = t0 + DT);
    BELLS.forEach((b, i) => { if (t0 < b && t >= b && struck !== i) { struck = i; strike([4, 8, 6][i]); } });
    for (const h of v.horns as number[]) { if (t0 < h - WARN && t >= h - WARN) { warn = t; g.sound('switch', LAMP, 1); } if (t0 < h && t >= h) { horn = t; g.sound('horn_sub', HORNP, 1); } }
    st.warn = t - warn < WARN + HORN && warn >= 0; st.horn = horn >= 0 && t - horn < HORN; ang += DT * 5.2;
    if (st.warn) { spot.pos.copy(LAMP).setY(LAMP.y - 0.1); spot.dir.set(Math.sin(ang), -0.42, Math.cos(ang)).normalize(); spot.color.setRGB(3.4, 0.16, 0.06); if (!g.extraSpots.includes(spot)) g.extraSpots.push(spot); rays.rotation.y = ang + Math.PI; } else if (g.extraSpots.length) g.extraSpots.length = 0;
    lampG.visible = true; rays.visible = st.warn; for (const q of lampG.userData.mats) if (q.uniforms.uGlow) q.uniforms.uGlow.value = st.warn ? 1 : 0;
    // torpedo
    if (v.torp === 1) { tv += 9.8 * DT; ty -= tv * DT; if (ty <= 0.28) { ty = 0.28; v.torp = 2; g.sound('torpedo_crash', V(TORP.x, 0.3, TORP.z), 1); dust(TORP.x, 0, TORP.z, 12); crush('The torpedo', TORP.x, TORP.z, 0.75, 3.3); cry(V(TORP.x, 0.4, TORP.z), 48); } torpAt(); if (torp) L.lightObj(torp, V(TORP.x - 0.6, ty + 0.3, TORP.z)); }
    // trolley: ten slow seconds, then the buffers
    if (cart0 >= 0 && v.cart === 1 && t > cart0 + 4) { cv = Math.min(2.4, cv + DT * 0.55); cz += cv * DT; if (cz >= -14.1) { cz = -14.1; v.cart = 2; g.sound('torpedo_crash', V(16.2, 0.4, -11.5), 0.6); cry(V(14.6, 0.4, -17.3), 30); const o = g.get('oksa'); if (o) { o.d.route = o.d.route.filter((r) => r.p !== 'oksa3'); o.stop = 0; } } cartAt(); if (cart) L.lightObj(cart, V(15.4, 1, cz)); }
    // crane
    if (v.craneRun) { let z = (v.craneZ as number) + dir * DT * 1.15; if (z < 8) { z = 8; dir = 1; travel(false); } if (z > 22.6) { z = 22.6; dir = -1; travel(false); } v.craneZ = z; run?.setPos?.(V(-8, SPRING, z)); if (--lit < 0) { lit = 40; light(); } }
    if (v.load === 1) { lv += 9.8 * DT; ly -= lv * DT; if (ly <= 0) { ly = 0; v.load = 2; g.sound('torpedo_crash', V(LAND.x, 0.3, v.loadZ as number), 0.9); dust(LAND.x, 0, v.loadZ as number, 10); crush('The load of the crane', LAND.x, v.loadZ as number, 1.0, 1.0); cry(V(LAND.x, 0.4, v.loadZ as number), 42); } light(); }
    sway += DT; if (load && !v.load) load.rotation.z = Math.sin(sway * 1.3) * (v.craneRun ? 0.02 : 0.006); craneAt();
    // steam
    const s = t - st.steam; fogBox.on = s > 0.8 && s < 20; if (s < 20 && s >= 0 && (puff -= DT) < 0) { puff = 0.13; g.fx.puff('smoke_puff', V(-12.2 + Math.random() * 0.8, L1 + 0.5 + Math.random() * 1.2, -13 + Math.random() * 6), V(0.5, 0.35, (Math.random() - 0.5) * 1.4), 0.9, 2.6, { grow: 0.9, op: 0.5 }); }
    // the window
    if (v.heat !== undefined && !v.window && t > (v.heat as number) + 30) { const h = g.get('harju'); if (h && !h.dead && h.mode === 'routine') { v.window = true; g.sound('door_metal_open', V(7.3, 4.4, -4), 0.5); g.noise(V(7.3, 4.4, -4), 4, 'odd', h); } }
    if (v.window && st.paneOpen < 1) { st.paneOpen = Math.min(1, st.paneOpen + DT / 1.8); paneAt(); }
    // somebody resets the breaker
    if (st.fuse!.cut && !st.fuse!.dead && t > (v.dark as number) + 45) { const b = g.get('bruno'); if (b && !b.dead) st.fuse!.restore(); }
    // welding flashes
    const m = g.get('mirek'), on = m && !m.dead && m.mode === 'routine' && (t % 17) < 9.5; weld += DT; const f = on ? (Math.sin(weld * 61) + Math.sin(weld * 97) > -0.5 ? 0.55 + Math.random() * 0.5 : 0.12) : 0; G.uFlash.value.setRGB(f, f, f);
    if (on && (spark -= DT) < 0) { spark = 0.16; if (g.player.pos.distanceTo(m.pos) < 24) { g.fx.puff('spark', V(-20.6, 1, -9.6), V((Math.random() - 0.5) * 3, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 3), 0.04, 0.5, { add: true, glow: 1, op: 1, g: 9, grow: 0 }); if (Math.random() < 0.3) g.sound('power_arc', V(-20.6, 1, -9.6), 0.5); } }
    const to = g.get('toma'); const gr = !!to && !to.dead && to.mode === 'routine' && to.state.pose === 'operate'; if (gr !== st.grind) { st.grind = gr; if (gr) grind = g.sound('grinder', V(-14.6, 1.1, -19.4), 0.9, { loop: true }); else { grind?.stop(0.3); grind = null; } }
  });
  let grind: ReturnType<Game['sound']> | null = null;
  void F; void SAIL; return st;
}
export type Machines = ReturnType<typeof machines>;
export type { Npc };
