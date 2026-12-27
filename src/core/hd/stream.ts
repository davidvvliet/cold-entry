/**
 * Pictures in two parts. What a mission needs before its first picture are the small sizes of every surface (a KTX2 file holds all its sizes, the small ones first, so the head of the file is a whole picture);
 * the finer sizes follow while one plays, what lacks them most first. No second set of files: the parts are asked for by their place in the file, which public/hd/cuts.json says for the first part (tools/hd-cuts.mjs).
 * A surface has its full size on the graphics card from the start, with the mean colour in what is not there yet. Nothing is exchanged or drawn anew when a finer size comes: it is written into its place a piece per frame, and then
 * the finest size the shader may read (`finer` in wgsl.ts) rises to it smoothly. So there is no pop, and recorded things (still.ts) stay recorded.
 */
import * as THREE from 'three/webgpu';
import type { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { url } from '../assets';
import { FR } from './wgsl';

/** largest side of the first part, pixels; the first part of every file is cut there (tools/hd-cuts.mjs) */ const FIRST = 256;
/** bytes worth a request of its own */ const STEP = 64e3;
/** bytes of everything before the first picture up to which finer sizes near the start are waited for */ const GOAL = 60e6;
/** bytes written to the graphics card in one frame, and frames' worth waiting for it */ const FRAME = 384 << 10, WAITING = 24 << 20;
/** seconds in which the finest size shown doubles */ const RISE = 0.45;
/** pixels per metre at one metre from the eye */ const SHARP = 800;
/** metres */ const CUBE = 2; /** what lies above or below is mostly behind a floor: it counts as so many times as far */ const STOREY = 3;
/** requests at once in play */ const LINES = 2;

interface Level { at: number; len: number; raw: bigint }
interface Part { path: string; tex: THREE.CompressedTexture; head: Uint8Array; levels: Level[]; /** finest level on the card */ low: number; side: number; total: number; /** its next size is on the way */ busy: boolean }
type Mip = { data: Uint8Array; width: number; height: number; /** nothing there yet: this block all over */ fill?: Uint8Array };

/** The pictures of one surface, which become finer together. */
export class Unit {
  parts: Part[] = []; pending = 0; busy = false; failed = 0; /** not asked for again before this time, ms */ until = 0; gone = false; /** the mission it was last asked for in */ turn = 0; /** where it is seen, as cubes of 2 m (x, y, z of each); empty: about `far` metres away */ cells: number[] = []; /** things that stand about */ boxes: THREE.Box3[] = []; /** must be complete before the first picture: its edges are cut out by the picture itself, or its shader reads every size */ whole = false; /** finest size shown now */ shown = 0;
  /** a mission uses it */ wanted(turn: number) { this.turn = Math.max(this.turn, turn); }
  constructor(readonly slot: number, /** metres its picture covers */ public size: number, public far: number) {}
  /** finest size that all its pictures have; Infinity when nothing is left to come */
  get have() { let n = Infinity; for (const p of this.parts) if (p.low) n = Math.min(n, p.side >> p.low); return n; }
}
export const slotOf = (t: THREE.Texture | null | undefined) => (t?.userData.unit as Unit | undefined)?.slot ?? 0;

/** Gives memory back at once instead of leaving it to the next big collection, of which every 64 MB of such buffers bring one, and each costs a frame. */
export const drop = (d: Uint8Array | undefined) => { const b = d?.buffer as (ArrayBuffer & { transfer?(n: number): ArrayBuffer }) | undefined; if (b?.byteLength && !(b as { detached?: boolean }).detached) b.transfer?.(0); };
const u32 = (b: Uint8Array, o: number) => new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(o, true), u64 = (b: Uint8Array, o: number) => new DataView(b.buffer, b.byteOffset, b.byteLength).getBigUint64(o, true);
/** Sizes `i` up to before `j` of a KTX2 file as a file of their own; `body(k)` gives the packed bytes of a size. As tools/ktx-half.mjs does it. */
export function pack(head: Uint8Array, levels: Level[], i: number, j: number, body: (k: number) => Uint8Array): ArrayBuffer {
  const n = levels.length, sec = (at: number, len: number) => head.subarray(at, at + len), dfd = sec(u32(head, 48), u32(head, 52)), kvd = sec(u32(head, 56), u32(head, 60)), sgd = sec(Number(u64(head, 64)), Number(u64(head, 72))), basis = u32(head, 44) === 1;
  const all = basis ? [sgd.subarray(0, 20), sgd.subarray(20 + i * 20, 20 + j * 20), sgd.subarray(20 + n * 20)] : [sgd], len = all.reduce((s, x) => s + x.length, 0); let at = 80 + (j - i) * 24; const dAt = at; at += dfd.length; const kAt = at; at += kvd.length; at = (at + 7) & ~7; const sAt = at; at += len;
  const L = levels.slice(i, j).map((l) => ({ ...l, to: 0 })); for (let k = L.length - 1; k >= 0; k--) { at = (at + 15) & ~15; L[k].to = at; at += L[k].len; }
  const out = new Uint8Array(at), v = new DataView(out.buffer); out.set(head.subarray(0, 80)); v.setUint32(20, Math.max(1, u32(head, 20) >> i), true); v.setUint32(24, Math.max(1, u32(head, 24) >> i), true); v.setUint32(40, j - i, true); v.setUint32(48, dAt, true); v.setUint32(56, kvd.length ? kAt : 0, true); v.setBigUint64(64, BigInt(len ? sAt : 0), true); v.setBigUint64(72, BigInt(len), true);
  out.set(dfd, dAt); out.set(kvd, kAt); let q = sAt; for (const x of all) { out.set(x, q); q += x.length; } L.forEach((l, k) => { v.setBigUint64(80 + k * 24, BigInt(l.to), true); v.setBigUint64(88 + k * 24, BigInt(l.len), true); v.setBigUint64(96 + k * 24, l.raw, true); out.set(body(i + k), l.to); }); return out.buffer;
}
/** What the realistic picture and the classic one under it have fetched so far, as it came over the line. */
export const fetched = () => { let n = 0; for (const e of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) if (/\/(hd|tex|models|bake|snd)\//.test(e.name)) n += e.encodedBodySize; return n; };

export class Stream {
  private cuts: Record<string, number> = {}; private units = new Map<string, Unit>(); private free: number[] = []; private slots = 1; private busy = 0; /** by file: surfaces that share a picture share it here too */ private had = new Map<string, Promise<Part | THREE.CompressedTexture | null>>(); private queue: { p: Part; k: number; mip: Mip; row: number; done: () => void }[] = []; private queued = 0; private beat = 0; private usual = 0.016; private rested = false; private spent = 0;
  /** everything whole and at once: tools that take pictures want no surface still on its way (`stream=1` to have it all the same) */ on: boolean; /** before the first picture: nothing is spread over frames */ private early = true;
  /** bytes for the graphics card per frame */ share = FRAME; /** quality: finest size worth having */ cap = Infinity; eye = new THREE.Vector3(); turn = 0; stats = { first: 0, later: 0, left: 0, wrote: 0 };
  constructor(private r: THREE.WebGPURenderer, private ktx: KTX2Loader) {
    const q = new URLSearchParams(location.search); this.on = q.has('stream') ? q.get('stream') !== '0' : !q.has('manual');
    // three writes every size of a picture when it makes it; sizes without data get their one block all over
    const t = (r.backend as unknown as { textureUtils: { _copyCompressedBufferToTexture(m: Mip[], g: GPUTexture, d: GPUTextureDescriptor, ...x: unknown[]): void } }).textureUtils, usual = t._copyCompressedBufferToTexture;
    t._copyCompressedBufferToTexture = (m, g, d, ...x) => { if (!m.some((q) => q.fill)) return usual.call(t, m, g, d, ...x); m.forEach((q, k) => { if (q.fill) this.blank(g, k, q); else this.write(g, k, q, 0, Infinity); }); };
  }
  async open() { if (!this.on) return; try { const q = await fetch(url('hd/cuts.json')); if (q.ok && (q.headers.get('content-type') ?? '').includes('json')) this.cuts = await q.json(); else this.on = false; } catch { this.on = false; } }
  /** The unit of this name, or none when everything comes whole. */
  unit(name: string, size: number, far: number): Unit | undefined {
    if (!this.on) return; let u = this.units.get(name); if (u && !u.gone) { u.wanted(this.turn); return u; }
    const slot = this.free.pop() ?? (this.slots < FR.FINE_N * 4 ? this.slots++ : 0); if (!slot) return; u = new Unit(slot, size, far); u.turn = this.turn; this.units.set(name, u); return u;
  }
  /** One sheet of a person or a gun, whose pictures differ in the end of their names: with him from mission to mission. */
  lasting(file: string, size: number, far: number) { const u = this.unit(file.replace(/_[a-z]+\.ktx2$/, ''), size, far); u?.wanted(Infinity); return u; }
  /** Where the surfaces of a level are seen. */
  place(l: { meshes: { mesh: THREE.Mesh }[]; props: { box: THREE.Box3; lods: { mesh: THREE.Mesh }[][] }[] }) {
    if (!this.on) return; for (const u of this.units.values()) u.boxes.length = u.cells.length = 0; const of = (m: THREE.Mesh) => { const d = (m.material as THREE.Material).userData, l = [d.unit, d.unit2].filter(Boolean) as Unit[]; for (const u of l) u.wanted(this.turn); return l; }, C = CUBE, had = new Map<Unit, Set<number>>(), key = (x: number, y: number, z: number) => ((x + 1024) * 2048 + y + 1024) * 2048 + z + 1024;
    for (const { mesh } of l.meshes) { // a box round a whole mesh would do for a small thing, but the walls of a house have the player always inside
      const P = mesh.geometry.attributes.position?.array, I = mesh.geometry.index?.array; if (!P || !I) continue; for (const u of of(mesh)) { let seen = had.get(u); if (!seen) had.set(u, (seen = new Set()));
      for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, lo = (k: number) => Math.floor(Math.min(P[a + k], P[b + k], P[c + k]) / C), hi = (k: number) => Math.min(lo(k) + 40, Math.floor(Math.max(P[a + k], P[b + k], P[c + k]) / C)); const x1 = hi(0), y1 = hi(1), z1 = hi(2); for (let x = lo(0); x <= x1; x++) for (let y = lo(1); y <= y1; y++) for (let z = lo(2); z <= z1; z++) { const k = key(x, y, z); if (!seen.has(k)) { seen.add(k); u.cells.push(x * C, y * C, z * C); } } } }
    }
    for (const g of l.props) for (const { mesh } of g.lods[0] ?? []) for (const u of of(mesh)) if (!u.boxes.includes(g.box)) u.boxes.push(g.box);
  }
  private get device() { return (this.r.backend as unknown as { device: GPUDevice }).device; }
  private parse(b: ArrayBuffer) { return new Promise<THREE.CompressedTexture>((ok, no) => this.ktx.parse(b, ok as never, no)); }
  private async part(path: string, from: number, to: number) { const q = await fetch(url(path), { headers: { Range: `bytes=${from}-${to - 1}` } }); if (!q.ok) throw new Error(`${q.status} ${path}`); return { b: new Uint8Array(await q.arrayBuffer()), total: q.status === 206 ? Number(q.headers.get('content-range')?.split('/')[1] ?? 0) : 0 }; }
  /** The first part of a picture, or null if it has to come whole. */
  async load(path: string, u: Unit, use = ''): Promise<THREE.CompressedTexture | null> {
    path = path.replace('/tex/../', '/'); const cut = this.cuts[path.replace(/^hd\//, '')]; if (!cut) return null; u.pending++; const key = path + use; let q = this.had.get(key); if (!q) this.had.set(key, (q = this.head(path, cut)));
    try { const p = await q; if (!p || !('tex' in p)) return p; if (!u.parts.includes(p)) u.parts.push(p); u.shown = Math.min(u.have, 1e6); p.tex.userData.unit = u; p.tex.addEventListener('dispose', () => { this.had.delete(key); if (!u.gone) { u.gone = true; this.free.push(u.slot); } }); return p.tex; }
    catch (e) { this.had.delete(key); throw e; } finally { u.pending--; }
  }
  private async head(path: string, cut: number): Promise<Part | THREE.CompressedTexture | null> {
    const { b, total } = await this.part(path, 0, cut); if (!total) return await this.parse(b.buffer); // a server that knows no parts sends the whole file
    const n = u32(b, 40), W = u32(b, 20), H = u32(b, 24), levels: Level[] = Array.from({ length: n }, (_, i) => ({ at: Number(u64(b, 80 + i * 24)), len: Number(u64(b, 88 + i * 24)), raw: u64(b, 96 + i * 24) })), low = levels.findIndex((l) => l.at + l.len <= b.length), last = levels[0]; if (low < 1 || W % 4 || H % 4 || last.at + last.len !== total) return null; // the list of cuts is of another day
    const t = await this.parse(pack(b, levels, low, n, (k) => b.subarray(levels[k].at, levels[k].at + levels[k].len))), mips = t.mipmaps as unknown as Mip[], one = mips.find((m) => m.width <= 4 && m.height <= 4), size = one?.data.length ?? 0; if (mips.length !== n - low || (size !== 8 && size !== 16)) return null;
    t.mipmaps = [...Array.from({ length: low }, (_, k) => ({ data: new Uint8Array(0), width: W >> k, height: H >> k, fill: one!.data.slice() })), ...mips] as never; t.image = { width: W, height: H } as never; const p: Part = { path, tex: t, head: b.slice(0, levels[n - 1].at), levels, low, side: Math.max(W, H), total, busy: false }; drop(b); return p;
  }
  private write(g: GPUTexture, k: number, m: Mip, row: number, max: number): number {
    const bw = Math.ceil(m.width / 4), bh = Math.ceil(m.height / 4), line = m.data.length / bh, rows = Math.min(bh - row, Math.max(1, Math.floor(max / line))); this.device.queue.writeTexture({ texture: g, mipLevel: k, origin: [0, row * 4] }, m.data.subarray(row * line, (row + rows) * line) as never, { bytesPerRow: line, rowsPerImage: rows }, [bw * 4, rows * 4]); return rows;
  }
  private blank(g: GPUTexture, k: number, m: Mip) {
    const bw = Math.ceil(m.width / 4), bh = Math.ceil(m.height / 4), one = m.fill!, rows = Math.min(bh, 64), d = new Uint8Array(bw * rows * one.length); d.set(one); for (let n = one.length; n < d.length; n *= 2) d.copyWithin(n, 0, Math.min(n, d.length - n)); for (let y = 0; y < bh; y += rows) { const h = Math.min(rows, bh - y); this.device.queue.writeTexture({ texture: g, mipLevel: k, origin: [0, y * 4] }, d, { bytesPerRow: bw * one.length, rowsPerImage: h }, [bw * 4, h * 4]); }
  }
  private gpu(t: THREE.Texture) { const get = () => (this.r.backend as unknown as { get(t: THREE.Texture): { texture?: GPUTexture } }).get(t).texture; if (!get()) this.r.initTexture(t); return get()!; }
  /** Level of a part that is no larger than `n`. */
  private level(p: Part, n: number) { let k = 0; while (p.side >> k > n && k < p.low) k++; return k; }
  /** What the next step of a unit fetches: the next size, or more if that is hardly worth asking for. Null: it has all it will get. */
  private next(u: Unit): { n: number; bytes: number } | null {
    let n = u.have; if (n === Infinity || (n >= this.cap && !u.whole)) return null; const top = Math.max(...u.parts.map((p) => p.side)); let bytes = 0; if (u.whole) n = top / 2;
    do { n *= 2; bytes = 0; for (const p of u.parts) { const k = this.level(p, n); if (k < p.low) bytes += p.levels[k].at + p.levels[k].len - p.levels[p.low - 1].at; } } while (bytes < STEP && n < Math.min(top, u.whole ? Infinity : this.cap)); return { n, bytes };
  }
  /** How many times finer it would have to be, seen from where he stands: above 1 one can tell. */
  private lack(u: Unit) { const e = this.eye, c = u.cells, h = CUBE / 2; let d = u.boxes.length + c.length ? Infinity : u.far; for (const b of u.boxes) { const f = (k: 'x' | 'y' | 'z') => Math.max(0, b.min[k] - e[k], e[k] - b.max[k]); d = Math.min(d, Math.hypot(f('x'), f('y') * STOREY, f('z'))); } if (c.length) { let q = Infinity; for (let i = 0; i < c.length; i += 3) { const x = Math.max(0, Math.abs(e.x - c[i] - h) - h), y = Math.max(0, Math.abs(e.y - c[i + 1] - h) - h) * STOREY, z = Math.max(0, Math.abs(e.z - c[i + 2] - h) - h); q = Math.min(q, x * x + y * y + z * z); } d = Math.min(d, Math.sqrt(q)); } return SHARP * u.size / (Math.max(d, 0.6) * u.have); }
  private choose(): Unit | null {
    let best: Unit | null = null, most = this.early ? 1 : 0; const room = this.early ? GOAL - fetched() - this.spent : Infinity;
    for (const u of this.units.values()) { if (u.busy || u.pending || u.gone || u.parts.some((p) => p.busy) || (u.failed && (this.early || performance.now() < u.until)) || u.turn < this.turn || !u.parts.length) continue; const s = this.next(u); if (!s) continue; if (u.whole) return u; const l = this.lack(u); if (l > most && s.bytes <= room) { best = u; most = l; } } return best;
  }
  private async step(u: Unit) {
    const { n, bytes } = this.next(u)!; u.busy = true; const mine = u.parts.filter((p) => this.level(p, n) < p.low); for (const p of mine) p.busy = true; this.spent += bytes;
    try {
      await Promise.all(mine.map(async (p) => {
        const k = this.level(p, n), j = p.low; const from = p.levels[j - 1].at, to = p.levels[k].at + p.levels[k].len, q = await this.part(p.path, from, to); if (q.total !== p.total || q.b.length !== to - from) throw new Error('cut off, or another file by now: ' + p.path);
        const t = await this.parse(pack(p.head, p.levels, k, j, (i) => q.b.subarray(p.levels[i].at - from, p.levels[i].at - from + p.levels[i].len))); drop(q.b); const m = t.mipmaps as unknown as Mip[]; if (m.length !== j - k) throw new Error('unreadable: ' + p.path); if (u.gone) return;
        if (this.early) { const g = this.gpu(p.tex); m.forEach((x, i) => this.write(g, k + i, x, 0, Infinity)); } else await Promise.all(m.map((mip, i) => new Promise<void>((done) => { this.queue.push({ p, k: k + i, mip, row: 0, done }); this.queued += mip.data.length; }))); for (const x of m) drop(x.data); p.low = k; if (!k) p.head = p.head.slice(0, 0);
      })); this.stats[this.early ? 'first' : 'later'] += bytes; u.failed = 0;
    } catch (e) { u.until = performance.now() + 30e3 * Math.min(++u.failed, 6); /* the fetch itself has tried for 10 s; the line may come back */ console.warn('finer picture', (e as Error).message); } finally { u.busy = false; for (const p of mine) p.busy = false; this.spent -= bytes; if (this.early) for (const v of this.units.values()) if (v === u || v.parts.some((p) => mine.includes(p))) v.shown = Math.min(v.have, 1e6); }
  }
  /** Another mission is being put together: what only the last one shows is not fetched any more. */
  leave() { this.turn++; for (const u of this.units.values()) u.boxes.length = u.cells.length = 0; }
  /** Before the first picture: what must be whole, then what one can see is missing from the start place, as long as there is room. */
  async first(eye: THREE.Vector3 | undefined) { if (!this.on) return; this.early = true; if (eye) this.eye.copy(eye).setY(eye.y + 1.5); await Promise.all(Array.from({ length: 6 }, async () => { for (let u = this.choose(); u; u = this.choose()) await this.step(u); })); this.early = false; }
  /** nothing new is asked for while a mission is being made ready */ hold = false;
  /** Once per frame: a piece onto the graphics card, more on its way, and the finest sizes shown into the frame's numbers. */
  tick(eye: THREE.Vector3, dt: number, data: Float32Array) {
    if (!this.on) return; if (!this.early) {
      this.eye.copy(eye); const late = dt > this.usual * 1.5 && !this.rested; this.rested = late; this.usual += (dt - this.usual) * 0.1; let room = late ? 0 : this.share; /* after a slow frame the next one gets nothing on top */ while (room > 0 && this.queue.length) { const q = this.queue[0], bh = Math.ceil(q.mip.height / 4); if (q.p.tex.userData.unit.gone) q.row = bh; else { const rows = this.write(this.gpu(q.p.tex), q.k, q.mip, q.row, room); q.row += rows; const b = rows * q.mip.data.length / bh; room -= b; this.stats.wrote += b; } if (q.row >= bh) { this.queue.shift(); this.queued -= q.mip.data.length; q.done(); } }
      if (!this.hold && ++this.beat % 4 === 0 && this.busy < LINES && this.queued < WAITING) { const u = this.choose(); if (u) { this.busy++; void this.step(u).finally(() => { this.busy--; }); } }
    }
    for (const u of this.units.values()) { if (u.gone) continue; const top = u.parts.reduce((m, p) => Math.max(m, p.side), 0), to = Math.min(u.have, top); if (u.shown < to) u.shown = Math.min(to, u.shown * 2 ** (dt / RISE)); data[FR.FINE * 4 + u.slot] = u.have === Infinity && u.shown >= top ? 0 : u.shown; }
  }
  /** Bytes still to come for this mission; the wait for all of them is for tools. */
  get left() { let n = 0; const had = new Set<Part>(); for (const u of this.units.values()) if (u.turn >= this.turn && !u.gone && u.failed < 3) for (const p of u.parts) { if (had.has(p)) continue; had.add(p); const k = this.level(p, this.cap); if (k < p.low) n += p.levels[k].at + p.levels[k].len - p.levels[p.low - 1].at; } return n; }
}
