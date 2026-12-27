import * as THREE from 'three';
import type { Game } from '../src/game';
import type { Bot } from '../src/bot';
import type { Npc } from '../src/actors/npc';
import { DT } from '../src/game';
import { WORK } from '../src/weapon/longgun';
// CE_OLDHARM=1: the shotgun as it was until 26 December 2026, to compare with
if (process.env.CE_OLDHARM) Object.assign(WORK.ferrant.pellets!, { harm: [[12, 0.36]], through: 0, stun: [0, 0] });

/**
 * A robot that does not sneak: it walks to the nearest armed man it can reach and shoots whoever it sees, until all are dead, it is dead, or 420 s are over.
 *   npx tsx tools/sim.ts <mission> --bot storm --gun shotgun|pistol [--expert|--normal] [--seed n]
 * It never plays the mission's aims, so `cleared` (every armed man it can reach is dead) is the best that shooting can bring, not a win.
 * The same robot with either gun, `--shake 0.018` for the aim of a person (scatter in radians, new for every shot): a third of a second to take in what it sees, then aim and fire; the shotgun at the chest within 14 m, the pistol at the head within 20 m.
 */
export function* bot(g: Game, b: Bot): Generator<unknown, void, unknown> {
  const arg = process.argv, want = arg.includes('--gun') ? arg[arg.indexOf('--gun') + 1] : 'shotgun'; if (!['shotgun', 'pistol'].includes(want)) throw new Error('--gun shotgun|pistol');
  const q = b as unknown as { face(p: THREE.Vector3): number; yawGoal: number; pitchGoal: number }, tp = new THREE.Vector3(), eye = new THREE.Vector3(), given = new Set<Npc>(); const shake = arg.includes('--shake') ? +arg[arg.indexOf('--shake') + 1] : 0; let ex = 0, ey = 0; /* from dice of its own, so that the evening stays the same */ let own = +(arg.includes('--seed') ? arg[arg.indexOf('--seed') + 1] : 1) * 7919 + 17; const die = () => { own = (Math.imul(own, 1103515245) + 12345) & 0x7fffffff; return (own >>> 8) / 8388608; }, miss = () => { const l = Math.sqrt(-2 * Math.log(1 - die() * 0.999)) * shake, a = die() * Math.PI * 2; ex = Math.cos(a) * l; ey = Math.sin(a) * l; };
  const win = arg.includes('--win'), him = win ? g.get('sarkany')! : null, heard = () => win && (g.vars as { goals?: { shot?: number } }).goals?.shot !== undefined; const men = () => g.npcs.filter((n) => n.alive && !n.d.passive && (n.hostile || n === him)), total = men().length, dead = () => g.npcs.filter((n) => n.dead && n.hostile).length;
  const part = (n: Npc, head: boolean) => (head ? n.model.headPos(tp) : n.model.chestPos(tp)), sees = (n: Npc, r: number) => n.pos.distanceTo(g.player.pos) < r && [true, false].some((h) => g.level.physics.clear('bullet', g.player.head(eye), part(n, h)));
  const near = (r: number) => men().filter((n) => sees(n, r)).sort((x, y) => x.pos.distanceTo(g.player.pos) - y.pos.distanceTo(g.player.pos))[0] as Npc | undefined;
  const long = () => g.view.weapon === 'long', S = { gun: want, men: total, killsBeforeAlarm: -1, alarmAt: 0, firstShotAt: 0, stirredBefore: 0, stirredAfter: 0, shells: 0, bullets: 0, shellKills: 0, shellMiss: 0, bulletKills: 0, bulletMiss: 0, double: 0, dryAt: 0, trouble: '', out: '', apart: 0, open: 0, start: [] as number[] }; (globalThis as unknown as { botSays: unknown }).botSays = S;
  /* a door that sticks or a wait that runs out is no end for this one */ let bad: string | null = null; Object.defineProperty(b, 'failed', { configurable: true, get: () => null, set: (v: string | null) => { if (v) { bad = v; S.trouble = v.slice(0, 90); } } });
  const stirred = () => men().filter((n) => n.mode !== 'routine').length, left = () => { const s = g.arms.shotgun as unknown as { magIn: number | null; loose: number; chamber: string } | null; return s ? (s.magIn ?? 0) + s.loose + (s.chamber === 'live' ? 1 : 0) : 0; };
  const alarm = () => { if (S.killsBeforeAlarm < 0) { S.killsBeforeAlarm = dead(); S.alarmAt = +g.time.toFixed(1); } }; g.on('alarm', alarm);
  const draw = function* () { const w = want === 'shotgun' && left() > 0; if (w === long()) return; g.input.press(w ? 'shotgun' : 'pistol'); const t = g.time; yield* b.wait(() => long() === w || g.time - t > 4); yield* b.wait(0.3); };
  /** a locked door in the way: he has no keys here */
  const shut = (p: THREE.Vector3[]) => g.level.doors.some((d) => d.locked && d.target < 0.5 && p.some((v, i) => { if (!i) return false; const a = p[i - 1], c = d.d.pos; if (Math.abs(c[1] - (a.y + v.y) / 2) > 1.6) return false; const dx = v.x - a.x, dz = v.z - a.z, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((c[0] - a.x) * dx + (c[2] - a.z) * dz) / L)); return Math.hypot(a.x + dx * t - c[0], a.z + dz * t - c[2]) < 0.6; }));
  // every mission begins with a climb or a crawl, and this one only walks: it is set down inside, on the ground most men walk on, near the way in, where nobody sees it and as many men as possible can be reached without a key; by seed one of three places
  { const N = g.level.nav, isle = new Int32Array(N.x.length).fill(-1); let id = 0; for (let i = 0; i < isle.length; i++) if (isle[i] < 0) { const l = [i]; isle[i] = id; for (let k = 0; k < l.length; k++) for (const m of N.links[l[k]]) if (isle[m] < 0) { isle[m] = id; l.push(m); } id++; }
    const n = new Map<number, number>(); for (const m of men()) { const c = N.nearest(m.pos); if (c >= 0) n.set(isle[c], (n.get(isle[c]) ?? 0) + 1); } const main = [...n].sort((x, y) => y[1] - x[1])[0]?.[0], at = new THREE.Vector3(), o = new THREE.Vector3(), from = g.player.pos.clone(), found: { p: THREE.Vector3; open: number }[] = []; const tried: THREE.Vector3[] = []; S.apart = total - (n.get(main) ?? 0);
    const far = (i: number) => Math.hypot(N.x[i] - from.x, N.z[i] - from.z) + 2 * Math.abs(N.y[i] - from.y); for (const i of Array.from(isle.keys()).filter((i) => isle[i] === main && N.room[i] >= 2).sort((x, y) => far(x) - far(y))) { N.pos(i, at); if (tried.some((q) => q.distanceTo(at) < 3.5)) continue; o.copy(at).setY(at.y + 1.6); if (men().some((m) => m.pos.distanceTo(at) < 8 || m.pos.distanceTo(at) < 30 && g.level.physics.clear('bullet', o, m.model.headPos(tp)))) continue; if (tried.length > 260) break; tried.push(at.clone()); const open = men().filter((m) => { const w = N.path(at, m.pos); return w && !shut(w); }).length; found.push({ p: at.clone(), open }); }
    const most = Math.max(0, ...found.map((q) => q.open)), spots = found.filter((q) => q.open === most).slice(0, 3).map((q) => q.p); S.open = most; const seed = +(arg.includes('--seed') ? arg[arg.indexOf('--seed') + 1] : 1); if (!spots.length) S.trouble = 'no quiet place to begin'; else { const q = spots[seed % spots.length]; g.player.place(q, 0); S.start = q.toArray().map((x) => +x.toFixed(1)); } }
  if (win) { g.player.place(g.where([-13.1, -1.25, -22.7]), 0); S.start = [-13.1, -1.2, -22.7]; } /* where he lands: behind the crates at the water gate */
  let t0 = g.time, idle = 0;
  /** The last count; sim.ts asks for it too, for a man who is shot in the middle of a step never comes to the end of this. */
  const end = () => { const rest = men().length; S.out = g.over ? (g.over.won ? 'won' : 'lost: ' + g.over.reason) : !rest ? 'cleared' : S.out || (g.time - t0 >= 420 ? 'time' : 'the rest cannot be reached'); if (S.killsBeforeAlarm < 0) S.killsBeforeAlarm = dead(); Object.assign(S, { killed: dead(), left: rest, shellsLeft: left(), hp: +g.player.hp.toFixed(2), time: +g.time.toFixed(0) }); };
  (globalThis as unknown as { botEnd: unknown }).botEnd = end;
  yield* b.wait(0.5); yield* draw(); t0 = g.time;
  while (!g.over && g.time - t0 < 420) {
    if (win && !him!.alive) break;
    if (!men().filter((n) => !given.has(n)).length) break; yield* draw(); const reach = long() ? 14 : 20, n = near(reach);
    if (n) { // fight
      b.stop(); b.hold('ads', true); const t1 = g.time; let ok = 0; miss();
      while (n.alive && !g.over && g.time - t1 < 6 && sees(n, reach + 3)) {
        const gun = g.gun; q.face(part(n, !long())); q.yawGoal -= gun.aimOffset.yaw + gun.viewPunch.yaw + ex; q.pitchGoal -= gun.aimOffset.pitch + gun.viewPunch.pitch + ey; const pl = g.player, off = Math.abs(Math.atan2(Math.sin(q.yawGoal - pl.yaw), Math.cos(q.yawGoal - pl.yaw))) + Math.abs(q.pitchGoal - pl.pitch); ok = off < (long() ? 0.02 : 0.012) && gun.ads > 0.9 && g.time - t1 > 0.33 ? ok + DT * 2 : 0;
        if (gun.state === 'empty' || gun.state === 'dry') { if (long() && !left()) { S.dryAt ||= +g.time.toFixed(1); break; } g.input.press('reload'); yield* b.wait(0.4); yield* b.wait(() => g.gun.canFire || !g.gun.action, 4); continue; } if (gun.state === 'stovepipe' || gun.state === 'ftf' || gun.state === 'spent') { g.input.press('rack'); yield* b.wait(0.7); continue; }
        if (ok > 0.1 && gun.canFire) { const d0 = dead(), s0 = g.stats.shots, h0 = g.stats.hits, L = long(), at = n.pos.distanceTo(g.player.pos), first = !S.firstShotAt; if (first) S.stirredBefore = stirred(); g.input.press('fire'); yield; yield; b.hold('fire', false); yield* b.wait(0.05);
          if (g.stats.shots > s0) { const k = dead() - d0; if (first) { S.firstShotAt = +g.time.toFixed(1); const t9 = g.time; g.every(0.25, () => { if (g.time - t9 < 5) S.stirredAfter = Math.max(S.stirredAfter, stirred()); }); } if (L) { S.shells++; S.shellKills += k; if (k > 1) S.double++; if (g.stats.hits === h0) S.shellMiss++; if (!left()) S.dryAt ||= +g.time.toFixed(1); } else { S.bullets++; S.bulletKills += k; if (g.stats.hits === h0) S.bulletMiss++; } b.say(`${L ? 'shell' : 'bullet'} at ${n.id}, ${at.toFixed(1)} m: ${k ? k + ' down' : g.stats.hits > h0 ? 'hit' : 'missed'}`); } ok = 0; miss(); }
        yield;
      } b.hold('ads', false); idle = 0; continue;
    }
    // nobody to be seen: fill up, then on to the nearest one
    const gun = g.gun as unknown as { magIn: number | null; loose?: number }; if (long() ? (gun.magIn ?? 0) < 4 && (gun.loose ?? 0) > 0 : (gun.magIn ?? 0) < 3) { const m0 = gun.magIn; g.input.press('reload'); const t = g.time; yield* b.wait(0.4); yield* b.wait(() => !g.gun.action || !!near(reach) || g.time - t > 6, 8); if ((gun.magIn ?? 0) !== m0) continue; }
    // the house has heard him: whoever still wants the general waits for him at the water
    if (heard()) { const at = new THREE.Vector3(-8.6, -1.2, -18.6); if (g.player.pos.distanceTo(at) > 1.2) { const t2 = g.time; yield* b.go(at, { mode: 'run', timeout: 12, until: () => !!g.over || !!near(reach) || g.time - t2 > 6 }); b.stop(); } else { q.face(tp.set(-9.6, 0.2, -13.0)); yield* b.wait(() => !!near(reach) || !!g.over, 1); } continue; }
    const L = men().filter((x) => !given.has(x)).map((x) => ({ x, p: g.level.nav.path(g.player.pos, x.pos) })).filter((c) => c.p && !shut(c.p)).map((c) => ({ x: c.x, l: c.p!.reduce((s, v, i, a) => (i ? s + v.distanceTo(a[i - 1]) : 0), 0) })).sort((x, y) => x.l - y.l)[0];
    if (!L) { if ((idle += 1) > 15) { S.out = 'no way to the rest'; break; } yield* b.wait(() => !!near(reach) || !!g.over, 3); continue; }
    bad = null; const from = g.player.pos.clone(), t2 = g.time; yield* b.go(L.x.pos.clone(), { mode: g.alarmed ? 'run' : 'walk', timeout: 12, until: () => !!g.over || !!near(reach) || g.time - t2 > 6 }); if (bad || from.distanceTo(g.player.pos) < 0.15 && g.time - t2 > 2) { bad = null; b.stuckFor = 0; if (++idle > 5) { given.add(L.x); idle = 0; } } b.stop(); yield;
  }
  if (arg.includes('--win')) yield* opera(g, b, S as unknown as Record<string, unknown>, sees, shut);
  end();
  b.stop(); delete (b as unknown as { failed?: string }).failed; b.failed = S.out;
}

/**
 * `--win`, Venice only: whoever is still on his feet when the shooting is over goes for the general with what he has in his hands and then to the gondola. Is a win still in it after a shot in the house?
 * S.house: seconds of the alarm and of each step, where the general was when the shooting ended, how many of the house's people were frightened.
 */
function* opera(g: Game, b: Bot, S: Record<string, unknown>, sees: (n: Npc, r: number) => boolean, shut: (p: THREE.Vector3[]) => boolean): Generator<unknown, void, unknown> {
  const him = g.get('sarkany')!, H: Record<string, unknown> = {}, at = () => him.pos.toArray().map((q) => +q.toFixed(1)), t = () => +g.time.toFixed(0); S.house = H; if (g.over || g.player.dead) return;
  H.shotHeardAt = (g.vars as { goals?: { shot?: number } }).goals?.shot; H.quietAt = t(); H.menLeft = g.npcs.filter((n) => n.alive && n.hostile && !n.d.passive).map((n) => n.id); H.general = { alive: him.alive, mode: him.mode, at: at() }; H.frightened = g.npcs.filter((n) => n.alive && n.d.civilian && n.mode !== 'routine').length; H.house = g.npcs.filter((n) => n.alive && n.d.civilian).length;
  const t0 = g.time; let locked = 0; while (him.alive && !g.over && g.time - t0 < 400) { if (sees(him, 12)) { yield* b.shoot('sarkany'); yield* b.wait(0.3); continue; } const w = g.level.nav.path(g.player.pos, him.pos); if (!w || shut(w)) { locked++; yield* b.wait(2); continue; } const t1 = g.time; yield* b.go(him.pos.clone(), { mode: 'walk', timeout: 12, until: () => !!g.over || sees(him, 12) || g.time - t1 > 6 }); yield; }
  H.waitedForWay = locked * 2; H.generalDeadAt = him.alive ? 0 : t(); H.generalAt = at(); if (him.alive || g.over) return;
  const t2 = g.time; while (!g.over && !g.isDone('out') && g.time - t2 < 200) { yield* b.go([-6.6, -1.2, -19.9], { mode: 'walk', timeout: 60 }); yield* b.use([-6.6, -0.85, -20.75], () => g.isDone('out') || !!g.over, 1.2, 12); yield; } H.outAt = g.isDone('out') ? t() : 0; yield* b.wait(() => !!g.over, 40);
}
