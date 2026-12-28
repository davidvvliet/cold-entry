/** Pushes and pulls every move of both loads through the input, as a player does: he stands there, looks at the place where he takes hold, and holds the key, with and without walking, upright and bent, close and at arm's length, in the middle and beside it.
 *    npx tsx tools/sim.ts m11_cabin --normal --plan "import(process.cwd() + '/tools/m11-push.mts').then((q) => q.pushes())"
 *  Every line has to end where the load should be, on ONE press, within LIMIT seconds. */
import * as THREE from 'three'; import { CRATE, MOVES, PLACES, SAND, SAND_AT, SAND_MOVES } from '../src/missions/m11/plan';
const LIMIT = 20, DT = 1 / 120 /* the step of the game: the work is counted in it */;
export async function pushes(all = true) {
  const g = (globalThis as any).ce.game, root = process.cwd(); (await import(root + '/src/missions/m11/drosk.ts') as any).giveWay(g); for (let i = 0; i < 240; i++) g.step(DT);
  const T = (globalThis as any).t1, c = T.air.c, p = g.player, inp = g.input, out: string[] = []; let bad = 0, n = 0; g.npcs.length = 0; g.fail = () => {}; g.hurtPlayer = () => {}; const E = new THREE.Vector3();
  const rest = () => { inp.held.delete('use'); inp.held.delete('forward'); for (let i = 0; i < 12; i++) g.step(DT); };
  for (const [name, H, moves, at, l, w] of [['crate', T.load, MOVES, PLACES, CRATE.l, CRATE.w], ['sand', T.sand, SAND_MOVES, SAND_AT, SAND.l, SAND.w]] as [string, any, any[], any, number, number][]) for (const m of moves) {
    const sum = { ok: 0, of: 0, slow: 0, best: 99, breaks: 0, turned: 0 }, lost: string[] = [];
    for (const gap of all ? [0.3, 0.42, 0.65] : [0.42]) for (const side of all ? [0, -0.3, 0.3] : [0]) for (const low of [false, true]) for (const walk of [false, true]) {
      rest(); /* everything open, the other load out of the way */ c.show = 0; c.horn = false; c.rd = c.rampDown = true; c.rdT = c.ramp = 1; c.md = true; c.mdT = 1; c.out = false; c.fore = c.aft = 2400; c.bottle = 480; c.fly = 0; c.load.chains = c.sand.chains = false; c.load.to = c.sand.to = null; c.load.f = c.sand.f = 0;
      if (name === 'crate') { c.sand.at = 'aside'; c.load.at = m.from; } else { c.load.at = m.from === 'rail' || m.to === 'rail' ? 'tail' : 'rail'; c.sand.at = m.from; } T.load.came = T.sand.came = ''; /* that he has stepped away in between is not what is asked here */ T.load.set(); T.sand.set();
      const [x, z] = at[m.from], sx = m.face === 'left' ? x + side : x + (m.face === 'fore' ? -1 : 1) * (l / 2 + gap), sz = m.face === 'left' ? z - w / 2 - gap : z + side; inp.crouchOn = low; p.pos.set(sx, 0.01, sz); p.prev.copy(p.pos); p.vel.set(0, 0, 0); for (let i = 0; i < 60; i++) g.step(DT);
      const i0 = g.interacts.find((q: any) => !q.done && q.id === `${H.d.id}${m.word.slice(0, 4)}_${m.from}_${m.to}`), look = () => { if (!i0) return; const e = g.cam.position; E.copy(i0.pos).sub(e); p.yaw = Math.atan2(-E.x, -E.z); p.pitch = Math.atan2(E.y, Math.hypot(E.x, E.z)); }; g.setCam(1); look(); for (let i = 0; i < 24; i++) g.step(DT);
      const word = g.reachWord ?? '-', t0 = g.time; let held = false, brk = 0, turned = 0; inp.press('use'); inp.held.add('use'); if (walk) inp.held.add('forward'); let t = 0; for (; t < LIMIT && H.s.at !== m.to; t = g.time - t0) { g.step(DT); const h = !!g.holding; if (held && !h && H.s.at !== m.to) brk++; held = h; if (H.s.f && g.reachWord && !g.reachWord.startsWith(m.word) && !g.reachWord.startsWith(m.word.replace(/^\w+/, (w: string) => w + 'ing')) /* under way it says so: pulling the crate aft... */) turned++; }
      const f = H.s.at === m.to ? 1 : H.s.f, good = f === 1; n++; sum.of++; if (good) { sum.ok++; sum.slow = Math.max(sum.slow, t); sum.best = Math.min(sum.best, t); } else { bad++; lost.push(`${gap}/${side}${low ? ' low' : ''}${walk ? ' W' : ''}: ${(f * 100).toFixed(0)}% "${word}" now "${g.reachWord ?? '-'}" at ${Math.hypot(p.pos.x - H.at()[0], 0).toFixed(2)},${(p.pos.z - H.at()[1]).toFixed(2)}`); } sum.breaks += brk; sum.turned += turned ? 1 : 0;
    }
    out.push(`${sum.ok === sum.of ? 'ok  ' : 'BAD '} ${name.padEnd(5)} ${m.word.padEnd(22)} ${m.from}>${m.to}  ${sum.ok} of ${sum.of}, ${sum.ok ? `${sum.best.toFixed(1)} to ${sum.slow.toFixed(1)} s` : '-'}, hold broke off ${sum.breaks} times, prompt changed under way in ${sum.turned}`); for (const q of lost.slice(0, 5)) out.push('        ' + q);
  }
  rest(); out.push(bad ? `${bad} of ${n} did not get there` : `all ${n} got there on one press`); return '\n' + out.join('\n');
}
