/** What runs past the train: line, tunnels, stations, trees; the light that comes in from it, its noise, and the rule of the tunnels.
 *  Nothing here is simulated piece by piece: everything beside the line has a fixed place on it, and one number, the distance run, moves it all. */
import { PLACES } from '../../world/outside/fields';
import * as THREE from 'three';
import { DT, type Game } from '../../game';
import { MeshBuilder } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import { G, psMaterial, type PsMaterial } from '../../core/psmaterial';
import { hash } from '../../core/rng';
import { props } from '../../props/index';
import { lie } from '../../props/train';
import { audio } from '../../audio/audio';
import { Alps } from './alps';
import { BEND, BODY, BORES, BRIDGES, FAST, GAP, GROUND, KM0, LIST, NOSE, RAIL, RAMPS, STATIONS, TAIL, W, X, boreAt, clock, dist, nextBore, speedAt, where, type Bore } from './plan';

/** In a coach, and not at the end door of the last: the track lies under the floor, and through the windows one sees its edge. */
const aboard = (e: THREE.Vector3) => { const h = where(e.x); return Math.abs(e.z) < 1.42 && e.y > 0 && e.y < 2.55 && !h.gap && h.i >= 0 && h.i <= 7 && e.x < X(7, BODY - 4); };
const SPAN = { behind: 90, ahead: 180 }, CH = 24, END = 66000, /** there is line behind the last coach too when the mission begins */ FROM = -288;
interface Kind { name: string; at: Float64Array; meshes: THREE.InstancedMesh[]; /** per place: yaw, z, scale x, scale */ form: Float32Array; /** metres over the rail */ up: Float32Array; pad: number }
/** Extra lamps beside the line, by their distance: they sweep through the windows. */
interface Sweep { d: number; z: number; y: number; c: THREE.Color; k: number }

const zones = (l: { at: number; dur: number }[]) => l.map((q) => [dist(q.at), dist(q.at + q.dur)] as [number, number]);
const BR = zones(BRIDGES), ST = zones(STATIONS), inside = (l: [number, number][], d: number, pad = 0) => l.find((q) => d > q[0] - pad && d < q[1] + pad);
export const onBridge = (x: number, s: number) => !!inside(BR, NOSE + s - x, 4);
/** 0 open snow .. 1 thick forest. Ramps climb through woods and clearings where one can jump. */
const forest = (d: number) => { const k = Math.sin(d / 390) * 0.5 + Math.sin(d / 131 + 2) * 0.35 + 0.3; return Math.max(0, Math.min(1, k)); };

/** Moonlight in the realistic picture, tuned by eye against the lamps in the corridor; the classic one keeps `night` */
export const REAL_MOON = new THREE.Color(0.45, 0.485, 0.545);
export class World {
  /** metres run, and m/s */ s = 0; v = FAST; /** seconds by which tonight's train is late */ late: number; readonly night = new THREE.Color(0.62, 0.74, 1);
  /** the tunnel round the player, if any */ bore: Bore | null = null; /** 0 open .. 1 in the tunnel, quick but not instant */ dark = 0;
  /** coach 7 rolls alone since this moment */ loose: { t: number; s: number; v: number; a: number } | null = null; /** the rest of the train has gone this far ahead */ gone = 0;
  private kinds: Kind[] = []; private sweeps: Sweep[] = []; private k = 0; private key = { value: new THREE.Color(0.2, 0.24, 0.34) }; private keyDir = { value: new THREE.Vector3(-0.3, 0.66, -0.78).normalize() }; root = new THREE.Group();
  private whistled = new Set<number>(); private eared = 0; private station = 0; private wasIn = false; huts: [number, number][] = []; posts: number[] = []; onEnter: (b: Bore) => void = () => {};
  private used = 0; private mine = false; private tick = 0; private paceK = -1; private noise: Record<string, ReturnType<Game['loop']>> = {};

  /** height of the ground beside the line, over the floor of the coaches */ ground: (x: number, z: number) => number = () => GROUND;
  /** The ending (ending.ts): the noise of the train as it goes away, 1..0, and the curve it goes into, or null for the line's own. */ far = 1; curl: number | null = null;
  constructor(private g: Game) {
    this.late = g.vars.late as number ?? 0; const L = g.level.scene; L.add(this.root);
    const chunk = (f: (d: number) => boolean) => { const o: number[] = []; for (let d = FROM; d < END; d += CH) if (f(d)) o.push(d); return o; };
    const open = (d: number) => !BORES.some((q) => d - CH / 2 > q.d0 - 2 && d + CH / 2 < q.d1 + 2), bridge = (d: number) => !!inside(BR, d, -4), stop = (d: number) => !!inside(ST, d, 12);
    const bed = Array.from({ length: (END - FROM) / 12 }, (_, i) => FROM + i * 12), under = (d: number) => BORES.some((q) => d > q.d0 && d < q.d1); this.add('rail_track', {}, bed.filter((d) => !under(d)), 6, 'dim'); this.add('rail_track', {}, bed.filter(under), 6, 'bore'); // no moon on the sleepers in there
    for (const n of [0, 1]) this.add('rail_track_snow', { seed: 1 + n }, Array.from({ length: (END - FROM) / 12 }, (_, i) => FROM + i * 12).filter((d) => ((d / 12) & 1) === n && !BORES.some((q) => d + 6 > q.d0 && d - 6 < q.d1)), 6, 'open');
    // how the land lies at every 24 m: long stretches of cutting, of open snow, of slope falling away. Stations and portals stand on open ground
    const land = (d: number) => { if (stop(d) || BORES.some((q) => Math.abs(d - q.d0) < 40 || Math.abs(d - q.d1) < 40)) return 0; const k = Math.sin(d / 230 + 0.8) + 0.5 * Math.sin(d / 97); return Math.max(-1, Math.min(1, Math.sign(k) * Math.round(Math.max(0, Math.abs(k) - 0.45) * 4) / 2)); };
    const g0 = chunk((d) => open(d) && !bridge(d)), ends = (d: number) => [land(d + CH / 2), land(d - CH / 2)] as const; /* +X in a piece is towards the tail: less distance */ const sorts = new Map<string, number[]>();
    for (const d of g0) { const [a, e] = ends(d), k = `${e}|${a}|${a === 0 && e === 0 ? (hash(d) * 3) | 0 : Math.abs(a + e) === 2 ? (hash(d) * 2) | 0 : 0}`; const l = sorts.get(k); if (l) l.push(d); else sorts.set(k, [d]); }
    for (const [k, l] of sorts) { const [e, a, n] = k.split('|').map(Number); this.add('rail_ground', { from: a, to: e, seed: 3 + n }, l, 12); }
    const ground = (d: number, z: number) => { const c = Math.round(d / CH) * CH, [a, e] = ends(c), f = 0.5 - (d - c) / CH; return lie(a + (e - a) * f, z); }; this.ground = (x, z) => RAIL + ground(NOSE + this.s - x, z);
    this.add('rail_mast', {}, chunk((d) => d % 48 === 0 && open(d) && !stop(d)).map((d) => d + 6), 2);
    const rings: number[] = [], sc: number[] = [], lampR: number[] = [], lampS: number[] = []; for (const q of BORES) { const n = Math.max(1, Math.round((q.d1 - q.d0) / 12)), l = (q.d1 - q.d0) / n; for (let i = 0; i < n; i++) (i % 5 === 3 ? lampR : rings).push(q.d0 + (i + 0.5) * l), (i % 5 === 3 ? lampS : sc).push(l / 12); }
    this.add('rail_tunnel', { niche: true }, rings, 7, 'bore', (i) => [0, 0, sc[i], 1]); this.add('rail_tunnel', { lamp: true }, lampR, 7, 'bore', (i) => [0, 0, lampS[i], 1]);
    this.add('rail_portal', {}, BORES.map((q) => q.d0), 230, 'portal'); this.add('rail_hill', { seed: 2 }, BORES.map((q) => q.d0), 230, 'open', (i) => [0, 0, 1, 1]); this.add('rail_portal_lamp', {}, BORES.map((q) => q.d0), 230, 'open', () => [0, 0, 1, 1], () => 6.1); for (const m of this.kinds[this.kinds.length - 1].meshes) { const u = (m.material as PsMaterial).uniforms; if (u.uFog) u.uFog = { value: new THREE.Vector3(120, 700, 0.6) }; } // a lamp carries further than the snow it stands on
    this.add('rail_portal', { back: true }, BORES.map((q) => q.d1), 14, 'open', () => [Math.PI, 0, 1, 1]); this.add('rail_hill', { seed: 5 }, BORES.map((q) => q.d1), 90, 'open', () => [Math.PI, 0, 1, 1]);
    this.add('rail_bridge', {}, BR.flatMap(([a, e]) => Array.from({ length: Math.ceil((e - a) / 12) }, (_, i) => a + 6 + i * 12)), 7);
    const pl = ST.flatMap(([a, e]) => { const n = Math.round((e - a) / CH); return Array.from({ length: n }, (_, i) => ({ d: a + (i + 0.5) * CH, house: i === n >> 1 })); });
    this.add('rail_platform', {}, pl.filter((q) => !q.house).map((q) => q.d), 13, 'platform'); pl.filter((q) => q.house).forEach((q, i) => this.add('rail_platform', { kind: 'house', name: Math.max(0, PLACES.indexOf(STATIONS[i].name as never)), style: (['timber', 'stone', 'plaster'] as const)[i % 3] }, [q.d], 13, 'platform')); // each stop has its own house and its own name
    // one man on each platform, a little past the station house. He sees what sticks out, as the tunnel does
    this.men = ST.map(([a, e]) => (a + e) / 2 + 9); this.add('station_master', {}, this.men, 2, 'lamps', () => [0, -3.4, 1, 1], () => 0.25);
    this.add('rail_village', {}, BORES.filter((_, i) => i % 5 === 3).map((q) => q.d0 - 330), 16, 'open', () => [0, 44, 1, 1], (i) => ground(BORES.filter((_, j) => j % 5 === 3)[i].d0 - 330, 44));
    // what the railway itself has put beside its line, each where it is needed: poles for its telephone, huts for the men who keep it clear, fences where snow drifts, a signal before every station and every tunnel
    const flat = (d: number, r = 1) => { const c = Math.round(d / CH) * CH; for (let i = -r; i <= r; i++) if (!open(c + i * CH) || bridge(c + i * CH) || stop(c + i * CH) || land(c + i * CH) !== 0) return false; return true; };
    const up = (l: number[], z: number) => (i: number) => ground(l[i], z) + 0.72, row = new Set(chunk((d) => d % 48 === 24 && open(d) && !stop(d) && !bridge(d) && land(d) >= 0 && land(d + CH) >= 0 && land(d - CH) >= 0)), wired = [...row].filter((d) => row.has(d - 48) && open(d - 24) && !bridge(d - 24)), ends_ = [...row].filter((d) => !wired.includes(d) && row.has(d + 48));
    for (const n of [0, 1]) this.add('rail_rocks', { seed: 5 + n }, g0.filter((d) => land(d - CH / 2) === 1 && land(d + CH / 2) === 1 && ((d / CH) & 1) === n), 13, 'open');
    this.add('rail_telegraph', {}, wired, 30, 'open'); this.add('rail_telegraph', { last: true }, ends_, 4, 'open');
    const huts = chunk((d) => flat(d) && hash(d * 0.71) < 0.16).filter((d, i, l) => !i || d - l[i - 1] > 260), side = (d: number) => (hash(d * 1.9) < 0.5 ? 1 : -1); this.huts = huts.map((d) => [d, side(d)]);
    for (const s of [1, -1]) for (const lit of [true, false]) { const l = huts.filter((d) => side(d) === s && (hash(d * 0.13) < 0.4) === lit); this.add('rail_hut', { side: s, lit, seed: s + 2 }, l, 4, 'open', undefined, up(l, s * 7.2)); }
    for (const s of [1, -1]) { const l = g0.filter((d) => flat(d, 0) && forest(d) < 0.3 && (hash(Math.floor(d / 120) * 3.3) < 0.5 ? 1 : -1) === s && hash(Math.floor(d / 120) * 1.7) < 0.7); this.add('rail_snow_fence', { side: s, seed: s + 3 }, l, 13, 'open', undefined, up(l, s * 15)); }
    const posts = [...ST.map(([a]) => a - 170), ...BORES.map((q) => q.d0 - 260)].map((d) => Math.round(d)).filter((d, i, l) => open(d) && !bridge(d) && !stop(d) && l.findIndex((q) => Math.abs(q - d) < 200) === i).sort((a, b) => a - b); this.add('rail_signal', { lit: 'green' }, posts, 2, 'open'); this.posts = posts;
    const tr: number[] = [], tf: [number, number, number, number][] = []; for (const d of g0) { if (stop(d)) continue; const n = Math.round(forest(d) * 24); for (let i = 0; i < n; i++) { const h = hash(d * 0.37 + i * 3.1), z = 5 + 30 * h * h, side = hash(d + i * 7.7) < 0.55 ? 1 : -1; const x = d + (hash(d * 1.3 + i) - 0.5) * CH; if (side > 0 && land(x) > 0.2 && z < 8.4) continue; if (z < 9.5 && side < 0 && land(x) >= 0) continue; /* the strip under the wires is kept clear */ if (z < 13 && this.huts.some(([q, e]) => e === side && Math.abs(q - x) < 5)) continue; tr.push(x); tf.push([hash(i + d) * 6, side * z, 1, 0.7 + hash(i * 5 + d) * 0.7]); }
      // along the crest of a cutting the wood stands close: that is what one sees out of a compartment
      if (land(d) > 0.4) for (let i = 0; i < 9; i++) { const h = hash(d * 0.53 + i * 2.3); tr.push(d + (i + hash(d + i * 1.7) - 5) * CH / 9); tf.push([hash(i * 3 + d) * 6, 8.6 + h * h * 9, 1, 0.55 + hash(i * 7 + d) * 0.6]); } }
    const order = tr.map((_, i) => i).sort((a, b) => tr[a] - tr[b]); this.add('fir_far', { seed: 3 }, order.map((i) => tr[i]), 4, 'open', (i) => tf[order[i]], (i) => ground(tr[order[i]], tf[order[i]][1]) - 0.15);
    this.boards = Array.from({ length: Math.floor(END / 500) }, (_, i) => i * 500 + 600).filter((d) => open(d) && !bridge(d) && !stop(d)); this.add('rail_km_board', {}, this.boards, 2, 'lamps'); for (let i = 0; i < 2; i++) this.number();
    for (const q of pl) for (const u of [-6, 6]) this.sweeps.push({ d: q.d + u, z: -3.6, y: 4.5 + RAIL, c: new THREE.Color(2.6, 1.5, 0.62), k: 1 }); for (const d of lampR) this.sweeps.push({ d, z: -2.0, y: 2.5 + RAIL, c: new THREE.Color(1.3, 1.0, 0.6), k: 0.28 }); this.sweeps.sort((a, b) => a.d - b.d);
    // the wire hangs still in the eye of somebody who runs along under it
    const wire = toDynamic((() => { const b = new MeshBuilder(); for (const [y, r, z] of [[6.8, 0.0035, 0.4], [7.5, 0.004, 0.25]]) b.box('hull_black', [330, r * 2, r * 2], [50, y + RAIL, z], { tess: 60 }); return b; })()); L.add(wire); this.tone(wire.children as THREE.Mesh[], 'open');
    // lit windows lie on the snow beside the train and run over it
    { const m = psMaterial({ tex: 'light_glow', add: true, light: 'dynamic', depthWrite: false, double: true, glow: 1, color: '#ffb765', opacity: 0.5 }), b = new MeshBuilder(), q = (i: number, u: number, z: number, w: number, k: number) => { const x = X(i, u), y = -1.86, a = z * 2.3, e = z * 5.6; b.quad('light_glow#add#two', [x - w, y, a], [x + w, y, a], [x + w * 1.5, y + 0.05, e], [x - w * 1.5, y + 0.05, e], { uv: [[0.12, 0.5], [0.88, 0.5], [0.95, 0], [0.05, 0]], tess: 9, tint: k }); };
      for (const u of [2.8, 4.9, 7, 9.1, 11.2]) for (const z of [-1, 1]) q(5, u, z, 1.0, 1); for (const u of [3.5, 7, 10.5]) { q(2, u, -1, 0.8, 0.25); q(3, u, -1, 0.8, 0.45); q(6, u, -1, 0.8, 0.5); } for (const u of [5.2, 10.8]) q(4, u, 1, 0.9, 1); q(6, 6.65, 1, 0.8, 0.8); for (const u of [9.9, 12]) for (const z of [-1, 1]) q(7, u, z, 1.0, 0.7); q(0, 11.2, 1, 0.8, 0.7);
      const grp = toDynamic(b); for (const c of grp.children as THREE.Mesh[]) { c.material = m; c.frustumCulled = false; c.renderOrder = 2; c.name = 'line:windows'; this.panes = c; } L.add(grp); }
    // the engine's three lamps: on the snow and the sleepers in front of it, seen from the roofs as a glow
    { const m = psMaterial({ tex: 'light_glow', add: true, light: 'dynamic', depthWrite: false, double: true, glow: 1, color: '#ffe9c0', opacity: 1 }), b = new MeshBuilder(), uv: [[number, number], [number, number], [number, number], [number, number]] = [[0.1, 0.5], [0.9, 0.5], [1, 0], [0, 0]];
      b.quad('light_glow#add#two', [NOSE - 1, -1.7, 1.6], [NOSE - 1, -1.7, -1.6], [NOSE - 75, -1.6, -9], [NOSE - 75, -1.6, 9], { uv, tess: 12 }); for (const [y, z, x] of [[-0.1, -0.85, NOSE - 0.14], [-0.1, 0.85, NOSE - 0.14], [2.7, 0, NOSE + 0.17]]) b.quad('light_glow#add#two', [x, y - 0.7, z - 0.7], [x, y - 0.7, z + 0.7], [x, y + 0.7, z + 0.7], [x, y + 0.7, z - 0.7], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], tess: 9 });
      const grp = toDynamic(b); for (const c of grp.children as THREE.Mesh[]) { c.material = m; c.frustumCulled = false; c.renderOrder = 2; c.name = 'line:lamps'; this.beam = c; } L.add(grp); }
    const before = L.onBeforeRender; L.onBeforeRender = (...a) => { before.apply(L, a); this.place(this.run()); };
    // everyone after this mission gets a dark uniform back
    const off = g.dispose.bind(g); g.dispose = () => { G.uFlash.value.setRGB(0, 0, 0); G.uBend.value.set(0, 0, 0, 0); g.extraSpots.length = 0; off(); };
    // the sky must not brighten with the moonlight that comes in through the windows
    const none = { value: new THREE.Color(0, 0, 0) }; g.after(0, () => L.traverse((o) => { const u = ((o as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms; if (u?.uFlash && (u.hor || u.hm)) u.uFlash = none; }));
    g.masking = (p) => this.mask(p);
  }

  private add(name: string, o: Record<string, unknown>, at: number[], pad: number, tone = 'open', form?: (i: number) => [number, number, number, number], lift?: (i: number) => number) {
    const make = (b: MeshBuilder) => props[name](b, o), b = new MeshBuilder(); make(b); const grp = toDynamic(b, make), meshes: THREE.InstancedMesh[] = [];
    let most = 1; for (let i = 0, j = 0; i < at.length; i++) { while (at[i] - at[j] > SPAN.ahead + SPAN.behind + (TAIL - NOSE) + pad * 2) j++; most = Math.max(most, i - j + 1); }
    for (const c of [...grp.children] as THREE.Mesh[]) { const m = new THREE.InstancedMesh(c.geometry, c.material as THREE.Material, most); m.frustumCulled = false; m.count = 0; m.name = 'line:' + name; const key = (c.material as PsMaterial).userData.ps?.key ?? ''; if (/#blend|#add/.test(key)) m.renderOrder = key.includes('#add') ? 3 : 2; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.userData.rail = { name, o, tone, ...(name === 'rail_track' ? { low: aboard } : {}) }; meshes.push(m); this.root.add(m); }
    this.tone(meshes, tone); const f = new Float32Array(at.length * 4); for (let i = 0; i < at.length; i++) f.set(form ? form(i) : [0, 0, 1, 1], i * 4); const up = new Float32Array(at.length); if (lift) for (let i = 0; i < at.length; i++) up[i] = lift(i); this.kinds.push({ name, at: Float64Array.from(at), meshes, form: f, up, pad });
  }
  /** A platform is warm near its lamps only (one every 12 m, at x 6 and -6 of each piece); the rest lies in the same moonlight as the field. Classic picture. */
  private pools(m: PsMaterial) {
    if (!m.uniforms.uAmb) return; const put = (s: string, a: string, b: string) => { if (!s.includes(a)) throw new Error('platform light: the shader has changed'); return s.replace(a, b); };
    m.uniforms.uMoon = this.key; m.uniforms.uField = { value: new THREE.Vector3(0.12, 0.15, 0.22) };
    m.vertexShader = put(put(m.vertexShader, 'varying float vTint;', 'varying float vTint; varying vec3 vSpot;'), 'vTint = tint', 'vSpot = position; vTint = tint');
    m.fragmentShader = put(put(m.fragmentShader, 'varying float vTint;', 'varying float vTint; varying vec3 vSpot; uniform vec3 uMoon; uniform vec3 uField;'), 'L = uAmb * (.72 + .28 * n.y) + uKeyCol *', 'float vWarm = 1. - smoothstep(1.4, 5.8, length(vec3(mod(vSpot.x, 12.) - 6., (vSpot.y - 1.2) * .7, vSpot.z + 3.6))); L = mix(uField, uAmb, vWarm) * (.72 + .28 * n.y) + mix(uMoon, uKeyCol, vWarm) *');
  }
  /** Moonlight, lamplight or almost none: what lies beside the line has no baked light. */
  private tone(l: THREE.Mesh[], t: string) {
    if (t === 'platform') { this.tone(l, 'lamps'); for (const m of l) { const u = (m.material as PsMaterial).uniforms; if (u.uAmb) { u.uAmb.value.setRGB(0.34, 0.27, 0.2); u.uKeyCol.value.setRGB(0.3, 0.25, 0.2); } this.pools(m.material as PsMaterial); } return; }
    for (const m of l) { const u = (m.material as PsMaterial).uniforms; if (!u.uAmb) continue; u.uKeyDir = this.keyDir; if (t === 'bore') { u.uAmb.value.setRGB(0.055, 0.05, 0.045); u.uKeyCol.value.setRGB(0.02, 0.02, 0.02); } else if (t === 'portal') { u.uAmb.value.setRGB(0.17, 0.185, 0.23); u.uKeyCol = this.key; } else if (t === 'lamps') { u.uAmb.value.setRGB(0.26, 0.237, 0.215); u.uKeyCol.value.setRGB(0.26, 0.24, 0.215); } else { u.uAmb.value.setRGB(0.12, 0.15, 0.22); u.uKeyCol = this.key; } } }

  private panes: THREE.Mesh | null = null; private beam: THREE.Mesh | null = null; private arc = -1;
  /** Joints in the wire where the shoe jumps: always the same places on the line. Blue-white over the engine, a crackle, and for a moment the snow is lit. */
  private spark(d: number) { const n = Math.floor(d / 70); if (n === this.arc) return; const first = this.arc < 0; this.arc = n; const g = this.g; if (first || this.loose || hash(n * 3.7) > 0.3 || this.v < 5) return; const at = new THREE.Vector3(-8.6, 6.5 + RAIL, 0), far = Math.abs(g.player.pos.x - at.x); for (let i = 0; i < 9; i++) g.fx.puff('spark', at, new THREE.Vector3(9 + hash(n + i) * 9, 0.5 - hash(n * 2 + i) * 4, (hash(n * 5 + i) - 0.5) * 3), 0.07, 0.35 + hash(i + n) * 0.4, { add: true, glow: 1, g: 5 }); g.fx.puff('light_glow', at, new THREE.Vector3(), 3.6, 0.13, { add: true, glow: 1, op: 0.9, grow: 0.4 }); if (far < 60) g.sound('spark_burst', at.toArray() as [number, number, number], 0.6, { ref: 5, bus: 'amb' }); }
  /** The same moment the picture shows, between two ticks. */
  run(): number { const g = this.g, u = G.uTime.value; let t = u + this.k; if (t < g.time - 0.002 || t > g.time + DT + 0.002) { this.k = g.time - u + DT / 2; t = u + this.k; } return this.loose ? this.s : this.s + (t - g.time) * this.v; }
  /** Kilometre boards, by their distance. Two plates with a number are enough: they stand half a kilometre apart. */
  boards: number[] = []; private plates: { m: THREE.Mesh; q: CanvasRenderingContext2D; t: THREE.CanvasTexture; d: number }[] = [];
  private number() { const c = document.createElement('canvas'); c.width = 96; c.height = 60; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.magFilter = THREE.NearestFilter; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.52), psMaterial({ tex: t as never, light: 'dynamic' })); m.rotation.y = 0.5; m.visible = false; m.name = 'line:km'; m.userData.rail = { name: 'km_number' }; this.root.add(m); this.tone([m], 'lamps'); this.plates.push({ m, q: c.getContext('2d')!, t, d: -1 }); }
  private lo = 0; private glare = 1; /** the clearing where the last coach comes to rest, in metres of the line: no fir stands close there. Known when it is let go, long before anybody sees the place */ private bare = [0, 0];
  /** The line is drawn in long curves, the train with it: straight for twenty-four metres round the eye, so that nothing one can aim at is anywhere but where it looks. */
  private alps: Alps | null = null; private bend(s: number) { this.alps ??= new Alps(this.g.level.scene); this.alps.place(this.g.cam.position, NOSE + s, 1 - this.dark); const p = this.g.cam.position.x, d = NOSE + s - p; G.uBend.value.set(this.curl !== null ? this.curl / BEND : this.loose ? G.uBend.value.x : (Math.sin(d / 520) * 0.7 + Math.sin(d / 233 + 1) * 0.3) / BEND, p, 24, 0); }
  /** Put everything where it is after `s` metres. */
  place(s: number) {
    this.g.level.scene.userData.run = s; this.bend(s); { const f = this.g.fx.weather; if (f) { f.m.visible = this.dark < 0.6; const t = Math.max(1, G.uTime.value); ((f.m.material as THREE.ShaderMaterial).uniforms.wind.value as THREE.Vector3).x = 1.6 + s / t; } } // the train runs through standing snow: what the shader multiplies by the time is the way run so far
    const from = NOSE + s - (TAIL + SPAN.behind), to = NOSE + s + SPAN.ahead + 16;
    for (const k of this.kinds) {
      let a = 0, b = k.at.length; const lo = from - k.pad; while (a < b) { const m = (a + b) >> 1; if (k.at[m] < lo) a = m + 1; else b = m; }
      const lamp = k.name === 'rail_portal_lamp', fir = k.name === 'fir_far', eye = this.g.cam.position.x; let n = 0; const cap = k.meshes[0]?.instanceMatrix.count ?? 0, arr = k.meshes[0]?.instanceMatrix.array as Float32Array; for (let i = a; i < k.at.length && k.at[i] < to + k.pad && n < cap; i++, n++) { const f = i * 4, y = k.form[f], z = k.form[f + 1]; if (fir && k.at[i] > this.bare[0] && k.at[i] < this.bare[1] && Math.abs(z) < 12.5) { n--; continue; } const far = lamp ? Math.max(1, Math.abs(eye - (NOSE + s - k.at[i])) / 34) : 1, sx = k.form[f + 2] * k.form[f + 3] * far, q = k.form[f + 3] * far, c = Math.cos(y), si = Math.sin(y), o = n * 16; arr[o] = c * sx; arr[o + 1] = 0; arr[o + 2] = -si * sx; arr[o + 3] = 0; arr[o + 4] = 0; arr[o + 5] = q; arr[o + 6] = 0; arr[o + 7] = 0; arr[o + 8] = si * q; arr[o + 9] = 0; arr[o + 10] = c * q; arr[o + 11] = 0; arr[o + 12] = NOSE + s - k.at[i]; arr[o + 13] = RAIL + k.up[i]; arr[o + 14] = z; arr[o + 15] = 1; }
      for (const m of k.meshes) { if (m !== k.meshes[0]) (m.instanceMatrix.array as Float32Array).set(arr.subarray(0, n * 16)); m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
    }
    void this.lo; let k = 0; for (const p of this.plates) p.m.visible = false; for (const d of this.boards) { if (d < from || k >= this.plates.length) { if (k >= this.plates.length) break; continue; } if (d > to) break; const p = this.plates[k++]; if (p.d !== d) { p.d = d; const q = p.q; q.fillStyle = '#d9d6c8'; q.fillRect(0, 0, 96, 60); q.strokeStyle = '#1a1a1a'; q.lineWidth = 3; q.strokeRect(4, 4, 88, 52); q.fillStyle = '#15161a'; q.textAlign = 'center'; q.font = 'bold 36px Helvetica, Arial, sans-serif'; q.fillText((KM0 + d / 1000).toFixed(1), 48, 43); p.t.needsUpdate = true; } p.m.visible = true; p.m.position.set(NOSE + s - d + Math.sin(0.5) * 0.09, RAIL + 2.1, -3.2 + Math.cos(0.5) * 0.09); }
  }

  /** Is this place inside the train's own outline? Outside it a tunnel leaves nothing. */
  static safe(p: THREE.Vector3, h: number) { const g = where(p.x); return Math.abs(p.z) < W - 0.05 && p.y + h < 3.45 && (g.gap || p.y < 2.5); }
  outside(p: THREE.Vector3) { const v = this.g.level.volAt(tmp.copy(p).setY(p.y + 0.4)); return !!v?.o.sky; }
  time() { return this.g.time - this.late; }

  step() {
    const g = this.g, t = this.time(), p = g.player.pos;
    if (this.loose) { const l = this.loose; l.v = Math.max(0, l.v - DT * l.a); this.v = l.v; l.s += l.v * DT; this.s = l.s; this.gone += Math.max(0.25, speedAt(t) - l.v) * DT; } else { const k = this.braking(); if (k < 1) { this.late += (1 - k) * DT; g.vars.late = this.late; } this.s = dist(t); this.v = speedAt(t) * k; }
    const s = this.s, b = boreAt(p.x, s); this.bore = b; if (b && !this.wasIn) this.onEnter(b); this.wasIn = !!b;
    this.dark += ((b ? 1 : 0) - this.dark) * Math.min(1, DT * 14);
    // on a roof or between the coaches in a tunnel: the eye gets used to it, and the lining runs past at arm's length. For the eye only, nobody is seen better by it
    this.used += Math.max(-DT * 3, Math.min(DT / 1.5, ((this.outside(p) ? b : where(p.x).gap) || p.x < X(0, 3.4) && p.y < 1 && g.player.crouchT > 0.5 /* behind the crates, where he begins */ ? 1 : 0) - this.used)); if (!g.ending) { const k = this.used * (g.pipe?.drawn !== 'real' ? 0.45 : where(p.x).gap && !this.outside(p) ? 0.55 /* dark cloth close by */ : 0.3); if (k > 0.004) { g.still = { pos: g.cam.position.toArray() as [number, number, number], col: [k, k * 0.93, k * 0.84], range: 9, eye: true }; this.mine = true; } else if (this.mine) { g.still = null; this.mine = false; } }
    // light from outside: moon between the trees, lamps of a station
    const d = NOSE + s - p.x, wood = forest(d), cut = wood * (0.5 + 0.5 * Math.sin(d * 0.9) * Math.sin(d * 0.37 + 1)) * 0.55, m = (1 - this.dark) * (inside(ST, d, 0) ? 0.35 : 0.95 - cut); let lamp = 0; const near: Sweep[] = [];
    { let a = 0, e = this.sweeps.length; while (a < e) { const q = (a + e) >> 1; if (this.sweeps[q].d < d - 16) a = q + 1; else e = q; } for (let i = a; i < this.sweeps.length && this.sweeps[i].d < d + 16; i++) { const w = this.sweeps[i], q = (w.d - d) / 3.4; near.push(w); lamp += w.k * Math.exp(-q * q) * (w.k < 1 ? 0.25 : 1.15); } }
    // realistic picture: a moonlit slope is dark blue-grey beside a lamp. `moon` is the direct light (raised to 2.2 there), `flashReal` what the snow throws in at the windows, together with the lamps that pass: as strong as in classic, or the rooms would be darker than the men reckon
    const u = g.level.scene.userData, M = REAL_MOON; (u.moon ??= new THREE.Color()).setRGB(M.r * m, M.g * m, M.b * m); const v = g.level.volAt(g.cam.position); this.glare += ((!v || v.o.sky ? 0.1 : 1) - this.glare) * Math.min(1, DT * 6); /* out there the realistic picture has the platform lamps themselves; this share would colour the whole valley */
    (u.flashFar ??= new THREE.Color()).setRGB((this.night.r * m) ** 2.2, (this.night.g * m) ** 2.2, (this.night.b * m) ** 2.2); /* the same without the lamps, for the land beyond the light grid */ const q = lamp * this.glare; (u.flashReal ??= new THREE.Color()).setRGB((this.night.r * m) ** 2.2 + (q * 1.25) ** 2.2, (this.night.g * m) ** 2.2 + (q * 0.8) ** 2.2, (this.night.b * m) ** 2.2 + (q * 0.38) ** 2.2);
    G.uFlash.value.setRGB(this.night.r * m + lamp * 1.25, this.night.g * m + lamp * 0.8, this.night.b * m + lamp * 0.38);
    near.sort((a, e) => Math.abs(a.d - d) - Math.abs(e.d - d)); const sp = g.extraSpots, n = near[0]?.k === 1 ? Math.min(2, near.length) : Math.min(1, near.length); while (sp.length > n) sp.pop();
    for (let i = 0; i < n; i++) { const w = near[i], q = sp[i] ??= { pos: new THREE.Vector3(), dir: new THREE.Vector3(), color: new THREE.Color(), angle: 0.62, range: 15 }; q.pos.set(NOSE + s - w.d, w.y, w.z); if (w.k < 1) q.dir.set(0, -0.42, 1).normalize(); else q.dir.set(0, -1, 0.55).normalize(); /* platform lamps hang over the platform and reach in at the windows */ q.angle = w.k < 1 ? 0.9 : 0.95; q.range = w.k < 1 ? 9 : 15; q.color.copy(w.c).multiplyScalar(w.k < 1 ? 0.6 : 1); }
    if (g.skill.expert && !this.loose && (this.tick = (this.tick + 1) % 20) === 0) this.look(); this.warn(t); this.rule(b); this.platform(); this.spark(NOSE + s + 8.6); if (this.beam) this.beam.visible = !this.loose; if (this.panes) { const q = (this.panes.material as PsMaterial).uniforms.uOpacity; q.value = 0.5 * (1 - this.dark) * (this.loose ? 0 : 1); this.panes.visible = q.value > 0.02; } this.mix(b, inside(ST, d) ? 1 : 0, inside(BR, d) ? 1 : 0);
  }

  /** the brakes have gone on because a hose was parted with a cock open: from then on the train is late */
  brakes = -99;
  /** a signal at caution (chance.ts), since when */ slow = -99;
  /** the guard's valve on the tail platform was pulled, since when */ valve = -99;
  private braking() { const h = this.g.time - this.valve; if (h >= 0 && h < 40) return h < 2 ? 1 : h < 11 ? 1 - 0.7 * (h - 2) / 9 : h < 27 ? 0.3 : 0.3 + 0.7 * (h - 27) / 13; const e = this.g.time - this.slow; if (e >= 0 && e < 42) return e < 9 ? 1 - 0.67 * e / 9 : e < 29 ? 0.33 : 0.33 + 0.67 * (e - 29) / 13; const a = this.g.time - this.brakes; return a < 0 || a > 34 ? 1 : a < 8 ? 1 - 0.8 * a / 8 : a < 22 ? 0.2 : 0.2 + 0.8 * (a - 22) / 12; }
  /** Let the last coach go: it rolls out and comes to rest in the open. */
  letGo(from?: { s: number; v: number }) {
    const s = from?.s ?? this.s, v = Math.max(3, from?.v ?? this.v), of = (n: string) => this.kinds.find((k) => k.name === n)?.at ?? new Float64Array(), things: [number, number, Float64Array | number[]][] = [[TAIL - 50, TAIL + 30, this.huts.map((h) => h[0])], [X(7) - 20, TAIL + 40, of('rail_rocks')]], ok = (q: number) => [X(7) - 8, TAIL + 8].every((x) => { const d = NOSE + q - x; return !BORES.some((b) => d > b.d0 - 25 && d < b.d1 + 25) && !inside(BR, d, 20) && !inside(ST, d, 30); }) && ((NOSE + q - TAIL - 20) % 48 + 48) % 48 < 16 && !things.some(([a, z, l]) => l.some((d) => { const x = NOSE + q - d; return x > a && x < z; })); /* and no mast, hut or rock between the coach and somebody who looks back at it */ let D = v * v * 0.9; while (!ok(s + D) && D < 4000) D += 5; this.loose = { t: this.g.time, s, v, a: v * v / (2 * D) }; this.bare = [NOSE + s + D - TAIL - 26, NOSE + s + D - TAIL + 150];
  }

  /** Expert: a board he has seen with his own eyes, from a window or from outside, goes into the notebook with the minute it should have passed. */
  onBoard: (km: string, now: string, book: string) => void = () => {}; private read = -1;
  private look() { const g = this.g, p = g.cam.position, d0 = NOSE + this.s - p.x; for (const d of this.boards) { if (d < d0 - 2) continue; if (d > d0 + 22) return; if (d === this.read) continue; tmp.set(NOSE + this.s - d, RAIL + 2.1, -3.2).sub(p); const l = tmp.length(); if (l > 18 || tmp.normalize().dot(g.cam.getWorldDirection(tm2)) < 0.86 || g.level.physics.ray('sight', tm3.copy(p), tm4.copy(tmp), Math.min(l, 5))) continue; this.read = d; let lo = 0, hi = 4000; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (dist(m) + NOSE - p.x < d) lo = m; else hi = m; } this.onBoard((KM0 + d / 1000).toFixed(1), clock(g.time), clock(lo)); } }

  // ---- what tells the player ----------------------------------------------------------------------------------
  private warn(t: number) {
    const g = this.g, p = g.player.pos; if (g.over || this.loose) return;
    for (let i = 0; i < LIST.length; i++) { const a = LIST[i].at - t; if (a < 9 && a > 8.5 && !this.whistled.has(i)) { this.whistled.add(i); const at: [number, number, number] = [Math.max(NOSE + 4, p.x - 45), 3.5, 0]; g.sound('train_whistle', at, 1, { ref: 16, bus: 'amb' }); if (a > 8.6) g.after(1.5, () => g.sound('train_whistle', at, 0.8, { ref: 16, bus: 'amb' })); } }
    // pressure in the ears, 2.5 s ahead
    const q = nextBore(p.x, this.s), sec = q ? q.m / Math.max(1, this.v) : 99, want = this.bore ? 0.16 : sec < 2.5 ? 0.42 : 0; if (Math.abs(want - this.eared) > 0.01) { if (want > 0.3) g.sound('ear_pressure', undefined, 0.55, { bus: 'amb' }); this.eared = want; audio.setMuffle(want); }
  }
  /** Seconds until the next tunnel reaches this place; negative while in one. */
  /** Seconds until the next man on a platform stands beside `x`. */
  platformIn(x: number) { const d = NOSE + this.s - x, m = this.men.find((q) => q > d - 8); return m === undefined ? 999 : (m - d) / Math.max(1, this.v); }
  until(x: number) { if (this.bore) return -1; const q = nextBore(x, this.s); return q ? q.m / Math.max(1, this.v) : 999; }
  private rule(b: Bore | null) {
    const g = this.g, p = g.player; if (g.done || p.dead) return; /* in the last look he lies in the snow on purpose */
    if (p.pos.y < -0.95) { p.dead = true; g.sound('body_fall', undefined, 1); g.fail(this.v < 1 ? 'You fell under the coach.' : 'You fell from the train, under the wheels.'); return; }
    if (!b || p.mantle && World.safe(p.mantle.to, 0.9) || World.safe(p.pos, p.height) || !this.outside(p.pos)) return;
    p.dead = true; g['shake' as never] = 1 as never; g.sound('body_fall', undefined, 1); g.sound('tunnel_hit', undefined, 1); const roof = p.pos.y > 1.5;
    g.fail(roof ? (where(p.pos.x).gap ? `Standing up between the coaches. The arch of the ${b.name} tunnel is lower than a man.` : `The ${b.name} tunnel took you off the roof. Its times are in the notebook.`) : `The wall of the ${b.name} tunnel is thirty centimetres from the coach. Its times are in the notebook.`);
  }
  /** The man on the platform sees a figure on the roof, or on the footboard on his side. He goes to his telephone. */
  men: number[] = []; onSeen: (station: string) => void = () => {}; private spotted = -1;
  private platform() {
    const g = this.g, p = g.player; if (g.over || p.dead || this.loose || World.safe(p.pos, p.height) || !this.outside(p.pos) || (p.pos.y < 2 && p.pos.z > 0)) return;
    const d = NOSE + this.s - p.pos.x, i = this.men.findIndex((m) => Math.abs(m - d) < 7); if (i < 0 || i === this.spotted) return; this.spotted = i; this.onSeen(STATIONS[i].name);
  }
  private seep = { k: 0, c: new THREE.Color() };
  /** What comes through a gap in the canvas at `x`: moon and snow in the open, amber from a platform, nothing in a tunnel. */
  outsideLight(x: number) {
    const d = NOSE + this.s - x, o = this.seep; if (inside(BORES.map((b) => [b.d0, b.d1] as [number, number]), d)) { o.k = 0.03; o.c.setRGB(1, 0.7, 0.4); for (const w of this.sweeps) if (w.k < 1 && Math.abs(w.d - d) < 2) o.k = 0.6; return o; }
    if (inside(ST, d, 6)) { let k = 0.25; for (const w of this.sweeps) if (w.k === 1) k = Math.max(k, Math.exp(-(((w.d - d) / 3) ** 2))); o.k = k; o.c.setRGB(1, 0.66, 0.34); return o; }
    o.k = 0.55; o.c.setRGB(0.5, 0.66, 1); return o;
  }
  /** How much of a noise is lost in the noise of the train. */
  private mask(p: THREE.Vector3) {
    if (this.loose && this.v < 2) return 0; const b = boreAt(p.x, this.s); if (b) return 0.97; const k = (this.v - 6) / 14, out = this.outside(p), w = where(p.x); return out ? 0.38 + 0.27 * k : w.i === 4 ? 0.5 : 0.1 + 0.2 * k;
  }
  private mix(b: Bore | null, st: number, br: number) {
    const g = this.g; if ((this.station = (this.station + 1) % 12) !== 0) return; const out = this.curl !== null || this.outside(g.player.pos), k = Math.max(0, Math.min(1, this.v / FAST)), N = this.noise;
    if (!N.in) for (const [id, n] of [['in', 'train_inside'], ['out', 'train_outside'], ['bore', 'train_tunnel'], ['bridge', 'train_bridge']] as const) N[id] = g.loop(n, undefined, 0.0001, { bus: 'amb' });
    const set = (id: string, v: number) => N[id].gain(Math.max(0.0001, v * this.far), 0.25); set('in', out ? 0 : b ? 0.5 : 0.3 + 0.5 * k); set('out', out && !b ? 0.25 + 0.75 * k : 0); set('bore', b ? (out ? 1.25 : 0.8) : 0); set('bridge', br && !b ? (out ? 0.8 : 0.5) : 0); void st;
    // the rail joints come as fast as the train runs
    if (Math.abs(k - this.paceK) > 0.015) { this.paceK = k; for (const id of ['in', 'out', 'bore', 'bridge']) N[id].rate(0.62 + 0.38 * k); }
  }
}
const tmp = new THREE.Vector3(), tm2 = new THREE.Vector3(), tm3 = new THREE.Vector3(), tm4 = new THREE.Vector3();
export { BODY, GAP, KM0, RAMPS, X };
