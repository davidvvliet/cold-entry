/** Can the men take a step once a mission has really begun, its opening played to the end and not skipped? node tools/check-net.mjs [mission …]   (the server must run: PORT; all missions, the hidden one too, without a name)
 *  The robots skip an opening, so what goes wrong behind one is seen only here: at Drosk the net to walk on was built before anybody was aboard, and nobody aboard could move. Ends with 1 if a man, or a stop on his round, has no point of the net near him. */
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; import { readdirSync } from 'node:fs';
const all = readdirSync(new URL('../src/missions', import.meta.url)).filter((f) => /^m\d+_.*\.ts$/.test(f)).map((f) => f.slice(0, -3)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : all; let bad = 0;
/** What the player has to do in an opening, for the missions that have one: runs in the page every tenth of a second until the men are there. */
const THROUGH = { m11_cabin: `(() => { const g = window.ce.game, i = g.canReach, leg = g.level && [21.4, -403.5]; if (g.time > 12.5 && !window.__in) { const p = g.player; if (i && (i.id ?? i.d?.id) === 'drosk_leg') { window.__in = g.time; (i.use ?? i.d.use)(); } else { p.pos.x = leg[0]; p.pos.z = leg[1]; p.prev.copy(p.pos); p.yaw = 0; p.pitch = 0; } } })()` };
/** Stops without a point that are meant to have none: the mission itself sets the man there. */
const MEANT = { m6_express: ['Fink, stop 110.0,1.6,0.9'] /* the glass lookout on the roof of coach 6 */ };
await slot('browser', 2, { first: !!process.env.CE_FIRST });
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  for (const id of ids) {
    const pg = await br.newPage({ viewport: { width: 480, height: 270 } }); pg.on('pageerror', (e) => console.log('[pageerror]', e.message));
    await pg.goto(`http://localhost:${process.env.PORT ?? 5199}/cold-entry/?auto=${id}&manual=1&classic=1`); await pg.waitForFunction('window.ready', null, { timeout: 180000 });
    const r = await pg.evaluate(async ({ id, step }) => { const { ce } = window, g = ce.game; g.hurtPlayer = () => {}; let t = 0; const need = !!step; while (t < 150 && (need ? !globalThis.t1 : !g.npcs.length && t < 1)) { if (step) (0, eval)(step); ce.advance(0.1); t += 0.1; if (Math.round(t * 10) % 50 === 0) await new Promise((q) => setTimeout(q, 0)); }
      const nav = g.level.nav, off = [], from = g.npcs.map((n) => n.pos.clone()), way = g.npcs.map(() => 0), near = (p) => { const n = nav.nearest(p, 1.2); return n >= 0 && Math.abs(nav.y[n] - p.y) < 1.2; };
      for (const n of g.npcs) { if (n.d.still || n.d.fixed) continue; const legs = n.d.route ?? []; if (legs.length > 1 && !near(n.pos)) off.push(`${n.d.name ?? n.d.id} at ${n.pos.toArray().map((v) => v.toFixed(1))}`); for (const s of legs.length > 1 ? legs : []) { const p = g.where(s.p); if (!near(p)) off.push(`${n.d.name ?? n.d.id}, stop ${[p.x, p.y, p.z].map((v) => v.toFixed(1))}`); } }
      const last = from.map((p) => p.clone()); g.fail = () => {}; for (let i = 0; i < 600; i++) { ce.advance(0.1); g.npcs.forEach((n, k) => { if (last[k]) { way[k] += last[k].distanceTo(n.pos); last[k].copy(n.pos); } }); if (i % 50 === 0) await new Promise((q) => setTimeout(q, 0)); }
      return { t, over: !!g.over, cells: nav.x.length, men: from.length, off, went: way.filter((d) => d > 1).length }; }, { id, step: THROUGH[id] ?? null });
    r.off = r.off.filter((o) => !MEANT[id]?.includes(o)); const wrong = !r.cells || !r.men || !r.went || r.off.length || (THROUGH[id] && r.t >= 150); if (wrong) bad = 1;
    console.log(`${id}: ${wrong ? 'WRONG' : 'ok'}, begins after ${r.t.toFixed(0)} s, ${r.cells} points, ${r.men} men, ${r.went} of them walk within a minute${r.off.length ? `, no point near ${r.off.length}: ${r.off.slice(0, 6).join('; ')}` : ''}`); await pg.close();
  }
} finally { await br.close(); }
process.exit(bad);
