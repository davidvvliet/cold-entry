// node tools/test-rules.mjs   Checks the stealth rules in the real game on the test level.
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2);
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: 640, height: 360 } }); pg.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await pg.goto(`http://localhost:${process.env.PORT ?? 5199}/cold-entry/?auto=t0_test&manual=1`); await pg.waitForFunction('window.ready', null, { timeout: 60000 });
  const out = await pg.evaluate(() => {
    const w = window.ce, g = w.game, L = [], V = w.THREE.Vector3, k = g.get('k'), wz = g.get('w'); g.saveCheckpoint(); const snap = JSON.parse(JSON.stringify(g.checkpoint)); const lamps = (on) => ['a', 'b'].forEach((i) => g.level.setLight(i, on));
    const calm = (n) => { n.mode = 'routine'; n.sus = 0; n.seesPlayer = false; }; const hold = (n, p, yaw) => { n.pos.set(...p); n.yaw = yaw; };
    let sure = false; k.goAlert = () => { sure = true; }; wz.goAlert = () => {}; g.fail = () => {}; k.investigate = function () { this.mode = 'notice'; this.modeT = -99; };
    const home = [8.7, 0, 5]; const watch = (d, cr, max, prep) => { sure = false; g.input.crouchOn = cr; prep?.(); w.advance(0.4); calm(k); sure = false; let t = 0; while (t < max && !sure) { hold(k, [8.7 - d, 0, 5], -Math.PI / 2); hold(wz, [40, 0, 15], 0); g.player.place({ x: 8.7, y: 0, z: 5 }, Math.PI / 2); w.advance(1 / 60); t += 1 / 60; } return sure ? t.toFixed(2) + ' s' : 'safe (' + k.sus.toFixed(2) + ')'; }; void home;
    for (const [name, on] of [['both lamps', [1, 1]], ['one lamp far', [1, 0]], ['dark', [0, 0]]]) { g.level.setLight('a', !!on[0]); g.level.setLight('b', !!on[1]); g.player.place({ x: 8.7, y: 0, z: 5 }, Math.PI / 2); w.advance(0.3); const row = [1.5, 3, 5, 7].flatMap((d) => [watch(d, false, 6), watch(d, true, 6)]); L.push(`${name.padEnd(13)} light ${g.playerLight.toFixed(2)}  stand/crouch at 1.5 m ${row[0]} / ${row[1]}   3 m ${row[2]} / ${row[3]}   5 m ${row[4]} / ${row[5]}   7 m ${row[6]} / ${row[7]}`); }
    // shooting a lamp out
    lamps(true); const lp = g.level.lamps.find((l) => l.d.id === 'b'); g.player.place({ x: 6, y: 0, z: 6 }, 0); g.input.crouchOn = false; w.advance(0.5); const before = g.playerLight; const lampPos = new V(...lp.d.pos); const e = g.player.pos.clone().setY(1.65), dv = lampPos.clone().sub(e); g.player.yaw = Math.atan2(-dv.x, -dv.z); g.player.pitch = Math.atan2(dv.y, Math.hypot(dv.x, dv.z)); g.input.held.add('ads'); w.advance(1); g.input.press('fire'); w.advance(0.5); g.input.held.delete('ads'); L.push(`lamp shot: broken ${lp.broken ?? !lp.on}, light on player ${before.toFixed(2)} -> ${g.playerLight.toFixed(2)}, shots ${g.stats.shots}`);
    // switch
    const sw = g.switches[0]; g.level.setLight('a', true); w.advance(0.2); L.push('switch group ' + sw.group);
    // shadow: list what the game thinks is visible of the player's shadow
    g.player.place({ x: 12, y: 0, z: 3.2 }, 0); w.advance(0.4); L.push('shadow spots in corridor ' + JSON.stringify(g.shadowSpots.map((q) => q.toArray().map((x) => +x.toFixed(1)))));
    // checkpoint round trip
    const st = { p: g.player.pos.toArray(), pistol: JSON.stringify(g.checkpoint.pistol).slice(0, 160) }; L.push('checkpoint pistol ' + st.pistol);
    return { L, snapPos: snap.pos, modes: [k.mode, wz.mode], lamps: g.level.lamps.map((l) => [l.d.id, l.on]) };
  });
  console.log(out.L.join('\n')); console.log(JSON.stringify(out.lamps));
} finally { await br.close(); }
