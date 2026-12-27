/**
 * The realistic gun without the game: gun-test.html?hd   Plain WebGL and three's stock material, only to judge maps, skinning and poses.
 *   window.pose({ do: 'reload', t: 0.6, ads: true }) as in testpage.ts;  window.study({ yaw, pitch, dist, at: [x,y,z], fov, slide, nocan, hands })  drag to turn, wheel to come closer
 *   window.guns([{ name, yaw, pitch, dist, at, lod, classic }])   the guards' guns, realistic or classic, side by side
 */
import * as THREE from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { Rng } from '../core/rng';
import { GUN, gunMesh, type GunName } from './guns';
import { HdGuns, HdHeld } from './hdGuns';
import { LongGun } from './longgun';
import { longGun } from './tubegun';
import { HdPeople } from '../actors/hdPeople';
import { CharacterModel, charactersReady, type Outfit } from '../actors/characterModel';
import { HdWeapon } from './hdWeapon';
import { Pistol, type PistolInput } from './pistol';
import { ViewModel, type ViewContext, type WeaponName } from './viewmodel';

const q = new URLSearchParams(location.search), canvas = document.getElementById('c') as HTMLCanvasElement, r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); canvas.style.imageRendering = 'auto';
r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = parseFloat(q.get('exp') ?? '1.15'); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setPixelRatio(1);
const size = () => { r.setSize(innerWidth, innerHeight, false); }; size(); addEventListener('resize', () => { size(); draw(); });
// a room to reflect: dark walls, a long soft box above, a window at the side, a warm lamp behind
function room(dark: boolean) {
  const s = new THREE.Scene(), box = (w: number, h: number, d: number, x: number, y: number, z: number, c: THREE.ColorRepresentation, k: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); }; const e = dark ? 0.12 : 1;
  box(10, 6, 10, 0, 0, 0, 0x6a6864, 0.16 * e); box(10, 0.1, 10, 0, -2.9, 0, 0x5a4c40, 0.12 * e); box(1.4, 0.05, 5, 0.6, 2.8, -1, 0xfff4e4, 9 * (dark ? 0.5 : 1)); box(0.05, 2.6, 1.6, -4.9, 0.6, -1.5, 0xdfe9ff, 7 * e); box(0.05, 2, 0.7, 4.9, 0.8, 1.2, 0xffe2bd, 6 * e); box(1.6, 1.6, 0.05, 1.5, 0.2, -4.9, 0xbfd0ff, 1.4 * e); return s;
}
const pm = new THREE.PMREMGenerator(r), dark = q.has('dark'), env = pm.fromScene(room(dark), 0.012).texture;
const sun = new THREE.DirectionalLight(0xfff0dc, dark ? 0.8 : 2.2); sun.position.set(0.25, 0.8, 0.15); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -0.45, right: 0.45, top: 0.45, bottom: -0.45, near: 0.1, far: 1.8 }); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.0006; sun.shadow.radius = 3;
const back = new THREE.Color(q.has('bg') ? '#' + q.get('bg') : 0x2b2c2e).multiplyScalar(dark ? 0.15 : 1); const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
let vm = new ViewModel(), gun = new Pistol({ mags: [13, 13, 13], chambered: true, suppressor: 'good', jams: 0 }, new Rng(3)), hd: HdWeapon, own = false;
const world = new THREE.PerspectiveCamera(72, 16 / 9, 0.05, 120), probe = { amb: new THREE.Color(0.4, 0.4, 0.4), key: new THREE.Color(1, 1, 1), dir: new THREE.Vector3(0.3, 0.9, 0.3).normalize(), flash: 0 };
const ctx = (): ViewContext => ({ speed: 0, crouched: false, grounded: true, lean: 0, lookDX: 0, lookDY: 0, busy: false, cold: 0, dirt: 0, expert: false, wall: 0 } as ViewContext), inp = (): PistolInput => ({ firePressed: false, fireHeld: false, ads: false, reloadPressed: false, reloadHeld: false, rackPressed: false, checkPressed: false, lockPressed: false });
function draw() {
  if (!hd) return; const c = own ? cam : vm.camera; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); hd.sync(vm.scene, vm.right, vm.left); const off: THREE.Object3D[] = [];
  vm.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.name.startsWith('hd_') && !(o as THREE.SkinnedMesh).isSkinnedMesh && o.visible) { off.push(o); o.visible = false; } });
  vm.scene.add(hd.group, sun, sun.target); vm.scene.environment = env; vm.scene.background = back; for (const m of hd.right?.meshes ?? []) m.visible &&= show.hands; for (const m of hd.left?.meshes ?? []) m.visible &&= show.hands; hd.group.children.forEach((o) => { if (show.nocan && o.name === 'hd_can') o.visible = false; });
  r.render(vm.scene, c); for (const o of off) o.visible = true;
}
const show = { hands: true, nocan: false };
interface Pose { do?: string; t?: number; ads?: boolean; first?: string[]; gap?: number; weapon?: WeaponName; at?: number[]; dur?: number; rise?: number; long?: GunName; mag?: number; chamber?: boolean; side?: number[]; jam?: string; /** field of view of the game */ fov?: number }
/** a second eye beside the hands: turned about the upright, raised, metres away from a point of the picture */
function beside(s: number[]) { const [az, el, d, x, y, z, fov] = s, k = vm.camera; own = true; k.updateMatrixWorld(); const at = new THREE.Vector3(x, y, z).applyMatrix4(k.matrixWorld); cam.fov = fov ?? 30; cam.position.set(x + Math.sin(az) * Math.cos(el) * d, y + Math.sin(el) * d, z + Math.cos(az) * Math.cos(el) * d).applyMatrix4(k.matrixWorld); cam.up.set(0, 1, 0); cam.lookAt(at); }
function pose(o: Pose = {}) {
  own = false; world.fov = o.fov ?? 72; world.updateProjectionMatrix(); Object.assign(show, { hands: true, nocan: false }); vm = new ViewModel(); gun = new Pistol({ mags: [13, 13, 13], chambered: true, suppressor: 'good', jams: 0 }, new Rng(3)); const c = ctx(), i = inp(); i.ads = !!o.ads; if (o.long) { const L = longGun({ name: o.long, mag: o.mag ?? GUN[o.long].rounds, spare: [GUN[o.long].rounds], chambered: o.chamber ?? true }, 0, new Rng(3)); gun = L; vm.long = L; vm.prepare(o.long); } vm.equip(o.weapon ?? (o.long ? 'long' : 'pistol'), true); let rise: { t: number; dur: number; h: number; over: boolean } | null = null; world.position.set(0, 0, 0);
  const run = (s: number) => { for (let k = 0; k < Math.round(s * 120); k++) { gun.step(1 / 120, i, c); i.firePressed = i.reloadPressed = i.rackPressed = i.checkPressed = false; gun.events.length = 0; if (rise) { rise.t += 1 / 120 / rise.dur; const t = Math.min(1, rise.t), sm = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; world.position.set(0, rise.h * (sm((t - 0.2) / 0.45) - (rise.over ? sm((t - 0.7) / 0.3) : 0)), -(rise.over ? 1.1 : 0.7) * sm((t - 0.35) / 0.6)); } vm.camera.aspect = innerWidth / innerHeight; vm.sync(world); vm.update(1 / 120, gun, c, probe); } };
  const go = (d?: string) => { if (d === 'reload') i.reloadPressed = true; else if (d === 'magcheck') i.reloadPressed = i.reloadHeld = true; else if (d === 'mode') i.lockPressed = true; else if (d === 'rack') i.rackPressed = true; else if (d === 'presscheck') i.checkPressed = true; else if (d === 'fire') i.firePressed = true; else if (d === 'knife' || d === 'pistol') vm.equip(d); else if (d === 'climb' || d === 'over') { rise = { t: 0, dur: o.dur ?? (d === 'over' ? 1.1 : 0.8), h: o.rise ?? 0.95, over: d === 'over' }; vm.action('climb', { dur: rise.dur, rise: rise.h, over: rise.over }); } else if (d === 'stow' || d === 'unstow') vm.stow(d === 'stow'); else if (d === 'interactHeld') vm.action('interact', { dur: 2 }); else if (d?.startsWith('trick')) vm.action('inspect', { trick: d.split(':')[1] ?? true }); else if (d === 'inspect') vm.action(d, { trick: false }); else if (d === 'grasp') vm.grasp = !vm.grasp; else if (d && d !== 'none') vm.action(d as 'throw'); };
  run(0.8); if (o.jam) { gun.force(o.jam as 'ftf'); run(0.05); } for (const d of o.first ?? []) { go(d); run(o.gap ?? 0.35); } go(o.do); if (o.at) { const out: string[] = []; let t = 0; for (const x of o.at) { run(x - t); t = x; own = false; draw(); out.push(canvas.toDataURL('image/png')); if (o.side) { beside(o.side); draw(); out.push(canvas.toDataURL('image/png')); } } return out; } run(o.t ?? 0); if (o.side) beside(o.side); draw(); return gun.state;
}
const S = { yaw: -90, pitch: 12, dist: 0.5, at: [0, -0.045, -0.085] as [number, number, number], fov: 30, slide: 0, hammer: 1, hands: false, nocan: false };
function study(o: Partial<typeof S> = {}) {
  Object.assign(S, o); own = true; Object.assign(show, { hands: S.hands, nocan: S.nocan }); let u: THREE.Object3D | null = vm.model.root; while (u) { if (u !== vm.scene) { u.position.set(0, 0, 0); u.quaternion.identity(); u.scale.set(1, 1, 1); u.visible = true; } u = u.parent; }
  vm.model.setSlide(S.slide); vm.model.setHammer(S.hammer); vm.model.setMag(13); vm.model.setChamber('live'); const a = S.yaw * Math.PI / 180, b = S.pitch * Math.PI / 180; cam.fov = S.fov; cam.position.set(S.at[0] + Math.cos(b) * Math.sin(a) * S.dist, S.at[1] + Math.sin(b) * S.dist, S.at[2] - Math.cos(b) * Math.cos(a) * S.dist); cam.lookAt(...S.at); cam.updateMatrixWorld(); draw();
}
/** The knife by itself, or in the hand: yaw and pitch of the eye round the point `at` of the knife's frame. */
function knife(o: { yaw?: number; pitch?: number; dist?: number; at?: [number, number, number]; fov?: number; hand?: boolean; roll?: number } = {}) {
  own = true; Object.assign(show, { hands: !!o.hand, nocan: false }); vm.equip('knife', true); vm.sync(world); vm.update(0, gun, ctx(), probe); const k = vm.knife, at = new THREE.Vector3(...(o.at ?? [0, 0, -0.03])).applyMatrix4(k.matrixWorld), a = (o.yaw ?? 90) * Math.PI / 180, b = (o.pitch ?? 0) * Math.PI / 180, d = o.dist ?? 0.62;
  k.updateWorldMatrix(true, false); cam.fov = o.fov ?? 28; cam.position.set(Math.cos(b) * Math.sin(a) * d, Math.sin(b) * d, Math.cos(b) * Math.cos(a) * d).applyQuaternion(k.getWorldQuaternion(new THREE.Quaternion())).add(at); cam.up.set(0, 1, 0).applyQuaternion(k.getWorldQuaternion(new THREE.Quaternion())); cam.lookAt(at); cam.updateMatrixWorld(); vm.left.group.visible = false; draw(); vm.left.group.visible = true; cam.up.set(0, 1, 0);
}
/** Where the bullet goes, in pixels of this page: for checking the sights by picture. */
function impact() { world.aspect = innerWidth / innerHeight; world.updateProjectionMatrix(); const { origin, dir } = vm.boreWorld(world), p = origin.addScaledVector(dir, 25).project(world); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }
const twoChannel = (h: { fragmentShader: string }) => { h.fragmentShader = h.fragmentShader.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0', 'vec3( texture2D( normalMap, vNormalMapUv ).ra * 2. - 1., 0. ); mapN.z = sqrt( max( 1. - dot( mapN.xy, mapN.xy ), 0. ) )')); };
let rack: HdGuns | null = null;
async function guns(l: { name: GunName; yaw?: number; pitch?: number; dist?: number; at?: [number, number, number]; fov?: number; lod?: number; classic?: boolean }[], cols = 1) {
  if (!rack) { rack = new HdGuns(async (f, srgb) => { const t = await ktx.loadAsync(import.meta.env.BASE_URL + f); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }, (_, m) => { const t = new THREE.MeshStandardMaterial({ map: m.map, normalMap: m.normal, roughnessMap: m.orm, metalnessMap: m.orm, aoMap: m.orm, metalness: 1, roughness: 1 }); t.onBeforeCompile = (h) => { if (m.normalXY) twoChannel(h); }; return t; }); await rack.open(); }
  await rack.fetch(l.map((o) => o.name)); const rows = Math.ceil(l.length / cols), W = innerWidth / cols, H = innerHeight / rows; r.setScissorTest(true);
  l.forEach((o, i) => { const s = new THREE.Scene(), old = gunMesh(o.name), c = new THREE.PerspectiveCamera(o.fov ?? 28, W / H, 0.01, 60), a = (o.yaw ?? 90) * Math.PI / 180, b = (o.pitch ?? 8) * Math.PI / 180, d = o.dist ?? 1.5, at = o.at ?? [0, -0.04, -0.12]; s.environment = env; s.background = back; s.add(sun, sun.target); if (o.classic) s.add(old); else { const g = rack!.carry(old); if (g) { g.pick([0, 10, 30][o.lod ?? 0]); g.mesh.castShadow = g.mesh.receiveShadow = true; g.mesh.onAfterRender = () => {}; s.add(g.mesh); } }
    c.position.set(at[0] + Math.cos(b) * Math.sin(a) * d, at[1] + Math.sin(b) * d, at[2] - Math.cos(b) * Math.cos(a) * d); c.lookAt(...at); const y = innerHeight - (Math.floor(i / cols) + 1) * H; r.setViewport((i % cols) * W, y, W, H); r.setScissor((i % cols) * W, y, W, H); r.render(s, c); }); r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight);
}
let folk: HdPeople | null = null;
/** One realistic person holding one of the guns, camera `dist` metres from it. yaw 0 looks at his face. */
async function guard(o: { name: Exclude<GunName, 'ferrant'>; outfit?: Outfit; yaw?: number; pitch?: number; dist?: number; h?: number; alert?: number; fov?: number; classic?: boolean }) {
  const pic = async (f: string, srgb: boolean) => { const t = await ktx.loadAsync(import.meta.env.BASE_URL + f); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };
  if (!folk) { folk = new HdPeople(pic, (_, m) => { if (m) { const t = new THREE.MeshStandardMaterial({ map: m.map, normalMap: m.normal, roughnessMap: m.orm, color: m.dye ? new THREE.Color(...(m.dye as [number, number, number])) : 0xffffff }); t.onBeforeCompile = twoChannel; return t; } return new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.2, roughness: 0.05 }); }); await folk.open(); }
  await charactersReady; const outfit = o.outfit ?? 'office_guard', man = new CharacterModel({ outfit, weapon: o.name, seed: 7 }), st = { speed: 0, pose: 'stand' as const, lookYaw: 0, lookPitch: 0, aimPitch: 0, alert: o.alert ?? 0 }; await folk.fetch([outfit]); await guns([{ name: o.name }]);
  for (let i = 0; i < 180; i++) man.update(1 / 60, st); man.group.updateMatrixWorld(true); const s = new THREE.Scene(), old = man.joints.mesh!, p = folk.dress(man), g = rack!.carry(old); s.environment = env; s.background = back; s.add(sun, sun.target); if (!p || !g) return false; p.pick(1); g.pick(1);
  for (const q of [...p.solid, ...p.clear]) { q.frustumCulled = false; q.castShadow = q.receiveShadow = true; const h = q.matrixWorld.clone(); q.parent = null; s.add(q); q.matrixWorld.copy(h); }
  if (o.classic) { const c = new THREE.Mesh(gunMesh(o.name).geometry, new THREE.MeshStandardMaterial({ color: 0x884422 })); c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.matrixWorld.copy(old.matrixWorld); s.add(c); } else s.add(g.mesh);
  const at = new THREE.Vector3().setFromMatrixPosition(old.matrixWorld), a = (o.yaw ?? -35) * Math.PI / 180, b = (o.pitch ?? 5) * Math.PI / 180, d = o.dist ?? 1.5, c = new THREE.PerspectiveCamera(o.fov ?? 40, innerWidth / innerHeight, 0.01, 60); at.y += o.h ?? 0; c.position.set(at.x + Math.sin(a) * Math.cos(b) * d, at.y + Math.sin(b) * d, at.z - Math.cos(a) * Math.cos(b) * d); c.lookAt(at); r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); r.render(s, c); r.render(s, c); return true;
}
/** the realistic twin of a captured gun, for pose({ long: 'akms', side: [azimuth, height, distance, x, y, z] }) */
let twins: HdHeld | null = null; const held = (n: string) => (twins ??= new HdHeld(async (f, srgb) => { const t = await ktx.loadAsync(import.meta.env.BASE_URL + f); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; }, (m) => { const t = new THREE.MeshPhysicalMaterial({ map: m.map, normalMap: m.normal, roughnessMap: m.orm, metalnessMap: m.orm, aoMap: m.orm, metalness: 1, roughness: 1 }); t.onBeforeCompile = twoChannel; return t; })).into(hd, n).then(() => { for (const o of hd.group.children) o.castShadow = o.receiveShadow = true; });
Object.assign(window as object, { held, guns, guard, pose, study, knife, impact, redraw: draw, parts: () => hd.group.children, THREE });
const ktx = new KTX2Loader().setTranscoderPath(import.meta.env.BASE_URL + 'hd/basis/').detectSupport(r);
void HdWeapon.load(ktx, import.meta.env.BASE_URL + 'hd/weapon/', (k, m, skinned) => {
  const t = new THREE.MeshPhysicalMaterial({ map: m.map, normalMap: m.normal, roughnessMap: m.orm, metalnessMap: m.orm, aoMap: m.orm, metalness: 1, roughness: 1, envMapIntensity: 1 }); if (k === 's') { t.sheen = 0.5; t.sheenColor.set(0.1, 0.1, 0.07); t.sheenRoughness = 0.7; } t.onBeforeCompile = (h) => {
    if (m.normalXY) twoChannel(h); if (!skinned) return;
    h.vertexShader = 'attribute float contact; varying float vContact;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvContact = contact;');
    h.fragmentShader = 'varying float vContact;\n' + h.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vContact; reflectedLight.indirectSpecular *= vContact; reflectedLight.directDiffuse *= mix(1., vContact, .5); reflectedLight.directSpecular *= mix(1., vContact, .5);');
  }; return t;
}).then((w) => { hd = w; for (const o of hd.group.children) { o.castShadow = o.receiveShadow = true; } if (q.has('study')) study(); else pose(); (window as unknown as { ready: boolean }).ready = true; });
let drag = false; canvas.onpointerdown = () => { drag = true; if (!own) study(); }; addEventListener('pointerup', () => { drag = false; }); addEventListener('pointermove', (e) => { if (drag) study({ yaw: S.yaw - e.movementX * 0.4, pitch: Math.max(-89, Math.min(89, S.pitch + e.movementY * 0.4)) }); }); addEventListener('wheel', (e) => study({ dist: S.dist * Math.exp(e.deltaY * 0.001) }));
