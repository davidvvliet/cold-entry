/** Walks through every room of mission 11 with the player's own body and hands, nobody about: does each way lead where the drawing says? Run as tools/m11-check.ts is: --plan "import('<repo>/tools/m11-ways.ts').then((q) => q.ways({ Game, pipe: g.pipe, input, m, skill: g.skill }))" */
import * as THREE from 'three';
import type { Game } from '../src/game';
import { Bot } from '../src/bot';
import { BOX, CHAMBER, DECK, KEEL, LOCK, SPINE, TANK, TUNNEL, WELL } from '../src/missions/m11/plan';
type Any = any; type P = [number, number, number];
const K = KEEL.y, Y = DECK.y, S = SPINE.y, C = { mode: 'crouch' as const, near: 0.15 }, W = { mode: 'walk' as const, near: 0.2 };

const WAYS: Record<string, { from: P; low?: boolean; go: (b: Bot, g: Game) => Generator<unknown, unknown, unknown>; to: P; near?: number }> = {
  'crawl, round the tank, into the left well': { from: [31.6, K, 0], low: true, *go(b) { const m = (TANK.round + TANK.z0) / 2; for (const p of [[TANK.x1 + 0.4, K, 0], [TANK.x1 + 0.4, K, m], [TANK.x0 - 0.4, K, m], [TANK.x0 - 0.4, K, 0], [TUNNEL, K, 0]] as P[]) yield* b.to(p, C); yield* lock(b, 'l', true); }, to: [TUNNEL, WELL.y0, -2.9] },
  'and into the right one, standing up there': { from: [TUNNEL, K, 0], low: true, *go(b, g) { yield* lock(b, 'r', true); g.input.crouchOn = false; yield* b.wait(0.8); if (g.player.crouchT > 0.05) b.failed = 'cannot stand up in the well'; yield* b.to([22.2, WELL.y0, 2.9], W); }, to: [22.2, WELL.y0, 2.9] },
  'back out of the well': { from: [22.6, WELL.y0, -2.9], low: true, *go(b) { yield* lock(b, 'l', false); }, to: [TUNNEL, K, 0] },
  'crawl to the front, up into the plant': { from: [13.1, K, 0], low: true, *go(b) { yield* b.to([10.6, K, 0], C); yield* b.use([10, K + 0.5, 0], () => open('g_front')); yield* b.to([7.0, K, 0], C); yield* b.use([7.0, -0.03, 0], () => open('g_plant')); yield* b.climb([8.0, 0, 0]); }, to: [8.0, 0, 0], near: 0.6 },
  'plant, bay, airlock, stair, crew rest, flight deck': { from: [8.0, 0, 0.6], *go(b) { yield* b.to([9.3, 0, 1.5], W); yield* b.use([9.95, 1, 1.5], () => door('plant')); yield* b.wait(0.6); yield* b.to([11.0, 0, 1.55], W); yield* b.to([12.75, 0, 1.5], W); yield* b.to([12.75, 0, -1.5], W); yield* b.to([12.2, 0, -1.55], W); yield* b.use([LOCK.door, 1, -1.55], () => door('lock_low')); yield* b.wait(0.6); yield* b.to([10.9, 0, -1.5], W); yield* b.to([8.2, Y, -1.5], W); yield* b.wait(1.5); yield* b.use([LOCK.head, Y + 1, -1.0], () => door('lock_high'), undefined, 8); yield* b.wait(0.6); yield* b.to([LOCK.head, Y, 0.2], W); yield* b.use([7.67, Y + 1, 0.3], () => door('deck')); yield* b.wait(0.6); yield* b.to([6.6, Y, 0.3], W); yield* b.to([5.0, Y, 0.1], W); }, to: [5.0, Y, 0.1] },
  'crew rest, hatch, over the wing on his belly, to the last grille': { from: [11.6, Y, 0], *go(b, g) { yield* b.to([12.3, Y, 0], W); yield* b.use([12.93, 4.27, 0], () => open('spine')); yield* b.to([12.5, Y, 0], W); for (let i = 0; i < 4 && g.player.pos.y < S - 0.2; i++) yield* b.climb([13.6, S, 0]); g.input.crouchOn = true; let least = 9; g.every(0.05, () => { least = Math.min(least, g.player.height); }); yield* b.to([(BOX.x0 + BOX.x1) / 2, BOX.top, 0], C); if (g.player.height > 0.55) b.failed = 'he does not lie flat over the wing'; for (const x of [23.2, 27, 31.3]) yield* b.to([x, S, 0], C); void least; }, to: [31.3, S, 0] },
  'down over the rungs before the rear door': { from: [31.3, S, 0], low: true, *go(b, g) { yield* b.use([32.3, S - 0.04, 0], () => open('s_door')); yield* b.to([32.3, 0, 0], { ...C, until: () => g.player.pos.y < S - 0.4, timeout: 5 }); b.failed = null; if (!g.player.hang) b.failed = 'no hold on the rungs'; yield* b.rungs(0.5); yield* b.wait(() => g.player.pos.y < 0.1 || g.player.dead, 4); if (g.player.dead) b.failed = 'the fall killed him'; }, to: [32.4, 0, 0], near: 0.7 },
  'on load 2, under its sheet': { from: [16.85, 0, 0.2], *go(b, g) { for (let i = 0; i < 3 && g.player.pos.y < 2; i++) yield* b.climb([15.6, 2.2, 0.0]); g.input.crouchOn = true; yield* b.to([14.8, 2.2, 0], C); }, to: [14.8, 2.2, 0], near: 0.4 },
  'behind the ladder in the tail': { from: [34.6, 0, 0], *go(b) { yield* b.to([33.6, 0, 0.8], W); yield* b.to([33.55, 0, 1.75], C); }, to: [33.55, 0, 1.75] },
};
/** Through a tunnel: at the first hatch, through it, at the second; each evens out the air and shuts the other behind him. */
function* lock(b: Bot, side: 'l' | 'r', out: boolean): Generator<unknown, void, unknown> {
  const s = side === 'l' ? -1 : 1, c = (globalThis as Any).t1.air.c, one = out ? 'i' : 'o', two = out ? 'o' : 'i', z = (k: string) => s * (k === 'i' ? CHAMBER.z0 : CHAMBER.z1); yield* b.to([TUNNEL, K, out ? 0 : s * 2.85], { ...C, near: 0.12 });
  yield* b.use([TUNNEL, K + 0.5, z(one)], () => c.h[side + one], 0.9, 25); yield* b.to([TUNNEL, K, s * 1.375], { ...C, near: 0.12 }); yield* b.use([TUNNEL, K + 0.5, z(two)], () => c.h[side + two], 0.9, 25); yield* b.to([TUNNEL, K, out ? s * 2.9 : 0], C);
}
let G0: Game; const open = (id: string) => !!G0.level.grates.find((q) => q.d.id === id)?.open, door = (id: string) => (G0.door(id)?.target ?? 0) > 0.5;
export async function ways(c: Any) {
  let bad = 0; for (const [name, w] of Object.entries(WAYS)) {
    c.input.clear?.(); const g = G0 = new c.Game(c.pipe, c.input, c.m, c.skill) as Game; await g.load(() => { /* no bar */ }); g.silent = true; g.vars.lain = true; g.begin(null); const men = (globalThis as Any).t1.men as Any[]; for (const m of men) m.step = m.pose = () => { /* nobody aboard */ }; g.npcs.length = 0; (g as Any).noticePlayer = () => {};
    const { air } = (globalThis as Any).t1; Object.assign(air.c, { show: 0, fore: 2400, aft: 2400, set: { fore: 1, aft: 1 } }); g.player.place(new THREE.Vector3(...w.from), 0); g.input.crouchOn = !!w.low; g.player.crouchT = w.low ? 1 : 0;
    const b = new Bot(g), it = w.go(b, g); let t = 0, done = false; while (t < 90 && !done && !b.failed && !g.player.dead) { done = !!it.next().done; b.tick(1 / 60); for (let i = 0; i < 2; i++) g.step(1 / 120); t += 1 / 60; }
    const p = g.player.pos, d = Math.hypot(p.x - w.to[0], p.y - w.to[1], p.z - w.to[2]), ok = done && !b.failed && d < (w.near ?? 0.35); if (!ok) bad++; console.log(`${ok ? 'ok ' : 'BAD'} ${name}: ${t.toFixed(0)} s, at ${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}${ok ? '' : `  ${b.failed ?? (g.player.dead ? 'dead' : done ? `${d.toFixed(2)} m off` : 'time is up')}`}`);
  } console.log(bad ? `${bad} ways are wrong` : 'every way leads where it should');
}
