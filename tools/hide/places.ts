/** Every place where a note, the guide or the notebook tells the player to hide, and what a man who does as he is told may expect there. Run by tools/hide.mjs. */
import * as THREE from 'three';
import type { Game, Skill } from '../../src/game';
import type { Npc } from '../../src/actors/npc';
import { RULES as RIG } from '../../src/missions/m9/rules';
import { RULES as OPERA } from '../../src/missions/m10/rules';
import { CUE, STOOL } from '../../src/missions/m10/plan';
type V3 = [number, number, number]; type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface Place {
  /** name, and where it is said */ id: string; said: string; /** spots within reason: one after the other */ at: V3[]; yaw?: number; /** he stands: there the text does not ask him to crouch */ stands?: boolean;
  /** seconds he stays; the men's rounds must fit in */ hold: number; /** brings the evening to the moment of the text, before he is put there; returns seconds to wait */ set?: (g: Game) => number | void; /** he goes there only when this is so */ moment?: (g: Game) => boolean; /** while he waits */ during?: (g: Game, t: number) => void; /** ends the wait */ end?: (g: Game, t: number) => boolean;
}
const W = () => window as never as Any, X = (i: number, u = 0) => i * 16.8 + u, use = (g: Game, id: string) => { const i = g.interacts.find((q) => q.id === id); if (!i) throw new Error('no interact ' + id); i.use(); };
const home = (g: Game) => { const { pp, w } = W().m6, e = w.time() + 14; (g.vars as Any).early = pp.early = e; }, search = (g: Game) => { const { pp } = W().m6; (g.vars as Any).missed = true; pp.search('Rehm came for his case and it was gone.'); };
const falk = (g: Game) => { const n = g.get('falk')!; return n.alive ? RIG.get(g)!.gas.room(n.pos) : null; }, dress = (g: Game) => { const r = OPERA.get(g) as Any; r.rule.change('stagehand', 'locker'); };
/** Coach 7 is let go as soon as Rehm sleeps, by the man in the pocket himself */
const letGo = (g: Game) => { const { pp, w } = W().m6, v = OPERA && (W().m6.v ?? W().m6.rules?.v); if (!pp.lying || w.loose) return; if (v) Object.assign(v.c, { a: true, b: true, hose: true, screw: true }); use(g, 'hook'); };
export const PLACES: Record<string, Place[]> = {
  m1_checkin: [{ id: 'goods lobby', said: 'guide: the lift is coming, wait in the dark', at: [[39.05, 0, 29.15], [33.5, 0, 23.5]], hold: 60 }],
  m2_thunder: [{ id: 'cable trench', said: 'tip: stay in the cable trench', at: [[3.3, -1.2, 38], [10.2, -1.2, 16.4], [19, -1.2, 33], [34, -1.2, 28], [44, -1.2, 20], [28, -1.2, 28]], hold: 300 }, { id: 'under a lid of the trench', said: 'tip: away from the lids', at: [[36.4, -1.2, 28], [17.5, -1.2, 28], [36, -1.2, 28]], hold: 300 }],
  m3_embassy: [{ id: 'duct over the telex room', said: 'guide: wait back in the dark', at: [[22.9, 3.0, 12.6], [22.9, 3.0, 11.8]], hold: 200 }, { id: 'behind the mirror', said: 'guide: wait until Lomax stands still', at: [[24.0, 4.3, 12.55], [24.4, 4.3, 12.2]], yaw: -90, stands: true, hold: 200 }],
  m4_pen: [{ id: 'under water with the breathing set', said: 'note: in deep water, crouch to go right under', at: [[-4.1, -3, -12], [-4.1, -3, 0], [-2.7, -3, -16], [-4.1, -3, 8]], hold: 90, set: (g) => { (g.vars as Any).set = true; return 400; /* before that the dock is not deep enough to go right under */ } }],
  m5_castle: [{ id: "the priest's part, lamp lit", said: 'guide: sit behind the curtain and wait for the king', at: [[7.45, 8, -25.35], [7.3, 8, -25.5], [7.6, 8, -25.2]], hold: 400, set: (g) => { use(g, 'priest'); } }, { id: "the priest's part, no lamp", said: 'briefing: hide in the chapel before the stroke', at: [[7.45, 8, -25.35], [7.3, 8, -25.5], [7.6, 8, -25.2]], hold: 400 },
    { id: 'in the chimney behind the bed', said: 'said by nobody any more: seen into on Expert', at: [[-0.45, 12.5, -5.54], [-0.3, 12.5, -5.54], [-0.55, 12.5, -5.5]], hold: 320, set: (g) => { (g.vars as Any).pins = true; g.level.grates.find((q) => q.d.id === 'f_bed')!.setOpen(); } },
    { id: 'on the irons in the chimney, bedchamber', said: 'guide: back into the chimney, on the irons, until the real king smokes', at: [[-1.05, 12.4, -5.54], [-1.05, 12.0, -5.54], [-1.05, 11.4, -5.54]], hold: 320, set: (g) => { (g.vars as Any).pins = true; g.level.grates.find((q) => q.d.id === 'f_bed')!.setOpen(); } }],
  m6_express: [
    { id: 'behind the curtain', said: 'note, guide, tip: behind the curtain in the bedroom', at: [[X(7, 8.12), 0, -0.08], [X(7, 8.3), 0, -0.12], [X(7, 8.02), 0, -0.1], [X(7, 8.35), 0, 0.05], [X(7, 8.12), 0, -0.2]], hold: 320, set: (g) => { home(g); }, end: (g, t) => { const { pp } = W().m6; void g; return !!pp.lying && t > 200; } },
    { id: 'crates in the mail van', said: 'briefing, guide: crouch behind the crates by the window', at: [[NaN, 0, 0]], hold: 300 },
    { id: 'on the bellows', said: 'guide: lie low on the bellows', at: [1, 2, 3, 4, 5, 6].map((i) => [X(i) - 0.7, 2.32, 0] as V3), hold: 240 },
    { id: 'pocket, right side', said: 'guide: stay in the pocket, close in', at: [6, 5, 4].map((i) => [X(i, 16.1), -0.3, i % 2 ? -1.2 : 1.2] as V3), hold: 240 },
    { id: 'pocket during the search', said: 'guide: the pocket on the side without a flap', at: [6, 5, 4, 3].map((i) => [X(i, 16.1), -0.3, i % 2 ? 1.2 : -1.2] as V3), hold: 260, set: (g) => { search(g); } },
    { id: 'bolted compartment during the search', said: 'guide, note: behind a bolted door', at: [[X(6, 11.2), 0, 0.6], [X(3, 6.65), 0, 0.6], [X(2, 11.2), 0, 0.6], [X(2, 6.65), 0, 0.6]] /* not 6b: that is where Fink sits */, hold: 260, set: (g) => { for (const d of g.level.doors) if (/^d[236][a-e]$/.test(d.d.id)) d.locked = true; search(g); } },
    { id: 'pocket while the coach rolls out', said: 'guide: stay in the pocket, lie low, wait until it stands', at: [[X(6, 16.1), -0.3, 1.25], [X(6, 16.1), -0.3, -1.25], [X(6, 16.3), -0.3, 1.1]], hold: 700, set: (g) => { home(g); }, during: (g) => letGo(g), end: () => { const { pp, w } = W().m6; return !!w.loose && w.v < 0.05 && pp.kolb.pos.x > X(7, 5) && pp.kolb.pos.y < -1; } },
    { id: 'bath, door shut', said: 'guide: the bath, until Kolb is back at his place', at: [[X(7, 2.75), 0, 0.35], [X(7, 2.45), 0, 0.7]], hold: 320, set: (g) => { home(g); } },
  ],
  m7_deadair: [
    { id: 'below the rail of the balcony', said: 'guide: wait below the rail, out of the light', at: [[-15.3, 7.0, -6.4], [-15.6, 7.0, -6.2]], hold: 300 },
    { id: 'cable floor, under the grille', said: 'guide: wait until he is outside', at: [[11.7, -1.5, 3.1], [6.9, -1.5, -5.0], [8.4, -1.5, -3.5], [9.6, -1.5, 0]], hold: 300 },
    { id: 'right under the grille beside the recorders', said: 'guide: wait until he is outside', at: [[7.35, -1.5, -1.7]], hold: 300 },
    { id: 'crawlway over the corridor', said: 'guide: above the lower corridor', at: [[-5.25, 2.9, -2], [-2.9, 2.9, -4.6], [-0.9, 2.9, -5.25]], hold: 300 },
    { id: 'close behind the slats of the transmitter hall', said: 'guide: stay back from the slats until he sits', at: [[-0.2, 2.9, -5.6]], hold: 300 },
  ],
  m8_highwater: [
    { id: 'niches of the drain gallery', said: 'guide: the two niches before the corner are dark', at: [[13.0, 0, 16.5], [13.0, 0, 7.2], [13.1, 0, 16.2], [13.1, 0, 7.5]], hold: 150, set: (g) => { use(g, 'wheel_river'); return 8; } },
    { id: 'at the wheel of the shaft', said: 'guide: wait at the wheel until all five are in the open', at: [[8.05, 0, 0.72], [7.6, 0, 0.4], [8.6, 0, 0.8]], hold: 150, set: (g) => { use(g, 'wheel_river'); return 95; }, moment: (g) => { const b = g.get('baltar')!; if (!b.dead) b.die('choke'); for (const c of ['cell1', 'cell2', 'cell3']) use(g, c); return true; }, end: (g) => !!g.vars.out },
    { id: 'under water before the veranda', said: 'briefing: nobody sees a man who is under', at: [[-9.6, 9.0, -10.2], [-5, 9.0, -9]], hold: 20 },
  ],
  m9_flashpoint: [
    { id: 'low on the stair', said: 'guide: stay low on the stair and watch Holm', at: [[22, 17.6, 17.6], [22, 17.5, 17.75], [21.8, 17.6, 17.6]] /* two steps lower Sorley sees him from the pipe deck: the guide sends him up */, hold: 300 },
    { id: 'under the pipe slide or at the wall', said: 'guide: close to the wall or under the pipe slide until he has gone', at: [[14.5, 15.4, 22], [6.2, 15.4, 22], [5.4, 15.4, 20.8], [21.6, 15.4, 20.8]], hold: 60, moment: (g) => g.vars.edge === 1, end: (g, t) => t > 3 && !g.vars.edge },
    { id: 'Falk in the pump room, before its door', said: 'guide: Falk is in the pump room, wait', at: [[27, 11, 10.5], [24, 11, 9.8], [31.6, 11, 5.6], [22.7, 11, 5.6]], stands: true, hold: 90, moment: (g) => falk(g) === 'pump', end: (g) => falk(g) !== 'pump' },
    { id: 'Falk with the generators, in the pump room', said: 'guide: Falk is with the generators, wait', at: [[27.4, 11, 18.6], [22.9, 11, 18.2], [22.9, 11, 12.8], [31.2, 11, 18.6]], stands: true, hold: 120, set: (g) => { (RIG.get(g)!.gas.s.live as Any).mud = false; }, moment: (g) => falk(g) === 'gen', end: (g) => falk(g) !== 'gen' },
    { id: 'under the grille of the control room', said: 'guide: wait under the grille', at: [[31, 18.2, 5.9], [31, 18.2, 6.4]], hold: 200, set: (g) => { use(g, 'extract'); use(g, 'intake'); use(g, 'damper'); } },
    { id: 'over the cinema grille', said: 'guide: wait until the gas has driven the guard out', at: [[34.7, 18.2, 6]], hold: 200, set: (g) => { use(g, 'extract'); use(g, 'intake'); } },
  ],
  m10_thirdact: [{ id: 'crates by the water gate', said: 'guide: stay behind the crates', at: [[-13.1, -1.2, -22.7], [-13.2, -1.2, -22.3]], stands: true, hold: 180 },
    { id: 'at the locker, changing', said: 'guide: wait until the guard looks at the canal, then change', at: [[-13.1, -1.2, -18.2], [-13.5, -1.2, -18.0]], stands: true, hold: 4, moment: (g) => { const k = g.get('kass')!; return k.pos.distanceTo(g.where('k_canal')) < 0.4 && k.state.speed < 0.1 && g.time > 8 + k.id.length; } },
    { id: 'stool in the west gallery', said: 'guide: sit down on the stool and wait for the masked ball', at: [STOOL, [STOOL[0], STOOL[1], STOOL[2] + 0.3]], stands: true, hold: 460, set: (g) => { dress(g); }, end: (g) => g.time > CUE.shot }],
};
const DEG = 180 / Math.PI; let n = 0;
/** One evening: he is put on the spot, does as he is told, and what the men make of it is written down. */
export async function evening(make: () => Promise<Game>, p: Place, k: number, off: number, control = ''): Promise<{ found: boolean; noticed: boolean; line: string }> {
  const g = await make(), tick = () => { g.step(1 / 120); g.step(1 / 120); if ((n++ & 3) === 0) for (const q of g.npcs) { q.sync(1); q.model.update(1 / 15, q.state); } }, run = (s: number) => { for (let t = 0; t < s; t += 1 / 60) tick(); };
  const start = g.player.pos.clone(), a = p.at[k % p.at.length], at = Number.isNaN(a[0]) ? start.clone() : new THREE.Vector3(...a), yaw = p.yaw === undefined ? g.player.yaw : p.yaw / DEG, put = () => { g.input.crouchOn = !p.stands; g.player.place(at.clone(), yaw); };
  (g as Any).silent = true; const log: string[] = []; g.on('alarm', (x) => log.push('ALARM ' + x)); g.input.crouchOn = !p.stands; run(3); for (let still = 0, i = 0; still < 6 && i < 240; i++) { /* a boat may still be bringing him */ const q = g.player.pos.clone(); run(0.5); still = q.distanceTo(g.player.pos) < 0.02 && !g.player.mantle ? still + 1 : 0; } run(off); const wait = p.set?.(g); if (wait) run(wait); if (p.moment) for (let i = 0; i < 1200 && !p.moment(g); i++) run(0.25); put(); run(1);
  // whoever happens to look while he appears out of nothing has not found a hidden man
  for (let i = 0; i < 40 && g.npcs.some((q) => q.aware > 0 || q.mode === 'alert'); i++) { g.player.place(start.clone(), yaw); run(2); for (const q of g.npcs) if (!q.dead && q.mode !== 'routine' && !g.alarmed) { q.sus = 0; q.resume(); } put(); run(0.3); }
  const t0 = g.time, here = g.player.pos.clone(); let max = 0, seen = 0, who = '', found = '', was: Npc | null = null;
  const quiet = !g.alarmed; while (g.time - t0 < p.hold && !found && !g.over) { if (quiet && g.alarmed) { found = `the alarm after ${(g.time - t0).toFixed(0)} s`; break; } p.during?.(g, g.time - t0); if (control === 'moves') g.input.script = { f: Math.sin(g.time * 2) > 0 ? 0.6 : -0.6, s: 0 }; if (control === 'stands') g.input.crouchOn = false; tick(); let any = false;
    for (const q of g.npcs) { if (q.dead || !(q.aware > 0)) continue; any = true; if (q.sus >= max) { max = q.sus; was = q; who = `${q.id} at ${q.pos.toArray().map((v) => v.toFixed(1))}, eyes ${q.head().distanceTo(g.player.pos).toFixed(1)} m away, stop ${q.stop}`; } if (q.mode === 'alert' || q.mode === 'flee') found = `${q.id} after ${(g.time - t0).toFixed(0)} s`; } if (any) seen += 1 / 60; if (p.end?.(g, g.time - t0)) break; }
  void was; const noticed = max > 0.36; return { found: !!found, noticed, line: `${p.id} | ${here.toArray().map((v) => v.toFixed(2))} +${off} s, light ${g.playerLight.toFixed(2)}, ${g.player.pos.distanceTo(here).toFixed(2)} m off, ${(g.time - t0).toFixed(0)} s | in view ${seen.toFixed(1)} s, suspicion ${max.toFixed(2)}${who ? ', ' + who : ''} | ${found ? 'FOUND by ' + found : noticed ? 'noticed' : seen ? 'glimpsed' : 'never seen'}${log.length ? ' ' + log[0] : ''}${g.over ? ' OVER ' + g.over.reason : ''}` };
}
export async function check(ctx: { Game: Any; pipe: Any; input: Any; m: Any; skill: Skill; id: string }, o: { only?: string; n: number; from: number; control?: string; brief?: boolean }) {
  const make = async () => { const q = new ctx.Game(ctx.pipe, ctx.input, ctx.m, ctx.skill); await q.load(() => { /* no bar */ }); q.begin(null); return q as Game; }, sum: string[] = [];
  for (const p of PLACES[ctx.id] ?? []) { if (o.only && !p.id.includes(o.only)) continue; let f = 0, h = 0; for (let k = 0; k < o.n; k++) { const r = await evening(make, p, k + o.from, (k + o.from) * 7.3 % 61, o.control); if (r.found) f++; else if (r.noticed) h++; if (!o.brief || r.found || r.noticed) console.log('  ' + r.line); } sum.push(`${p.id}: found ${f} of ${o.n}, noticed ${h} | ${p.said}`); console.log('= ' + sum.at(-1)); }
}
