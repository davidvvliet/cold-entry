import * as THREE from 'three';
import { doorLine } from './teach';
import { CLASSIC, TorchBeam } from './torchbeam';
import { reads } from './core/keys';
import { Level, Door, Grate, type Lamp, type SkyDef } from './world/level';
import { LevelBuilder } from './world/builder';
import { Player } from './actors/player';
import { Stand } from './actors/stand';
import { Npc, type NpcDef } from './actors/npc';
import type { Pose } from './actors/characterModel';
import { Pistol, type PistolOptions, type PistolContext, type PistolInput } from './weapon/pistol';
import { Arms, LooseGun, type ArmsSave } from './weapon/arms';
import { WORK, type GunName, type LongGun, type Work } from './weapon/longgun';
import { known } from './weapon/longHolds';
import { ViewModel, KNIFE, type Held, type WeaponName } from './weapon/viewmodel';
import { audio, type Handle, type PlayOpts } from './audio/audio';
import { music } from './audio/music';
import { Fx } from './fx';
import { PlayerBody } from './actors/playerBody';
import { Notebook, REMARK } from './ui/notebook';
import type { Input, Action } from './core/input';
import { LastLook, type LastRun } from './last';
import { settings } from './core/input';
import { G, holdStill, setProbe, type Probe } from './core/psmaterial';
import { MeshBuilder } from './core/mesh';
import { toDynamic } from './core/toMesh';
import { defaultGrade, type Pipeline, type Grade } from './core/pipeline';
import { rng } from './core/rng';
import type { Surface, V3 } from './core/mesh';
import { knew, place, short } from './cause';

export const DT = 1 / 120;
export interface Skill { expert: boolean; /** for learning the missions: only the man who saw you reaches for his radio, and the first alarms are a search */ easy?: boolean; sight: number; react: number; trigger: number; radio: number; aim: number; jams: number; hits: number; coins: number }
export const NORMAL: Skill = { expert: false, easy: true, sight: 0.72, react: 0.45, trigger: 1.8, radio: 5, aim: 0.5, jams: 0.3, hits: 4, coins: 6 };
export const HARD: Skill = { expert: false, sight: 1, react: 1, trigger: 1, radio: 1.9, aim: 1, jams: 1, hits: 2, coins: 4 };
export const EXPERT: Skill = { expert: true, sight: 1.18, react: 1.45, trigger: 0.75, radio: 1.35, aim: 1.25, jams: 1.6, hits: 1, coins: 3 };

export interface MissionInfo {
  id: string; order: number; title: string; place: string; date: string; /** one line on the mission list */ line: string; /** briefing paragraphs, plain and specific */ brief: string[]; /** Intel pinned to the notebook */ notes?: string[];
  fog: { color: string; near: number; far: number; max?: number; /** realistic picture only: how much the air catches light, 0 none to 1 smoke; rain and snow have some by default */ air?: number }; grade?: Partial<Grade>; sky?: SkyDef; weather?: 'snow' | 'rain'; weatherAmount?: number;
  pistol: PistolOptions; cold?: number; dirt?: number; start: string; expertNote?: string; /** Hard and Expert: a rule the player has to know beforehand; on the brief page and in the notebook */ strictNote?: string; /** whom the order wants dead: their ids, or 'all' where every armed man is the task. Everybody else who dies costs the title (ui/debrief.ts) */ marked?: string[] | 'all'; /** Normal and Hard: one line on the last page after more dead than the order asked for, and only where a robot has won without them (after "Seven dead men.") */ cleaner?: string; /** as many dead beside the order the cleanest robot leaves itself: up to there nothing is said */ spare?: number; /** Normal only: one good way through, on the brief page */ tip?: string; par?: number; /** the key of the weapon in his hand puts it away: `Game.stow`, `Game.stowed` */ canStow?: boolean;
}
export interface Mission { info: MissionInfo; build(b: LevelBuilder): void; start(g: Game): void; bot?: (g: Game, bot: unknown) => Generator<unknown, void, unknown> }
export interface Objective { id: string; text: string; done: boolean; failed?: boolean; hidden?: boolean; optional?: boolean }
/** "take the ledger": "taking the ledger". What does not begin with something he does stays as it is. */
const DOES = new Set('answer blow break call cast change close cord crank dial draw drop feel fetch fill fold force free get hang hold kill lay let lift light load look loosen lower move open pick play pull pump push put raise rattle read record ring rock search send serve set shake shut slacken spin start stop swap switch take tie turn unbolt unhook unlock unscrew untie wait wind work wreck'.split(' '));
const ing = (w: string) => { const m = /^([a-z]+)(.*)$/.exec(w); if (!m || !DOES.has(m[1])) return w; const v = m[1]; return (/^(put|let|set|get|cut|shut|stop|drop|swap|spin)$/.test(v) ? v + v.slice(-1) : v === 'tie' || v === 'untie' ? v.slice(0, -2) + 'y' : /[^e]e$/.test(v) ? v.slice(0, -1) : v) + 'ing' + m[2]; };
/** What closes a crawlway is not always a grille: named by what it is made of. */
const COVERS: Record<string, string> = { castle_wood: 'open the hatch', tread_plate: 'lift the plate', grating_floor: 'lift the grating', m7_floorgrid: 'lift the grating', book_old: 'move the books', wainscot: 'open the panel', rust_metal: 'open the iron door' };
export interface Interact { id: string; pos: THREE.Vector3; r: number; hold: number; use: () => void; when?: () => boolean; once: boolean; done: boolean; sound?: string; holdSound?: string; noise?: number; obj?: THREE.Object3D; los: boolean; tick?: (f: number) => void; /** where his free hand has hold of it while he works it, written into the vector; true while the fingers are closed, false while they go back for the next pull. The weapon goes down for as long */ grip?: (at: THREE.Vector3) => boolean; /** it is the ball of a lever, not the rim of a wheel */ ball?: boolean; /** it is a button: the tip of his forefinger goes there */ push?: boolean; /** Normal shows beside the use key what it does here */ word?: string | (() => string); /** a lamp or its switch: only where he looks right at it, or where nothing else is within reach */ lamp?: boolean; /** it is on a dead man: not offered while he aims at somebody, like the body itself */ onBody?: boolean; /** while he works it he does not lose it, wherever he looks and whatever else comes near: a load that moves */ keep?: () => boolean; /** holding the key would do nothing now: the word says why, without "(hold)". Whoever keeps the key down all the same gets what he waits for as soon as it is possible */ idle?: () => boolean }
interface Zone { min: V3; max: V3; fn: () => void; leave?: () => void; in: boolean; once: boolean; done: boolean; when?: () => boolean }
interface Timer { t: number; fn: () => void; every: number; id: number; dead: boolean }
export type GameEvent = 'shot' | 'kill' | 'body' | 'alarm' | 'lamp' | 'notice' | 'spotted' | 'panic' | 'fled' | 'door' | 'land' | 'objective' | 'takedown' | 'armed';
/** What 'shot' carries. `own`: the pistol he brought, not a gun he took from somebody. */
export interface Shot { loud: number; pos: THREE.Vector3; own: boolean }

export class Game {
  level: Level; player: Player; npcs: Npc[] = []; /** his own */ pistol: Pistol; /** what he takes from the guards */ arms = new Arms(this); view: ViewModel; fx!: Fx; notebook: Notebook; cam = new THREE.PerspectiveCamera(72, 16 / 9, 0.045, 220);
  time = 0; /** deterministic mission state; saved at the checkpoint, so keep it plain JSON */ vars: Record<string, unknown> = {}; objectives: Objective[] = []; alarmed = false; over: null | { won: boolean; reason: string } = null; overT = 0;
  playerLight = 0.5; odd: { pos: THREE.Vector3; r: number; seen: Set<string>; ignore?: unknown }[] = []; stats = { shots: 0, hits: 0, kills: 0, heads: 0, chokes: 0, alarms: 0, noticed: 0, spotted: 0, bodies: 0, jams: 0, time: 0, /** who has seen him for what he is: also a man whom a shout had brought, which `spotted` does not count */ seen: [] as string[], /** whose bodies they have found, each once: `bodies` is their number */ found: [] as string[], /** found bodies of men whom the order did not name */ astray: 0, /** shots at him, and those that hit */ fired: 0, struck: 0 };
  interacts: Interact[] = []; private zones: Zone[] = []; private timers: Timer[] = []; private subs = new Map<GameEvent, ((x?: unknown) => void)[]>(); private loops: { h: Handle; name: string; p?: THREE.Vector3; r: number; o: PlayOpts; on: boolean }[] = [];
  private acc = 0; private holdT = 0; private holding: Interact | null = null; private flash = 0; private shake = 0; coins: number; drag: Npc | null = null; private busy = 0; canReach: Interact | Door | Grate | Npc | LooseGun | null = null; /** shootable things */ targets: { pos: THREE.Vector3; r: number; hit: (p: THREE.Vector3) => void; on: boolean }[] = [];
  private probe: Probe = { amb: new THREE.Color(), key: new THREE.Color(), dir: new THREE.Vector3(0, 1, 0), flash: 0 }; private occCache = new Map<string, { t: number; v: number }>(); private breath: Handle | null = null; private tension = 0; checkpoint: Snapshot | null = null; paused = false; noGun = false; timeScale = 1; lightning = 0; private vis: { p: Player } | null = null; onOver: (o: { won: boolean; reason: string }) => void = () => {}; silent = false; private slowUse = 0;

  constructor(public pipe: Pipeline, public input: Input, public mission: Mission, public skill: Skill) {
    reads(skill.easy ? 'normal' : skill.expert ? 'expert' : 'hard'); const b = new LevelBuilder(); mission.build(b); b.finish(); this.level = new Level(mission.info.id, b, (q) => mission.build(q)); this.player = new Player(this.level); this.level.scene.userData.eye = this.player.pos; this.level.scene.userData.player = this.player; this.level.scene.userData.arms = this.arms; /* for his picture in a looking-glass */ /* the realistic picture fetches what is near him first */ this.pistol = new Pistol({ ...mission.info.pistol, jams: mission.info.pistol.jams * skill.jams }); this.view = new ViewModel(); this.notebook = new Notebook(this); /* the realistic picture takes over the texture it finds while loading: the page has its own from the start */ this.view.setNotebook(this.notebook.texture); this.view.setNotebook(null); this.coins = skill.coins;
  }
  async load(progress: (f: number, w: string) => void) { await this.level.load(progress); this.fx = new Fx(this.level); progress(0.95, 'people'); }

  /** Put everything in place. With a snapshot, resumes from the checkpoint. */
  begin(snap?: Snapshot | null) {
    const i = this.mission.info; rng['s'] = this.skill.expert ? (Date.now() & 0xffff) + 7 : 1984 + i.order; this.cam.fov = settings.fov; G.uFogColor.value.set(i.fog.color); G.uFog.value.set(i.fog.near, i.fog.far, i.fog.max ?? 1); this.pipe.air = i.fog.air ?? (i.weather ? 0.3 : 0); this.pipe.grade = { ...defaultGrade(), ...i.grade }; this.pipe.hurt = 0; this.pipe.dim = 0;
    if (i.sky) this.level.setSky(i.sky); if (i.weather) this.fx.setWeather(i.weather, i.weatherAmount ?? 1); const m = this.level.b.marks[i.start]; if (!m) throw new Error('no start marker ' + i.start); this.player.place(new THREE.Vector3(...m.pos), m.yaw);
    if (snap) { this.vars = structuredClone(snap.vars); this.time = snap.time; /* missions store moments of this clock, and start() sets timers from it */ } this.restoring = !!snap; if (!this.skill.easy && this.mission.info.strictNote) this.notebook.addNote(this.mission.info.strictNote); this.stand = new Stand(this); doorLine(this); this.mission.start(this); const t0 = performance.now(); this.level.nav.build(this.navSeeds()); console.info(`nav ${this.level.nav.x.length} cells ${(performance.now() - t0).toFixed(0)}ms`);
    for (const d of this.level.doors) this.level.sound.closed.set(d.d.id, d.isOpen ? 0 : d.d.metal ? 11 : 7); for (const g of this.level.grates) this.level.sound.closed.set(g.d.id, 1.5);
    this.arms.kit(); if (!this.noGun) { this.view.prepare('ferrant'); this.view.kit = ['ferrant']; } if (snap) this.restore(snap); this.restoring = false; this.fx.onBounce = (p, s, v, first) => { audio.play(`casing_${CASE[s] ?? 'concrete'}`, { pos: p, gain: Math.min(1, v * 0.35), ref: 0.7, bus: 'foley' }); if (first) this.noise(p, s === 'carpet' || s === 'snow' ? 0.8 : 2.2, 'clink'); };
    this.view.onShow = (name, gain, rate) => { audio.play(name as never, { gain, rate, bus: 'foley' }); };
    this.view.onToss = (caught) => { if (caught) { audio.play('cloth', { gain: 0.8, bus: 'foley' }); audio.play('gun_lower', { gain: 0.35, bus: 'foley' }); } else audio.play('knife_swing', { gain: 0.5, bus: 'foley' }); };
    this.view.onHand = (w) => { if (w === 'long') this.view.long = this.arms.long; }; for (const n of this.npcs) this.readyFor(n);
    this.view.onCase = (p, v, live, shell) => { p.applyMatrix4(this.cam.matrixWorld); v.applyQuaternion(this.cam.quaternion).add(this.player.vel); this.fx.toss(shell ? (live ? 'shell' : 'hull') : live ? 'live' : 'case', p, v); }; audio.setOcclusionTest((a, c) => this.occlusion(a, c)); music.setTension(0); this.notebook.draw(); this.level.relight(); this.acc = 0;
    this.pistol.events.length = 0; if (!this.noGun) this.view.action('draw');
  }
  restoring = false;
  /** The gun in his hands, or the one he would draw. */
  get gun(): Pistol { return this.view.weapon === 'long' && this.arms.long ? this.arms.long : this.pistol; }
  /** The view of his gun is built before anybody can pick it up. */
  private readyFor(n: Npc) { if (n.model.look.weapon !== 'none' && !this.noGun && known(n.weapon)) this.view.prepare(n.weapon as GunName); }
  private navSeeds() { const s: THREE.Vector3[] = this.npcs.map((n) => n.pos.clone()); for (const n of this.npcs) for (const r of n.d.route) s.push(this.where(r.p)); for (const [k, m] of Object.entries(this.level.b.marks)) if (k.startsWith('flee') || k.startsWith('spawn') || k.startsWith('nav')) s.push(new THREE.Vector3(...m.pos)); return s; }

  // ---- for missions ---------------------------------------------------------------------------
  where(p: string | V3, out = new THREE.Vector3()): THREE.Vector3 { const q = typeof p === 'string' ? this.level.b.marks[p]?.pos : p; if (!q) { console.warn('no marker', p); return out.set(0, 0, 0); } return out.set(q[0], q[1], q[2]); }
  npc(d: NpcDef) { const n = new Npc(this, d); this.npcs.push(n); if (this.level.nav.x.length) this.readyFor(n); if (this.level.nav.x.length === 0) { /* nav is built after start() */ } return n; }
  get(id: string) { return this.npcs.find((n) => n.id === id); }
  door(id: string) { return this.level.doors.find((d) => d.d.id === id)!; }
  objective(id: string, text: string, o: { hidden?: boolean; optional?: boolean } = {}) { const e = this.objectives.find((q) => q.id === id); if (e) { e.text = text; e.hidden = o.hidden; } else this.objectives.push({ id, text, done: false, ...o }); this.notebook.dirty = true; }
  /** He holds a paper before his eyes and reads it: until he walks on, does something else, or has read it. */
  read(draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) { if (this.restoring) return; this.notebook.paper = draw; this.notebook.dirty = true; this.paperAt = this.time; this.paperPos.copy(this.player.pos); }
  private paperAt = 0; private paperPos = new THREE.Vector3(); /** a paper that is no notebook is in his hand */ get reading(): boolean { return !!this.notebook.paper; }
  private readOn() { const b = this.notebook, i = this.input.held; if (!b.paper || !(this.time - this.paperAt > 20 || this.player.pos.distanceTo(this.paperPos) > 0.5 || this.player.dead || i.has('notebook') || i.has('fire') || i.has('ads') || this.time - this.paperAt > 0.6 && i.has('use') || this.hunted())) return; b.paper = null; b.dirty = true; }
  complete(id: string) { const o = this.objectives.find((q) => q.id === id); if (o && !o.done) { o.done = true; o.hidden = false; this.notebook.dirty = true; if (!this.restoring) { this.sound('paper', undefined, 0.5); this.emit('objective', id); } } }
  isDone(id: string) { return !!this.objectives.find((q) => q.id === id)?.done; }
  note(text: string, /** it tells what has just happened, and makes room on a full page */ passing = false) {
    if (passing) { const v = this.vars as { passing?: string[] }; if (!(v.passing ??= []).includes(text)) v.passing.push(text); }
    this.notebook.addNote(text); if (!this.restoring) this.show(text);
  }
  /** What somebody does or says at this moment, and nobody will look up later. It is not written down: Normal shows it on the screen, and for a minute it stands on top of the page, which is all that Hard and Expert have. */
  tell(text: string) {
    if (this.restoring) return; this.notebook.now = { text, at: this.time }; this.notebook.dirty = true; this.after(REMARK + 0.5, () => { this.notebook.dirty = true; }); this.show(text);
  }
  private show(text: string) {
    this.sound('paper', undefined, 0.6); const c = this.cause; if (c && this.time - c.at < 6 && !text.startsWith(c.text)) text = `${c.text} ${text}`; /* what the mission says at the alarm comes after its cause and does not wipe it out */ this.lastNote = { text, at: this.time };
  }
  /** Why the alarm went, and when. Normal and Hard read it on the screen, with what the mission adds. */ cause: { text: string; at: number } | null = null;
  /** Normal shows on the screen for a moment what has just been written down. */ lastNote: { text: string; at: number } | null = null;
  /** The one light without shadow, while no shot needs it: a mission may put it where the baked light has nothing. For the eye only, nobody is seen better by it. */ still: { pos: V3; col: V3; range: number; /** no lamp hangs there, it is his eye getting used to the dark: no highlight on metal, glass and wet stone (uPointEye) */ eye?: boolean } | null = null;
  /** Lying in a dark duct his eye gets used to it in some seconds: a breath of light at arm's length, so that a side duct shows as a hole in the wall. For the eye only, like `still`: guards judge by the baked light. `seeing` 0: for comparisons (tools/duct-dark.mjs). */ used = 0; seeing = 1; /** its colour and range */ eyeLight = [0.31, 0.32, 0.335, 9];
  /** the mission says so: a dark place that is no duct, where his eye gets used to it as well */ unlit = false;
  private getUsed(dt: number, c: THREE.Camera) {
    let to = 0; if ((this.player.inVent || this.unlit) && !this.ending) { const b = this.level.brightness(c.position); to = Math.max(0.71, Math.min(1, (1.15 - b) / 0.7)); /* never less than half: the grid may say bright where the walls are drawn black */
      /* a lit wall right before his face would glare */ if (b > 0.5) { const a = this.level.physics.ray('move', c.position, c.getWorldDirection(v), 1.4)?.t ?? 1.4; to *= Math.max(0.5, Math.min(1, (a - 1) / 0.8 + 0.5)); } }
    this.used += Math.max(-dt * 2.5, Math.min(dt / 2.5, to - this.used));
  }
  /** What the mission adds to `drag` when he looks at this body: that there is nothing on him, say. */ bodySays: ((n: Npc) => string | null) | null = null;
  /** For Normal: the key and the word under the dot. Why the hands did nothing, what `use` does, or that he can climb here. */
  get hint(): { key: Action | null; word: string } | null {
    if (this.nay && this.time < this.nay.till) return { key: null, word: this.nay.word }; if (this.glassT > 0.2) return null; /* nothing stands in the picture while he looks through the glasses */ const gun = this.gunSays; if (gun) return gun;
    const t = this.canReach, w = t instanceof Npc && !this.drag && this.hunted() || this.onMan && (t instanceof Door || t && 'lamp' in t && t.lamp) ? null : this.reachWord; /* nobody drags a body in the middle of a fight, and no word about a door stands on the man in the doorway: the keys work all the same */ if (!w && this.onMan) return null; return w ? { key: 'use', word: w } : this.offer?.() ?? (this.lower ? { key: 'crouch', word: 'crouch, the grille is low' } : this.climbs ? { key: 'jump', word: 'climb' } : null);
  }
  /** Somebody is after him at this moment. */ hunted(): boolean { return this.npcs.some((n) => n.mode === 'alert' && n.hostile); }
  /** The gun has stopped and he holds it: which key helps. */
  private get gunSays(): { key: Action; word: string } | null {
    if (this.noGun || this.away || this.drag || this.busy > 0 || this.view.weapon === 'knife' || this.canReach instanceof Grate) return null; const q = this.gun; if (q.action || q.canFire) return null; if (q.jam) return { key: 'rack', word: 'clear the jam' };
    if (q.state === 'ready' || !q.roundsTotal) return null; if (!q.magIn) return { key: 'reload', word: 'reload' }; return this.stopped > 0.4 ? { key: 'rack', word: 'load the chamber' } : null;
  }
  /** so long the gun in his hands has had nothing in its chamber, seconds; between two shots it is a moment */ stopped = 0;
  /** somebody alive stands where he points */ private onMan = false;
  /** a grille before him that he only reaches on his knees */ private lower = false;
  /** Normal: what the mission shows where no use key is offered */ offer: (() => { key: Action | null; word: string } | null) | null = null;
  /** Why a key has just done nothing, for two seconds where the prompt stands. */ refuse(word: string) { this.nay = { word, till: this.time + 2 }; }
  /** Normal and Hard: one line under the reason on the last page, what to do otherwise next time */ advice: (() => string | null) | null = null;
  private nay: { word: string; till: number } | null = null; private climbs = false;
  /** Somebody near before him whom his hands cannot take now, and why. */
  private noTakedown(): string | null {
    const p = this.player; for (const n of this.npcs) {
      if (n.dead || n.hidden || n.mode === 'held' || Math.abs(n.pos.y - p.pos.y) > 0.7) continue; const dx = n.pos.x - p.pos.x, dz = n.pos.z - p.pos.z, L = Math.hypot(dx, dz) || 1e-3; if (L > 1.9 || (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / L < 0.55) continue;
      return (-Math.sin(n.yaw) * dx - Math.cos(n.yaw) * dz) / L < 0.1 ? 'only from behind' : n.mode === 'alert' ? 'he is on his guard' : 'closer';
    }
    return null;
  }
  /** What the use key would do now, in a word; for Normal. */
  get reachWord(): string | null { const t = this.canReach; if (this.drag) return 'let go'; if (!t) return null; return t instanceof LooseGun ? 'take the ' + t.name : t instanceof Npc ? 'drag' + (this.bodySays?.(t) ?? '') : t instanceof Door ? (t.target < 0.5 ? 'open' : 'close') : t instanceof Grate ? t.d.word ?? COVERS[(t.d.mat ?? '').split('#')[0]] ?? 'open the grille' : this.doing(typeof t.word === 'function' ? t.word() : t.word ?? 'use', t); }
  /** A long hold says that it is under way: "put on the coat (hold)" becomes "putting on the coat...", a dot for each third. */
  private doing(w: string, t: Interact) { if (t.hold <= 0 || t.idle?.()) return w; if (t.hold <= 1 || this.holding !== t) return w + ' (hold)'; const n = t.hold > 60 /* as long as he pushes */ ? 1 + Math.floor(this.holdT / 0.6) % 3 : Math.min(3, 1 + Math.floor(this.holdT / t.hold * 3)); return ing(w) + '.'.repeat(n) + '\u00a0'.repeat(3 - n); }
  /** Normal only: what comes next, worked out again and again from the state of the mission. It heads the notebook and is shown once on the screen. */
  next: string | null = null; private shown = new Set<string>();
  guide(step: () => string | null, /** the steps still hold after the alarm */ always = false) {
    if (!this.skill.easy) return; const hunted = () => this.alarmed || this.npcs.some((n) => !n.dead && n.mode === 'alert');
    const look = () => {
      if (this.done) return; const t = this.alarmed && !always ? null : step(), hot = hunted(); /* while somebody shoots at him no hint stands on the screen; the page keeps it, and it is shown when they have lost him */ if (hot && this.lastNote && this.shown.has(this.lastNote.text)) this.lastNote = null;
      if (t !== this.next) { this.next = t; this.notebook.dirty = true; } const n = this.lastNote; /* the page moves on with the deed; on the screen it waits until he has read what is there */ if (!t || hot || this.shown.has(t) || this.glassT > 0.2 || (n && !this.shown.has(n.text) && this.time - n.at < 3 + n.text.length * 0.03)) return;
      this.shown.add(t); if (!n || !n.text.includes(t)) this.lastNote = { text: t, at: this.time };
    }; /* the page has it from the start, also when he begins in the middle; on the screen it waits */ this.after(0.1, () => { const t = this.alarmed && !always ? null : step(); if (!this.done && t !== this.next) { this.next = t; this.notebook.dirty = true; } }); this.after(3, look); this.every(0.4, () => { if (this.time > 3) look(); }); this.guided = () => { if (this.time > 3) look(); };
  }
  /** Right after something was done: what comes next, at once. */ private guided: (() => void) | null = null;
  interact(o: Omit<Partial<Interact>, 'pos'> & { id: string; pos: V3 | THREE.Vector3; use: () => void }) { const p = Array.isArray(o.pos) ? new THREE.Vector3(...o.pos) : o.pos; const i: Interact = { r: 0.45, hold: 0, once: true, done: false, los: true, ...o, pos: p }; this.interacts.push(i); return i; }
  zone(min: V3, max: V3, fn: () => void, o: { once?: boolean; leave?: () => void; when?: () => boolean } = {}) { this.zones.push({ min, max, fn, leave: o.leave, in: false, once: o.once ?? true, done: false, when: o.when }); }
  after(sec: number, fn: () => void) { const t = { t: this.time + sec, fn, every: 0, id: this.timers.length, dead: false }; this.timers.push(t); return t; }
  every(sec: number, fn: () => void, first = sec) { const t = { t: this.time + first, fn, every: sec, id: this.timers.length, dead: false }; this.timers.push(t); return t; }
  on(e: GameEvent, fn: (x?: unknown) => void) { let l = this.subs.get(e); if (!l) this.subs.set(e, (l = [])); l.push(fn); }
  emit(e: GameEvent, x?: unknown) { for (const f of this.subs.get(e) ?? []) f(x); }
  sound(name: string, pos?: THREE.Vector3 | V3, gain = 1, o: PlayOpts = {}): Handle { const p = Array.isArray(pos) ? new THREE.Vector3(...pos) : pos, h = audio.play(name, { pos: p, gain, ...o }); if ((h as Handle & { loop?: boolean }).loop) { this.endless = this.endless.filter((q) => !q.ended); this.endless.push(h); } return h; }
  /** Sounds that never end by themselves. They belong to this mission and stop with it. */
  private endless: Handle[] = []; private sirens: Handle[] = [];
  /** Siren or bell: it has said what it had to say after a while, and stops when the mission is over. */
  siren(name: 'alarm_siren' | 'alarm_bell', pos: THREE.Vector3 | V3, gain: number, seconds: number, o: PlayOpts = {}): Handle { const h = this.sound(name, pos, gain, { ...o, loop: true }); this.sirens.push(h); this.after(seconds, () => h.stop(3.5)); return h; }
  /** Looping world sound. It only plays within `r` metres, so scatter them freely. */
  loop(name: string, pos: V3 | undefined, gain = 1, o: PlayOpts & { r?: number } = {}) { const l = { h: null as unknown as Handle, name, p: pos ? new THREE.Vector3(...pos) : undefined, r: o.r ?? 26, o: { bus: 'amb' as const, ...o, gain, loop: true }, on: false }; this.loops.push(l); return { stop: () => { l.r = -1; if (l.on) { l.h.stop(0.4); l.on = false; } }, gain: (g: number, t = 0.5) => { l.o.gain = g; if (l.on) l.h.setGain(g, t); }, rate: (q: number) => { l.o.rate = q; if (l.on) l.h.setRate(q); } }; }
  /** Make a noise guards can hear. `r` = metres it carries along open space. */
  noise(p: THREE.Vector3, r: number, kind: 'step' | 'shot' | 'shout' | 'clink' | 'break' | 'door' | 'alarm' | 'odd', from?: Npc) { if (kind === 'shot') this.ears = []; const mask = this.masking(p); r *= 1 - mask * (kind === 'shout' ? 0.4 : 1); if (r < 0.5) return; for (const n of this.npcs) { if (n === from || n.dead) continue; const e = Math.hypot(n.pos.x - p.x, (n.pos.y - p.y) * 1.5, n.pos.z - p.z); if (e > r * (n.d.hearing ?? 1)) continue; const d = Math.max(this.level.sound.distance(p, tmp.copy(n.pos).setY(n.pos.y + 1.5), r + 2), 0); if (d < r * (n.d.hearing ?? 1)) { if (kind === 'shot' && n.hostile && !n.d.passive && d < 0.85 * r * (n.d.hearing ?? 1)) this.ears.push(n); n.hear(p.clone(), d, r, kind, from); } } }
  /** the armed people who heard the last shot for what it was */ ears: Npc[] = [];
  /** Prints left in snow. Guards who cross them follow them. */
  prints: { p: THREE.Vector3; t: number }[] = []; private lastPrint = new THREE.Vector3(0, -99, 0);
  private footprint() { const p = this.player; if (p.dead || !p.grounded || p.surface !== 'snow' || this.lastPrint.distanceTo(p.pos) < 0.62) return; this.lastPrint.copy(p.pos); const s = p.foot ? 0.11 : -0.11, q = new THREE.Vector3(p.pos.x + Math.cos(p.yaw) * s, p.pos.y, p.pos.z - Math.sin(p.yaw) * s), f = this.level.physics.floor(q, 0.4, 0.5); if (!f) return; q.y = f.y; const m = this.fx.decal('shadow_blob', q, UP, 0.3); m.scale.set(0.13, 0.3, 1); m.rotation.set(-Math.PI / 2, 0, p.yaw); this.prints.push({ p: q, t: this.time }); if (this.prints.length > 80) this.prints.shift(); }
  /** Wall switch for a light group. Guards who find the room dark come and switch it back on. */
  lightSwitch(id: string, pos: V3, group: string, room?: { min: V3; max: V3 }) { const lit = () => this.level.lamps.some((l) => l.d.group === group && l.on); const s = { id, pos: new THREE.Vector3(...pos), group, room, off: false }; this.switches.push(s); this.switchPlate(s.pos); this.interact({ id, pos, r: 0.28, once: false, lamp: true, word: () => (lit() ? 'light off' : 'light on'), sound: 'light_switch', noise: 1.5, use: () => { const on = !lit(); this.level.setLight(group, on); s.off = !on; if (!on) this.oddity(new THREE.Vector3(...pos), 12, s); else this.odd = this.odd.filter((o) => o.ignore !== s); this.emit('lamp', s); } }); return s; }
  /** The switch itself, on the nearest wall: what can be pressed must be seen. */
  private switchPlate(p: THREE.Vector3) {
    let hit: { point: THREE.Vector3; normal: THREE.Vector3; t: number } | null = null; for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h = this.level.physics.ray('move', p, new THREE.Vector3(x, 0, z), 0.3); if (h && (!hit || h.t < hit.t)) hit = { point: h.point.clone(), normal: h.normal.clone(), t: h.t }; } if (!hit) return;
    const make = (b: MeshBuilder) => { b.box('office_wall_c', [0.09, 0.09, 0.01], [0, 0, 0.005], { bevel: 0.003, tess: 9, tint: 1.5 }); b.box('hull_black', [0.046, 0.056, 0.002], [0, 0, 0.0105], { tess: 9 }); b.box('office_wall_c', [0.04, 0.05, 0.008], [0, 0, 0.013], { rot: [0.14, 0, 0], tess: 9, tint: 1.6 }); }, b = new MeshBuilder(); make(b);
    const g = holdStill(toDynamic(b, make)); g.position.copy(hit.point); g.rotation.y = Math.atan2(hit.normal.x, hit.normal.z); this.level.scene.add(g); g.updateMatrixWorld(true); this.level.lightObj(g, hit.point.clone().addScaledVector(hit.normal, 0.25));
  }
  switches: { id: string; pos: THREE.Vector3; group: string; room?: { min: V3; max: V3 }; off: boolean }[] = [];
  /** Fuse box: open it quietly by hand, or put a bullet in it (sparks, noise, cannot be reset). */
  fuseBox(id: string, pos: V3, group: string | string[], o: { hold?: number; onCut?: (how: 'hand' | 'shot') => void; when?: () => boolean } = {}) {
    const groups = Array.isArray(group) ? group : [group], p = new THREE.Vector3(...pos), st = { cut: false, dead: false, restore: () => { if (st.dead || !st.cut) return; st.cut = false; i.done = false; for (const g of groups) this.level.setLight(g, true); this.sound('power_up', p); this.emit('lamp', st); } };
    const cut = (how: 'hand' | 'shot') => { if (st.cut) return; st.cut = true; for (const g of groups) this.level.setLight(g, false); this.sound('power_down', p); this.oddity(p, 14, st); this.emit('lamp', st); o.onCut?.(how); };
    const i = this.interact({ id, pos, r: 0.4, word: 'cut the power', hold: o.hold ?? 1.6, holdSound: 'keypad_beep', sound: 'breaker_down', noise: 4, when: o.when, use: () => cut('hand') }); i.holdSound = undefined;
    const t = { pos: p, r: 0.24, on: true, hit: (q: THREE.Vector3) => { t.on = false; st.dead = true; i.done = true; this.sound('spark_burst', p); this.noise(p, 13, 'break'); for (let k = 0; k < 12; k++) this.fx.puff('spark', q, new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 2, (Math.random() - 0.5) * 4), 0.05, 0.5, { add: true, glow: 1, op: 1, g: 9, grow: 0 }); cut('shot'); } }; this.targets.push(t); return st;
  }
  /** 0..1: how much the surroundings drown out noise. Missions replace this (thunder, engines, applause). */
  masking: (p: THREE.Vector3) => number = () => 0;
  /** Something a guard will find strange if he sees it. */
  oddity(p: THREE.Vector3, r = 11, ignore?: unknown) { this.odd.push({ pos: p.clone(), r, seen: new Set(), ignore }); }
  /** Normal only: they search the place and calm down again. True if that is all that happens this time. */
  private searchOnly(at: THREE.Vector3, why: string): boolean {
    const w = this.vars as { searches?: number; searchT?: number }; if (!this.skill.easy) return false; if (w.searchT !== undefined && this.time < w.searchT) return true; if ((w.searches ?? 0) >= 2) return false;
    w.searches = (w.searches ?? 0) + 1; w.searchT = this.time + 45; music.sting('spotted'); this.sound('radio_squelch', undefined, 0.8); this.note(why + ' ' + (w.searches === 1 ? 'They have called each other and are searching. Stay out of sight for a while and they will calm down.' : 'They are searching again. Next time somebody will sound the alarm.'), true);
    for (const n of this.npcs) if (n.alive && !n.d.civilian && !n.d.passive && n.mode === 'routine' && n.pos.distanceTo(at) < 30) n.investigate(at.clone(), 'hear', true); return true;
  }
  /** `sure`: something has already begun that no search can stop. */
  alarm(reason: string, at?: THREE.Vector3, sure = false) { if (this.alarmed || this.done || (!sure && this.searchOnly(at ?? this.player.pos, reason))) return; this.alarmed = true; this.stats.alarms++; this.vars.alarmReason = reason; music.sting('alarm'); if (!this.skill.expert) { this.note(reason, true); this.cause = { text: reason, at: this.time }; } this.emit('alarm', reason); const p = at ?? this.player.pos; for (const n of this.npcs) if (n.alive && n.mode !== 'held' && !n.d.passive) { n.lastSeen.copy(p); n.holds = false; if (n.d.civilian) n.panic(p); else if (n.mode !== 'alert') { n.wary = 1; n.goAlert(false); } } }
  fail(reason: string) { this.end(false, reason); }
  win(reason = '') { this.end(true, reason); }
  /** What he has done is seen before the report comes: `run(t, dt, scene)` on every step for so many seconds (3 to 6), then win(reason). Complete the objectives before it. See last.ts. */
  last(seconds: number, run: LastRun, reason = '') {
    if (this.over || this.ending || this.player.dead) return; this.ending = new LastLook(this, seconds, run, reason); this.stats.time = this.time; this.kept = structuredClone({ stats: this.stats, objectives: this.objectives });
    if (this.drag) this.letGo(); this.view.action('holster'); this.canReach = this.holding = null; this.hs?.stop(0.1); this.hs = null; this.player.hurtT = 0; this.next = null; this.input.struck = false;
  }
  /** the last look, from its first moment on */ ending: LastLook | null = null; private kept: { stats: Game['stats']; objectives: Objective[] } | null = null;
  /** Nothing counts any more: it is decided. */ get done() { return !!(this.over || this.ending); }
  private lastStep(dt: number) {
    const e = this.ending!; if (this.over) return; let stop = false; try { e.step(dt); } catch (x) { console.error(x); stop = true; }
    if (e.t < 0.5) this.input.struck = false; if (stop || e.t >= e.sec || this.input.struck) { const k = this.kept!; this.kept = null; Object.assign(this.stats, k.stats); this.objectives = k.objectives; for (const h of this.endless) h.stop(2); this.end(true, e.reason); }
  }
  private end(won: boolean, reason: string) { if (this.over || this.kept) return; this.over = { won, reason }; this.overT = 0; for (const h of this.sirens) h.stop(2.5); if (!this.ending) this.stats.time = this.time; }
  /** Where a man runs when comrades have fallen and nobody dares to go on, and what comes of it when he gets there. Without it he calls by radio (stand.ts). */ report: { at: V3 | string; then: (n: Npc) => void } | null = null;
  /** the men who hold a place they will not walk into */ stand!: Stand;
  canSeePlayer() { return this.npcs.some((n) => n.alive && n.seesPlayer); }
  saveCheckpoint() { if (this.skill.expert || this.restoring || this.done) return; if (this.npcs.some((n) => n.mode === 'alert')) { this.after(2, () => this.saveCheckpoint()); return; } this.checkpoint = snapshot(this); }

  // ---- callbacks from people ------------------------------------------------------------------
  /** A hunter finds him again: the first of them calls out, so that one hears that he is seen and from where, and no two of them fire their first shot together. Gives the seconds until this man's own. */
  again(n: Npc, wait: number) { const c = this.call; if (this.time - c.at > 2) { c.at = this.time; this.say(n, 'guard_alert', 1.3); } if (Math.abs(this.time + wait - c.shot) < 0.12) wait = c.shot + 0.12 - this.time; c.shot = Math.max(c.shot, this.time + wait); return wait; }
  private call = { at: -9, shot: -9 };
  say(n: Npc, name: string, gain: number) { if (n.dead && name !== 'guard_death') return; audio.play(name, { pos: n.head(new THREE.Vector3()), gain, bus: 'voice', ref: 1.6 }); }
  /** This man has seen him and knows what he is. */ private sawMe(n: Npc) { if (!this.stats.seen.includes(n.id)) this.stats.seen.push(n.id); }
  spotted(n: Npc) { this.stats.spotted++; this.sawMe(n); music.sting('spotted'); this.emit('spotted', n); }
  bodySeen(n: Npc, o: Npc) { /* five men may find the same one: he counts once */ if (!this.stats.found.includes(o.id)) { this.stats.found.push(o.id); this.stats.bodies++; const mk = this.mission.info.marked; if (mk === 'all' ? !o.hostile : !mk?.includes(o.id)) this.stats.astray++; } if (!this.alarmed) { n.why = `${short(n)} found the body of ${o.d.name ? short(o) : 'another guard'}${o.taken ? ' with his weapon gone' : ''}${place(this, o.pos)}`; n.told = false; } this.say(n, 'guard_body', 1); this.emit('body', { by: n, body: o }); }
  npcDied(n: Npc, how: string) { this.stats.kills++; if (how === 'head') this.stats.heads++; if (how === 'choke') this.stats.chokes++; if (how !== 'choke' && how !== 'head') this.say(n, 'guard_death', 0.9); this.after(how === 'choke' ? 0.75 : 0.5, () => { const p = n.pos; const f = this.level.physics.floor(p); audio.play('body_fall', { pos: p, gain: 0.8 }); this.noise(p, f?.surface === 'carpet' || f?.surface === 'snow' ? 1.6 : 3.2, 'odd'); }); if (how !== 'choke' && how !== 'fall') this.after(1.6, () => { const q = n.model.chestPos(new THREE.Vector3()); this.fx.pool(q); this.oddity(q.setY(q.y + 0.1), 9, 'blood'); }); this.emit('kill', n); }
  npcStep(n: Npc, k = 1) { const d = n.pos.distanceTo(this.player.pos), run = n.part?.role === 'run'; if (d > (run ? 60 : 24)) return; const f = this.level.physics.floor(n.pos), rings = run && f?.surface === 'metal'; /* he runs to report: gratings and plates ring a long way */ if (d > 24 && !rings) return; audio.play((n.state.speed > 2 ? 'step_' : 'step_') + (STEP[f?.surface ?? 'concrete'] ?? 'concrete'), { pos: n.pos, gain: (n.state.speed > 2 ? 0.85 : 0.5) * k, bus: 'foley', ref: rings ? 6 : 1.5, ...(rings ? { max: 60 } : {}) }); }
  enemyShot(n: Npc, m: THREE.Vector3) { this.shooter = n; if (n.model.look.weapon !== 'none' && m.distanceTo(this.player.pos) > 9) audio.play(this.level.volAt(m)?.o.sky ? 'gun_tail_out' : 'gun_tail_in', { pos: m, gain: 0.5, bus: 'gun', ref: 6 }); const shot = audio.has('enemy_' + n.weapon) ? 'enemy_' + n.weapon : 'enemy_gun'; audio.play(m.distanceTo(this.player.pos) > 22 && audio.has(shot + '_far') ? shot + '_far' : shot, { pos: m, gain: 1, bus: 'gun', ref: 5 }); this.flash = 1; G.uPointPos.value.copy(m); G.uPointCol.value.setRGB(2.4, 1.8, 1); G.uPointRange.value = 7; this.noise(m, 45, 'shout', n); }
  /** A shot on a stage: kick, light at the muzzle and the bang, and nobody who hears it takes it for more than a part of the play. */
  stageShot(n: Npc) { n.model.fire(); const m = n.model.muzzle(new THREE.Vector3()); this.sound('enemy_p1', m, 1, { ref: 6 }); this.flash = 1; G.uPointPos.value.copy(m); G.uPointCol.value.setRGB(2.4, 1.8, 1); G.uPointRange.value = 7; }
  /** whose bullet is on its way */ private shooter: Npc | null = null;
  hurtPlayer(by: Npc) { const p = this.player; if (p.dead || this.done) return; if (this.shooter === by) { this.shooter = null; this.stats.fired++; this.stats.struck++; } p.hp -= 1 / this.skill.hits + 1e-3; p.hurtT = 11; this.shake = 1; this.pipe.dim = 0.35; audio.play('bullet_flesh', { gain: 0.9 }); audio.setMuffle(0.7); this.after(0.7, () => audio.setMuffle(0.25)); if (p.hp <= 0) { p.dead = true; audio.setMuffle(0.9); this.dropBody(); this.fail(`Shot by ${by.d.name ?? 'a guard'}. ${knew(this, by)}`.trim()); } }
  missShot(o: THREE.Vector3, d: THREE.Vector3) { if (this.shooter && !this.done && !this.player.dead) { this.shooter = null; this.stats.fired++; } const h = this.level.physics.ray('bullet', o, d, 60); tmp.copy(this.player.head()).sub(o); const near = tmp.dot(d) > 0 ? Math.sqrt(Math.max(0, tmp.lengthSq() - tmp.dot(d) ** 2)) : 9; if (near < 1.6) { audio.play('bullet_whizz', { gain: 0.8 }); this.shake = Math.max(this.shake, 0.3); } if (h) { this.fx.impact(h.surface, h.point, h.normal); audio.play(`bullet_${HIT[h.surface] ?? 'concrete'}`, { pos: h.point, gain: 0.7 }); } }

  // ---- doors ----------------------------------------------------------------------------------
  doorBetween(p: THREE.Vector3, dx: number, dz: number): Door | null { for (const d of this.level.doors) { const c = d.d.pos; if (Math.abs(c[1] - p.y) > 1.2) continue; const x = c[0] - p.x, z = c[2] - p.z, L = Math.hypot(x, z); if (L > 1.15 || d.d.guardsUse === false) continue; const across = d.d.axis === 'x' ? Math.abs(x) < d.d.w / 2 + 0.1 : Math.abs(z) < d.d.w / 2 + 0.1; const toward = d.d.axis === 'x' ? Math.sign(z) === Math.sign(dz) && Math.abs(dz) > 0.35 : Math.sign(x) === Math.sign(dx) && Math.abs(dx) > 0.35; if (across && toward) return d; } return null; }
  openDoor(d: Door, open: boolean, by?: Npc | null, slow = false) {
    if (d.target === (open ? 1 : 0) || (open && by && d.held)) return; d.target = open ? 1 : 0; d.speed = slow ? 1.1 : by ? 2.4 : 3; if (open) d.d.swing = this.swingAway(d, by ? by.pos : this.player.pos); this.level.sound.closed.set(d.d.id, open ? 0 : d.d.metal ? 11 : 7); const mate = d.d.mate && this.door(d.d.mate); if (mate && !mate.locked && mate.target !== d.target) { mate.target = d.target; mate.speed = d.speed; if (open) mate.d.swing = this.swingAway(mate, by ? by.pos : this.player.pos); this.level.sound.closed.set(mate.d.id, open ? 0 : mate.d.metal ? 11 : 7); }
    const m = d.d.metal ? 'door_metal_' : 'door_'; audio.play(m + (open ? 'open' : 'close'), { pos: d.center, gain: slow ? 0.35 : 0.8, rate: slow ? 0.9 : 1 }); if (!by) { this.noise(d.center, slow ? 1.4 : d.d.metal ? 8 : 5.5, 'door'); this.emit('door', d); if (open && d.d.shut !== false) { this.odd = this.odd.filter((o) => o.ignore !== d); this.oddity(d.center, 9, d); } else this.odd = this.odd.filter((o) => o.ignore !== d); }
  }
  private swingAway(d: Door, p: THREE.Vector3): 1 | -1 { if (d.angle > 0.05) return d.d.swing; const side = d.d.axis === 'x' ? Math.sign(p.z - d.d.pos[2]) : Math.sign(p.x - d.d.pos[0]); const lo = d.d.hinge === 'lo'; return (d.d.axis === 'x' ? (lo ? side : -side) : (lo ? -side : side)) as 1 | -1 || 1; }
  closeDoor(d: Door, by?: Npc) { this.openDoor(d, false, by); }

  // ---- frame ----------------------------------------------------------------------------------
  /** One rendered frame. */
  frame(dt: number) {
    dt = Math.min(dt, 0.1); const inp = this.input, p = this.player;
    if (!this.paused) {
      inp.pollPad(dt); const zoom = (1 - this.gun.ads * 0.2) * this.lens /* as much as the picture narrows, like a scope in Counter-Strike */, s = 0.022 * Math.PI / 180 * settings.sens * zoom; if (!p.dead && !this.done) { p.yaw -= inp.dx * s; p.pitch = Math.max(-1.52, Math.min(1.52, p.pitch - inp.dy * s * (settings.invert ? -1 : 1))); } this.look.dx += inp.dx * s; this.look.dy += inp.dy * s;
      this.acc += dt * this.timeScale; let n = 0; while (this.acc >= DT && n < 14) { this.step(DT); this.acc -= DT; n++; } if (n >= 14) this.acc = 0;
    } inp.dx = inp.dy = 0; this.draw(dt, this.paused ? 1 : this.acc / DT);
  }
  private look = { dx: 0, dy: 0 };
  /** Advance the simulation by one tick. Tests call this directly. */
  step(dt: number) {
    const inp = this.input, p = this.player; this.time += dt; if (this.glasses || this.glassT) { const up = this.glasses > 1 && this.away && inp.held.has('ads') && !p.dead && !this.over && !this.drag && p.speed < 1; if (up && this.glassT <= 0) this.raised = this.time; this.glassT = Math.max(0, Math.min(1, this.glassT + (up ? dt : -dt) / 0.28)); } this.busy = Math.max(0, this.busy - dt); if (this.silent && this.flash > 0 && (this.flash -= dt * 14) <= 0) G.uPointCol.value.setRGB(0, 0, 0); // playtests do not draw, so the muzzle flash must fade here
    const ax = inp.axis(), nb = inp.held.has('notebook'), over = this.done, ctl = !over && !p.dead;
    const cmd = ctl ? { f: ax.f, s: ax.s, walk: inp.held.has('walk'), crouch: inp.crouch, jump: inp.take('jump'), lean: inp.lean, ads: this.gun.ads > 0.5, slow: this.drag ? 0.62 : nb ? 0.7 : this.holding ? 0.15 : 1 } : { f: 0, s: 0, walk: true, crouch: inp.crouch, jump: false, lean: 0, ads: false, slow: 1 };
    if (this.drag) cmd.crouch = false; if (!this.ending?.away) { p.step(dt, cmd); for (const e of p.events) if (!this.ending) this.playerEvent(e); } p.events.length = 0;
    // light on the player: what the guards judge by
    if (((this.tick++) & 7) === 0) { const a = this.level.brightness(tmp.copy(p.pos).setY(p.pos.y + p.height * 0.85)), b = this.level.brightness(tmp.setY(p.pos.y + p.height * 0.45)); this.playerLight = Math.max(a, b) * 0.7 + (a + b) * 0.15; if (this.flash > 0.4) this.playerLight = Math.max(this.playerLight, 0.8); this.traceShadow(); this.footprint(); }
    // gun
    this.view.onRungs = !!p.hang; this.view.iron = this.drag ? null : p.iron ?? this.onIt; this.view.bar = p.dead ? null : this.bar; const free = ctl && !this.noGun && !nb && !this.drag && this.busy <= 0 && !p.mantle && !p.hang && !p.iron && !this.onIt, knife = this.view.weapon === 'knife' && !this.away, armed = free && !knife && !this.away, gun = this.gun, long = this.arms.long; const ctx: PistolContext & { wall?: number } = { speed: p.speed, crouched: p.crouchT > 0.5, grounded: p.grounded, lean: p.lean, lookDX: this.look.dx, lookDY: this.look.dy, busy: !armed, cold: this.mission.info.cold ?? 0, dirt: this.mission.info.dirt ?? 0, expert: this.skill.expert, wall: this.wall }; this.look.dx = this.look.dy = 0;
    const fp = inp.take('fire'), rp = inp.take('reload'), xp = inp.take('rack'), cp = inp.take('check'), sp = inp.take('ads'); if (ctl) this.weapons(free, nb);
    if (knife && free) { if (sp) this.blade('stab'); else if (fp || inp.held.has('fire')) this.blade('slash'); }
    const now = this.gun === gun, work: PistolInput = { firePressed: armed && fp, fireHeld: armed && inp.held.has('fire'), ads: armed && inp.held.has('ads'), reloadPressed: armed && rp, reloadHeld: armed && inp.held.has('reload'), rackPressed: armed && (xp || (gun === long && this.arms.cock)), checkPressed: armed && cp, lockPressed: armed && inp.take('lock') }; this.ctx = ctx; if (armed && gun === long) this.arms.cock = false;
    const idle = armed ? { ...ctx, busy: true } : ctx, held = armed && now; for (const g of long ? [this.pistol, long] : [this.pistol]) { const on = g === gun && held; g.step(dt, on ? work : REST, on ? ctx : idle); for (const e of g.events.splice(0)) this.gunEvent(e, g === long ? long : null); } if (long && (long.drift.pitch || long.drift.yaw)) { p.pitch = Math.min(1.5, p.pitch + long.drift.pitch); p.yaw += long.drift.yaw; long.drift.pitch = long.drift.yaw = 0; } // a heavy shot leaves his aim a little beside where it was
    if (ctl) this.hands(dt);
    for (const d of this.level.doors) { const r = d.update(dt, () => this.doorHits(d)); if (r) this.emit('door', d); }
    this.readOn(); this.stand.step(dt); for (const n of this.npcs) { n.step(dt); if (n.seesPlayer && n.mode === 'alert' && n.hostile && !this.done) this.sawMe(n); }
    for (const t of this.timers) if (!t.dead && this.time >= t.t) { if (t.every) t.t += t.every; else t.dead = true; t.fn(); } if ((this.tick & 511) === 0) this.timers = this.timers.filter((t) => !t.dead);
    for (const z of this.zones) { if (z.done || p.dead || this.ending) continue; const q = p.pos, i = q.x > z.min[0] && q.x < z.max[0] && q.y + 0.5 > z.min[1] && q.y + 0.2 < z.max[1] && q.z > z.min[2] && q.z < z.max[2]; if (i && !z.in && (!z.when || z.when())) { z.in = true; if (z.once) z.done = true; z.fn(); } else if (!i && z.in) { z.in = false; z.leave?.(); } }
    if (this.ending) this.lastStep(dt); if (this.drag) this.dragBody(dt); if (this.over) { this.overT += dt; if (this.overT > (this.over.won ? 1.6 : 2.4) && !this.told) { this.told = true; this.onOver(this.over); } }
  }
  private told = false; private tick = 0; private ctx: (PistolContext & { wall?: number }) | null = null; private wall = 0;
  private doorHits(d: Door): boolean { const p = this.player, c = d.box; for (const q of [p.pos, ...this.npcs.filter((n) => n.alive).map((n) => n.pos)]) { if (Math.abs(q.y - d.d.pos[1]) > 1.5) continue; tmp.set(q.x, d.d.pos[1] + 0.9, q.z).applyMatrix4(c.inv); const x = Math.max(-c.half[0], Math.min(c.half[0], tmp.x)), z = Math.max(-c.half[2], Math.min(c.half[2], tmp.z)); if (Math.hypot(tmp.x - x, tmp.z - z) < 0.2) return true; } return false; }

  private playerEvent(e: import('./actors/player').PlayerEvent) {
    const p = this.player; if (e.type === 'step') { if (e.vent) { audio.play('crawl_vent', { gain: Math.min(1, 0.25 + e.loud * 0.18), bus: 'foley' }); if (Math.random() < 0.05) audio.play('vent_creak', { gain: 0.35, bus: 'foley' }); } else audio.play((e.soft ? 'step_soft_' : 'step_') + (STEP[e.surface] ?? 'concrete'), { gain: e.soft ? 0.5 : 0.85, bus: 'foley' }); if (!e.soft || Math.random() < 0.25) audio.play('cloth', { gain: e.soft ? 0.18 : 0.35, bus: 'foley' }); this.noise(p.pos.clone().setY(p.pos.y + 0.3), e.loud, 'step'); }
    else if (e.type === 'land') { const hard = e.speed > 5.2; audio.play(hard ? 'land_hard' : 'land_soft', { gain: Math.min(1, e.speed / 7), bus: 'foley' }); this.noise(p.pos.clone(), e.speed * 1.5 * (p.crouchT > 0.5 ? 0.7 : 1), 'step'); if (e.speed > 9.5) { p.dead = true; this.dropBody(); this.fail('The fall killed you.'); } else if (e.speed > 7.5) { p.hp = Math.min(p.hp, 0.5); p.hurtT = 9; this.shake = 0.7; } this.emit('land', e.speed); }
    else if (e.type === 'mantle') { audio.play('cloth', { gain: 0.7, bus: 'foley' }); if (!this.drag) this.view.action('climb', { dur: e.dur, over: e.over, rise: e.rise }); this.busy = Math.max(this.busy, e.dur * 0.92); } else audio.play('cloth', { gain: 0.5, bus: 'foley' });
  }
  private gunEvent(e: import('./weapon/pistol').PistolEvent, long: LongGun | null) {
    if (e.type === 'sound') { if (e.name === 'gun_jam') this.stats.jams++; if (e.name === 'gun_mag_drop') this.noise(this.player.pos.clone(), 3.5, 'step'); if (e.delay) this.after(e.delay, () => audio.play(e.name, { gain: e.gain ?? 1, rate: e.rate, bus: 'gun' })); else audio.play(e.name, { gain: e.gain ?? 1, rate: e.rate, bus: 'gun' }); if (long && (e.name === 'gun_slide_fwd' || e.name === 'gun_slide_back') && this.time - this.boltT > 0.3) { this.boltT = this.time; this.noise(this.player.pos.clone(), 5, 'odd'); } }
    else if (e.type === 'fire') this.fire(e.loudness, long, e.pellets);
  }
  private boltT = -9; private shotT = -9;
  private fire(loud: number, long: LongGun | null, pellets?: number[]) {
    this.stats.shots++; this.setCam(1); const { dir } = this.view.boreWorld(this.cam), o = this.cam.position.clone(); const W = long ? WORK[long.name] : null, again = !!long && this.time - this.shotT < 0.2; /* a burst is one noise that goes on */ const force = W ? W.harm : 1; if (!again) { this.shotT = this.time; this.noise(o, loud, 'shot'); } this.emit('shot', { loud, pos: o.clone(), own: !long } satisfies Shot);
    for (const n of this.npcs) { const a = tmp.copy(n.pos).setY(n.pos.y + 1.2).sub(o).dot(dir); if (a > 0 && tmp.lengthSq() - a * a < 1) n.shotAt = this.time; } // within a metre of him: he knows it was meant for him
    if (loud > 40) { this.flash = 1; G.uPointPos.value.copy(o).addScaledVector(dir, 0.8); G.uPointCol.value.setRGB(2.6, 2, 1.2); G.uPointRange.value = 8; if (!again) audio.play(this.level.volAt(o)?.o.sky ? 'gun_tail_out' : 'gun_tail_in', { gain: 0.9, bus: 'gun' }); }
    if (!pellets) { this.bullet(o, dir, W, force); return; }
    // buckshot: every pellet goes its own way, and is heard and seen as one of a handful
    const x = new THREE.Vector3().crossVectors(dir, UP).normalize(), y = new THREE.Vector3().crossVectors(x, dir), told = { n: 0, men: new Set<Npc>() }; for (let i = 0; i < pellets.length; i += 2) this.bullet(o.clone(), dir.clone().addScaledVector(x, pellets[i]).addScaledVector(y, pellets[i + 1]).normalize(), W, force, told);
  }
  /** `shot`: this is one pellet of several; what the others already did is counted there. */
  private bullet(o: THREE.Vector3, dir: THREE.Vector3, W: (typeof WORK)[GunName] | null, force: number, shot?: { n: number; men: Set<Npc> }) {
    const ph = this.level.physics; let max = shot ? 70 : 140, far = 0;
    const done = new Set<Npc>(); for (let pass = 0; pass < (W?.pen ? 6 : 4); pass++) {
      const h = ph.ray('bullet', o, dir, max), wall = h ? h.t : max; let best: { n: Npc; t: number; part: 'head' | 'torso' | 'limb'; point: THREE.Vector3 } | null = null; for (const n of this.npcs) { if (n.pos.distanceTo(o) > wall + 2 || done.has(n)) continue; const r = n.model.raycast(o, dir, wall); if (r && (!best || r.t < best.t)) best = { n, ...r }; }
      const near = best ? best.t : wall, lamp = this.level.lampAt(o, dir, near); if (lamp && lamp.t < near + 0.35 && !lamp.lamp.broken) { this.breakLamp(lamp.lamp); if (lamp.t < near) return; }
      /* a burning torch in somebody's hand: it goes out, the bullet flies on */ for (const n of this.npcs) if (n.model.shines && n.state.torchOn && !n.dead) { n.model.torchPose(tmp, tmp2); tmp2.copy(tmp).sub(o); const a = tmp2.dot(dir); if (a > 0 && a < near + 0.15 && tmp2.lengthSq() - a * a < 0.0045) { n.torchOut(); audio.play('light_break', { pos: tmp, gain: 0.5 }); this.fx.puff('spark', tmp, new THREE.Vector3(0, 0.5, 0), 0.04, 0.3, { add: true, glow: 1, op: 1, g: 9, grow: 0 }); } }
      for (const t of this.targets) if (t.on) { tmp.copy(t.pos).sub(o); const a = tmp.dot(dir); if (a > 0 && a < near + 0.3 && Math.sqrt(Math.max(0, tmp.lengthSq() - a * a)) < t.r) { t.hit(o.clone().addScaledVector(dir, a)); return; } }
      if (best) { const n = best.n, was = n.dead, first = !shot?.men.has(n); if (first) { this.stats.hits += !shot || !shot.men.size ? 1 : 0; shot?.men.add(n); audio.play('bullet_flesh', { pos: best.point, gain: 0.9 }); } this.bleed(best.point, dir, best.part, n); if (!was) { let part = best.part, k = 1; const m = far + best.t, P = W?.pellets; /* an arm or the gun hand in front of the chest does not save him: the pellet goes on into the body */ if (shot && P?.through && part === 'limb' && m < P.near) { const b = n.model.raycast(o, dir, wall, true); if (b && b.t - best.t < 0.7 && !(n.d.plate && b.part === 'torso') /* a plate stops it there: then the arm is the worse wound */) { part = b.part; k = P.through; } } n.hit(part, dir, undefined, shot && P ? spent(P, m) * k * (n.d.plate && part === 'torso' ? 0.25 : 1) * (force / W!.harm) : force, shot && P && m < P.stun[0] ? P.stun[1] : undefined); } if (!W?.pen || done.size) return; done.add(n); force *= 0.6; o.copy(best.point).addScaledVector(dir, 0.05); max -= best.t; continue; /* a rifle bullet goes through a man */ }
      if (!h) return; far += h.t; this.fx.impact(h.surface, h.point, h.normal, !!shot); if (!shot || shot.n++ < 3) audio.play(`bullet_${HIT[h.surface] ?? 'concrete'}`, { pos: h.point, gain: shot ? 0.5 : 0.8 }); if (!shot || shot.n === 1) this.noise(h.point, h.surface === 'metal' ? 9 : h.surface === 'glass' ? 10 : 5, 'break'); const thin = h.surface === 'glass' || (h.box?.tag instanceof Door && (!h.box.tag.d.metal || !!W?.pen)) || (!!W?.pen && this.thinHere(h, dir)); if (!thin) return; if (h.surface !== 'glass') force *= 0.75; o.copy(h.point).addScaledVector(dir, 0.08); max -= h.t; // through glass and thin doors
    }
  }
  /** Planks and sheet metal a rifle bullet goes through: does it come out again soon enough? */
  private thinHere(h: { point: THREE.Vector3; surface: Surface }, dir: THREE.Vector3): boolean { const T = h.surface === 'wood' || h.surface === 'fabric' ? 0.16 : h.surface === 'metal' ? 0.07 : 0; if (!T) return false; const q = this.level.physics.ray('bullet', tmp3.copy(h.point).addScaledVector(dir, T), v2.copy(dir).negate(), T); return !!q && q.t < T - 0.004; }
  breakLamp(l: Lamp) { if (l.broken) return; const p = new THREE.Vector3(...l.d.pos); this.level.setLight(l.d.id, false, true); audio.play('light_break', { pos: p, gain: 0.9 }); this.noise(p, 7.5, 'break'); this.oddity(p.clone().setY(p.y - 0.4), 13); for (let i = 0; i < 6; i++) this.fx.puff('spark', p, new THREE.Vector3((Math.random() - 0.5) * 2, Math.random(), (Math.random() - 0.5) * 2), 0.04, 0.35, { add: true, glow: 1, op: 1, g: 9, grow: 0 }); this.emit('lamp', l); }

  // ---- pistol and knife -------------------------------------------------------------------------
  private wish: Held | null = null; private away = false;
  /** Opera glasses, field glasses: how much they magnify, 0 while he has none. With empty hands he looks through them as long as he holds the aim key and stands still; the hands are then beside his eyes and out of the picture. */ glasses = 0; private glassT = 0;
  /** With the glasses at his eyes nothing stands in the picture but what is said while he looks. */ get hushed() { return this.glassT > 0.2 && !!this.lastNote && this.lastNote.at < this.raised; } private raised = 0;
  /** what is left of the angle of view, 1 without glasses */ private get lens() { const q = this.glassT; return 1 / (1 + (Math.max(1, this.glasses) - 1) * q * q * (3 - 2 * q)); }
  /** His weapon is put away and both hands are empty (missions with `canStow`). */
  get stowed(): boolean { return this.away; }
  /** Puts the weapon away or takes it out again; the seconds that takes. */
  stow(on: boolean): number { if (on === this.away) return 0; this.away = on; this.wish = null; const s = this.view.stow(on), knife = this.view.weapon === 'knife'; this.busy = Math.max(this.busy, s); audio.play(on || knife ? 'gun_lower' : 'gun_raise', { gain: 0.5, bus: 'foley' }); if (!on && knife) audio.play('knife_draw', { delay: 0.12, bus: 'foley' }); return s; } /** what he had in his hands before */ private lastHeld: WeaponName = 'knife';
  /** The weapon after or before this one, of those he has. */
  neighbour(step: 1 | -1, from: WeaponName = this.view.weapon): WeaponName { const own: WeaponName[] = this.arms.long || this.arms.back ? ['long', 'pistol', 'knife'] : ['pistol', 'knife']; return own[(own.indexOf(from) + step + own.length) % own.length]; }
  /** Changing over waits for the end of a reload; looking at the weapon waits for quiet hands. */
  private weapons(free: boolean, nb: boolean) {
    const inp = this.input, now = this.view.weapon, has = !!this.arms.captured, had = () => (this.wish && this.wish !== 'none' ? this.wish : now); const key = (w: WeaponName) => { this.wish = w === now && !this.away && this.mission.info.canStow ? 'none' : w; }; if (inp.take('long')) key(has ? 'long' : 'pistol'); if (inp.take('pistol')) key('pistol'); if (inp.take('knife')) key('knife'); if (inp.take('shotgun') && this.arms.shotgun) { this.putT = 0; if (this.arms.long !== this.arms.shotgun) this.bring = true; if (this.bring || now !== 'long' || this.away) key('long'); if (this.bring) this.wish = 'long'; }
    if (this.player.inVent && now === 'long' && this.arms.long?.name === 'ferrant' && !this.wish) this.wish = 'pistol'; // too long to crawl with in his hands
    this.layDown(free); if (this.wish && this.wish !== 'long') this.bring = false; if (this.wish === 'long' && this.player.inVent) { this.wish = null; this.bring = false; } /* no room to swing it round in a duct */
    if (this.away) { if ([inp.take('swap'), inp.take('next'), inp.take('prev')].some(Boolean)) this.wish = now; } // empty hands: whatever he had comes out again
    if (inp.take('swap')) this.wish = this.wish && this.wish !== now ? now : this.lastHeld !== now ? this.lastHeld : this.neighbour(1); if (inp.take('next')) this.wish = this.neighbour(1, had()); if (inp.take('prev')) this.wish = this.neighbour(-1, had());
    if (this.wish && free && !this.gun.action && !this.holding) { const w = this.wish; if (w === 'none' || this.away) this.stow(w === 'none'); this.wish = w; const other = w === 'long' && (this.bring || !this.arms.long) && !!this.arms.back; if (other) { const slung = now !== 'long' || this.away; if (now === 'long') { this.busy = 0.2; this.wish = null; this.bring = false; this.swapLong(slung); return; } this.arms.swing(slung); } this.bring = false; if (w !== 'none' && w !== now) { this.lastHeld = now; this.view.heavy = w === 'long' && this.arms.long?.name === 'ferrant'; this.busy = Math.max(this.busy, this.view.equip(this.wish)); audio.play(this.wish === 'knife' ? 'gun_lower' : 'gun_raise', { gain: 0.5, bus: 'foley' }); if (this.wish === 'knife') audio.play('knife_draw', { delay: 0.12, bus: 'foley' }); } this.wish = null; }
    if (inp.take('inspect') && free && this.busy <= 0 && !this.holding && !this.gun.action && this.gun.ads < 0.1) this.view.action('inspect'); if (nb || this.holding) this.view.action('inspectEnd');
  }
  /** the shotgun is asked for, not the captured gun */ private bring = false; private putT = -1;
  /** One long gun for the other: the one in his hands goes down first. */
  private swapLong(slung: boolean) { this.arms.swing(slung); this.view.heavy = true; this.busy = 0.2 + this.view.equip('long', false, true); audio.play('gun_raise', { gain: 0.6, bus: 'foley' }); audio.play('cloth', { gain: 0.7, bus: 'foley' }); }
  /** The shotgun's key held down with it in his hands: he lays it at his feet. */
  private layDown(free: boolean) {
    if (this.putT < 0) return; if (!this.input.held.has('shotgun') || this.view.weapon !== 'long' || this.arms.long?.name !== 'ferrant') { this.putT = -1; return; }
    if (!free || this.gun.action) return; this.putT += DT; if (this.putT < 0.6) return; this.putT = -1; this.wish = null; this.arms.drop(); this.view.laying = true; this.busy = Math.max(this.busy, this.view.equip('pistol')); this.lastHeld = 'knife'; audio.play('cloth', { gain: 0.6, bus: 'foley' }); this.after(0.3, () => { audio.play('gun_lower', { gain: 0.8, bus: 'foley' }); this.noise(this.player.pos.clone(), 3.5, 'odd'); });
  }
  /** Left button cuts, right button stabs. A man who does not know you are behind him dies of either, without a sound. */
  private blade(kind: 'slash' | 'stab') {
    const n = this.takedownTarget(); if (n && !n.d.tough) { this.knifeKill(n); return; }
    const K = KNIFE[kind]; this.busy = K.dur; this.view.action(kind); audio.play('knife_swing', { delay: kind === 'stab' ? 0.18 : 0, bus: 'foley' });
    this.after(K.hit, () => {
      if (this.player.dead || this.over) return; this.setCam(1); const o = this.cam.position.clone(), d = this.cam.getWorldDirection(new THREE.Vector3()), ph = this.level.physics, max = kind === 'slash' ? 1.45 : 1.6; let best: { n: Npc; t: number; part: 'head' | 'torso' | 'limb'; point: THREE.Vector3; dir: THREE.Vector3 } | null = null, wall: ReturnType<typeof ph.ray> | null = null;
      for (const a of kind === 'slash' ? [0, 0.16, -0.16, 0.32, -0.32] : [0, 0.07, -0.07]) { const dir = d.clone().applyAxisAngle(UP, a), h = ph.ray('bullet', o, dir, max); if (a === 0) wall = h; for (const q of this.npcs) { if (q.pos.distanceTo(o) > 3.2) continue; const r = q.model.raycast(o, dir, h ? h.t : max); if (r && (!best || (best.n.dead && !q.dead))) best = { n: q, dir, ...r }; } if (best && !best.n.dead) break; }
      if (best) { const { n: m, part, dir, point } = best; audio.play('knife_hit', { pos: point }); this.bleed(point, dir, part, m, true); if (!m.dead) m.hit(part, dir, (kind === 'stab' ? { head: 3.2, torso: 2.2, limb: 1.1 } : { head: 1.8, torso: 1.1, limb: 0.7 })[part] * (m.mode === 'routine' || m.mode === 'notice' ? 1.6 : 1) * (m.d.tough ? 0.55 : 1)); }
      else if (wall) { audio.play(`bullet_${HIT[wall.surface] ?? 'concrete'}`, { pos: wall.point, gain: 0.12 }); this.noise(wall.point, 3, 'odd'); }
    });
  }
  private knifeKill(n: Npc) {
    if (this.drag) this.letGo(); this.busy = KNIFE.kill.dur; this.view.action('knifeKill'); n.mode = 'held'; n.state.speed = 0; audio.play('takedown', { pos: n.head(), gain: 0.7 }); this.noise(n.pos, 2, 'odd', n);
    this.after(KNIFE.kill.hit, () => { const q = n.model.chestPos(new THREE.Vector3()); audio.play('knife_hit', { pos: q }); this.bleed(q, new THREE.Vector3(-Math.sin(this.player.yaw), 0, -Math.cos(this.player.yaw)), 'torso', n, true); n.die('choke', this.player.yaw - n.yaw); this.emit('takedown', n); this.after(1.8, () => { const c = n.model.chestPos(new THREE.Vector3()); this.fx.pool(c); this.oddity(c.setY(c.y + 0.1), 9, 'blood'); }); });
  }
  private bleed(point: THREE.Vector3, dir: THREE.Vector3, part: 'head' | 'torso' | 'limb', n: Npc, blade = false) { this.fx.blood(point, dir, part, n.model, { blade }); }

  // ---- hands: use, drag, takedown, throw --------------------------------------------------------
  /** Somebody alive stands where he points, or he looks down the sights: no moment to offer him the dead man at his feet. */
  private aimsAt(o: THREE.Vector3, d: THREE.Vector3): boolean { if (this.away || this.view.weapon === 'knife') return false; if (this.gun.ads > 0.4) return true; for (const n of this.npcs) { if (n.dead || n.hidden || n.d.civilian || n.d.passive) continue; const x = n.pos.x - o.x, z = n.pos.z - o.z, f = Math.hypot(d.x, d.z) || 1e-3, L = (x * d.x + z * d.z) / f; if (L < 0.2 || L > 25 || Math.abs(x * d.z - z * d.x) / f > 0.35 + 0.05 * L) continue; const y = o.y + d.y / f * L - n.pos.y; /* where the line passes him, over his feet */ if (y > 0 && y < 2 && this.level.physics.clear('sight', o, n.model.chestPos(tmp3))) return true; } return false; }
  private reachScan() {
    if (this.holding?.keep?.()) { this.canReach = this.holding; return; }
    this.setCam(1); const o = this.cam.position, d = this.cam.getWorldDirection(v); let best: typeof this.canReach = null, bs = 0.9, lamp: Interact | null = null, ls = 0.9, spot = false; const ph = this.level.physics;
    const score = (p: THREE.Vector3, r: number, max: number, ig?: unknown): number => { tmp.copy(p).sub(o); const L = tmp.length(); if (L > max) return 0; const off = Math.sqrt(Math.max(0, L * L - tmp.dot(d) ** 2)); if (tmp.dot(d) < 0 && L > 0.6) return 0; if (off > r + 0.12 * L) return 0; if (L > 0.5) { tmp2.copy(p).addScaledVector(tmp.normalize(), -0.14); if (!ph.clear('bullet', o, tmp2, ig)) return 0; } return 2 - off - L * 0.3; };
    const busy = this.onMan = this.aimsAt(o, d); for (const i of this.interacts) { if (i.done || (i.onBody && busy) || (i.when && !i.when())) continue; const s = i.los ? score(i.pos, i.r, 1.75) : (i.pos.distanceTo(o) < 1.75 ? 1.4 : 0); if (i.lamp) { if (s > ls) { ls = s; lamp = i; spot = s > 1.9 - 0.3 * i.pos.distanceTo(o); } } else if (s > bs) { bs = s; best = i; } }
    // what the mission is about, then a weapon, then a body, then a door; and a lamp only where he looks right at it
    const task = best ? 0.2 : 0;
    for (const q of this.level.doors) { const h = tmp3.set(q.d.w - 0.1, 1.05, 0).applyMatrix4(q.group.matrixWorld), s = Math.max(score(h, 0.45, 1.7, q), score(tmp3.set(q.d.w / 2, 1.2, 0).applyMatrix4(q.group.matrixWorld), 0.4, 1.35, q) - 0.2), at = q.gaze(o, d); /* a shut door answers wherever on the leaf he looks, up to two metres, and not from the wall beside it; anything that lies nearer to his gaze goes before it */ const k = at > 0 && at < 2 && ph.clear('bullet', o, tmp2.copy(o).addScaledVector(d, Math.max(0.01, at - 0.1)), q) ? Math.max(s, 0.91) : q.isOpen ? s : 0; if (k > bs + (best instanceof Door ? 0 : task)) { bs = k; best = q; } }
    for (const q of this.level.grates) { if (q.open) continue; const s = Math.max(score(tmp3.set(...q.d.pos), 0.55, 1.75, q), Math.abs(q.d.n[1]) > 0.5 ? 0 : score(tmp3.set(q.d.pos[0], q.d.pos[1] - q.d.size[1] * 0.3, q.d.pos[2]), 0.45, 1.75, q) - 0.1 /* its lower half, where a hood hides the middle from a man who stands */); if (s > bs) { bs = s; best = q; } }
    // what lies on a bench goes before the climbing on to it: near the edge he does not have to point at the thing itself
    if (!best) { let near: Interact | null = null, k = 0; for (const i of this.interacts) { if (i.done || i.lamp || !i.los || (i.onBody && busy) || i.pos.y > o.y || (i.when && !i.when())) continue; const s = score(i.pos, i.r + 0.35, 1.6); if (s > k) { k = s; near = i; } } if (near && this.player.ledge()) best = near; }
    if (!busy) for (const n of this.npcs) { if (!n.dead || n.hidden) continue; const s = score(n.model.chestPos(tmp3), 0.42, 2.45) || score(tmp3.copy(n.pos).setY(n.pos.y + 0.45), 0.42, 2); /* or by the legs, when he fell under a desk */ if (s > bs + (best && !(best instanceof Npc) && !(best instanceof Door) && !(best instanceof Grate) ? 0.2 : 0)) { bs = s; best = n; } }
    if (!this.noGun) best = this.arms.look(o, d, best instanceof Npc ? bs - 0.3 : bs, bs) ?? best; // a gun that he looks straight at goes before the man it lies on
    if (lamp && (!best || spot && ls > bs)) best = lamp;
    this.canReach = best; if (this.skill.easy && !best && (this.tick & 15) === 0) { const p = this.player, l = this.drag || p.speed > 1.2 && p.pushT < 0.1 ? null : p.ledge(); this.lower = this.lowGrille(); this.climbs = !!l && this.leads(l, p) && (p.pushT > 0.12 || tmp.copy(l).setY(l.y + 0.35).sub(o).normalize().dot(d) > (this.level.volAt(tmp2.set(l.x - Math.sin(p.yaw) * 0.4, l.y + 0.3, l.z - Math.cos(p.yaw) * 0.4))?.o.space === 'vent' ? 0.5 : 0.9) /* walks against it or looks at it; the mouth of a duct over his head is worth a word before he looks up */); } else if (best) this.climbs = this.lower = false;
  }
  /** Is this ledge worth a word? Not a chair, and not the edge of a roof with nothing behind it. The key works there all the same. */
  private leads(l: THREE.Vector3, p: Player): boolean {
    const rise = l.y - p.pos.y, x = l.x - Math.sin(p.yaw) * 0.6, z = l.z - Math.cos(p.yaw) * 0.6, air = this.level.b.isAir([x, l.y + 0.3, z]); if (p.inVent && rise < 0.6) return false; if (!air) return rise > 0.6; const f = this.level.physics.floor(tmp3.set(x, l.y + 0.1, z), 0.05, 12);
    return rise < 0.6 ? !!f && f.y > l.y - 0.15 : !!f;
  }
  /** He stands before a grille whose middle a hood or a shelf hides from him, and would see it from his knees. */
  private lowGrille(): boolean {
    const p = this.player; if (p.crouchT > 0.5 || p.inVent) return false; const e = tmp2.set(p.pos.x, p.pos.y + 0.8, p.pos.z);
    for (const q of this.level.grates) { const [x, y, z] = q.d.pos, dx = x - p.pos.x, dz = z - p.pos.z, L = Math.hypot(dx, dz); if (q.open || Math.abs(q.d.n[1]) > 0.5 || L > 1.6 || Math.abs(y - e.y) > 0.7 || (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / (L || 1) < 0.6) continue; if (this.level.physics.clear('bullet', e, tmp.set(x + q.d.n[0] * 0.14, y, z + q.d.n[2] * 0.14), q)) return true; } return false;
  }
  takedownTarget(): Npc | null { const p = this.player; for (const n of this.npcs) { if (n.dead || n.mode === 'alert' || n.mode === 'held' || Math.abs(n.pos.y - p.pos.y) > 0.7) continue; const dx = n.pos.x - p.pos.x, dz = n.pos.z - p.pos.z, L = Math.hypot(dx, dz); if (L > 1.2) continue; if ((-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / L < 0.55) continue; if ((-Math.sin(n.yaw) * dx - Math.cos(n.yaw) * dz) / L < 0.1) continue; return n; } return null; }
  private hands(dt: number) {
    const inp = this.input, p = this.player; if ((this.tick & 3) === 0) this.reachScan(); this.stopped = this.gun.action || this.gun.state === 'ready' ? 0 : this.stopped + dt;
    if (inp.take('takedown') && this.busy <= 0 && !p.mantle) { if (this.drag) this.letGo(); const n = this.takedownTarget(); if (this.view.weapon === 'knife' && !this.away) { this.blade('slash'); return; } const nay = n ? null : this.noTakedown(); if (nay) { this.nay = { word: nay, till: this.time + 1.8 }; return; } this.view.action('takedown'); this.busy = 0.95; if (n) { n.mode = 'held'; n.state.speed = 0; audio.play('takedown', { pos: n.head(), gain: 0.8 }); this.noise(n.pos, n.d.tough ? 7 : 2.4, 'odd', n); if (n.d.tough) { n.mode = 'routine'; n.why ??= `${short(n)} was too strong for your hands${place(this, n.pos)}`; n.goAlert(true); } else this.after(0.62, () => { const a = this.player.yaw - n.yaw; n.die('choke', a); this.emit('takedown', n); }); } else audio.play('cloth', { gain: 0.6, bus: 'foley' }); }
    if (inp.take('throw') && this.busy <= 0 && this.coins > 0 && !this.drag) { this.coins--; this.busy = 0.45; this.view.action('throw'); audio.play('cloth', { gain: 0.4, bus: 'foley' }); this.after(0.16, () => { this.setCam(1); const d = this.cam.getWorldDirection(new THREE.Vector3()), o = this.cam.position.clone().addScaledVector(d, 0.3); this.fx.toss('coin', o, d.multiplyScalar(9.5).add(new THREE.Vector3(0, 1.4, 0)), (q, s) => { this.noise(q.setY(q.y + 0.1), s === 'carpet' || s === 'snow' ? 5 : 9.5, 'clink'); }); }); }
    const use = inp.held.has('use'), t = this.canReach;
    if (this.holding) { const h = this.holding; if (!use || h !== this.canReach) { if (this.holdT > 0) { this.holding = null; this.view.action('interactEnd'); this.hs?.stop(0.08); this.hs = null; this.holdT = 0; } } else { /* a long hold without a sound of its own: his sleeve, so that one hears the hand at work */ if (h.hold > 1 && h.hold < 60 && !h.holdSound && !h.idle?.() && Math.floor(this.holdT / 0.7) !== Math.floor((this.holdT + dt) / 0.7)) audio.play('cloth', { gain: 0.4, bus: 'foley' }); this.holdT += dt; h.tick?.(this.holdT / h.hold); if (this.holdT >= h.hold) { this.holding = null; this.view.action('interactEnd'); this.holdT = 0; this.hs?.stop(0.1); this.hs = null; this.fireUse(h); } } }
    if (inp.take('use') && this.busy <= 0) {
      if (this.drag) { this.letGo(); return; } if (!t) return;
      if (t instanceof LooseGun) this.pickUp(t);
      else if (t instanceof Npc) { this.drag = t; t.dragged = true; this.view.action('drag'); audio.play('cloth', { gain: 0.8, bus: 'foley' }); }
      else if (t instanceof Door) { if (t.locked) { audio.play('door_locked', { pos: t.center, gain: 0.8 }); this.view.action('interact'); this.noise(t.center, 3, 'door'); this.emit('door', t); } else { this.view.action('interact'); this.openDoor(t, t.target < 0.5, null, inp.held.has('walk') || p.crouchT > 0.5); } }
      else if (t instanceof Grate && t.held) { audio.play('door_locked', { pos: t.group.position, gain: 0.8 }); this.view.action('interact'); this.noise(t.group.position, 3, 'door'); this.emit('door', t); }
      else if (t instanceof Grate) { this.view.action('interact'); if (Math.abs(t.d.n[1]) > 0.5) p.backOff(t.d.pos, t.d.size[0], t.d.size[1]); t.setOpen(); this.busy = 0.5; this.level.sound.closed.set(t.d.id, 0); audio.play('vent_grate_off', { pos: t.group.position, gain: 0.7 }); this.noise(t.group.position, 3.4, 'odd'); }
      else if (t.hold > 0) { this.holding = t; this.holdT = 0; if (!this.onIt) this.view.action('interact', { dur: t.hold }); if (t.holdSound) this.hs = audio.play(t.holdSound, { pos: t.pos, gain: 0.8, loop: true }); } else { this.view.action('interact'); this.fireUse(t); }
    } void this.slowUse; void this.vis;
  }
  private hs: Handle | null = null;
  /** The wheel or lever he has in his free hand just now. From further off than an arm he only reaches out for it, as for everything else. */
  private get onIt(): { at: THREE.Vector3; side: -1; held: boolean; kind: 'rim' | 'ball' | 'push' } | null { const h = this.holding; if (!h?.grip || this.player.dead) return null; const held = h.grip(this.gripAt.at); return this.gripAt.at.distanceTo(this.player.head(tmp3)) < 0.92 ? Object.assign(this.gripAt, { held, kind: h.push ? 'push' as const : h.ball ? 'ball' as const : 'rim' as const }) : null; }
  /** A bar he hangs from by both hands, set by the mission while it carries him. */ bar: { l: THREE.Vector3; r: THREE.Vector3; /** brings it to where it is between two steps of the game */ draw?: (a: number) => void } | null = null;
  private gripAt = { at: new THREE.Vector3(), side: -1 as const, held: true, kind: 'rim' as 'rim' | 'ball' | 'push' };
  /** The free hand takes it up, the other weapon goes away, and it comes up on its sling. */
  private pickUp(l: LooseGun) {
    if (this.gun.action) return; const held = this.view.weapon === 'long' && !!this.arms.long && !this.away, from = l.man; this.view.action('pick'); this.busy = 1.2; audio.play('cloth', { gain: 0.7, bus: 'foley' }); this.noise(this.player.pos.clone(), 2, 'odd');
    this.after(0.24, () => {
      if (this.player.dead || this.over) return; if (this.view.weapon !== 'long') this.lastHeld = this.view.weapon; const g = this.arms.take(l, !held); this.wish = null; this.canReach = null; this.view.prepare(g.name); this.view.heavy = g.name === 'ferrant'; audio.play('gun_raise', { gain: 0.8, bus: 'foley' });
      this.away = false; this.busy = 0.2 + this.view.equip('long', false, held); this.emit('armed', { name: g.name, from });
    });
  }
  private fireUse(i: Interact) { if (i.once) i.done = true; if (i.sound) audio.play(i.sound, { pos: i.pos, gain: 0.8 }); if (i.noise) this.noise(i.pos, i.noise, 'odd'); i.use(); this.guided?.(); }
  private dragBody(dt: number) { const n = this.drag!, p = this.player; const s = Math.sin(p.yaw), c = Math.cos(p.yaw); let reach = 0.62; const wall = this.level.physics.ray('move', tmp.set(p.pos.x, p.pos.y + 0.7, p.pos.z), this.dragDir.set(-s, 0, -c), 0.62 + 0.16); if (wall) reach = Math.max(0.05, wall.t - 0.16); /* the hand stops at walls */ const ax = p.pos.x - s * reach, az = p.pos.z - c * reach; const dx = ax - n.pos.x, dz = az - n.pos.z, L = Math.hypot(dx, dz); if (L > 2.6 || Math.abs(p.pos.y - n.pos.y) > 1.3) { this.letGo(); return; } /* also when he steps off a ledge */ tmp.set(ax, p.pos.y + 0.62, az); n.prev.copy(n.pos); if (L > 0.05) { const m = Math.min(L, dt * 5); n.pos.x += dx / L * m; n.pos.z += dz / L * m; } const f = this.level.physics.floor(n.pos, 0.6, 1.2); if (f) n.pos.y = f.y; n.model.setDragged(tmp); if (p.speed > 0.3 && (this.dragS -= dt) <= 0) { this.dragS = 0.55; audio.play('body_drag', { gain: 0.5, bus: 'foley' }); this.noise(p.pos, 2.6, 'step'); } }
  private dragS = 0; private dragDir = new THREE.Vector3();
  letGo() { const n = this.drag; if (!n) return; n.model.setDragged(null); n.dragged = false; n.prev.copy(n.pos); this.drag = null; this.view.action('dragEnd'); audio.play('body_fall', { pos: n.pos, gain: 0.35 }); for (const h of this.hides) if (h.p.distanceTo(n.pos) < h.r) { n.hidden = true; h.fn?.(n); } }
  /** Places where a dropped body cannot be found: lockers, skips, cold water. */
  hides: { p: THREE.Vector3; r: number; fn?: (n: Npc) => void }[] = [];
  private dropBody() { if (this.drag) this.letGo(); this.view.action('holster'); }

  // ---- drawing and mixing -----------------------------------------------------------------------
  private setCam(a: number) { const p = this.player, c = this.cam; p.eye(a, c.position); const r = this.gun.viewPunch; const st = p.strain(a, DT); c.rotation.set(p.pitch + r.pitch - st * 0.05, p.yaw + r.yaw, r.roll + st * 0.03 - (p.prevLean + (p.lean - p.prevLean) * a) * 0.09, 'YXZ'); c.updateMatrixWorld(); }
  /** Moving lights a mission owns (headlights, a searchlight). They take the torch slots, at most three. */
  extraSpots: { pos: THREE.Vector3; dir: THREE.Vector3; color: THREE.Color; angle: number; range: number }[] = [];
  private rail: { l: THREE.Vector3; r: THREE.Vector3; yaw: number } | null = null; private still0 = 0; private stood = new THREE.Vector3();
  /** Standing still with nothing in his hands before a rail or parapet: the two places on its upper edge where they lie. */
  private leaning(dt: number): { l: THREE.Vector3; r: THREE.Vector3; yaw: number } | null {
    const p = this.player, off = !this.away || !p.grounded || p.crouchT > 0.3 || !!p.mantle || !!p.hang || !!p.iron || !!this.drag || this.done || this.busy > 0 || this.glassT > 0 || !!this.canReach, turned = this.rail ? Math.abs(((p.yaw - this.rail.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) : 0;
    if (off || p.speed > 0.25 || p.pos.distanceTo(this.stood) > 0.06 || turned > 0.8) { this.rail = null; this.still0 = 0; this.stood.copy(p.pos); return null; }
    if (this.rail || (this.still0 += dt) < 0.45) return this.rail; this.still0 = 0.25; // once more in a fifth of a second
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), ph = this.level.physics, o = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0), hands: THREE.Vector3[] = [];
    for (const s of [-1, 1]) { let at: THREE.Vector3 | null = null, last = 0; for (let d = 0.26; d <= 0.62; d += 0.02) { o.set(p.pos.x + fx * d - fz * s * 0.19, p.pos.y + 1.28, p.pos.z + fz * d + fx * s * 0.19); const h = ph.ray('move', o, down, 0.5), ok = !!h && h.normal.y > 0.8; if (ok && !at) { at = h!.point.clone(); last = d; } else if (ok && at && d - last < 0.07) at.lerp(h!.point, 0.5); else if (at) break; } if (!at) return null; hands.push(at); }
    if (Math.abs(hands[0].y - hands[1].y) > 0.16) return null; o.set(p.pos.x, p.pos.y + 1.4, p.pos.z); if (ph.ray('move', o, new THREE.Vector3(fx, 0, fz), 1)) return null; // before a wall it is a shelf, not a rail
    return (this.rail = { l: hands[0], r: hands[1], yaw: p.yaw });
  }
  private tors: Npc[] = []; private torchBeam?: TorchBeam;
  draw(dt: number, a: number) {
    const p = this.player, pipe = this.pipe; G.uTime.value += this.paused ? 0 : dt; this.setCam(a); this.bar?.draw?.(a); const c = this.cam; let fov = Math.atan(Math.tan(settings.fov * (1 - this.gun.ads * 0.2) * Math.PI / 360) * this.lens) * 360 / Math.PI;
    if (this.ending?.away) { fov = this.ending.place(a, c); this.shake = 0; } const at = this.ending?.away ? c.position : p.pos;
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 2.4); const k = this.shake * this.shake * 0.035; c.rotation.x += (Math.random() - 0.5) * k; c.rotation.z += (Math.random() - 0.5) * k; } if (p.dead) { c.rotation.z += Math.min(1, this.overT * 1.6) * 0.8; c.position.y -= Math.min(0.55, this.overT * 0.9); }
    c.aspect = pipe.width / pipe.height; if (Math.abs(c.fov - fov) > 0.01 || true) { c.fov = fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
    for (const n of this.npcs) { n.sync(a); const d = n.pos.distanceTo(at); n.model.group.visible = d < 70; if (!this.paused) n.model.update(dt * this.timeScale, n.state); if (n.state.hurt) n.state.hurt = Math.max(0, n.state.hurt - dt * 2); if ((this.fr + n.id.length) % 3 === 0 || this.lightning > 0.01) { setProbe(n.model.mats, this.level.probe(tmp.copy(n.pos).setY(n.pos.y + (n.dead ? 0.4 : 1.2)), n.prb ??= { amb: new THREE.Color(), key: new THREE.Color(), dir: new THREE.Vector3(), flash: 0 })); } } this.fr++;
    // torches: the three nearest cast real shadows
    let held: { at: THREE.Vector3; dir: THREE.Vector3 } | null = null; this.tors = this.npcs.filter((n) => n.state.torchOn && !n.dead).sort((x, y) => x.pos.distanceToSquared(at) - y.pos.distanceToSquared(at)).slice(0, 3); for (let i = 0; i < 3; i++) { const xs = this.extraSpots[i]; if (xs) { pipe.setSpot(i, xs, this.level.scene); continue; } const n = this.tors[i - this.extraSpots.length]; if (!n || n.pos.distanceTo(at) > 38) { pipe.setSpot(i, null); continue; } n.model.dazzle(at); n.model.torchPose(tmp, tmp2); const out = n.model.offers; if (out && !held) held = { at: tmp.clone().addScaledVector(tmp2, 0.12), dir: tmp2.clone() }; pipe.setSpot(i, { pos: tmp.clone().addScaledVector(tmp2, 0.12), dir: tmp2.clone(), color: new THREE.Color(1.25, 1.12, 0.86).multiplyScalar(out && pipe.drawn === 'classic' ? CLASSIC : 1), angle: 0.36, range: 18 }, (this.fr + i) % 2 === 0 || i === 0 ? this.level.scene : undefined); }
    { const h = held as { at: THREE.Vector3; dir: THREE.Vector3 } | null; this.torchBeam?.draw(h?.at ?? null, h?.dir); }
    if (this.flash > 0) { this.flash -= dt * 14; if (this.flash <= 0) G.uPointCol.value.setRGB(0, 0, 0); else G.uPointCol.value.multiplyScalar(0.8); }
    pipe.dim += ((p.dead ? 0.6 : 0) - pipe.dim) * Math.min(1, dt * 2); pipe.hurt += ((p.hurtT > 0 ? Math.min(1, p.hurtT / 5) * 0.85 : 0) - pipe.hurt) * Math.min(1, dt * 4); if (this.over) pipe.fade = Math.max(0, 1 - Math.max(0, this.overT - (this.over.won ? 0.2 : 0.9)) / 1.3); else if (this.ending?.away) pipe.fade = Math.min(1, (this.ending.t - this.ending.cutAt) / 0.3); /* out of a blink into the other place */
    this.shadows(a, this.paused ? 0 : dt); this.level.frame(this.cam.position); this.arms.draw(); this.fx.update(this.paused ? 0 : dt, c); if (this.notebook.dirty) this.notebook.draw(); if (this.input.held.has('notebook') && !this.reading) this.notebook.compass(this.player.yaw); this.view.setNotebook((this.input.held.has('notebook') || this.reading) && !this.done && !p.dead ? this.notebook.texture : null);
    c.getWorldDirection(v); const wh = this.level.physics.ray('move', c.position, v, 0.8); this.wall += ((wh ? 1 - (wh.t - 0.25) / 0.55 : 0) - this.wall) * Math.min(1, dt * 9); this.wall = Math.max(0, Math.min(1, this.wall));
    this.level.probe(tmp.copy(c.position), this.probe); this.getUsed(this.paused ? 0 : dt, c); if (!this.paused) { this.view.reach = !!this.canReach && !this.drag && !this.done; this.view.grasp = this.away && !this.drag && !!this.takedownTarget(); this.view.rail = this.leaning(dt); this.view.film = pipe.drawn === 'real'; this.view.sync(this.cam); this.view.update(dt, this.pistol, { ...(this.ctx ?? { speed: 0, crouched: false, grounded: true, lean: 0, lookDX: 0, lookDY: 0, busy: false, cold: 0, dirt: 0, expert: false }), wall: this.wall } as never, this.probe); 
      G.uPointEye.value = 0; if (this.view.flash > 0.02) { const f = this.view.flash; G.uPointPos.value.copy(this.view.muzzle).applyMatrix4(c.matrixWorld); G.uPointCol.value.setRGB(3 * f, 2.1 * f, 1.1 * f); G.uPointRange.value = 6; } else if (this.flash <= 0) { const q = this.still; if (q) { G.uPointPos.value.set(...q.pos); G.uPointCol.value.setRGB(...q.col); G.uPointRange.value = q.range; G.uPointEye.value = q.eye ? 1 : 0; } else { const u = this.used * this.used * this.seeing * (pipe.drawn === 'real' ? 0.72 : 1) /* as dark in both pictures */, e = this.eyeLight; G.uPointPos.value.copy(c.position); G.uPointCol.value.setRGB(e[0] * u, e[1] * u, e[2] * u); G.uPointRange.value = e[3]; G.uPointEye.value = 1; } } }
    this.view.camera.aspect = c.aspect; this.view.camera.updateProjectionMatrix(); if (!this.quiet) this.sounds(dt); if (!this.silent) pipe.render(this.level.scene, c, this.noGun && !this.input.held.has('notebook') || this.ending && (this.ending.away || this.ending.t > 0.5) && this.view.gauge?.way !== 'risers' ? undefined : this.view.scene, this.view.camera);
  }
  /** Draw everything once, seen or not, so that no shader or texture is prepared in the middle of play. The screen is black meanwhile. */
  warm() {
    this.torchBeam ??= new TorchBeam(this.level.scene, this.level.physics); const pipe = this.pipe, fade = pipe.fade, was: [THREE.Object3D, boolean, boolean][] = []; this.setCam(1); this.level.frame(this.cam.position);
    for (const s of [this.level.scene, this.view.scene]) s.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    const lamp = { pos: this.cam.position.clone(), dir: new THREE.Vector3(0, 0, -1), color: new THREE.Color(1, 1, 1), angle: 0.6, range: 12 };
    try { for (let i = 0; i < 3; i++) pipe.setSpot(i, lamp, this.level.scene); pipe.fade = 0; pipe.render(this.level.scene, this.cam, this.view.scene, this.view.camera); const gl = pipe.renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); /* wait for the GPU */ }
    finally { for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } for (let i = 0; i < 3; i++) pipe.setSpot(i, null); pipe.fade = fade; }
  }
  /** The realistic picture from where he stands, before anyone sees it. The first one is dear, half a second and more: shadows and mirror images of the rooms around him, and everything that lies still is recorded. No time passes and no dice are thrown: the evening goes as it would have gone (tools/test-preview.mjs). */
  async preview() {
    const pipe = this.pipe; for (let i = 0; i < 3 && pipe.mode === 'real'; i++) {
      const fade = pipe.fade; pipe.fade = 0; this.quiet = true; try { this.draw(0, 1); } finally { this.quiet = false; pipe.fade = fade; } await new Promise((r) => setTimeout(r, 0));
    }
  }
  /** nothing is heard yet */ private quiet = false;
  private fr = 0; private spT = 0; private body = new PlayerBody();
  /** Strongest lamp that actually reaches a person, for the shadow he throws. */
  private lampOn(p: THREE.Vector3): { pos: THREE.Vector3; power: number } | null {
    let best: Lamp | null = null, bs = 0.05; for (const l of this.level.lamps) { if (!l.on || l.d.flash || l.d.type === 'sun') continue; const q = l.d.pos, d2 = (q[0] - p.x) ** 2 + (q[1] - p.y) ** 2 + (q[2] - p.z) ** 2, s = l.d.power / (d2 + 0.3); if (s < bs || d2 < 0.12) continue; tmp3.set(...q); if (l.d.type === 'spot') { v2.copy(p).sub(tmp3).normalize(); if (v2.dot(v3.set(...(l.d.dir ?? [0, -1, 0])).normalize()) < Math.cos((l.d.angle ?? 45) * 0.0175)) continue; } if (!this.level.physics.clear('sight', p, tmp3)) continue; bs = s; best = l; } return best ? { pos: new THREE.Vector3(...best.d.pos), power: best.d.power } : null;
  }
  private castLamp: ReturnType<Game['lampOn']> = null;
  /** Where the player's shadow falls on walls and floor: a guard who sees it knows somebody is there. */
  shadowSpots: THREE.Vector3[] = [];
  private traceShadow() {
    this.shadowSpots.length = 0; const p = this.player; this.castLamp = p.dead ? null : this.lampOn(p.chest(new THREE.Vector3())); if (!this.castLamp) return; for (const h of [p.head(new THREE.Vector3()), p.chest(new THREE.Vector3())]) { const d = h.clone().sub(this.castLamp.pos); const L = d.length(); d.divideScalar(L); const r = this.level.physics.ray('sight', h.clone().addScaledVector(d, 0.35), d, 7); if (!r) continue; const strength = this.castLamp.power / ((L + r.t) ** 2 + 0.3); if (strength > 0.05) this.shadowSpots.push(r.point.clone().addScaledVector(r.normal, 0.06)); }
  }
  private shadows(a: number, dt: number) {
    const pipe = this.pipe, p = this.player; this.body.update(p, a, dt); if (this.castLamp && !p.dead && !this.ending?.away) pipe.setCast(0, { lamp: this.castLamp.pos, power: this.castLamp.power, center: tmp.lerpVectors(p.prev, p.pos, a).setY(p.pos.y + p.height * 0.5).clone(), radius: 1.0, obj: this.body.root }); else pipe.setCast(0, null);
    const at = this.ending?.away ? this.cam.position : p.pos, near = this.npcs.filter((n) => n.pos.distanceTo(at) < 22).sort((x, y) => x.pos.distanceToSquared(at) - y.pos.distanceToSquared(at)); for (let i = 0; i < 2; i++) { const n = near[i]; if (!n) { pipe.setCast(i + 1, null); continue; } if ((this.fr + i * 5) % 12 === 0 || n.lampFor === undefined) n.lampFor = this.lampOn(tmp2.copy(n.pos).setY(n.pos.y + 1.2)); if (!n.lampFor) { pipe.setCast(i + 1, null); continue; } pipe.setCast(i + 1, { lamp: n.lampFor.pos, power: n.lampFor.power, center: n.model.group.position.clone().setY(n.model.group.position.y + (n.dead ? 0.3 : 0.9)), radius: 1.15, obj: n.model.group }); }
  }
  private sounds(dt: number) {
    const c = this.cam, p = this.player; v.set(0, 0, -1).applyQuaternion(c.quaternion); tmp.set(0, 1, 0).applyQuaternion(c.quaternion); audio.setListener(c.position, v, tmp); if ((this.spT -= dt) < 0) { this.spT = 0.2; audio.setSpace(this.level.space(this.ending?.away ? c.position.clone() : p.pos.clone().setY(p.pos.y + 0.6)));
      for (const l of this.loops) { const near = !l.p || l.p.distanceTo(c.position) < l.r; if (near && !l.on && l.r > 0) { l.h = audio.play(l.name, { ...l.o, pos: l.p }); l.on = true; } else if (!near && l.on) { l.h.stop(0.6); l.on = false; } } }
    const worst = this.npcs.reduce((m, n) => Math.max(m, n.dead ? 0 : n.mode === 'alert' ? 1 : n.mode === 'search' ? 0.7 : n.mode === 'investigate' ? 0.5 : n.sus * 0.5 + (n.pos.distanceTo(p.pos) < 5 ? 0.15 : 0)), 0); this.tension += ((this.done ? 0 : worst) - this.tension) * Math.min(1, dt * (worst > this.tension ? 3 : 0.35)); music.setTension(this.tension);
    if (p.hurtT > 0 && !p.dead && !this.breath) this.breath = audio.play('heartbeat', { loop: true, gain: 0.7 }); if ((p.hurtT <= 0 || p.dead) && this.breath) { this.breath.stop(1); this.breath = null; audio.setMuffle(0); } audio.update(dt);
  }
  private occlusion(a: { x: number; y: number; z: number }, c: { x: number; y: number; z: number }): number {
    const k = `${Math.round(a.x * 2)},${Math.round(a.y)},${Math.round(a.z * 2)}|${Math.round(c.x * 2)},${Math.round(c.y)},${Math.round(c.z * 2)}`, h = this.occCache.get(k); if (h && performance.now() - h.t < 400) return h.v; if (this.occCache.size > 600) this.occCache.clear();
    const A = new THREE.Vector3(a.x, a.y, a.z), C = new THREE.Vector3(c.x, c.y, c.z), d = A.distanceTo(C); let o = 0; if (!this.level.physics.clear('bullet', A, C)) { const q = this.level.sound.distance(A, C, d * 3 + 14); o = q === Infinity ? 1 : Math.min(0.95, 0.25 + (q - d) / 14); } this.occCache.set(k, { t: performance.now(), v: o }); return o;
  }
  /** Beds a mission plays near its start: decode them before it begins. */
  get beds() { return [...new Set(this.loops.map((l) => l.name))]; }
  dispose() { this.arms.dispose(); for (const l of this.loops) if (l.on) l.h.stop(0.3); this.loops = []; for (const h of this.endless) h.stop(0.3); this.endless = this.sirens = []; this.breath?.stop(0.2); this.hs?.stop(0.1); audio.setMuffle(0); for (let i = 0; i < 3; i++) { this.pipe.setSpot(i, null); this.pipe.setCast(i, null); } G.uFlash.value.setRGB(0, 0, 0); G.uPointCol.value.setRGB(0, 0, 0); const men = new Set(this.npcs.map((n) => n.model)); this.level.scene.traverse((o) => { if (o.userData.person) men.add(o.userData.person); }); /* also those a mission put there itself */ for (const m of men) m.dispose(); this.fx?.dispose(); this.view.dispose(); this.notebook.dispose(); this.level.dispose(); }
}

export interface Snapshot { time: number; vars: Record<string, unknown>; pos: V3; yaw: number; crouch: boolean; objectives: Objective[]; notes: string[]; npcs: Record<string, { dead: boolean; pos: V3; yaw: number; hidden: boolean; stop: number; /** how he sat or stood when he died */ pose?: Pose }>; doors: Record<string, { open: boolean; locked: boolean; swing: 1 | -1 }>; grates: string[]; lamps: { id: string; on: boolean; broken: boolean }[]; used: string[]; pistol: unknown; arms?: ArmsSave; weapon?: WeaponName; stowed?: boolean; stats: Game['stats']; coins: number }
function snapshot(g: Game): Snapshot {
  return structuredClone({ time: g.time, vars: g.vars, pos: g.player.pos.toArray() as V3, yaw: g.player.yaw, crouch: g.input.crouchOn, objectives: g.objectives, notes: g.notebook.notes, npcs: Object.fromEntries(g.npcs.map((n) => [n.id, { dead: n.dead, pos: n.pos.toArray() as V3, yaw: n.yaw, hidden: n.hidden, stop: n.stop, pose: n.dead ? n.state.pose : undefined }])), doors: Object.fromEntries(g.level.doors.map((d) => [d.d.id, { open: d.target > 0.5, locked: d.locked, swing: d.d.swing }])), grates: g.level.grates.filter((q) => q.open).map((q) => q.d.id), lamps: g.level.lamps.map((l) => ({ id: l.d.id, on: l.on, broken: l.broken })), used: g.interacts.filter((i) => i.done).map((i) => i.id), pistol: g.pistol.save(), arms: g.arms.save(), weapon: g.view.weapon, stowed: g.stowed, stats: g.stats, coins: g.coins });
}
declare module './actors/npc' { interface Npc { prb?: Probe; lampFor?: { pos: THREE.Vector3; power: number } | null } }
// restoring lives on the prototype to keep the class above readable
(Game.prototype as unknown as { restore(s: Snapshot): void }).restore = function (this: Game, s: Snapshot) {
  s = structuredClone(s); /* vars: begin() set them before start(), and the mission holds on to that object */ this.objectives = s.objectives; this.notebook.notes = s.notes; Object.assign(this.stats, s.stats); this.coins = s.coins; this.player.place(new THREE.Vector3(...s.pos), s.yaw); this.input.crouchOn = s.crouch; this.pistol.restore(s.pistol); this.arms.restore(s.arms); this.view.long = this.arms.long; if (this.arms.long) this.view.prepare(this.arms.long.name); this.view.equip(s.weapon ?? 'pistol', true); (this as unknown as { away: boolean }).away = !!s.stowed; if (s.stowed) this.view.stow(true, true);
  for (const n of [...this.npcs]) { const q = s.npcs[n.id]; if (!q) continue; if (q.dead) { n.pos.set(...q.pos); n.prev.copy(n.pos); n.yaw = n.prevYaw = q.yaw; n.mode = 'dead'; n.hidden = q.hidden; if (q.pose) { n.state.pose = q.pose; n.sync(1); n.model.update(1 / 60, n.state); } n.model.die('fall', 0); for (let i = 0; i < 90; i++) n.model.update(1 / 30, n.state); } else { n.stop = q.stop < n.d.route.length ? q.stop : 0; /* a mission may have given him another round since */ const p = this.where(n.d.route[n.stop].p); n.pos.copy(p); n.prev.copy(p); } }
  for (const d of this.level.doors) { const q = s.doors[d.d.id]; if (q) { d.locked = q.locked; d.d.swing = q.swing; d.angle = d.target = q.open ? 1 : 0; d.place(); this.level.sound.closed.set(d.d.id, q.open ? 0 : d.d.metal ? 11 : 7); } } for (const q of this.level.grates) if (s.grates.includes(q.d.id) && !q.open) { q.setOpen(); this.level.sound.closed.set(q.d.id, 0); } for (const l of s.lamps) this.level.setLight(l.id, l.on, l.broken); for (const i of this.interacts) if (s.used.includes(i.id)) i.done = true; this.notebook.dirty = true;
};
export interface Game { restore(s: Snapshot): void }
/** What one pellet does after so many metres: close by by the gun's table, then half at twenty-five, a third at forty. */
const spent = (p: NonNullable<Work['pellets']>, m: number) => { for (let i = 0; i < p.harm.length; i++) { const [b, y] = p.harm[i]; if (m <= b) { if (!i) return y; const [a, x] = p.harm[i - 1]; return x + (y - x) * (m - a) / (b - a); } } return p.far / (1 + (m - 12) / 13); };
const REST: PistolInput = { firePressed: false, fireHeld: false, ads: false, reloadPressed: false, reloadHeld: false, rackPressed: false, checkPressed: false, lockPressed: false };
const UP = new THREE.Vector3(0, 1, 0), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), tmp3 = new THREE.Vector3();
const STEP: Partial<Record<Surface, string>> = { concrete: 'concrete', tile: 'tile', wood: 'wood', carpet: 'carpet', metal: 'metal', snow: 'snow', stone: 'stone', gravel: 'gravel', grass: 'grass', dirt: 'dirt', water: 'water', ice: 'stone', glass: 'tile', fabric: 'carpet' };
const CASE: Partial<Record<Surface, string>> = { concrete: 'concrete', tile: 'tile', wood: 'wood', carpet: 'carpet', metal: 'metal', snow: 'snow', stone: 'stone', glass: 'tile', ice: 'stone', gravel: 'stone', grass: 'carpet', dirt: 'carpet', fabric: 'carpet', water: 'snow' };
const HIT: Partial<Record<Surface, string>> = { concrete: 'concrete', tile: 'concrete', wood: 'wood', carpet: 'fabric', metal: 'metal', snow: 'snow', stone: 'concrete', glass: 'glass', fabric: 'fabric', ice: 'glass', dirt: 'snow', grass: 'snow', gravel: 'concrete', water: 'snow', flesh: 'flesh' };
export type { Surface };
