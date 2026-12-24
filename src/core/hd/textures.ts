import * as THREE from 'three/webgpu';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { matInfo, type Surface } from '../mesh';
import { url } from '../assets';

/** One entry of public/hd/materials.json, written by tools/hd-textures. Files are KTX2 in public/hd/tex. */
export interface HdEntry {
  map?: string; normal?: string; orm?: string; height?: string; heightM?: number; /** metres one tile covers, when it differs from the classic size */ size?: number;
  coat?: number; sheen?: number; trans?: number; /** the normal map holds X in red and Y in alpha, Z is worked out; without it, plain xyz */ normalXY?: boolean; metal?: number; rough?: number; tile?: boolean; stochastic?: boolean; [k: string]: unknown;
}
export interface Look { rough: number; metal: number; coat: number; sheen: number; kind: number; bump: number; /** roughness already right: the classic shine flag does not change it */ fixed?: boolean }
/** Kinds of surface the lighting treats differently. */
export const KIND = { plain: 0, cloth: 1, skin: 2, leaf: 3, hair: 4, snow: 5 } as const;

const SURF: Record<Surface, Partial<Look>> = {
  concrete: { rough: 0.86, bump: 1 }, tile: { rough: 0.32, bump: 0.4 }, wood: { rough: 0.5, bump: 0.5 }, carpet: { rough: 1, kind: KIND.cloth, sheen: 0.25, bump: 1 }, metal: { rough: 0.42, metal: 0, bump: 0.4 }, snow: { rough: 0.78, kind: KIND.snow, bump: 0.6 },
  stone: { rough: 0.8, bump: 1.2 }, grass: { rough: 0.85, kind: KIND.leaf, bump: 0.5 }, gravel: { rough: 0.9, bump: 1.5 }, glass: { rough: 0.06, bump: 0 }, fabric: { rough: 0.92, kind: KIND.cloth, sheen: 0.4, bump: 0.8 }, dirt: { rough: 0.92, bump: 1.2 }, water: { rough: 0.04, bump: 0 }, ice: { rough: 0.12, bump: 0.3 }, flesh: { rough: 0.5, kind: KIND.skin, bump: 0.3 },
};
/** What a classic name probably is, for as long as it has no scanned set. First match wins. */
const NAME: [RegExp, Partial<Look>][] = [
  [/models.hands/, { rough: 0.74, bump: 0.6, fixed: true }], [/models.(pistol|guns)/, { rough: 0.46, metal: 0.35, fixed: true }],
  [/chrome|silver/, { metal: 1, rough: 0.12 }], [/brass_case|gold_frame/, { metal: 1, rough: 0.26 }], [/brass|copper/, { metal: 1, rough: 0.3 }], [/galvanised/, { metal: 1, rough: 0.42 }], [/vent_metal|vent_seam|vent_grate/, { metal: 1, rough: 0.4 }], [/gun_steel|suppressor/, { metal: 1, rough: 0.4 }], [/grating|tread_plate|corrugated|ladder|chain_link|rivet/, { metal: 0.9, rough: 0.5 }],
  [/rust/, { metal: 0.1, rough: 0.85 }], [/plastic|computer|keyboard|control_panel|radar|crt|light_switch|elevator|server|machinery|breaker|electrical/, { rough: 0.42, metal: 0, bump: 0.3 }], [/painted_metal|door_steel|file_cabinet|enamel|car_paint|barrel|hull/, { rough: 0.38, bump: 0.3 }],
  [/skin|face_/, { rough: 0.5, kind: KIND.skin, bump: 0.3 }], [/hair|fur/, { rough: 0.45, kind: KIND.hair }], [/leaf|pine|branch|grass/, { rough: 0.7, kind: KIND.leaf }], [/linoleum/, { rough: 0.43, bump: 0.2, coat: 0.1 }], [/marble|terrazzo/, { rough: 0.14, bump: 0.05, coat: 0.3 }], [/parquet|desk_wood|table/, { rough: 0.36, bump: 0.25, coat: 0.35 }],
  [/office_wall|wallpaper|plaster|ceiling/, { rough: 0.9, bump: 0.5 }], [/paper|book|poster|map_wall|form|cardboard|cork|news/, { rough: 0.85, bump: 0.2 }], [/leather/, { rough: 0.45, bump: 0.6 }], [/glove/, { rough: 0.6, bump: 0.6 }], [/uniform|suit|shirt|wool|canvas|curtain|velvet|upholstery|linen|tapestry|rug|webbing|balaclava|tarp/, { rough: 0.92, kind: KIND.cloth, sheen: 0.4 }], [/asphalt_wet|garage_floor/, { rough: 0.35 }], [/glass/, { rough: 0.06, bump: 0 }],
];
export function guessLook(name: string): Look {
  const o: Look = { rough: 0.7, metal: 0, coat: 0, sheen: 0, kind: 0, bump: 0.6, ...SURF[matInfo(name).surface] }; for (const [re, l] of NAME) if (re.test(name)) { Object.assign(o, l); break; } return o;
}

const white = (r: number, g: number, b: number, srgb = false) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
export const FLAT = { map: white(128, 128, 128, true), normal: white(128, 128, 255), orm: white(255, 255, 0), white: white(255, 255, 255, true) };

export interface MapSet { name: string; map: THREE.Texture; normal: THREE.Texture | null; orm: THREE.Texture | null; height: THREE.Texture | null; heightM: number; size: number; hd: boolean; entry: HdEntry | null; /** normal map with two channels, see HdEntry.normalXY */ normalXY: boolean; ready: Promise<void> }

/** Loads realistic surface sets by classic name; names without one use the classic picture with proper filtering. */
export class TextureLibrary {
  private table: Record<string, HdEntry> = {}; private sets = new Map<string, MapSet>(); private ktx: KTX2Loader; missing = new Set<string>(); pending = 0; loaded = 0; bytes = 0; aniso = 8;
  constructor(private r: THREE.WebGPURenderer) { this.ktx = new KTX2Loader().setTranscoderPath(url('hd/basis/')).setWorkerLimit(3).detectSupport(r as never); }
  async open() { try { const q = await fetch(url('hd/materials.json')); if (q.ok && (q.headers.get('content-type') ?? '').includes('json')) this.table = await q.json(); } catch { /* nothing there yet */ } }
  entry(name: string) { return this.table[name] ?? null; }
  private setup(t: THREE.Texture) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.aniso; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; }
  private file(f: string, srgb: boolean) { return this.load('hd/tex/' + f, srgb); }
  /** One KTX2 picture by its path under public/. */
  async load(f: string, srgb: boolean): Promise<THREE.Texture> { const t = await this.ktx.loadAsync(url(f)); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; this.setup(t); this.bytes += ((t as THREE.CompressedTexture).mipmaps ?? []).reduce((s, m) => s + ((m as { data?: ArrayLike<number> }).data?.length ?? 0), 0); return t; }
  get(name: string): MapSet {
    let s = this.sets.get(name); if (s) return s; const e = this.table[name] ?? null, big = !!e?.map;
    s = { name, map: FLAT.map, normal: null, orm: null, height: null, heightM: e?.heightM ?? 0, size: e?.size ?? matInfo(name).size, hd: big, entry: e, normalXY: big && !!e?.normalXY, ready: Promise.resolve() }; this.sets.set(name, s); const q = s;
    this.pending++;
    q.ready = (async () => {
      if (big) {
        try {
          const [m, n, o, h] = await Promise.all([this.file(e!.map!, true), e!.normal ? this.file(e!.normal, false) : null, e!.orm ? this.file(e!.orm, false) : null, e!.height ? this.file(e!.height, false) : null]); q.map = m; q.normal = n; q.orm = o; q.height = h;
        } catch (x) { console.warn('realistic set failed', name, x); q.hd = q.normalXY = false; await this.classic(q); }
      } else { this.missing.add(name); await this.classic(q); }
    })().finally(() => { this.loaded++; });
    return q;
  }
  private classic(q: MapSet) {
    return new Promise<void>((res) => { const img = new Image(); img.onload = () => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; this.setup(t); t.needsUpdate = true; q.map = t; q.normal = bumpFrom(img); if (q.normal) this.setup(q.normal); res(); }; img.onerror = () => { q.map = FLAT.map; res(); }; img.src = url(`tex/${q.name}.png`); });
  }
}
/** Slopes guessed from brightness: only a stand-in until the scanned set arrives. */
function bumpFrom(img: HTMLImageElement): THREE.Texture | null {
  const w = img.width, h = img.height; if (w < 8) return null; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, w, h), a = d.data, L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = (a[i * 4] * 0.3 + a[i * 4 + 1] * 0.59 + a[i * 4 + 2] * 0.11) / 255; const at = (x: number, y: number) => L[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (at(x + 1, y) - at(x - 1, y)) * 0.4, dy = (at(x, y + 1) - at(x, y - 1)) * 0.4, l = 1 / Math.hypot(dx, dy, 1), o = (y * w + x) * 4; a[o] = (-dx * l * 0.5 + 0.5) * 255; a[o + 1] = (dy * l * 0.5 + 0.5) * 255; a[o + 2] = (l * 0.5 + 0.5) * 255; a[o + 3] = 255; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; return t;
}
