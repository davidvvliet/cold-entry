/** Body geometry. Real meshes come from public/models/people.bin (built by char-build/); simple limbs stand in until it has loaded. */
import { loadImage } from '../core/net';
import * as THREE from 'three';
import { MeshBuilder } from '../core/mesh';
import { partGeometry } from '../core/toMesh';
import { texture, url } from '../core/assets';
import { B, BONES, PARENT, type RigData } from './charRig';

const mir = (a: number[]) => [-a[0], a[1], a[2]];
const arm = [[-0.023, 1.447, -0.027], [-0.2086, 1.4176, -0.022], [-0.3715, 1.2274, -0.0192], [-0.5044, 1.1009, -0.2068], [-0.5537, 1.0479, -0.2941]];
const leg = [[-0.1098, 0.9598, 0.0038], [-0.1486, 0.531, -0.0307], [-0.1964, 0.0902, -0.0189], [-0.1924, 0.0481, -0.1646]];
export const DEFAULT_RIG: RigData = {
  j: [[0, 0.9598, 0.02], [0, 1.07, 0.022], [0, 1.1764, 0.024], [0, 1.5, -0.015], [0, 1.61, -0.045], ...arm, ...arm.map(mir), ...leg, ...leg.map(mir)],
  crown: [0, 1.80, -0.05], face: [0, 1.66, -0.16], knuckL: arm[4], knuckR: mir(arm[4]), palmL: [0.55, -0.62, 0.45], palmR: [-0.55, -0.62, 0.45],
};

let stand: THREE.BufferGeometry | null = null;
export function standIn(): THREE.BufferGeometry {
  if (stand) return stand;
  const b = new MeshBuilder(), p = b.part('x'), bone: number[] = [], J = DEFAULT_RIG.j as [number, number, number][];
  const seg = (i: number, a: number[], c: number[], r0: number, r1: number) => { b.tube('x', [a, a.map((v, k) => (v + c[k]) / 2), c] as [number, number, number][], [r0, (r0 + r1) / 2 * 1.08, r1], { seg: 8 }); while (bone.length < p.pos.length / 3) bone.push(i); };
  seg(0, [0, 0.86, 0], J[1], 0.15, 0.15); seg(1, J[1], J[2], 0.15, 0.15); seg(2, J[2], J[3], 0.16, 0.09); seg(3, J[3], J[4], 0.06, 0.06); seg(4, [0, 1.56, -0.06], [0, 1.8, -0.05], 0.07, 0.06);
  for (const s of ['L', 'R'] as const) { const n = (q: string) => B[(q + s) as keyof typeof B]; for (const [k, r0, r1] of [['uarm', 0.06, 0.045], ['farm', 0.045, 0.032], ['hand', 0.035, 0.04], ['thigh', 0.09, 0.06], ['shin', 0.06, 0.045], ['foot', 0.05, 0.04]] as const) seg(n(k), J[n(k)], J[n(k) + 1], r0, r1); const f = J[n('fing')]; seg(n('fing'), f, [f[0], f[1] - 0.06, f[2] - 0.05], 0.04, 0.02); const t = J[n('toe')]; seg(n('toe'), t, [t[0], t[1] - 0.01, t[2] - 0.09], 0.04, 0.03); }
  const g = partGeometry(p), n = bone.length, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4); bone.forEach((q, i) => { si[i * 4] = q; sw[i * 4] = 1; });
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); void BONES; void PARENT;
  return (stand = g);
}

export interface BodyPart { geo: THREE.BufferGeometry; tex: THREE.Texture; cut?: boolean; double?: boolean; spec?: number; hat?: boolean }
export interface Body { rig: RigData; parts: BodyPart[]; ready?: Promise<Body> }
export interface BodyLook { outfit: string; face?: number; hair?: number; hat?: boolean; /** a head of its own instead of one of the outfit's: 'm2' or, with cap or helmet number 1 of the outfit, 'm2:1'; 'm2:1^' leaves out the glasses, goggles or mask that belong to it; 'm2:2~' presses a knitted cap flat as well and gives it a peak */ head?: string }

interface Group { n: number; i: number; lo: number[]; sc: number[]; pos: number; uv: number; nor: number; si: number; sw: number; idx: number }
interface Entry { rig: RigData; groups: Record<string, Group>; heads?: string[] }
interface Pack { outfits: Record<string, Entry>; heads: Record<string, Entry>; buf: ArrayBuffer; base: number }
let pack: Pack | null = null, loading: Promise<Pack | null> | null = null;
const images: Promise<unknown>[] = [], textures = new Map<string, THREE.Texture>(), geos = new Map<string, THREE.BufferGeometry>();

function load() {
  return (loading ??= fetch(url('models/people.bin')).then(async (r) => {
    if (!r.ok) throw new Error('people.bin ' + r.status);
    const buf = await r.arrayBuffer(), n = new Uint32Array(buf, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Pack; head.buf = buf; head.base = 4 + n; return (pack = head);
  }).catch((e) => { console.warn('people: no bodies, using stand-ins', e); return null; }));
}
/** Resolves when the bodies and every texture asked for so far have arrived. Call it from the loading screen. */
export async function charactersReady() { await load(); await Promise.resolve(); await Promise.all(images); }

function skin(name: string): THREE.Texture {
  let t = textures.get(name); if (t) return t;
  const n = (t = new THREE.Texture()); n.name = name; n.magFilter = THREE.NearestFilter; n.minFilter = THREE.LinearMipmapLinearFilter; n.anisotropy = 2; n.colorSpace = THREE.NoColorSpace; n.generateMipmaps = true;
  images.push(loadImage(url(`models/${name}.png`)).then((i) => { if (i) { n.image = i; n.needsUpdate = true; } else console.warn('missing', name); }));
  textures.set(name, n); return n;
}
/** `at`: the rig this part is worn on. Heads are moved to sit on its neck. */
function geometry(key: string, e: Entry, group: string, at?: { id: string; rig: RigData }, hair = 1, bare: '' | '^' | '~' = ''): THREE.BufferGeometry {
  const id = `${key}/${group}/${at?.id ?? ''}/${hair}${bare}`, had = geos.get(id); if (had) return had;
  const p = pack!, q = e.groups[group], b = p.base, P = new Uint16Array(p.buf, b + q.pos, q.n * 3), pos = new Float32Array(q.n * 3), d = [0, 0, 0];
  if (at) for (let k = 0; k < 3; k++) d[k] = at.rig.j[B.head][k] - e.rig.j[B.head][k];
  for (let i = 0; i < pos.length; i++) pos[i] = q.lo[i % 3] + P[i] / 65535 * q.sc[i % 3] + d[i % 3];
  const g = new THREE.BufferGeometry(), tint = new Float32Array(q.n).fill(1);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(p.buf, b + q.nor, q.n * 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(p.buf, b + q.uv, q.n * 2), 2, true));
  g.setAttribute('tint', new THREE.BufferAttribute(tint, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(p.buf, b + q.si, q.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(p.buf, b + q.sw, q.n * 4), 4, true));
  let ix = new Uint16Array(p.buf, b + q.idx, q.i);
  if (bare) { for (let i = 0; i < pos.length; i += 3) { pos[i] *= 1.055; pos[i + 1] += 0.004; pos[i + 2] = (pos[i + 2] + 0.045) * 1.055 - 0.045; } /* roomier: it sits on hair, not on a hood */ const U = new Uint16Array(p.buf, b + q.uv, q.n * 2), eye = (i: number) => { const x = U[i * 2] / 65535 * 448, y = U[i * 2 + 1] / 65535 * 448; return x > 320 && x < 385 && y > 31 && y < 96; }, k: number[] = []; for (let i = 0; i < ix.length; i += 3) if (!(eye(ix[i]) && eye(ix[i + 1]) && eye(ix[i + 2])) && !(key === 'engineer' && Math.min(pos[ix[i] * 3 + 1], pos[ix[i + 1] * 3 + 1], pos[ix[i + 2] * 3 + 1]) < 1.7 /* respirator, scarf */)) k.push(ix[i], ix[i + 1], ix[i + 2]); ix = new Uint16Array(k); } // the lenses have their own square in every outfit's picture
  if (bare === '~') for (let i = 0; i < pos.length; i += 3) { const y = pos[i + 1], z = pos[i + 2], f = Math.max(0, Math.min(1, (-z - 0.09) / 0.07)); /* 1 at the brow */ pos[i] *= 1.12; pos[i + 2] = (z + 0.045) * 1.13 - 0.045; pos[i + 1] = y > 1.74 ? 1.74 + (y - 1.74) * 0.62 : y; if (y < 1.735) { pos[i + 2] -= f * 0.042; pos[i + 1] -= f * 0.008; } }
  g.setIndex(new THREE.BufferAttribute(ix, 1)); geos.set(id, g); return g;
}
/** head kits made of cloth or fur: no shine */
const SOFT: Record<string, number[]> = { soldier: [0, 2], winter: [0, 2], castle: [0, 2], gunman: [0, 3], engineer: [2], naval: [2], hostage_m: [0], hostage_f: [0], priest: [0] };
function assemble(l: BodyLook): Body | null {
  const o = pack!.outfits[l.outfit]; if (!o) return null; const hs = o.heads ?? [], pick = l.head ?? hs[(((l.face ?? 0) % hs.length) + hs.length) % hs.length] ?? '', [hn, kit0] = pick.split(':'), kit = kit0?.replace(/[\^~]/, ''), bare = (/[\^~]$/.exec(kit0 ?? '')?.[0] ?? '') as '' | '^' | '~', at = { id: l.outfit, rig: o.rig }, tex = skin(l.outfit), parts: BodyPart[] = [{ geo: geometry(l.outfit, o, 'body'), tex, double: false }];
  if (pack!.heads[hn]) { const h = pack!.heads[hn]; parts.push({ geo: geometry(hn, h, 'head', at), tex: skin('head_' + hn) }); if (h.groups.hair) parts.push({ geo: geometry(hn, h, 'hair', at), tex: skin('hair_' + hn), cut: true, double: true }); }
  if (kit && o.groups['kit' + kit] && l.hat !== false) parts.push({ geo: geometry(l.outfit, o, 'kit' + kit, undefined, 1, bare), tex, hat: true, cut: true, double: true, spec: SOFT[l.outfit]?.includes(+kit) ? 0.04 : 0.5 }); // helmet, mask, hood ...
  return { rig: o.rig, parts };
}
/** The head the classic picture gives him, 'm0' to 'm9' or 'f0' to 'f2', with ':' and the cap or helmet over it; '' without the pack. */
export function headOf(l: BodyLook): string { const hs = pack?.outfits[l.outfit]?.heads ?? []; return l.head ?? hs[(((l.face ?? 0) % hs.length) + hs.length) % hs.length] ?? ''; }
export function bodyFor(l: BodyLook): Body {
  const stand = (): Body => ({ rig: DEFAULT_RIG, parts: [{ geo: standIn(), tex: texture('canvas_olive') }] });
  if (pack) return assemble(l) ?? stand(); const b = stand(); b.ready = load().then(() => (pack && assemble(l)) || b); return b;
}
