/** Played by hand, a move at a time: the game stands still until the next file 1.txt, 2.txt … appears in the folder HAND. Each file holds statements that may use walk, lookAt, wait, press, key, shot, st. An answer n.out says what he sees and what was written on the screen; "quit" ends it. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
export default async (api) => {
  const { pg, st, shot, up } = api, dir = process.env.HAND, F = Object.getPrototypeOf(async () => {}).constructor, stop = (on) => pg.evaluate((v) => { window.ce.game.paused = v; }, on); let said = 0;
  for (let n = 1; ; n++) {
    await stop(true); const f = `${dir}/${n}.txt`; for (let i = 0; !existsSync(f); i++) { if (i > 9000) return; await new Promise((r) => setTimeout(r, 200)); } await new Promise((r) => setTimeout(r, 100));
    const code = readFileSync(f, 'utf8'); if (/^\s*quit/.test(code)) return; await stop(false); let err = '', end = false;
    try { await new F(...Object.keys(api), code)(...Object.values(api)); } catch (e) { err = String(e.message); end = err === 'over' || err === 'time'; }
    await up(); await stop(true); const say = await pg.evaluate('window.__say'), s = await st(); await pg.screenshot({ path: `${dir}/${n}.png` });
    writeFileSync(`${dir}/${n}.out`, `${err ? 'ERROR ' + err + '\n' : ''}t ${s.t.toFixed(1)}  x ${s.x.toFixed(2)} y ${s.y.toFixed(2)} z ${s.z.toFixed(2)}  yaw ${(s.yaw * 57.3).toFixed(0)}  hand: ${s.word ?? '-'}  ${s.crouch ? 'crouched' : ''} ${s.dead ? 'DEAD' : ''} ${s.over ? 'OVER' : ''}\n${s.line}\n${say.slice(said).map(([t, x]) => t + '  ' + x).join('\n')}\n`); said = say.length; if (end) return;
  }
};
