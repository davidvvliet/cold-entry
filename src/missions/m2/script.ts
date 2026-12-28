/** What happens on Karsk Ridge: the storm, three cabinets, a major with a schedule, and the men between them. */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Npc, Stop } from '../../actors/npc';
import { because } from '../../cause';
import { MeshBuilder, type V3 } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import type { PsMaterial } from '../../core/psmaterial';
import { G } from '../../core/psmaterial';
import { rng } from '../../core/rng';
import { Storm } from './storm';
import { DISH, TOWER } from './build';
import { inTrench } from './kit';
import { aircraft, overhead } from './end';
import { lids, trenchMarks, wayTo } from './trench';

type Cab = 'radar' | 'radio' | 'power';
export interface Vars { T: number; cut: Partial<Record<Cab, boolean>>; power: boolean; dark: boolean; report: number; runner: null | { id: string; to: Cab; t: number; wreck: boolean }; alarmT: number; runners: number; saved: boolean; sent: number; warned: boolean; missed: number; awake: string[]; rang: number; /** the report for which the set has called the dead Major */ called?: number; cutT?: number; gaveUp?: boolean }
export const REPORT_EVERY = 240, FIRST_REPORT = 75, DEADLINE = 1800, /** below Expert nobody is sent to look sooner than this after the first wreck */ GRACE = 360;
export const CABS: Record<Cab, { dyn: string; pos: V3; yaw: number; hold: V3; obj: string; name: string; check: V3 }> = {
  radar: { dyn: 'cabA', pos: [18.3, 2.2, 9.6], yaw: -90, hold: [18.0, 3.4, 9.6], obj: 'radar', name: 'radar hut', check: [16.6, 2.2, 9.6] },
  radio: { dyn: 'cabB', pos: [59.35, 0, 9.3], yaw: -90, hold: [59.05, 1.2, 9.3], obj: 'radio', name: 'radio house', check: [57.8, 0, 9.8] },
  power: { dyn: 'cabC', pos: [27.36, 0, 38.44], yaw: -90, hold: [27.05, 1.2, 38.44], obj: 'power', name: 'generator hall', check: [25.8, 0, 38.4] },
};
const HALL = { min: [10.2, -1, 34.2], max: [27.8, 5.8, 47.8] };
const inHall = (p: THREE.Vector3) => p.x > HALL.min[0] && p.x < HALL.max[0] && p.z > HALL.min[2] && p.z < HALL.max[2] && p.y > -0.4;
const PHONES: [V3, number][] = [[[24.4, 1.1, 44.2], 1.7], [[12.2, 3.1, 11.1], 1], [[50.7, 0.9, 16.9], 1]];
const RADIOS: V3[] = [[9.75, 3.1, 7.3], [57.1, 0.95, 14.75], [45, 0.9, 17.2], [24.7, 1.2, 43.9], [54, 1.3, 5.9]];
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const BREAKER: V3 = [27.42, 1.6, 42.4], ALARM_CALL = [26, 19] as const;

export class Thunder {
  storm: Storm; private beam!: Searchlight; sleepers: Sleeper[] = []; private climbing: { pts: THREE.Vector3[]; i: number; pause: number } | null = null; private dishV = 0.55; private siren: { stop(fade?: number): void } | null = null;
  private loops: Record<string, { gain(g: number, t?: number): void; stop(): void }> = {}; private engines: { stop(): void }[] = []; private dish!: THREE.Group; private amb = ''; private n = 0;
  get v() { return this.g.vars as unknown as Vars; }
  constructor(public g: Game) {
    const d: Vars = { T: 0, cut: {}, power: true, dark: false, report: FIRST_REPORT, runner: null, alarmT: -1, runners: 0, saved: false, sent: 0, warned: false, missed: 0, awake: [], rang: -1 }; for (const [k, x] of Object.entries(d)) if (!(k in g.vars)) g.vars[k] = x;
    this.storm = new Storm(g, () => this.v.T, [[7.4, 16.4, 10.6], [63.4, 14.2, 14.6], [13.4, 10.6, 9.9], [46.4, 7.4, 36.6], [27.6, 7.4, 19.6], [49, 8.9, 33]], RADIOS, g.mission.info.fog.color);
    (g as unknown as { thunder: Thunder }).thunder = this; this.goals(); this.people(); this.things(); this.sounds(); trenchMarks(g, () => this.v.power); lids(g);
    g.masking = (p) => { const hall = this.v.power && inHall(p) ? 0.97 : this.v.power && Math.hypot(p.x - 19, p.z - 41) < 15 ? 0.35 : 0, rain = this.outside(p) ? 0.3 : 0; return 1 - (1 - this.storm.mask()) * (1 - hall) * (1 - rain); };
    g.on('shot', (x) => this.shot(x as { loud: number; pos: THREE.Vector3 })); g.on('alarm', () => this.onAlarm()); g.on('kill', (n) => this.onKill(n as Npc)); g.on('panic', (n) => { const c = n as Npc; g.after(5, () => { if (!c.dead) g.alarm(because(c, 'ran for help'), c.poi); }); });
    g.level.scene.add(village());
    // Grating is a blind: its deep bars hide the trench from everybody but a man standing nearly over it.
    const ph = g.level.physics, clear = ph.clear.bind(ph); ph.clear = (k, p, q, skip) => { if (k === 'sight') { const lo = p.y < q.y ? p : q, hi = p.y < q.y ? q : p; if (lo.y < 0.05 && hi.y > 0.6 && g.player.pos.y < -0.8 && inTrench(lo.x, lo.z) && Math.hypot(hi.x - lo.x, hi.z - lo.z) > (hi.y - lo.y) * 1.05) return false; } return clear(k, p, q, skip); };
    g.every(1 / 120, () => this.step()); if (g.restoring) g.after(0.02, () => this.resync());
  }
  private outside(p: THREE.Vector3) { return !!this.g.level.volAt(p)?.o.sky; }

  // ---- what is asked ---------------------------------------------------------------------------
  private goals() {
    const g = this.g; g.objective('radar', 'Radar hut, under the dish: wreck the red-striped cabinet.'); g.objective('radio', 'Radio house, equipment room: wreck the cabinet.'); g.objective('power', 'Generator hall, switchboard: wreck the cabinet.'); g.objective('orlov', 'Kill Major Orlov, signals officer. Radio house, corner office.'); g.objective('rope', 'All torches are out. Rope at the white post on the cliff, south-east. A green light stick hangs on it.', { hidden: true });
    for (const k of Object.keys(CABS) as Cab[]) {
      const c = CABS[k], p = new THREE.Vector3(...c.hold); let snipped = 0;
      g.interact({ id: 'cab_' + k, word: 'wreck the cabinet', pos: c.hold, r: 0.55, hold: g.skill.expert ? 7.5 : 6, holdSound: 'lock_pick', when: () => !this.v.cut[k], tick: (f) => { const n = Math.floor(f * 6); if (n !== snipped) { snipped = n; if (n) { g.sound(n % 2 ? 'metal_groan' : 'glass_crunch', p, 0.25); g.noise(p, 2.4, 'odd'); } } }, use: () => this.wreck(k, false) });
      const t = { pos: p, r: 0.52, on: true, hit: (q: THREE.Vector3) => { t.on = false; g.noise(p, 13, 'break'); for (let i = 0; i < 14; i++) g.fx.puff('spark', q, new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 2.4, (Math.random() - 0.5) * 4), 0.05, 0.6, { add: true, glow: 1, op: 1, g: 9, grow: 0 }); this.wreck(k, true); } }; if (!this.v.cut[k]) g.targets.push(t);
    }
    // the main breaker: takes the lights for as long as it takes Rybak to walk over
    g.interact({ id: 'breaker', word: () => (this.v.power ? 'power off' : 'power on'), pos: BREAKER, r: 0.4, hold: 0.5, once: false, sound: 'breaker_down', noise: 6, when: () => !this.v.cut.power, use: () => { if (this.v.power) this.blackout(); else this.restorePower(); } });
    // the rope
    // two green light sticks, broken and tied on where the way home is: one high on the survey post, one at the rope. Without them nobody finds the place again in the dark
    const stick = (at: V3, lean: number, size: number) => { const m = new MeshBuilder(); m.push([0, 0, 0], [0, 0, lean]); m.cyl('plastic_white#glow1', 0.013 * size, 0.013 * size, 0.17 * size, [0, 0, 0], { seg: 6 }); m.pop(); for (const a of [0, Math.PI / 3, -Math.PI / 3]) { const h = 0.24 * size, x = Math.cos(a) * h, z = Math.sin(a) * h; m.quad('light_glow#add#two#glow1#op0.3', [-x, -h, -z], [x, -h, z], [x, h, z], [-x, h, -z], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]] }); } const o = toDynamic(m); for (const q of o.userData.mats as PsMaterial[]) q.uniforms.uColor.value.set(0x46ff6a); o.position.set(...at); g.level.scene.add(o); o.updateMatrixWorld(true); g.level.lightObj(o, new THREE.Vector3(...at)); };
    stick([57.9, 1.62, 54.2], 0.25, 1.5); stick([56.55, 0.42, 54.76], 1.2, 1);
    // Normal: Orlov, radio house, radar hut, hall: the order of the robot `ghost`. With the Major dead nobody rings round, and the hall comes last because its darkness brings everybody out
    g.guide(() => {
      const v = this.v, p = g.player.pos, below = p.y < -0.6;
      if (v.dark) return 'To the cliff in the south-east corner. A green light stick hangs on a white post, and the rope is beside it. Everybody is up and looking: keep out of the torches.';
      if (p.z > 48 && p.x < 8 && !Object.keys(v.cut).length) return 'A drain leads under the fence. Crawl through: it opens into the cable trench, and the trench reaches every building.';
      const house = p.x > 43 && p.z < 18 && !below, hut = p.x < 17 && p.z < 20 && p.y > 1.5; // whoever is in the hut already is told about that one
      if (hut && !v.cut.radar) return 'The cabinet with the red stripe is in the radar hut, under the dish.';
      if (!g.isDone('orlov')) return house ? 'Orlov has the corner office at the east end of this corridor. Be at his door when the wires hum. Then flash, count, and fire while the thunder rolls.' : `${Object.keys(v.cut).length ? 'Now Major Orlov, before he sends somebody to look.' : 'Now Major Orlov.'} ${wayTo(p, 'radio')}`;
      if (!v.cut.radio) return house ? 'The cabinet in the radio house: the equipment room is next to Orlov\'s office. Hold {use} on the red stripe.' : `The cabinet in the radio house, next to Orlov\'s office. ${wayTo(p, 'radio')}`;
      if (!v.cut.radar) return `Now the radar hut under the dish. ${wayTo(p, 'radar')}`;
      if (!v.cut.power) return inHall(p) ? 'The switchboard is on the east wall. Hold {use} on the cabinet with the red stripe. The engines cover your shots in here.' : `Now the generator hall. ${wayTo(p, 'power')}`;
      return null;
    });
    const jets = aircraft(g); g.interact({ id: 'rope', word: 'down the rope', pos: [56.7, 0.35, 54.9], r: 0.6, hold: 1.2, when: () => this.v.dark, los: false, use: () => { g.sound('rope_slide', undefined, 0.9); g.complete('rope'); g.after(0.8, () => overhead(g, this.storm, jets, this.verdict())); } });
    // ladders
    const ladder = (id: string, x: number, z: number, out: [number, number], y0: number, y1: number, on: [number, number]) => { const bot = new THREE.Vector3(x + out[0] * 0.38, y0, z + out[1] * 0.38), top = new THREE.Vector3(on[0], y1, on[1]); const mk = (up: boolean) => { const pts: THREE.Vector3[] = [], n = Math.ceil((y1 - y0) / 0.62); for (let i = 1; i <= n; i++) pts.push(new THREE.Vector3(bot.x, y0 + (y1 - y0) * i / n, bot.z)); if (up) return [bot.clone(), ...pts, top]; return [...pts.reverse(), bot.clone()]; };
      g.interact({ id: id + '_up', word: 'climb', pos: [x, y0 + 1.35, z], r: 0.5, once: false, los: false, when: () => !this.climbing && g.player.pos.y < y0 + 0.7, use: () => { this.climbing = { pts: mk(true), i: 0, pause: 0 }; } }); g.interact({ id: id + '_down', word: 'climb down', pos: [x, y1 + 0.75, z], r: 0.5, once: false, los: false, when: () => !this.climbing && g.player.pos.y > y1 - 0.5, use: () => { this.climbing = { pts: mk(false), i: 0, pause: 0 }; } }); };
    ladder('lad_hut', 19.06, 13.35, [1, 0], 2.2, 5.72, [18.2, 13.2]); ladder('lad_tower', TOWER[0] + 1.86, TOWER[2] + 1.05, [1, 0], 0, 6, [TOWER[0] + 1.1, TOWER[2] + 1.05]);
  }
  /** The last line, by how the night went. */
  private verdict() {
    const g = this.g, left = g.npcs.filter((n) => n.alive && n.hostile).length, dead = g.npcs.filter((n) => n.dead && n.id !== 'orlov').length, woken = g.stats.alarms > 0 || !!g.vars.searches, off = 'Karsk Ridge is off the air';
    if (!left) return `${off}, and nobody is left on it to say how.`; if (woken) return `${off}. They called each other out of bed for it, and no warning ever left the ridge.`;
    if (dead < 3) return g.stats.seen.length ? `${off}. The rest of them are out in the rain with torches, looking for one man.` : `${off}. The rest of them are out in the rain with torches, looking for somebody they never saw.`; return `${off}. By morning they will have counted their dead. The radar will take longer.`;
  }
  /** What the page says about Orlov goes when he is dead, and the hurry after an alarm when no warning can be sent any more. */
  private stale() {
    const g = this.g, o = g.isDone('orlov'), set = !!this.v.cut.radio; if (o) g.notebook.notes = g.notebook.notes.filter((q) => !/Orlov/.test(q) || /^Major Orlov is dead/.test(q));
    g.notebook.kept = (all) => (o || set ? ['Off the air before 04:00.', ...all.slice(1)] : all); g.notebook.dirty = true;
  }
  wreck(k: Cab, shot: boolean) {
    const g = this.g, v = this.v; if (v.cut[k]) return; v.cut[k] = true; v.cutT ??= v.T; const c = CABS[k], p = new THREE.Vector3(...c.hold); this.showWreck(k); g.sound('spark_burst', p, 0.9); if (!shot) g.noise(p, 3.4, 'odd'); g.oddity(p, 9, c.dyn); g.complete(c.obj);
    if (k === 'power') { v.power = false; this.powerOff(true); } else if (k === 'radio') { g.level.setLight('onair', false); g.level.setLight('onair2', false); g.sound('power_down', p, 0.7); } else g.sound('power_down', p, 0.8);
    if (!g.isDone('orlov') && v.missed === 0) g.note(k === 'radio' ? 'Orlov cannot send now. When he finds out, he will put a man on it.' : `Orlov rings all stations before he reports, every four minutes. ${g.skill.expert ? 'He' : 'If it stays dead, he'} will send a man to the ${c.name}.`);
    this.stale(); this.progress();
  }
  private showWreck(k: Cab) { const L = this.g.level, c = CABS[k]; L.removeDyn(c.dyn); L.addDyn(c.dyn, 'm2_cabinet', c.pos, c.yaw, { dead: true }); }
  private progress() { const g = this.g, v = this.v, n = Object.keys(v.cut).length + +g.isDone('orlov'); if (n === 4 && !v.dark) { v.dark = true; g.objective('rope', 'All torches are out. Rope at the white post on the cliff, south-east. A green light stick hangs on it.'); g.sound('radio_chatter', [44, 1.5, 21], 1); if (v.power) { v.power = false; this.powerOff(true); } g.after(3, () => this.hunt()); } }
  private blackout() { const v = this.v; if (!v.power) return; v.power = false; this.powerOff(false); const r = this.g.get('rybak'); this.g.after(6, () => { if (!v.power && !v.cut.power && r?.alive && r.mode === 'routine') this.detour(r, [{ p: [26.3, 0, 42.4], wait: 4.5, pose: 'operate', yaw: -90, on: () => this.g.after(4, () => { if (r.alive && r.pos.distanceTo(new THREE.Vector3(26.3, 0, 42.4)) < 1) this.restorePower(); }) }]); }); }
  private powerOff(final: boolean) { const g = this.g; if (g.alarmed) this.siren?.stop(2.5); /* it runs on the same current */ g.level.setLight('mains', false); g.sound('power_down', [19, 1.5, 41], 1.4, { ref: 6 }); for (const e of this.engines) e.stop(); this.engines = []; for (const id of ['emHall', 'emCor']) g.level.setLight(id, true); this.torches(true); if (final) g.sound('spark_burst', CABS.power.hold, 1); }
  private restorePower() { const g = this.g, v = this.v; if (v.power || v.cut.power || v.dark) return; v.power = true; g.level.setLight('mains', true); for (const id of ['emHall', 'emCor']) g.level.setLight(id, false); g.sound('power_up', BREAKER, 1.2); this.startEngines(); this.torches(false); }
  /** Not Vasin: from six metres up a hand torch shows him nothing but rain. */
  private torches(on: boolean) { for (const id of ['belov', 'dragan', 'lukin', 'mirov', 'rybak', 'ilin', 'sedov']) { const n = this.g.get(id); if (!n || n.dead) continue; n.d.torch = on; if (!on) n.state.torchOn = false; } }

  // ---- who is there ----------------------------------------------------------------------------
  private people() {
    const g = this.g, x = g.skill.expert, S = (p: V3, wait = 0, yaw?: number, pose?: Stop['pose'], o: Partial<Stop> = {}): Stop => ({ p, wait, yaw, pose, ...o }), ak = 'akms' as never, sol = { outfit: 'soldier' as const, weapon: ak };
    const due = () => this.v.report - this.v.T < 14;
    g.npc({ id: 'gorin', name: 'Gorin', look: { ...sol, face: 1, build: 1, torch: true } as never, torch: true, route: [S([24.3, 0, 32.6], 7, 180), S([30.4, 0, 27], 3, -60), S([38.6, 0, 26], 9, 90, 'smoke'), S([36.4, 0, 19.2], 6, 0), S([28.6, 0, 22], 3, 100), S([17.6, 0, 25.4], 9, 180), S([13.6, 0, 30.6], 4, 140)], start: x ? rng.int(0, 6) : 2 });
    g.npc({ id: 'tarsky', name: 'Tarsky', look: { ...sol, face: 3, build: 0.95, torch: true } as never, torch: true, route: [S([61.8, 0, 11.8], 5, 90), S([61.6, 0, 3.4], 3, 0), S([44.4, 0, 3.4], 5, 90), S([30.6, 0, 3.6], 7, 100), S([30.4, 0, 14], 3, 180), S([47.8, 0, 22.4], 5, -110), S([53.3, 0, 36.7], 9, 180), S([57.6, 0, 27.4], 3, -90)], start: x ? rng.int(0, 7) : 2 });
    g.npc({ id: 'dragan', name: 'Dragan', look: { ...sol, face: 5, build: 1.07, torch: true } as never, route: [/* the two rounds were nearly as long as each other, and it took four minutes until both men stood right. Below Expert he starts from here when Ilin sits down, smokes at the seaward end, and is back at the hatch 70 s later: time to act and to get away, every 95 s */ x ? S([22.8, 2.2, 10.2], 7, -90) : { ...S([22.8, 2.2, 10.2], 55, -90), until: () => { const i = g.get('ilin'); return !i || !i.alive || i.mode !== 'routine' || i.stop === 0 && i.state.speed < 0.1; } }, x ? S([20, 2.2, 16.4], 6, 180) : S([20, 2.2, 16.4], 38, 180, 'smoke'), S([16.6, 2.2, 15.6], 7, 200, 'smoke'), S([7.6, 2.2, 16.4], 9, 110), S([7.4, 2.2, 12.8], 4, 90)], start: 1 });
    g.npc({ id: 'belov', name: 'Belov', look: { ...sol, face: 2, build: 1, torch: true } as never, sight: 1.1, route: [S([63.6, 0, 27.2], 16, -90), S([61.7, 0, 21.4], 14, 30, 'warm_hands'), S([61, 0, 28.6], 10, 90)] });
    const vas = g.npc({ id: 'vasin', name: 'Vasin', look: { ...sol, face: 4, build: 0.95, torch: true } as never, sight: 1.35, hearing: 0.6, route: [S([TOWER[0] - 1.1, TOWER[1], TOWER[2]], 9999, 90)] });
    g.npc({ id: 'ilin', name: 'Ilin', look: { outfit: 'engineer', weapon: ak, face: 6, torch: true } as never, route: [S([11.6, 2.2, 7.95], x ? 26 : 45, 0, 'operate'), S([12.6, 2.2, 12.6], 8, 0), S([16.9, 2.2, 8.1], 9, 0, 'operate'), S([12.65, 2.2, 8.25], 16, 0, 'operate')] });
    g.npc({ id: 'rybak', name: 'Rybak', look: { outfit: 'engineer', weapon: ak, face: 7, build: 1.07, torch: true } as never, hearing: 0.12, sight: 0.85, route: [S([24.6, 0, 45.6], 18, 180, 'drink'), S([22.3, 0, 38.8], 6, 90), S([16.4, 0, 42.75], 13, 0, 'operate'), S([12.4, 0, 35.7], 15, 0, 'operate'), S([25.9, 0, 40.4], 10, -90, 'operate')], start: x ? rng.int(0, 4) : 0 });
    g.npc({ id: 'orlov', name: 'Major Orlov', look: { outfit: 'officer', weapon: 'aks74u', face: 0, hat: true } as never, hp: 2, route: [S([58.35, 0, 15.5], 46, 90, 'sit_desk', { until: () => due() }), S([56.6, 0, 17.05], 17, 180, 'stand', { until: () => due() }), S([54.8, 0, 14.5], 9, 0, 'read', { until: () => due() })] });
    g.npc({ id: 'sedov', name: 'Sedov', look: { outfit: 'officer', face: 5, weapon: 'none', build: 0.95 } as never, armed: false, civilian: true, route: [S([50.35, 0, 16.0], 30, 180, 'type'), S([51.7, 0, 16.6], 10, -90), S([46.6, 0, 14.2], g.skill.easy ? 18 : 9, -90, 'drink'), S([48.9, 0, 14.6], 6, 90)] });
    g.npc({ id: 'lukin', name: 'Lukin', leaves: true, /* in the warm he sits, he has no post there */ look: { ...sol, face: 6, build: 0.95, torch: true } as never, route: [S([42.5, 0, 15.3], 9999, -90, 'sit')] }); g.npc({ id: 'mirov', name: 'Mirov', leaves: true, look: { ...sol, face: 2, build: 1.07, torch: true } as never, route: [S([44.3, 0, 15.7], 9999, 90, 'sit')] });
    for (const [id, name, bx, bz, by, head, face] of [['barin', 'Barin', 33.3, 6.5, 0.66, -1, 1], ['kostin', 'Kostin', 35.9, 6.5, 0.66, -1, 3], ['zubov', 'Zubov', 33.3, 11.4, 0.66, 1, 4]] as const) this.sleepers.push(new Sleeper(g, g.npc({ id, name, leaves: true, look: { ...sol, face, torch: true, hat: false } as never, route: [S([bx + 1.1, 0, bz + (head < 0 ? 0.9 : -0.9)], 9999, 180)] }), [bx, by, bz], head));
    this.beam = new Searchlight(this, vas);
  }
  /** Give a man somewhere else to be. */
  send(n: Npc, route: Stop[], loop = true) { if (n.dead) return; n.d.route = route; n.d.loop = loop; n.stop = 0; if (n.mode === 'routine' || n.mode === 'notice') { const w = n.wary; n.resume(); n.wary = w; } }
  /** A detour in front of his usual round. Once he is back, the round is exactly what it was: checkpoints store stop numbers. */
  private detour(n: Npc, stops: Stop[], back?: () => void) { const home = (this.home[n.id] ??= n.d.route); this.send(n, [...stops, ...home.map((s, i): Stop => ({ ...s, on: () => { if (n.d.route !== home) { n.d.route = home; n.stop = i; back?.(); } s.on?.(); } }))]); }
  private home: Record<string, Stop[]> = {}; private away() { return this.g.npcs.some((n) => n.alive && this.home[n.id] && n.d.route !== this.home[n.id]); }
  private onKill(n: Npc) { if (n.id === 'orlov') { this.g.complete('orlov'); this.stale(); if (!this.v.cut.radio) this.g.note('Major Orlov is dead. Nobody else can send a warning.'); this.g.level.setLight('onair', false); this.g.level.setLight('onair2', false); this.progress(); } if (this.v.runner?.id === n.id) this.v.runner = null; }

  // ---- the Major's timetable -------------------------------------------------------------------
  private tea = 0;
  private schedule() {
    const g = this.g, v = this.v, o = g.get('orlov')!, left = v.report - v.T; if (g.alarmed || v.dark) { if (left < 0) v.report = v.T + REPORT_EVERY; return; }
    const sending = o.alive && !v.cut.radio && o.mode === 'routine' && left < 9 && left > -16; if (g.level.lamps.find((l) => l.d.id === 'onair')!.on !== sending) { g.level.setLight('onair', sending); g.level.setLight('onair2', sending); if (sending) g.sound('radio_squelch', RADIOS[1], 0.8); }
    if (sending && (this.n % 540) === 0) g.sound('radio_chatter', RADIOS[1], 0.7);
    // he rings round the stations before he reports: whoever hears it knows that a man may be on his way soon
    if (left < 14 && left > 0 && v.rang !== v.sent && o.alive && o.mode === 'routine') { v.rang = v.sent; for (const k of [0, 2.6, 5.2]) g.after(k, () => { for (const [p, a] of PHONES) g.sound('phone_ring', p, a, { ref: 6 }); }); if (v.sent === 0) g.after(3, () => g.note(g.skill.expert ? 'Field telephones ring: Orlov calls his stations just before he reports. A runner leaves half a minute later, every time.' : 'Field telephones ring: Orlov calls his stations just before he reports. If one does not answer, a man comes.')); }
    // Sedov coughs when he has drunk his tea and sets off back to his desk: five to six seconds later he stands in the lit corridor and looks along it
    { const c = g.get('sedov')!; if (!g.skill.expert && c.alive && c.mode === 'routine' && this.tea === 2 && c.stop === 3) g.sound('cough', c.head(new THREE.Vector3()), 1, { ref: 10 }); this.tea = c.stop; }
    // the Major is dead and his report is due: the set calls him in vain, and next door Sedov coughs and gets up. Whoever stands in the light over the body hears that somebody is coming
    if (o.dead && !g.skill.expert && left < 4.5 && left > 0 && v.called !== v.sent) { v.called = v.sent; const c = g.get('sedov')!; if (c.alive && !c.bodyFound && c.mode === 'routine') { g.sound('radio_chatter', RADIOS[1], 0.9); g.after(1.2, () => { if (c.alive && c.mode === 'routine') g.sound('cough', c.head(new THREE.Vector3()), 1, { ref: 10 }); }); } }
    if (left > 0) return; if (left > -16 && o.alive && !v.cut.radio) return; v.report += REPORT_EVERY; v.sent++;
    if (o.dead) { const c = g.get('sedov')!; if (c.alive && !c.bodyFound) { const go = () => this.detour(c, [{ p: [55.2, 0, 14.4], wait: 6, yaw: -110 }]); if (g.skill.easy) g.after(9, () => { if (c.alive && !c.bodyFound && c.mode === 'routine') go(); }); else go(); } else this.despatch('radio', 'mirov'); return; }
    const down = (['radio', 'power', 'radar'] as Cab[]).find((k) => v.cut[k]) ?? (!v.power ? 'power' : undefined); if (down) { v.missed++; if (!g.skill.expert && (v.missed === 1 || v.cutT !== undefined && v.T - v.cutT < GRACE)) { for (const k of [2, 5, 8, 11]) g.after(k, () => g.sound('phone_ring', PHONES[down === 'power' ? 0 : down === 'radar' ? 1 : 2][0], 2.2, { ref: 9 })); const soon = v.cutT === undefined || v.report - v.cutT >= GRACE; g.after(4, () => g.note(`A telephone rings and nobody answers. Orlov blames the storm. ${soon ? 'Next time, in four minutes,' : 'If it is still dead in eight minutes,'} he will send a man.`)); } else this.despatch(down); } else if (g.skill.expert) this.despatch((['radar', 'power'] as Cab[])[v.sent % 2]);
  }
  /** A runner goes to look at a building: Lukin, then Mirov, then the Major himself. */
  private despatch(to: Cab, first?: string) {
    const g = this.g, v = this.v, ids = first ? [first, 'lukin'] : ['lukin', 'mirov', 'orlov'], n = ids.map((i) => g.get(i)!).find((q) => q.alive && q.mode === 'routine' && v.runner?.id !== q.id); if (!n) return; const c = CABS[to]; v.runner = { id: n.id, to, t: v.T, wreck: false }; v.runners++; g.sound('guard_investigate', g.where([55, 1.6, 13]), 1); n.d.torch = true;
    this.detour(n, [{ p: c.check, wait: 5, yaw: -90, run: true, on: () => this.arrived(n, to) }], () => { if (v.runner?.id === n.id) this.v.runner = null; n.d.torch = !this.v.power; n.state.torchOn = false; });
  }
  private arrived(n: Npc, to: Cab) { const g = this.g, v = this.v; g.after(1.4, () => { if (n.dead || n.mode === 'alert') return; if (v.cut[to]) { n.why = `${n.d.name} found the wrecked cabinet in the ${CABS[to].name}`; n.lastSeen.copy(g.where(CABS[to].check)); n.goAlert(false); } else if (to === 'power' && !v.power) { this.detour(n, [{ p: [26.3, 0, 42.4], wait: 4, yaw: -90, pose: 'operate', on: () => g.after(3, () => { if (n.alive) this.restorePower(); }) }], () => { if (this.v.runner?.id === n.id) this.v.runner = null; n.d.torch = !this.v.power; n.state.torchOn = false; }); } }); }

  // ---- when it goes wrong ----------------------------------------------------------------------
  /** A bare shot that nothing covers is heard by everybody awake. */
  private shot(x: { loud: number; pos: THREE.Vector3 }) { const g = this.g; if (x.loud < 40 || g.masking(x.pos) > 0.9) return; const why = this.storm.warn() > 0 || this.v.T < this.storm.s.roll ? 'The shot came before the thunder.' : 'The shot came after the thunder had died.'; g.after(2.4, () => { const by = g.npcs.find((n) => n.alive && n.hostile && !this.sleepers.some((s) => s.n === n && s.asleep)); if (by) g.alarm(`${why} The whole post heard it.`, x.pos.clone()); }); }
  private onAlarm() {
    const g = this.g, v = this.v; v.alarmT = v.T; this.siren ??= g.siren(v.power ? 'alarm_siren' : 'alarm_bell', [46, 5, 17], 1, 40, { ref: 14 }); for (const s of this.sleepers) s.wake(0.8 + rng.next() * 2.4, true); this.wakeCall(25);
  }
  private call() {
    const g = this.g, v = this.v; if (v.alarmT < 0 || g.over) return; const t = v.T - v.alarmT, o = g.get('orlov')!, w = g.skill.easy ? 60 : ALARM_CALL[g.skill.expert ? 1 : 0]; if (o.dead || v.cut.radio) { v.alarmT = -1; g.after(3, () => this.siren?.stop(3.5)); g.note(o.dead ? 'They are awake, but nobody is left to send a warning. Finish it.' : 'They are awake, but the radio is dead. Finish it.'); return; }
    if (t < 1.2) { if (o.mode === 'alert' && !o.seesPlayer) { o.mode = 'routine'; this.send(o, [{ p: [58.35, 0, 15.5], wait: 9999, yaw: 90, pose: 'radio' }]); g.level.setLight('onair', true); g.level.setLight('onair2', true); } }
    if (t > w && !o.seesPlayer) g.fail(`Major Orlov got a warning out. ${(g.vars.alarmReason as string) ?? ''}`.trim());
  }
  /** They were called and one does not come: somebody goes to his bunk with a torch. Sleepers are not free. */
  private wakeCall(after: number) {
    const g = this.g; g.after(after, () => {
      const s = this.sleepers.find((q) => q.n.inBed && !q.n.bodyFound); if (!s || g.over) return; const [x, , z] = s.bedside, p = new THREE.Vector3(x, 0, z), n = ['lukin', 'mirov', 'barin', 'kostin', 'zubov', 'gorin', 'dragan'].map((i) => g.get(i)!).filter((q) => q.alive && !q.frozen && q.mode === 'routine').sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p))[0]; if (!n) { this.wakeCall(10); return; }
      const home = n.d.route, torch = n.d.torch; n.d.torch = true; this.send(n, [{ p: [x, 0, z], wait: 5, yaw: s.look }, ...home.map((q, i): Stop => ({ ...q, on: () => { if (n.d.route !== home) { n.d.route = home; n.stop = i; n.d.torch = torch; } q.on?.(); } }))]); this.wakeCall(40);
    });
  }
  /** Everything is wrecked: they come out with torches and search towards the cliff. */
  private hunt() {
    this.wakeCall(25);
    const g = this.g, R: Record<string, V3[]> = { gorin: [[46, 0, 38.8], [51, 0, 45.4], [48.6, 0, 50.2], [45.4, 0, 40]], tarsky: [[56.4, 0, 41.6], [62.4, 0, 46.6], [59.6, 0, 50], [54.8, 0, 46.2]], dragan: [[40.4, 0, 31.4], [52.4, 0, 36.6], [60, 0, 37], [48, 0, 30]], belov: [[62.6, 0, 33], [57, 0, 37.4], [62, 0, 41.2], [64, 0, 28]], lukin: [[36, 0, 19.6], [46.4, 0, 22.4], [55.2, 0, 21.6], [58, 0, 20]], mirov: [[28, 0, 25], [26, 0, 32.6], [38, 0, 32.8], [33, 0, 28.8]], ilin: [[22, 2.2, 14], [25.6, 0, 16], [20, 0, 23], [16.6, 2.2, 15.4]], rybak: [[25.4, 0, 33.4], [18, 0, 32], [24.6, 0, 36.4]] };
    for (const [id, r] of Object.entries(R)) { const n = g.get(id); if (!n || n.dead) continue; n.d.torch = true; n.wary = Math.max(n.wary, 0.6); if (n.mode === 'routine') this.send(n, r.map((p, i) => ({ p, wait: 3 + (i % 2) * 2.5 }))); }
    const [t1, t2] = g.skill.expert ? [110, 230] : [70, 150]; for (const t of [t1, t1 + 45]) g.after(t, () => this.spread()); for (const t of [t2, t2 + 60, t2 + 120]) g.after(t, () => this.goIn()); // again later, for whoever was busy the first time
    for (const s of this.sleepers.slice(0, g.skill.expert ? 3 : 1)) { s.wake(2 + rng.next() * 5, false); const r: V3[] = s.n.id === 'barin' ? [[31, 0, 20], [36.4, 0, 24.6], [45, 0, 25.4], [52, 0, 27.4]] : [[50, 0, 21], [58, 0, 24], [57.6, 0, 33]]; s.n.d.torch = true; this.send(s.n, r.map((p) => ({ p, wait: 4 }))); }
  }

  /** The first rush finds nobody: they spread out over the post again. One man stays on the cliff path. Waiting it out, unseen, is worth something. */
  private spread() {
    const g = this.g, R: Record<string, V3[]> = { gorin: [[28.6, 0, 22], [17.6, 0, 25.4], [13.6, 0, 30.6], [24.3, 0, 32.6]], belov: [[63.6, 0, 27.2], [61.7, 0, 21.4], [62, 0, 36]], dragan: [[20, 2.2, 16.4], [22.8, 2.2, 10.2], [16.6, 2.2, 15.6]], mirov: [[28, 0, 25], [20, 0, 26], [26, 0, 32.6]], barin: [[31, 0, 20], [44, 0, 20.4], [38, 0, 19.6]], kostin: [[50, 0, 21], [58, 0, 24], [62, 0, 16]], zubov: [[62, 0, 12], [61.6, 0, 3.4], [44.4, 0, 3.4]] }; let said = false;
    for (const [id, r] of Object.entries(R)) { const n = g.get(id); if (!n || n.dead || n.frozen || n.mode !== 'routine') continue; if (!said) { said = true; g.say(n, 'guard_lost', 1); } this.send(n, r.map((p, i) => ({ p, wait: 4 + (i % 2) * 3 }))); }
    const t = g.get('tarsky')!; if (!t.dead && t.mode === 'routine') this.send(t, ([[56.4, 0, 41.6], [59.6, 0, 50], [62.4, 0, 46.6], [62, 0, 33], [57.6, 0, 27.4]] as V3[]).map((p) => ({ p, wait: 4 })));
  }

  /** After a while the men who were dragged out of the warm go back in. The outdoor guards stay out, with torches. */
  private goIn() {
    const g = this.g, seats: Record<string, V3> = { lukin: [45.2, 0, 14.2], mirov: [44.2, 0, 16.8], barin: [36.6, 0, 15.4], kostin: [35.4, 0, 15.8], zubov: [37.6, 0, 15.6] }; let some = false;
    for (const [id, p] of Object.entries(seats)) { const n = g.get(id); if (!n || n.dead || n.frozen || n.mode !== 'routine' || n.d.route.length === 1) continue; some = true; this.send(n, [{ p, wait: 9999, pose: 'warm_hands' }]); }
    if (some && !this.v.gaveUp) { this.v.gaveUp = true; g.tell('Some of them have given up and are going in out of the rain.'); }
  }

  // ---- objects and sound -----------------------------------------------------------------------
  private things() { this.dish = this.g.level.dyn.dish; }
  private startEngines() { for (const p of [[15, 1.6, 40.6], [15, 1.6, 44.9]] as V3[]) this.engines.push(this.g.loop('amb_generator', p, 1.5, { ref: 5, max: 46, r: 48 })); }
  private sounds() {
    const g = this.g; if (this.v.power) this.startEngines(); this.loops.rain = g.loop('amb_rain_heavy', undefined, 0.8, { bus: 'amb' }); this.loops.wind = g.loop('amb_wind_mountain', undefined, 0.6, { bus: 'amb' }); this.loops.roof = g.loop('rain_on_metal', undefined, 0, { bus: 'amb' });
    g.loop('amb_radar_hum', [16, 3.4, 8.4], 1, { r: 14 }); g.loop('amb_radar_hum', [55, 1.4, 7], 1, { r: 12 }); g.loop('telex', [52.7, 1, 16.6], 0.5, { r: 13 }); g.loop('searchlight_hum', [TOWER[0], TOWER[1] + 1, TOWER[2]], 1, { r: 22 }); for (const [x, z] of [[42, 17.6], [50.4, 17.6], [56.6, 17.6], [37.6, 17.6]]) g.loop('amb_rain_window', [x, 1.6, z], 0.7, { r: 7 });
  }
  private listen() {
    const g = this.g, p = g.player.pos, v = g.level.volAt(tmp.copy(p).setY(p.y + 0.6)), sky = !!v?.o.sky, trench = v?.o.name === 'trench', k = sky ? 'out' : trench ? 'trench' : inHall(p) ? 'hall' : 'in'; if (k === this.amb) return; this.amb = k; const L: Record<string, [number, number, number]> = { out: [0.85, 0.7, 0], trench: [0.45, 0.25, 0.55], hall: [0.08, 0.1, 0.7], in: [0.1, 0.18, 0.4] }, [a, b, c] = L[k]; this.loops.rain.gain(a, 0.8); this.loops.wind.gain(b, 0.8); this.loops.roof.gain(c, 0.8);
  }

  // ---- every tick ------------------------------------------------------------------------------
  step() {
    const g = this.g, v = this.v; this.n++; v.T += 1 / 120; this.storm.step(); this.beam.step(); for (const s of this.sleepers) s.step(1 / 120, this);
    this.dishV += ((v.cut.radar ? 0 : 0.55) - this.dishV) * 0.004; this.dish.rotation.y -= this.dishV / 120; if (this.climbing) this.climb(); if (g.over) return;
    if (this.n % 12 === 0) { this.schedule(); this.call(); } if (this.n % 30 === 0) { this.listen(); this.overhead(); }
    if (v.T > DEADLINE - 300 && !v.warned) { v.warned = true; g.tell('03:55. Five minutes left.'); } if (v.T > DEADLINE) g.fail('04:00. The aircraft are on their way and Karsk Ridge is still on the air.');
    if (!v.saved && this.n % 120 === 0 && !g.alarmed && !v.runner && !this.away() && Object.keys(v.cut).length + +g.isDone('orlov') >= 2 && !v.dark && g.npcs.every((n) => n.dead || n.frozen || (n.mode === 'routine' && n.pos.distanceTo(g.player.pos) > 7)) && g.playerLight < 0.42 && this.storm.warn() === 0) { v.saved = true; g.saveCheckpoint(); }
  }
  /** Boots on the grating over your head. */
  private overhead() { const p = this.g.player.pos; if (p.y > -0.9) return; for (const n of this.g.npcs) if (n.alive && n.state.speed > 0.4 && n.pos.y > -0.3 && n.pos.y < 0.4) { const d = Math.hypot(n.pos.x - p.x, n.pos.z - p.z); if (d < 7 && this.g.level.physics.floor(n.pos)?.surface === 'metal') this.g.sound('metal_step_above', n.pos, 0.9); } }
  private climb() { const c = this.climbing!, p = this.g.player; if (p.dead) { this.climbing = null; return; } if (p.mantle) return; if (c.pause > 0) { c.pause--; p.vel.set(0, 0, 0); p.mantle = { from: p.pos.clone(), to: p.pos.clone(), t: 0, dur: 0.02 }; return; } if (c.i >= c.pts.length) { this.climbing = null; return; } const q = c.pts[c.i++], last = c.i === c.pts.length; p.mantle = { from: p.pos.clone(), to: q.clone(), t: 0, dur: last ? 0.55 : 0.34 }; this.g.sound('step_metal', undefined, 0.35, { bus: 'foley' }); this.g.noise(p.pos, 2.2, 'step'); c.pause = 3; }
  /** After a checkpoint: make the world agree with what was saved. */
  private resync() { const v = this.v; this.stale(); for (const k of Object.keys(v.cut) as Cab[]) this.showWreck(k); if (!v.power) { for (const e of this.engines) e.stop(); this.engines = []; this.torches(true); } if (v.cut.radar) this.dishV = 0; v.runner = null; this.storm.swap(this.storm.s.dir); for (const s of this.sleepers) if (v.awake.includes(s.n.id)) s.up(); }
}
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();

/** A man asleep in a bunk. Noise adds up; enough of it and he sits up. */
class Sleeper {
  asleep = true; private due = -1; private sum = 0; private rise = -1; private snore = 3 + Math.random() * 6; private alert = false; /** where he stands when he is out of bed; his route may have been changed while he slept */ private side: V3; private from: THREE.Vector3 | null = null;
  constructor(private g: Game, public n: Npc, private bed: V3, private head: number) {
    this.side = [...(n.d.route[0].p as V3)]; n.frozen = true; n.state.pose = 'stand'; g.level.addDyn('blk_' + n.id, 'm2_blanket', [bed[0], 0.5, bed[2]], head < 0 ? 0 : 180, {}, false); const hear = n.hear.bind(n); n.hear = (p, d, r, kind, from) => { if (!this.asleep) return hear(p, d, r, kind, from); const k = 1 - d / r; if (k <= 0) return; this.sum += kind === 'shot' || kind === 'shout' || kind === 'alarm' ? 2 : 0.16 + k * 0.42; this.from = p.clone(); if (this.sum > 1) this.wake(0.7 + rng.next() * 0.8, kind === 'shot' || kind === 'shout'); };
    const die = n.model.die.bind(n.model); n.model.die = (k, a) => { if (!this.asleep) return die(k, a); n.hidden = n.inBed = true; n.model.update = () => {}; n.model.diedInBed(this.head < 0 ? -1 : 1); }; this.lay(1); const sync = n.sync.bind(n); n.sync = (a) => { if (this.asleep || this.rise >= 0) this.lay(this.rise < 0 ? 1 : 1 - this.rise); else sync(a); };
  }
  get bedside(): V3 { return this.side; } /** the way to turn, standing there, to look at his head */ get look() { return Math.atan2(-(this.bed[0] - this.side[0]), -(this.bed[2] + this.head * 0.75 - this.side[2])) * 180 / Math.PI; }
  private lay(k: number) { const m = this.n.model.group, e = k * k * (3 - 2 * k), b = this.bed, p = this.side; m.rotation.set(this.head * Math.PI / 2 * e, this.head < 0 ? Math.PI : 0, 0); m.position.set(p[0] + (b[0] - p[0]) * e, b[1] * e, p[2] + (b[2] - this.head * 0.92 - p[2]) * e); const gun = (this.n.model as unknown as { gun: THREE.Object3D | null }).gun; if (gun) gun.visible = k < 0.5; if (this.asleep) { this.n.pos.set(b[0], 0, b[2]); this.n.prev.copy(this.n.pos); } }
  /** Loaded from a checkpoint: he was already on his feet. */
  up() { if (this.n.dead || !this.asleep) return; const n = this.n; this.asleep = false; this.lay(0); this.g.level.removeDyn('blk_' + n.id); n.model.group.rotation.set(0, 0, 0); n.pos.set(...this.side); n.prev.copy(n.pos); n.frozen = false; }
  wake(after: number, alert: boolean) { if (!this.asleep || this.n.dead) return; if (this.due < 0) this.due = this.g.time + after; this.alert ||= alert; }
  step(dt: number, th: Thunder) {
    const n = this.n; if (n.dead) return; if (this.asleep) { this.sum = Math.max(0, this.sum - dt * 0.05); if ((this.snore -= dt) < 0) { this.snore = 5 + Math.random() * 4; this.g.sound('cough', n.pos, 0.12, { rate: 0.6 }); } if (this.due >= 0 && this.g.time > this.due) { this.asleep = false; this.rise = 0; th.v.awake.push(n.id); this.g.level.removeDyn('blk_' + n.id); this.g.sound('cloth', n.pos, 0.9); } return; }
    if (this.rise >= 0) { this.rise += dt / 1.3; if (this.rise >= 1) { this.rise = -1; n.model.group.rotation.set(0, 0, 0); n.pos.set(...this.side); n.prev.copy(n.pos); n.frozen = false; if (th.v.dark && !this.alert) return; if (this.alert || this.g.alarmed) { const w = this.g.npcs.find((q) => q !== n && q.alive && q.mode === 'alert' && !th.sleepers.some((z) => z.n === q)); n.lastSeen.copy(w ? w.lastSeen : this.from ?? n.pos); if (w?.why && !this.g.alarmed && !n.why) { n.why = w.why; n.told = true; } n.goAlert(false); } else if (this.from) n.investigate(this.from, 'hear', true); /* he knows what the others shout, or where the noise was, not where the player is */ } }
  }
}

/** The lamp on the tower: Vasin walks it round the yard and leaves it on anything he does not like. */
class Searchlight {
  pos = new THREE.Vector3(TOWER[0] - 1.62, TOWER[1] + 1.62, TOWER[2]); dir = new THREE.Vector3(-1, -0.4, 0); private aim = new THREE.Vector3(30, 0, 27); private i = 0; private hold = 0; broken = false; private spot = { pos: this.pos, dir: this.dir, color: new THREE.Color(5.2, 5.4, 5.8), angle: 0.075, range: 62 }; private cone: THREE.Mesh; private head: THREE.Group; private k = { value: 0 }; private len = { value: 40 }; private n120 = 0; private target;
  private path: [number, number, number][] = [[45, 25, 1.5], [36, 21.4, 2.5], [27.5, 25.5, 1.5], [18, 30.5, 3], [12, 27, 1], [22, 21.5, 2], [31, 31.5, 2], [41.5, 33.5, 1.5], [41, 27.6, 1], [47, 21, 2], [55, 22.6, 1.5], [59, 29, 2], [57, 38, 2], [53, 45, 2.5], [47.5, 40.5, 1.5]];
  constructor(private t: Thunder, private n: Npc) {
    const g = t.g; this.i = g.skill.expert ? rng.int(0, this.path.length - 1) : 0; 
    this.cone = new THREE.Mesh(coneGeo(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: this.k, t: G.uTime, len: this.len }, vertexShader: 'varying float d; varying vec3 n, v, w; void main(){ d = -position.z; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; n = normalize(mat3(modelMatrix) * normal); v = normalize(cameraPosition - p.xyz); gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: 'varying float d; varying vec3 n, v, w; uniform float k, t, len; void main(){ float f = pow(abs(dot(normalize(n), normalize(v))), 1.5); float a = f * k * (.42 * exp(-d * .06) + .03) * smoothstep(0., .5, d) * (1. - smoothstep(len - 1.5, len + .5, d)) * smoothstep(1.5, 9., distance(w, cameraPosition)); a *= .85 + .15 * sin(w.x * 3. + w.y * 9. + t * 23.) * sin(w.z * 4. - t * 17.); gl_FragColor = vec4(vec3(.72,.8,.95) * a, 1.); }' })); this.cone.name = 'searchlight beam'; this.cone.userData.hdOwn = { kind: 'shaft', k: () => this.k.value, len: () => this.len.value }; this.cone.frustumCulled = false; this.cone.renderOrder = 4; g.level.scene.add(this.cone);
    this.head = g.level.addDyn('searchlight', 'm2_searchlight', this.pos.toArray() as V3, 90, {}, false);
    const L = g.level, br = L.brightness.bind(L); L.brightness = (p) => { const b = br(p); if (!this.lit) return b; tmp2.subVectors(p, this.pos); const d = tmp2.length(), a = tmp2.dot(this.dir) / d; if (a < 0.9962 || d > 60 || !L.physics.clear('sight', this.pos, p)) return b; return b + (a > 0.9973 ? 0.75 : 0.4) * (1 - d / 90); };
    this.target = { pos: this.pos, r: 0.36, on: true, hit: () => { this.smash(); } }; g.targets.push(this.target); if (g.vars.beamDead) { this.broken = true; this.target.on = false; }
  }
  private smash() { const g = this.t.g; if (this.broken) return; this.broken = true; g.vars.beamDead = true; this.target.on = false; g.sound('light_break', this.pos, 1); g.noise(this.pos, 8, 'break'); this.n.investigate(g.player.pos.clone(), 'hear', true); }
  get lit() { return !this.broken && this.t.v.power; }
  step() {
    const n = this.n, g = this.t.g, on = this.lit; this.k.value += ((on ? 1 : 0) - this.k.value) * 0.05; this.cone.visible = this.k.value > 0.01; const dt = 1 / 120;
    let goal: THREE.Vector3; if (n.alive && n.mode !== 'routine' && n.mode !== 'held') { goal = tmp.copy(n.poi).setY(n.poi.y + 0.8); } else { const q = this.path[this.i % this.path.length]; goal = tmp.set(q[0], 0.3, q[1]); if (n.alive && this.aim.distanceTo(goal) < 0.4) { this.hold += dt; if (this.hold > q[2]) { this.hold = 0; this.i++; } } }
    if (n.alive && on) { const d = tmp2.subVectors(goal, this.aim), L = d.length(), v = (n.mode === 'routine' ? 3.4 : 11) * dt; if (L > v) this.aim.addScaledVector(d, v / L); else this.aim.copy(goal); }
    this.dir.subVectors(this.aim, this.pos).normalize(); this.head.rotation.order = 'YXZ'; const yaw = Math.atan2(-this.dir.x, -this.dir.z); this.head.rotation.set(Math.asin(this.dir.y), yaw, 0); this.cone.position.copy(this.pos); this.cone.rotation.order = 'YXZ'; this.cone.rotation.set(Math.asin(this.dir.y), yaw, 0);
    if (n.alive && n.mode === 'routine') { n.d.route[0].yaw = yaw * 180 / Math.PI; n.yaw += Math.atan2(Math.sin(yaw - n.yaw), Math.cos(yaw - n.yaw)) * 0.05; n.state.lookPitch = Math.asin(this.dir.y) * 0.7; }
    if (n.alive) n.pos.set(TOWER[0] - 1.1, TOWER[1], TOWER[2]); if (this.n120++ % 6 === 0) { const h = g.level.physics.ray('sight', tmp.copy(this.pos).addScaledVector(this.dir, 0.6), this.dir, 58); this.len.value += ((h ? h.t + 0.6 : 58) - this.len.value) * 0.3; }
    const i = g.extraSpots.indexOf(this.spot); if (on && i < 0) g.extraSpots.push(this.spot); else if (!on && i >= 0) g.extraSpots.splice(i, 1);
  }
}
function coneGeo() { const L = 52, a = 0.072, n = 22, pos: number[] = [], nor: number[] = [], idx: number[] = []; for (let j = 0; j <= 10; j++) for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, d = L * (j / 10) ** 1.5, r = 0.16 + d * a; pos.push(Math.cos(t) * r, Math.sin(t) * r, -d); nor.push(Math.cos(t), Math.sin(t), a); if (j && i) { const v = pos.length / 3 - 1; idx.push(v, v - 1, v - n - 2, v, v - n - 2, v - n - 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; }
/** A village far down the valley: a few warm windows that shimmer in the rain. People asleep who know nothing of this. */
function village() {
  const p: number[] = [], w: number[] = [], h = (i: number) => { const q = Math.sin(i * 127.1) * 43758.5; return q - Math.floor(q); };
  for (const [cx, cy, cz, n, s] of [[112, -21, 6, 15, 9], [104, -19, 62, 9, 7], [58, -20, 122, 12, 9]] as const) for (let i = 0; i < n; i++) { p.push(cx + (h(i + cx) - 0.5) * s * 1.2, cy + (h(i * 3 + cz) - 0.3) * 4, cz + (h(i * 7 + cx) - 0.5) * s * 2); w.push(0.35 + 0.65 * h(i * 11 + cz)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(w, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: G.uTime }, vertexShader: 'attribute float w; uniform float t; varying float a; void main(){ a = w * (.8 + .2 * sin(t * (1.5 + w * 3.) + w * 40.)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = 3.; }', fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(vec3(.62,.38,.15) * a * .6, 1.); }' })); m.frustumCulled = false; m.name = 'village'; m.userData.hdOwn = { kind: 'glows', c: [0.3, 0.16, 0.05], s: 0.6, k: 'w', damp: 0.6, shiver: 0.3 }; return m;
}
export { smooth, DISH };
