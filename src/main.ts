import { again } from './core/again';
import './core/net';
import * as THREE from 'three';
import { Pipeline, defaultGrade } from './core/pipeline';
import { Input, settings, saveSettings, wish, nextStep } from './core/input';
import { Game, NORMAL, HARD, EXPERT, DT, type Mission, type Snapshot } from './game';
import { LIST, actionOf, bind, keyLabel, keyName, keysOf, keyText, resetKeys, type Action } from './core/keys';
import { Ui } from './ui/ui';
import { missions } from './missions/index';
import { audio } from './audio/audio';
import { music } from './audio/music';
import { texturesReady } from './core/assets';
import { charactersReady } from './actors/charGeo';
import { Backdrop } from './ui/backdrop';
import { debrief } from './ui/debrief';
import { G } from './core/psmaterial';
import { ModeSwitch, type PictureMode } from './core/mode';
import { EARLY_ALL, NOT_YET, earlyNote, released } from './core/released';

performance.setResourceTimingBufferSize(5000); /* the realistic picture counts what has come over the line (src/core/hd/stream.ts); the browser's own list ends at 250 */
const canvas = document.getElementById('game') as HTMLCanvasElement, q = new URLSearchParams(location.search);
const pipe = new Pipeline(canvas), picture = new ModeSwitch(pipe), ui = new Ui(document.getElementById('ui') as HTMLCanvasElement), input = new Input(canvas);
type Screen = 'title' | 'menu' | 'brief' | 'load' | 'play' | 'ready' | 'pause' | 'over' | 'settings' | 'controls' | 'credits' | 'error';
let screen: Screen = 'title', back: Screen = 'menu', game: Game | null = null, mods: Mission[] = [], pick = 0, expert = settings.level === 'expert', t0 = 0, loadF = 0, loadW = '', err = '', cp: Snapshot | null = null, backdrop: Backdrop | null = null, audioOn = false, gen = 0;
const setLevel = (l: typeof settings.level) => { settings.level = l; expert = l === 'expert'; saveSettings(); };
const prog: Record<string, { normal?: string; hard?: string; expert?: string; time?: number }> = (() => { try { return JSON.parse(localStorage.getItem('ce.progress') ?? '{}'); } catch { return {}; } })();
const apply = () => { pipe.look = settings.look; pipe.brightness = settings.brightness; pipe.resize(); audio.setVolume(settings.volume); audio.setBus('music', settings.music); saveSettings(); };
{ let yaw = 0, pitch = 0, shots = 0, shotT = -9; pipe.calm = () => {
  const g = game; if (!g) return false; const p = g.player; if (g.stats.shots !== shots) { shots = g.stats.shots; shotT = g.time; } if (g.time < shotT) shotT = -9;
  const still = p.yaw === yaw && p.pitch === pitch && p.vel.lengthSq() < 0.0004; yaw = p.yaw; pitch = p.pitch;
  return still && g.pistol.ads < 0.05 && g.time - shotT > 1 && !g.npcs.some((n) => !n.dead && n.mode === 'alert'); }; }
/** Same game, other picture. Remembered with the settings; a machine that cannot do it stays in classic. */
async function setPicture(m: PictureMode) { settings.picture = m; await picture.set(m, wish()); settings.picture = pipe.mode; saveSettings(); note = pipe.mode === 'real' && game ? earlyNote(game.mission.info.id) : ''; if (picture.error || note) noticeT = performance.now(); }
let noticeT = -1e9, note = ''; picture.scenes = () => (game ? { world: game.level.scene, view: game.view.scene } : backdrop ? { world: backdrop.scene } : null);
addEventListener('keydown', (e) => { if (actionOf(e.code) === 'picture' && !waiting && !e.repeat && !e.metaKey && !e.ctrlKey && screen !== 'load' && !picture.busy) { if (game && (screen === 'play' || screen === 'ready' || screen === 'pause') && !released(game.mission.info.id)) { picture.error = NOT_YET; noticeT = performance.now(); return; } void setPicture(settings.picture === 'real' ? 'classic' : 'real'); } });
addEventListener('resize', () => { pipe.resize(); ui.resize(); }); addEventListener('beforeunload', (e) => { if (screen === 'play') e.preventDefault(); });
ui.onHover = () => audioOn && audio.play('casing_concrete', { gain: 0.05, bus: 'ui' }); ui.onClick = () => audioOn && audio.play('gun_dry', { gain: 0.35, bus: 'ui' });
const go = (s: Screen) => { if (audioOn) audio.pause(s === 'pause' || (back === 'pause' && (s === 'settings' || s === 'controls'))); screen = s; t0 = performance.now(); ui.show(s !== 'play'); ui.sel = -1; ui.click = ui.down = false; ui.el.style.pointerEvents = s === 'play' ? 'none' : 'auto'; };

async function startAudio() { if (audioOn) return; try { await audio.init(); audioOn = true; audio.setVolume(settings.volume); audio.setBus('music', settings.music); void audio.load(); music.menu(true); } catch (e) { console.warn('audio', e); } }
async function launch(m: Mission, snap: Snapshot | null) {
  const my = ++gen; void goFull(); go('load'); loadF = 0; loadW = ''; game?.dispose(); game = null; backdrop?.stop(); music.menu(false);
  try {
    const g = new Game(pipe, input, m, { normal: NORMAL, hard: HARD, expert: EXPERT }[settings.level]); await g.load((f, w) => { loadF = f; loadW = w; }); if (my !== gen) return; await Promise.all([texturesReady(), audioOn ? audio.load() : null]); music.reset(); g.begin(snap); g.checkpoint = snap; input.clear(); if (!snap) input.crouchOn = false; await charactersReady(); await texturesReady(); /* begin() puts the people there, and only then are their clothes asked for */ if (my !== gen) { g.dispose(); return; } if (audioOn) { audio.unload(); await audio.preload(g.beds); if (my !== gen) { g.dispose(); return; } } g.warm(); if (pipe.mode === 'real') { await picture.ready(g.level.scene, g.view.scene, (f, w) => { loadF = 0.5 + f * 0.5; loadW = w; }); note = earlyNote(m.info.id); if (picture.error || note) noticeT = performance.now(); if (my !== gen) { g.dispose(); return; } } g.onOver = () => finish(g); game = g; pipe.fade = 0; void enter();
  } catch (e) { console.error(e); err = String((e as Error)?.stack ?? e); go('error'); }
}
function finish(g: Game) { cp = g.checkpoint; if (g.over?.won) { const d = debrief(g), k = g.mission.info.id, p = (prog[k] ??= {}); p[settings.level] = d.title; p.time = Math.min(p.time ?? 1e9, g.stats.time); try { localStorage.setItem('ce.progress', JSON.stringify(prog)); } catch { /* private */ } music.complete(); } else music.failed(); if (document.pointerLockElement) document.exitPointerLock(); go('over'); }
input.onUnlock = () => { if (screen === 'play' && game && !game.over) { game.paused = true; go('pause'); } }; input.onPause = () => { if (screen === 'play' && game && !game.over) { game.paused = true; go('pause'); document.exitPointerLock(); } };
/** Play only runs while the mouse is captured. Browsers refuse the capture long after a click or just after Escape: then wait for another click. */
let refused = 0, page = 0, /** the mission whose line is shown in a long list */ seen = 0;
async function enter() { const g = game; if (!g) return; if (q.has('auto')) { g.paused = false; go('play'); return; } g.paused = true; await input.lock(); await new Promise((r) => setTimeout(r, 60)); if (game !== g || g.over) return; if (input.locked) { refused = 0; g.paused = false; go('play'); } else { refused++; go('ready'); } }
const resume = () => { void enter().then(goFull); };
/** Full screen, where asked for: there Chrome and Edge leave Ctrl+W and its like to the game. Only works right after a click. */
async function goFull() { const d = document.documentElement; if (!settings.full || document.fullscreenElement || !d.requestFullscreen || q.has('auto')) return; try { await d.requestFullscreen({ navigationUI: 'hide' }); await (navigator as Navigator & { keyboard?: { lock?(k: string[]): Promise<void> } }).keyboard?.lock?.(['KeyW', 'KeyT', 'KeyN', 'KeyR', 'KeyS', 'KeyD', 'KeyF', 'Tab']); } catch { /* not allowed here: the game goes on in its window */ } }
/** The controls page waits for the new key of this action. It swallows that press, so that it does nothing else. */
let waiting: Action | null = null; const caught = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); }, take = (code: string) => { if (code !== 'Escape' && !/^(Meta|OS|F\d)/.test(code)) { bind(waiting!, code); saveSettings(); } ending = code.startsWith('Mouse'); waiting = null; };
let ending = false; addEventListener('keydown', (e) => { if (waiting) { caught(e); if (!e.repeat) take(e.code); } }, true); addEventListener('mousedown', (e) => { ending = false; if (waiting) { caught(e); take('Mouse' + e.button); } }, true); addEventListener('wheel', (e) => { if (waiting && Math.abs(e.deltaY) >= 1) { caught(e); take(e.deltaY < 0 ? 'WheelUp' : 'WheelDown'); } }, { capture: true, passive: false }); addEventListener('mouseup', (e) => { if (ending) { ending = false; caught(e); } }, true);


function draw(now: number) {
  const W = ui.w, H = ui.h, t = (now - t0) / 1000, L = 44;
  if (screen === 'title') { ui.begin(0.25); ui.text('COLD ENTRY', W / 2, H * 0.45, 46, '#d8d2be', { b: true, a: 'center', sp: 6 }); ui.text('1982 - 1989', W / 2, H * 0.45 + 22, 13, '#d0cab6', { a: 'center', sp: 4 }); if (t % 1.4 < 1) ui.text('CLICK TO BEGIN', W / 2, H * 0.8, 12, '#b9b4a4', { a: 'center', sp: 2 }); ui.text('Best with headphones.', W / 2, H - 18, 10, '#949080', { a: 'center' }); if (ui.click) { void startAudio(); go('menu'); } }
  else if (screen === 'menu') {
    ui.begin(0.5); ui.text('COLD ENTRY', L, 48, 26, '#d8d2be', { b: true, sp: 3 }); ui.line(L, 60, 330);
    const room = H - 76 - 92 - 6, rowH = Math.min(30, room / mods.length), roomy = rowH > 26; // up to six with a line under each; more stand closer, and the line of the one under the pointer stands beside them
    if (/^m\d+$/.test(ui.hot)) seen = +ui.hot.slice(1);
    mods.forEach((m, i) => { const y = 92 + i * rowH, p = prog[m.info.id], real = settings.picture === 'real' && released(m.info.id), s = p?.[settings.level]; if (ui.btn('m' + i, `${mods.length > 9 && i < 9 ? ' ' : ''}${i + 1}  ${m.info.title}`, L, y, Math.min(15, rowH * 0.84), { col: !roomy && i === seen ? '#f1ecdc' : undefined })) { pick = i; page = 0; go('brief'); } if (s) ui.text(s, L + (roomy ? 330 : 290), y, roomy ? 10 : 9, '#9a5a4e', { a: 'right' });
      if (roomy) { ui.text(m.info.line, L + 28, y + 12, m.info.line.length * 5.4 + L + 40 > W ? 8 : 9, '#a19b8a'); if (real) ui.text('REALISTIC', L + 342, y, 8, '#8a8574', { sp: 1 }); }
      else if (i === seen) { const x = L + 310, w = Math.min(250, W - x - 20); let v = ui.para(m.info.place, x, 92, w, 9, '#8a8574', 12); v = ui.para(m.info.date, x, v, w, 9, '#8a8574', 12); v = ui.para(m.info.line, x, v + 6, w, 11, '#c2bdab', 15); if (real) ui.text('REALISTIC', x, v + 6, 8, '#8a8574', { sp: 1 }); } });
    const y = H - 76; const lv = settings.level; if (ui.btn('nor', 'NORMAL', L, y, 13, { dim: lv !== 'normal' })) setLevel('normal'); if (ui.btn('hard', 'HARD', L + 84, y, 13, { dim: lv !== 'hard' })) setLevel('hard'); if (ui.btn('exp', 'EXPERT', L + 148, y, 13, { dim: lv !== 'expert' })) setLevel('expert'); ui.text({ normal: 'For learning the missions. Slower guards, four hits, a search before the alarm, tips in every brief.', hard: 'Two hits kill. One checkpoint a mission.', expert: 'As it would really be. One hit kills. No checkpoint, no dot. Sharper guards, shuffled routines.' }[lv], L, y + 15, 9, '#7d796c');
    if (ui.btn('set', 'SETTINGS', L, H - 32, 11)) { back = 'menu'; go('settings'); } if (ui.btn('ctl', 'CONTROLS', L + 90, H - 32, 11)) { back = 'menu'; go('controls'); } if (ui.btn('cr', 'CREDITS', L + 180, H - 32, 11)) { back = 'menu'; go('credits'); }
  } else if (screen === 'brief') {
    const m = mods[pick].info; ui.begin(0.62); ui.text(m.title, L, 48, 22, '#d8d2be', { b: true, sp: 2 }); ui.text(`${m.place}   ${m.date}`, L, 64, 10, '#8a8574'); ui.line(L, 73, W - L * 2); const xn = expert && m.expertNote ? keyText('EXPERT: ' + m.expertNote) : settings.level === 'normal' && m.tip ? keyText('A WAY THROUGH: ' + m.tip) : '', bw = Math.min(W - L * 2, 560), xh = xn ? ui.lines(xn, bw, 10) * 13 : 0, f = ui.fit([...m.brief, ...(settings.level !== 'normal' && m.strictNote ? [m.strictNote] : [])].map(keyText), bw, H - 50 - 94 + 11 - (xh ? xh + 8 : 0)), pg = Math.min(page, f.pages.length - 1); let y = 94, left = Math.floor(t * 130);
    for (const p of f.pages[pg]) { y = ui.para(p, L, y, bw, f.px, '#b4af9d', f.lh, left) + f.gap; left -= p.length; if (left <= 0) break; } if (ui.click && !ui.hot && left < 0) t0 = -1e6;
    if (xn) ui.para(xn, L, H - 50 - xh + 13, bw, 10, '#a5574a', 13); if (f.pages.length > 1) { ui.text(`${pg + 1}/${f.pages.length}`, W - L, H - 28, 10, '#8a8574', { a: 'right' }); if (ui.btn('nx', pg < f.pages.length - 1 ? 'READ ON' : 'FROM THE TOP', L + 170, H - 28, 12)) { page = (pg + 1) % f.pages.length; t0 = now; } }
    if (ui.btn('go', 'BEGIN', L, H - 28, 16)) { void startAudio(); cp = null; void launch(mods[pick], null); } if (ui.btn('bk', 'BACK', L + 100, H - 28, 12)) go('menu');
  } else if (screen === 'load') { ui.begin(1); ui.text(mods[pick]?.info.title ?? '', L, H - 52, 16, '#8a8574', { b: true }); ui.text('Loading ' + loadW, L, H - 34, 10, '#5d5a50'); ui.line(L, H - 26, 220, '#24231f'); ui.line(L, H - 26, 220 * loadF, '#b3261e'); }
  else if (screen === 'ready') { ui.begin(0.55); if (t % 1.4 < 1) ui.text('CLICK TO GO IN', W / 2, H * 0.5, 14, '#d8d2be', { a: 'center', sp: 2 }); if (refused > 2) { ui.text('This browser does not hand the mouse to the game.', W / 2, H * 0.5 + 34, 10, '#a5574a', { a: 'center' }); ui.text('Open the game in a tab of its own, in Chrome, Edge, Firefox or Safari on a computer.', W / 2, H * 0.5 + 48, 10, '#8a8574', { a: 'center' }); } if (ui.click) resume(); }
  else if (screen === 'pause') { ui.begin(0.72); ui.text('PAUSED', L, 60, 22, '#d8d2be', { b: true }); if (ui.btn('r', 'RESUME', L, 110, 15)) resume(); if (cp ?? game?.checkpoint) { if (ui.btn('c', 'LAST CHECKPOINT', L, 138, 15)) { cp = game?.checkpoint ?? cp; void launch(mods[pick], cp); } } if (ui.btn('rs', 'RESTART MISSION', L, 166, 15)) { cp = null; void launch(mods[pick], null); } if (ui.btn('s', 'SETTINGS', L, 194, 15)) { back = 'pause'; go('settings'); } if (ui.btn('k', 'CONTROLS', L, 222, 15)) { back = 'pause'; go('controls'); } if (ui.btn('q', 'ABANDON MISSION', L, 250, 15)) leave(); }
  else if (screen === 'over' && game) {
    ui.begin(1); if (game.over!.won) { const d = debrief(game); ui.text(d.title, L, 56, 24, '#d8d2be', { b: true, sp: 2 }); ui.text(mods[pick].info.title + (settings.level === 'hard' ? '' : '  ' + settings.level.toUpperCase()), L, 74, 11, '#8a8574'); ui.line(L, 84, 330); d.rows.forEach(([a, b], i) => { if (t < 0.25 * i) return; ui.text(a, L, 108 + i * 17, 12, '#8f8a79'); ui.text(b, L + 330, 108 + i * 17, 12, '#c9c3b0', { a: 'right' }); }); if (game.over!.reason) ui.para(game.over!.reason, L, 118 + d.rows.length * 17, 420, 11, '#a8a392'); if (pick + 1 < mods.length && ui.btn('n', 'NEXT MISSION', L, H - 58, 15)) { pick++; go('brief'); } if (ui.btn('a', 'AGAIN', L, H - 32, 13)) { cp = null; void launch(mods[pick], null); } if (ui.btn('mm', 'MENU', L + 90, H - 32, 13)) leave(); }
    else { ui.text('MISSION FAILED', L, H * 0.4, 22, '#b3261e', { b: true, sp: 2 }); ui.para(game.over!.reason, L, H * 0.4 + 24, 440, 12, '#b4af9d', 16); if (cp) { if (ui.btn('c', 'CONTINUE FROM CHECKPOINT', L, H - 92, 15)) void launch(mods[pick], cp); } if (ui.btn('a', 'RESTART MISSION', L, H - 64, 15)) { cp = null; void launch(mods[pick], null); } if (ui.btn('mm', 'MENU', L, H - 36, 12)) leave(); }
  } else if (screen === 'settings') {
    ui.begin(0.78); ui.text('SETTINGS', L, 48, 20, '#d8d2be', { b: true }); const w = 420; let y = 76; const sl = (id: string, l: string, v: number, a: number, b: number, f: (v: number) => string, step?: [number, number]) => { const n = ui.slider(id, l, v, a, b, L, y, w, f, step); y += 21; return n; };
    const old = JSON.stringify(settings); settings.sens = sl('se', 'Mouse (same as CS:GO)', settings.sens, 0.1, 6, (v) => v.toFixed(2), [0.05, 0.01]); settings.volume = sl('vo', 'Volume', settings.volume, 0, 1, (v) => Math.round(v * 100) + '%'); settings.music = sl('mu', 'Music', settings.music, 0, 1, (v) => Math.round(v * 100) + '%'); settings.fov = sl('fo', 'Field of view', settings.fov, 55, 95, (v) => v.toFixed(0)); settings.brightness = sl('br', 'Brightness', settings.brightness, 0.7, 1.6, (v) => v.toFixed(2));
    const tg = (id: string, l: string, v: string) => { ui.text(l, L, y, 11, '#a8a392'); const r = ui.btn(id, v, L + 150, y, 11); y += 21; return r; }; if (tg('lk', 'Picture', { ps1: 'COARSE (1998)', ps2: 'STANDARD (2002)', crisp: 'CLEAN (2006)' }[settings.look])) settings.look = ({ ps1: 'ps2', ps2: 'crisp', crisp: 'ps1' } as const)[settings.look]; if (tg('pm', `Realistic mode  (${keyName('picture')})`, picture.busy ? 'LOADING ' + Math.round(picture.progress * 100) + '%' : settings.picture === 'real' ? 'ON' : 'OFF') && !picture.busy) void setPicture(settings.picture === 'real' ? 'classic' : 'real'); ui.text(EARLY_ALL, L + 190, y - 21, 9, '#8a8574'); if (tg('ql', 'Realistic quality', wish() === 'auto' ? `AUTO (${(pipe.real?.quality ?? 'high').toUpperCase()})` : wish().toUpperCase())) { nextStep(); pipe.real?.setQuality(wish()); } if (tg('dt', 'Aiming dot', settings.dot ? 'ON (NOT IN EXPERT)' : 'OFF')) settings.dot = !settings.dot; if (tg('iv', 'Invert vertical look', settings.invert ? 'ON' : 'OFF')) settings.invert = !settings.invert; if (tg('ta', 'Aim with right button', settings.toggleAds ? 'TOGGLE' : 'HOLD')) settings.toggleAds = !settings.toggleAds; if (tg('fs', 'Full screen', settings.full ? 'ON' : 'OFF')) { settings.full = !settings.full; if (!settings.full && document.fullscreenElement) void document.exitFullscreen(); else void goFull(); } if (JSON.stringify(settings) !== old) apply(); if (ui.btn('b', 'BACK', L, H - 28, 14)) go(back);
  } else if (screen === 'controls') {
    ui.begin(0.86); ui.text('CONTROLS', L, 40, 20, '#d8d2be', { b: true }); ui.text(waiting ? 'Press the key or mouse button, or turn the wheel.  ESC: leave it.' : 'Click a key to change it.', L + 150, 40, 10, waiting ? '#b3261e' : '#8a8574'); const cw = Math.min(330, (W - L * 2) / 2), half = Math.ceil(LIST.length / 2);
    LIST.forEach(([a, b], i) => { const x = L + (i < half ? 0 : cw), y = 66 + (i % half) * 19, l = keysOf(a); if (ui.btn('k_' + a, waiting === a ? '...' : l.length ? keyLabel(a) : 'NO KEY', x, y, 10, { col: l.length ? '#d0cab7' : '#b3261e' }) && !waiting) { waiting = a; return; } ui.text(b, x + 104, y, 10, '#a09b8a'); });
    if (ui.btn('b', 'BACK', L, H - 18, 14) && !waiting) go(back); if (ui.btn('rk', 'DEFAULT KEYS', L + 90, H - 18, 11) && !waiting) { resetKeys(); saveSettings(); }
  } else if (screen === 'credits') { ui.begin(0.82); ui.text('CREDITS', L, 48, 20, '#d8d2be', { b: true }); let y = 80; for (const p of ['Photo textures: ambientCG and Poly Haven. Paintings and rugs: Cleveland Museum of Art open access. All CC0.', 'Recorded sound: CC0 recordings. Every source and author is listed in the project page.', 'Built with three.js and three-mesh-bvh.', 'All people, places and countries are invented.']) y = ui.para(p, L, y, 460, 12) + 6; if (ui.btn('b', 'BACK', L, H - 28, 14)) go(back); }
  else if (screen === 'error') { ui.begin(1); ui.text('Could not load the mission', L, 60, 16, '#b3261e', { b: true }); ui.para(err, L, 84, W - L * 2, 10); if (ui.btn('b', 'MENU', L, H - 28, 14)) leave(); }
  ui.end();
}
function leave() { gen++; game?.dispose(); game = null; pipe.fade = 1; pipe.hurt = pipe.dim = 0; pipe.grade = defaultGrade(); backdrop?.start(); if (audioOn) music.menu(true); go('menu'); }

let last = performance.now();
function loop(now: number) {
  requestAnimationFrame(loop); if (manual) return; const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (game && (screen === 'play' || screen === 'ready' || screen === 'pause' || (screen === 'over' && !game.over?.won))) { if (screen === 'play') pipe.fade = game.over ? pipe.fade : Math.min(1, pipe.fade + dt * 1.2); game.frame(picture.hold ? 0 : dt); dot(); } else if (backdrop && screen !== 'load' && screen !== 'over') { backdrop.draw(dt); if (audioOn) audio.update(dt); }
  if (screen !== 'play') draw(now); if (picture.busy || now - noticeT < 6000) switching();
}
/** Normal only, for learning: the use key where it would do something, and what has just been written in the notebook. */
function learn(g: Game) {
  const c = ui.c, w = g.reachWord, n = g.lastNote && g.time - g.lastNote.at < 4 + g.lastNote.text.length * 0.045 ? keyText(g.lastNote.text) : null; if (!w && !n) return; c.shadowColor = '#000'; c.shadowBlur = 3;
  if (w) ui.text(`${keyName('use')}  ${w}`, ui.w / 2, ui.h / 2 + 24, 10, 'rgba(226,222,205,.8)', { a: 'center' }); if (n) under(n); c.shadowBlur = 0;
}
function under(n: string) { const c = ui.c; c.shadowColor = '#000'; c.shadowBlur = 3; const bw = Math.min(ui.w - 120, 420), k = ui.lines(n, bw, 11); ui.para(n, (ui.w - bw) / 2, ui.h - 22 - (k - 1) * 15, bw, 11, 'rgba(226,222,205,.92)', 15); c.shadowBlur = 0; }
/** The one mark allowed on screen: a single dim pixel-dot, not in Expert. */
function dot() { const c = ui.c; if (screen !== 'play') return; if (game?.ending) { const say = game.over ? '' : game.ending.text; ui.show(!!say); if (say) { c.clearRect(0, 0, ui.w, ui.h); under(say); } return; } if (settings.level === 'normal' && game && !game.over) { ui.show(true); c.clearRect(0, 0, ui.w, ui.h); if (settings.dot && game.gun.ads < 0.3) { c.fillStyle = 'rgba(230,228,215,.4)'; c.fillRect(Math.floor(ui.w / 2), Math.floor(ui.h / 2), 1, 1); } learn(game); return; } const want = settings.dot && !expert && game && !game.over && game.gun.ads < 0.3 && !game.noGun, l = !expert && game && !game.over && game.cause && game.lastNote?.text.startsWith(game.cause.text) && game.time - game.lastNote.at < 4 + game.lastNote.text.length * 0.045 ? game.lastNote.text : null; /* Hard reads why the alarm went, and nothing else */ ui.show(!!want || !!l); if (!want && !l) return; c.clearRect(0, 0, ui.w, ui.h); if (l) under(keyText(l)); if (!want) return; c.fillStyle = `rgba(230,228,215,${game!.canReach ? 0.75 : 0.32})`; c.fillRect(Math.floor(ui.w / 2), Math.floor(ui.h / 2), 1, 1); }
function switching() { const c = ui.c, x = 44, y = ui.h - 40, say = picture.busy ? '' : picture.error || note; if (!say && !picture.busy) return; if (screen === 'play' && (picture.busy || ui.el.style.display === 'none')) { ui.show(true); c.clearRect(0, 0, ui.w, ui.h); } /* the dot and the hints of Normal, drawn just before, stay */ if (say) { c.shadowColor = '#000'; c.shadowBlur = 3; const w = ui.w - 2 * x; ui.para(say, x, screen === 'play' ? 30 : y - 16 * (ui.lines(say, w, 11) - 1), w, 11, '#c2bdab', 16); c.shadowBlur = 0; return; } ui.text('Loading ' + picture.what, x, y, 10, '#8a8574'); ui.line(x, y + 8, 220, '#24231f'); ui.line(x, y + 8, 220 * picture.progress, '#b3261e'); }
let manual = false;
(async () => {
  apply(); if (settings.picture === 'real' && !q.has('classic')) await setPicture('real'); mods = (await Promise.all(missions.map((m) => again(/^(?!.*\/hd-)/, m.load)))).sort((a, b) => a.info.order - b.info.order); const auto = q.get('auto');
  if (auto) { const m = mods.find((x) => x.info.id === auto) ?? mods[+auto - 1]; settings.level = q.has('expert') ? 'expert' : q.has('normal') ? 'normal' : 'hard'; expert = q.has('expert'); pick = mods.indexOf(m); await launch(m, null); if (q.has('manual')) { manual = true; pipe.fade = 1; ui.show(false); } }
  else { backdrop = new Backdrop(pipe); backdrop.start(); go('title'); }
  // hooks for automated playtests
  Object.assign(window, { ce: { get game() { return game; }, pipe, picture, setPicture, input, settings, THREE, DT, G, relaunch: (snap: Snapshot | null) => launch(mods[pick], snap), play: (id: string) => launch(mods[pick = mods.findIndex((m) => m.info.id === id)], null), render: (a = 1) => { game!.draw(1 / 60, a); }, advance: (sec: number) => { for (let i = 0; i < sec / DT; i++) { game!.step(DT); for (const n of game!.npcs) { n.sync(1); if (i % 2 === 0) n.model.update(DT * 2, n.state); } } } }, ready: true });
})().catch((e) => { console.error(e); err = String(e); go('error'); Object.assign(window, { ready: true, error: String(e) }); });
requestAnimationFrame(loop);
document.addEventListener('visibilitychange', () => { if (document.hidden) input.onPause(); });
