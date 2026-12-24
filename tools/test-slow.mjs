// node tools/test-slow.mjs [mission]   Pictures of people arrive three seconds late, as over a slow connection: the mission may not start before they are there, or everybody stands about as a black shape.
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2); const id = process.argv[2] ?? 't0_test'; let bad = 0;
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: 640, height: 360 } }); let asked = 0, came = 0; await pg.route('**/models/*.png', async (r) => { asked++; await new Promise((f) => setTimeout(f, 3000)); came++; await r.continue(); });
  await pg.goto(`http://localhost:${process.env.PORT ?? 5200}/cold-entry/?auto=${id}&manual=1&classic=1`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
  const late = await pg.evaluate(() => { const s = new Set(); for (const n of window.ce.game.npcs) n.model.group.traverse((o) => { if (o.isMesh) for (const u of Object.values(o.material.uniforms ?? {})) if (u.value?.isTexture && !u.value.isDataTexture && !u.value.image) s.add(u.value.name || '?'); }); return [...s]; });
  if (late.length || !asked) bad++; console.log(bad ? 'FAIL ' : 'ok   ', `${asked} pictures of people asked for, ${came} there when the mission started, still empty: ${late.join(', ') || 'none'}`);
} finally { await br.close(); } process.exit(bad ? 1 : 0);
