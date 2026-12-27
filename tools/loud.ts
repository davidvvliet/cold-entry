import * as THREE from 'three';
import type { Game } from '../src/game';
import type { Bot } from '../src/bot';
import type { Npc } from '../src/actors/npc';
import type { GunName } from '../src/weapon/guns';
import { WORK } from '../src/weapon/longgun';

/**
 * What a loud shot does in a mission. The shooter fires once into the floor and is gone (nobody can see him), so that only the sound works.
 *   LOUD_AT=60 npx tsx tools/sim.ts <mission> --seed 1 --plan "import('./loud').then((m) => m.run(g, 'quiet', 'ferrant'))"     one shot, one line of JSON: who hears it, what he does after 5, 15 and 45 s
 *   LOUD_TWICE=30: a second one that many seconds later; LOUD_LOOK=5,45,100: when to look. `hunt` = searching in twos, + = weapon ready for the rest of the night (src/actors/hunt.ts)
 *   LOUD=quiet:ferrant:60 npx tsx tools/sim.ts <mission> --route x --bot loud                                                   the mission's own robot on its way while that shot falls
 * places: `quiet` = as far from everybody as one can stand, `busy` = the most people within 12 m, none nearer than 4. guns: ferrant (24 m) or `theirs`, the loudest gun a guard of this mission carries.
 */
type Place = 'quiet' | 'busy'; interface Inner { fire(loud: number, long: { name: GunName }): void }
const alive = (g: Game) => g.npcs.filter((n) => n.alive && !n.d.passive), round = (x: number, k = 10) => Math.round(x * k) / k;
export function theirs(g: Game): GunName { return g.npcs.map((n) => n.d.look?.weapon as GunName).filter((w) => w in WORK).sort((a, b) => WORK[b].loud - WORK[a].loud)[0] ?? 'ferrant'; }
export function spot(g: Game, how: Place): THREE.Vector3 {
  const N = g.level.nav, men = alive(g); let best = -1e9; const at = new THREE.Vector3();
  for (let i = 0; i < N.x.length; i += 3) { if (N.room[i] < 1) continue; let near = 1e9, many = 0; for (const n of men) { const d = Math.hypot(n.pos.x - N.x[i], (n.pos.y - N.y[i]) * 1.5, n.pos.z - N.z[i]); near = Math.min(near, d); if (d < 12) many++; } const v = how === 'quiet' ? near : near < 4 ? -1 : many + near * 0.01; if (v > best) { best = v; at.set(N.x[i], N.y[i], N.z[i]); } }
  return at;
}
/** One shot at `p`, into the floor, with the player standing there for that moment only. */
export function shoot(g: Game, p: THREE.Vector3, gun: GunName) { const was = g.player.pos.clone(), yaw = g.player.yaw, pitch = g.player.pitch; g.player.place(p.clone(), 0); g.player.pitch = -1.45; (g as unknown as Inner).fire(WORK[gun].loud, { name: gun }); g.player.place(was, yaw); g.player.pitch = pitch; }

export function run(g: Game, how: Place, which: 'ferrant' | 'theirs'): string {
  const T = +(process.env.LOUD_AT ?? 60), fails: string[] = [], G = g as unknown as { fail(s: string): void; hurtPlayer(): void; alarmed: boolean }, go = (s: number) => { for (let i = 0; i < s * 120; i++) g.step(1 / 120); };
  let t0 = 1e9, alarm: number | undefined; const over = G.fail.bind(g); void over; G.fail = (s) => { fails.push(`${round(g.time - t0)} s: ${s}`); }; G.hurtPlayer = () => { /* he is not there */ }; for (const n of g.npcs) (n as unknown as { sight(): number }).sight = () => 0;
  go(T); const gun = which === 'theirs' ? theirs(g) : 'ferrant', p = spot(g, how), men = alive(g), from = men.map((n) => n.pos.clone()), mode = men.map((n) => n.mode), loud = WORK[gun].loud, mask = g.masking(p); let most = mask; t0 = g.time; if (G.alarmed) alarm = -1;
  const far = men.map((n) => round(g.level.sound.distance(p, n.pos.clone().setY(n.pos.y + 1.5), 200))), heard = new Set<Npc>(), at: Record<string, unknown> = {}; const undo = men.map((n) => { const h = n.hear; n.hear = (q, d, r, kind, who) => { if (kind === 'shot') heard.add(n); h.call(n, q, d, r, kind, who); }; return () => { n.hear = h; }; });
  shoot(g, p, gun); for (const u of undo) u();
  let s = 0; const twice = +(process.env.LOUD_TWICE ?? 0); let second = false; for (const to of (process.env.LOUD_LOOK ?? '5,15,45').split(',').map(Number)) { while (s < to) { if (twice && !second && s >= twice) { second = true; shoot(g, p, gun); } go(0.5); s += 0.5; most = Math.max(most, g.masking(p)); if (alarm === undefined && G.alarmed) alarm = s; } const who = men.map((n, i) => ({ n, i })).filter(({ n, i }) => n.mode !== mode[i] || heard.has(n)); at[to] = who.map(({ n, i }) => `${n.id}${n.d.civilian ? '*' : ''}${heard.has(n) ? '!' : ''} ${n.dead ? 'dead' : (n as { hunt?: unknown }).hunt ? 'hunt' : n.mode}${(n as { ready?: boolean }).ready ? '+' : ''} ${round(n.pos.distanceTo(from[i]), 1)}m, ${round(n.pos.distanceTo(p), 1)} off`); }
  return 'LOUD ' + JSON.stringify({ how, gun, loud, carries: round(loud * (1 - mask)), mask: round(mask, 100), maskMost: round(most, 100), at: p.toArray().map((x) => round(x)), room: g.level.volAt(p.clone().setY(p.y + 0.6))?.o.name, time: T, men: men.length, civilians: men.filter((n) => n.d.civilian).length, inReach: men.filter((_n, i) => far[i] < loud * (1 - mask)).length, heard: men.filter((n) => heard.has(n)).map((n) => `${n.id}${n.d.civilian ? '*' : ''} ${far[men.indexOf(n)]}`), nearestDeaf: men.map((n, i) => ({ n, d: far[i] })).filter((q) => !heard.has(q.n)).sort((a, b) => a.d - b.d).slice(0, 3).map((q) => `${q.n.id} ${q.d}`), alarm, fails: fails.slice(0, 3), after: at });
}
/** Where a man would go who has watched their rounds: `far` metres from the shot, dark, by a wall, seen from few of their places, and by a way that nobody looks at now. */
function den(g: Game, at: THREE.Vector3, far = 15): THREE.Vector3 | null {
  const N = g.level.nav, me = g.player.pos, ph = g.level.physics, men = g.npcs.filter((n) => n.alive && n.hostile && !n.d.passive), eye = new THREE.Vector3(), q = new THREE.Vector3(), f = new THREE.Vector3();
  const posts = men.flatMap((n) => [n.pos.clone(), ...n.d.route.map((r) => g.where(r.p).clone())]).map((p) => p.setY(p.y + 1.6)), cells: { p: THREE.Vector3; v: number }[] = [];
  for (let i = 0; i < N.x.length; i += 5) { q.set(N.x[i], N.y[i], N.z[i]); if (q.distanceTo(at) < far || q.distanceTo(me) > 38 || N.room[i] > 2) continue; const low = q.clone().setY(q.y + 0.75); let v = g.level.brightness(low) * 5 + q.distanceTo(me) * 0.12; for (const p of posts) if (p.distanceTo(low) < 22 && ph.clear('sight', p, low)) v += p.distanceTo(low) < 9 ? 2.2 : 1; cells.push({ p: q.clone(), v }); }
  cells.sort((a, b) => a.v - b.v); let best: THREE.Vector3 | null = null, least = 1e9;
  for (const c of cells.slice(0, 28)) { const way = N.path(me, c.p); if (!way) continue; let L = 0, seen = 0; for (let k = 1; k < way.length; k++) { L += way[k].distanceTo(way[k - 1]); eye.copy(way[k]).y += 0.9; for (const n of men) { const h = n.head(q); if (h.distanceTo(eye) > 18 || !ph.clear('sight', h, eye)) continue; n.face(f); seen += f.dot(eye.clone().sub(h).setY(0).normalize()) > 0.4 ? 1 : 0.2; } } const v = c.v + L * 0.12 + seen * 1.5; if (L < 60 && v < least) { least = v; best = c.p; } }
  return best;
}
/** After a loud shot: breaks off, hides until the search is over and fifteen seconds more, goes back to where he stood. Whoever finds him there gets the pistol. */
function* lieLow(g: Game, b: Bot, at: THREE.Vector3): Generator<unknown, void, unknown> {
  const held = new Set(g.input.held), crouch = g.input.crouchOn; g.input.held.clear(); b.stop(); const t0 = g.time; while ((g.player.mantle || g.player.hang) && g.time - t0 < 8) yield; if (g.drag) { g.input.press('use'); yield* b.wait(0.4) as Generator<unknown, void, unknown>; }
  yield* b.wait(1.4) as Generator<unknown, void, unknown>; const calmUntil = g.time + 88.6, v = () => (process.env.LOUD_NOSHOT ? { until: calmUntil } : (g.vars.loud as { until: number } | undefined)); if (!v() || g.alarmed) { b.say(g.alarmed ? 'alarm: no use in hiding' : 'nobody minds the shot'); for (const h of held) g.input.held.add(h); g.input.crouchOn = crouch; return; }
  const back = g.player.pos.clone(), sees = (n: Npc) => g.level.physics.clear('bullet', g.player.head(), n.head()), threat = () => g.npcs.filter((n) => n.alive && n.hostile && !n.d.passive && n.pos.distanceTo(g.player.pos) < 9 && (n.sus > 0.4 || n.mode === 'alert') && sees(n))[0], /* near, and has noticed nothing: he is let go by */ close = () => g.npcs.some((n) => n.alive && n.hostile && !n.d.passive && n.pos.distanceTo(g.player.pos) < 6 && sees(n));
  const walk = function* (p: THREE.Vector3): Generator<unknown, boolean, unknown> { let calm: number | undefined; for (let i = 0; i < 14 && !g.over; i++) { yield* b.go(p, { mode: 'crouch', until: () => !!threat() || (close() && g.time > (calm ?? 0)), timeout: 40 }); b.failed = null; b.stuckFor = 0; if (Math.hypot(g.player.pos.x - p.x, g.player.pos.z - p.z) < 0.7) return true; const n = threat(); if (n) { b.say(`${n.id} stands in his way`); yield* b.shoot(n.id, { max: 3 }); b.failed = null; } else if (close()) { b.stop(); const t = g.time; while (close() && !threat() && g.time - t < 7) yield; calm = g.time + 3; } else yield* b.wait(0.5); } return false; };
  const open = g.level.nav.path(g.player.pos, back) !== null && g.level.nav.nearest(g.player.pos, 0.5) >= 0 /* not in a duct: that is a hiding place already */, p = open ? den(g, at) : null; b.say(p ? `hides at ${p.toArray().map((x) => x.toFixed(1)).join(' ')}, ${p.distanceTo(at).toFixed(0)} m from the shot` : 'stays where he is'); if (p) b.say((yield* walk(p)) ? 'there' : 'did not get there');
  g.input.crouchOn = true; while (!g.over && !g.alarmed && g.time < v()!.until + 15) { const n = threat(); if (n) { b.say(`found by ${n.id}`); yield* b.shoot(n.id, { max: 3 }); b.failed = null; g.input.crouchOn = true; } yield; }
  if (g.over) return; b.say(g.alarmed ? 'alarm while he hid' : 'the search is over, back'); if (p) yield* walk(back); g.input.held.clear(); for (const h of held) g.input.held.add(h); g.input.crouchOn = crouch;
}
/** The mission's own robot, and somewhere in the house that shot. LOUD_HIDE=1: he does what a person does then (lieLow). LOUD_NOSHOT=1 with it: he hides just as long and nobody has fired, which shows what the mission's own clock costs him. */
export function* bot(g: Game, b: Bot): Generator<unknown, void, unknown> {
  const [how, which, t] = (process.env.LOUD ?? 'quiet:ferrant:60').split(':'), m = (globalThis as unknown as { loudMission: { bot(g: Game, b: Bot): Generator<unknown, void, unknown> } }).loudMission; let hide: THREE.Vector3 | null = null;
  g.after(+t, () => { const p = spot(g, how as Place), gun = which === 'theirs' ? theirs(g) : 'ferrant'; if (process.env.LOUD_TWICE) g.after(+process.env.LOUD_TWICE, () => { b.say('and a second one'); shoot(g, p, gun); }); b.say(`a shot, ${gun}, at ${p.toArray().map((x) => x.toFixed(1)).join(' ')}, ${p.distanceTo(g.player.pos).toFixed(0)} m from him${process.env.LOUD_NOSHOT ? ', not fired' : ''}`); if (!process.env.LOUD_NOSHOT) shoot(g, p, gun); if (process.env.LOUD_HIDE) hide = p; });
  /* his own plan has a watch for every step: it stands still while he hides, or he would give up as soon as he is back */ let off = 0; b.g = new Proxy(g, { get: (t, k) => { if (k === 'time') return t.time - off; const x = Reflect.get(t, k, t) as unknown; return typeof x === 'function' ? (x as (...q: unknown[]) => unknown).bind(t) : x; }, set: (t, k, x) => Reflect.set(t, k, x, t) });
  const own = m.bot(g, b); for (;;) { if (hide) { const p: THREE.Vector3 = hide, t0 = g.time; hide = null; yield* lieLow(g, b, p); off += g.time - t0; } if (own.next().done) return; yield; }
}
