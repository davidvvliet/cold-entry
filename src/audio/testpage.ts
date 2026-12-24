// Sound test bench: a button per sound, spaces, occlusion, distance. Opened from snd-test.html in development.
import { audio } from './audio';
import type { Handle } from './audio';
import { music } from './music';
import { SPACE_NAMES, buildImpulse } from './impulse';
import type { Space } from './impulse';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const val = (id: string) => +$<HTMLInputElement>(id).value;
const loops = new Map<string, Handle>();
let orbit = false, phase = 0;

function where() {
  const d = val('dist'); if (d <= 0) return undefined;
  const a = val('ang') * Math.PI / 180 + phase;
  return { x: Math.sin(a) * d, y: 1.4, z: -Math.cos(a) * d };
}
audio.setListener({ x: 0, y: 1.65, z: 0 }, { x: 0, y: 0, z: -1 }, { x: 0, y: 1, z: 0 });
audio.setOcclusionTest(() => val('occ'));

async function start() {
  await audio.init(); $('init').textContent = 'Loading';
  await audio.load(f => { $('stat').textContent = `${Math.round(f * 100)}%`; }); $('init').textContent = 'Ready';
}
$('init').onclick = () => void start();

const sel = $<HTMLSelectElement>('space');
for (const s of SPACE_NAMES) sel.add(new Option(s, s, s === 'office', s === 'office'));
sel.onchange = () => audio.setSpace(sel.value as Space, .6);
$('muf').oninput = () => audio.setMuffle(val('muf'));
$('orbit').onclick = () => { orbit = !orbit; $('orbit').classList.toggle('on', orbit); };
$('stop').onclick = () => { audio.stopAll(); loops.clear(); document.querySelectorAll('main .on').forEach(b => b.classList.remove('on')); };

const list = $('list');
const section = (t: string) => { const h = document.createElement('h2'); h.textContent = t; const g = document.createElement('div'); g.className = 'g'; list.append(h, g); return g; };
const button = (g: HTMLElement, t: string, f: (b: HTMLButtonElement) => void) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => f(b); g.append(b); };

const seq = section('sequences');
const later = (s: number, f: () => void) => setTimeout(f, s * 1000);
button(seq, 'three shots, brass on concrete', () => [0, .55, 1.3].forEach(t => { audio.play('gun_supp', { delay: t }); audio.play('casing_concrete', { delay: t + .5, pos: { x: .9, y: 0, z: -.1 } }); }));
button(seq, 'locked slide, then work it', () => { audio.play('gun_supp_locked'); audio.play('gun_slide_back', { delay: 1 }); audio.play('gun_slide_fwd', { delay: 1.35 }); });
button(seq, 'reload', () => { audio.play('gun_mag_out'); audio.play('cloth', { delay: .35 }); audio.play('gun_mag_in', { delay: 1.15 }); audio.play('gun_slide_fwd', { delay: 1.6 }); });
button(seq, 'jog on stone', () => { for (let i = 0; i < 8; i++) later(i * .36, () => audio.play('step_stone')); });
button(seq, 'slow walk on tile', () => { for (let i = 0; i < 6; i++) later(i * .72, () => audio.play('step_soft_tile')); });
button(seq, 'guard walks past', () => { for (let i = 0; i < 16; i++) later(i * .55, () => audio.play('step_tile', { pos: { x: -10 + i * 1.3, y: 0, z: -4 }, gain: .8 })); });
const mus = section('music');
for (const [t, f] of [['menu on', () => music.menu(true)], ['menu off', () => music.menu(false)], ['spotted', () => music.sting('spotted')], ['alarm', () => music.sting('alarm')], ['complete', () => music.complete()], ['failed', () => music.failed()]] as const) button(mus, t, f);

const group = (n: string) => n.startsWith('step') ? 'steps' : /^(gun|casing|bullet|enemy)/.test(n) ? 'weapons' : audio.info(n)!.bus;
const groups = new Map<string, HTMLElement>();
for (const n of audio.names) {
  if (n.startsWith('music_')) continue;
  const k = group(n), g = groups.get(k) ?? section(k); groups.set(k, g);
  button(g, `${n}${audio.info(n)!.files.length > 1 ? ' ' + audio.info(n)!.files.length : ''}`, b => {
    if (audio.info(n)!.loop) {
      const h = loops.get(n); if (h && !h.ended) { h.stop(.5); loops.delete(n); b.classList.remove('on'); return; }
      loops.set(n, audio.play(n, { pos: audio.info(n)!.bus === 'amb' ? undefined : where() })); b.classList.add('on');
    } else audio.play(n, { pos: where() });
  });
}

let last = performance.now(), an: AnalyserNode | null = null;
const cv = $<HTMLCanvasElement>('scope'), g2 = cv.getContext('2d')!, buf = new Float32Array(2048);
function frame(t: number) {
  const dt = Math.min(.1, (t - last) / 1000); last = t;
  if (orbit) { phase += dt * .8; const p = where(); if (p) for (const h of loops.values()) h.setPos(p); }
  $('distv').textContent = val('dist') ? `${val('dist')} m` : 'in hand';
  audio.update(dt); music.setTension(val('ten'));
  if (audio.ctx && !an) { an = audio.ctx.createAnalyser(); an.fftSize = 2048; audio.tap.connect(an); }
  if (an) {
    an.getFloatTimeDomainData(buf); let pk = 0; g2.clearRect(0, 0, 220, 44); g2.strokeStyle = '#b9a45a'; g2.beginPath();
    for (let i = 0; i < 2048; i++) { pk = Math.max(pk, Math.abs(buf[i])); if (i % 8 === 0) g2.lineTo(i / 2048 * 220, 22 - buf[i] * 21); }
    g2.stroke(); const d = audio.debug; $('stat').textContent = `${d.state} ${d.voices} voices, ${d.hrtf} hrtf, peak ${(20 * Math.log10(pk + 1e-6)).toFixed(0)} dB, rooms ${d.rooms.join('+')}`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
Object.assign(window, { audio, music, buildImpulse });
