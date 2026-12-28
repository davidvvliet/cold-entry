import * as THREE from 'three/webgpu';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { inClassic, matInfo, type Surface } from '../mesh';
import { url } from '../assets';
import { loadImage } from '../net';
import { drop, Stream, type Unit } from './stream';

/** One entry of public/hd/materials.json, written by tools/hd-textures. Files are KTX2 in public/hd/tex. */
export interface HdEntry {
  map?: string; normal?: string; orm?: string; height?: string; heightM?: number; /** metres one tile covers, when it differs from the classic size */ size?: number;
  coat?: number; sheen?: number; trans?: number; /** the normal map holds X in red and Y in alpha, Z is worked out; without it, plain xyz */ normalXY?: boolean; /** strength of the normal map, 1 if left out */ bump?: number; /** fine relief repeated over the set, and how strong (0.6 if left out) */ detail?: string; detailSize?: number; detailStrength?: number; /** share of light it throws back, see reflect.ts */ reflect?: number; metal?: number; rough?: number; tile?: boolean; stochastic?: boolean; /** the classic picture is this part of it: width, height, from the left, from below */ part?: [number, number, number, number]; /** mission -> other entry whose pictures are used there, for writing in the language of the place */ by?: Record<string, string>; [k: string]: unknown;
}
export interface Look { rough: number; metal: number; coat: number; sheen: number; kind: number; bump: number; /** roughness already right: the classic shine flag does not change it */ fixed?: boolean }
/** Kinds of surface the lighting treats differently. */
export const KIND = { plain: 0, cloth: 1, skin: 2, leaf: 3, hair: 4, snow: 5 } as const;

const SURF: Record<Surface, Partial<Look>> = {
  concrete: { rough: 0.86, bump: 1 }, tile: { rough: 0.32, bump: 0.4 }, wood: { rough: 0.5, bump: 0.5 }, carpet: { rough: 1, kind: KIND.cloth, sheen: 0.25, bump: 1 }, metal: { rough: 0.42, metal: 0, bump: 0.4 }, snow: { rough: 0.78, kind: KIND.snow, bump: 0.6 },
  stone: { rough: 0.8, bump: 1.2 }, grass: { rough: 0.85, kind: KIND.leaf, bump: 0.5 }, gravel: { rough: 0.9, bump: 1.5 }, glass: { rough: 0.06, bump: 0 }, fabric: { rough: 0.92, kind: KIND.cloth, sheen: 0.4, bump: 0.8 }, dirt: { rough: 0.92, bump: 1.2 }, water: { rough: 0.04, bump: 0 }, ice: { rough: 0.12, bump: 0.3 }, flesh: { rough: 0.5, kind: KIND.skin, bump: 0.3 },
};
/** What single names are, where their surface (it decides how steps sound and what a bullet does) or a word in them says something else: printed paper, leather and rubber count as fabric there. Goes before everything else; tools/test-kinds.ts keeps watch. */
const flat = (rough: number, bump = 0.3, more: Partial<Look> = {}): Partial<Look> => ({ rough, metal: 0, coat: 0, sheen: 0, kind: KIND.plain, bump, ...more });
const EXACT = new Map<string, Partial<Look>>(([
  ['newspaper paper_stack score_page cardboard backdrop_ball', flat(0.88, 0.2)], ['paper_form map_wall opera_playbill coach_posters wine_label', flat(0.7, 0.2)], ['poster_a poster_b poster_c poster_d', flat(0.42, 0.2)], ['parchment', flat(0.62)],
  ['painting_a painting_b painting_c painting_d painting_e painting_f', flat(0.5, 0.3, { coat: 0.3 })], ['leather_black leather_brown glove_black', flat(0.48, 0.6)], ['m7_leatherette', flat(0.4, 0.5, { coat: 0.12 })],
  ['gun_grip_black', flat(0.55, 0.6)], ['tyre m11_rubber', flat(0.83, 0.8)], ['bellows_canvas', flat(0.75)], ['cable_bundle', flat(0.5)], ['candle_wax', flat(0.38, 0.3, { kind: KIND.skin })], ['m7_spines', flat(0.42)], ['gilt_leaf', flat(0.3)],
  ['face_a face_b face_c face_d face_e face_f skin_base', flat(0.5, 0.3, { kind: KIND.skin })], ['hair_blond hair_dark hair_grey', flat(0.5)],
  ['blood_mist blood_pool blood_spat blood_spray', flat(0.22, 0)], ['coach_skin_blue coach_skin_green coach_skin_ochre coach_skin_red', flat(0.38)],
] as [string, Partial<Look>][]).flatMap(([n, l]) => n.split(' ').map((q) => [q, l] as const)));
/** What a classic name probably is, for as long as it has no scanned set. First match wins. */
const NAME: [RegExp, Partial<Look>][] = [
  [/models.hands/, { rough: 0.74, bump: 0.6, fixed: true }], [/models.(pistol|guns)/, { rough: 0.46, metal: 0.35, fixed: true }],
  [/chrome|silver/, { metal: 1, rough: 0.12 }], [/brass_case|gold_frame/, { metal: 1, rough: 0.26 }], [/brass|copper/, { metal: 1, rough: 0.3 }], [/galvanised/, { metal: 1, rough: 0.42 }], [/vent_metal|vent_seam|vent_grate/, { metal: 1, rough: 0.4 }], [/gun_steel|suppressor/, { metal: 1, rough: 0.4 }], [/grating|tread_plate|corrugated|ladder|chain_link|rivet/, { metal: 0.9, rough: 0.5 }],
  [/rust/, { metal: 0.1, rough: 0.85 }], [/plastic|computer|keyboard|control_panel|radar|crt|light_switch|elevator|server|machinery|breaker|electrical/, { rough: 0.42, metal: 0, bump: 0.3 }], [/painted_metal|door_steel|file_cabinet|enamel|car_paint|barrel|hull/, { rough: 0.38, bump: 0.3 }],
  [/(?<!m11_)skin|face_/, { rough: 0.5, kind: KIND.skin, bump: 0.3 }], [/fur/, { rough: 0.45, kind: KIND.cloth }], [/leaf|pine|branch|grass/, { rough: 0.7, kind: KIND.leaf }], [/linoleum/, { rough: 0.43, bump: 0.2, coat: 0.1 }], [/marble|terrazzo/, { rough: 0.14, bump: 0.05, coat: 0.3 }], [/parquet|desk_wood|table/, { rough: 0.36, bump: 0.25, coat: 0.35 }],
  [/office_wall|wallpaper|plaster|ceiling/, { rough: 0.9, bump: 0.5 }], [/paper|book|poster|map_wall|form|cardboard|cork|news/, { rough: 0.85, bump: 0.2 }], [/leather/, { rough: 0.45, bump: 0.6 }], [/glove/, { rough: 0.6, bump: 0.6 }], [/uniform|suit|shirt|wool|canvas|curtain|velvet|upholstery|linen|tapestry|rug|webbing|balaclava|tarp/, { rough: 0.92, kind: KIND.cloth, sheen: 0.4 }], [/asphalt_wet|garage_floor/, { rough: 0.35 }], [/glass/, { rough: 0.06, bump: 0 }],
];
export function guessLook(name: string): Look {
  const o: Look = { rough: 0.7, metal: 0, coat: 0, sheen: 0, kind: 0, bump: 0.6, ...SURF[matInfo(name).surface] }, own = EXACT.get(name); if (own) return Object.assign(o, own); for (const [re, l] of NAME) if (re.test(name)) { Object.assign(o, l); break; } return o;
}

const white = (r: number, g: number, b: number, srgb = false) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
export const FLAT = { map: white(128, 128, 128, true), normal: white(128, 128, 255), orm: white(255, 255, 0), white: white(255, 255, 255, true) };

export interface MapSet { name: string; map: THREE.Texture; normal: THREE.Texture | null; orm: THREE.Texture | null; heightM: number; size: number; hd: boolean; entry: HdEntry | null; /** normal map with two channels, see HdEntry.normalXY */ normalXY: boolean; ready: Promise<void>; /** its finer sizes come later */ unit?: Unit; /** the pictures it is made of, as `shared` knows them */ files: string[] }

/** Strength of a set's normal map. Sets made before relief was true to scale and not yet given a `bump` of their own are softened; this list goes once they have one. */
const OLD = /plaster|office_wall|military_wall|wallpaper/, REBUILT = /^(military_wall_two_tone(_b)?|plaster_cracked_c|concrete_wall)$/;
export const bumpOf = (s: MapSet) => s.entry?.bump ?? (OLD.test(s.name) && !REBUILT.test(s.name) ? 0.45 : 1);

/** Names without any picture: the clear panes of props. */
const PLAIN = new Set(['glass']);
const NOTHING = new Uint8Array(0);
/** Loads realistic surface sets by classic name; names without one use the classic picture with proper filtering. */
export class TextureLibrary {
  table: Record<string, HdEntry> = {}; private sets = new Map<string, MapSet>(); ktx: KTX2Loader; missing = new Set<string>(); pending = 0; loaded = 0; bytes = 0; aniso = 8;
  constructor(private r: THREE.WebGPURenderer) { this.ktx = new KTX2Loader().setTranscoderPath(url('hd/basis/')).setWorkerLimit(3).detectSupport(r as never); this.stream = new Stream(r, this.ktx); }
  stream: Stream;
  async open() { await this.stream.open(); try { const q = await fetch(url('hd/materials.json')); if (q.ok && (q.headers.get('content-type') ?? '').includes('json')) this.table = await q.json(); } catch { /* nothing there yet */ } }
  /** Mission being drawn, which decides the language of signs. */ mission = '';
  /** The entry whose pictures this name has in this mission: itself, or the one its `by` names if that one exists. */
  real(name: string): string { const o = this.table[name]?.by?.[this.mission]; return o && this.table[o]?.map ? o : name; }
  entry(name: string) { return this.table[name] ?? null; }
  private setup(t: THREE.Texture) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.aniso; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; }
  private files = new Map<string, Promise<THREE.Texture>>();
  /** Many sets are made of the same files, and each is fetched and held once. `of`: whoever wears it notes it there, and it goes when nobody does any more (`sweep`); without that it stays as long as the page. */
  shared(f: string, srgb: boolean, unit?: Unit, of?: string[]) { f = f.replace('/tex/../', '/'); const k = `${f}|${srgb}|${!!unit}`; if (of) of.push(k); else this.stays.add(k); let q = this.files.get(k); if (!q) { this.files.set(k, (q = this.load(f, srgb, unit))); q.catch(() => this.files.delete(k)); } else if (unit) q = q.then(async (t) => { await this.stream.load(f, unit, srgb ? ' colour' : ''); return t; }); return q; }
  private stays = new Set<string>();
  /** Another mission is ready: pictures and sets that nothing in it wears go from the card. What is worn: `sets` and `files`. */
  sweep(sets: Set<MapSet>, files: Set<string>) {
    for (const s of sets) for (const k of s.files) files.add(k); const flat = new Set<THREE.Texture | null>([...Object.values(FLAT), null]); let n = 0;
    for (const [k, s] of this.sets) if (!sets.has(s)) { this.sets.delete(k); if (!s.files.length) for (const t of [s.map, s.normal]) if (!flat.has(t)) { t!.dispose(); n++; } /* made here from a classic picture */ }
    for (const [k, q] of this.files) if (!files.has(k) && !this.stays.has(k)) { this.files.delete(k); n++; void q.then((t) => t.dispose(), () => {}); } for (const [k, l] of this.fineOf) if (l.some((x) => !this.files.has(x))) { this.fineOf.delete(k); this.fine.delete(k); } return n;
  }
  private file(f: string, srgb: boolean, unit?: Unit, of?: string[]) { return this.shared('hd/tex/' + f, srgb, unit, of); }
  /** Once it is on the graphics card the page need not keep a second copy; sizes stay, three counts the levels by them. */
  private release(t: THREE.Texture) { t.onUpdate = () => { for (const m of ((t as THREE.CompressedTexture).mipmaps ?? []) as { data: Uint8Array }[]) if (m.data !== NOTHING) { drop(m.data); m.data = NOTHING; } }; }
  /** As it comes from the file: whole, or its small sizes only if the others may follow with `unit`. */
  async raw(f: string, unit?: Unit, use = ''): Promise<THREE.CompressedTexture> { return (unit && await this.stream.load(f, unit, use)) || this.ktx.loadAsync(url(f)); }
  /** A mission uses this set too. */
  again(s: MapSet) { s.unit?.wanted(this.stream.turn); }
  /** One KTX2 picture by its path under public/. */
  async load(f: string, srgb: boolean, unit?: Unit): Promise<THREE.Texture> { const t = await this.raw(f, unit, srgb ? ' colour' : ''), { width: w, height: h } = t.image as { width: number; height: number }; if (w % 4 || h % 4) { t.dispose(); throw new Error(`${f} is ${w} x ${h}: sides must be multiples of 4`); /* the card would refuse it and with it everything drawn in the same pass */ } t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; this.setup(t); this.bytes += ((t as THREE.CompressedTexture).mipmaps ?? []).reduce((s, m) => s + ((m as { data?: ArrayLike<number> }).data?.length ?? 0), 0); this.release(t); return t; }
  private fine = new Map<string, Promise<THREE.Texture | null>>(); private fineOf = new Map<string, string[]>(); /** the picture of a detail, as `shared` knows it */ detailFiles(name: string) { return this.fineOf.get(name) ?? []; }
  /** The unit of a detail picture. */
  detailUnit(name: string) { return this.stream.unit('detail ' + name, 0.25, 6); }
  /** Fine relief for looking closely (`detail` of a set): one picture shared by many sets, its entry has only a `file`. */
  detail(name: string): Promise<THREE.Texture | null> { let p = this.fine.get(name); if (!p) { const f = this.table[name]?.file as string | undefined; const of: string[] = []; this.fineOf.set(name, of); this.fine.set(name, p = f ? this.file(f, false, this.detailUnit(name), of).catch((x) => { console.warn('realistic detail failed', name, x); return null; }) : Promise.resolve(null)); if (!f) console.warn('realistic detail missing', name); } return p; }
  /** Count a picture someone else loaded. */
  weigh(t: THREE.Texture) { this.bytes += ((t as THREE.CompressedTexture).mipmaps ?? []).reduce((q, m) => q + ((m as { data?: ArrayLike<number> }).data?.length ?? 0), 0); this.release(t); }
  /** `later`: its finer sizes may follow while one plays. Not for what is cut out along its picture, and not for smoke. */
  get(name: string, later = false): MapSet {
    const own = this.real(name), key = own === name ? name : name + '>' + own; let s = this.sets.get(key); if (s) { if (s.unit) { s.unit.wanted(this.stream.turn); if (!later) s.unit.whole = true; } return s; } const e = this.table[name] ?? null, big = !!(e?.map || own !== name); let f = own === name ? e : this.table[own];
    s = { name, map: FLAT.map, normal: null, orm: null, heightM: e?.heightM ?? 0, size: e?.size ?? matInfo(name).size, hd: big, entry: e, normalXY: big && !!f?.normalXY, ready: Promise.resolve(), files: [] }; if (later && big) s.unit = this.stream.unit('set ' + key, s.size, 6); this.sets.set(key, s); const q = s;
    if (PLAIN.has(name)) return q; this.pending++;
    q.ready = (async () => {
      if (big) {
        const read = async () => { const [m, n, o] = await Promise.all([this.file(f!.map!, true, q.unit, q.files), f!.normal ? this.file(f!.normal, false, q.unit, q.files) : null, f!.orm ? this.file(f!.orm, false, q.unit, q.files) : null]); q.map = m; q.normal = n; q.orm = o; };
        try {
          try { await read(); } catch (x) { if (f === e || !e?.map) throw x; console.warn('realistic set failed, the usual one is used', own, x); f = e; q.normalXY = !!e.normalXY; await read(); }
        } catch (x) { console.warn('realistic set failed', name, x); q.hd = q.normalXY = false; await this.classic(q); }
      } else { this.missing.add(name); await this.classic(q); }
    })().finally(() => { this.loaded++; });
    return q;
  }
  private async classic(q: MapSet) {
    // a hundred sets were made for the realistic picture alone: what they are made of, or their plain sister, stands in for those
    const name = [q.name, (q.entry?.map as string | undefined)?.replace(/^.*\/|\.ktx2$/g, '') ?? '', q.name.replace(/_(en|ru|de|far|low)$/, '')].find((n) => inClassic(n) || n.startsWith('../models/') /* guns, hands and knife carry their classic paint until the realistic ones are there; those pictures stand beside the table */), img = name ? await loadImage(url(`tex/${name}.png`)) : null; if (!img) { q.map = FLAT.map; console.warn('texture missing', q.name); return; }
    const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; this.setup(t); t.needsUpdate = true; q.map = t; q.normal = bumpFrom(img); if (q.normal) this.setup(q.normal);
  }
}
/** Slopes guessed from brightness: only a stand-in until the scanned set arrives. */
function bumpFrom(img: HTMLImageElement): THREE.Texture | null {
  const w = img.width, h = img.height; if (w < 8) return null; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, w, h), a = d.data, L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = (a[i * 4] * 0.3 + a[i * 4 + 1] * 0.59 + a[i * 4 + 2] * 0.11) / 255; const at = (x: number, y: number) => L[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (at(x + 1, y) - at(x - 1, y)) * 0.4, dy = (at(x, y + 1) - at(x, y - 1)) * 0.4, l = 1 / Math.hypot(dx, dy, 1), o = (y * w + x) * 4; a[o] = (-dx * l * 0.5 + 0.5) * 255; a[o + 1] = (dy * l * 0.5 + 0.5) * 255; a[o + 2] = (l * 0.5 + 0.5) * 255; a[o + 3] = 255; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; return t;
}
