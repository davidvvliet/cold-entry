// COLD ENTRY audio engine. The contract is in docs/DESIGN.md ("Audio contract"); additions are marked (+).
//
//   voice:  source -> level -> occlusion low-pass -> occlusion gain -+-> panner (HRTF) -> bus ----------> master
//                                                                    +-> send (own distance law) -> bus send -> room
//   room:   one convolver per space, crossfaded at its INPUT, so the old room's tail still rings out
//   master: ducked buses + gun + room -> muffle -> limiter -> soft clip
import manifestJson from './manifest.json';
import { buildImpulse, SPACES } from './impulse';
import type { Space } from './impulse';

export type { Space };
export interface Vec3Like { x: number; y: number; z: number }
/** 'music' is an addition, used by music.ts. */
export type Bus = 'sfx' | 'gun' | 'foley' | 'amb' | 'voice' | 'ui' | 'music';
export interface PlayOpts {
  /** World position. Leave out for sounds in the player's own hands, or for ambience beds. */
  pos?: Vec3Like;
  gain?: number;
  rate?: number;
  loop?: boolean;
  /** Seconds from now. */
  delay?: number;
  bus?: Bus;
  /** Distance in metres at which the sound has its natural level. */
  ref?: number;
  /** Distance in metres at which it has faded to nothing. */
  max?: number;
  /** Default true for positional sounds. */
  occlude?: boolean;
  /** (+) Fade in, seconds. Loops default to 0.4. */
  fadeIn?: number;
  /** (+) Force one variation (0-based). */
  variant?: number;
  /** (+) Room send multiplier, default 1. */
  wet?: number;
  /** (+) Only what is below this many Hz comes through, until `clear`. For sounds without a position. */
  dull?: number;
}
export interface Handle {
  stop(fade?: number): void;
  setPos(p: Vec3Like): void;
  setGain(g: number, t?: number): void;
  setRate(r: number, t?: number): void;
  /** Takes away what `dull` put over it, within t seconds. */
  clear(t?: number): void;
  readonly ended: boolean;
}
export type OcclusionTest = (from: Vec3Like, to: Vec3Like) => number;

interface SoundDef {
  files: string[]; gain: number; bus: Bus; ref: number; max: number;
  loop?: boolean; lazy?: boolean; ls?: number; le?: number;
  pv?: number; gv?: number; duck?: number; wet?: number; poly?: number;
}
interface Clip { buf: AudioBuffer; offset: number }
interface Space3 { conv: ConvolverNode; input: GainNode; idleAt: number; connected: boolean }

const DEFS = manifestJson as unknown as Record<string, SoundDef>;
const MAX_VOICES = 56;
const MAX_HRTF = 26;
const BUS_LEVEL: Record<Bus, number> = { sfx: 1, gun: 1, foley: 1, amb: 1, voice: 1, ui: 1, music: 1 };
/** How much each bus feeds the room. Ambience was recorded in its room, so it gets none. */
const BUS_SEND: Record<Bus, number> = { sfx: 1, gun: 1, foley: .8, amb: 0, voice: 1, ui: 0, music: 0 };

/** The same for sounds out in the world. Kept drier than life: the player has to be able to point at a footstep. Gunfire may fill the room. */
const WORLD_SEND: Record<Bus, number> = { sfx: .5, gun: .85, foley: .5, amb: 0, voice: .5, ui: 0, music: 0 };

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const dist = (a: Vec3Like, b: Vec3Like) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const base = (): string => (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';

const DEAD: Handle = { stop() {}, setPos() {}, setGain() {}, setRate() {}, clear() {}, ended: true };

class Voice implements Handle {
  ended = false;
  src: AudioBufferSourceNode | null = null;
  level!: GainNode;
  private lp: BiquadFilterNode | null = null;
  private og: GainNode | null = null;
  private pan: PannerNode | null = null;
  private send: GainNode | null = null;
  private edge: GainNode | null = null;
  pos: Vec3Like | null;
  readonly loop: boolean;
  private gainMul: number;
  private rateMul: number;
  private readonly baseGain: number;
  private readonly baseRate: number;
  private readonly ref: number;
  private readonly max: number;
  private readonly bus: Bus;
  private readonly occlude: boolean;
  private readonly wet: number;
  private occ = 0;
  occAge = 0;
  private stopping = false;
  private endAt = Infinity;
  private born = 0;

  constructor(private e: Engine, readonly name: string, readonly def: SoundDef, private o: PlayOpts) {
    this.pos = o.pos ? { x: o.pos.x, y: o.pos.y, z: o.pos.z } : null;
    this.loop = o.loop ?? def.loop ?? false;
    this.bus = o.bus ?? def.bus;
    this.ref = o.ref ?? def.ref;
    this.max = Math.max(o.max ?? def.max, this.ref * 1.5);
    this.occlude = o.occlude ?? true;
    this.wet = (o.wet ?? 1) * (def.wet ?? 1);
    this.gainMul = o.gain ?? 1;
    this.rateMul = o.rate ?? 1;
    const gv = def.gv ?? (this.loop ? 0 : 1), pv = def.pv ?? (this.loop ? 0 : .03);
    this.baseGain = def.gain * Math.pow(10, (Math.random() * 2 - 1) * gv / 20);
    this.baseRate = 1 + (Math.random() * 2 - 1) * pv;
  }

  /** Rough loudness at the ear: decides who is stolen. */
  weight(): number {
    if (!this.pos) return this.def.gain * this.gainMul * 2;
    return this.def.gain * this.gainMul * this.distGain(dist(this.pos, this.e.ear)) * (1 - this.occ * .7);
  }

  private distGain(d: number): number { return d <= this.ref ? 1 : this.ref / d; }
  private edgeGain(d: number): number { const k = clamp((this.max - d) / (this.max * .3), 0, 1); return k * k * (3 - 2 * k); }

  start(clip: Clip): void {
    if (this.stopping) { this.finish(); return; }
    const e = this.e, c = e.ctx!, now = c.currentTime;
    const when = Math.max(now, this.born + (this.o.delay ?? 0));
    const s = this.src = c.createBufferSource();
    s.buffer = clip.buf;
    s.playbackRate.value = this.baseRate * this.rateMul;
    this.level = c.createGain();
    const g = this.baseGain * this.gainMul, fadeIn = this.o.fadeIn ?? (this.loop ? .4 : 0);
    if (fadeIn > 0) { this.level.gain.setValueAtTime(0, when); this.level.gain.linearRampToValueAtTime(g, when + fadeIn); }
    else this.level.gain.value = g;
    s.connect(this.level);
    const out = e.busIn[this.bus]!, room = e.busSend[this.bus]!;
    if (this.pos) {
      const d = dist(this.pos, e.ear);
      this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = .4;
      this.og = c.createGain(); this.edge = c.createGain(); this.send = c.createGain();
      const p = this.pan = c.createPanner();
      p.panningModel = e.hrtfCount() < MAX_HRTF ? 'HRTF' : 'equalpower';
      p.distanceModel = 'inverse'; p.refDistance = this.ref; p.rolloffFactor = 1; p.maxDistance = 10000;
      this.placePanner();
      this.occ = this.occlude ? e.occlusion(this.pos) : 0;
      this.level.connect(this.lp); this.lp.connect(this.og);
      this.og.connect(this.edge); this.edge.connect(p); p.connect(out);
      this.lp.connect(this.send); this.send.connect(room);
      this.apply(d, 0);
    } else {
      if (this.o.dull) { this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = .4; this.lp.frequency.value = this.o.dull; s.disconnect(); s.connect(this.lp); this.lp.connect(this.level); }
      this.level.connect(out);
      if (this.wet > 0 && BUS_SEND[this.bus] > 0) {
        this.send = c.createGain(); this.send.gain.value = this.wet * e.sendFor(0);
        this.level.connect(this.send); this.send.connect(room);
      }
    }
    if (this.loop) {
      s.loop = true;
      if (this.def.le) { s.loopStart = this.def.ls ?? 0; s.loopEnd = Math.min(this.def.le, clip.buf.duration); }
      // Beds start somewhere in the middle, so two visits never open on the same bar.
      const a = this.def.ls ?? 0, b = this.def.le ?? clip.buf.duration;
      s.start(when, this.def.loop ? a + Math.random() * (b - a) : clip.offset);
    } else {
      s.start(when, clip.offset);
      this.endAt = when + (clip.buf.duration - clip.offset) / Math.max(.05, s.playbackRate.value) + .15;
    }
    s.onended = () => this.finish();
    if (this.def.duck) {
      const near = this.pos ? this.distGain(dist(this.pos, e.ear)) * (1 - this.occ * .8) : 1;
      e.duck(this.def.duck * Math.min(1, near * this.gainMul), when);
    }
  }

  begin(): void {
    const e = this.e; this.born = e.ctx!.currentTime;
    const v = e.pick(this.name, this.def, this.o.variant);
    const clip = e.clipNow(this.def.files[v]);
    if (clip) { this.start(clip); return; }
    e.clip(this.def.files[v]).then(cl => {
      if (this.ended) return;
      // A one-shot that arrives late is worse than none.
      if (!this.loop && e.ctx!.currentTime - this.born > .25 + (this.o.delay ?? 0)) this.finish(); else this.start(cl);
    }, () => this.finish());
  }

  private placePanner(): void {
    const p = this.pan!, q = this.pos!;
    if (p.positionX) { p.positionX.value = q.x; p.positionY.value = q.y; p.positionZ.value = q.z; }
    else (p as unknown as { setPosition(x: number, y: number, z: number): void }).setPosition(q.x, q.y, q.z);
  }

  /** Occlusion + air absorption + edge fade + room send, smoothed over tau seconds. */
  private apply(d: number, tau: number): void {
    const o = this.occ, now = this.e.ctx!.currentTime;
    const air = 20000 * Math.exp(-Math.max(0, d - 6) / 75);
    // Exponential in o: 20 kHz clear, ~2.4 kHz behind a thin wall, ~320 Hz fully blocked.
    const cut = clamp(Math.min(air, 20000 * Math.exp(-4.13 * o)), 180, this.e.ctx!.sampleRate * .45);
    const edge = this.edgeGain(d);
    const set = (p: AudioParam, v: number) => { if (tau > 0) p.setTargetAtTime(v, now, tau); else p.value = v; };
    set(this.lp!.frequency, cut);
    set(this.og!.gain, Math.pow(10, -15 * o / 20));
    set(this.edge!.gain, edge);
    // Reverberant level falls far more slowly with distance than the direct sound: that is what makes "far" sound far.
    set(this.send!.gain, this.wet * WORLD_SEND[this.bus] * edge * Math.pow(this.distGain(d), .62) * Math.pow(10, -7 * o / 20) * this.e.sendFor(d));
  }

  tick(dt: number, checkOcc: boolean): void {
    if (this.ended) return;
    if (this.src && this.e.ctx!.currentTime > this.endAt) { this.finish(); return; }
    if (!this.pos || !this.pan) return;
    const d = dist(this.pos, this.e.ear);
    if (this.occlude && checkOcc) { this.occ = this.e.occlusion(this.pos); this.occAge = 0; } else this.occAge += dt;
    this.apply(d, .07);
  }

  get playing(): boolean { return this.src !== null; }
  get hrtf(): boolean { return this.pan?.panningModel === 'HRTF'; }
  get occlusionNow(): number { return this.occ; }

  stop(fade = .04): void {
    if (this.ended || this.stopping) return;
    this.stopping = true;
    if (!this.src) { this.finish(); return; }
    const c = this.e.ctx!, now = c.currentTime, g = this.level.gain, f = Math.max(.004, fade);
    const cur = g.value; g.cancelScheduledValues(now); g.setValueAtTime(cur, now); g.linearRampToValueAtTime(0, now + f);
    try { this.src.stop(now + f + .01); } catch { /* not started yet */ }
    this.endAt = Math.min(this.endAt, now + f + .1);
  }
  setPos(p: Vec3Like): void {
    if (this.ended || !this.pos) return;
    this.pos.x = p.x; this.pos.y = p.y; this.pos.z = p.z;
    if (this.pan) this.placePanner();
  }
  setGain(g: number, t = .05): void {
    this.gainMul = g; if (this.ended || this.stopping || !this.src) return;
    const now = this.e.ctx!.currentTime, p = this.level.gain, cur = p.value;
    p.cancelScheduledValues(now); p.setValueAtTime(cur, now); p.linearRampToValueAtTime(this.baseGain * g, now + Math.max(.005, t));
  }
  clear(t = .05): void {
    this.o.dull = undefined; if (this.ended || this.pos || !this.lp) return;
    const now = this.e.ctx!.currentTime, p = this.lp.frequency, cur = p.value;
    p.cancelScheduledValues(now); p.setValueAtTime(cur, now); p.exponentialRampToValueAtTime(this.e.ctx!.sampleRate * .45, now + Math.max(.005, t));
  }
  setRate(r: number, t = .05): void {
    this.rateMul = r; if (this.ended || !this.src) return;
    const now = this.e.ctx!.currentTime, p = this.src.playbackRate, cur = p.value;
    p.cancelScheduledValues(now); p.setValueAtTime(cur, now); p.linearRampToValueAtTime(this.baseRate * r, now + Math.max(.005, t));
    if (!this.loop) this.endAt += 60; // onended decides; this is only the safety net
  }
  finish(): void {
    if (this.ended) return;
    this.ended = true;
    if (this.src) { this.src.onended = null; try { this.src.stop(); } catch { /* already stopped */ } this.src.buffer = null; }
    for (const x of [this.src, this.level, this.lp, this.og, this.edge, this.pan, this.send]) x?.disconnect();
    this.src = this.lp = this.og = this.edge = this.pan = this.send = null;
    this.e.drop(this);
  }
}

class Engine {
  ctx: BaseAudioContext | null = null;
  readonly ear: Vec3Like = { x: 0, y: 0, z: 0 };
  busIn: Partial<Record<Bus, GainNode>> = {};
  busSend: Partial<Record<Bus, GainNode>> = {};
  private voices: Voice[] = [];
  private bytes = new Map<string, Promise<ArrayBuffer>>();
  private clips = new Map<string, Clip>();
  private decoding = new Map<string, Promise<Clip>>();
  private last = new Map<string, number>();
  private bag = new Map<string, number[]>();
  private roomIn!: GainNode;
  private roomOut!: GainNode;
  private rooms = new Map<Space, Space3>();
  private space: Space = 'office';
  private ducker!: GainNode;
  private muffle!: BiquadFilterNode;
  private muffleG!: GainNode;
  private master!: GainNode;
  private volume = 1;
  private muffled = 0;
  private world: BiquadFilterNode | null = null;
  private hollow: BiquadFilterNode | null = null;
  private worldUntil = 0;
  private worldOut = 0;
  private occFn: OcclusionTest | null = null;
  private occCursor = 0;
  private fwd: Vec3Like = { x: 0, y: 0, z: -1 };
  private up: Vec3Like = { x: 0, y: 1, z: 0 };
  private unlockers: (() => void) | null = null;
  private paused = false;

  // ---------------------------------------------------------------- lifecycle
  async init(): Promise<void> {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const c = new AC({ latencyHint: 'interactive' });
      this.build(c);
      // iOS: play through the ring/silent switch like a game, not like a web page.
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession) try { nav.audioSession.type = 'playback'; } catch { /* read-only in some versions */ }
      const kick = () => { if (!document.hidden && !this.paused && c.state !== 'running' && c.state !== 'closed') void c.resume().catch(() => {}); };
      const vis = () => { if (document.hidden) void c.suspend().catch(() => {}); else kick(); };
      // Any later gesture also revives the context: iOS "interrupts" it on calls, Chrome after long hides.
      for (const ev of ['pointerdown', 'touchend', 'keydown', 'mousedown']) window.addEventListener(ev, kick, { passive: true, capture: true });
      document.addEventListener('visibilitychange', vis);
      window.addEventListener('focus', kick); window.addEventListener('pageshow', kick);
      c.addEventListener('statechange', kick);
      this.unlockers = kick;
      const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 128, c.sampleRate); s.connect(c.destination); s.start();
    }
    const c = this.ctx as AudioContext;
    if (c.state !== 'running') await Promise.race([c.resume().catch(() => {}), new Promise(r => setTimeout(r, 800))]);
  }

  /** (+) Build the graph on any context. Tests hand in an OfflineAudioContext. */
  build(c: BaseAudioContext): void {
    this.ctx = c; this.rooms.clear(); this.voices = []; this.world = this.hollow = null;
    const gain = (v: number, to?: AudioNode) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const clip = c.createWaveShaper(); const curve = new Float32Array(4097);
    for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 1.6, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .8 ? a : .8 + .19 * Math.tanh((a - .8) / .19)); }
    clip.curve = curve; clip.connect(c.destination);
    const pre = gain(1 / 1.6, clip);
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .09; lim.connect(pre);
    // Browsers add make-up gain on their own; undo it so quiet stays quiet. One compressor only: each costs 6 ms of delay.
    this.master = gain(this.volume, gain(Math.pow(10, -(3.8 * .6) / 20), lim));
    this.muffleG = gain(1, this.master);
    this.muffle = c.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = c.sampleRate * .45; this.muffle.Q.value = .2; this.muffle.connect(this.muffleG);
    this.ducker = gain(1, this.muffle);
    this.roomOut = gain(1, this.muffle);
    this.roomIn = c.createGain(); this.roomIn.channelCount = 1; this.roomIn.channelCountMode = 'explicit';
    for (const b of ['sfx', 'gun', 'foley', 'amb', 'voice', 'ui', 'music'] as const) {
      this.busIn[b] = gain(BUS_LEVEL[b], b === 'gun' || b === 'ui' ? this.muffle : this.ducker);
      this.busSend[b] = gain(BUS_SEND[b] * BUS_LEVEL[b], this.roomIn);
    }
    this.placeListener();
    this.setSpace(this.space, 0);
    this.setMuffle(this.muffled);
  }

  // ---------------------------------------------------------------- loading
  private fetchBytes(f: string): Promise<ArrayBuffer> {
    let p = this.bytes.get(f);
    if (!p) {
      p = fetch(`${base()}snd/${f}`).then(r => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.arrayBuffer(); });
      p.catch(() => this.bytes.delete(f)); this.bytes.set(f, p);
    }
    return p;
  }
  clipNow(f: string): Clip | undefined { return this.clips.get(f); }
  clip(f: string): Promise<Clip> {
    const have = this.clips.get(f); if (have) return Promise.resolve(have);
    let p = this.decoding.get(f);
    if (!p) {
      p = this.fetchBytes(f).then(async b => {
        const c = this.ctx ?? new OfflineAudioContext(1, 1, 44100);
        // decodeAudioData takes the bytes away, so give it a copy only while they may be needed again.
        const buf = await c.decodeAudioData(b.slice(0));
        const cl: Clip = { buf, offset: leadIn(buf) };
        this.clips.set(f, cl); this.bytes.delete(f); return cl;
      });
      p.finally(() => this.decoding.delete(f)).catch(() => {}); this.decoding.set(f, p);
    }
    return p;
  }
  /** Fetches everything and decodes all one-shots. Long beds (`lazy`) are fetched now and decoded on first use. */
  async load(onProgress?: (f: number) => void): Promise<void> {
    const eager: string[] = [], lazy: string[] = [];
    for (const d of Object.values(DEFS)) (d.lazy ? lazy : eager).push(...d.files);
    const all = [...new Set([...eager, ...lazy])], isLazy = new Set(lazy);
    let done = 0, i = 0, failed = 0;
    const worker = async () => {
      while (i < all.length) {
        const f = all[i++];
        try { if (isLazy.has(f)) { if (!this.clips.has(f)) await this.fetchBytes(f); } else await this.clip(f); }
        catch (err) { if (!failed++) console.warn('audio: could not load', f, err); }
        onProgress?.(++done / all.length);
      }
    };
    await Promise.all(Array.from({ length: 8 }, worker));
  }
  /** (+) Decode lazy beds ahead of a mission, so they start at once. */
  async preload(names: string[]): Promise<void> {
    await Promise.all(names.flatMap(n => DEFS[n]?.files ?? []).map(f => this.clip(f).then(() => {}, () => {})));
  }
  /** (+) A sound worked out by code instead of a recording: `fill` writes it once, at the first call. Then play it by its name. */
  make(name: string, def: Omit<SoundDef, 'files'>, seconds: number, fill: (x: Float32Array, rate: number) => void): void {
    const c = this.ctx, f = 'made:' + name; if (!c || this.clips.has(f)) return; const r = 24000, buf = c.createBuffer(1, Math.ceil(seconds * r), r); fill(buf.getChannelData(0), r); this.clips.set(f, { buf, offset: 0 }); DEFS[name] = { ...def, files: [f] };
  }
  /** (+) Forget decoded beds that are not playing. Call between missions. */
  unload(): void {
    const busy = new Set(this.voices.map(v => v.name));
    for (const [n, d] of Object.entries(DEFS)) if (d.lazy && !busy.has(n)) for (const f of d.files) this.clips.delete(f);
  }

  // ---------------------------------------------------------------- playing
  play(name: string, o: PlayOpts = {}): Handle {
    const def = DEFS[name];
    if (!def || !def.files.length) { warnOnce(name); return DEAD; }
    const c = this.ctx; if (!c) return DEAD;
    // While suspended nothing can be heard; queueing one-shots would fire them all at once on resume.
    const loop = o.loop ?? def.loop;
    if (!loop && c.state !== 'running' && !(c instanceof OfflineAudioContext)) return DEAD;
    if (!loop && o.pos && dist(o.pos, this.ear) > (o.max ?? def.max)) return DEAD;
    const v = new Voice(this, name, def, o);
    if (!this.makeRoom(v)) { v.ended = true; return v; }
    this.voices.push(v); v.begin();
    return v;
  }

  private makeRoom(v: Voice): boolean {
    const poly = v.def.poly ?? 8, same = this.voices.filter(x => x.name === v.name && !x.loop);
    if (!v.loop && same.length >= poly) same[0].stop(.02);
    if (this.voices.length < MAX_VOICES) return true;
    let q: Voice | null = null, w = Infinity;
    for (const x of this.voices) if (!x.loop) { const y = x.weight(); if (y < w) { w = y; q = x; } }
    if (!q || (!v.loop && w > v.weight())) return v.loop;
    q.finish(); return true;
  }
  drop(v: Voice): void { const i = this.voices.indexOf(v); if (i >= 0) this.voices.splice(i, 1); }
  hrtfCount(): number { let k = 0; for (const v of this.voices) if (v.hrtf) k++; return k; }

  /** Shuffled bag: every variation is heard once before any repeats, and never twice running. */
  pick(name: string, def: SoundDef, forced?: number): number {
    const k = def.files.length; if (k === 1) return 0;
    if (forced !== undefined) return ((forced % k) + k) % k;
    let bag = this.bag.get(name);
    if (!bag || !bag.length) {
      bag = Array.from({ length: k }, (_, i) => i);
      for (let i = k - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      if (bag[bag.length - 1] === this.last.get(name)) bag.unshift(bag.pop()!);
      this.bag.set(name, bag);
    }
    const v = bag.pop()!; this.last.set(name, v); return v;
  }

  /** Pull everything but the gun and the room down for a moment, so the shot owns the mix. depth 0..1 */
  duck(depth: number, when: number): void {
    if (depth < .03) return;
    const g = this.ducker.gain, lo = 1 - clamp(depth, 0, .92);
    g.cancelScheduledValues(when); g.setTargetAtTime(lo, when, .003);
    g.setTargetAtTime(1, when + .05 + depth * .1, .09 + depth * .28);
  }

  // ---------------------------------------------------------------- listener, rooms
  setListener(pos: Vec3Like, forward: Vec3Like, up: Vec3Like): void {
    this.ear.x = pos.x; this.ear.y = pos.y; this.ear.z = pos.z;
    this.fwd = { x: forward.x, y: forward.y, z: forward.z }; this.up = { x: up.x, y: up.y, z: up.z };
    if (this.ctx) this.placeListener();
  }
  private placeListener(): void {
    const l = this.ctx!.listener, p = this.ear, f = this.fwd, u = this.up;
    if (l.positionX) {
      l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z;
      l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z;
      l.upX.value = u.x; l.upY.value = u.y; l.upZ.value = u.z;
    } else {
      const old = l as unknown as { setPosition(...a: number[]): void; setOrientation(...a: number[]): void };
      old.setPosition(p.x, p.y, p.z); old.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z);
    }
  }
  sendFor(d: number): number { return SPACES[this.space].near + (1 - SPACES[this.space].near) * clamp(d / 12, 0, 1); }

  setSpace(space: Space, t = .6): void {
    if (!SPACES[space]) return;
    this.space = space; const c = this.ctx; if (!c) return;
    const now = c.currentTime;
    let r = this.rooms.get(space);
    if (!r) {
      const conv = c.createConvolver(); conv.normalize = false; conv.buffer = buildImpulse(c, space);
      const input = c.createGain(); input.gain.value = 0; input.channelCount = 1; input.channelCountMode = 'explicit';
      input.connect(conv); conv.connect(this.roomOut);
      r = { conv, input, idleAt: Infinity, connected: false }; this.rooms.set(space, r);
    }
    for (const [k, x] of this.rooms) {
      const on = k === space, g = x.input.gain, cur = g.value, to = on ? SPACES[k].wet : 0;
      if (on && !x.connected) { this.roomIn.connect(x.input); x.connected = true; }
      if (!x.connected) continue;
      g.cancelScheduledValues(now);
      if (t <= 0) g.setValueAtTime(to, now); else { g.setValueAtTime(cur, now); g.linearRampToValueAtTime(to, now + t); }
      x.idleAt = on ? Infinity : now + t + .1;
    }
  }
  setOcclusionTest(fn: OcclusionTest): void { this.occFn = fn; }
  occlusion(p: Vec3Like): number { return this.occFn ? clamp(this.occFn(p, this.ear), 0, 1) : 0; }

  setMuffle(x: number): void {
    this.muffled = clamp(x, 0, 1); if (!this.ctx) return;
    const now = this.ctx.currentTime, top = this.ctx.sampleRate * .45;
    this.muffle.frequency.setTargetAtTime(top * Math.pow(260 / top, Math.pow(this.muffled, .7)), now, .05);
    this.muffleG.gain.setTargetAtTime(1 - .35 * this.muffled, now, .05);
  }
  /**
   * (+) Dulls the world but not the player's own breath and heart (bus 'ui'): 0 clear .. 1 as through a wall. Thin air, a shut door.
   * The score also gets a hollow round 1,400 Hz then: at rest it lies exactly as loud as his breath there, and would cover it.
   * Whoever wants it says so again and again; a second without a word and it clears by itself, so no mission can leave it to the next.
   * The filter is put in at the first call that asks, and taken out when it is clear: whoever never asks has the graph without it.
   */
  setWorld(x: number): void {
    const c = this.ctx, k = clamp(x, 0, 1); if (!c || (!this.world && !k)) return;
    const now = c.currentTime, top = c.sampleRate * .45, to = [this.ducker, this.roomOut, this.busIn.gun!];
    if (!this.world) {
      const f = this.world = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .2; f.frequency.value = top; f.connect(this.muffle);
      for (const n of to) { n.disconnect(this.muffle); n.connect(f); }
      const h = this.hollow = c.createBiquadFilter(), m = this.busIn.music!; h.type = 'peaking'; h.frequency.value = 1400; h.Q.value = .6; h.gain.value = 0;
      h.connect(this.ducker); m.disconnect(this.ducker); m.connect(h);
    }
    if (k) { this.worldUntil = now + 1; this.worldOut = 0; }
    this.world.frequency.setTargetAtTime(top * Math.pow(380 / top, Math.pow(k, .7)), now, .12);
    this.hollow!.gain.setTargetAtTime(-36 * k, now, .12);
  }
  private worldTick(now: number): void {
    const f = this.world!; if (now < this.worldUntil) return;
    // Counted from here and not from the last word: the clock may have run on while nobody called (a page in the background).
    if (!this.worldOut) { this.worldOut = now + 1.5; f.frequency.setTargetAtTime(this.ctx!.sampleRate * .45, now, .12); this.hollow!.gain.setTargetAtTime(0, now, .12); }
    if (now < this.worldOut) return;
    for (const n of [this.ducker, this.roomOut, this.busIn.gun!]) { n.disconnect(f); n.connect(this.muffle); }
    const h = this.hollow!, m = this.busIn.music!; m.disconnect(h); m.connect(this.ducker); h.disconnect();
    f.disconnect(); this.world = this.hollow = null;
  }
  /** (+) Player's volume setting, 0..1. */
  setVolume(v: number): void { this.volume = clamp(v, 0, 1); if (this.ctx) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, .03); }
  /** (+) Per-bus level, 0..1+ (for mission mixes or an options page). */
  setBus(b: Bus, v: number, t = .1): void {
    if (!this.ctx) { BUS_LEVEL[b] = v; return; }
    const now = this.ctx.currentTime; this.busIn[b]!.gain.setTargetAtTime(v, now, t / 3 + .001);
    this.busSend[b]!.gain.setTargetAtTime(v * BUS_SEND[b], now, t / 3 + .001);
  }
  /** (+) Freeze and unfreeze all sound with the game's pause. */
  pause(on: boolean): void {
    this.paused = on; const c = this.ctx as AudioContext | null; if (!c || !c.suspend) return;
    if (on) void c.suspend().catch(() => {}); else this.unlockers?.();
  }
  /** (+) Stop every voice, e.g. on mission restart. */
  stopAll(fade = .15): void { for (const v of [...this.voices]) v.stop(fade); }

  update(dt: number): void {
    const c = this.ctx; if (!c) return;
    if (this.world) this.worldTick(c.currentTime);
    const vs = [...this.voices];
    // Rays are the caller's money: test a few voices a frame, each about ten times a second.
    const n = vs.length, budget = Math.max(1, Math.ceil(n * Math.min(1, dt * 12)));
    for (let i = 0; i < n; i++) vs[i].tick(dt, ((i - this.occCursor + n * 2) % n) < budget);
    this.occCursor = n ? (this.occCursor + budget) % n : 0;
    for (const [k, r] of this.rooms) if (r.connected && k !== this.space && c.currentTime > r.idleAt) {
      this.roomIn.disconnect(r.input); r.connected = false; // its tail still rings out inside the convolver
    }
  }

  // ---------------------------------------------------------------- introspection for tests and tools
  /** (+) */
  get debug() {
    return {
      voices: this.voices.length, playing: this.voices.filter(v => v.playing).length, hrtf: this.hrtfCount(), space: this.space,
      rooms: [...this.rooms].filter(([, r]) => r.connected).map(([k]) => k), clips: this.clips.size, state: this.ctx?.state,
      occlusion: this.voices.map(v => [v.name, +v.occlusionNow.toFixed(2)] as const), duck: this.ducker?.gain.value,
    };
  }
  /** (+) All sound names, and what the manifest says about them. */
  get names(): string[] { return Object.keys(DEFS); }
  info(name: string): SoundDef | undefined { return DEFS[name]; }
  has(name: string): boolean { return !!DEFS[name]; }
  /** (+) A node after the ducker for other generators (music.ts). */
  get musicBus(): GainNode | null { return this.busIn.music ?? null; }
  /** (+) A node to measure the final mix. */
  get tap(): AudioNode { return this.master; }
}

/** Seconds of silence (and decoder padding) before the sound really starts, so a shot is heard on the frame it is fired. */
function leadIn(b: AudioBuffer): number {
  const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(b.sampleRate * .12));
  let pk = 0; for (let i = 0; i < d.length; i += 3) { const a = Math.abs(d[i]); if (a > pk) pk = a; }
  const th = pk * .004; let i = 0; while (i < n && Math.abs(d[i]) < th) i++;
  return i >= n ? 0 : Math.max(0, i - 24) / b.sampleRate;
}
const warned = new Set<string>();
function warnOnce(n: string): void { if (!warned.has(n)) { warned.add(n); console.warn(`audio: no sound named "${n}"`); } }

export const audio = new Engine();
