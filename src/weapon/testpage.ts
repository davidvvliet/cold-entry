/**
 * Pistol range for development: gun-test.html
 *   mouse look (click to capture), WASD, shift slow, C crouch, space, LMB, RMB, R / hold R, X, T, B slide lock, V takedown, G throw, E interact, F inspect, 1 pistol, 3 knife (LMB slash, RMB stab), Z climb, Q over, Tab book
 *   ?bare hides the buttons, ?light=0.4 dims, ?look=ps1|ps2|crisp, ?supp=good|worn|ruined|none, ?cold=1
 *   window.pose({ do: 'reload', t: 0.6, ads: true, ... }) runs the gun to an exact moment and freezes there.
 */
import * as THREE from 'three';
import { Pipeline, type Look } from '../core/pipeline';
import { MeshBuilder } from '../core/mesh';
import { toDynamic } from '../core/toMesh';
import { G, setProbe, type Probe, type PsMaterial } from '../core/psmaterial';
import { texturesReady } from '../core/assets';
import { Rng } from '../core/rng';
import { Pistol, type Jam, type PistolInput, type PistolOptions } from './pistol';
import { LongGun, WORK, type GunName } from './longgun';
import { longGun } from './tubegun';
import { GUN } from './guns';
import type { Dress } from './hands';
import { ViewModel, type ViewContext, type WeaponName } from './viewmodel';

const q = new URLSearchParams(location.search), num = (k: string, d: number) => parseFloat(q.get(k) ?? String(d));
const pipe = new Pipeline(document.getElementById('c') as HTMLCanvasElement); pipe.look = (q.get('look') ?? 'ps2') as Look; pipe.resize();
const cam = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 120), scene = new THREE.Scene();
G.uFog.value.set(12, 60, 1); G.uFogColor.value.setRGB(0.1, 0.11, 0.13);

const b = new MeshBuilder(), tex = { floor: 'concrete_floor', wall: 'concrete_wall', wood: 'desk_wood' }; b.tess = 4;
b.box(tex.floor, [8, 0.2, 34], [0, -0.1, -13]); b.box(tex.wall, [0.3, 3.4, 34], [-4, 1.7, -13]); b.box(tex.wall, [0.3, 3.4, 34], [4, 1.7, -13]); b.box(tex.wall, [8, 3.4, 0.3], [0, 1.7, -30]); b.box(tex.wall, [8, 3.4, 0.3], [0, 1.7, 4]); b.box(tex.floor, [8, 0.2, 34], [0, 3.5, -13]);
b.box(tex.wood, [2.6, 0.06, 0.6], [-2.4, 0.95, -1.6]);
for (const [x, z] of [[-1.4, -7], [0, -10], [1.6, -15], [-0.6, -22]]) { b.box(tex.wood, [0.5, 1.2, 0.05], [x, 1.2, z]); b.box('plaster_cracked', [0.32, 0.32, 0.01], [x, 1.45, z + 0.03]); b.cyl('rust_metal', 0.03, 0.03, 0.9, [x, 0.3, z]); }
const room = toDynamic(b); scene.add(room);
const light = num('light', 1), probe: Probe = { amb: new THREE.Color(0.42, 0.45, 0.52).multiplyScalar(light), key: new THREE.Color(1.0, 0.9, 0.72).multiplyScalar(light), dir: new THREE.Vector3(...((q.get('dir') ?? '0.45,0.8,0.35').split(',').map(Number) as [number, number, number])).normalize(), flash: 0 };
setProbe(room.userData.mats as PsMaterial[], { ...probe, dir: new THREE.Vector3(0.2, 0.9, 0.3).normalize() });
const holeGeo = new THREE.CircleGeometry(0.02, 6), holeMat = new THREE.MeshBasicMaterial({ color: 0x080808 }), ray = new THREE.Raycaster();

const opts = (): PistolOptions => ({ mags: (q.get('mags') ?? '13,13,13').split(',').map(Number), chambered: q.get('chamber') !== '0', suppressor: (q.get('supp') ?? 'good') as 'good', jams: num('jams', 1) });
let gun = new Pistol(opts(), new Rng(num('seed', 7))), pistol = gun, vm = new ViewModel();
/** a captured gun in the hand: ?long=mp5, or pose({ long: 'mp5' }) */ const capture = (n: GunName, o: { mag?: number; chamber?: boolean } = {}) => longGun({ name: n, mag: o.mag ?? GUN[n].rounds, spare: [n === 'ferrant' ? 6 : GUN[n].rounds], chambered: o.chamber ?? true }, 0, new Rng(3)); vm.camera.aspect = cam.aspect;
const inp: PistolInput = { firePressed: false, fireHeld: false, ads: false, reloadPressed: false, reloadHeld: false, rackPressed: false, checkPressed: false, lockPressed: false };
const ctx: ViewContext = { speed: 0, crouched: false, grounded: true, lean: 0, lookDX: 0, lookDY: 0, busy: false, cold: num('cold', 0), dirt: 0, expert: false, wall: 0 };
const key = new Set<string>(); let yaw = 0, pitch = 0, slow = 1, frozen = false, px = 0, pz = 1.5, eye = 1.65, vy = 0, h = 0, log = '';
const cases: { m: THREE.Object3D; v: THREE.Vector3 }[] = [];
vm.onCase = (p, v) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.019, 6), new THREE.MeshBasicMaterial({ color: 0x8a6a30 })); m.position.copy(p).applyMatrix4(cam.matrixWorld); scene.add(m); cases.push({ m, v: v.clone().applyQuaternion(cam.quaternion) }); };
const book = () => { const c = document.createElement('canvas'); c.width = 256; c.height = 360; const g = c.getContext('2d')!; g.fillStyle = '#d8cfb4'; g.fillRect(0, 0, 256, 360); g.strokeStyle = '#a9b4b8'; for (let y = 48; y < 350; y += 22) { g.beginPath(); g.moveTo(8, y); g.lineTo(248, y); g.stroke(); } g.fillStyle = '#26304a'; g.font = 'bold 20px Georgia'; ['CHECK-IN 22:40', 'Weiss   Mohr   Adler', 'Safe: 4 1 9', 'Garage, level B2', 'Do not be seen.'].forEach((s, i) => g.fillText(s, 12, 42 + i * 44)); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; return t; };
let tex0: THREE.Texture | null = null;

function shoot() { const { origin, dir } = vm.boreWorld(cam); ray.set(origin, dir); const hit = ray.intersectObject(room, true)[0]; if (hit) { const m = new THREE.Mesh(holeGeo, holeMat); m.position.copy(hit.point).addScaledVector(hit.face!.normal, 0.004); m.lookAt(hit.point.clone().add(hit.face!.normal)); scene.add(m); } }
function sim(dt: number) {
  const f = (+key.has('KeyW') - +key.has('KeyS')), s = (+key.has('KeyD') - +key.has('KeyA')), sp = (f || s ? 1 : 0) * (key.has('ShiftLeft') ? 1.7 : ctx.crouched ? 1.9 : 4.4);
  if (!frozen) { ctx.speed += (sp - ctx.speed) * (1 - Math.exp(-dt * 12)); ctx.strafe = s * ctx.speed; if (sp) { const l = Math.hypot(f, s); px += (-Math.sin(yaw) * f + Math.cos(yaw) * s) / l * sp * dt; pz += (-Math.cos(yaw) * f - Math.sin(yaw) * s) / l * sp * dt; px = Math.max(-3.6, Math.min(3.6, px)); pz = Math.max(-28, Math.min(3.6, pz)); } if (!up && (h > 0 || vy > 0)) { vy -= 15 * dt; h = Math.max(0, h + vy * dt); if (h === 0) vy = 0; } ctx.grounded = h === 0; ctx.wall = c01((0.9 - (Math.cos(yaw) > 0 ? 0 : 0) - Math.min(pz + 29.85, 4 - Math.abs(px) * 1)) * 2) * 0; }
  lift(dt); gun.step(dt, inp, ctx); inp.firePressed = inp.reloadPressed = inp.rackPressed = inp.checkPressed = inp.lockPressed = false; ctx.lookDX = ctx.lookDY = 0;
  for (const e of gun.events.splice(0)) { if (e.type === 'fire') { place(); shoot(); } log = (JSON.stringify(e).slice(1, -1) + '\n' + log).split('\n').slice(0, 7).join('\n'); }
}
const c01 = (x: number) => Math.max(0, Math.min(1, x));
let worldFov = 72;
function place() { eye += ((ctx.crouched ? 0.95 : 1.65) - eye) * 0.2; const v = gun.viewPunch; const cr = Math.max(low, 0); cam.position.set(px, eye + h - 0.87 * cr * cr * (3 - 2 * cr), pz); cam.rotation.set(pitch + v.pitch, yaw + v.yaw, v.roll, 'YXZ'); cam.fov = worldFov * (1 - 0.2 * gun.ads); cam.aspect = pipe.width / pipe.height; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
function view(dt: number) { place(); vm.camera.aspect = cam.aspect; vm.sync(cam); vm.long = gun instanceof LongGun ? gun : vm.long; vm.update(dt, pistol, ctx, probe); G.uPointPos.value.copy(vm.muzzle).applyMatrix4(cam.matrixWorld); G.uPointCol.value.setRGB(3 * vm.flash, 2.1 * vm.flash, 1.1 * vm.flash); }
const draw = () => pipe.render(scene, cam, vm.scene, vm.camera);

/** the body goes up as in player.ts, a moment after the hands have reached the edge */
let up: { t: number; dur: number; rise: number; z: number; over: boolean } | null = null;
const climb = (rise: number, dur: number, over: boolean) => { vm.action('climb', { dur, rise, over }); up = { t: 0, dur, rise, z: pz, over }; ledge.visible = true; ledge.position.set(px, rise, pz - 0.33); ledge.scale.set(1, rise, over ? 0.3 : 2); };
function lift(dt: number) {
  if (!up) return; up.t += dt / up.dur; const t = Math.min(1, up.t), e = (x: number) => { x = c01(x); return x * x * x * (x * (x * 6 - 15) + 10); }, x = Math.max(0, (t - 0.3) / 0.7); // as Player.climb
  h = up.rise * (e((t + 0.02) / (up.over ? 0.46 : 0.62)) - (up.over ? e((t - 0.56) / 0.44) : 0)); low = e((t + 0.06) / (up.over ? 0.44 : 0.56)) - (up.over ? 0.5 * e((t - 0.6) / 0.4) : 0); pz = up.z - (up.over ? 1.5 : 0.75) * x * x * (3 - 2 * x); vy = 0; if (t >= 1) { up = null; if (!frozen) { h = 0; low = 0; ledge.visible = false; } }
}
let low = 0; const ledge = (() => { const m = new MeshBuilder(); m.tess = 0.5; m.box('brick', [3, 1, 1], [0, -0.5, -0.5]); const g = toDynamic(m); setProbe(g.userData.mats as PsMaterial[], probe); g.visible = false; scene.add(g); return g; })();
const DO: Record<string, () => void> = {
  fire: () => { inp.firePressed = true; }, reload: () => { inp.reloadPressed = true; }, magcheck: () => { inp.reloadPressed = inp.reloadHeld = true; }, rack: () => { inp.rackPressed = true; }, presscheck: () => { inp.checkPressed = true; }, lock: () => { inp.lockPressed = true; },
  stovepipe: () => gun.force('stovepipe' as Jam), dud: () => gun.force('dud'), ftf: () => gun.force('ftf'), takedown: () => vm.action('takedown'), throw: () => vm.action('throw'), interact: () => vm.action('interact'), interactHeld: () => vm.action('interact', { dur: 2 }), interactEnd: () => vm.action('interactEnd'), inspect: () => vm.action('inspect', { trick: false }), trick: () => vm.action('inspect', { trick: true }), inspectEnd: () => vm.action('inspectEnd'), stow: () => { vm.stow(true); }, unstow: () => { vm.stow(false); }, slash: () => vm.action('slash'), stab: () => vm.action('stab'), knifeKill: () => vm.action('knifeKill'), knife: () => { vm.equip('knife'); }, pistol: () => { vm.equip('pistol'); },
  mode: () => { inp.lockPressed = true; }, burst: () => { inp.firePressed = inp.fireHeld = true; }, stop: () => { inp.fireHeld = false; }, long: () => { vm.equip('long'); }, pick: () => vm.action('pick'),
  climb: () => climb(num('rise', 0.95), num('dur', 0.8), false), over: () => climb(num('rise', 0.95), num('dur', 1.1), true), drag: () => vm.action('drag'), dragEnd: () => vm.action('dragEnd'), holster: () => vm.action('holster'), draw: () => vm.action('draw'),
  book: () => vm.setNotebook((tex0 ??= book())), bookoff: () => vm.setNotebook(null), reach: () => { vm.reach = !vm.reach; }, grasp: () => { vm.grasp = !vm.grasp; }, /* the shotgun from his back, the first time and later, and back again */ sling: () => { vm.heavy = true; vm.equip('long'); }, slingFirst: () => { vm.heavy = true; vm.shown = false; vm.equip('long'); }, slingBack: () => { vm.equip('pistol'); }, none: () => {},
};
/** one of the above, or a rare movement by name: 'trick:catch' */
const perform = (d: string) => { if (d.startsWith('trick:')) vm.action('inspect', { trick: d.slice(6) }); else DO[d](); };
/** Reset, optionally do some things first, then run to `t` seconds after the last one and stop. */
function setPose(o: { do?: string; first?: string[]; gap?: number; t?: number; ads?: boolean; mags?: number[]; chamber?: boolean; supp?: PistolOptions['suppressor']; ctx?: Partial<ViewContext>; reach?: boolean; pitch?: number; yaw?: number; hold?: boolean; lockOn?: boolean; weapon?: WeaponName; long?: GunName; mag?: number; at?: number[]; /** beside every picture of `at` a second one from there: turn, height, metres, point of the picture, field of view */ side?: number[]; jam?: string; fov?: number; dress?: Dress } = {}) {
  frozen = true; gun = new Pistol({ ...opts(), jams: 0, ...(o.mags ? { mags: o.mags } : {}), ...(o.chamber !== undefined ? { chambered: o.chamber } : {}), ...(o.supp ? { suppressor: o.supp } : {}) }, new Rng(3)); vm = new ViewModel(); vm.dress(o.dress ?? null); vm.camera.aspect = cam.aspect; gun.lockOn = !!o.lockOn; pistol = gun; if (o.long) { gun = vm.long = capture(o.long, { mag: o.mag, chamber: o.chamber }); vm.prepare(o.long); } vm.equip(o.weapon ?? (o.long ? 'long' : 'pistol'), true); up = null; h = low = 0; ledge.visible = false;
  Object.assign(inp, { firePressed: false, fireHeld: false, ads: !!o.ads, reloadHeld: false }); Object.assign(ctx, { speed: 0, crouched: false, grounded: true, lean: 0, lookDX: 0, lookDY: 0, busy: false, strafe: 0, wall: 0, cold: num('cold', 0) }, o.ctx ?? {}); yaw = o.yaw ?? 0; pitch = o.pitch ?? 0; px = 0; pz = 1.5;
  vm.reach = !!o.reach; const run = (s: number) => { for (let i = 0; i < Math.round(s * 120); i++) { sim(1 / 120); view(1 / 120); } };
  worldFov = o.fov ?? 72; run(0.8); if (o.jam) { gun.force(o.jam as Jam); run(0.05); } for (const d of o.first ?? []) { perform(d); run(o.gap ?? 0.35); inp.reloadHeld = false; } perform(o.do ?? 'none');
  if (o.at) { const out: string[] = []; let t = 0; for (const x of o.at) { run(x - t); t = x; view(0); draw(); out.push(pipe.renderer.domElement.toDataURL('image/png')); if (o.side) { beside(o.side); out.push(pipe.renderer.domElement.toDataURL('image/png')); } } return out; }
  run(o.t ?? 0); view(0); draw(); return gun.state;
}
const eye2 = new THREE.PerspectiveCamera(30, 1, 0.01, 20), nothing = new THREE.Scene();
function beside([az, el, d, x, y, z, fov]: number[]) { const k = vm.camera; eye2.fov = fov ?? 30; eye2.aspect = cam.aspect; eye2.updateProjectionMatrix(); eye2.position.set(x + Math.sin(az) * Math.cos(el) * d, y + Math.sin(el) * d, z + Math.cos(az) * Math.cos(el) * d).applyMatrix4(k.matrixWorld); eye2.lookAt(new THREE.Vector3(x, y, z).applyMatrix4(k.matrixWorld)); eye2.updateMatrixWorld(); pipe.render(nothing, cam, vm.scene, eye2); }
/** Steps through an action at 120 Hz (optionally broken off by another after `cut` seconds) and gives, for knife or gun and both hands, the longest way in one frame, the hardest change of it (a jump shows here), and the longest frame in ms. */
function trace(o: { do: string; weapon?: WeaponName; long?: GunName; mag?: number; chamber?: boolean; first?: string[]; gap?: number; cut?: number; then?: string; to?: number; ctx?: Partial<ViewContext> }) {
  setPose({ first: o.first, gap: o.gap, weapon: o.weapon, long: o.long, mag: o.mag, chamber: o.chamber, ctx: o.ctx }); const up = () => (vm.knife.visible ? vm.knife : vm.model.root.visible ? vm.model.root : vm.long && vm.prepare(vm.long.name).model.root.visible ? vm.prepare(vm.long.name).model.root : null); let held: THREE.Object3D = up() ?? vm.model.root; const nodes = () => [(held = up() ?? held), vm.right.group, vm.left.group], n = Math.round((o.to ?? 1.2) * 120), was = nodes().map((x) => x.position.clone()), vel = was.map(() => new THREE.Vector3()), wq = nodes().map((x) => x.quaternion.clone()), rows = was.map(() => ({ way: 0, jerk: 0, at: 0, turn: 0 })); let ms = 0, name = nodes()[0];
  /** how far each wrist is bent against its forearm, degrees: toward the thumb (below 0) and the little finger, in (below 0) and back */ const bend = [[0, 0, 0, 0], [0, 0, 0, 0]];
  for (let i = 0; i < n; i++) {
    if (i === 0) perform(o.do); if (o.then && i === Math.round((o.cut ?? 0) * 120)) perform(o.then); const t0 = performance.now(); sim(1 / 120); view(1 / 120); ms = Math.max(ms, performance.now() - t0); [vm.right, vm.left].forEach((h, k) => { if (!h.group.visible || h.group.position.y < -0.24) return; const f = h.fore, d = Math.atan2(h.left ? -f.x : f.x, f.z) / Math.PI * 180, e = Math.atan2(f.y, Math.hypot(f.x, f.z)) / Math.PI * 180, w = bend[k]; w[0] = Math.min(w[0], d); w[1] = Math.max(w[1], d); w[2] = Math.min(w[2], e); w[3] = Math.max(w[3], e); });
    nodes().forEach((x, k) => { const d = x.position.clone().sub(was[k]), hid = k === 0 && x !== name || Math.max(x.position.y, was[k].y) < -0.24, j = d.distanceTo(vel[k]), r = rows[k]; if (!hid) { r.way = Math.max(r.way, d.length()); r.turn = Math.max(r.turn, x.quaternion.angleTo(wq[k]) / Math.PI * 180); if (j > r.jerk) { r.jerk = j; r.at = i / 120; } } vel[k].copy(d); was[k].copy(x.position); wq[k].copy(x.quaternion); }); name = nodes()[0];
  }
  return { rows: rows.map((r) => [+(r.way * 1000).toFixed(1), +(r.jerk * 1000).toFixed(1), +r.at.toFixed(3), +r.turn.toFixed(1)]), bend: bend.map((b) => b.map(Math.round)), ms: +ms.toFixed(2) };
}
const w = window as unknown as Record<string, unknown>; Object.assign(w, { pose: setPose, trace, pipe, vmRef: () => vm, gunRef: () => gun, THREE, cam, redraw: () => { view(0); draw(); } });

const ui = document.getElementById('ui')!, status = document.createElement('div'); status.id = 's';
if (q.get('long') && q.get('long')! in WORK) { gun = capture(q.get('long') as GunName); vm.prepare(q.get('long') as GunName); vm.long = gun as LongGun; vm.equip('long', true); }
if (q.has('bare')) ui.remove(); else { for (const k of ['stovepipe', 'dud', 'ftf', 'lock', 'takedown', 'throw', 'interact', 'knife', 'pistol', 'slash', 'stab', 'knifeKill', 'inspect', 'trick', 'inspectEnd', 'interactHeld', 'interactEnd', 'climb', 'over', 'reach', 'holster', 'draw', 'drag', 'dragEnd']) { const e = document.createElement('button'); e.textContent = k; e.onclick = DO[k]; ui.append(e); } const s = document.createElement('button'); s.textContent = 'slow motion'; s.onclick = () => { slow = slow === 1 ? 0.15 : 1; }; const r = document.createElement('button'); r.textContent = 'reset'; r.onclick = () => gun.reset(opts()); ui.append(s, r, status); }
const canvas = pipe.renderer.domElement; canvas.onclick = () => { void canvas.requestPointerLock(); }; addEventListener('resize', () => pipe.resize()); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mousemove', (e) => { if (document.pointerLockElement !== canvas) return; const k = 0.0012 * (1 - gun.ads * 0.35), dx = -e.movementX * k, dy = -e.movementY * k; yaw += dx; pitch = Math.max(-1.5, Math.min(1.5, pitch + dy)); ctx.lookDX += dx; ctx.lookDY += dy; });
addEventListener('mousedown', (e) => { if (document.pointerLockElement !== canvas) return; if (vm.weapon === 'knife') { vm.action(e.button ? 'stab' : 'slash'); return; } if (e.button === 0) inp.firePressed = inp.fireHeld = true; if (e.button === 2) inp.ads = true; }); addEventListener('mouseup', (e) => { if (e.button === 0) inp.fireHeld = false; if (e.button === 2) inp.ads = false; });
const bind: Record<string, string> = { Digit1: 'pistol', Digit3: 'knife', KeyE: 'interact', KeyQ: 'over', KeyZ: 'climb', KeyX: 'rack', KeyT: 'presscheck', KeyB: 'lock', KeyV: 'takedown', KeyG: 'throw', KeyF: 'inspect' };
addEventListener('keydown', (e) => { if (e.repeat) return; key.add(e.code); if (e.code === 'Tab') { e.preventDefault(); DO.book(); } if (e.code === 'KeyR') inp.reloadPressed = inp.reloadHeld = true; else if (bind[e.code]) DO[bind[e.code]](); if (e.code === 'KeyC') ctx.crouched = !ctx.crouched; if (e.code === 'Space' && h === 0) vy = 4.6; }); addEventListener('keyup', (e) => { key.delete(e.code); if (e.code === 'KeyR') inp.reloadHeld = false; if (e.code === 'Tab') DO.bookoff(); });

let last = performance.now(), acc = 0;
function loop(now: number) {
  requestAnimationFrame(loop); if (frozen) return; const dt = Math.min(0.05, (now - last) / 1000) * slow; last = now; acc += dt; while (acc >= 1 / 120) { sim(1 / 120); acc -= 1 / 120; }
  view(dt); for (const c of cases) if (c.m.position.y > 0.01) { c.v.y -= 9.81 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += dt * 20; if (c.m.position.y < 0.01 && Math.abs(c.v.y) > 0.6) { c.m.position.y = 0.011; c.v.multiplyScalar(0.4); c.v.y = Math.abs(c.v.y); } }
  draw(); status.textContent = `${gun.state}  chamber ${gun.chamber}  mag ${gun.magIn}  hand ${gun.hand}  pouch ${gun.pouch}  wear ${gun.wear.toFixed(2)}  lock ${gun.lockOn}\n${log}`;
}
void texturesReady().then(() => { view(0); draw(); requestAnimationFrame(loop); w.ready = true; });
